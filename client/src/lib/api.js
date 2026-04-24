const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
export const DEMO_MODE = !API_URL;

/* ── Local-storage helpers for demo/offline mode ─────────────────────── */
function getLocalScores() {
  try { return JSON.parse(localStorage.getItem("fsa_scores") || "[]"); } catch { return []; }
}
function saveLocalScore(score, mode) {
  const scores = getLocalScores();
  scores.unshift({ score, mode, playedAt: new Date().toISOString(), _id: crypto.randomUUID() });
  localStorage.setItem("fsa_scores", JSON.stringify(scores.slice(0, 50)));
  const best = Math.max(...scores.map((s) => s.score), 0);
  localStorage.setItem("fsa_best", String(best));
}

function getMockResponse(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  if (path === "/api/users/me")
    return { user: { id: "guest", username: "Guest", highScore: Number(localStorage.getItem("fsa_best") || 0), isGuest: true } };
  if (path === "/api/users/dashboard") {
    const history = getLocalScores();
    const best = history.length ? Math.max(...history.map((h) => h.score)) : 0;
    return { highScore: best, matchHistory: history, leaderboard: [{ _id: "g1", username: "You (Guest)", highScore: best }] };
  }
  if (path === "/api/users/score" && method === "POST") {
    const body = JSON.parse(options.body || "{}");
    saveLocalScore(body.score || 0, body.mode || "single");
    return { ok: true };
  }
  if (path.startsWith("/api/auth/"))
    return { token: "demo-token", user: { id: "guest", username: "Guest", highScore: 0, isGuest: true } };
  return { ok: true };
}

/* ── Main API fetch ───────────────────────────────────────────────────── */
export async function api(path, options = {}) {
  if (DEMO_MODE) return getMockResponse(path, options);

  const token = localStorage.getItem("token");
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token && token !== "demo-token") headers.Authorization = `Bearer ${token}`;

  try {
    const response = await fetch(`${API_URL}${path}`, { ...options, headers });
    let data = {};
    try { data = await response.json(); } catch { data = { message: "Server returned an invalid response" }; }
    if (!response.ok) throw new Error(data.message || "Request failed");
    return data;
  } catch (err) {
    // Network error → silently fall back to demo mode
    if (err instanceof TypeError) return getMockResponse(path, options);
    throw err;
  }
}

export { API_URL };
