import { Navigate, Route, Routes, Link } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { DEMO_MODE } from "./lib/api";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import DashboardPage from "./pages/DashboardPage";
import GamePage from "./pages/GamePage";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin-slow text-5xl">🍉</div>
      </div>
    );
  if (!user) return <Navigate to="/login" />;
  return children;
}

export default function App() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(135deg, #020617 0%, #0a1628 50%, #020617 100%)" }}>
      {/* Decorative orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full opacity-10" style={{ background: "radial-gradient(circle, #4ade80, transparent)" }} />
        <div className="absolute -right-32 top-1/3 h-80 w-80 rounded-full opacity-10" style={{ background: "radial-gradient(circle, #22d3ee, transparent)" }} />
        <div className="absolute bottom-0 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full opacity-5" style={{ background: "radial-gradient(circle, #a78bfa, transparent)" }} />
      </div>

      {/* Nav */}
      <nav className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2">
          <span className="text-2xl">🍉</span>
          <span className="text-xl font-bold gradient-text">Fruit Slice Arena</span>
          {DEMO_MODE && <span className="badge text-xs ml-1">Demo</span>}
        </Link>
        <div className="flex items-center gap-3 text-sm font-medium">
          {user ? (
            <>
              <span className="hidden text-slate-400 sm:block">
                👋 <span className="text-slate-200">{user.username}</span>
              </span>
              <Link to="/dashboard" className="rounded-lg px-3 py-2 text-slate-300 transition hover:text-white hover:bg-slate-800">
                Dashboard
              </Link>
              <Link to="/game" className="rounded-lg px-3 py-2 text-slate-300 transition hover:text-white hover:bg-slate-800">
                🎮 Play
              </Link>
              {!DEMO_MODE && (
                <button onClick={logout} className="btn-ghost px-4 py-2 text-sm">
                  Logout
                </button>
              )}
            </>
          ) : (
            <>
              <Link to="/login" className="rounded-lg px-4 py-2 text-slate-300 transition hover:text-white hover:bg-slate-800">
                Login
              </Link>
              <Link to="/signup" className="btn-primary px-4 py-2 text-sm">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Routes */}
      <main className="relative z-10">
        <Routes>
          <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/game" element={<ProtectedRoute><GamePage /></ProtectedRoute>} />
        </Routes>
      </main>
    </div>
  );
}
