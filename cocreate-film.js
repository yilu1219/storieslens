(() => {
  "use strict";

  const LOCALE_KEY = "storieslens_locale";
  const MEMBER_KEY = "storieslens_cocreate_film_member";
  const copy = {
    zh: {
      "brand-sub": "共创电影",
      kicker: "CO-CREATE A FILM · 共创电影",
      title: "邀请同伴一起加场景，一键做成短片",
      lede: "创建私密小组，邀请同伴写场景、加入画作。完成后可做免费动态短片，或由成人用视频点数生成 AI 电影。",
      "create-kicker": "创建私密共创小组",
      "title-label": "电影标题",
      "style-label": "风格（选填）",
      "name-label": "你的署名",
      "adult-confirm": "我是成年人，负责组织这个小组。孩子可以一起加场景，但不会在这里付款。",
      create: "创建并得到分享链接",
      "join-kicker": "加入这部共创电影",
      "join-adult": "我已了解这是私密共创。署名请用名字或昵称，不要写完整法定姓名。",
      join: "加入小组",
      "share-ready": "把这条私密链接或短码发给同伴。不会出现在公开目录或搜索结果。",
      "copy-share": "复制链接",
      "add-kicker": "添加一个场景",
      "scene-label": "动作或对白",
      photo: "可选：添加一张照片",
      "safety-notice": "请上传画作或非真人素材，不要上传真人肖像、证件、联系方式或二维码。",
      "photo-consent": "我已取得创作者及其监护人许可：这张画可用于本私密小组；若发起人选择 AI 电影，也可由国内视频服务处理。不上传真人肖像。",
      "add-scene": "加入这一场",
      "make-film": "免费做动态短片",
      "make-ai-film": "用视频点数做 AI 电影",
      "ai-model-label": "AI 视频模型",
      "ai-model-seedance": "Seedance 2.0 Mini · 每镜头 1 点",
      "ai-model-vidu": "Vidu Q4 Preview · 每镜头 1 点",
      "ai-artwork-consent": "我确认用于 AI 电影的画面是画作或已获授权的非真人素材，不含真人肖像。",
      "ai-need-artwork": "请先确认画面不含真人肖像；真人素材需要另外的授权流程。",
      "ai-need-scenes": "AI 电影需要 1–6 个场景，每场都要有画作或图片。请先完成共创场景。",
      "ai-need-contributor-consent": "部分场景未取得 AI 处理许可。请邀请贡献者在新小组中重新提交并确认许可。",
      "ai-need-region": "请登录中国大陆成人账号使用国内 AI 视频。",
      "ai-need-credit": "视频点数不足。请先在账号中补充点数。",
      "ai-confirm": "将为 {count} 个场景生成 AI 镜头，预计使用 {count} 个视频点数。请确认所有成员已完成场景。继续吗？",
      "ai-progress": "正在生成第 {current}/{count} 个 AI 镜头…",
      "ai-assembling": "镜头已完成，正在合成共创电影…",
      "ai-ready": "AI 电影已完成，可以在本页播放并分享私密链接。",
      "film-kicker": "成片预览",
      "download-film": "保存或分享这部短片",
      "pay-note": "动态短片免费。AI 电影按生成的镜头使用视频点数；每个 5 秒镜头需 1 点。只有登录的成人发起人可以启动。",
      "trust-private": "默认私密 · 不公开列表",
      "trust-free": "创建、加入和预览免费",
      "title-placeholder": "例如：我们的夜晚冒险",
      "style-placeholder": "例如：温暖、安静、水彩感",
      "name-placeholder": "名字或昵称",
      "scene-placeholder": "写下这一场里发生了什么，或一句对白",
      "created": "私密小组已创建。把链接发给同伴，然后开始加场景。",
      "joined": "你已加入。可以添加场景，或一键做成电影。",
      "scene-added": "这一场已加入。顺序会保持稳定，需要时可用箭头微调。",
      "film-working": "正在做成电影…",
      "film-ready": "短片已准备好，可在本页播放。",
      "copied": "链接已复制。",
      "need-title": "请先填写电影标题。",
      "need-adult": "请先确认你是成年人。",
      "need-name": "请先留下署名（名字或昵称即可）。",
      "need-member": "请先加入这个私密小组。",
      "need-scene": "请先写一句场景，或添加一张照片。",
      "need-consent": "使用照片前，请确认你是成年人并已获得许可。",
      "need-scenes": "请至少加入一个场景，再做成电影。",
      blocked: "这段文字或这张照片不能使用。请不要上传证件、学生证，或带有电话、地址、邮箱、二维码的内容。",
      unsupported: "请选择 JPG、PNG、WEBP、HEIC 或 HEIF 图片。",
      "photo-chosen": "已选择一张照片，将在本机去掉拍摄信息。",
      "wechat-film": "短片可在本页直接播放。微信 iOS 往往无法直接下载文件：请长按视频尝试保存，或点击右上角 ···，选择“在浏览器中打开”后再保存。",
      "group-meta": "{count} 位成员 · {scenes} 个场景",
      "join-lede": "你正在打开《{title}》的私密共创。加入后即可添加场景。",
      missing: "找不到这个私密小组，或链接已经过期。",
      failed: "暂时无法完成，请再试一次。",
      up: "上移",
      down: "下移",
      "no-photo": "文字场景",
      docTitle: "共创电影 · StoriesLens"
    },
    en: {
      "brand-sub": "Co-create a film",
      kicker: "CO-CREATE A FILM",
      title: "Invite someone to add scenes, then make a short film in one tap",
      lede: "Create a private group. Invite others to write scenes and add artwork. Make a free motion film, or let an adult use video credits to create an AI film.",
      "create-kicker": "Create a private group",
      "title-label": "Film title",
      "style-label": "Style (optional)",
      "name-label": "Your display name",
      "adult-confirm": "I am an adult organizing this group. Children may add scenes, but they will not pay here.",
      create: "Create and get a share link",
      "join-kicker": "Join this co-created film",
      "join-adult": "I understand this is a private group. Use a first name or nickname, not a full legal name.",
      join: "Join the group",
      "share-ready": "Send this private link or short code to a partner. It is not listed publicly or submitted to search.",
      "copy-share": "Copy link",
      "add-kicker": "Add a scene",
      "scene-label": "Action or dialogue",
      photo: "Optional: add a photo",
      "safety-notice": "Upload artwork or non-person images. Do not upload real-person likenesses, IDs, contact details, or QR codes.",
      "photo-consent": "I have the creator's and guardian's permission to use this artwork in the private group and, if chosen, for AI film processing by the Mainland video provider. No real-person likenesses.",
      "add-scene": "Add this scene",
      "make-film": "Make a free motion film",
      "make-ai-film": "Make an AI film with video credits",
      "ai-model-label": "AI video model",
      "ai-model-seedance": "Seedance 2.0 Mini · 1 credit per clip",
      "ai-model-vidu": "Vidu Q4 Preview · 1 credit per clip",
      "ai-artwork-consent": "I confirm the AI film uses artwork or licensed non-person images, with no real person's likeness.",
      "ai-need-artwork": "Please confirm the images contain no real person's likeness. Real-person references need a separate permission process.",
      "ai-need-scenes": "An AI film needs 1–6 scenes, each with a drawing or image. Finish the shared scenes first.",
      "ai-need-contributor-consent": "Some scenes lack permission for AI processing. Ask their contributors to resubmit them with consent in a new group.",
      "ai-need-region": "Sign in with an adult-owned Mainland account to use Mainland AI video.",
      "ai-need-credit": "Not enough video credits. Add credits to your account first.",
      "ai-confirm": "Generate AI clips for {count} scenes? Estimated cost: {count} video credits. Confirm all contributors have finished their scenes before continuing.",
      "ai-progress": "Generating AI clip {current}/{count}…",
      "ai-assembling": "Clips are ready. Assembling the co-created film…",
      "ai-ready": "The AI film is ready. Play it here or share the private link.",
      "film-kicker": "Film preview",
      "download-film": "Save or share this film",
      "pay-note": "The motion film is free. An AI film uses one video credit per five-second clip. Only the signed-in adult creator can start it.",
      "trust-private": "Private by default · not listed",
      "trust-free": "Create, join, and preview are free",
      "title-placeholder": "For example: Our Night Adventure",
      "style-placeholder": "For example: warm, quiet, watercolor",
      "name-placeholder": "First name or nickname",
      "scene-placeholder": "Write what happens in this scene, or a line of dialogue",
      "created": "The private group is ready. Send the link, then start adding scenes.",
      "joined": "You have joined. Add a scene, or make the film in one tap.",
      "scene-added": "Scene added. The order stays stable; use the arrows if you need to adjust it.",
      "film-working": "Making the film…",
      "film-ready": "The film is ready and can be played on this page.",
      "copied": "Link copied.",
      "need-title": "Please enter a film title first.",
      "need-adult": "Please confirm you are an adult first.",
      "need-name": "Please leave a display name (a first name or nickname is enough).",
      "need-member": "Please join this private group first.",
      "need-scene": "Please write a scene, or add a photo, first.",
      "need-consent": "Before using a photo, please confirm you are an adult and have permission.",
      "need-scenes": "Please add at least one scene before making the film.",
      blocked: "That text or photo cannot be used. Please do not upload identity documents, school IDs, or contact information.",
      unsupported: "Please choose a JPG, PNG, WEBP, HEIC, or HEIF image.",
      "photo-chosen": "A photo was selected and will have camera details removed on this device.",
      "wechat-film": "You can play the film on this page. WeChat on iOS often blocks file downloads: try a long press on the video, or tap ··· and choose Open in Browser to save it.",
      "group-meta": "{count} members · {scenes} scenes",
      "join-lede": "You are opening the private co-created film “{title}”. Join to add scenes.",
      missing: "This private group was not found, or the link has expired.",
      failed: "That could not be completed. Please try again.",
      up: "Up",
      down: "Down",
      "no-photo": "Text scene",
      docTitle: "Co-create a film · StoriesLens"
    }
  };

  const els = {
    status: document.querySelector("[data-status]"),
    videoNote: document.querySelector("[data-video-note]"),
    createCard: document.querySelector("[data-create-card]"),
    joinCard: document.querySelector("[data-join-card]"),
    groupCard: document.querySelector("[data-group-card]"),
    filmCard: document.querySelector("[data-film-card]"),
    title: document.querySelector("[data-title]"),
    style: document.querySelector("[data-style]"),
    displayName: document.querySelector("[data-display-name]"),
    adultConfirm: document.querySelector("[data-adult-confirm]"),
    create: document.querySelector("[data-create]"),
    joinName: document.querySelector("[data-join-name]"),
    joinAdult: document.querySelector("[data-join-adult]"),
    join: document.querySelector("[data-join]"),
    joinLede: document.querySelector("[data-join-lede]"),
    groupTitle: document.querySelector("[data-group-title]"),
    groupMeta: document.querySelector("[data-group-meta]"),
    shareUrl: document.querySelector("[data-share-url]"),
    shareCode: document.querySelector("[data-share-code]"),
    copyShare: document.querySelector("[data-copy-share]"),
    sceneList: document.querySelector("[data-scene-list]"),
    sceneText: document.querySelector("[data-scene-text]"),
    sceneImage: document.querySelector("[data-scene-image]"),
    photoConsent: document.querySelector("[data-photo-consent]"),
    imageName: document.querySelector("[data-image-name]"),
    addScene: document.querySelector("[data-add-scene]"),
    makeFilm: document.querySelector("[data-make-film]"),
    makeAiFilm: document.querySelector("[data-make-ai-film]"),
    aiModelRow: document.querySelector("[data-ai-model-row]"),
    aiVideoTier: document.querySelector("[data-ai-video-tier]"),
    aiConsentRow: document.querySelector("[data-ai-consent-row]"),
    aiArtworkConsent: document.querySelector("[data-ai-artwork-consent]"),
    filmMode: document.querySelector("[data-film-mode]"),
    filmVideo: document.querySelector("[data-film-video]"),
    filmHelp: document.querySelector("[data-film-help]"),
    downloadFilm: document.querySelector("[data-download-film]")
  };

  const state = {
    locale: "zh",
    group: null,
    memberToken: "",
    pendingImage: "",
    pendingFileName: "",
    videoStatus: null,
    sharePath: "",
    filmUrl: ""
  };

  const t = (key, vars) => {
    const table = copy[state.locale] || copy.zh;
    let value = table[key] || copy.en[key] || key;
    if (vars) Object.keys(vars).forEach((name) => { value = value.replaceAll(`{${name}}`, String(vars[name])); });
    return value;
  };

  const isWeChat = () => /MicroMessenger/i.test(navigator.userAgent || "");

  function detectLocale() {
    try {
      const stored = localStorage.getItem(LOCALE_KEY);
      if (stored === "zh" || stored === "en") return stored;
    } catch (_error) {}
    const ua = navigator.userAgent || "";
    const wechatLang = ua.match(/Language\/([a-zA-Z0-9_-]+)/i);
    if (wechatLang) return /^zh/i.test(wechatLang[1]) ? "zh" : "en";
    const languages = [navigator.language, ...(navigator.languages || [])].filter(Boolean).map((item) => String(item).toLowerCase());
    if (languages.some((item) => item.startsWith("zh"))) return "zh";
    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (/Shanghai|Chongqing|Urumqi|Hong_Kong|Taipei|Macau/i.test(timeZone)) return "zh";
    } catch (_error) {}
    return "en";
  }

  function setStatus(message, isError = false) {
    els.status.textContent = message || "";
    els.status.classList.toggle("is-error", Boolean(isError));
  }

  function tokenFromLocation() {
    const params = new URLSearchParams(location.search);
    const pathCode = location.pathname.match(/^\/f\/([A-Za-z0-9]+)$/i)?.[1];
    return {
      token: params.get("t") || "",
      code: (params.get("c") || pathCode || "").toUpperCase()
    };
  }

  function memberStorageKey(token) {
    return `${MEMBER_KEY}:${token}`;
  }

  function saveMember(token, memberToken) {
    state.memberToken = memberToken;
    try { localStorage.setItem(memberStorageKey(token), memberToken); } catch (_error) {}
  }

  function loadMember(token) {
    try { return localStorage.getItem(memberStorageKey(token)) || ""; } catch (_error) { return ""; }
  }

  function applyLocale(next) {
    state.locale = next === "en" ? "en" : "zh";
    document.documentElement.lang = state.locale === "zh" ? "zh-CN" : "en";
    document.title = state.group?.title || t("docTitle");
    document.querySelectorAll("[data-i18n]").forEach((node) => { node.textContent = t(node.dataset.i18n); });
    document.querySelectorAll("[data-locale]").forEach((button) => {
      const active = button.dataset.locale === state.locale;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    els.title.placeholder = t("title-placeholder");
    els.style.placeholder = t("style-placeholder");
    els.displayName.placeholder = t("name-placeholder");
    els.joinName.placeholder = t("name-placeholder");
    els.sceneText.placeholder = t("scene-placeholder");
    if (state.videoStatus) {
      els.videoNote.textContent = state.locale === "zh" ? state.videoStatus.noticeZh : state.videoStatus.noticeEn;
    }
    renderGroup();
    try { localStorage.setItem(LOCALE_KEY, state.locale); } catch (_error) {}
  }

  async function toJpegDataUrl(file) {
    const artwork = window.StoriesLensArtworkSafety;
    let source = "";
    if (artwork?.removeMetadata) {
      const sanitized = await artwork.removeMetadata(file);
      source = sanitized.dataUrl;
    } else {
      source = URL.createObjectURL(file);
    }
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("invalid_image"));
      img.src = source;
    });
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth || image.width;
    canvas.height = image.naturalHeight || image.height;
    const context = canvas.getContext("2d", { alpha: false });
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.86);
  }

  function inspect(text, filename) {
    const safety = window.StoriesLensParentBookSafety;
    if (!safety?.inspectParentBookUpload) return { blocked: false };
    return safety.inspectParentBookUpload({ filename, caption: text, title: state.group?.title || els.title.value });
  }

  function renderGroup() {
    const group = state.group;
    if (!group) return;
    els.groupCard.hidden = false;
    els.groupTitle.textContent = group.title;
    els.groupMeta.textContent = [group.style, t("group-meta", { count: group.memberCount, scenes: group.scenes.length })].filter(Boolean).join(" · ");
    const canMakeAiFilm = Boolean(state.videoStatus?.creditVideoAvailable && group.you?.isCreator);
    els.makeAiFilm.hidden = !canMakeAiFilm;
    els.aiConsentRow.hidden = !canMakeAiFilm;
    els.aiModelRow.hidden = !canMakeAiFilm;
    const mini = els.aiVideoTier.querySelector('option[value="mini"]');
    const vidu = els.aiVideoTier.querySelector('option[value="vidu"]');
    mini.disabled = !state.videoStatus?.seedanceVideoAvailable;
    mini.hidden = mini.disabled;
    vidu.disabled = !state.videoStatus?.viduVideoAvailable;
    vidu.hidden = vidu.disabled;
    if (els.aiVideoTier.selectedOptions[0]?.disabled) els.aiVideoTier.value = mini.disabled ? "vidu" : "mini";
    const url = new URL(state.sharePath || `/cocreate-film?t=${group.token}`, location.origin).href;
    els.shareUrl.textContent = url;
    els.shareCode.textContent = group.code;
    els.sceneList.innerHTML = "";
    group.scenes.forEach((scene, index) => {
      const item = document.createElement("li");
      item.className = "scene-item";
      let media;
      if (scene.imageDataUrl) {
        media = document.createElement("img");
        media.src = scene.imageDataUrl;
        media.alt = "";
      } else {
        media = document.createElement("div");
        media.className = "film-frame";
        media.style.cssText = "width:96px;height:54px;aspect-ratio:auto;display:grid;place-items:center;color:#f4efe6;font-size:11px";
        media.textContent = t("no-photo");
      }
      const description = document.createElement("p");
      description.append(document.createTextNode(scene.text || ""), document.createElement("br"));
      const byline = document.createElement("small");
      byline.textContent = `${scene.displayName || ""} · ${index + 1}`;
      description.append(byline);
      const controls = document.createElement("div");
      controls.className = "order-buttons";
      for (const direction of ["up", "down"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "secondary";
        button.dataset.move = direction;
        button.dataset.id = scene.id;
        button.textContent = t(direction);
        controls.append(button);
      }
      item.append(media, description, controls);
      els.sceneList.append(item);
    });
    els.sceneList.querySelectorAll("[data-move]").forEach((button) => {
      button.addEventListener("click", () => void moveScene(button.dataset.id, button.dataset.move));
    });
    if (group.film?.ready) showFilm(group.film);
  }

  function showFilm(film) {
    els.filmCard.hidden = false;
    els.filmMode.textContent = state.locale === "zh" ? (film.labelZh || "") : (film.labelEn || "");
    if (!els.filmMode.textContent && state.videoStatus) {
      els.filmMode.textContent = state.locale === "zh" ? state.videoStatus.noticeZh : state.videoStatus.noticeEn;
    }
    const url = new URL(film.url, location.origin).href;
    state.filmUrl = url;
    els.filmVideo.src = url;
    els.filmHelp.textContent = isWeChat() ? t("wechat-film") : "";
  }

  async function loadStatus() {
    try {
      const response = await fetch("/api/cocreate-film/status");
      state.videoStatus = await response.json();
    } catch (_error) {
      state.videoStatus = { aiVideoConfigured: false, noticeZh: "", noticeEn: "" };
    }
    els.videoNote.textContent = state.locale === "zh" ? state.videoStatus.noticeZh : state.videoStatus.noticeEn;
    renderGroup();
  }

  async function loadGroup() {
    const { token, code } = tokenFromLocation();
    if (!token && !code) return;
    els.createCard.hidden = true;
    const path = token
      ? `/api/cocreate-film/groups/${encodeURIComponent(token)}`
      : `/api/cocreate-film/codes/${encodeURIComponent(code)}`;
    const memberGuess = token ? loadMember(token) : "";
    const response = await fetch(`${path}${memberGuess ? `?member=${encodeURIComponent(memberGuess)}` : ""}`);
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.group) {
      setStatus(t("missing"), true);
      return;
    }
    state.group = result.group;
    state.sharePath = result.sharePath || `/cocreate-film?t=${result.group.token}`;
    state.memberToken = memberGuess || loadMember(result.group.token);
    if (state.memberToken && result.group.you) {
      els.joinCard.hidden = true;
      renderGroup();
      setStatus(t("joined"));
    } else if (state.memberToken) {
      // token may not match after expiry; ask to join again
      state.memberToken = "";
      els.joinCard.hidden = false;
      els.joinLede.textContent = t("join-lede", { title: result.group.title });
    } else {
      els.joinCard.hidden = false;
      els.joinLede.textContent = t("join-lede", { title: result.group.title });
    }
    document.title = result.group.title || t("docTitle");
  }

  async function createGroup() {
    if (!els.title.value.trim()) return setStatus(t("need-title"), true);
    if (!els.adultConfirm.checked) return setStatus(t("need-adult"), true);
    if (!els.displayName.value.trim()) return setStatus(t("need-name"), true);
    const inspection = inspect(els.title.value, "");
    if (inspection.blocked) return setStatus(t("blocked"), true);
    const response = await fetch("/api/cocreate-film/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: els.title.value.trim(),
        style: els.style.value.trim(),
        displayName: els.displayName.value.trim(),
        language: state.locale
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.group) return setStatus(t("failed"), true);
    state.group = result.group;
    state.sharePath = result.sharePath;
    saveMember(result.group.token, result.memberToken);
    els.createCard.hidden = true;
    history.replaceState({}, "", result.sharePath);
    renderGroup();
    setStatus(t("created"));
  }

  async function joinGroup() {
    if (!els.joinName.value.trim()) return setStatus(t("need-name"), true);
    if (!els.joinAdult.checked) return setStatus(t("need-adult"), true);
    const inspection = inspect(els.joinName.value, "");
    if (inspection.blocked) return setStatus(t("blocked"), true);
    const response = await fetch(`/api/cocreate-film/groups/${encodeURIComponent(state.group.token)}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName: els.joinName.value.trim() })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.group) return setStatus(result.error === "too_many_members" ? t("failed") : t("failed"), true);
    state.group = result.group;
    state.sharePath = result.sharePath || state.sharePath;
    saveMember(result.group.token, result.memberToken);
    els.joinCard.hidden = true;
    renderGroup();
    setStatus(t("joined"));
  }

  async function addScene() {
    if (!state.memberToken) return setStatus(t("need-member"), true);
    const text = els.sceneText.value.trim();
    if (!text && !state.pendingImage) return setStatus(t("need-scene"), true);
    if (state.pendingImage && !els.photoConsent.checked) return setStatus(t("need-consent"), true);
    const inspection = inspect(text, state.pendingFileName);
    if (inspection.blocked) return setStatus(t("blocked"), true);
    const response = await fetch(`/api/cocreate-film/groups/${encodeURIComponent(state.group.token)}/scenes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        memberToken: state.memberToken,
        text,
        imageDataUrl: state.pendingImage,
        filename: state.pendingFileName,
        aiProcessingConsent: Boolean(state.pendingImage && els.photoConsent.checked)
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.group) return setStatus(result.reasonCode ? t("blocked") : t("failed"), true);
    state.group = result.group;
    state.pendingImage = "";
    state.pendingFileName = "";
    els.sceneText.value = "";
    els.sceneImage.value = "";
    els.photoConsent.checked = false;
    els.imageName.textContent = "";
    renderGroup();
    setStatus(t("scene-added"));
  }

  async function moveScene(sceneId, direction) {
    if (!state.memberToken) return;
    const response = await fetch(`/api/cocreate-film/groups/${encodeURIComponent(state.group.token)}/scenes/${encodeURIComponent(sceneId)}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberToken: state.memberToken, direction })
    });
    const result = await response.json().catch(() => ({}));
    if (response.ok && result.group) {
      state.group = result.group;
      renderGroup();
    }
  }

  async function makeFilm() {
    if (!state.memberToken) return setStatus(t("need-member"), true);
    if (!state.group?.scenes?.length) return setStatus(t("need-scenes"), true);
    setStatus(t("film-working"));
    const response = await fetch(`/api/cocreate-film/groups/${encodeURIComponent(state.group.token)}/render`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberToken: state.memberToken })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.film?.ready) return setStatus(t("failed"), true);
    result.film.labelZh = result.film.labelZh || result.videoStatus?.noticeZh;
    result.film.labelEn = result.film.labelEn || result.videoStatus?.noticeEn;
    showFilm(result.film);
    setStatus(t("film-ready"));
  }

  async function apiJson(path, options) {
    const response = await fetch(path, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(result.error || t("failed")), { status: response.status });
    return result;
  }

  function aiProgressKey() {
    return `${MEMBER_KEY}:ai-progress:${state.group.token}`;
  }

  function readAiProgress(accountId, videoTier) {
    try {
      const saved = JSON.parse(localStorage.getItem(aiProgressKey()) || "{}");
      return saved.accountId === accountId && (saved.videoTier || "mini") === videoTier && Array.isArray(saved.clips) ? saved.clips : [];
    } catch (_error) { return []; }
  }

  function saveAiProgress(accountId, videoTier, clips) {
    try { localStorage.setItem(aiProgressKey(), JSON.stringify({ accountId, videoTier, clips })); } catch (_error) {}
  }

  async function makeAiFilm() {
    const group = state.group;
    if (!group?.you?.isCreator || !state.memberToken) return setStatus(t("need-member"), true);
    const scenes = group.scenes || [];
    if (scenes.length < 1 || scenes.length > 6 || scenes.some((scene) => !scene.hasImage)) return setStatus(t("ai-need-scenes"), true);
    if (scenes.some((scene) => !scene.aiProcessingConsent)) return setStatus(t("ai-need-contributor-consent"), true);
    if (!els.aiArtworkConsent.checked) return setStatus(t("ai-need-artwork"), true);
    const session = await apiJson("/api/auth/session");
    if (!session.authenticated) {
      location.href = `/login.html?returnTo=${encodeURIComponent(location.pathname + location.search)}`;
      return;
    }
    if (session.user?.primaryRegion !== "cn") return setStatus(t("ai-need-region"), true);
    const videoTier = els.aiVideoTier.value === "vidu" ? "vidu" : "mini";
    const credits = await apiJson("/api/credits");
    let clips = readAiProgress(session.user.id, videoTier).filter((clip) => scenes.some((scene) => scene.id === clip.sceneId));
    const needed = scenes.filter((scene) => !clips.some((clip) => clip.sceneId === scene.id && clip.videoUrl)).length;
    if (!credits.betaUnlimitedCreation && Number(credits.usage?.resources?.videoClips?.remaining || 0) < needed) return setStatus(t("ai-need-credit"), true);
    if (!window.confirm(t("ai-confirm", { count: needed }))) return;
    els.makeAiFilm.disabled = true;
    try {
      for (let index = 0; index < scenes.length; index += 1) {
        const scene = scenes[index];
        let clip = clips.find((item) => item.sceneId === scene.id);
        if (clip?.videoUrl) continue;
        setStatus(t("ai-progress", { current: index + 1, count: scenes.length }));
        if (!clip?.jobId) {
          const started = await apiJson("/api/generate-video", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
            body: JSON.stringify({ cocreateFilmToken: group.token, cocreateSceneId: scene.id, memberToken: state.memberToken, artworkOnlyConsent: true, videoTier })
          });
          clip = { sceneId: scene.id, jobId: started.jobId };
          clips = [...clips.filter((item) => item.sceneId !== scene.id), clip];
          saveAiProgress(session.user.id, videoTier, clips);
        }
        let completed = false;
        for (let attempt = 0; attempt < 80; attempt += 1) {
          await new Promise((resolve) => setTimeout(resolve, 3000));
          const job = await apiJson(`/api/video-jobs/${encodeURIComponent(clip.jobId)}`);
          if (["failed", "cancelled", "expired"].includes(job.status)) throw new Error(job.error || t("failed"));
          if (job.videoUrl) {
            clip.videoUrl = job.videoUrl;
            saveAiProgress(session.user.id, videoTier, clips);
            completed = true;
            break;
          }
        }
        if (!completed) throw new Error(t("failed"));
      }
      setStatus(t("ai-assembling"));
      const ordered = scenes.map((scene) => clips.find((clip) => clip.sceneId === scene.id));
      const result = await apiJson(`/api/cocreate-film/groups/${encodeURIComponent(group.token)}/render-ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberToken: state.memberToken, clips: ordered })
      });
      showFilm(result.film);
      setStatus(t("ai-ready"));
    } catch (error) {
      setStatus(error.status === 402 ? t("ai-need-credit") : error.message || t("failed"), true);
    } finally {
      els.makeAiFilm.disabled = false;
    }
  }

  function downloadFilm() {
    if (!state.filmUrl) return;
    if (isWeChat()) {
      els.filmHelp.textContent = t("wechat-film");
      return;
    }
    const link = document.createElement("a");
    link.href = state.filmUrl;
    link.download = `${state.group?.title || "storieslens-cocreate-film"}.mp4`;
    link.rel = "noopener";
    document.body.append(link);
    link.click();
    link.remove();
  }

  els.create.addEventListener("click", () => void createGroup().catch(() => setStatus(t("failed"), true)));
  els.join.addEventListener("click", () => void joinGroup().catch(() => setStatus(t("failed"), true)));
  els.addScene.addEventListener("click", () => void addScene().catch(() => setStatus(t("failed"), true)));
  els.makeFilm.addEventListener("click", () => void makeFilm().catch(() => setStatus(t("failed"), true)));
  els.makeAiFilm.addEventListener("click", () => void makeAiFilm().catch((error) => setStatus(error.message || t("failed"), true)));
  els.copyShare.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(els.shareUrl.textContent);
      setStatus(t("copied"));
    } catch (_error) {
      setStatus(els.shareUrl.textContent);
    }
  });
  els.downloadFilm.addEventListener("click", downloadFilm);
  els.sceneImage.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/^image\//i.test(file.type) && !/\.(heic|heif)$/i.test(file.name || "")) {
      setStatus(t("unsupported"), true);
      return;
    }
    const inspection = inspect("", file.name);
    if (inspection.blocked) return setStatus(t("blocked"), true);
    try {
      state.pendingImage = await toJpegDataUrl(file);
      state.pendingFileName = file.name || "scene.jpg";
      els.imageName.textContent = t("photo-chosen");
    } catch (_error) {
      setStatus(t("unsupported"), true);
    }
  });
  document.querySelectorAll("[data-locale]").forEach((button) => {
    button.addEventListener("click", () => applyLocale(button.dataset.locale));
  });

  applyLocale(detectLocale());
  void (async () => {
    await loadStatus();
    await loadGroup();
  })();
})();
