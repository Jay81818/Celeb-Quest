export default function handler(req, res) {
  const proto = (req.headers["x-forwarded-proto"] || "https").split(",")[0].trim();
  const host = (req.headers["x-forwarded-host"] || req.headers.host || "YOUR_DOMAIN.com").split(",")[0].trim();
  const base = `${proto}://${host}`;

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.status(200).send(`User-agent: *
Allow: /
Sitemap: ${base}/sitemap.xml
`);
}
