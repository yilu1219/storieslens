const fs = require("fs");
const path = require("path");
const { viduVideoConfigured } = require("./vidu-video");

const VALID_REGIONS = ["cn", "us", "intl"];

function enabled(value) {
  return String(value || "").trim().toLowerCase() === "true";
}

function csv(value) {
  return [...new Set(String(value || "").split(",").map((item) => item.trim().toLowerCase()).filter(Boolean))];
}

function inviteRegions(value) {
  return [...new Set(String(value || "").split(";").map((entry) => entry.trim().split(":")[0]?.toLowerCase()).filter((region) => VALID_REGIONS.includes(region)))];
}

function isHttpsOrigin(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "https:" && !["localhost", "127.0.0.1"].includes(url.hostname);
  } catch {
    return false;
  }
}

function gate(id, label, ready, action, category = "required") {
  return { id, label, ready: Boolean(ready), action, category };
}

function evaluateLaunchReadiness({ root, mediaStorageStatus = {}, renderWorkerReady = false, pdfRendererReady = false, env = process.env } = {}) {
  const allowedRegions = csv(env.ALLOWED_ACCOUNT_REGIONS).filter((region) => VALID_REGIONS.includes(region));
  const requiredRegions = csv(env.MEDIA_REQUIRED_REGIONS).filter((region) => VALID_REGIONS.includes(region));
  const configuredInviteRegions = inviteRegions(env.BETA_INVITE_CODE_HASHES);
  const intlCountries = csv(env.ALLOWED_INTL_COUNTRY_CODES).map((country) => country.toUpperCase());
  const publicOrigin = env.PUBLIC_BASE_URL || env.OPENROUTER_SITE_URL;
  const legalFiles = ["privacy-policy.html", "terms-of-use.html", "child-safety-notice.html", "refund-policy.html"];
  const hasLegalFiles = Boolean(root) && legalFiles.every((file) => fs.existsSync(path.join(root, file)));
  const hasSafetyKey = Boolean(env.OPENAI_MODERATION_API_KEY || env.OPENAI_API_KEY || env.OPENROUTER_API_KEY);
  const hasArtworkReviewKey = Boolean(env.OPENAI_API_KEY || env.OPENROUTER_API_KEY);
  const hasEmailDelivery = Boolean((env.RESEND_API_KEY && env.AUTH_EMAIL_FROM) || (env.AUTH_DELIVERY_WEBHOOK_URL && env.AUTH_DELIVERY_WEBHOOK_SECRET));
  const chinaAiReady = !allowedRegions.includes("cn") || Boolean(env.CHINA_ARK_API_KEY && env.CHINA_ARK_TEXT_MODEL && env.CHINA_ARK_IMAGE_MODEL);
  const storageReady = allowedRegions.length > 0 && allowedRegions.every((region) => ["cloud-private", "persistent-private"].includes(mediaStorageStatus[region]));
  const requiredMatchesAllowed = allowedRegions.length > 0 && allowedRegions.every((region) => requiredRegions.includes(region));
  const invitesReady = allowedRegions.length > 0 && allowedRegions.every((region) => configuredInviteRegions.includes(region));
  const stripeSecret = String(env.STRIPE_SECRET_KEY || "");
  const stripeReady = (env.NODE_ENV !== "production" || env.STRIPE_LIVE_MODE === "true") && (
    env.STRIPE_LIVE_MODE === "true"
      ? /^(?:sk|rk)_live_/.test(stripeSecret)
      : /^(?:sk|rk)_test_/.test(stripeSecret)
  ) && String(env.STRIPE_WEBHOOK_SECRET || "").startsWith("whsec_");

  const required = [
    gate("production-runtime", "Production runtime", env.NODE_ENV === "production", "Set NODE_ENV=production on the production host."),
    gate("https-origin", "HTTPS public origin", isHttpsOrigin(publicOrigin), "Set PUBLIC_BASE_URL to the live https:// domain."),
    gate("regional-storage", "Private storage in every open region", storageReady && requiredMatchesAllowed, "Configure private CN, US and selected international buckets; open only passing regions."),
    gate("china-ai-route", "China text and image AI route", chinaAiReady, "Configure the Volcengine Ark API key plus approved China text and image model IDs before opening China."),
    gate("otp-delivery", "Verified account access", hasEmailDelivery || enabled(env.INVITE_CODE_AUTH_ENABLED), "Connect Resend email delivery, a private email/SMS webhook, or high-entropy invitation-code access for a deliberately closed cohort."),
    gate("registration-access", "Verified registration access", !enabled(env.REGISTRATION_INVITE_REQUIRED) || invitesReady, "Keep public email registration open, or add a hashed invitation code for every open region when REGISTRATION_INVITE_REQUIRED=true."),
    gate("country-allowlist", "International country allowlist", !allowedRegions.includes("intl") || intlCountries.length > 0, "List the exact non-US/non-China countries allowed in the first international cohort."),
    gate("minor-account-owner", "Adult-owned accounts for young creators", enabled(env.BETA_ADULT_ACCOUNT_OWNER_ONLY), "For the first beta, require the parent/guardian to own the account."),
    gate("private-sharing", "Public discovery disabled", !enabled(env.PUBLIC_STORY_DISCOVERY_ENABLED), "Keep discovery off; allow expiring invite links only."),
    gate("real-person-uploads", "Real-person photo governance", !enabled(env.REAL_PERSON_PHOTO_UPLOADS_ENABLED) || (enabled(env.REAL_PERSON_PHOTO_REQUIRE_ACCOUNT) && enabled(env.REQUIRE_PERSONAL_PHOTO_CONSENT) && enabled(env.ACCOUNT_DELETION_ENABLED)), "If personal-photo stories are enabled, require an adult-owned account, recorded consent and tested deletion."),
    gate("customer-training", "Customer content excluded from model training", !enabled(env.USE_CUSTOMER_CONTENT_FOR_TRAINING), "Keep customer content out of training by default."),
    gate("external-safety", "Fail-closed text and media safety", enabled(env.REQUIRE_EXTERNAL_TEXT_MODERATION) && enabled(env.REQUIRE_EXTERNAL_MEDIA_MODERATION) && hasSafetyKey && hasArtworkReviewKey, "Connect external text, image and artwork review keys and keep both required flags true."),
    gate("rate-limits", "Abuse and cost rate limits", enabled(env.BETA_RATE_LIMIT_ENABLED) && Boolean(env.RATE_LIMIT_SECRET), "Enable beta rate limits and add a long random server secret."),
    gate("account-deletion", "Account and media deletion", enabled(env.ACCOUNT_DELETION_ENABLED), "Enable the tested account deletion endpoint before inviting families."),
    gate("legal-review", "Privacy, child-safety, terms and refund review", hasLegalFiles && enabled(env.LEGAL_REVIEW_APPROVED) && Boolean(env.LEGAL_CONTACT_EMAIL), "Review the four beta notices with qualified counsel, add a contact email, then record approval."),
    gate("launch-enforcement", "Server launch lock enabled", enabled(env.ENFORCE_LAUNCH_GATES), "Set ENFORCE_LAUNCH_GATES=true so a failing production configuration cannot start.")
  ];

  const advisory = [
    gate("payments", "Verified Stripe checkout and fulfillment", stripeReady, "Add a mode-matched Stripe secret key and webhook signing secret. Test payment, delayed payment, duplicate webhook and refund before charging.", "advisory"),
    gate("wechat", "WeChat account connection", false, "Register and verify the account, then implement and test code exchange. AppID and AppSecret alone do not enable login.", "advisory"),
    gate("monitoring", "Production error alerting", Boolean(env.ERROR_REPORTING_WEBHOOK_URL), "Strongly recommended: send server failures to a private founder alert channel.", "advisory"),
    gate("render-worker", "Private FFmpeg movie assembly", renderWorkerReady || Boolean(env.FFMPEG_BIN), "Required before promising downloadable films. Seedance creates scene clips; FFmpeg joins approved media without another AI video charge.", "advisory"),
    gate("china-video", "China Ark Seedance video route", !allowedRegions.includes("cn") || (enabled(env.CHINA_ARK_VIDEO_ENABLED) && enabled(env.SAFE_VIDEO_GENERATION_ENABLED) && Boolean(env.CHINA_ARK_API_KEY && env.CHINA_ARK_VIDEO_MODEL) && Number(env.CHINA_ARK_VIDEO_COST_CNY_PER_SECOND) > 0), "Before offering video to Mainland accounts, activate an approved Ark Seedance model, record its current per-second cost, run a real low-value task, complete output-frame safety review and verify failure refunds.", "advisory"),
    gate("pdf-renderer", "A5 PDF book export", pdfRendererReady || Boolean(env.LIBREOFFICE_BIN), "Install the private LibreOffice renderer and CJK fonts before promising downloadable PDFs.", "advisory")
  ];
  if (enabled(env.VIDU_VIDEO_ENABLED)) advisory.push(gate("vidu-video", "Vidu Q4 Preview video route", viduVideoConfigured(env) && enabled(env.SAFE_VIDEO_GENERATION_ENABLED) && hasSafetyKey, "Add a server-side Vidu key and current 720p per-second cost, then test a real task, safety review and failed-job credit release before offering it to families.", "advisory"));

  const failedRequired = required.filter((item) => !item.ready);
  return {
    ready: failedRequired.length === 0,
    mode: env.NODE_ENV === "production" ? "production" : "local-development",
    checkedAt: new Date().toISOString(),
    allowedRegions,
    intlCountries,
    summary: {
      requiredPassed: required.length - failedRequired.length,
      requiredTotal: required.length,
      advisoryPassed: advisory.filter((item) => item.ready).length,
      advisoryTotal: advisory.length
    },
    required,
    advisory
  };
}

function assertLaunchReady(options) {
  const report = evaluateLaunchReadiness(options);
  if (!report.ready) {
    const failed = report.required.filter((item) => !item.ready).map((item) => item.label).join(", ");
    const error = new Error(`Production launch gate blocked startup: ${failed}.`);
    error.code = "LAUNCH_GATE_BLOCKED";
    error.report = report;
    throw error;
  }
  return report;
}

module.exports = { VALID_REGIONS, assertLaunchReady, evaluateLaunchReadiness };
