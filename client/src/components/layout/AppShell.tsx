import { useState, type ReactNode } from "react";

import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import type { AppPage } from "@/constants/nav";
import { getThemeOption, type ThemeValue } from "@/constants/themes";
import { AppMobileNav, AppSidebar } from "./AppNavigation";

// The shell (sidebar, topbar, page grid) is styled in layout.css. Importing it here
// means every page that uses AppShell gets those styles, wherever it is loaded from.
import "@/styles/layout.css";

type AppShellProps = {
  activePage: AppPage;
  /** Extra class on the page wrapper, e.g. "clans-page". */
  className?: string;
  children: ReactNode;
};

// The frame every signed-in page shares: sidebar, mobile nav, and the
// collapse / theme-menu state that used to be copied into each page.
export default function AppShell({ activePage, className = "", children }: AppShellProps) {
  const { logout } = useAuth();
  const { theme, setTheme } = useTheme();

  const [isCollapsed, setIsCollapsed] = useState(
    () => localStorage.getItem("lobbyone.sidebar.collapsed") === "true",
  );
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);

  const toggleSidebar = () => {
    setIsCollapsed((collapsed) => {
      const nextCollapsed = !collapsed;
      localStorage.setItem("lobbyone.sidebar.collapsed", String(nextCollapsed));
      return nextCollapsed;
    });
  };

  const selectTheme = (value: ThemeValue) => {
    void setTheme(value);
    setIsThemeMenuOpen(false);
  };

  const classes = ["app-page", className, isCollapsed ? "sidebar-collapsed" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes}>
      <AppSidebar
        activePage={activePage}
        isCollapsed={isCollapsed}
        onToggleCollapse={toggleSidebar}
        currentTheme={getThemeOption(theme)}
        isThemeMenuOpen={isThemeMenuOpen}
        onToggleThemeMenu={() => setIsThemeMenuOpen((open) => !open)}
        onSelectTheme={selectTheme}
        onLogout={logout}
      />

      {children}

      <AppMobileNav activePage={activePage} />
    </div>
  );
}
