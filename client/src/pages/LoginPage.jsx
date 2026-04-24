import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, DEMO_MODE } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(form),
      });
      localStorage.setItem("token", result.token);
      setUser(result.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (DEMO_MODE) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center px-4">
        <div className="card animate-slide-up w-full max-w-md text-center">
          <div className="mb-4 text-5xl animate-float">🎮</div>
          <h1 className="mb-2 text-2xl font-bold gradient-text">Demo Mode Active</h1>
          <p className="mb-6 text-slate-400 text-sm leading-relaxed">
            You&apos;re playing without a backend. Scores are saved locally.<br />
            No sign-in needed!
          </p>
          <Link to="/game" className="btn-primary w-full block text-center">
            🍉 Play Now
          </Link>
          <Link to="/dashboard" className="btn-ghost mt-3 w-full block text-center">
            View Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="card animate-slide-up w-full max-w-md">
        {/* Logo */}
        <div className="mb-6 text-center">
          <div className="text-5xl animate-float mb-3">🍉</div>
          <h1 className="text-2xl font-bold gradient-text">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-400">Sign in to continue slicing</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Username</label>
            <input
              id="login-username"
              className="input"
              placeholder="your_username"
              autoComplete="username"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Password</label>
            <input
              id="login-password"
              className="input"
              placeholder="••••••••"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              ⚠️ {error}
            </div>
          )}

          <button id="login-submit" type="submit" disabled={loading} className="btn-primary w-full mt-2">
            {loading ? "Signing in…" : "Login"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-400">
          No account?{" "}
          <Link to="/signup" className="font-semibold text-emerald-400 hover:text-emerald-300 transition">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
