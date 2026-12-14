import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, clearAuthToken, setAuthToken } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      setAccount(data.account || null);
    } catch {
      clearAuthToken();
      setAccount(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const loginAdmin = async (username, password) => {
    const { data } = await api.post("/auth/admin/login", { username, password });
    if (data.token) setAuthToken(data.token);
    setAccount(data.account);
    return data.account;
  };

  const loginTeam = async (username, password) => {
    const { data } = await api.post("/auth/team/login", { username, password });
    if (data.token) setAuthToken(data.token);
    setAccount(data.account);
    return data.account;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      clearAuthToken();
      setAccount(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        account,
        loading,
        isAuthenticated: Boolean(account),
        loginAdmin,
        loginTeam,
        logout,
        refreshMe
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return ctx;
}
