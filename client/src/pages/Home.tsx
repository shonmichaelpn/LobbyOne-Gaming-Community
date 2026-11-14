import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { useClan } from "@/context/ClanContext";
import { useTheme } from "@/context/ThemeContext";

import {
  Bell,
  ChevronLeft,
  ChevronRight,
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

interface NavItem {
  to: string;
  label: string;
  icon: typeof HomeIcon;
}

interface QuickAction {
  to: string;
  icon: typeof Search;
  title: string;
  description: string;
}

interface FriendItem {
  _id: string;
  displayName: string;
  username: string;
  avatar?: string;
  status?: "online" | "offline" | "idle" | "dnd" | "invisible";
  customStatus?: string;
}

interface ServerItem {
  _id: string;
  name: string;
  description?: string;
  icon?: string;
}

interface FeaturedGame {
  name: string;
  category: string;
  description: string;
  image: string;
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

const QUICK_ACTIONS: QuickAction[] = [
  { to: "/servers", icon: Search, title: "Find a Server", description: "Discover servers and start playing." },
  { to: "/players", icon: Users, title: "Find Players", description: "Meet players and build your squad." },
  { to: "/clans", icon: Shield, title: "Explore Clans", description: "Find a clan that matches your style." },
];

const FEATURED_GAMES: FeaturedGame[] = [
  {
    name: "VALORANT",
    category: "TACTICAL FPS",
    description: "Find your squad and get ready for the next round.",
    image: "https://media.valorant-api.com/maps/7eaecc1b-4337-bbf6-6ab9-04b8f06b3319/splash.png",
  },
  {
    name: "CALL OF DUTY",
    category: "ACTION · FPS",
    description: "Team up, drop in, and play together.",
    image: "https://cdn.akamai.steamstatic.com/steam/apps/1938090/library_hero.jpg",
  },
  {
    name: "PUBG",
    category: "BATTLE ROYALE",
    description: "Squad up and be the last team standing.",
    image: "https://cdn.akamai.steamstatic.com/steam/apps/578080/library_hero.jpg",
  },
  {
    name: "FORTNITE",
    category: "BATTLE ROYALE",
    description: "Jump into the action with your friends.",
    image: "https://cms-assets.unrealengine.com/cm6l5gfpm05kr07my04cqgy2x/cmfo4y74z03yw07ohsjgs0qj7",
  },
  {
    name: "GTA V",
    category: "ACTION · OPEN WORLD",
    description: "Bring your crew together in Los Santos.",
    image: "https://cdn.akamai.steamstatic.com/steam/apps/271590/library_hero.jpg",
  },
];

const GAME_CAROUSEL_INTERVAL_MS = 5000;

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
// Featured games carousel
// ---------------------------------------------------------------------------

function FeaturedGamesCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeGame = FEATURED_GAMES[activeIndex];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % FEATURED_GAMES.length);
    }, GAME_CAROUSEL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, []);

  const showGame = (index: number) => {
    setActiveIndex((index + FEATURED_GAMES.length) % FEATURED_GAMES.length);
  };

  return (
    <section className="home-featured" aria-label="Featured games">
      <div className="home-featured-banner">
        <img
          key={activeGame.name}
          className="home-featured-image"
          src={activeGame.image}
          alt={`${activeGame.name} game artwork`}
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
        <div className="home-featured-content">
          <span className="home-featured-badge">{activeGame.category}</span>
          <h1>{activeGame.name}</h1>
          <p>{activeGame.description}</p>
          <Link className="home-featured-cta" to="/servers">
            Find a server <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="home-featured-controls">
          <button
            type="button"
            className="home-featured-arrow"
            onClick={() => showGame(activeIndex - 1)}
            aria-label="Previous game"
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <div className="home-featured-dots" aria-label="Choose a game">
            {FEATURED_GAMES.map((game, index) => (
              <button
                key={game.name}
                type="button"
                className={`home-featured-dot${index === activeIndex ? " active" : ""}`}
                onClick={() => showGame(index)}
                aria-label={`Show ${game.name}`}
                aria-pressed={index === activeIndex}
              />
            ))}
          </div>
          <button
            type="button"
            className="home-featured-arrow"
            onClick={() => showGame(activeIndex + 1)}
            aria-label="Next game"
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Stats / Quick actions / Dashboard
// ---------------------------------------------------------------------------

interface StatsSectionProps {
  friends: FriendItem[] | null;
  servers: ServerItem[] | null;
  friendError: boolean;
  serverError: boolean;
  clan: { name: string; tag: string } | null;
  isClanLoading: boolean;
}

function StatsSection({
  friends,
  servers,
  friendError,
  serverError,
  clan,
  isClanLoading,
}: StatsSectionProps) {
  const onlineCount = friends?.filter(
    (friend) => friend.status === "online" || friend.status === "idle" || friend.status === "dnd",
  ).length;

  return (
    <section className="home-stats">
      <div className="home-stat-card">
        <span className="home-stat-label">FRIENDS</span>
        <strong>{friends ? friends.length : friendError ? "—" : "…"}</strong>
        <span className="home-stat-detail">
          {friends ? `${onlineCount} online now` : friendError ? "Unable to load friends" : "Loading friends"}
        </span>
      </div>
      <div className="home-stat-card">
        <span className="home-stat-label">SERVERS</span>
        <strong>{servers ? servers.length : serverError ? "—" : "…"}</strong>
        <span className="home-stat-detail">
          {servers ? "Servers you have joined" : serverError ? "Unable to load servers" : "Loading servers"}
        </span>
      </div>
      <div className="home-stat-card">
        <span className="home-stat-label">MY CLAN</span>
        <strong className="home-stat-clan">{clan ? clan.tag : isClanLoading ? "…" : "None"}</strong>
        <span className="home-stat-detail">
          {clan ? clan.name : isClanLoading ? "Loading membership" : "You can join one clan"}
        </span>
      </div>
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

function MyServersPanel({
  servers,
  isLoading,
  hasError,
}: {
  servers: ServerItem[] | null;
  isLoading: boolean;
  hasError: boolean;
}) {
  return (
    <div className="home-panel">
      <div className="home-panel-header">
        <h2>Your Servers</h2>
        <Link to="/servers">View all</Link>
      </div>
      {isLoading ? (
        <p className="home-panel-empty">Loading your servers…</p>
      ) : hasError ? (
        <p className="home-panel-empty" role="alert">Could not load your servers.</p>
      ) : servers?.length ? (
        <div className="home-server-list">
          {servers.slice(0, 4).map((server) => (
            <Link className="home-server-item" to="/servers" key={server._id}>
              <span className="home-server-icon">
                {server.icon ? <img src={server.icon} alt="" /> : <Server aria-hidden="true" />}
              </span>
              <span className="home-server-info">
                <strong>{server.name}</strong>
                <span>{server.description || "Open your server"}</span>
              </span>
              <span className="home-server-arrow" aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="home-panel-empty">You haven’t joined any servers yet.</p>
      )}
    </div>
  );
}

function FriendsOnlinePanel({
  friends,
  isLoading,
  hasError,
}: {
  friends: FriendItem[] | null;
  isLoading: boolean;
  hasError: boolean;
}) {
  const onlineFriends =
    friends?.filter((friend) => friend.status === "online" || friend.status === "idle" || friend.status === "dnd") ?? [];

  return (
    <div className="home-panel home-online-panel">
      <div className="home-online-header">
        <div className="home-online-title-wrap">
          <Users aria-hidden="true" />
          <span>ONLINE FRIENDS</span>
        </div>
        <div className="home-online-actions">
          <span className="home-online-count">{isLoading ? "…" : hasError ? "—" : onlineFriends.length}</span>
          <Link to="/players" aria-label="Open friends" className="home-online-message-button">
            <MessageSquare aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="home-friends-list">
        {isLoading ? (
          <p className="home-panel-empty">Loading friends…</p>
        ) : hasError ? (
          <p className="home-panel-empty" role="alert">Could not load your friends.</p>
        ) : onlineFriends.length ? (
          onlineFriends.slice(0, 5).map((friend) => {
            const statusClass = friend.status === "idle" ? "away" : friend.status === "dnd" ? "busy" : "online";
            return (
              <div key={friend._id} className="home-friend-item">
                <div className="home-friend-avatar">
                {friend.avatar ? <img src={friend.avatar} alt="" /> : friend.displayName.charAt(0).toUpperCase()}
                </div>
                <div className="home-friend-info">
                <strong>{friend.displayName}</strong>
                  <span>{friend.customStatus || (friend.status === "idle" ? "Idle" : friend.status === "dnd" ? "Do not disturb" : "Online")}</span>
                </div>
              <span className={`home-friend-status ${statusClass}`} aria-label={`${friend.displayName} is ${friend.status}`} />
              </div>
            );
          })
        ) : (
          <p className="home-panel-empty">No friends are online right now.</p>
        )}
      </div>
    </div>
  );
}

function DashboardGrid({
  friends,
  servers,
  friendError,
  serverError,
}: {
  friends: FriendItem[] | null;
  servers: ServerItem[] | null;
  friendError: boolean;
  serverError: boolean;
}) {
  return (
    <section className="home-dashboard-grid">
      <div className="home-main-content">
        <MyServersPanel servers={servers} isLoading={servers === null && !serverError} hasError={serverError} />
      </div>
      <div className="home-sidebar-content">
        <QuickActionsSection />
        <FriendsOnlinePanel friends={friends} isLoading={friends === null && !friendError} hasError={friendError} />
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
  const { clan, isLoading: isClanLoading } = useClan();
  const { theme, setTheme } = useTheme();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isMobileThemeListOpen, setIsMobileThemeListOpen] = useState(false);
  const [friends, setFriends] = useState<FriendItem[] | null>(null);
  const [servers, setServers] = useState<ServerItem[] | null>(null);
  const [friendError, setFriendError] = useState(false);
  const [serverError, setServerError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const loadFriends = async () => {
      try {
        const response = await fetch("/api/friends", { credentials: "include", signal: controller.signal });
        if (!response.ok) throw new Error("Failed to load friends");
        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw new Error("Unexpected friends response");
        setFriends(data as FriendItem[]);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Failed to load home friends:", error);
        setFriendError(true);
      }
    };

    const loadServers = async () => {
      try {
        const response = await fetch("/api/servers", { credentials: "include", signal: controller.signal });
        if (!response.ok) throw new Error("Failed to load servers");
        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw new Error("Unexpected servers response");
        setServers(data as ServerItem[]);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Failed to load home servers:", error);
        setServerError(true);
      }
    };

    void loadFriends();
    void loadServers();

    return () => {
      controller.abort();
    };
  }, []);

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

        <FeaturedGamesCarousel />
        <StatsSection
          friends={friends}
          servers={servers}
          friendError={friendError}
          serverError={serverError}
          clan={clan}
          isClanLoading={isClanLoading}
        />
        <DashboardGrid friends={friends} servers={servers} friendError={friendError} serverError={serverError} />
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