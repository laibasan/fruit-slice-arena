import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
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
    }
  };

  return (
    <div className="mx-auto mt-20 max-w-md rounded-xl bg-slate-900 p-6">
      <h1 className="mb-4 text-2xl font-semibold">Welcome back</h1>
      <form onSubmit={onSubmit} className="space-y-3">
        <input className="w-full rounded bg-slate-800 p-2" placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        <input className="w-full rounded bg-slate-800 p-2" placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button className="w-full rounded bg-emerald-500 p-2 font-semibold text-black">Login</button>
      </form>
      <p className="mt-4 text-sm">No account? <Link className="text-emerald-400" to="/signup">Sign up</Link></p>
    </div>
  );
}
