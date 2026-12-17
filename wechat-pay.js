const crypto = require("crypto");
const { getFamilyBookOffer } = require("./family-book-catalog");

const API_ORIGIN = "https://api.mch.weixin.qq.com";
const IDENTITY_ORIGIN = "https://api.weixin.qq.com";

function pem(value) {
  return String(value || "").replace(/\\n/g, "\n").trim();
}

function wechatConfig(channel, env = process.env) {
  const prefix = channel === "service" ? "WECHAT_SERVICE" : channel === "mini" ? "WECHAT_MINI" : "";
  const appId = String(env[`${prefix}_APP_ID`] || "").trim();
  const appSecret = String(env[`${prefix}_APP_SECRET`] || "").trim();
  const merchantId = String(env.WECHAT_PAY_MCH_ID || "").trim();
  const certSerial = String(env.WECHAT_PAY_CERT_SERIAL || "").trim();
  const privateKey = pem(env.WECHAT_PAY_PRIVATE_KEY);
  const publicKeyId = String(env.WECHAT_PAY_PUBLIC_KEY_ID || "").trim();
  const publicKey = pem(env.WECHAT_PAY_PUBLIC_KEY);
  const apiV3Key = String(env.WECHAT_PAY_API_V3_KEY || "").trim();
  const cookieSecret = String(env.WECHAT_OAUTH_COOKIE_SECRET || "").trim();
  let origin = "";
  try {
    const url = new URL(env.PUBLIC_BASE_URL);
    if (url.protocol === "https:") origin = url.origin;
  } catch {}
  const configured = Boolean(prefix && /^wx[a-fA-F0-9]{16}$/.test(appId) && appSecret && /^\d{8,15}$/.test(merchantId)
    && certSerial && privateKey && publicKeyId && publicKey && apiV3Key.length === 32 && origin
    && (channel !== "service" || cookieSecret.length >= 32));
  return {
    channel, appId, appSecret, merchantId, certSerial, privateKey, publicKeyId, publicKey, apiV3Key, cookieSecret, origin,
    configured,
    ready: configured && env.WECHAT_PAY_ENABLED === "true"
  };
}

function requireReady(config) {
  if (!config.ready) throw Object.assign(new Error("WeChat Pay is not connected yet."), { statusCode: 503, code: "WECHAT_PAY_NOT_CONFIGURED" });
}

function requireConfigured(config) {
  if (!config.configured) throw Object.assign(new Error("WeChat Pay is not configured."), { statusCode: 503, code: "WECHAT_PAY_NOT_CONFIGURED" });
}

function sign(message, privateKey) {
  return crypto.sign("RSA-SHA256", Buffer.from(message, "utf8"), privateKey).toString("base64");
}

function header(headers, name) {
  if (typeof headers?.get === "function") return headers.get(name) || "";
  return String(headers?.[name.toLowerCase()] || headers?.[name] || "");
}

function verifyWechatSignature(rawBody, headers, config, nowSeconds = Math.floor(Date.now() / 1000)) {
  const timestamp = header(headers, "Wechatpay-Timestamp");
  const nonce = header(headers, "Wechatpay-Nonce");
  const serial = header(headers, "Wechatpay-Serial");
  const signature = header(headers, "Wechatpay-Signature");
  const seconds = Number(timestamp);
  if (!Number.isSafeInteger(seconds) || Math.abs(nowSeconds - seconds) > 300 || !nonce || serial !== config.publicKeyId || !signature) {
    throw Object.assign(new Error("WeChat Pay signature is invalid."), { statusCode: 400, code: "WECHAT_SIGNATURE_INVALID" });
  }
  let valid = false;
  try {
    valid = crypto.verify("RSA-SHA256", Buffer.from(`${timestamp}\n${nonce}\n${rawBody}\n`, "utf8"), config.publicKey, Buffer.from(signature, "base64"));
  } catch {}
  if (!valid) throw Object.assign(new Error("WeChat Pay signature is invalid."), { statusCode: 400, code: "WECHAT_SIGNATURE_INVALID" });
}

