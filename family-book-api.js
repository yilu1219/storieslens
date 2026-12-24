const { buildParentBookPdf } = require("./parent-book-pdf");
const { createFamilyBookStore } = require("./family-book-store");
const { familyCheckoutStatus, entitlementFromQuery, createFamilyCheckoutSession, retrieveStripeCheckoutSession, familyPaymentMatchesOrder } = require("./family-book-payments");
const { getFamilyBookOffer } = require("./family-book-catalog");
const { inspectParentBookRequest } = require("./parent-book-safety");
const { mailConfigured, sendPaidBookPdf } = require("./family-book-mail");
const { extractScanFromImage, logExtractFailure, parseImageDataUrl, unavailableMessage } = require("./pdf-craft-extract");
const { illustrateFromReference } = require("./book-illustration");
const QRCode = require("qrcode");

function createFamilyBookApi({ store, sendJson, sendBinary, readJsonBody, consumeRateLimit, publicBaseUrl, env = process.env, fetchImpl = fetch, extractScan, illustrate } = {}) {
  const books = store || createFamilyBookStore();
  const scan = extractScan || ((image) => extractScanFromImage({ buffer: image.buffer, mimeType: image.mimeType, env }));
  const paint = illustrate || ((image, text) => illustrateFromReference({
    buffer: image.buffer,
    mimeType: image.mimeType,
    text,
    env,
    fetchImpl
  }));

  async function officialPdfForOrder(order) {
    const savedBook = books.getOrderBook(order) || (order.shareToken && books.getShareByToken(order.shareToken, { includePages: true }));
    if (!savedBook?.pages?.length) {
      throw Object.assign(new Error("The saved book for this paid order is no longer available."), { statusCode: 409, code: "book_unavailable" });
    }
    const pages = savedBook.pages;
    const title = savedBook.title;
    const authorName = savedBook.authorName;
    const childName = savedBook.childName;
    const language = savedBook.language || order.locale;
    const inspection = inspectParentBookRequest({ title, childName: authorName || childName, pages });
    if (inspection.blocked) {
      throw Object.assign(new Error("This photo cannot be used."), { statusCode: 422, reasonCode: inspection.reasonCode });
    }
    return buildParentBookPdf({
      title: title || order.offerId,
      childName: authorName || childName,
      language,
      pages,
      filenameHint: title
    });
  }

  function noIndex(response) {
    response.setHeader?.("X-Robots-Tag", "noindex, nofollow, noarchive");
  }

  async function handle(request, response, requestUrl) {
    const pathName = requestUrl.pathname;

    if (pathName === "/api/family-book/pricing" && request.method === "GET") {
      sendJson(response, 200, familyCheckoutStatus(env));
      return true;
    }

    if (pathName === "/api/family-book/extract" && request.method === "POST") {
      if (consumeRateLimit && !consumeRateLimit(request, response, { bucket: "family-book-extract", limit: 30, windowMs: 60 * 60 * 1000 })) return true;
      try {
        const body = await readJsonBody(request, 8_000_000);
        const image = parseImageDataUrl(body.imageDataUrl);
        if (!image) {
          sendJson(response, 400, {
            engine: "pdf-craft",
            status: "uncertain",
            text: "",
            images: [],
            blocks: [],
            uncertain: true,
            rewritten: false,
            reason: "invalid_image",
            error: "A PNG or JPEG photo is required."
          });
          return true;
        }
        const result = await scan(image);
        const statusCode = result.status === "unavailable" ? 501 : result.status === "ok" ? 200 : 422;
        sendJson(response, statusCode, {
          engine: "pdf-craft",
          status: result.status,
          text: result.text || "",
          images: result.images || [],
          blocks: Array.isArray(result.blocks) ? result.blocks : [],
          uncertain: result.status !== "ok",
          rewritten: false,
          reason: result.reason,
          error: result.status === "unavailable" ? unavailableMessage(result.reason) : undefined
        });
      } catch (error) {
        logExtractFailure({
          reason: "pdf_craft_failed",
          errorType: error?.name || "Error",
          message: error?.message || ""
        });
        sendJson(response, 422, {
          engine: "pdf-craft",
          status: "uncertain",
          text: "",
          images: [],
          blocks: [],
          uncertain: true,
          rewritten: false,
          reason: "pdf_craft_failed",
          error: "pdf-craft could not read this photo. The original is still available."
        });
      }
      return true;
    }

    if (pathName === "/api/family-book/illustrate" && request.method === "POST") {
      if (consumeRateLimit && !consumeRateLimit(request, response, { bucket: "family-book-illustrate", limit: 20, windowMs: 60 * 60 * 1000 })) return true;
      try {
        const body = await readJsonBody(request, 8_000_000);
        const image = parseImageDataUrl(body.imageDataUrl);
        if (!image) {
          sendJson(response, 400, {
            status: "failed",
            reason: "invalid_image",
            imageDataUrl: "",
            error: "A PNG or JPEG drawing is required."
          });
          return true;
        }
        const result = await paint(image, String(body.text || "").slice(0, 280));
        const statusCode = result.status === "unavailable" ? 501 : result.status === "ok" ? 200 : 422;
        sendJson(response, statusCode, {
          status: result.status,
          reason: result.reason,
          imageDataUrl: result.status === "ok" ? result.imageDataUrl : "",
          error: result.status === "unavailable"
            ? "Polished illustrations are not configured. Set ARK_API_KEY or VOLCENGINE_ARK_API_KEY for Volcengine Ark Seedream, or BOOK_ILLUSTRATION_API_KEY. If that Novita key is empty and PDF_CRAFT_OCR_BASE_URL is a novita.ai host, PDF_CRAFT_OCR_API_KEY is reused. The straightened original artwork is still used."
            : undefined
        });
      } catch (error) {
        logExtractFailure({
          reason: "illustration_failed",
          errorType: error?.name || "Error",
          message: error?.message || ""
        });
        sendJson(response, 422, {
          status: "failed",
          reason: "illustration_failed",
          imageDataUrl: "",
          error: "A polished illustration was not created. The straightened original artwork is still used."
        });
      }
      return true;
    }

    if (pathName === "/api/family-book/shares" && request.method === "POST") {
      if (consumeRateLimit && !consumeRateLimit(request, response, { bucket: "family-book-share", limit: 20, windowMs: 60 * 60 * 1000 })) return true;
      try {
        const body = await readJsonBody(request, 28_000_000);
        const share = books.createShare(body);
        const origin = String(publicBaseUrl || process.env.PUBLIC_BASE_URL || "").replace(/\/+$/, "") || "";
        const sharePath = `/book-share?t=${encodeURIComponent(share.token)}`;
        const codePath = `/book-share?c=${encodeURIComponent(share.code)}`;
        const shareUrl = origin ? `${origin}${sharePath}` : new URL(sharePath, requestUrl.origin).href;
        sendJson(response, 201, {
          share,
          sharePath,
          codePath,
          shareUrl,
          qrDataUrl: share.kind === "family-preview" ? await QRCode.toDataURL(shareUrl, { margin: 2, width: 256 }) : "",
          codeUrl: origin ? `${origin}${codePath}` : codePath,
          noticeZh: "这是一条私密链接，不会出现在公开目录或搜索结果里。任何拿到链接的人都可以预览这本书。",
          noticeEn: "This is a private link. It is not listed publicly or submitted to search. Anyone with the link can preview the book."
        });
      } catch (error) {
        sendJson(response, error.statusCode || 400, { error: error.message || "share_failed", reasonCode: error.reasonCode || error.message });
      }
      return true;
    }

    const shareMatch = pathName.match(/^\/api\/family-book\/shares\/([a-f0-9]+)$/i);
    if (shareMatch && request.method === "DELETE") {
      const body = await readJsonBody(request, 1000).catch(() => ({}));
      const revoked = books.revokeShare(shareMatch[1], body.manageToken);
      sendJson(response, revoked ? 200 : 403, { revoked });
      return true;
    }
    if (shareMatch && request.method === "GET") {
      noIndex(response);
      const share = books.getShareByToken(shareMatch[1], { includePages: true });
      if (!share) {
        sendJson(response, 404, { error: "This private book link was not found or has expired." });
        return true;
      }
      sendJson(response, 200, { share, robots: "noindex" });
      return true;
    }

    const codeMatch = pathName.match(/^\/api\/family-book\/codes\/([A-Z0-9]{6,12})$/i);
    if (codeMatch && request.method === "GET") {
      noIndex(response);
      const share = books.getShareByCode(codeMatch[1], { includePages: true });
      if (!share) {
        sendJson(response, 404, { error: "This private book code was not found or has expired." });
        return true;
      }
      sendJson(response, 200, { share, robots: "noindex" });
      return true;
    }

    if (pathName === "/api/family-book/checkout" && request.method === "POST") {
      if (consumeRateLimit && !consumeRateLimit(request, response, { bucket: "family-book-checkout", limit: 12, windowMs: 60 * 60 * 1000 })) return true;
      try {
        const body = await readJsonBody(request, 40_000_000);
        const pricing = familyCheckoutStatus(env);
        if (body.adultConfirmed !== true) {
          sendJson(response, 400, { code: "adult_confirmation_required", error: "An adult must confirm this purchase. Children should not check out.", checkoutConfigured: pricing.checkoutConfigured, paid: false });
          return true;
        }
        const offer = getFamilyBookOffer(body.offerId);
        if (!offer) {
          sendJson(response, 400, { error: "Choose the digital edition, softcover, or premium hardcover.", paid: false });
          return true;
        }
        if (!pricing.offers.find((item) => item.id === offer.id)?.checkoutReady) {
          sendJson(response, 503, {
            code: "STRIPE_NOT_CONFIGURED",
            error: pricing.noticeEn,
            errorZh: pricing.noticeZh,
            checkoutConfigured: false,
            paid: false,
            prices: pricing.offers
          });
          return true;
        }
        const sharedBook = body.shareToken ? books.getShareByToken(body.shareToken, { includePages: true }) : null;
        if (!body.bookSnapshot && !sharedBook?.pages?.length) {
          sendJson(response, 400, { code: "book_required", error: "Save a book before checkout.", paid: false });
          return true;
        }
        const order = books.createOrder({
          offerId: offer.id,
          shareToken: body.shareToken,
          contact: body.contact,
          shipping: body.shipping,
          adultConfirmed: body.adultConfirmed,
          bookSnapshot: body.bookSnapshot || (sharedBook && {
            title: sharedBook.title,
            authorName: sharedBook.authorName,
            childName: sharedBook.childName,
            language: sharedBook.language,
            pages: sharedBook.pages
          }),
          locale: body.locale
        });
        const session = await createFamilyCheckoutSession({
          env,
          fetchImpl,
          order,
          offer,
          successPath: body.returnPath || "/照片成为电子书",
          cancelPath: body.cancelPath || body.returnPath || "/照片成为电子书"
        });
        books.attachStripeSession(order.id, session.id);
        sendJson(response, 201, { checkoutUrl: session.url, sessionId: session.id, orderId: order.id, checkoutConfigured: true, paid: false });
      } catch (error) {
        sendJson(response, error.statusCode || 400, { code: error.code || error.reasonCode || "checkout_failed", error: error.message || "checkout_failed", paid: false, checkoutConfigured: familyCheckoutStatus(env).checkoutConfigured });
      }
      return true;
    }

    if (pathName === "/api/family-book/entitlement" && request.method === "GET") {
      const claimed = entitlementFromQuery(requestUrl.searchParams);
      const orderId = String(requestUrl.searchParams.get("order") || requestUrl.searchParams.get("orderId") || "");
      const grantToken = String(requestUrl.searchParams.get("grant") || "");
      const sessionId = claimed.sessionId;
      if (!orderId && !sessionId) {
        sendJson(response, 200, { paid: false, claimedByPage: claimed.claimedByPage, reason: claimed.reason, checkoutConfigured: familyCheckoutStatus(env).checkoutConfigured });
        return true;
      }
      let entitlement = orderId ? books.getEntitlement({ orderId, grantToken, sessionId }) : { paid: false, reason: "order_required" };
      if (!entitlement.paid && sessionId) {
        try {
          const session = await retrieveStripeCheckoutSession({ env, sessionId, fetchImpl });
          const matchedOrder = session.orderId ? books.getEntitlement({ orderId: session.orderId, sessionId: session.id }).order : null;
          if (familyPaymentMatchesOrder(session, matchedOrder, env)) {
            books.attachStripeSession(session.orderId, session.id);
            entitlement = books.markOrderPaid(session.orderId, { sessionId: session.id, paymentIntentId: session.paymentIntentId })
              ? books.getEntitlement({ orderId: session.orderId, sessionId: session.id })
              : entitlement;
          }
        } catch (error) {
          sendJson(response, error.statusCode === 503 ? 200 : (error.statusCode || 200), {
            paid: false,
            claimedByPage: claimed.claimedByPage,
            reason: error.code || entitlement.reason || "unverified",
            checkoutConfigured: familyCheckoutStatus(env).checkoutConfigured,
            error: error.statusCode === 503 ? undefined : error.message
          });
          return true;
        }
      }
      sendJson(response, 200, {
        paid: entitlement.paid === true,
        claimedByPage: claimed.claimedByPage,
        reason: entitlement.paid ? "server_confirmed" : (entitlement.reason || claimed.reason),
        order: entitlement.order || null,
        checkoutConfigured: familyCheckoutStatus(env).checkoutConfigured
      });
      return true;
    }

    if (pathName === "/api/family-book/download" && request.method === "POST") {
      if (consumeRateLimit && !consumeRateLimit(request, response, { bucket: "family-book-download", limit: 20, windowMs: 60 * 60 * 1000 })) return true;
      try {
        const body = await readJsonBody(request, 28_000_000);
        const order = books.paidOrderForDownload(body.orderId, body.grantToken);
        if (!order) {
          sendJson(response, 402, { paid: false, sent: false, error: "This download is not unlocked. A success page is not proof of payment." });
          return true;
        }
        if (order.kind !== "digital") {
          sendJson(response, 400, { error: "This paid order is a manual print request, not a digital download." });
          return true;
        }
        if (!order.deliveryEmail) {
          sendJson(response, 409, {
            paid: true,
            sent: false,
            code: "delivery_email_required",
            error: "Confirm a delivery email before downloading the official PDF. A success page does not send the file.",
            errorZh: "请先确认接收邮箱，再下载正式 PDF。成功页不会发信。"
          });
          return true;
        }
        const result = await officialPdfForOrder(order);
        sendBinary(response, {
          buffer: result.buffer,
          contentType: "application/pdf",
          filename: result.filename,
          fallbackName: "storieslens-book.pdf"
        });
      } catch (error) {
        sendJson(response, error.statusCode || 400, { error: error.message || "download_failed", paid: false, code: error.code || error.reasonCode });
      }
      return true;
    }

    if (pathName === "/api/family-book/email" && request.method === "POST") {
      if (consumeRateLimit && !consumeRateLimit(request, response, { bucket: "family-book-email", limit: 8, windowMs: 60 * 60 * 1000 })) return true;
      let emailSaved = false;
      let paidOrderId = "";
      try {
        const body = await readJsonBody(request, 28_000_000);
        const order = books.paidOrderForDownload(body.orderId, body.grantToken);
        if (!order) {
          sendJson(response, 402, {
            paid: false,
            sent: false,
            emailSaved: false,
            error: "The official PDF is not emailed until the server confirms payment. A success page or query string is not proof."
          });
          return true;
        }
        paidOrderId = order.id;
        const saved = books.saveDeliveryEmail(order.id, body.grantToken, body.email);
        emailSaved = true;
        if (!mailConfigured(env)) {
          sendJson(response, 503, {
            paid: true,
            sent: false,
            emailSaved: true,
            code: "EMAIL_NOT_CONFIGURED",
            deliveryEmail: saved.deliveryEmail,
            error: "Email delivery is not configured. Payment is confirmed and the address is saved, but the PDF was not sent.",
            errorZh: "付款已确认，邮箱也已保存。服务器还没接通发信，正式 PDF 这次没有发出。"
          });
          return true;
        }
        const latest = books.loadOrder(order.id);
        const result = await officialPdfForOrder(latest);
        await sendPaidBookPdf({
          env,
          fetchImpl,
          to: latest.deliveryEmail,
          filename: result.filename,
          pdfBuffer: result.buffer,
          title: latest.bookSnapshot?.title || latest.offerId,
          orderId: latest.id,
          attempt: Number(latest.emailSendCount || 0) + 1
        });
        books.markDeliveryEmailSent(latest.id);
        sendJson(response, 200, {
          paid: true,
          sent: true,
          emailSaved: true,
          deliveryEmail: latest.deliveryEmail
        });
      } catch (error) {
        if (!emailSaved && paidOrderId) emailSaved = Boolean(books.loadOrder(paidOrderId)?.deliveryEmail);
        sendJson(response, error.statusCode || 400, {
          paid: Boolean(paidOrderId),
          sent: false,
          emailSaved,
          code: error.code || error.reasonCode || "email_failed",
          error: error.message || "email_failed"
        });
      }
      return true;
    }

    return false;
  }

  return { handle, store: books };
}

module.exports = { createFamilyBookApi };
