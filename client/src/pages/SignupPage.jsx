import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, DEMO_MODE } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function SignupPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (DEMO_MODE) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center px-4">
        <div className="card animate-slide-up w-full max-w-md text-center">
          <div className="mb-4 text-5xl animate-float">🍉</div>
          <h1 className="mb-2 text-2xl font-bold gradient-text">Demo Mode</h1>
          <p className="mb-6 text-slate-400 text-sm">No account needed in demo mode!</p>
          <Link to="/game" className="btn-primary w-full block text-center">🎮 Play Now</Link>
        </div>
      </div>
    );
  }

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const username = form.username.trim().toLowerCase();
    const password = form.password.trim();
    if (!username || !password) { setError("Username and password are required."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    try {
      const result = await api("/api/auth/signup", { method: "POST", body: JSON.stringify({ username, password }) });
      localStorage.setItem("token", result.token);
      setUser(result.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="card animate-slide-up w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="text-5xl animate-float mb-3">🍓</div>
          <h1 className="text-2xl font-bold gradient-text">Create your account</h1>
          <p className="mt-1 text-sm text-slate-400">Join the arena and climb the leaderboard</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Username</label>
            <input id="signup-username" className="input" placeholder="lowercase, numbers, underscore"
              value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
            <p className="mt-1 text-xs text-slate-500">3–20 characters: a–z, 0–9, _</p>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Password</label>
            <input id="signup-password" className="input" placeholder="At least 6 characters" type="password"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              ⚠️ {error}
            </div>
          )}

          <button id="signup-submit" type="submit" disabled={loading} className="btn-primary w-full mt-2">
            {loading ? "Creating account…" : "Create Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-400">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-emerald-400 hover:text-emerald-300 transition">Login</Link>
        </p>
      </div>
    </div>
  );
}
