import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, LogOut, Settings } from "lucide-react";

import BrandLogo from "@/components/navigation/BrandLogo";
import { APP_NAV_ITEMS, type AppPage } from "@/constants/nav";
import { THEMES, type ThemeOption, type ThemeValue } from "@/constants/themes";
import { ThemeMenu } from "./ThemeMenu";

// Re-exported so existing imports keep working while pages move to @/constants.
export { APP_NAV_ITEMS };
export type { ThemeOption, ThemeValue };
export const APP_THEMES = THEMES;

type AppSidebarProps = {
  activePage: AppPage;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  currentTheme: ThemeOption;
  isThemeMenuOpen: boolean;
  onToggleThemeMenu: () => void;
  onSelectTheme: (value: ThemeValue) => void;
  onLogout: () => void;
};

export function AppSidebar({
  activePage,
  isCollapsed,
  onToggleCollapse,
  currentTheme,
  isThemeMenuOpen,
  onToggleThemeMenu,
  onSelectTheme,
  onLogout,
}: AppSidebarProps) {
  return (
    <aside className="app-sidebar">
      <div className="app-logo-row">
        <Link to="/home" className="app-logo">
          <BrandLogo className="app-logo-mark" />
          <span className="app-logo-text">LobbyOne</span>
        </Link>
        <button
          className="app-sidebar-toggle"
          type="button"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={onToggleCollapse}
        >
          {isCollapsed ? <ChevronRight aria-hidden="true" /> : <ChevronLeft aria-hidden="true" />}
        </button>
      </div>

      <nav className="app-navigation" aria-label="Primary navigation">
        {APP_NAV_ITEMS.map(({ to, label, icon: Icon, page }) => (
          <Link key={to} to={to} className={`app-nav-link${page === activePage ? " active" : ""}`}>
            <Icon aria-hidden="true" />
            <span className="app-nav-label">{label}</span>
          </Link>
        ))}
      </nav>

      <div className="app-sidebar-bottom">
        <ThemeMenu
          currentTheme={currentTheme}
          isOpen={isThemeMenuOpen}
          onToggle={onToggleThemeMenu}
          onSelect={onSelectTheme}
        />

        <Link to="/settings" className={`app-nav-link${activePage === "settings" ? " active" : ""}`}>
          <Settings aria-hidden="true" />
          <span className="app-nav-label">Settings</span>
        </Link>
        <button className="app-logout" type="button" onClick={onLogout}>
          <LogOut aria-hidden="true" />
          <span className="app-nav-label">Logout</span>
        </button>
      </div>
    </aside>
  );
}

export function AppMobileNav({ activePage }: { activePage: AppPage }) {
  return (
    <nav className="app-mobile-nav" aria-label="Mobile navigation">
      {APP_NAV_ITEMS.map(({ to, label, icon: Icon, page }) => (
        <Link key={to} to={to} className={page === activePage ? "active" : undefined}>
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
