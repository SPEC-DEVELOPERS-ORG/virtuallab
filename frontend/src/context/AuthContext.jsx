import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/axios.js";
import { AuthContext } from "./auth-context.js";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem("token")),
  );
  const [sessionError, setSessionError] = useState("");

  const restoreSession = useCallback(async ({ initial = false } = {}) => {
    const token = localStorage.getItem("token");

    if (!token) {
      if (!initial) {
        setUser(null);
        setSessionError("");
        setLoading(false);
      }
      return;
    }

    if (!initial) {
      setLoading(true);
      setSessionError("");
    }

    try {
      const response = await api.get("/auth/me");
      setUser(response.data.data.user);
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
      } else {
        setSessionError(
          error.response?.data?.error?.message ||
            "Unable to restore your session. Check your connection and try again.",
        );
      }
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("token");

    if (token) {
      api
        .get("/auth/me")
        .then((response) => {
          if (active) setUser(response.data.data.user);
        })
        .catch((error) => {
          if (!active) return;

          if (error.response?.status === 401) {
            localStorage.removeItem("token");
          } else {
            setSessionError(
              error.response?.data?.error?.message ||
                "Unable to restore your session. Check your connection and try again.",
            );
          }
          setUser(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, []);

  // Register a new user.
  const register = useCallback(async (userData) => {
    const response = await api.post("/auth/register", userData);
    const { token, user: registeredUser } = response.data.data;

    localStorage.setItem("token", token);
    setUser(registeredUser);
    setSessionError("");

    return registeredUser;
  }, []);

  // Log in an existing user.
  const login = useCallback(async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    const { token, user: loggedInUser } = response.data.data;

    localStorage.setItem("token", token);
    setUser(loggedInUser);
    setSessionError("");

    return loggedInUser;
  }, []);

  // Log out the current user.
  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setUser(null);
    setSessionError("");
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionError,
      isAuthenticated: Boolean(user),
      restoreSession,
      login,
      register,
      logout,
    }),
    [user, loading, sessionError, restoreSession, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
