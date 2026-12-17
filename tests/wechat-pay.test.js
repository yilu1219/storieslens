const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { Readable } = require("node:stream");
const test = require("node:test");
const { createFamilyBookStore } = require("../family-book-store");
const { createFamilyBookApi } = require("../family-book-api");
const { wechatConfig, exchangeOpenId, createWechatPrepay, decryptNotification, paymentMatchesOrder } = require("../wechat-pay");
const { readOpenId, stateCookie, readState, openIdCookie } = require("../wechat-service-session");

test("service and mini payments share verified orders, and forged notices cannot unlock a book", async (t) => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const merchantPrivateKey = privateKey.export({ format: "pem", type: "pkcs8" });
  const wechatPublicKey = publicKey.export({ format: "pem", type: "spki" });
  const env = {
    WECHAT_PAY_ENABLED: "true", WECHAT_PAY_MCH_ID: "1234567890", WECHAT_PAY_CERT_SERIAL: "TEST_SERIAL",
    WECHAT_PAY_PRIVATE_KEY: merchantPrivateKey, WECHAT_PAY_PUBLIC_KEY_ID: "PUB_KEY_ID_TEST",
    WECHAT_PAY_PUBLIC_KEY: wechatPublicKey, WECHAT_PAY_API_V3_KEY: "0123456789abcdef0123456789abcdef",
    WECHAT_SERVICE_APP_ID: "wx1234567890abcdef", WECHAT_SERVICE_APP_SECRET: "service-secret",
    WECHAT_MINI_APP_ID: "wxabcdef1234567890", WECHAT_MINI_APP_SECRET: "mini-secret",
    WECHAT_OAUTH_COOKIE_SECRET: "a-long-cookie-secret-that-is-at-least-32-characters", PUBLIC_BASE_URL: "https://www.storieslens.com"
  };
  const service = wechatConfig("service", env);
  const mini = wechatConfig("mini", env);
  assert.equal(service.ready, true);
  assert.equal(mini.ready, true);
  assert.equal(wechatConfig("service", { ...env, WECHAT_PAY_ENABLED: "false" }).ready, false);
  assert.equal(wechatConfig("service", { ...env, WECHAT_PAY_ENABLED: "false" }).configured, true);
  const openId = "adult_openid_123456";
  const identityFetch = async (url) => {
    assert.match(url, /^https:\/\/api\.weixin\.qq\.com\/sns\//);
    return { ok: true, json: async () => ({ openid: openId }) };
  };
  assert.equal(await exchangeOpenId("service", "code12345", service, identityFetch), openId);
  assert.equal(await exchangeOpenId("mini", "code12345", mini, identityFetch), openId);

  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "storieslens-wechat-pay-"));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  const books = createFamilyBookStore({ root: dataDir });
  const order = books.createOrder({ offerId: "family-digital", contact: { email: "parent@example.test" }, adultConfirmed: true });
  assert.equal(books.getEntitlement({ orderId: order.id }).reason, "proof_required");
  books.attachWechatPayment(order.id, { appId: service.appId, openId });
  const stored = books.loadOrder(order.id);

  const signedHeaders = (body) => {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const nonce = "test-notification";
    return {
      "wechatpay-timestamp": timestamp, "wechatpay-nonce": nonce,
      "wechatpay-serial": service.publicKeyId,
      "wechatpay-signature": crypto.sign("RSA-SHA256", Buffer.from(`${timestamp}\n${nonce}\n${body}\n`), merchantPrivateKey).toString("base64")
    };
  };
  const prepayFetch = async (url, options) => {
    assert.equal(url, "https://api.mch.weixin.qq.com/v3/pay/transactions/jsapi");
    const submitted = JSON.parse(options.body);
    assert.equal(submitted.amount.total, 1990);
    assert.equal(submitted.payer.openid, openId);
    assert.equal(submitted.out_trade_no, stored.wechat.tradeNo);
    const responseBody = JSON.stringify({ prepay_id: "wxprepay123" });
    return { ok: true, text: async () => responseBody, headers: { get: (name) => signedHeaders(responseBody)[name.toLowerCase()] } };
  };
  const params = await createWechatPrepay(stored, openId, service, prepayFetch);
  assert.equal(params.package, "prepay_id=wxprepay123");
  assert.equal(crypto.verify("RSA-SHA256", Buffer.from(`${service.appId}\n${params.timeStamp}\n${params.nonceStr}\n${params.package}\n`), wechatPublicKey, Buffer.from(params.paySign, "base64")), true);

  const payment = { appid: service.appId, mchid: service.merchantId, out_trade_no: stored.wechat.tradeNo,
    transaction_id: "4200000000000000012345678901", trade_state: "SUCCESS", trade_type: "JSAPI",
    amount: { total: 1990, currency: "CNY" }, payer: { openid: openId } };
  const nonce = "123456789012";
  const cipher = crypto.createCipheriv("aes-256-gcm", Buffer.from(service.apiV3Key), Buffer.from(nonce));
  cipher.setAAD(Buffer.from("transaction"));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payment)), cipher.final(), cipher.getAuthTag()]);
  const body = JSON.stringify({ event_type: "TRANSACTION.SUCCESS", resource: { algorithm: "AEAD_AES_256_GCM", nonce,
    associated_data: "transaction", ciphertext: encrypted.toString("base64") } });
  const notice = decryptNotification(body, signedHeaders(body), service);
  assert.equal(paymentMatchesOrder(notice.data, stored, service), true);
  assert.equal(paymentMatchesOrder({ ...notice.data, amount: { total: 1, currency: "CNY" } }, stored, service), false);
  assert.throws(() => decryptNotification(`${body} `, signedHeaders(body), service), /signature/i);
  books.markOrderPaid(order.id, { wechatTradeNo: stored.wechat.tradeNo, wechatTransactionId: payment.transaction_id });
  assert.equal(books.getEntitlement({ orderId: order.id }).paid, false);
  assert.equal(books.getEntitlement({ orderId: order.id, grantToken: stored.grantToken }).paid, true);
  books.markWechatRefunded(order.id, payment.transaction_id);
  assert.equal(books.getEntitlement({ orderId: order.id, grantToken: stored.grantToken }).paid, false);

  const state = stateCookie("/book-share?t=secret", service.cookieSecret);
  const stateRequest = { headers: { cookie: state.header.split(";")[0] } };
  assert.equal(readState(stateRequest, state.state, service.cookieSecret), "/book-share?t=secret");
  assert.equal(readState(stateRequest, "wrong", service.cookieSecret), "");
  const sessionRequest = { headers: { cookie: openIdCookie(openId, service.cookieSecret).split(";")[0] } };
  assert.equal(readOpenId(sessionRequest, service.cookieSecret), openId);

  const share = books.createShare({ kind: "class", title: "A class book", pages: [{
    imageDataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7l3iMAAAAFElEQVR42mNkYGD4z0AEYBxVSFUAANcABfkcTksAAAAASUVORK5CYII="
  }] });
  let requestBody;
  let checkoutOrder;
  const apiFetch = async (url, options) => {
    let responseBody;
    if (url.endsWith("/v3/pay/transactions/jsapi")) {
      assert.equal(JSON.parse(options.body).amount.total, 1990);
      responseBody = JSON.stringify({ prepay_id: "wxanotherprepay123" });
    } else if (url.includes("/v3/pay/transactions/out-trade-no/")) {
      responseBody = JSON.stringify({ ...payment, out_trade_no: checkoutOrder.wechat.tradeNo });
    } else throw new Error(`Unexpected URL: ${url}`);
    const headers = signedHeaders(responseBody);
    return { ok: true, text: async () => responseBody, headers: { get: (name) => headers[name.toLowerCase()] } };
  };
  const api = createFamilyBookApi({ store: books, env, fetchImpl: apiFetch,
    readJsonBody: async () => requestBody, consumeRateLimit: () => true,
    sendJson: (response, status, body) => { response.status = status; response.body = body; }
  });
  async function call(method, route, body) {
    requestBody = body;
    const response = {};
    await api.handle({ method, headers: { cookie: sessionRequest.headers.cookie } }, response, new URL(route, "https://www.storieslens.com"));
    return response;
  }
  const denied = await call("POST", "/api/family-book/wechat/checkout", { channel: "service", offerId: "family-digital" });
  assert.equal(denied.status, 400);
  const started = await call("POST", "/api/family-book/wechat/checkout", {
    channel: "service", offerId: "family-digital", shareToken: share.token,
    adultConfirmed: true, contact: { email: "adult@example.test" }
  });
  assert.equal(started.status, 201);
  checkoutOrder = books.loadOrder(started.body.orderId);
  assert.equal(checkoutOrder.paid, false);
  assert.equal((await call("GET", `/api/family-book/entitlement?order=${checkoutOrder.id}`)).body.paid, false);
  const confirmed = await call("GET", `/api/family-book/entitlement?order=${checkoutOrder.id}&grant=${started.body.claimToken}`);
  assert.equal(confirmed.body.paid, true);
  assert.equal(books.loadOrder(checkoutOrder.id).wechat.transactionId, payment.transaction_id);

  const callbackStarted = await call("POST", "/api/family-book/wechat/checkout", {
    channel: "service", offerId: "family-digital", shareToken: share.token,
    adultConfirmed: true, contact: { email: "adult@example.test" }
  });
  assert.equal(callbackStarted.status, 201);
  const callbackOrder = books.loadOrder(callbackStarted.body.orderId);
  const callbackPayment = { ...payment, out_trade_no: callbackOrder.wechat.tradeNo, transaction_id: "4200000000000000012345678902" };
  const callbackCipher = crypto.createCipheriv("aes-256-gcm", Buffer.from(service.apiV3Key), Buffer.from(nonce));
  callbackCipher.setAAD(Buffer.from("transaction"));
  const callbackEncrypted = Buffer.concat([callbackCipher.update(JSON.stringify(callbackPayment)), callbackCipher.final(), callbackCipher.getAuthTag()]);
  const callbackBody = JSON.stringify({ event_type: "TRANSACTION.SUCCESS", resource: {
    algorithm: "AEAD_AES_256_GCM", nonce, associated_data: "transaction", ciphertext: callbackEncrypted.toString("base64")
  } });
  async function notify(bodyText, headers) {
    const request = Readable.from([bodyText]);
    request.method = "POST";
    request.headers = headers;
    const response = {};
    await api.handle(request, response, new URL("/api/family-book/wechat/notify", "https://www.storieslens.com"));
    return response;
  }
  assert.equal((await notify(`${callbackBody} `, signedHeaders(callbackBody))).status, 400);
  assert.equal(books.loadOrder(callbackOrder.id).paid, false);
  env.WECHAT_PAY_ENABLED = "false"; // Closing new checkout must not strand an already charged parent.
  assert.equal((await notify(callbackBody, signedHeaders(callbackBody))).status, 200);
  assert.equal(books.loadOrder(callbackOrder.id).paid, true);
  assert.equal((await notify(callbackBody, signedHeaders(callbackBody))).status, 200);
});
