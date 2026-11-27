import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { describe, expect, it } from "vitest";
import { hashLocalAdminPassword } from "./localAdminCredentials";
import { registerLocalAdminAuthRoutes } from "./localAdminAuth";
import { ENV } from "./env";

describe("local admin login route", () => {
  it("falls through for customers and rejects bad passwords for the admin email", async () => {
    const previousEmail = ENV.localAdminEmail;
    const previousPasswordHash = ENV.localAdminPasswordHash;
    ENV.localAdminEmail = "admin@example.test";
    ENV.localAdminPasswordHash = await hashLocalAdminPassword("test-admin-password-123");

    const app = express();
    app.use(express.json());
    registerLocalAdminAuthRoutes(app);
    const server = createServer(app);

    try {
      await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
      const address = server.address() as AddressInfo;
      const endpoint = `http://127.0.0.1:${address.port}/api/auth/local-admin/login`;

      for (let attempt = 0; attempt < 5; attempt += 1) {
        const customerResponse = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "customer@example.test", password: "customer-password" }),
        });
        expect(customerResponse.status).toBe(204);
      }

      const adminResponse = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@example.test", password: "wrong-password" }),
      });
      expect(adminResponse.status).toBe(401);
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
      ENV.localAdminEmail = previousEmail;
      ENV.localAdminPasswordHash = previousPasswordHash;
    }
  });
});
