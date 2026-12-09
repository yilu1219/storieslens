const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const test = require("node:test");
const { createFamilyBookStore } = require("../family-book-store");

test("signed family payment confirms once and a full refund revokes download", { timeout: 20_000 }, async (t) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "storieslens-family-webhook-"));
  const books = createFamilyBookStore({ root: path.join(dataDir, "family-books") });
  const order = books.createOrder({ offerId: "family-digital", contact: { email: "parent@example.test" }, adultConfirmed: true });
  books.attachStripeSession(order.id, "cs_test_family123");
  const probe = http.createServer();
  await new Promise((resolve) => probe.listen(0, "127.0.0.1", resolve));
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  const secret = "whsec_family_test_123";
  const server = spawn(process.execPath, ["server.js"], {
    cwd: path.resolve(__dirname, ".."),
    env: { ...process.env, NODE_ENV: "test", PORT: String(port), PLATFORM_DATA_DIR: dataDir,
      STRIPE_WEBHOOK_SECRET: secret, STRIPE_SECRET_KEY: "rk_test_family123", STRIPE_LIVE_MODE: "false" },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let output = "";
  server.stdout.on("data", (chunk) => { output += chunk; });
  server.stderr.on("data", (chunk) => { output += chunk; });
  t.after(() => { server.kill("SIGTERM"); fs.rmSync(dataDir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let i = 0; i < 100; i += 1) {
    if (server.exitCode !== null) throw new Error(output);
    try { if ((await fetch(`${base}/api/family-book/pricing`)).ok) { ready = true; break; } } catch {}
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.ok(ready, output || "server did not start");

  async function send(event) {
    const body = JSON.stringify(event);
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = crypto.createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
    return fetch(`${base}/api/stripe/webhook`, { method: "POST", headers: { "Content-Type": "application/json", "Stripe-Signature": `t=${timestamp},v1=${signature}` }, body });
  }
  const session = { id: "cs_test_family123", client_reference_id: order.id, metadata: { family_book: "1", order_id: order.id, offer_id: "family-digital" }, amount_total: 1990, currency: "cny", livemode: false, payment_status: "paid", status: "complete", payment_intent: "pi_test_family123" };
  const mismatched = { id: "evt_family_wrong", type: "checkout.session.completed", data: { object: { ...session, amount_total: 12900 } } };
  assert.equal((await send(mismatched)).status, 200);
  assert.equal(books.loadOrder(order.id).paid, false);
  const paid = { id: "evt_family_paid", type: "checkout.session.async_payment_succeeded", data: { object: session } };
  assert.equal((await send(paid)).status, 200);
  const paidAt = books.loadOrder(order.id).paidAt;
  assert.equal(books.loadOrder(order.id).paid, true);
  assert.equal((await send(paid)).status, 200);
  assert.equal(books.loadOrder(order.id).paidAt, paidAt);
  const dispute = { id: "evt_family_dispute", type: "charge.dispute.created", data: { object: { payment_intent: "pi_test_family123", status: "needs_response" } } };
  assert.equal((await send(dispute)).status, 200);
  assert.equal(books.loadOrder(order.id).paid, false);
  assert.equal(books.loadOrder(order.id).status, "disputed");
  assert.equal((await send(paid)).status, 200);
  assert.equal(books.loadOrder(order.id).paid, false);
  const disputeWon = { id: "evt_family_dispute_won", type: "charge.dispute.closed", data: { object: { payment_intent: "pi_test_family123", status: "won" } } };
  assert.equal((await send(disputeWon)).status, 200);
  assert.equal(books.loadOrder(order.id).paid, true);
  const refunded = { id: "evt_family_refund", type: "charge.refunded", data: { object: { payment_intent: "pi_test_family123", amount: 1990, amount_refunded: 1990 } } };
  assert.equal((await send(refunded)).status, 200);
  assert.equal(books.loadOrder(order.id).paid, false);
  assert.equal(books.loadOrder(order.id).status, "refunded");
  assert.equal((await send(paid)).status, 200);
  assert.equal(books.loadOrder(order.id).paid, false);

  const other = books.createOrder({ offerId: "family-print-softcover", contact: { email: "parent@example.test" }, shipping: { name: "Parent", phone: "123", line1: "1 Main St", city: "City", region: "Region", postal: "10000", country: "US" }, adultConfirmed: true });
  books.attachStripeSession(other.id, "cs_test_familyfailed");
  const failed = { id: "evt_family_failed", type: "checkout.session.async_payment_failed", data: { object: { id: "cs_test_familyfailed", metadata: { family_book: "1", order_id: other.id } } } };
  assert.equal((await send(failed)).status, 200);
  assert.equal(books.loadOrder(other.id).status, "payment_failed");
});
