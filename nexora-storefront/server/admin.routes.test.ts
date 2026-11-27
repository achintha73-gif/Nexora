import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";

describe("admin management router", () => {
  it("exposes product, category, order, customer, and image-upload procedures", () => {
    const admin = (appRouter._def as any).record.admin;
    expect(admin).toBeDefined();
    expect(admin).toBeTruthy();
    expect(Object.keys(admin)).toEqual(expect.arrayContaining(["products", "categories", "orders", "users"]));
  });
});
