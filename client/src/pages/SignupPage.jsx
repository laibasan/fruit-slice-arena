import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function SignupPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const username = form.username.trim().toLowerCase();
    const password = form.password.trim();
    if (!username || !password) {
      setError("Username and password are required.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    try {
      const result = await api("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ username, password }),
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

  return (
    <div className="mx-auto mt-20 max-w-md rounded-xl bg-slate-900 p-6">
      <h1 className="mb-4 text-2xl font-semibold">Create your account</h1>
      <form onSubmit={onSubmit} className="space-y-3">
        <input className="w-full rounded bg-slate-800 p-2" placeholder="Username (lowercase, numbers, _)" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        <input className="w-full rounded bg-slate-800 p-2" placeholder="Password (min 6)" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button disabled={loading} className="w-full rounded bg-emerald-500 p-2 font-semibold text-black disabled:cursor-not-allowed disabled:opacity-60">{loading ? "Creating account..." : "Sign up"}</button>
      </form>
      <p className="mt-4 text-sm">Already registered? <Link className="text-emerald-400" to="/login">Login</Link></p>
    </div>
  );
}
