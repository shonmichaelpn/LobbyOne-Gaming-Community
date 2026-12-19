import MobilePageHeader from "@/components/navigation/MobilePageHeader";
import AppShell from "@/components/layout/AppShell";
import { THEMES } from "@/constants/themes";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { AtSign, Check, Mail, Palette, UserRound } from "lucide-react";

import "./Settings.css";

export default function Settings() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const displayName = user?.displayName || "LobbyOne Player";
  const username = user?.username ? `@${user.username}` : "@not-set";
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "LO";

  return (
    <AppShell activePage="settings" className="settings-page">
      <MobilePageHeader />
      <main className="settings-main">
        <header className="settings-header">
          <h1>Settings</h1>
          <p>Manage your account and customize your LobbyOne experience.</p>
        </header>

        <div className="settings-layout">
          <aside className="settings-profile-card" aria-labelledby="settings-profile-title">
            <div className="settings-profile-cover" aria-hidden="true" />
            <div className="settings-profile-body">
              <div className="settings-avatar" aria-hidden="true">
                {initials}
                <span className="settings-avatar-status" />
              </div>
              <div className="settings-profile-name">
                <h2 id="settings-profile-title">{displayName}</h2>
                <p>{username}</p>
              </div>
            </div>

            <dl className="settings-profile">
              <div>
                <dt><UserRound aria-hidden="true" /><span>Display name</span></dt>
                <dd>{displayName}</dd>
              </div>
              <div>
                <dt><AtSign aria-hidden="true" /><span>Username</span></dt>
                <dd>{username}</dd>
              </div>
              <div>
                <dt><Mail aria-hidden="true" /><span>Email</span></dt>
                <dd>{user?.email || "Not set"}</dd>
              </div>
            </dl>
          </aside>

          <section className="settings-panel" aria-labelledby="settings-theme-title">
            <div className="settings-panel-heading">
              <span className="settings-panel-icon" aria-hidden="true"><Palette /></span>
              <div>
                <h2 id="settings-theme-title">Appearance</h2>
                <p>Choose how LobbyOne looks for you.</p>
              </div>
            </div>

            <div className="settings-theme-options" role="radiogroup" aria-label="Color theme">
              {THEMES.map(({ value, label, color }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  className={`settings-theme-option${theme === value ? " active" : ""}`}
                  aria-checked={theme === value}
                  onClick={() => void setTheme(value)}
                >
                  <span className="settings-theme-preview" style={{ background: color }} aria-hidden="true">
                    <span />
                    <span />
                  </span>
                  <span className="settings-theme-label">
                    {label}
                    {theme === value && (
                      <span className="settings-theme-check" aria-label="Selected"><Check /></span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </main>
    </AppShell>
  );
}
