const ALLOWED_PATHS = [
  "v2/otp-login",
  "v2/gamification/daily-login",
  "v2/gamification/daily-login/claim",
];

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, Cache-Control, X-MyGP-UA");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  const url = new URL(req.url, "http://localhost");
  const path = url.searchParams.get("path") || "";

  if (!ALLOWED_PATHS.includes(path)) {
    return res.status(403).json({ error: "Invalid or disallowed path" });
  }

  url.searchParams.delete("path");
  const qs = url.searchParams.toString();
  const targetUrl = `https://mygp.grameenphone.com/mygpapi/${path}${qs ? `?${qs}` : ""}`;

  const headers = {
    "Cache-Control": "no-cache",
  };

  if (req.headers.authorization) {
    headers["Authorization"] = req.headers.authorization;
  }

  const customUa = req.headers["x-mygp-ua"];
  if (customUa !== "none") {
    headers["User-Agent"] = customUa || "Android/13 MyGP/546 (en)";
  }

  const fetchOptions = {
    method: req.method,
    headers,
  };

  if (req.method === "POST") {
    headers["Content-Type"] = "application/json";
    fetchOptions.body = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
  }

  try {
    const upstream = await fetch(targetUrl, fetchOptions);
    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader("Content-Type", upstream.headers.get("content-type") || "application/json");
    return res.send(text);
  } catch (err) {
    return res.status(502).json({ error: err.message });
  }
}
