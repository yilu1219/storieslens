(() => {
  "use strict";

  function inWeChat() {
    return /MicroMessenger/i.test(navigator.userAgent || "") && !/miniProgram/i.test(navigator.userAgent || "");
  }

  async function prepare() {
    if (!inWeChat()) return false;
    const response = await fetch("/api/family-book/wechat/session");
    const session = await response.json();
    if (!session.ready) return false;
    if (!session.authenticated) {
      const next = `${location.pathname}${location.search}`;
      location.assign(`/api/family-book/wechat/oauth/start?next=${encodeURIComponent(next)}`);
      return false;
    }
    return true;
  }

  async function createCheckout(body) {
    const response = await fetch("/api/family-book/wechat/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, channel: "service" })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.paymentParams || !result.orderId || !result.claimToken) {
      throw new Error(result.error || "WeChat Pay is unavailable.");
    }
    return result;
  }

  function requestPayment(params) {
    return new Promise((resolve, reject) => {
      const invoke = () => window.WeixinJSBridge.invoke("getBrandWCPayRequest", params, (result) => {
        resolve(result?.err_msg === "get_brand_wcpay_request:ok");
      });
      if (window.WeixinJSBridge) invoke();
      else {
        const timer = setTimeout(() => reject(new Error("WeChat Pay did not open.")), 10_000);
        document.addEventListener("WeixinJSBridgeReady", () => { clearTimeout(timer); invoke(); }, { once: true });
      }
    });
  }

  window.StoriesLensWechatBook = { inWeChat, prepare, createCheckout, requestPayment };
})();
