const VIDU_MODEL = "viduq4-preview";

function viduVideoConfigured(env = process.env) {
  return env.VIDU_VIDEO_ENABLED === "true"
    && Boolean(String(env.VIDU_API_KEY || "").trim())
    && (env.VIDU_VIDEO_MODEL || VIDU_MODEL) === VIDU_MODEL
    && Number(env.VIDU_VIDEO_COST_CNY_PER_SECOND) > 0;
}

function getViduVideoConfig(env = process.env) {
  const baseUrl = String(env.VIDU_VIDEO_API_BASE_URL || "https://api.vidu.cn").replace(/\/+$/, "");
  return {
    provider: "VIDU",
    tier: "vidu",
    model: VIDU_MODEL,
    creditsPerFiveSeconds: 1,
    duration: 5,
    aspectRatio: "9:16",
    resolution: "720p",
    apiKey: env.VIDU_API_KEY || "",
    videoTaskApiUrl: `${baseUrl}/ent/v2/img2video`,
    videoReferenceApiUrl: `${baseUrl}/ent/v2/reference2video`,
    videoTaskStatusBaseUrl: `${baseUrl}/ent/v2/tasks`,
    costCnyPerSecond: Number(env.VIDU_VIDEO_COST_CNY_PER_SECOND),
    cnyPerUsd: Number(env.CHINA_CNY_PER_USD || 7.2),
    watermark: env.VIDU_VIDEO_WATERMARK !== "false"
  };
}

module.exports = { getViduVideoConfig, viduVideoConfigured };
