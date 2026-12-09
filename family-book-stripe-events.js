const { createFamilyBookStore } = require("./family-book-store");
const { familyPaymentMatchesOrder, stripeObjectId } = require("./family-book-payments");

function recordVerifiedFamilyStripeEvent(event, { books = createFamilyBookStore(), env = process.env } = {}) {
  if (["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)) {
    const session = event.data.object;
    if (session?.metadata?.family_book !== "1") return { matched: false };
    const orderId = String(session.metadata.order_id || "");
    const order = books.loadOrder(orderId);
    if (!order || order.stripeSessionId !== session.id) return { matched: true, accepted: false };
    const payment = {
      id: session.id,
      paid: session.payment_status === "paid" && session.status === "complete",
      orderId: session.client_reference_id,
      offerId: session.metadata.offer_id,
      amountTotal: Number(session.amount_total),
      currency: String(session.currency || "").toLowerCase(),
      liveMode: session.livemode === true
    };
    if (!familyPaymentMatchesOrder(payment, order, env)) return { matched: true, accepted: false };
    const paymentIntentId = stripeObjectId(typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id, "pi");
    return { matched: true, accepted: Boolean(books.markOrderPaid(order.id, { sessionId: session.id, paymentIntentId })) };
  }
  if (event.type === "charge.refunded") {
    const charge = event.data.object;
    const amount = Number(charge?.amount);
    if (!Number.isFinite(amount) || amount <= 0 || Number(charge?.amount_refunded) < amount) return { matched: false };
    const paymentIntentId = stripeObjectId(typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id, "pi");
    const order = books.markOrderRefunded(paymentIntentId);
    return { matched: Boolean(order), accepted: Boolean(order) };
  }
  return { matched: false };
}

module.exports = { recordVerifiedFamilyStripeEvent };
