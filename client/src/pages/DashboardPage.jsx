import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [fileError, setFileError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    api("/api/users/dashboard").then(setData).catch(() => setData(null));
  }, []);

  const onBgUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setFileError("Image too large. Keep it below 1.5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      await api("/api/users/background", {
        method: "POST",
        body: JSON.stringify({ backgroundDataUrl: reader.result }),
      });
      const refresh = await api("/api/users/dashboard");
      setData(refresh);
      setFileError("");
    };
    reader.readAsDataURL(file);
  };

  if (!data) return <div className="p-6">Loading dashboard...</div>;

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-8 md:grid-cols-3">
      <section className="rounded-xl bg-slate-900 p-4">
        <h2 className="text-lg font-semibold">Your Stats</h2>
        <p className="mt-2 text-sm">High Score: {data.highScore}</p>
        <p className="text-sm">Total Matches: {data.matchHistory.length}</p>
        <button onClick={() => navigate("/game")} className="mt-4 rounded bg-emerald-500 px-4 py-2 font-semibold text-black">Play Now</button>
      </section>

      <section className="rounded-xl bg-slate-900 p-4">
        <h2 className="text-lg font-semibold">Background</h2>
        <input type="file" accept="image/*" onChange={onBgUpload} className="mt-3 block w-full text-sm" />
        {fileError && <p className="mt-2 text-sm text-red-400">{fileError}</p>}
      </section>

      <section className="rounded-xl bg-slate-900 p-4">
        <h2 className="text-lg font-semibold">Leaderboard</h2>
        <ul className="mt-3 space-y-1 text-sm">
          {data.leaderboard.map((entry, index) => (
            <li key={entry._id}>{index + 1}. {entry.username} - {entry.highScore}</li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl bg-slate-900 p-4 md:col-span-3">
        <h2 className="text-lg font-semibold">Match History</h2>
        <ul className="mt-3 space-y-1 text-sm">
          {data.matchHistory.slice(0, 20).map((m) => (
            <li key={m._id}>{new Date(m.playedAt).toLocaleString()} - {m.mode} - score {m.score}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
