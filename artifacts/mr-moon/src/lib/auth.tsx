import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useGetCurrentUser, setAuthTokenGetter, User } from "@workspace/api-client-react";
import { useLocation } from "wouter";

const TOKEN_KEY = "mr_moon_token";

setAuthTokenGetter(() => localStorage.getItem(TOKEN_KEY));

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem(TOKEN_KEY));
  const [, setLocation] = useLocation();

  const { data: user, isLoading: isUserLoading } = useGetCurrentUser({
    query: {
      enabled: !!token,
      retry: false,
    }
  });

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setLocation("/login");
  };

  // If token is present but user fetch fails (e.g., expired token), we might want to log them out
  // But let's trust the error handling in custom-fetch or just let the query fail and user will be null

  return (
    <AuthContext.Provider value={{
      user: user || null,
      isLoading: isUserLoading && !!token,
      token,
      login,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
