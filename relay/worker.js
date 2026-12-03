// Optional relay: lets visitors send workouts without a GitHub account.
// Runs as a free Cloudflare Worker. The GitHub token lives in the Worker's
// secret settings, never in the web page. See relay/README.md.
//
// Settings (Cloudflare dashboard > Worker > Settings > Variables):
//   GITHUB_TOKEN   (secret)  fine-grained token, this repo only, "Contents: Read and write"
//   REPO           (text)    natefitnesstracker/natefitnesstracker
//   ALLOWED_ORIGIN (text)    the address the tracker page is served from, e.g. https://natefitnesstracker.github.io

const TYPES = ["Strength", "Cardio", "Mobility", "Sport", "Other"];
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : null);
const n = (v, max) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? v : null);
const unit = (v, ok) => (ok.includes(v) ? v : null);

function cleanEntries(list) {
  const out = [];
  for (const e of list) {
    if (!e || typeof e !== "object") continue;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : null;
    const exercise = str(e.exercise, 60);
    if (!date || !exercise) continue;
    out.push({
      id: str(e.id, 64), date, type: TYPES.includes(e.type) ? e.type : "Other", exercise,
      sets: n(e.sets, 100), reps: n(e.reps, 1000), weight: n(e.weight, 2000),
      weightUnit: unit(e.weightUnit, ["lb", "kg"]), distance: n(e.distance, 1000),
      distanceUnit: unit(e.distanceUnit, ["mi", "km"]), durationMin: n(e.durationMin, 1440),
      effort: n(e.effort, 10), notes: str(e.notes, 500) || "", createdAt: str(e.createdAt, 40),
    });
  }
  return out;
}

export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };
    const res = (body, status = 200) => new Response(body, { status, headers: cors });

    if (request.method === "OPTIONS") return res(null, 204);
    if (request.method !== "POST") return res("Use POST", 405);
    if (request.headers.get("Origin") !== env.ALLOWED_ORIGIN) return res("Origin not allowed", 403);
    if (Number(request.headers.get("Content-Length") || 0) > 100_000) return res("Too large", 413);

    let data;
    try { data = await request.json(); } catch { return res("Bad JSON", 400); }
    const user = str(data && data.user, 40);
    const slug = (user || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    if (!slug) return res("Missing name", 400);
    if (!Array.isArray(data.entries) || data.entries.length > 200) return res("Bad entries", 400);
    const entries = cleanEntries(data.entries);
    if (!entries.length) return res("No valid entries", 400);

    const receivedAt = new Date().toISOString();
    const record = { user, receivedAt, source: "relay", entries };
    const path = `entries/${slug}/${receivedAt.replace(/[:.]/g, "-")}-${crypto.randomUUID().slice(0, 8)}.json`;

    const gh = await fetch(`https://api.github.com/repos/${env.REPO}/contents/${path}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "fitness-tracker-relay",
      },
      body: JSON.stringify({
        message: `Save ${entries.length} workout(s) from ${slug}`,
        content: btoa(unescape(encodeURIComponent(JSON.stringify(record, null, 2) + "\n"))),
      }),
    });
    if (!gh.ok) return res("Could not save right now", 502);
    return res(JSON.stringify({ saved: entries.length, path }), 201);
  },
};
