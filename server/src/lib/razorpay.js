import crypto from "node:crypto";
import { config } from "../config.js";

const API = "https://api.razorpay.com/v1";

export const paymentsReady = () => Boolean(config.razorpay.keyId && config.razorpay.keySecret);

function authHeader() {
  const { keyId, keySecret } = config.razorpay;
  return "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
}

async function call(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.description || `Razorpay answered ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const createOrder = ({ amount, currency, receipt, notes }) =>
  call("POST", "/orders", { amount, currency, receipt, notes });

export const fetchOrderPayments = (orderId) => call("GET", `/orders/${encodeURIComponent(orderId)}/payments`);

function safeEqual(a, b) {
  const x = Buffer.from(String(a || ""), "utf8");
  const y = Buffer.from(String(b || ""), "utf8");
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

const hmac = (secret, data) => crypto.createHmac("sha256", secret).update(data).digest("hex");

/** Checks the signature Checkout returns: HMAC-SHA256 of "order_id|payment_id" with the key secret. */
export function validPaymentSignature(orderId, paymentId, signature) {
  if (!orderId || !paymentId || !signature) return false;
  return safeEqual(hmac(config.razorpay.keySecret, `${orderId}|${paymentId}`), signature);
}

/** Checks a webhook: HMAC-SHA256 of the raw body with the webhook secret. */
export function validWebhookSignature(rawBody, signature) {
  if (!config.razorpay.webhookSecret || !signature) return false;
  return safeEqual(hmac(config.razorpay.webhookSecret, rawBody), signature);
}
