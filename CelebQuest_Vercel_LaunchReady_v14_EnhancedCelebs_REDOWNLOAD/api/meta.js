export default function handler(req, res) {
  const proto = (req.headers["x-forwarded-proto"] || "https").split(",")[0].trim();
  const host = (req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  const base = host ? `${proto}://${host}` : "";
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.status(200).json({ base });
}
