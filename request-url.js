function parseRequestUrl(target, host) {
  if (typeof target !== "string" || !target.startsWith("/") || target.startsWith("//")) return null;
  try {
    return new URL(target, `http://${host || "localhost"}`);
  } catch (_error) {
    return null;
  }
}

module.exports = { parseRequestUrl };
