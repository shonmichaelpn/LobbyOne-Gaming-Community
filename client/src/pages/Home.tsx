import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

import {
  Bell,
  Palette,
  Home as HomeIcon,
  LogOut,
  MessageSquare,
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

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FeaturedSpace {
  title: string;
  genre: string;
  players: string;
  image: string;
}

interface NavItem {
  to: string;
  label: string;
  icon: typeof HomeIcon;
}

interface StatItem {
  label: string;
  value: string;
  detail: string;
}

interface QuickAction {
  to: string;
  icon: typeof Search;
  title: string;
  description: string;
}

interface ActivityItem {
  avatar: string;
  title: string;
  time: string;
}

interface FriendItem {
  name: string;
  avatar: string;
  status: string;
  activity: string;
}

type ThemeValue = "neon-blue" | "light" | "dark" | "neon-red";

interface ThemeOption {
  value: ThemeValue;
  label: string;
  color: string;
}

// ---------------------------------------------------------------------------
// Static data
// ---------------------------------------------------------------------------

const ROTATION_INTERVAL_MS = 3500;

const NAV_ITEMS: NavItem[] = [
  { to: "/home", label: "Home", icon: HomeIcon },
  { to: "/servers", label: "Servers", icon: Server },
  { to: "/clans", label: "Clans", icon: Shield },
  { to: "/players", label: "Players", icon: Users },
];

const THEMES: ThemeOption[] = [
  { value: "neon-blue", label: "Neon Blue", color: "linear-gradient(135deg, #7c3aed, #06b6d4)" },
  { value: "light", label: "Light", color: "linear-gradient(135deg, #ffffff, #b9bdc9)" },
  { value: "dark", label: "Dark", color: "linear-gradient(135deg, #35363c, #999aa2)" },
  { value: "neon-red", label: "Neon Red", color: "linear-gradient(135deg, #ff304f, #ffb11b)" },
];

const FEATURED_SPACES: FeaturedSpace[] = [
  {
    title: "New Season Arrives",
    genre: "COMPETITIVE SEASON",
    players: "Season 12 - Live Now",
    image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=85",
  },
  {
    title: "Championship Finals",
    genre: "TOURNAMENT",
    players: "Live in 2 hours",
    image: "https://images.unsplash.com/photo-1542751110-97427bbecf20?auto=format&fit=crop&w=1200&q=85",
  },
  {
    title: "New Game Mode",
    genre: "UPDATE",
    players: "Available now",
    image: "https://images.unsplash.com/photo-1511882150382-421056c89033?auto=format&fit=crop&w=1200&q=85",
  },
];

const STATS: StatItem[] = [
  { label: "FRIENDS", value: "12", detail: "4 online now" },
  { label: "SERVERS", value: "8", detail: "3 active" },
  { label: "CLANS", value: "24", detail: "2 active now" },
];

const QUICK_ACTIONS: QuickAction[] = [
  { to: "/servers", icon: Search, title: "Find a Server", description: "Discover servers and start playing." },
  { to: "/players", icon: Users, title: "Find Players", description: "Meet players and build your squad." },
  { to: "/clans", icon: Shield, title: "Explore Clans", description: "Find a clan that matches your style." },
];

const RECENT_ACTIVITY: ActivityItem[] = [
  { avatar: "J", title: "Jordan joined your clan", time: "10 minutes ago" },
  { avatar: "M", title: "Mike sent you a friend request", time: "35 minutes ago" },
  { avatar: "S", title: "Shadow Warriors became active", time: "1 hour ago" },
];

const FRIENDS_ONLINE: FriendItem[] = [
  { name: "Alex Carter", avatar: "A", status: "online", activity: "In Lobby" },
  { name: "Raven", avatar: "R", status: "online", activity: "In Game - Valorant" },
  { name: "Mira", avatar: "M", status: "online", activity: "In Lobby" },
  { name: "Titan", avatar: "T", status: "online", activity: "Online" },
];

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  currentTheme: ThemeOption;
  isThemeMenuOpen: boolean;
  onToggleThemeMenu: () => void;
  onSelectTheme: (value: ThemeValue) => void;
  onLogout: () => void;
}

function Sidebar({
  isCollapsed,
  onToggleCollapse,
  currentTheme,
  isThemeMenuOpen,
  onToggleThemeMenu,
  onSelectTheme,
  onLogout,
}: SidebarProps) {
  return (
    <aside className="home-sidebar">
      <div className="home-logo-row">
        <Link to="/home" className="home-logo">
          <span className="home-logo-mark" />
          <span className="home-logo-text">LOBBY<span>ONE</span></span>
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

      <nav className="home-navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className={`home-nav-link${to === "/home" ? " active" : ""}`}>
            <Icon aria-hidden="true" />
            <span className="home-nav-label">{label}</span>
          </Link>
        ))}
      </nav>

      <div className="home-sidebar-bottom">
        <ThemeControl
          currentTheme={currentTheme}
          isOpen={isThemeMenuOpen}
          onToggle={onToggleThemeMenu}
          onSelect={onSelectTheme}
        />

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

