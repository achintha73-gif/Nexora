import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { clampCartQuantity, isValidAdminOrderStatus, normalizeAdminProductInput, normalizeCatalogCategoryNames } from "./db";

describe("catalog and inventory safeguards", () => {
  it("clamps cart quantities to available stock and the cart maximum", () => {
    expect(clampCartQuantity(3, 8)).toBe(3);
    expect(clampCartQuantity(50, 30)).toBe(20);
    expect(clampCartQuantity(0, 2)).toBe(0);
  });

  it("normalizes category rows used by the public categories query", () => {
    expect(normalizeCatalogCategoryNames([{ name: " Cases " }, { name: "" }, { name: "Chargers" }])).toEqual(["Cases", "Chargers"]);
  });

  it("normalizes admin product values and validates order statuses", () => {
    const normalized = normalizeAdminProductInput({ slug: "x", name: "X", category: "Cases", description: "X", price: -1.2, compareAtPrice: 0, stock: 4.8, image: "x.jpg" });
    expect(normalized.price).toBe(0);
    expect(normalized.compareAtPrice).toBe(0);
    expect(normalized.stock).toBe(4);
    expect(isValidAdminOrderStatus("processing")).toBe(true);
    expect(isValidAdminOrderStatus("unknown")).toBe(false);
  });

  it("exposes the public category query alongside the catalog query", () => {
    const catalog = (appRouter._def as any).record.catalog;
    expect(Object.keys(catalog)).toEqual(expect.arrayContaining(["list", "categories"]));
  });

  it("validates accepted and rejected statuses through the real admin procedure parser", () => {
    const procedure = (appRouter._def as any).record.admin.orders.updateStatus;
    const inputParser = procedure._def.inputs?.[0];
    expect(inputParser.parse({ id: 1, status: "processing" })).toMatchObject({ id: 1, status: "processing" });
    expect(() => inputParser.parse({ id: 1, status: "unknown" })).toThrow();
  });

  it("exposes named admin management sections", () => {
    const admin = (appRouter._def as any).record.admin;
    expect(Object.keys(admin)).toEqual(expect.arrayContaining(["products", "categories", "orders", "users"]));
  });
});
