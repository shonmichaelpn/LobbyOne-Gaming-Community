import { useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Bell, LogOut, Palette, Settings, User } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { THEMES, getThemeOption, type ThemeValue } from "@/constants/themes";
import BrandLogo from "./BrandLogo";

interface MobilePageHeaderProps {
  showOnDesktop?: boolean;
}

function MobilePageHeader({ showOnDesktop = false }: MobilePageHeaderProps) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isThemeListOpen, setIsThemeListOpen] = useState(false);
  const currentTheme = getThemeOption(theme);
  const displayName = user?.displayName || user?.username || "Unknown";

  const selectTheme = (value: ThemeValue) => {
    void setTheme(value);
    setIsThemeListOpen(false);
  };

  return (
    <>
      <header className={`app-topbar mobile-page-header${showOnDesktop ? " show-on-desktop" : ""}`}>
        <Link to="/home" className="mobile-header-brand" aria-label="LobbyOne home">
          <BrandLogo className="mobile-header-brand-logo" />
          <span>LobbyOne</span>
        </Link>
        <div className="app-user-area">
          <button className="app-notification" type="button" aria-label="Notifications">
            <Bell aria-hidden="true" />
          </button>
          <div className="app-user">
            <button
              className="app-avatar"
              type="button"
              aria-label="Open profile menu"
              aria-expanded={isProfileMenuOpen}
              aria-controls="app-mobile-profile-menu"
              onClick={() => setIsProfileMenuOpen((open) => !open)}
            >
              {displayName.charAt(0).toUpperCase()}
            </button>
            <div className="app-user-info">
              <strong>{displayName}</strong>
              <div className="app-user-meta">
                {user?.username && <span className="app-user-handle">@{user.username}</span>}
                <span className="app-user-status"><i aria-hidden="true" />Online</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div
        className={`app-mobile-profile-menu${isProfileMenuOpen ? " open" : ""}`}
        id="app-mobile-profile-menu"
        aria-hidden={!isProfileMenuOpen}
      >
        <Link to="/settings" onClick={() => setIsProfileMenuOpen(false)}>
          <User aria-hidden="true" />Profile
        </Link>
        <Link to="/settings" onClick={() => setIsProfileMenuOpen(false)}>
          <Settings aria-hidden="true" />Settings
        </Link>
        <button
          className="app-mobile-theme-trigger"
          type="button"
          aria-expanded={isThemeListOpen}
          aria-controls="app-mobile-theme-list"
          onClick={() => setIsThemeListOpen((open) => !open)}
        >
          <Palette aria-hidden="true" />Theme<span>{currentTheme.label}</span>
        </button>
        <div
          className={`app-mobile-theme-list${isThemeListOpen ? " open" : ""}`}
          id="app-mobile-theme-list"
          aria-label="Choose theme"
        >
          {THEMES.map(({ value, label, color }) => (
            <button
              key={value}
              type="button"
              className={`app-theme-option${currentTheme.value === value ? " active" : ""}`}
              style={{ "--theme-option-color": color } as CSSProperties}
              aria-pressed={currentTheme.value === value}
              onClick={() => selectTheme(value)}
            >
              <span className="app-theme-swatch" />
              <span>{label}</span>
              {currentTheme.value === value && <span className="app-theme-check" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
        <button type="button" onClick={logout}>
          <LogOut aria-hidden="true" />Logout
        </button>
      </div>
    </>
  );
}

export default MobilePageHeader;
