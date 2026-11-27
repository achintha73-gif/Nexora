import { createHash, timingSafeEqual } from "node:crypto";

type PayHereCredentials = {
  merchantId: string;
  merchantSecret: string;
};

type PayHereConfig = PayHereCredentials & {
  actionUrl: string;
  publicUrl: URL;
  notifyUrl: string;
};

export type PayHereCheckout = {
  actionUrl: string;
  fields: Record<string, string>;
};

export type VerifiedPayHereNotification = {
  orderNumber: string;
  amount: string;
  statusCode: number;
};

function md5(value: string) {
  return createHash("md5").update(value, "utf8").digest("hex").toUpperCase();
}

function getPayHereConfig(): PayHereConfig {
  const merchantId = process.env.PAYHERE_MERCHANT_ID?.trim() || "";
  const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET?.trim() || "";
  const publicUrlValue = process.env.PAYHERE_PUBLIC_URL?.trim() || "";
  const notifyUrl = process.env.PAYHERE_NOTIFY_URL?.trim() || "";
  const mode = process.env.PAYHERE_MODE?.trim() || "sandbox";

  if (!merchantId || !merchantSecret || !publicUrlValue || !notifyUrl) {
    throw new Error("PayHere is not configured. Set PAYHERE_MERCHANT_ID, PAYHERE_MERCHANT_SECRET, PAYHERE_PUBLIC_URL, and PAYHERE_NOTIFY_URL.");
  }
  if (mode !== "sandbox" && mode !== "live") {
    throw new Error("PAYHERE_MODE must be either sandbox or live.");
  }

  const publicUrl = new URL(publicUrlValue);
  const callbackUrl = new URL(notifyUrl);
  if (publicUrl.protocol !== "https:" || callbackUrl.protocol !== "https:") {
    throw new Error("PayHere public and notification URLs must use HTTPS.");
  }

  return {
    merchantId,
    merchantSecret,
    publicUrl,
    notifyUrl: callbackUrl.toString(),
    actionUrl: mode === "live"
      ? "https://www.payhere.lk/pay/checkout"
      : "https://sandbox.payhere.lk/pay/checkout",
  };
}

export function assertPayHereConfigured() {
  getPayHereConfig();
}

export function createPayHereCheckout(input: {
  orderNumber: string;
  amount: number;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
}): PayHereCheckout {
  const config = getPayHereConfig();
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
    throw new Error("PayHere requires a valid positive order total.");
  }

  const nameParts = input.customerName.trim().split(/\s+/);
  const firstName = nameParts.shift() || "Customer";
  const lastName = nameParts.join(" ") || "Customer";
  const amount = input.amount.toFixed(2);
  const returnUrl = new URL("/order-confirmation", config.publicUrl);
  returnUrl.searchParams.set("order", input.orderNumber);
  const cancelUrl = new URL(returnUrl);
  cancelUrl.searchParams.set("payment", "cancelled");

  const fields: Record<string, string> = {
    merchant_id: config.merchantId,
    return_url: returnUrl.toString(),
    cancel_url: cancelUrl.toString(),
    notify_url: config.notifyUrl,
    first_name: firstName,
    last_name: lastName,
    email: input.email,
    phone: input.phone,
    address: input.address,
    city: input.city,
    country: "Sri Lanka",
    order_id: input.orderNumber,
    items: `NEXORA order ${input.orderNumber}`,
    currency: "LKR",
    amount,
    hash: createPayHereCheckoutHash(config.merchantId, input.orderNumber, amount, "LKR", config.merchantSecret),
  };

  return { actionUrl: config.actionUrl, fields };
}

export function createPayHereCheckoutHash(
  merchantId: string,
  orderNumber: string,
  amount: string,
  currency: string,
  merchantSecret: string,
) {
  return md5(`${merchantId}${orderNumber}${amount}${currency}${md5(merchantSecret)}`);
}

export function verifyPayHereNotification(
  body: Record<string, unknown>,
  credentials: PayHereCredentials,
): VerifiedPayHereNotification | null {
  const merchantId = body.merchant_id;
  const orderNumber = body.order_id;
  const amount = body.payhere_amount;
  const currency = body.payhere_currency;
  const statusValue = body.status_code;
  const signature = body.md5sig;

  if (
    typeof merchantId !== "string" ||
    typeof orderNumber !== "string" ||
    typeof amount !== "string" ||
    typeof currency !== "string" ||
    typeof statusValue !== "string" ||
    typeof signature !== "string" ||
    merchantId !== credentials.merchantId ||
    currency !== "LKR" ||
    !/^\d+(?:\.\d{1,2})?$/.test(amount) ||
    !/^(?:2|0|-1|-2|-3)$/.test(statusValue) ||
    !/^[A-Fa-f0-9]{32}$/.test(signature)
  ) {
    return null;
  }

  const statusCode = Number(statusValue);
  const expected = md5(`${merchantId}${orderNumber}${amount}${currency}${statusValue}${md5(credentials.merchantSecret)}`);
  const providedBuffer = Buffer.from(signature.toUpperCase(), "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  if (!timingSafeEqual(providedBuffer, expectedBuffer)) return null;

  return { orderNumber, amount, statusCode };
}

export function verifyPayHereNotificationFromEnvironment(body: Record<string, unknown>) {
  const config = getPayHereConfig();
  return verifyPayHereNotification(body, {
    merchantId: config.merchantId,
    merchantSecret: config.merchantSecret,
  });
}
