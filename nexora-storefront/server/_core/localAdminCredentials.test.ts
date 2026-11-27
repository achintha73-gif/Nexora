import { describe, expect, it } from "vitest";
import {
  getLocalAdminOpenId,
  hashLocalAdminPassword,
  isConfiguredLocalAdminUser,
  verifyLocalAdminPassword,
} from "./localAdminCredentials";

describe("local admin credentials", () => {
  it("verifies the password hash without storing the original password", async () => {
    const password = "test-only-admin-password";
    const hash = await hashLocalAdminPassword(password);

    expect(hash).not.toContain(password);
    await expect(verifyLocalAdminPassword(password, hash)).resolves.toBe(true);
    await expect(verifyLocalAdminPassword("wrong-password", hash)).resolves.toBe(false);
  });

  it("derives a stable, bounded local user id from the email", () => {
    expect(getLocalAdminOpenId("Admin@example.local")).toBe(
      getLocalAdminOpenId("admin@example.local"),
    );
    expect(getLocalAdminOpenId("admin@example.local")).toHaveLength(64);
  });

  it("only authorizes the configured local admin identity", async () => {
    const email = "admin@example.local";
    const passwordHash = await hashLocalAdminPassword("test-only-admin-password");
    const user = {
      openId: getLocalAdminOpenId(email),
      email,
      loginMethod: "local",
      role: "admin" as const,
    };

    expect(isConfiguredLocalAdminUser(user, email, passwordHash)).toBe(true);
    expect(isConfiguredLocalAdminUser({ ...user, email: "other@example.local" }, email, passwordHash)).toBe(false);
    expect(isConfiguredLocalAdminUser({ ...user, loginMethod: "google" }, email, passwordHash)).toBe(false);
    expect(isConfiguredLocalAdminUser(user, email, "")).toBe(false);
  });
});
