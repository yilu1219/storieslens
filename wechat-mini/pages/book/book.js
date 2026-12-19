const API = "https://www.storieslens.com";

function request(path, method = "GET", data, responseType = "text") {
  return new Promise((resolve, reject) => wx.request({
    url: `${API}${path}`, method, data, responseType,
    header: { "Content-Type": "application/json" },
    success: (response) => response.statusCode >= 200 && response.statusCode < 300
      ? resolve(response.data)
      : reject(new Error(response.data?.error || `Request failed (${response.statusCode})`)),
    fail: reject
  }));
}

function loginCode() {
  return new Promise((resolve, reject) => wx.login({ success: (result) => result.code ? resolve(result.code) : reject(new Error("微信登录失败")), fail: reject }));
}

function payment(params) {
  return new Promise((resolve, reject) => wx.requestPayment({
    timeStamp: params.timeStamp, nonceStr: params.nonceStr, package: params.package,
    signType: params.signType, paySign: params.paySign,
    success: resolve, fail: reject
  }));
}

Page({
  data: {
    title: "", authorName: "", photos: [], pageIndex: 0, shareToken: "", bookCode: "", email: "",
    adultConfirmed: false, payReady: false, purchaseAllowed: false, paid: false, emailSaved: false, busy: false, status: ""
  },

  onLoad(options) {
    this.order = null;
    request("/api/family-book/pricing").then((pricing) => {
      this.setData({ payReady: pricing.wechatPay?.miniReady === true });
    }).catch(() => {});
    let scene = "";
    try { scene = decodeURIComponent(String(options.scene || "")); } catch {}
    const token = String(options.t || scene.match(/^t=([a-f0-9]{48})$/i)?.[1] || "");
    const code = String(options.c || scene.match(/^(?:c=)?([A-Z0-9]{8})$/i)?.[1] || "").toUpperCase();
    if (/^[a-f0-9]{48}$/i.test(token)) this.loadShare(token, "token");
    else if (/^[A-Z0-9]{8}$/i.test(code)) this.loadShare(code, "code");
  },

  onShareAppMessage() {
    return this.data.shareToken
      ? { title: `${this.data.title || "StoriesLens"} · 私密绘本`, path: `/pages/book/book?t=${this.data.shareToken}` }
      : { title: "StoriesLens · 打开私密故事书", path: "/pages/book/book" };
  },

  setStatus(message) { this.setData({ status: String(message || "") }); },
  onBookCode(event) { this.setData({ bookCode: event.detail.value.toUpperCase() }); },
  openCode() {
    const code = this.data.bookCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(code)) return this.setStatus("请输入 8 位私密书码。");
    this.loadShare(code, "code");
  },
  onEmail(event) { this.setData({ email: event.detail.value.trim() }); },
  toggleAdult() { this.setData({ adultConfirmed: !this.data.adultConfirmed }); },
  previous() { this.showPage(Math.max(0, this.data.pageIndex - 1)); },
  next() { this.showPage(Math.min(this.data.photos.length - 1, this.data.pageIndex + 1)); },
  async showPage(index) {
    this.setData({ pageIndex: index });
    if (this.data.photos[index]?.src) return;
    try {
      const result = await request(`/api/family-book/shares/${this.data.shareToken}/pages/${index}`);
      const page = result.page;
      const match = String(page.imageDataUrl || "").match(/^data:image\/(png|jpeg);base64,(.+)$/);
      if (!match) throw new Error("图片格式暂不支持。");
      const file = `${wx.env.USER_DATA_PATH}/storieslens-${this.data.shareToken.slice(0, 8)}-${index}.${match[1] === "png" ? "png" : "jpg"}`;
      wx.getFileSystemManager().writeFileSync(file, match[2], "base64");
      this.setData({ [`photos[${index}]`]: { src: file, caption: page.caption || "" } });
    } catch (error) { this.setStatus(error.message || "这一页暂时无法打开。"); }
  },
  previewImage(event) {
    const index = Number(event.currentTarget.dataset.index);
    const src = this.data.photos[index]?.src;
    if (src) wx.previewImage({ current: src, urls: [src] });
  },

  async loadShare(value, kind) {
    this.setData({ busy: true, status: "正在打开私密绘本…" });
    try {
      const path = kind === "token" ? `/api/family-book/shares/${value}` : `/api/family-book/codes/${value}`;
      const result = await request(`${path}?meta=1`);
      const share = result.share;
      if (!share?.pageCount) throw new Error("这本书不存在或链接已过期。");
      const photos = Array.from({ length: share.pageCount }, () => ({ src: "", caption: "" }));
      this.setData({ title: share.title, authorName: share.authorName || "", shareToken: share.token,
        purchaseAllowed: ["class", "family"].includes(share.kind), photos, pageIndex: 0, status: "私密绘本已打开。" });
      await this.showPage(0);
      const saved = wx.getStorageSync(`storieslens-order-${share.token}`);
      if (saved?.orderId && saved.claimToken) {
        this.order = saved;
        await this.verifyPayment();
      }
    } catch (error) { this.setStatus(error.message || "私密绘本打开失败。"); }
    finally { this.setData({ busy: false }); }
  },

  async pay() {
    if (this.data.busy || !this.data.payReady) return;
    if (!this.data.adultConfirmed) return this.setStatus("请由家长确认付款。");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.data.email)) return this.setStatus("请填写有效的家长邮箱。");
    this.setData({ busy: true, status: "正在打开微信支付…" });
    try {
      const code = await loginCode();
      const result = await request("/api/family-book/wechat/checkout", "POST", {
        channel: "mini", loginCode: code, offerId: "family-digital", shareToken: this.data.shareToken,
        adultConfirmed: true, contact: { email: this.data.email }, locale: "zh"
      });
      this.order = { orderId: result.orderId, claimToken: result.claimToken };
      wx.setStorageSync(`storieslens-order-${this.data.shareToken}`, this.order);
      try { await payment(result.paymentParams); } catch (_error) { this.setStatus("支付尚未完成，书仍可免费预览。"); return; }
      for (let attempt = 0; attempt < 10; attempt += 1) {
        if (await this.verifyPayment()) return;
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
      this.setStatus("支付结果仍在确认，请稍后重新打开这本书。");
    } catch (error) { this.setStatus(error.message || "微信支付暂不可用。"); }
    finally { this.setData({ busy: false }); }
  },

  async verifyPayment() {
    if (!this.order) return false;
    const result = await request(`/api/family-book/entitlement?order=${encodeURIComponent(this.order.orderId)}&grant=${encodeURIComponent(this.order.claimToken)}`);
    const paid = result.paid === true && result.reason === "server_confirmed";
    this.setData({ paid, emailSaved: Boolean(result.order?.deliveryEmail), status: paid ? "服务器已确认付款。请确认邮箱后领取正式 PDF。" : this.data.status });
    return paid;
  },

  async sendEmail() {
    if (!this.order || !this.data.paid) return;
    this.setData({ busy: true, status: "正在发送正式 PDF…" });
    try {
      const result = await request("/api/family-book/email", "POST", {
        orderId: this.order.orderId, grantToken: this.order.claimToken, email: this.data.email,
        title: this.data.title, language: "zh"
      });
      this.setData({ emailSaved: result.emailSaved === true, status: result.sent ? "正式 PDF 已发送到家长邮箱。" : "邮箱已保存，但 PDF 暂未发出。" });
    } catch (error) { this.setStatus(error.message || "发送失败，付款记录仍保留。"); }
    finally { this.setData({ busy: false }); }
  },

  async openPdf() {
    if (!this.order || !this.data.paid || !this.data.emailSaved) return;
    this.setData({ busy: true, status: "正在打开正式 PDF…" });
    try {
      const buffer = await request("/api/family-book/download", "POST", {
        orderId: this.order.orderId, grantToken: this.order.claimToken, title: this.data.title, language: "zh"
      }, "arraybuffer");
      const file = `${wx.env.USER_DATA_PATH}/storieslens-book-${this.order.orderId}.pdf`;
      wx.getFileSystemManager().writeFileSync(file, buffer);
      await new Promise((resolve, reject) => wx.openDocument({ filePath: file, fileType: "pdf", success: resolve, fail: reject }));
      this.setStatus("正式 PDF 已打开。");
    } catch (error) { this.setStatus(error.message || "PDF 打开失败，请从邮箱下载。"); }
    finally { this.setData({ busy: false }); }
  }
});
