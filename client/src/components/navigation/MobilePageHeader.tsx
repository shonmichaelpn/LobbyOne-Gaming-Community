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
      <header className={`home-topbar mobile-page-header${showOnDesktop ? " show-on-desktop" : ""}`}>
        <Link to="/home" className="mobile-header-brand" aria-label="LobbyOne home">
          <BrandLogo className="mobile-header-brand-logo" />
          <span>LobbyOne</span>
        </Link>
        <div className="home-user-area">
          <button className="home-notification" type="button" aria-label="Notifications">
            <Bell aria-hidden="true" />
          </button>
          <div className="home-user">
            <button
              className="home-avatar"
              type="button"
              aria-label="Open profile menu"
              aria-expanded={isProfileMenuOpen}
              aria-controls="home-mobile-profile-menu"
              onClick={() => setIsProfileMenuOpen((open) => !open)}
            >
              {displayName.charAt(0).toUpperCase()}
            </button>
            <div className="home-user-info">
              <strong>{displayName}</strong>
              <div className="home-user-meta">
                {user?.username && <span className="home-user-handle">@{user.username}</span>}
                <span className="home-user-status"><i aria-hidden="true" />Online</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div
        className={`home-mobile-profile-menu${isProfileMenuOpen ? " open" : ""}`}
        id="home-mobile-profile-menu"
        aria-hidden={!isProfileMenuOpen}
      >
        <Link to="/settings" onClick={() => setIsProfileMenuOpen(false)}>
          <User aria-hidden="true" />Profile
        </Link>
        <Link to="/settings" onClick={() => setIsProfileMenuOpen(false)}>
          <Settings aria-hidden="true" />Settings
        </Link>
        <button
          className="home-mobile-theme-trigger"
          type="button"
          aria-expanded={isThemeListOpen}
          aria-controls="home-mobile-theme-list"
          onClick={() => setIsThemeListOpen((open) => !open)}
        >
          <Palette aria-hidden="true" />Theme<span>{currentTheme.label}</span>
        </button>
        <div
          className={`home-mobile-theme-list${isThemeListOpen ? " open" : ""}`}
          id="home-mobile-theme-list"
          aria-label="Choose theme"
        >
          {THEMES.map(({ value, label, color }) => (
            <button
              key={value}
              type="button"
              className={`home-theme-option${currentTheme.value === value ? " active" : ""}`}
              style={{ "--theme-option-color": color } as CSSProperties}
              aria-pressed={currentTheme.value === value}
              onClick={() => selectTheme(value)}
            >
              <span className="home-theme-swatch" />
              <span>{label}</span>
              {currentTheme.value === value && <span className="home-theme-check" aria-hidden="true">✓</span>}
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
