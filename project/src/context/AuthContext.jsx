import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { TOKEN_KEY } from "../api/client";

const AuthContext = createContext(null);

function readStoredSession() {
  return {
    token: localStorage.getItem(TOKEN_KEY) || "",
    userName: localStorage.getItem("userName") || "",
    role: localStorage.getItem("role") || "",
  };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession);

  const login = useCallback(({ token, userName, role }) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem("userName", userName || "");
    localStorage.setItem("role", role || "");
    setSession({ token, userName: userName || "", role: role || "" });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("userName");
    localStorage.removeItem("role");
    setSession({ token: "", userName: "", role: "" });
  }, []);

  const isAuthenticated = Boolean(session.token);

  const value = useMemo(
    () => ({
      token: session.token,
      userName: session.userName,
      role: session.role,
      isAuthenticated,
      login,
      logout,
    }),
    [session, isAuthenticated, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export default AuthContext;
