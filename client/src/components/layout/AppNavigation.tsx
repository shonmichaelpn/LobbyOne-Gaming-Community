import { Link } from "react-router-dom";
import {
  Home as HomeIcon,
  LogOut,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Server,
  Settings,
  Shield,
  Users,
} from "lucide-react";

import BrandLogo from "@/components/navigation/BrandLogo";

export type ThemeValue = "neon-blue" | "light" | "dark" | "neon-red";

export type ThemeOption = {
  value: ThemeValue;
  label: string;
  color: string;
};

export const APP_THEMES: ThemeOption[] = [
  { value: "neon-blue", label: "Neon Blue", color: "linear-gradient(135deg, #7c3aed, #06b6d4)" },
  { value: "light", label: "Light", color: "linear-gradient(135deg, #ffffff, #b9bdc9)" },
  { value: "dark", label: "Dark", color: "linear-gradient(135deg, #35363c, #999aa2)" },
  { value: "neon-red", label: "Neon Red", color: "linear-gradient(135deg, #ff304f, #ffb11b)" },
];

export const APP_NAV_ITEMS = [
  { to: "/home", label: "Home", icon: HomeIcon, page: "home" },
  { to: "/servers", label: "Servers", icon: Server, page: "servers" },
  { to: "/clans", label: "Clans", icon: Shield, page: "clans" },
  { to: "/players", label: "Players", icon: Users, page: "players" },
] as const;

type AppSidebarProps = {
  activePage: (typeof APP_NAV_ITEMS)[number]["page"];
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
    <aside className="home-sidebar">
      <div className="home-logo-row">
        <Link to="/home" className="home-logo">
          <BrandLogo className="home-logo-mark" />
          <span className="home-logo-text">LobbyOne</span>
        </Link>
        <button
          className="home-sidebar-toggle"
          type="button"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={onToggleCollapse}
        >
          {isCollapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
        </button>
      </div>

      <nav className="home-navigation" aria-label="Primary navigation">
        {APP_NAV_ITEMS.map(({ to, label, icon: Icon, page }) => (
          <Link key={to} to={to} className={`home-nav-link${page === activePage ? " active" : ""}`}>
            <Icon aria-hidden="true" />
            <span className="home-nav-label">{label}</span>
          </Link>
        ))}
      </nav>

      <div className="home-sidebar-bottom">
        <div className="home-theme-control">
          <button
            className="home-nav-link home-theme-trigger"
            type="button"
            aria-expanded={isThemeMenuOpen}
            aria-controls="home-theme-menu"
            onClick={onToggleThemeMenu}
          >
            <Palette aria-hidden="true" />
            <span className="home-nav-label">Appearance</span>
            <span className="home-theme-current">{currentTheme.label}</span>
          </button>
          <div className={`home-theme-popover${isThemeMenuOpen ? " open" : ""}`} id="home-theme-menu" role="menu" aria-label="Choose theme">
            <span className="home-theme-menu-title">Choose theme</span>
            {APP_THEMES.map(({ value, label, color }) => (
              <button
                key={value}
                type="button"
                role="menuitemradio"
                className={`home-theme-option${currentTheme.value === value ? " active" : ""}`}
                style={{ "--theme-option-color": color } as React.CSSProperties}
                aria-checked={currentTheme.value === value}
                onClick={() => onSelectTheme(value)}
              >
                <span className="home-theme-swatch" />
                <span>{label}</span>
                {currentTheme.value === value && <span className="home-theme-check" aria-hidden="true">✓</span>}
              </button>
            ))}
          </div>
        </div>

        <Link to="/settings" className="home-nav-link">
          <Settings aria-hidden="true" />
          <span className="home-nav-label">Settings</span>
        </Link>
        <button className="home-logout" type="button" onClick={onLogout}>
          <LogOut aria-hidden="true" />
          <span className="home-nav-label">Logout</span>
        </button>
      </div>
    </aside>
  );
}

export function AppMobileNav({ activePage }: { activePage: (typeof APP_NAV_ITEMS)[number]["page"] }) {
  return (
    <nav className="home-mobile-nav" aria-label="Mobile navigation">
      {APP_NAV_ITEMS.map(({ to, label, icon: Icon, page }) => (
        <Link key={to} to={to} className={page === activePage ? "active" : undefined}>
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