interface ThemeControlProps {
  currentTheme: ThemeOption;
  isOpen: boolean;
  onToggle: () => void;
  onSelect: (value: ThemeValue) => void;
}

function ThemeControl({ currentTheme, isOpen, onToggle, onSelect }: ThemeControlProps) {
  return (
    <div className="home-theme-control">
      <button
        className="home-nav-link home-theme-trigger"
        type="button"
        aria-expanded={isOpen}
        aria-controls="home-theme-menu"
        onClick={onToggle}
      >
        <Palette aria-hidden="true" />
        <span className="home-nav-label">Appearance</span>
        <span className="home-theme-current">{currentTheme.label}</span>
      </button>
      <div className={`home-theme-popover${isOpen ? " open" : ""}`} id="home-theme-menu" role="menu" aria-label="Choose theme">
        <span className="home-theme-menu-title">Choose theme</span>
        {THEMES.map(({ value, label, color }) => (
          <button
            key={value}
            type="button"
            role="menuitemradio"
            className={`home-theme-option${currentTheme.value === value ? " active" : ""}`}
            style={{ "--theme-option-color": color } as CSSProperties}
            aria-checked={currentTheme.value === value}
            onClick={() => onSelect(value)}
          >
            <span className="home-theme-swatch" />
            <span>{label}</span>
            {currentTheme.value === value && <span className="home-theme-check" aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Top bar
// ---------------------------------------------------------------------------

interface TopBarProps {
  displayName: string;
  username?: string;
  isProfileMenuOpen: boolean;
  onToggleProfileMenu: () => void;
}

function TopBar({ displayName, username, isProfileMenuOpen, onToggleProfileMenu }: TopBarProps) {
  return (
    <header className="home-topbar">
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
            onClick={onToggleProfileMenu}
          >
            {displayName.charAt(0).toUpperCase()}
          </button>
          <div className="home-user-info">
            <strong>{displayName}</strong>
            <div className="home-user-meta">
              {username && <span className="home-user-handle">@{username}</span>}
              <span className="home-user-status"><i aria-hidden="true" />Online</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// Featured carousel
// ---------------------------------------------------------------------------

interface FeaturedCarouselProps {
  activeIndex: number;
  onSelectSlide: (index: number) => void;
}

function FeaturedCarousel({ activeIndex, onSelectSlide }: FeaturedCarouselProps) {
  const currentSpace = FEATURED_SPACES[activeIndex];

  return (
    <section className="home-featured" aria-label="Featured game spaces">
      <div className="home-featured-banner">
        <div className="home-featured-banner-content">
          <div className="home-featured-text">
            <span className="home-featured-badge">NEW SEASON</span>
            <h1>New Season Arrives</h1>
            <p>Rank up. Unlock rewards. Dominate together.</p>
            <button className="home-featured-cta">View Details</button>
          </div>
          <div className="home-featured-image" style={{ backgroundImage: `url(${currentSpace.image})` }} />
        </div>
        <div className="home-featured-navigation">
          <button
            type="button"
            className="home-featured-nav-button"
            onClick={() => onSelectSlide((activeIndex - 1 + FEATURED_SPACES.length) % FEATURED_SPACES.length)}
            aria-label="Previous slide"
          >
            ←
          </button>
          <div className="home-featured-dots">
            {FEATURED_SPACES.map((_, index) => (
              <button
                key={index}
                type="button"
                className={`home-featured-dot${index === activeIndex ? " active" : ""}`}
                onClick={() => onSelectSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
          <button
            type="button"
            className="home-featured-nav-button"
            onClick={() => onSelectSlide((activeIndex + 1) % FEATURED_SPACES.length)}
            aria-label="Next slide"
          >
            →
          </button>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Stats / Quick actions / Dashboard
// ---------------------------------------------------------------------------

function StatsSection() {
  return (
    <section className="home-stats">
      {STATS.map(({ label, value, detail }) => (
        <div className="home-stat-card" key={label}>
          <span className="home-stat-label">{label}</span>
          <strong>{value}</strong>
          <span className="home-stat-detail">{detail}</span>
        </div>
      ))}
    </section>
  );
}

function QuickActionsSection() {
  return (
    <section className="home-section">
      <div className="home-section-heading">
        <h2>Quick Actions</h2>
      </div>
      <div className="home-actions">
        {QUICK_ACTIONS.map(({ to, icon: Icon, title, description }) => (
          <Link to={to} className="home-action-card" key={to}>
            <div className="home-action-icon">
              <Icon aria-hidden="true" />
            </div>
            <div>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
            <span className="home-action-arrow">→</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function RecentActivityPanel() {
  return (
    <div className="home-panel">
      <div className="home-panel-header">
        <h2>Recent Activity</h2>
        <button type="button">View All</button>
      </div>
      <div className="home-activity">
        {RECENT_ACTIVITY.map(({ avatar, title, time }) => (
          <div className="home-activity-item" key={title}>
            <div className="home-activity-avatar">{avatar}</div>
            <div>
              <strong>{title}</strong>
              <span>{time}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FriendsOnlinePanel() {
  return (
    <div className="home-panel home-online-panel">
      <div className="home-online-header">
        <div className="home-online-title-wrap">
          <Users aria-hidden="true" />
          <span>ONLINE</span>
        </div>
        <div className="home-online-actions">
          <span className="home-online-count">{FRIENDS_ONLINE.length}</span>
          <button type="button" aria-label="Open messages" className="home-online-message-button">
            <MessageSquare aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="home-friends-list">
        {FRIENDS_ONLINE.map((friend) => (
          <div key={friend.name} className="home-friend-item">
            <div className="home-friend-avatar">{friend.avatar}</div>
            <div className="home-friend-info">
              <strong>{friend.name}</strong>
            </div>
            <span className={`home-friend-status ${friend.status}`} aria-label={`${friend.name} is ${friend.status}`} />
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardGrid() {
  return (
    <section className="home-dashboard-grid">
      <div className="home-main-content">
        <RecentActivityPanel />
      </div>
      <div className="home-sidebar-content">
        <QuickActionsSection />
        <FriendsOnlinePanel />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Mobile menu / nav
// ---------------------------------------------------------------------------

interface MobileProfileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  currentTheme: ThemeOption;
  isThemeListOpen: boolean;
  onToggleThemeList: () => void;
  onSelectTheme: (value: ThemeValue) => void;
  onLogout: () => void;
}

function MobileProfileMenu({
  isOpen,
  onClose,
  currentTheme,
  isThemeListOpen,
  onToggleThemeList,
  onSelectTheme,
  onLogout,
}: MobileProfileMenuProps) {
  return (
    <div className={`home-mobile-profile-menu${isOpen ? " open" : ""}`} aria-hidden={!isOpen}>
      <Link to="/settings" onClick={onClose}>
        <User aria-hidden="true" />Profile
      </Link>
      <Link to="/settings" onClick={onClose}>
        <Settings aria-hidden="true" />Settings
      </Link>
      <button
        className="home-mobile-theme-trigger"
        type="button"
        aria-expanded={isThemeListOpen}
        aria-controls="home-mobile-theme-list"
        onClick={onToggleThemeList}
      >
        <Palette aria-hidden="true" />Theme<span>{currentTheme.label}</span>
      </button>
      <div className={`home-mobile-theme-list${isThemeListOpen ? " open" : ""}`} id="home-mobile-theme-list" aria-label="Choose theme">
        {THEMES.map(({ value, label, color }) => (
          <button
            key={value}
            type="button"
            className={`home-theme-option${currentTheme.value === value ? " active" : ""}`}
            style={{ "--theme-option-color": color } as CSSProperties}
            aria-pressed={currentTheme.value === value}
            onClick={() => onSelectTheme(value)}
          >
            <span className="home-theme-swatch" />
            <span>{label}</span>
            {currentTheme.value === value && <span className="home-theme-check" aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
      <button type="button" onClick={onLogout}>
        <LogOut aria-hidden="true" />Logout
      </button>
    </div>
  );
}

function MobileNav() {
  return (
    <nav className="home-mobile-nav" aria-label="Mobile navigation">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <Link key={to} to={to} className={to === "/home" ? "active" : undefined}>
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

function Home() {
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
      setActiveIndex((prev) => (prev + 1) % FEATURED_SPACES.length);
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

  const currentTheme = THEMES.find(({ value }) => value === theme) ?? THEMES[0];

  const selectTheme = (value: ThemeValue) => {
    void setTheme(value);
    setIsThemeMenuOpen(false);
  };

  return (
    <div className={`home-page${isSidebarCollapsed ? " sidebar-collapsed" : ""}`}>
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
        currentTheme={currentTheme}
        isThemeMenuOpen={isThemeMenuOpen}
        onToggleThemeMenu={() => setIsThemeMenuOpen((open) => !open)}
        onSelectTheme={selectTheme}
        onLogout={logout}
      />

      <main className="home-main">
        <TopBar
          displayName={user?.displayName || user?.username || "Unknown"}
          username={user?.username}
          isProfileMenuOpen={isProfileMenuOpen}
          onToggleProfileMenu={() => setIsProfileMenuOpen((open) => !open)}
        />

        <FeaturedCarousel activeIndex={activeIndex} onSelectSlide={goToSlide} />
        <StatsSection />
        <DashboardGrid />
      </main>

      <MobileProfileMenu
        isOpen={isProfileMenuOpen}
        onClose={() => setIsProfileMenuOpen(false)}
        currentTheme={currentTheme}
        isThemeListOpen={isMobileThemeListOpen}
        onToggleThemeList={() => setIsMobileThemeListOpen((open) => !open)}
        onSelectTheme={(value) => {
          selectTheme(value);
          setIsMobileThemeListOpen(false);
        }}
        onLogout={logout}
      />

      <MobileNav />
    </div>
  );
}

export default Home;