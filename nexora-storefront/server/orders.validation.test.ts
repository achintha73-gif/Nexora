import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("orders.create", () => {
  it("rejects an empty order before touching persistence", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(caller.orders.create({
      customerName: "NEXORA Test Customer",
      phone: "0711697666",
      email: "customer@example.com",
      addressLine: "12 Main Street",
      city: "Colombo",
      district: "Colombo",
      paymentMethod: "cod",
      items: [],
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("rejects color labels that cannot fit in a saved variant", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(caller.orders.create({
      customerName: "NEXORA Test Customer",
      phone: "0711697666",
      email: "customer@example.com",
      addressLine: "12 Main Street",
      city: "Colombo",
      district: "Colombo",
      paymentMethod: "cod",
      items: [{ productId: 1, quantity: 1, color: "x".repeat(81) }],
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("requires a courier for cash-on-delivery orders", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(caller.orders.create({
      customerName: "NEXORA Test Customer",
      phone: "0711697666",
      email: "customer@example.com",
      addressLine: "12 Main Street",
      city: "Colombo",
      district: "Colombo",
      paymentMethod: "cod",
      items: [{ productId: 1, quantity: 1 }],
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
