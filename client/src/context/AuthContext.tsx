import {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";
import { fetchJson } from "@/lib/fetchJson";

type User = {
  id: string;
  username: string;
  displayName: string;
  email: string;
  theme: "neon-blue" | "light" | "dark" | "neon-red";
};

type AuthContextType = {
  user: User | null;
  login: (user: User) => void;
  logout: () => void;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export const AuthProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
  const restoreSession = async () => {
    try {
      const response = await fetch("/api/auth/me",{
          credentials: "include",
        }
      );

      if (!response.ok) {
        setUser(null);
        return;
      }

      const data = await response.json();
      console.log("🔄 Restored user:", data.user);

      setUser(data.user);
    } catch (error) {
      console.error(
        "❌ Failed to restore session:",
        error
      );

      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  restoreSession();
}, []);

  const login = (user: User) => {
    console.log("✅ Login state set:", user);
    setUser(user);
  };

  const logout = async () => {
    try {
      const { response, data } = await fetchJson<{ message?: string }>("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(
          data?.message || "Logout failed"
        );
      }

      console.log("✅ Logout successful");
    } catch (error) {
      console.error("❌ Logout failed:", error);
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};
