const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { inspectParentBookRequest } = require("./parent-book-safety");
const { getFamilyBookOffer } = require("./family-book-catalog");
const { stripeObjectId } = require("./family-book-payments");

const MAX_PAGES = 24;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const SHARE_TTL_MS = 60 * 24 * 60 * 60 * 1000;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function defaultRoot() {
  return path.join(process.env.PLATFORM_DATA_DIR ? path.resolve(process.env.PLATFORM_DATA_DIR) : path.join(__dirname, ".data"), "family-books");
}

function createFamilyBookStore({ root } = {}) {
  const base = root || defaultRoot();
  const sharesDir = path.join(base, "shares");
  const ordersDir = path.join(base, "orders");
  const indexPath = path.join(base, "index.json");

  function ensure() {
    fs.mkdirSync(sharesDir, { recursive: true, mode: 0o700 });
    fs.mkdirSync(ordersDir, { recursive: true, mode: 0o700 });
    if (!fs.existsSync(indexPath)) writeJson(indexPath, { shares: {}, codes: {}, orders: {} });
  }

  function readIndex() {
    ensure();
    try {
      return JSON.parse(fs.readFileSync(indexPath, "utf8"));
    } catch {
      return { shares: {}, codes: {}, orders: {} };
    }
  }

  function writeJson(filePath, value) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
    const temp = `${filePath}.${crypto.randomBytes(6).toString("hex")}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(value), { mode: 0o600 });
    fs.renameSync(temp, filePath);
  }

  function writeIndex(index) {
    writeJson(indexPath, index);
  }

  function makeToken() {
    return crypto.randomBytes(24).toString("hex");
  }

  function makeCode() {
    let code = "";
    for (let i = 0; i < 8; i += 1) code += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
    return code;
  }

  function parseDataUrl(value) {
    const match = String(value || "").match(/^data:(image\/(?:jpeg|jpg|png));base64,([a-zA-Z0-9+/=\s]+)$/i);
    if (!match) return null;
    const mimeType = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
    const buffer = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
    if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) return null;
    return { mimeType, buffer };
  }

  function publicShare(record, { includePages = false } = {}) {
    if (!record) return null;
    const view = {
      id: record.id,
      token: record.token,
      code: record.code,
      title: record.title,
      className: record.className || "",
      teacherName: record.teacherName || "",
      authorName: record.authorName || "",
      authorIntro: record.authorIntro || "",
      childName: record.childName || "",
      language: record.language || "zh",
      pageCount: record.pages.length,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      kind: record.kind || "class"
    };
    if (includePages) {
      view.pages = record.pages.map((page) => ({
        imageDataUrl: `data:${page.mimeType};base64,${page.buffer.toString("base64")}`,
        studentName: page.studentName || "",
        caption: page.caption || ""
      }));
    }
    return view;
  }

  function loadShareRecord(token, { allowExpired = false, allowPrivate = false, includePages = true } = {}) {
    const safe = String(token || "").replace(/[^a-f0-9]/gi, "");
    if (!safe) return null;
    const metaPath = path.join(sharesDir, safe, "meta.json");
    if (!fs.existsSync(metaPath)) return null;
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    if (meta.revokedAt) return null;
    if (meta.kind === "family-source" && !allowPrivate) return null;
    if (!allowExpired && Date.parse(meta.expiresAt) < Date.now()) return null;
    const pages = (meta.pageFiles || []).map((file, index) => {
      if (!includePages) return { index };
      const filePath = path.join(sharesDir, safe, file.name);
      const buffer = fs.readFileSync(filePath);
      return {
        mimeType: file.mimeType,
        buffer,
        studentName: file.studentName || "",
        caption: file.caption || "",
        index
      };
    });
    return { ...meta, pages };
  }

  function createShare(input = {}) {
    if (["family-preview", "family", "family-source"].includes(input.kind) && input.parentConsent !== true) {
      throw Object.assign(new Error("parent_consent_required"), { statusCode: 400 });
    }
    const pagesIn = Array.isArray(input.pages) ? input.pages : [];
    if (!pagesIn.length) throw Object.assign(new Error("pages_required"), { statusCode: 400 });
    if (pagesIn.length > MAX_PAGES) throw Object.assign(new Error("too_many_pages"), { statusCode: 400 });
    const inspection = inspectParentBookRequest({
      title: input.title,
      childName: input.authorName || input.childName || input.teacherName,
      pages: pagesIn
    });
    if (inspection.blocked) throw Object.assign(new Error(inspection.reasonCode), { statusCode: 422, reasonCode: inspection.reasonCode });

    const parsedPages = pagesIn.map((page, index) => {
      const image = page.buffer && page.mimeType
        ? { buffer: page.buffer, mimeType: page.mimeType }
        : parseDataUrl(page.imageDataUrl);
      if (!image) throw Object.assign(new Error("invalid_image"), { statusCode: 400, page: index });
      inspectStudentName(page.studentName);
      return { ...image, studentName: String(page.studentName || "").trim().slice(0, 40), caption: String(page.caption || "").trim().slice(0, 80) };
    });

    ensure();
    const index = readIndex();
    let token = makeToken();
    while (index.shares[token]) token = makeToken();
    let code = input.kind === "family-source" ? "" : makeCode();
    while (code && index.codes[code]) code = makeCode();

    const id = crypto.randomUUID();
    const manageToken = input.kind === "family-preview" ? makeToken() : "";
    const createdAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + SHARE_TTL_MS).toISOString();
    const dir = path.join(sharesDir, token);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const pageFiles = parsedPages.map((page, i) => {
      const ext = page.mimeType === "image/png" ? ".png" : ".jpg";
      const name = `page-${String(i + 1).padStart(2, "0")}${ext}`;
      fs.writeFileSync(path.join(dir, name), page.buffer, { mode: 0o600 });
      return { name, mimeType: page.mimeType, studentName: page.studentName, caption: page.caption };
    });
    const meta = {
      id,
      token,
      code,
      kind: input.kind === "family-preview" ? "family-preview" : input.kind === "family" ? "family" : input.kind === "family-source" ? "family-source" : "class",
      manageTokenHash: manageToken ? crypto.createHash("sha256").update(manageToken).digest("hex") : "",
      title: String(input.title || "").trim().slice(0, 80),
      className: String(input.className || "").trim().slice(0, 80),
      teacherName: String(input.teacherName || "").trim().slice(0, 80),
      authorName: String(input.authorName || "").trim().slice(0, 80),
      authorIntro: String(input.authorIntro || "").trim().slice(0, 800),
      childName: String(input.childName || "").trim().slice(0, 40),
      language: input.language === "en" ? "en" : "zh",
      createdAt,
      expiresAt,
      pageFiles
    };
    writeJson(path.join(dir, "meta.json"), meta);
    index.shares[token] = { id, code, expiresAt, kind: meta.kind };
    if (code) index.codes[code] = token;
    writeIndex(index);
    return { ...publicShare({ ...meta, pages: parsedPages }, { includePages: false }), manageToken };
  }

  function revokeShare(token, manageToken) {
    const safe = String(token || "");
    if (!/^[a-f0-9]{48}$/i.test(safe) || !/^[a-f0-9]{48}$/i.test(String(manageToken || ""))) return false;
    const metaPath = path.join(sharesDir, safe, "meta.json");
    if (!fs.existsSync(metaPath)) return false;
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    if (!meta.manageTokenHash || meta.revokedAt) return false;
    const actual = Buffer.from(crypto.createHash("sha256").update(manageToken).digest("hex"), "hex");
    const expected = Buffer.from(meta.manageTokenHash, "hex");
    if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return false;
    meta.revokedAt = new Date().toISOString();
    writeJson(metaPath, meta);
    return true;
  }

  function inspectStudentName(value) {
    const result = inspectParentBookRequest({ title: "", pages: [{ filename: value || "", caption: value || "" }] });
    if (result.blocked) throw Object.assign(new Error(result.reasonCode), { statusCode: 422, reasonCode: result.reasonCode });
  }

  function getShareByToken(token, { includePages = false, allowExpired = false, allowPrivate = false } = {}) {
    const record = loadShareRecord(token, { allowExpired, allowPrivate, includePages });
    return record ? publicShare(record, { includePages }) : null;
  }

  function getSharePageByToken(token, index) {
    const record = loadShareRecord(token, { includePages: false });
    const file = record?.pageFiles?.[index];
    if (!file || !Number.isSafeInteger(index) || index < 0) return null;
    const safe = String(token || "").replace(/[^a-f0-9]/gi, "");
    const buffer = fs.readFileSync(path.join(sharesDir, safe, file.name));
    return {
      index,
      imageDataUrl: `data:${file.mimeType};base64,${buffer.toString("base64")}`,
      caption: file.caption || "",
      studentName: file.studentName || ""
    };
  }

  function getShareByCode(code, options) {
    const index = readIndex();
    const token = index.codes[String(code || "").trim().toUpperCase()];
    if (!token) return null;
    return getShareByToken(token, options);
  }

  function listShareIndex() {
    return [];
  }

  function createOrder({ offerId, shareToken, contact, shipping, adultConfirmed, bookSnapshot, locale }) {
    if (shareToken) {
      const share = getShareByToken(shareToken, { allowPrivate: true });
      if (!share) throw Object.assign(new Error("book_unavailable"), { statusCode: 400 });
      if (share.kind === "family-preview") throw Object.assign(new Error("preview_only_share"), { statusCode: 400 });
    }
    const offer = getFamilyBookOffer(offerId);
    if (!offer) throw Object.assign(new Error("invalid_offer"), { statusCode: 400 });
    if (adultConfirmed !== true) throw Object.assign(new Error("adult_confirmation_required"), { statusCode: 400, reasonCode: "adult_confirmation_required" });
    const email = String(contact?.email || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Object.assign(new Error("adult_email_required"), { statusCode: 400, reasonCode: "adult_email_required" });
    const phone = String(shipping?.phone || contact?.phone || "").trim();
    if (offer.kind === "print") {
      const address = {
        name: shipping?.name,
        phone,
        line1: shipping?.line1,
        city: shipping?.city,
        region: shipping?.region,
        postal: shipping?.postal,
        country: shipping?.country
      };
      if (Object.values(address).some((value) => !String(value || "").trim())) {
        throw Object.assign(new Error("shipping_required"), { statusCode: 400, reasonCode: "shipping_required" });
      }
    }
    ensure();
    const id = crypto.randomUUID();
    const grantToken = crypto.randomBytes(24).toString("hex");
    const order = {
      id,
      grantToken,
      offerId: offer.id,
      kind: offer.kind,
      shareToken: String(shareToken || "").replace(/[^a-f0-9]/gi, ""),
      locale: locale === "en" ? "en" : "zh",
      status: "awaiting_payment",
      paid: false,
      contact: {
        name: String(contact?.name || "").trim().slice(0, 80),
        email,
        phone: String(contact?.phone || phone || "").trim().slice(0, 40)
      },
      shipping: offer.kind === "print" ? {
        name: String(shipping.name || "").trim().slice(0, 80),
        phone: phone.slice(0, 40),
        line1: String(shipping.line1 || "").trim().slice(0, 160),
        line2: String(shipping.line2 || "").trim().slice(0, 160),
        city: String(shipping.city || "").trim().slice(0, 80),
        region: String(shipping.region || "").trim().slice(0, 80),
        postal: String(shipping.postal || "").trim().slice(0, 20),
        country: String(shipping.country || "").trim().slice(0, 80)
      } : null,
      cover: offer.cover || "",
      deliveryEmail: "",
      deliveryEmailUpdatedAt: "",
      emailSentAt: "",
      emailSendCount: 0,
      createdAt: new Date().toISOString(),
      paidAt: "",
      stripeSessionId: "",
      wechat: null,
      fulfillment: offer.kind === "print" ? "manual_first_batch" : "digital_download",
      bookSnapshot: bookSnapshot || null
    };
    writeJson(path.join(ordersDir, `${id}.json`), order);
    const index = readIndex();
    index.orders[id] = { grantToken, offerId: offer.id, paid: false };
    writeIndex(index);
    return publicOrder(order);
  }

  function loadOrder(id) {
    const safe = String(id || "").replace(/[^a-zA-Z0-9_-]/g, "");
    const filePath = path.join(ordersDir, `${safe}.json`);
    if (!safe || !fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  }

  function saveOrder(order) {
    writeJson(path.join(ordersDir, `${order.id}.json`), order);
    const index = readIndex();
    index.orders[order.id] = { grantToken: order.grantToken, offerId: order.offerId, paid: order.paid === true };
    writeIndex(index);
    return order;
  }

  function publicOrder(order) {
    if (!order) return null;
    return {
      id: order.id,
      offerId: order.offerId,
      kind: order.kind,
      status: order.status,
      paid: order.paid === true,
      paidAt: order.paidAt || "",
      grantToken: order.paid ? order.grantToken : "",
      fulfillment: order.fulfillment,
      cover: order.cover || "",
      paymentProvider: order.wechat ? "wechat" : order.stripeSessionId ? "stripe" : "",
      shareToken: order.shareToken || "",
      contactEmail: order.contact?.email || "",
      deliveryEmail: order.paid === true ? (order.deliveryEmail || "") : "",
      emailSent: order.paid === true && Boolean(order.emailSentAt),
      shipping: order.shipping,
      createdAt: order.createdAt
    };
  }

  function attachStripeSession(orderId, sessionId) {
    const order = loadOrder(orderId);
    if (!order || order.wechat) return null;
    order.stripeSessionId = stripeObjectId(sessionId, "cs");
    order.status = "awaiting_payment";
    return publicOrder(saveOrder(order));
  }

  function attachWechatPayment(orderId, { appId, openId } = {}) {
    const order = loadOrder(orderId);
    if (!order || order.stripeSessionId || order.wechat || !/^wx[a-fA-F0-9]{16}$/.test(String(appId || "")) || !openId) return null;
    order.wechat = {
      appId,
      tradeNo: order.id.replace(/-/g, ""),
      openIdHash: crypto.createHash("sha256").update(openId).digest("hex"),
      transactionId: ""
    };
    return publicOrder(saveOrder(order));
  }

  function markOrderPaid(orderId, { sessionId, grantToken, paymentIntentId, wechatTradeNo, wechatTransactionId } = {}) {
    const order = loadOrder(orderId);
    if (!order) return null;
    if (["refunded", "disputed", "dispute_lost"].includes(order.status)) return null;
    if (grantToken && grantToken !== order.grantToken) return null;
    if (sessionId && (order.wechat || order.stripeSessionId !== sessionId)) return null;
    if (wechatTradeNo && (!order.wechat || order.wechat.tradeNo !== wechatTradeNo || !wechatTransactionId
      || (order.wechat.transactionId && order.wechat.transactionId !== wechatTransactionId))) return null;
    order.paid = true;
    order.status = "paid";
    order.paidAt ||= new Date().toISOString();
    if (sessionId) order.stripeSessionId = sessionId;
    if (paymentIntentId) order.stripePaymentIntentId = stripeObjectId(paymentIntentId, "pi");
    if (wechatTradeNo) order.wechat.transactionId = wechatTransactionId;
    return publicOrder(saveOrder(order));
  }

  function markWechatRefunded(orderId, transactionId) {
    const order = loadOrder(orderId);
    if (!order?.wechat || order.wechat.transactionId !== transactionId || order.status === "refunded") return null;
    order.paid = false;
    order.status = "refunded";
    return publicOrder(saveOrder(order));
  }

  function updateOrderByPaymentIntent(paymentIntentId, update) {
    const id = stripeObjectId(paymentIntentId, "pi");
    if (!id) return null;
    const index = readIndex();
    for (const orderId of Object.keys(index.orders || {})) {
      const order = loadOrder(orderId);
      if (order?.stripePaymentIntentId !== id) continue;
      if (order.status === "refunded") return publicOrder(order);
      Object.assign(order, update);
      return publicOrder(saveOrder(order));
    }
    return null;
  }

  function markOrderRefunded(paymentIntentId) {
    return updateOrderByPaymentIntent(paymentIntentId, { paid: false, status: "refunded" });
  }

  function markOrderDisputed(paymentIntentId, status) {
    if (!["disputed", "paid", "dispute_lost"].includes(status)) return null;
    return updateOrderByPaymentIntent(paymentIntentId, { paid: status === "paid", status });
  }

  function markOrderPaymentFailed(orderId, sessionId, status) {
    if (!["expired", "payment_failed"].includes(status)) return null;
    const order = loadOrder(orderId);
    if (!order || order.paid || order.stripeSessionId !== sessionId) return null;
    order.status = status;
    return publicOrder(saveOrder(order));
  }

  function getEntitlement({ orderId, grantToken, sessionId }) {
    const order = loadOrder(orderId);
    if (!order) return { paid: false, reason: "order_not_found" };
    if (!grantToken && !sessionId) return { paid: false, reason: "proof_required" };
    if (grantToken && grantToken !== order.grantToken) return { paid: false, reason: "invalid_grant" };
    if (sessionId && order.stripeSessionId !== sessionId) return { paid: false, reason: "session_mismatch" };
    return {
      paid: order.paid === true,
      order: publicOrder(order),
      reason: order.paid === true ? "server_confirmed" : "awaiting_payment"
    };
  }

  function paidOrderForDownload(orderId, grantToken) {
    if (!grantToken) return null;
    const entitlement = getEntitlement({ orderId, grantToken });
    if (!entitlement.paid) return null;
    return loadOrder(orderId);
  }

  function isDeliveryEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
  }

  function saveDeliveryEmail(orderId, grantToken, email) {
    const order = paidOrderForDownload(orderId, grantToken);
    if (!order) return null;
    if (order.kind !== "digital") {
      throw Object.assign(new Error("This paid order is a manual print request, not an emailed PDF."), { statusCode: 400, code: "not_digital" });
    }
    const cleaned = String(email || "").trim().slice(0, 120);
    if (!isDeliveryEmail(cleaned)) {
      throw Object.assign(new Error("A delivery email is required before the official PDF can be sent."), { statusCode: 400, code: "delivery_email_required" });
    }
    order.deliveryEmail = cleaned;
    order.deliveryEmailUpdatedAt = new Date().toISOString();
    return publicOrder(saveOrder(order));
  }

  function markDeliveryEmailSent(orderId) {
    const order = loadOrder(orderId);
    if (!order || order.paid !== true || !order.deliveryEmail) return null;
    order.emailSentAt = new Date().toISOString();
    order.emailSendCount = Number(order.emailSendCount || 0) + 1;
    return saveOrder(order);
  }

  return {
    MAX_PAGES,
    SHARE_TTL_MS,
    attachStripeSession,
    attachWechatPayment,
    createOrder,
    createShare,
    getEntitlement,
    getShareByCode,
    getSharePageByToken,
    getShareByToken,
    listShareIndex,
    loadOrder,
    markDeliveryEmailSent,
    markOrderPaid,
    markOrderDisputed,
    markOrderPaymentFailed,
    markOrderRefunded,
    markWechatRefunded,
    paidOrderForDownload,
    publicOrder,
    saveDeliveryEmail,
    publicShare,
    revokeShare
  };
}

module.exports = { createFamilyBookStore, MAX_PAGES, SHARE_TTL_MS: 60 * 24 * 60 * 60 * 1000 };
