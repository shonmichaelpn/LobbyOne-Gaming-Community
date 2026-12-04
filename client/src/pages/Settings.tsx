import MobilePageHeader from "@/components/navigation/MobilePageHeader";
import AppShell from "@/components/layout/AppShell";
import { THEMES } from "@/constants/themes";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

import "./Settings.css";

export default function Settings() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();

  return (
    <AppShell activePage="settings" className="settings-page">
      <MobilePageHeader />
      <main className="settings-main">
        <header className="settings-header">
          <h1>Settings</h1>
          <p>Manage your profile details and appearance.</p>
        </header>

        <section className="settings-panel" aria-labelledby="settings-profile-title">
          <h2 id="settings-profile-title">Profile</h2>
          <dl className="settings-profile">
            <div>
              <dt>Display name</dt>
              <dd>{user?.displayName || "Not set"}</dd>
            </div>
            <div>
              <dt>Username</dt>
              <dd>{user?.username ? `@${user.username}` : "Not set"}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{user?.email || "Not set"}</dd>
            </div>
          </dl>
        </section>

        <section className="settings-panel" aria-labelledby="settings-theme-title">
          <h2 id="settings-theme-title">Appearance</h2>
          <p>Choose the color theme for LobbyOne.</p>
          <div className="settings-theme-options">
            {THEMES.map(({ value, label, color }) => (
              <button
                key={value}
                type="button"
                className={`settings-theme-option${theme === value ? " active" : ""}`}
                aria-pressed={theme === value}
                onClick={() => void setTheme(value)}
              >
                <span className="settings-theme-swatch" style={{ background: color }} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </section>
      </main>
    </AppShell>
  );
}
