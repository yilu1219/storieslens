const crypto = require("crypto");

const SESSION_COOKIE = "storieslens_wechat_service";
const STATE_COOKIE = "storieslens_wechat_state";

function cookie(request, name) {
  const value = String(request.headers.cookie || "").split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return value ? value.slice(name.length + 1) : "";
}

function safeReturnPath(value) {
  const path = String(value || "");
  if (!path.startsWith("/") || path.startsWith("//") || /[\r\n\\]/.test(path)) return "/照片成为电子书";
  try {
    const url = new URL(path, "https://www.storieslens.com");
    return ["/照片成为电子书", "/photos-to-ebook", "/book-share"].includes(decodeURIComponent(url.pathname))
      ? `${url.pathname}${url.search}` : "/照片成为电子书";
  } catch { return "/照片成为电子书"; }
}

function sessionKey(secret) {
  return crypto.createHash("sha256").update(secret).digest();
}

function sealOpenId(openId, secret) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", sessionKey(secret), iv);
  const body = JSON.stringify({ openId, expiresAt: Date.now() + 2 * 60 * 60 * 1000 });
  const encrypted = Buffer.concat([cipher.update(body), cipher.final()]);
  return [iv, encrypted, cipher.getAuthTag()].map((part) => part.toString("base64url")).join(".");
}

function readOpenId(request, secret) {
  if (!secret) return "";
  try {
    const [iv, encrypted, tag] = cookie(request, SESSION_COOKIE).split(".").map((part) => Buffer.from(part, "base64url"));
    if (iv.length !== 12 || tag.length !== 16) return "";
    const decipher = crypto.createDecipheriv("aes-256-gcm", sessionKey(secret), iv);
    decipher.setAuthTag(tag);
    const payload = JSON.parse(Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8"));
    return payload.expiresAt > Date.now() && /^[A-Za-z0-9_-]{8,128}$/.test(payload.openId) ? payload.openId : "";
  } catch { return ""; }
}

function stateCookie(nextPath, secret) {
  const state = crypto.randomBytes(16).toString("hex");
  const payload = Buffer.from(JSON.stringify({ state, next: safeReturnPath(nextPath), at: Date.now() })).toString("base64url");
  const signature = crypto.createHmac("sha256", sessionKey(secret)).update(payload).digest("base64url");
  return { state, header: `${STATE_COOKIE}=${payload}.${signature}; Max-Age=300; Path=/; HttpOnly; Secure; SameSite=Lax` };
}

function readState(request, state, secret) {
  try {
    const [encoded, signature] = cookie(request, STATE_COOKIE).split(".");
    const actualSignature = Buffer.from(signature || "", "base64url");
    const expectedSignature = crypto.createHmac("sha256", sessionKey(secret)).update(encoded || "").digest();
    if (actualSignature.length !== expectedSignature.length || !crypto.timingSafeEqual(actualSignature, expectedSignature)) return "";
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    const actual = Buffer.from(String(payload.state || ""));
    const expected = Buffer.from(String(state || ""));
    return actual.length === expected.length && actual.length === 32 && crypto.timingSafeEqual(actual, expected)
      && Date.now() - payload.at < 300_000 ? safeReturnPath(payload.next) : "";
  } catch { return ""; }
}

function openIdCookie(openId, secret) {
  return `${SESSION_COOKIE}=${sealOpenId(openId, secret)}; Max-Age=7200; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

const clearStateCookie = `${STATE_COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`;

module.exports = { safeReturnPath, readOpenId, stateCookie, readState, openIdCookie, clearStateCookie };
