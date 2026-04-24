import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, DEMO_MODE } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (DEMO_MODE) {
      // Auto-login as guest in demo mode
      setUser({ id: "guest", username: "Guest", highScore: 0, isGuest: true });
      setLoading(false);
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) { setLoading(false); return; }
    api("/api/users/me")
      .then((result) => setUser(result.user))
      .catch(() => localStorage.removeItem("token"))
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      setUser,
      logout: () => {
        localStorage.removeItem("token");
        setUser(DEMO_MODE ? { id: "guest", username: "Guest", highScore: 0, isGuest: true } : null);
      },
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
