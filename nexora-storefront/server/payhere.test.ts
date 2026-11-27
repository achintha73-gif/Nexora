import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createPayHereCheckout, createPayHereCheckoutHash, verifyPayHereNotification } from "./payhere";

const md5 = (value: string) => createHash("md5").update(value, "utf8").digest("hex").toUpperCase();
const configKeys = ["PAYHERE_MODE", "PAYHERE_MERCHANT_ID", "PAYHERE_MERCHANT_SECRET", "PAYHERE_PUBLIC_URL", "PAYHERE_NOTIFY_URL"];
const originalConfig = configKeys.map((key) => process.env[key]);

describe("PayHere signatures", () => {
  const credentials = { merchantId: "123456", merchantSecret: "test-merchant-secret" };

  beforeEach(() => {
    process.env.PAYHERE_MODE = "sandbox";
    process.env.PAYHERE_MERCHANT_ID = credentials.merchantId;
    process.env.PAYHERE_MERCHANT_SECRET = credentials.merchantSecret;
    process.env.PAYHERE_PUBLIC_URL = "https://store.example";
    process.env.PAYHERE_NOTIFY_URL = "https://store.example/api/payhere/notify";
  });

  afterEach(() => {
    configKeys.forEach((key, index) => {
      const value = originalConfig[index];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    });
  });

  it("builds a sandbox checkout without exposing the merchant secret", () => {
    const checkout = createPayHereCheckout({
      orderNumber: "NX-TEST-1",
      amount: 1250,
      customerName: "Nexora Customer",
      email: "customer@example.com",
      phone: "0711697666",
      address: "12 Main Street",
      city: "Colombo",
    });

    expect(checkout.actionUrl).toBe("https://sandbox.payhere.lk/pay/checkout");
    expect(checkout.fields.amount).toBe("1250.00");
    expect(checkout.fields.return_url).toBe("https://store.example/order-confirmation?order=NX-TEST-1");
    expect(checkout.fields.notify_url).toBe("https://store.example/api/payhere/notify");
    expect(checkout.fields.hash).toMatch(/^[A-F0-9]{32}$/);
    expect(Object.values(checkout.fields)).not.toContain(credentials.merchantSecret);
  });

  it("creates checkout hashes with the formatted order amount", () => {
    const expected = md5(`${credentials.merchantId}NX-TEST-1${"1250.00"}LKR${md5(credentials.merchantSecret)}`);
    expect(createPayHereCheckoutHash(credentials.merchantId, "NX-TEST-1", "1250.00", "LKR", credentials.merchantSecret)).toBe(expected);
  });

  it("accepts a valid payment notification and rejects tampered amounts", () => {
    const notification = {
      merchant_id: credentials.merchantId,
      order_id: "NX-TEST-1",
      payhere_amount: "1250.00",
      payhere_currency: "LKR",
      status_code: "2",
    };
    const signature = md5(`${notification.merchant_id}${notification.order_id}${notification.payhere_amount}${notification.payhere_currency}${notification.status_code}${md5(credentials.merchantSecret)}`);
    const body = { ...notification, md5sig: signature };

    expect(verifyPayHereNotification(body, credentials)).toEqual({
      orderNumber: "NX-TEST-1",
      amount: "1250.00",
      statusCode: 2,
    });
    expect(verifyPayHereNotification({ ...body, payhere_amount: "1251.00" }, credentials)).toBeNull();
  });
});
