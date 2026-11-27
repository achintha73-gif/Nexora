import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { ENV } from "./env";
import {
  getLocalAdminOpenId,
  isLocalAdminPasswordHashConfigured,
  verifyLocalAdminPassword,
} from "./localAdminCredentials";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

const credentialsSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(1).max(1024),
}).strict();

const failedAttempts = new Map<string, { count: number; windowStartedAt: number }>();

function getAttemptState(ip: string, now: number) {
  let state = failedAttempts.get(ip);
  if (!state || now - state.windowStartedAt >= RATE_LIMIT_WINDOW_MS) {
    state = { count: 0, windowStartedAt: now };
    failedAttempts.set(ip, state);
  }
  if (failedAttempts.size > 1000) {
    failedAttempts.forEach((value, key) => {
      if (now - value.windowStartedAt >= RATE_LIMIT_WINDOW_MS) failedAttempts.delete(key);
    });
  }
  return state;
}

export function registerLocalAdminAuthRoutes(app: Express) {
  app.post("/api/auth/local-admin/login", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");

    const parsed = credentialsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Enter a valid email and password." });
      return;
    }

    if (!ENV.localAdminEmail || parsed.data.email.toLowerCase() !== ENV.localAdminEmail) {
      res.status(204).end();
      return;
    }

    if (!isLocalAdminPasswordHashConfigured(ENV.localAdminPasswordHash)) {
      res.status(503).json({ error: "Local admin sign-in has not been configured." });
      return;
    }

    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const attemptState = getAttemptState(ip, now);
    if (attemptState.count >= MAX_FAILED_ATTEMPTS) {
      const retryAfter = Math.max(
        1,
        Math.ceil((attemptState.windowStartedAt + RATE_LIMIT_WINDOW_MS - now) / 1000),
      );
      res.setHeader("Retry-After", String(retryAfter));
      res.status(429).json({ error: "Too many sign-in attempts. Try again later." });
      return;
    }

    try {
      const passwordMatches = await verifyLocalAdminPassword(
        parsed.data.password,
        ENV.localAdminPasswordHash,
      );
      if (!passwordMatches) {
        attemptState.count += 1;
        res.status(401).json({ error: "Email or password is incorrect." });
        return;
      }

      failedAttempts.delete(ip);
      const openId = getLocalAdminOpenId(ENV.localAdminEmail);
      await db.upsertUser({
        openId,
        email: ENV.localAdminEmail,
        name: "NEXORA Admin",
        loginMethod: "local",
        role: "admin",
        lastSignedIn: new Date(),
      });

      const sessionToken = await sdk.signSession(
        {
          openId,
          appId: ENV.appId || "nexora-local",
          name: "NEXORA Admin",
        },
        { expiresInMs: SESSION_DURATION_MS },
      );
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, {
        ...cookieOptions,
        sameSite: cookieOptions.secure ? "none" : "lax",
        maxAge: SESSION_DURATION_MS,
      });
      res.status(200).json({ success: true });
    } catch (error) {
      console.error("[Local admin] Sign-in failed:", error);
      res.status(500).json({ error: "Unable to sign in right now." });
    }
  });
}
