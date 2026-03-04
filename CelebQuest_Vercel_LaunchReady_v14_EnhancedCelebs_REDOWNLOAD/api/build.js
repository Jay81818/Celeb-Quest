export default function handler(req, res) {
  // Prefer Vercel-provided env vars if present
  const build =
    process.env.VERCEL_DEPLOYMENT_ID ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.VERCEL_GIT_COMMIT_REF ||
    process.env.VERCEL_ENV ||
    "local";
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.status(200).json({ build });
}
