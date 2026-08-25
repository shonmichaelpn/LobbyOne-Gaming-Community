import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

import {
  Bell,
  Palette,
  Gamepad2,
  Home as HomeIcon,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Server,
  Settings,
  Shield,
  User,
  Users,
} from "lucide-react";
import "./Home.css";

interface FeaturedSpace {
  title: string;
  genre: string;
  players: string;
  image: string;
}

// Extends CSSProperties so the "--active-index" custom property is
// recognised on the style prop instead of tripping the CSS type check.
interface FeaturedRailStyle extends CSSProperties {
  "--active-index"?: number;
}

const featuredSpaces: FeaturedSpace[] = [
  {
    title: "Neon District",
    genre: "COMPETITIVE FPS",
    players: "1,284 playing now",
    image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=85",
  },
  {
    title: "Apex Arena",
    genre: "BATTLE ROYALE",
    players: "846 playing now",
    image: "https://images.unsplash.com/photo-1542751110-97427bbecf20?auto=format&fit=crop&w=1200&q=85",
  },
  {
    title: "Night Drive",
    genre: "RACING LEAGUE",
    players: "392 playing now",
    image: "https://images.unsplash.com/photo-1511882150382-421056c89033?auto=format&fit=crop&w=1200&q=85",
  },
  {
    title: "Eclipse",
    genre: "OPEN WORLD",
    players: "2,031 playing now",
    image: "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=85",
  },
  {
    title: "Final Round",
    genre: "FIGHTING",
    players: "618 playing now",
    image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=85",
  },
];

const ROTATION_INTERVAL_MS = 3500;

const themes = [
  { value: "neon-blue", label: "Neon Blue", color: "linear-gradient(135deg, #7c3aed, #06b6d4)" },
  { value: "light", label: "Light", color: "linear-gradient(135deg, #ffffff, #b9bdc9)" },
  { value: "dark", label: "Dark", color: "linear-gradient(135deg, #35363c, #999aa2)" },
  { value: "neon-red", label: "Neon Red", color: "linear-gradient(135deg, #ff304f, #ffb11b)" },
] as const;