async function wechatApi(method, path, body, config, fetchImpl = fetch) {
  requireConfigured(config);
  const rawBody = body ? JSON.stringify(body) : "";
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = crypto.randomBytes(16).toString("hex");
  const signature = sign(`${method}\n${path}\n${timestamp}\n${nonce}\n${rawBody}\n`, config.privateKey);
  const authorization = `WECHATPAY2-SHA256-RSA2048 mchid="${config.merchantId}",nonce_str="${nonce}",timestamp="${timestamp}",serial_no="${config.certSerial}",signature="${signature}"`;
  const response = await fetchImpl(`${API_ORIGIN}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      Authorization: authorization,
      "Wechatpay-Serial": config.publicKeyId,
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    ...(body ? { body: rawBody } : {})
  });
  const rawResponse = await response.text();
  if (response.ok) verifyWechatSignature(rawResponse, response.headers, config);
  if (!response.ok) throw Object.assign(new Error("WeChat Pay could not complete this request."), { statusCode: 502, code: "WECHAT_API_FAILED" });
  try { return JSON.parse(rawResponse); }
  catch { throw Object.assign(new Error("WeChat Pay returned an invalid response."), { statusCode: 502, code: "WECHAT_RESPONSE_INVALID" }); }
}

async function exchangeOpenId(channel, code, config, fetchImpl = fetch) {
  requireReady(config);
  if (!/^[A-Za-z0-9_-]{6,200}$/.test(String(code || ""))) {
    throw Object.assign(new Error("WeChat authorization code is missing."), { statusCode: 400, code: "WECHAT_CODE_INVALID" });
  }
  const path = channel === "service" ? "/sns/oauth2/access_token" : "/sns/jscode2session";
  const query = new URLSearchParams({ appid: config.appId, secret: config.appSecret, grant_type: "authorization_code" });
  query.set(channel === "service" ? "code" : "js_code", code);
  const response = await fetchImpl(`${IDENTITY_ORIGIN}${path}?${query}`);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.errcode || !/^[A-Za-z0-9_-]{8,128}$/.test(String(payload.openid || ""))) {
    throw Object.assign(new Error("WeChat authorization did not complete."), { statusCode: 401, code: "WECHAT_AUTH_FAILED" });
  }
  return payload.openid;
}

function tradeNo(orderId) {
  const value = String(orderId || "").replace(/-/g, "");
  if (!/^[a-f0-9]{32}$/i.test(value)) throw new Error("Invalid order ID");
  return value;
}

function paymentParams(prepayId, config) {
  if (!/^wx[A-Za-z0-9]+$/.test(String(prepayId || ""))) throw Object.assign(new Error("WeChat Pay returned an invalid prepay ID."), { statusCode: 502 });
  const timeStamp = String(Math.floor(Date.now() / 1000));
  const nonceStr = crypto.randomBytes(16).toString("hex");
  const packageValue = `prepay_id=${prepayId}`;
  return {
    appId: config.appId, timeStamp, nonceStr, package: packageValue, signType: "RSA",
    paySign: sign(`${config.appId}\n${timeStamp}\n${nonceStr}\n${packageValue}\n`, config.privateKey)
  };
}

async function createWechatPrepay(order, openId, config, fetchImpl = fetch) {
  requireReady(config);
  const offer = getFamilyBookOffer(order.offerId);
  if (!offer) throw Object.assign(new Error("Invalid book offer."), { statusCode: 400 });
  const payload = await wechatApi("POST", "/v3/pay/transactions/jsapi", {
    appid: config.appId,
    mchid: config.merchantId,
    description: offer.nameZh,
    out_trade_no: tradeNo(order.id),
    notify_url: `${config.origin}/api/family-book/wechat/notify`,
    amount: { total: offer.amountMinorCny, currency: "CNY" },
    payer: { openid: openId }
  }, config, fetchImpl);
  return paymentParams(payload.prepay_id, config);
}

async function queryWechatOrder(order, config, fetchImpl = fetch) {
  return wechatApi("GET", `/v3/pay/transactions/out-trade-no/${tradeNo(order.id)}?mchid=${config.merchantId}`, null, config, fetchImpl);
}

function decryptNotification(rawBody, headers, config) {
  requireConfigured(config);
  verifyWechatSignature(rawBody, headers, config);
  const event = JSON.parse(rawBody);
  if (!["TRANSACTION.SUCCESS", "REFUND.SUCCESS"].includes(event.event_type) || event.resource?.algorithm !== "AEAD_AES_256_GCM") {
    throw Object.assign(new Error("Unsupported WeChat Pay notification."), { statusCode: 400, code: "WECHAT_EVENT_INVALID" });
  }
  const resource = event.resource;
  const ciphertext = Buffer.from(String(resource.ciphertext || ""), "base64");
  if (ciphertext.length <= 16 || !/^[A-Za-z0-9]{12}$/.test(String(resource.nonce || ""))) {
    throw Object.assign(new Error("Invalid WeChat Pay notification."), { statusCode: 400, code: "WECHAT_EVENT_INVALID" });
  }
  const decipher = crypto.createDecipheriv("aes-256-gcm", Buffer.from(config.apiV3Key, "utf8"), Buffer.from(resource.nonce, "utf8"));
  decipher.setAAD(Buffer.from(String(resource.associated_data || ""), "utf8"));
  decipher.setAuthTag(ciphertext.subarray(-16));
  const data = JSON.parse(Buffer.concat([decipher.update(ciphertext.subarray(0, -16)), decipher.final()]).toString("utf8"));
  return { type: event.event_type, data };
}

function paymentMatchesOrder(payment, order, config) {
  const offer = getFamilyBookOffer(order?.offerId);
  return Boolean(offer && order?.wechat?.appId === config.appId && order.wechat.tradeNo === tradeNo(order.id)
    && payment?.appid === config.appId && payment.mchid === config.merchantId
    && payment.out_trade_no === order.wechat.tradeNo && payment.trade_state === "SUCCESS"
    && payment.trade_type === "JSAPI" && payment.amount?.total === offer.amountMinorCny
    && payment.amount?.currency === "CNY" && /^[0-9]{10,40}$/.test(String(payment.transaction_id || ""))
    && crypto.createHash("sha256").update(String(payment.payer?.openid || "")).digest("hex") === order.wechat.openIdHash);
}

module.exports = { wechatConfig, verifyWechatSignature, exchangeOpenId, tradeNo, createWechatPrepay, queryWechatOrder, decryptNotification, paymentMatchesOrder, paymentParams };
