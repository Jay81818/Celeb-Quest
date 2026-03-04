import fs from "fs";
import path from "path";

function mulberry32(a) {
  return function () {
    let t = (a += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(n, seed) {
  const arr = Array.from({ length: n }, (_, i) => i);
  const rand = mulberry32(seed >>> 0);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getNYDayKey(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
}

function dayNumberFromKey(dayKey) {
  const [y, m, d] = dayKey.split("-").map(Number);
  const ms = Date.UTC(y, m - 1, d);
  return Math.floor(ms / 86400000);
}

export default function handler(req, res) {
  try {
    const dataPath = path.join(process.cwd(), "public", "celebrities.json");
    const celebrities = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
    const n = celebrities.length;

    const dayKey = getNYDayKey(new Date());
    const dayNum = dayNumberFromKey(dayKey);

    const seed = Number(process.env.CELEBQUEST_SEED || 1337420);
    const perm = seededShuffle(n, seed);

    const idx = perm[((dayNum % n) + n) % n];
    const celeb = celebrities[idx];

    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.status(200).json({ ...celeb, dayKey, index: idx, cycleSize: n });
  } catch (e) {
    res.status(500).json({ error: "Failed to load daily celebrity." });
  }
}