function Home() {
  // Get user
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isMobileThemeListOpen, setIsMobileThemeListOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rotationTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const startRotation = () => {
    if (rotationTimer.current) {
      clearInterval(rotationTimer.current);
    }
    rotationTimer.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featuredSpaces.length);
    }, ROTATION_INTERVAL_MS);
  };

  useEffect(() => {
    startRotation();
    return () => {
      if (rotationTimer.current) {
        clearInterval(rotationTimer.current);
      }
    };
  }, []);

  const goToSlide = (index: number) => {
    setActiveIndex(index);
    startRotation(); // reset the 3.5s clock so it doesn't jump right after a manual tap
  };

  const railStyle: FeaturedRailStyle = { "--active-index": activeIndex };
  const currentTheme = themes.find(({ value }) => value === theme) ?? themes[0];

  const selectTheme = (value: (typeof themes)[number]["value"]) => {
    void setTheme(value);
    setIsThemeMenuOpen(false);
  };

  return (
    <div className={`home-page${isSidebarCollapsed ? " sidebar-collapsed" : ""}`}>
      <aside className="home-sidebar">
        <div className="home-logo-row">
          <Link to="/home" className="home-logo">
            <span className="home-logo-mark" />
            <span className="home-logo-text">LOBBY<span>ONE</span></span>
          </Link>
          <button className="home-sidebar-toggle" type="button" aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)}>
            {isSidebarCollapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
          </button>
        </div>
        <nav className="home-navigation">
          <Link to="/home" className="home-nav-link active"><HomeIcon aria-hidden="true" /><span className="home-nav-label">Home</span></Link>
          <Link to="/servers" className="home-nav-link"><Server aria-hidden="true" /><span className="home-nav-label">Servers</span></Link>
          <Link to="/clans" className="home-nav-link"><Shield aria-hidden="true" /><span className="home-nav-label">Clans</span></Link>
          <Link to="/players" className="home-nav-link"><Users aria-hidden="true" /><span className="home-nav-label">Players</span></Link>
        </nav>

        <div className="home-sidebar-bottom">
          <div className="home-theme-control">
            <button
              className="home-nav-link home-theme-trigger"
              type="button"
              aria-expanded={isThemeMenuOpen}
              aria-controls="home-theme-menu"
              onClick={() => setIsThemeMenuOpen((open) => !open)}
            >
              <Palette aria-hidden="true" />
              <span className="home-nav-label">Appearance</span>
              <span className="home-theme-current">{currentTheme.label}</span>
            </button>
            <div className={`home-theme-popover${isThemeMenuOpen ? " open" : ""}`} id="home-theme-menu" role="menu" aria-label="Choose theme">
              <span className="home-theme-menu-title">Choose theme</span>
              {themes.map(({ value, label, color }) => (
                <button
                  key={value}
                  type="button"
                  role="menuitemradio"
                  className={`home-theme-option${theme === value ? " active" : ""}`}
                  style={{ "--theme-option-color": color } as CSSProperties}
                  aria-checked={theme === value}
                  onClick={() => selectTheme(value)}
                >
                  <span className="home-theme-swatch" />
                  <span>{label}</span>
                  {theme === value && <span className="home-theme-check" aria-hidden="true">✓</span>}
                </button>
              ))}
            </div>
          </div>

          <Link to="/settings" className="home-nav-link"><Settings aria-hidden="true" /><span className="home-nav-label">Settings</span></Link>
          <button className="home-logout" type="button" onClick={logout}>
              <LogOut aria-hidden="true" />
            <span className="home-nav-label">Logout</span>
          </button>
        </div>
      </aside>

      <main className="home-main">
        <header className="home-topbar">
          <div className="home-user-area">
            <button className="home-notification" type="button" aria-label="Notifications"><Bell aria-hidden="true" /></button>
            <div className="home-user">
              <button className="home-avatar" type="button" aria-label="Open profile menu" aria-expanded={isProfileMenuOpen} onClick={() => setIsProfileMenuOpen((open) => !open)}>
                {(user?.displayName || user?.username || "U").charAt(0).toUpperCase()}
              </button>
              <div className="home-user-info">
                <strong>{user?.displayName || user?.username || "Unknown"}</strong>
                <div className="home-user-meta">
                  {user?.username && <span className="home-user-handle">@{user.username}</span>}
                  <span className="home-user-status"><i aria-hidden="true" />Online</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        <section className="home-featured" aria-label="Featured game spaces">
          <div className="home-featured-intro">
            <p>DISCOVER</p>
            <h1>Choose your next lobby.</h1>
          </div>

          <div className="home-featured-viewport">
            <div className="home-featured-rail" style={railStyle}>
            {featuredSpaces.map((space) => (
              <Link
                to="/servers"
                className="home-featured-card"
                key={space.title}
                style={{ backgroundImage: `url(${space.image})` }}
              >
                <div className="home-featured-shade" />
                <div className="home-featured-content">
                  <span className="home-featured-genre">{space.genre}</span>
                  <h2>{space.title}</h2>
                  <span className="home-featured-players"><i />{space.players}</span>
                  <span className="home-featured-cta">Explore lobby <span aria-hidden="true">↗</span></span>
                </div>
              </Link>
            ))}
            </div>
          </div>

          {/* Mobile-only slide indicators — hidden on desktop via CSS */}
          <div className="home-featured-dots" role="tablist" aria-label="Featured game slides">
            {featuredSpaces.map((space, index) => (
              <button
                key={space.title}
                type="button"
                role="tab"
                className={`home-featured-dot${index === activeIndex ? " active" : ""}`}
                aria-label={`Show ${space.title}`}
                aria-selected={index === activeIndex}
                onClick={() => goToSlide(index)}
              />
            ))}
          </div>
        </section>

        <section className="home-stats">
          <div className="home-stat-card"><span className="home-stat-label">FRIENDS</span><strong>12</strong><span className="home-stat-detail">4 online now</span></div>
          <div className="home-stat-card"><span className="home-stat-label">SERVERS</span><strong>8</strong><span className="home-stat-detail">3 active</span></div>
          <div className="home-stat-card"><span className="home-stat-label">CLANS</span><strong>24</strong><span className="home-stat-detail">2 active now</span></div>
        </section>

        <section className="home-section">
          <div className="home-section-heading"><h2>Quick Actions</h2></div>
          <div className="home-actions">
            <Link to="/servers" className="home-action-card"><div className="home-action-icon"><Search aria-hidden="true" /></div><div><h3>Find a Server</h3><p>Discover servers and start playing.</p></div></Link>
            <Link to="/players" className="home-action-card"><div className="home-action-icon"><Users aria-hidden="true" /></div><div><h3>Find Players</h3><p>Meet players and build your squad.</p></div></Link>
            <Link to="/clans" className="home-action-card"><div className="home-action-icon"><Shield aria-hidden="true" /></div><div><h3>Explore Clans</h3><p>Find a clan that matches your style.</p></div></Link>
          </div>
        </section>

        <section className="home-dashboard-grid">
          <div className="home-panel">
            <div className="home-panel-header"><h2>Recent Activity</h2><button type="button">View All</button></div>
            <div className="home-activity">
              <div className="home-activity-item"><div className="home-activity-avatar">J</div><div><strong>Jordan joined your clan</strong><span>10 minutes ago</span></div></div>
              <div className="home-activity-item"><div className="home-activity-avatar">M</div><div><strong>Mike sent you a friend request</strong><span>35 minutes ago</span></div></div>
              <div className="home-activity-item"><div className="home-activity-avatar">S</div><div><strong>Shadow Warriors became active</strong><span>1 hour ago</span></div></div>
            </div>
          </div>

          <div className="home-panel">
            <div className="home-panel-header"><h2>Your Servers</h2><Link to="/servers">View All</Link></div>
            <div className="home-server-list">
              {[["Valorant India", "128 players online"], ["Counter Strike", "64 players online"], ["Fortnite Squad", "32 players online"]].map(([name, players]) => (
                <div className="home-server-item" key={name}>
                  <div className="home-server-icon"><Gamepad2 aria-hidden="true" /></div>
                  <div><strong>{name}</strong><span>{players}</span></div>
                  <span className="home-online-dot" />
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <div className={`home-mobile-profile-menu${isProfileMenuOpen ? " open" : ""}`} aria-hidden={!isProfileMenuOpen}>
        <Link to="/settings" onClick={() => setIsProfileMenuOpen(false)}><User aria-hidden="true" />Profile</Link>
        <Link to="/settings" onClick={() => setIsProfileMenuOpen(false)}><Settings aria-hidden="true" />Settings</Link>
        <button
          className="home-mobile-theme-trigger"
          type="button"
          aria-expanded={isMobileThemeListOpen}
          aria-controls="home-mobile-theme-list"
          onClick={() => setIsMobileThemeListOpen((open) => !open)}
        >
          <Palette aria-hidden="true" />Theme<span>{currentTheme.label}</span>
        </button>
        <div className={`home-mobile-theme-list${isMobileThemeListOpen ? " open" : ""}`} id="home-mobile-theme-list" aria-label="Choose theme">
          {themes.map(({ value, label, color }) => (
            <button
              key={value}
              type="button"
              className={`home-theme-option${theme === value ? " active" : ""}`}
              style={{ "--theme-option-color": color } as CSSProperties}
              aria-pressed={theme === value}
              onClick={() => {
                selectTheme(value);
                setIsMobileThemeListOpen(false);
              }}
            >
              <span className="home-theme-swatch" />
              <span>{label}</span>
              {theme === value && <span className="home-theme-check" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
        <button type="button" onClick={logout}>
          <LogOut aria-hidden="true" />Logout
        </button>
      </div>

      <nav className="home-mobile-nav" aria-label="Mobile navigation">
        <Link to="/home" className="active"><HomeIcon aria-hidden="true" /><span>Home</span></Link>
        <Link to="/servers"><Server aria-hidden="true" /><span>Servers</span></Link>
        <Link to="/clans"><Shield aria-hidden="true" /><span>Clans</span></Link>
        <Link to="/players"><Users aria-hidden="true" /><span>Players</span></Link>
      </nav>
    </div>
  );
}

export default Home;
