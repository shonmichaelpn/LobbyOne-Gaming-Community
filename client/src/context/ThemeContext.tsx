import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { useAuth } from "./AuthContext";
import { fetchJson } from "@/lib/fetchJson";

type Theme =
  | "neon-blue"
  | "light"
  | "dark"
  | "neon-red";

type ThemeContextType = {
  theme: Theme;
  setTheme: (theme: Theme) => Promise<void>;
};

const ThemeContext = createContext<
  ThemeContextType | undefined
>(undefined);

export const ThemeProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { user } = useAuth();

  const [theme, setThemeState] = useState<Theme>("neon-blue");

  const setTheme = async (newTheme: Theme) => {
    const previousTheme = theme;

    setThemeState(newTheme);

    try {
        const { response, data } = await fetchJson<{ message?: string }>("/api/users/theme", {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
            theme: newTheme,
        }),
        });

        if (!response.ok) {
        throw new Error(
            data?.message || "Failed to save theme"
        );
        }

        console.log("✅ Theme saved:", newTheme);
    } catch (error) {
        console.error("❌ Failed to save theme:", error);

        setThemeState(previousTheme);
    }
    };

  useEffect(() => {    
    if (!user) {
      setThemeState("neon-blue");
      return;
    }

    setThemeState(user.theme || "neon-blue");
  }, [user]);

  useEffect(() => {
    const root = document.documentElement;

    if (theme === "neon-blue") {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", theme);
    }
  }, [theme]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useTheme must be used inside ThemeProvider"
    );
  }

  return context;
};
