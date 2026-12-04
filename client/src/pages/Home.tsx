import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useClan } from "@/context/ClanContext";
import { useFetch } from "@/lib/useFetch";

import {
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Search,
  Server,
  Shield,
  Users,
} from "lucide-react";
import MobilePageHeader from "@/components/navigation/MobilePageHeader";
import AppShell from "@/components/layout/AppShell";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Static data
// ---------------------------------------------------------------------------

const QUICK_ACTIONS: QuickAction[] = [
  { to: "/servers/explore", icon: Search, title: "Find a Server", description: "Discover servers and start playing." },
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
    <section className="app-featured" aria-label="Featured games">
      <div className="app-featured-banner">
        <img
          key={activeGame.name}
          className="app-featured-image"
          src={activeGame.image}
          alt={`${activeGame.name} game artwork`}
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
        <div className="app-featured-content">
          <span className="app-featured-badge">{activeGame.category}</span>
          <h1>{activeGame.name}</h1>
          <p>{activeGame.description}</p>
          <Link className="app-featured-cta" to="/servers/explore">
            Find a server <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="app-featured-controls">
          <button
            type="button"
            className="app-featured-arrow"
            onClick={() => showGame(activeIndex - 1)}
            aria-label="Previous game"
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <div className="app-featured-dots" aria-label="Choose a game">
            {FEATURED_GAMES.map((game, index) => (
              <button
                key={game.name}
                type="button"
                className={`app-featured-dot${index === activeIndex ? " active" : ""}`}
                onClick={() => showGame(index)}
                aria-label={`Show ${game.name}`}
                aria-pressed={index === activeIndex}
              />
            ))}
          </div>
          <button
            type="button"
            className="app-featured-arrow"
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
    <section className="app-stats">
      <div className="app-stat-card">
        <span className="app-stat-label">FRIENDS</span>
        <strong>{friends ? friends.length : friendError ? "—" : "…"}</strong>
        <span className="app-stat-detail">
          {friends ? `${onlineCount} online now` : friendError ? "Unable to load friends" : "Loading friends"}
        </span>
      </div>
      <div className="app-stat-card">
        <span className="app-stat-label">SERVERS</span>
        <strong>{servers ? servers.length : serverError ? "—" : "…"}</strong>
        <span className="app-stat-detail">
          {servers ? "Servers you have joined" : serverError ? "Unable to load servers" : "Loading servers"}
        </span>
      </div>
      <div className="app-stat-card">
        <span className="app-stat-label">MY CLAN</span>
        <strong className="app-stat-clan">{clan ? clan.tag : isClanLoading ? "…" : "None"}</strong>
        <span className="app-stat-detail">
          {clan ? clan.name : isClanLoading ? "Loading membership" : "You can join one clan"}
        </span>
      </div>
    </section>
  );
}

function QuickActionsSection() {
  return (
    <section className="app-section">
      <div className="app-section-heading">
        <h2>Quick Actions</h2>
      </div>
      <div className="app-actions">
        {QUICK_ACTIONS.map(({ to, icon: Icon, title, description }) => (
          <Link to={to} className="app-action-card" key={to}>
            <div className="app-action-icon">
              <Icon aria-hidden="true" />
            </div>
            <div>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
            <span className="app-action-arrow">→</span>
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
    <div className="app-panel">
      <div className="app-panel-header">
        <h2>Your Servers</h2>
        <Link to="/servers">View all</Link>
      </div>
      {isLoading ? (
        <p className="app-panel-empty">Loading your servers…</p>
      ) : hasError ? (
        <p className="app-panel-empty" role="alert">Could not load your servers.</p>
      ) : servers?.length ? (
        <div className="app-server-list">
          {servers.slice(0, 4).map((server) => (
            <Link className="app-server-item" to="/servers" key={server._id}>
              <span className="app-server-icon">
                {server.icon ? <img src={server.icon} alt="" /> : <Server aria-hidden="true" />}
              </span>
              <span className="app-server-info">
                <strong>{server.name}</strong>
                <span>{server.description || "Open your server"}</span>
              </span>
              <span className="app-server-arrow" aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="app-panel-empty">
          <p>You haven’t joined any servers yet.</p>
          <Link to="/servers/explore">Explore servers</Link>
        </div>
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
    <div className="app-panel app-online-panel">
      <div className="app-online-header">
        <div className="app-online-title-wrap">
          <Users aria-hidden="true" />
          <span>ONLINE FRIENDS</span>
        </div>
        <div className="app-online-actions">
          <span className="app-online-count">{isLoading ? "…" : hasError ? "—" : onlineFriends.length}</span>
          <Link to="/players" aria-label="Open friends" className="app-online-message-button">
            <MessageSquare aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="app-friends-list">
        {isLoading ? (
          <p className="app-panel-empty">Loading friends…</p>
        ) : hasError ? (
          <p className="app-panel-empty" role="alert">Could not load your friends.</p>
        ) : onlineFriends.length ? (
          onlineFriends.slice(0, 5).map((friend) => {
            const statusClass = friend.status === "idle" ? "away" : friend.status === "dnd" ? "busy" : "online";
            return (
              <div key={friend._id} className="app-friend-item">
                <div className="app-friend-avatar">
                {friend.avatar ? <img src={friend.avatar} alt="" /> : friend.displayName.charAt(0).toUpperCase()}
                </div>
                <div className="app-friend-info">
                <strong>{friend.displayName}</strong>
                  <span>{friend.customStatus || (friend.status === "idle" ? "Idle" : friend.status === "dnd" ? "Do not disturb" : "Online")}</span>
                </div>
              <span className={`app-friend-status ${statusClass}`} aria-label={`${friend.displayName} is ${friend.status}`} />
              </div>
            );
          })
        ) : (
          <p className="app-panel-empty">No friends are online right now.</p>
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
    <section className="app-dashboard-grid">
      <div className="app-main-content">
        <MyServersPanel servers={servers} isLoading={servers === null && !serverError} hasError={serverError} />
      </div>
      <div className="app-sidebar-content">
        <QuickActionsSection />
        <FriendsOnlinePanel friends={friends} isLoading={friends === null && !friendError} hasError={friendError} />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

function Home() {
  const { clan, isLoading: isClanLoading } = useClan();
  const friendsFetch = useFetch<unknown>("/api/friends");
  const serversFetch = useFetch<unknown>("/api/servers");
  const friends = Array.isArray(friendsFetch.data) ? friendsFetch.data as FriendItem[] : null;
  const servers = Array.isArray(serversFetch.data) ? serversFetch.data as ServerItem[] : null;
  const friendError = Boolean(friendsFetch.error) || (!friendsFetch.isLoading && !Array.isArray(friendsFetch.data));
  const serverError = Boolean(serversFetch.error) || (!serversFetch.isLoading && !Array.isArray(serversFetch.data));

  useEffect(() => {
    if (friendsFetch.error) console.error("Failed to load home friends:", friendsFetch.error);
  }, [friendsFetch.error]);

  useEffect(() => {
    if (serversFetch.error) console.error("Failed to load home servers:", serversFetch.error);
  }, [serversFetch.error]);

  return (
    <AppShell activePage="home">
      <main className="app-main">
        <MobilePageHeader showOnDesktop />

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
    </AppShell>
  );
}

export default Home;