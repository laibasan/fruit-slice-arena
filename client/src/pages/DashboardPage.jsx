import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, DEMO_MODE } from "../lib/api";

export default function DashboardPage() {
  const [data,      setData]      = useState(null);
  const [fileError, setFileError] = useState("");
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  const load = () => api("/api/users/dashboard").then(setData).catch(() => setData(null));

  useEffect(() => { load(); }, []);

  const onBgUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) { setFileError("Image too large (max 1.5 MB)"); return; }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      await api("/api/users/background", { method: "POST", body: JSON.stringify({ backgroundDataUrl: reader.result }) }).catch(() => {});
      await load();
      setFileError("");
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  if (!data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="text-4xl animate-float">🍉</div>
          <p className="text-slate-400">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 animate-fade-in">
      {DEMO_MODE && (
        <div className="mb-6 rounded-xl border border-sky-500/30 bg-sky-500/10 px-5 py-3 text-sm text-sky-300 flex items-center gap-3">
          <span>🌐</span>
          <span>
            <strong>Demo mode</strong> — scores are saved locally in your browser. Deploy with a backend to persist data.
          </span>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        {/* Stats */}
        <div className="card">
          <h2 className="mb-4 text-base font-bold text-slate-300 uppercase tracking-wider">Your Stats</h2>
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3">
            <span className="text-3xl">🏆</span>
            <div>
              <p className="text-xs text-slate-400">High Score</p>
              <p className="text-2xl font-extrabold gradient-text">{data.highScore}</p>
            </div>
          </div>
          <p className="text-sm text-slate-400">
            Total matches: <span className="font-semibold text-slate-200">{data.matchHistory.length}</span>
          </p>
          <button id="play-now-btn" onClick={() => navigate("/game")} className="btn-primary mt-5 w-full">
            🎮 Play Now
          </button>
        </div>

        {/* Leaderboard */}
        <div className="card">
          <h2 className="mb-4 text-base font-bold text-slate-300 uppercase tracking-wider">🏅 Leaderboard</h2>
          {data.leaderboard.length === 0 ? (
            <p className="text-sm text-slate-500">No players yet. Be the first!</p>
          ) : (
            <ol className="space-y-2">
              {data.leaderboard.map((entry, i) => (
                <li
                  key={entry._id}
                  className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm ${
                    i === 0 ? "bg-yellow-500/10 border border-yellow-500/25" :
                    i === 1 ? "bg-slate-500/10 border border-slate-500/25" :
                    i === 2 ? "bg-orange-500/10 border border-orange-500/25" :
                    "bg-slate-800/50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span>{medals[i] || `${i + 1}.`}</span>
                    <span className="font-medium text-slate-200">{entry.username}</span>
                  </span>
                  <span className="font-bold text-emerald-400">{entry.highScore}</span>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Background */}
        <div className="card">
          <h2 className="mb-4 text-base font-bold text-slate-300 uppercase tracking-wider">🎨 Game Background</h2>
          <p className="mb-3 text-xs text-slate-500">Upload a custom image to use as your game background.</p>
          <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 transition ${uploading ? "border-slate-600 opacity-50" : "border-slate-600 hover:border-emerald-500/60 hover:bg-emerald-500/5"}`}>
            <span className="text-2xl">{uploading ? "⏳" : "📷"}</span>
            <span className="text-sm text-slate-400">{uploading ? "Uploading…" : "Click to choose image"}</span>
            <span className="text-xs text-slate-600">Max 1.5 MB</span>
            <input type="file" accept="image/*" onChange={onBgUpload} className="hidden" disabled={uploading} />
          </label>
          {fileError && <p className="mt-2 text-sm text-red-400">⚠️ {fileError}</p>}
        </div>

        {/* Match history */}
        <div className="card md:col-span-3">
          <h2 className="mb-4 text-base font-bold text-slate-300 uppercase tracking-wider">📜 Match History</h2>
          {data.matchHistory.length === 0 ? (
            <p className="text-sm text-slate-500">No matches yet — play your first game!</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                    <th className="pb-3 pr-6">Date</th>
                    <th className="pb-3 pr-6">Mode</th>
                    <th className="pb-3">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {data.matchHistory.slice(0, 20).map((m) => (
                    <tr key={m._id} className="border-t border-slate-800/60">
                      <td className="py-2.5 pr-6 text-slate-400">{new Date(m.playedAt).toLocaleString()}</td>
                      <td className="py-2.5 pr-6 text-slate-300 capitalize">{m.mode}</td>
                      <td className="py-2.5 font-semibold text-emerald-400">{m.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
