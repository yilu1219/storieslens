const assert = require("node:assert/strict");
const { spawn, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");

async function freePort() {
  const server = http.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

function cookieValue(response) {
  return String(response.headers.get("set-cookie") || "").split(";")[0];
}

async function waitForServer(baseUrl, child) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Test server stopped with exit code ${child.exitCode}.`);
    try { if ((await fetch(`${baseUrl}/api/admin/session`)).ok) return; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("Timed out waiting for the test server.");
}

async function jsonRequest(baseUrl, pathname, { method = "GET", body, cookie, origin = false } = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(origin ? { Origin: baseUrl } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  return { response, payload: await response.json() };
}

test("a Mainland account uses Ark Seedance and saves the result in private regional media", { timeout: 20_000 }, async (t) => {
  const dataDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "storieslens-cn-video-"));
  const ffmpeg = require("../ffmpeg-movie-renderer").resolveBinary();
  assert(ffmpeg, "FFmpeg is needed to verify generated video frames");
  const videoFile = path.join(dataDirectory, "test-output.mp4");
  const rendered = spawnSync(ffmpeg, ["-y", "-f", "lavfi", "-i", "color=c=green:s=160x284:r=4", "-t", "1", "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", videoFile], { stdio: "ignore" });
  assert.equal(rendered.status, 0);
  const testVideo = fs.readFileSync(videoFile);
  await assert.rejects(
    require("../video-output-safety").reviewVideoOutput(testVideo, async () => { throw new Error("unsafe-frame"); }),
    /unsafe-frame/
  );
  let submittedPayload;
  let viduPayload;
  let viduPath;
  let viduTasks = 0;
  let viduFailed = false;
  let moderationCalls = 0;
  let submittedTasks = 0;
  let rejectGeneratedFrames = false;
  const provider = http.createServer((request, response) => {
    if (request.url === "/chat/completions" && request.method === "POST") {
      const chunks = [];
      request.on("data", (chunk) => chunks.push(chunk));
      request.on("end", () => {
        moderationCalls += 1;
        const isGeneratedFrame = Buffer.concat(chunks).toString("utf8").includes("data:image/jpeg;base64,");
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ safe: !(rejectGeneratedFrames && isGeneratedFrame) }) } }] }));
      });
      return;
    }
    if (request.url === "/contents/generations/tasks" && request.method === "POST") {
      const chunks = [];
      request.on("data", (chunk) => chunks.push(chunk));
      request.on("end", () => {
        submittedPayload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ id: `cgt-cn-test-${++submittedTasks}`, status: "queued" }));
      });
      return;
    }
    if (["/ent/v2/img2video", "/ent/v2/reference2video"].includes(request.url) && request.method === "POST") {
      const chunks = [];
      request.on("data", (chunk) => chunks.push(chunk));
      request.on("end", () => {
        viduPath = request.url;
        viduPayload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        assert.equal(request.headers.authorization, "Token test-vidu-key");
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ task_id: `vidu-task-${++viduTasks}`, state: "created" }));
      });
      return;
    }
    if (/^\/ent\/v2\/tasks\/vidu-task-\d+\/creations$/.test(request.url) && request.method === "GET") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify(viduFailed
        ? { id: request.url.split("/")[4], state: "failed", err_code: "test-failure", credits: 0 }
        : { id: request.url.split("/")[4], state: "success", credits: 16, creations: [{ url: `http://127.0.0.1:${provider.address().port}/result.mp4`, watermarked_url: `http://127.0.0.1:${provider.address().port}/result.mp4` }] }));
      return;
    }
    if (/^\/contents\/generations\/tasks\/cgt-cn-test-\d+$/.test(request.url) && request.method === "GET") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({
        id: request.url.split("/").pop(),
        status: "succeeded",
        content: { video_url: `http://127.0.0.1:${provider.address().port}/result.mp4` }
      }));
      return;
    }
    if (request.url === "/result.mp4") {
      response.writeHead(200, { "Content-Type": "video/mp4", "Content-Length": testVideo.length });
      response.end(testVideo);
      return;
    }
    response.writeHead(404).end();
  });
  await new Promise((resolve) => provider.listen(0, "127.0.0.1", resolve));

  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const accessKey = "StoriesLens-China-Video-E2E";
  const serverOptions = {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: "test",
      PORT: String(port),
      PLATFORM_DATA_DIR: dataDirectory,
      ADMIN_ACCESS_KEY: accessKey,
      INVITE_CODE_AUTH_ENABLED: "true",
      BETA_INVITE_ONLY: "true",
      ALLOWED_ACCOUNT_REGIONS: "cn",
      REQUIRE_EXTERNAL_MEDIA_MODERATION: "true",
      OPENAI_MODERATION_API_KEY: "",
      OPENAI_API_KEY: "",
      OPENROUTER_API_KEY: "test-moderation-key",
      OPENROUTER_BASE_URL: `http://127.0.0.1:${provider.address().port}`,
      SAFE_VIDEO_GENERATION_ENABLED: "true",
      CHINA_ARK_BASE_URL: `http://127.0.0.1:${provider.address().port}`,
      CHINA_ARK_API_KEY: "test-ark-key",
      CHINA_ARK_VIDEO_ENABLED: "true",
      CHINA_ARK_VIDEO_25_ENABLED: "true",
      CHINA_ARK_VIDEO_MODEL: "approved-mini-test-model",
      CHINA_ARK_VIDEO_25_MODEL: "approved-premium-test-model",
      CHINA_ARK_VIDEO_API_URL: `http://127.0.0.1:${provider.address().port}/contents/generations/tasks`,
      CHINA_ARK_VIDEO_COST_CNY_PER_SECOND: "0.10",
      VIDU_VIDEO_ENABLED: "true",
      VIDU_API_KEY: "test-vidu-key",
      VIDU_VIDEO_MODEL: "viduq4-preview",
      VIDU_VIDEO_API_BASE_URL: `http://127.0.0.1:${provider.address().port}`,
      VIDU_VIDEO_COST_CNY_PER_SECOND: "0.50",
      CHINA_CNY_PER_USD: "7.20",
      MEDIA_VOLUME_REGIONS: "cn"
    },
    stdio: ["ignore", "pipe", "pipe"]
  };
  let child = spawn(process.execPath, ["server.js"], serverOptions);
  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk; });
  child.stderr.on("data", (chunk) => { output += chunk; });
  t.after(() => {
    child.kill("SIGTERM");
    provider.close();
    fs.rmSync(dataDirectory, { recursive: true, force: true });
  });

  try {
    await waitForServer(baseUrl, child);
    const platformStatus = await jsonRequest(baseUrl, "/api/platform/status");
    assert.equal(platformStatus.payload.features.chinaVideoRoute, true);
    assert.equal(platformStatus.payload.features.chinaVideo25Route, true);
    assert.equal(platformStatus.payload.features.viduVideoRoute, true);
    const adminLogin = await jsonRequest(baseUrl, "/api/admin/session", { method: "POST", body: { accessKey }, origin: true });
    const adminCookie = cookieValue(adminLogin.response);
    const invite = await jsonRequest(baseUrl, "/api/admin/invites", {
      method: "POST", cookie: adminCookie, origin: true,
      body: { region: "cn", packageId: "movie-60", count: 1, maxRedemptions: 1, expiresInDays: 2, label: "China video test", commercialType: "complimentary", currency: "CNY", unitAmountMinor: 0 }
    });
    assert.equal(invite.response.status, 201);
    const guest = await jsonRequest(baseUrl, "/api/auth/session");
    const guestCookie = cookieValue(guest.response);
    const auth = await jsonRequest(baseUrl, "/api/auth/invite", {
      method: "POST", cookie: guestCookie,
      body: { displayName: "Mainland Parent", ageGroup: "adult", locale: "zh", primaryRegion: "cn", countryCode: "CN", betaInviteCode: invite.payload.codes[0] }
    });
    assert.equal(auth.response.status, 200);
    const accountCookie = cookieValue(auth.response) || guestCookie;

    const started = await jsonRequest(baseUrl, "/api/generate-video", {
      method: "POST", cookie: accountCookie,
      body: {
        imageUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        prompt: "A child-safe paper bird opens its wings.",
        model: "unapproved-client-model",
        duration: 5,
        projectId: "cn-test-story"
      }
    });
    assert.equal(started.response.status, 202);
    assert.equal(started.payload.jobId, "cgt-cn-test-1");
    assert.equal(submittedPayload.model, "approved-mini-test-model");
    assert.equal(submittedPayload.ratio, "9:16");
    assert.equal(submittedPayload.content[1].role, "first_frame");
    assert.equal(submittedPayload.generate_audio, false);
    assert.equal(submittedPayload.watermark, true);

    child.kill("SIGTERM");
    await new Promise((resolve) => child.once("exit", resolve));
    child = spawn(process.execPath, ["server.js"], serverOptions);
    child.stdout.on("data", (chunk) => { output += chunk; });
    child.stderr.on("data", (chunk) => { output += chunk; });
    await waitForServer(baseUrl, child);

    const completed = await jsonRequest(baseUrl, started.payload.pollUrl, { cookie: accountCookie });
    assert.equal(completed.response.status, 200);
    assert.equal(completed.payload.status, "completed");
    assert(moderationCalls >= 2, "source art and generated frames both require safety review");
    assert.match(completed.payload.videoUrl, /^\/api\/media\//);
    const privateVideo = await fetch(`${baseUrl}${completed.payload.videoUrl}`, { headers: { Cookie: accountCookie } });
    assert.equal(privateVideo.status, 200);
    assert.equal(privateVideo.headers.get("content-type"), "video/mp4");
    assert.deepEqual(Buffer.from(await privateVideo.arrayBuffer()), testVideo);

    const creditsBeforePremium = await jsonRequest(baseUrl, "/api/credits", { cookie: accountCookie });
    const premium = await jsonRequest(baseUrl, "/api/generate-video", {
      method: "POST", cookie: accountCookie,
      body: { imageUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", prompt: "A child-safe paper bird flies.", videoTier: "2.5", model: "unapproved-client-model", duration: 5, resolution: "1080p", aspectRatio: "16:9" }
    });
    assert.equal(premium.response.status, 202);
    assert.equal(submittedPayload.model, "approved-premium-test-model");
    assert.equal(submittedPayload.ratio, "9:16");
    assert.equal(submittedPayload.resolution, "720p");
    const premiumCompleted = await jsonRequest(baseUrl, premium.payload.pollUrl, { cookie: accountCookie });
    assert.equal(premiumCompleted.payload.status, "completed");
    const creditsAfterPremium = await jsonRequest(baseUrl, "/api/credits", { cookie: accountCookie });
    assert.equal(creditsAfterPremium.payload.usage.resources.videoClips.remaining, creditsBeforePremium.payload.usage.resources.videoClips.remaining - 3);

    const creditsBeforeVidu = await jsonRequest(baseUrl, "/api/credits", { cookie: accountCookie });
    const vidu = await jsonRequest(baseUrl, "/api/generate-video", {
      method: "POST", cookie: accountCookie,
      body: { imageUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", prompt: "A paper bird flies.", videoTier: "vidu", duration: 5 }
    });
    assert.equal(vidu.response.status, 202);
    assert.equal(viduPath, "/ent/v2/img2video");
    assert.equal(viduPayload.model, "viduq4-preview");
    assert.equal(viduPayload.audio, false);
    assert.equal(viduPayload.images.length, 1);
    const viduCompleted = await jsonRequest(baseUrl, vidu.payload.pollUrl, { cookie: accountCookie });
    assert.equal(viduCompleted.payload.status, "completed");
    assert.match(viduCompleted.payload.videoUrl, /^\/api\/media\//);
    const savedVidu = await jsonRequest(baseUrl, vidu.payload.pollUrl, { cookie: accountCookie });
    assert.equal(savedVidu.payload.videoUrl, viduCompleted.payload.videoUrl);
    const creditsAfterVidu = await jsonRequest(baseUrl, "/api/credits", { cookie: accountCookie });
    assert.equal(creditsAfterVidu.payload.usage.resources.videoClips.remaining, creditsBeforeVidu.payload.usage.resources.videoClips.remaining - 1);

    const createdGroup = await jsonRequest(baseUrl, "/api/cocreate-film/groups", { method: "POST", body: { title: "Shared bird", displayName: "Parent" } });
    assert.equal(createdGroup.response.status, 201);
    const firstScene = await jsonRequest(baseUrl, `/api/cocreate-film/groups/${createdGroup.payload.group.token}/scenes`, {
      method: "POST", body: { memberToken: createdGroup.payload.memberToken, text: "A bird appears", imageDataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", aiProcessingConsent: true }
    });
    assert.equal(firstScene.response.status, 201);
    const secondScene = await jsonRequest(baseUrl, `/api/cocreate-film/groups/${createdGroup.payload.group.token}/scenes`, {
      method: "POST", body: { memberToken: createdGroup.payload.memberToken, text: "A lantern rises", imageDataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7l3iMAAAAFElEQVR42mNkYGD4z0AEYBxVSFUAANcABfkcTksAAAAASUVORK5CYII=", aiProcessingConsent: true }
    });
    assert.equal(secondScene.response.status, 201);
    const sharedVidu = await jsonRequest(baseUrl, "/api/generate-video", {
      method: "POST", cookie: accountCookie,
      body: { cocreateFilmToken: createdGroup.payload.group.token, cocreateSceneId: firstScene.payload.group.scenes[0].id, memberToken: createdGroup.payload.memberToken, artworkOnlyConsent: true, videoTier: "vidu" }
    });
    assert.equal(sharedVidu.response.status, 202);
    assert.equal(viduPath, "/ent/v2/reference2video");
    assert.equal(viduPayload.images.length, 2);
    assert.equal(viduPayload.aspect_ratio, "9:16");
    const sharedCompleted = await jsonRequest(baseUrl, sharedVidu.payload.pollUrl, { cookie: accountCookie });
    assert.equal(sharedCompleted.payload.status, "completed");

    const creditsBeforeViduFailure = await jsonRequest(baseUrl, "/api/credits", { cookie: accountCookie });
    viduFailed = true;
    const failedVidu = await jsonRequest(baseUrl, "/api/generate-video", {
      method: "POST", cookie: accountCookie,
      body: { imageUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", prompt: "A quiet scene.", videoTier: "vidu", duration: 5 }
    });
    assert.equal(failedVidu.response.status, 202);
    const failedViduResult = await jsonRequest(baseUrl, failedVidu.payload.pollUrl, { cookie: accountCookie });
    assert.equal(failedViduResult.payload.status, "failed");
    const creditsAfterViduFailure = await jsonRequest(baseUrl, "/api/credits", { cookie: accountCookie });
    assert.equal(creditsAfterViduFailure.payload.usage.resources.videoClips.remaining, creditsBeforeViduFailure.payload.usage.resources.videoClips.remaining);
    viduFailed = false;

    const creditsBeforeRejection = await jsonRequest(baseUrl, "/api/credits", { cookie: accountCookie });
    rejectGeneratedFrames = true;
    const blocked = await jsonRequest(baseUrl, "/api/generate-video", {
      method: "POST", cookie: accountCookie,
      body: { imageUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", prompt: "A child-safe paper bird opens its wings.", duration: 5 }
    });
    assert.equal(blocked.response.status, 202);
    const reviewed = await jsonRequest(baseUrl, blocked.payload.pollUrl, { cookie: accountCookie });
    assert.equal(reviewed.payload.status, "failed");
    assert.equal(reviewed.payload.videoUrl, undefined);
    const creditsAfterRejection = await jsonRequest(baseUrl, "/api/credits", { cookie: accountCookie });
    assert.equal(creditsAfterRejection.payload.usage.resources.videoClips.remaining, creditsBeforeRejection.payload.usage.resources.videoClips.remaining);
  } catch (error) {
    throw new Error(`${error.message}\nServer output:\n${output}`);
  }
});
