import { Fragment, useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { useClan } from "@/context/ClanContext";
import { useTheme } from "@/context/ThemeContext";
import { useSocket } from "@/socket/SocketProvider";

import {
  Home as HomeIcon,
  LogOut,
  Palette,
  ArrowDown,
  Pencil,
  Reply as ReplyIcon,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Server,
  Settings,
  Shield,
  Users,
  MessageSquare,
  Hash,
  Send,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Check,
  UserPlus,
  X,
} from "lucide-react";
// Home.css owns the shared tokens and the main sidebar styles, so the sidebar
// here is guaranteed to match Home.
import "./Home.css";
import "./Clans.css";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface NavItem {
  id: string;
  label: string;
  icon: typeof HomeIcon;
  active?: boolean;
}

interface Channel {
  id: string;
  name: string;
  type: "text" | "voice";
  unread?: number;
}

interface ReactionUser {
  _id: string;
  username: string;
  displayName: string;
  avatar?: string;
}

interface Reaction {
  user: ReactionUser;
  emoji: string;
}

interface ReplyMessage {
  _id: string;
  content: string;
  isDeleted: boolean;
  sender: {
    _id: string;
    username: string;
    displayName: string;
    avatar?: string;
  };
}

interface ClanMessage {
  _id: string;
  clan: string;
  content: string;
  sender: {
    _id: string;
    username: string;
    displayName: string;
    avatar?: string;
  };
  createdAt: string;
  isEdited: boolean;
  isDeleted: boolean;
  reactions?: Reaction[];
  replyTo?: ReplyMessage | null;
}

interface Member {
  id: string;
  name: string;
  avatar: string;
  status: "online";
}

type ClanMember = {
  _id: string;
  role: "leader" | "coLeader" | "officer" | "member";
  user: {
    _id: string;
    username: string;
    displayName: string;
    avatar?: string;
    status?: "online" | "idle" | "dnd" | "offline" | "invisible";
  };
};

type Friend = {
  _id: string;
};

type FriendRequest = {
  _id: string;
  sender: {
    _id: string;
  };
};

type ClanSection = "chat" | "members";

type ThemeValue = "neon-blue" | "light" | "dark" | "neon-red";

interface ThemeOption {
  value: ThemeValue;
  label: string;
  color: string;
}

// ---------------------------------------------------------------------------
// Static data
// ---------------------------------------------------------------------------

const LEFT_NAV_ITEMS: NavItem[] = [
  { id: "overview", label: "Overview", icon: HomeIcon },
  { id: "chat", label: "Chat", icon: MessageSquare, active: true },
  { id: "members", label: "Members", icon: Users },
  { id: "settings", label: "Settings", icon: Settings },
];

const CHANNELS: Channel[] = [
  { id: "general", name: "general", type: "text" },
  { id: "announcements", name: "announcements", type: "text" },
  { id: "strategies", name: "strategies", type: "text" },
  { id: "off-topic", name: "off-topic", type: "text" },
  { id: "voice-general", name: "General Voice", type: "voice" },
];

const THEMES: ThemeOption[] = [
  { value: "neon-blue", label: "Neon Blue", color: "linear-gradient(135deg, #7c3aed, #06b6d4)" },
  { value: "light", label: "Light", color: "linear-gradient(135deg, #ffffff, #b9bdc9)" },
  { value: "dark", label: "Dark", color: "linear-gradient(135deg, #35363c, #999aa2)" },
  { value: "neon-red", label: "Neon Red", color: "linear-gradient(135deg, #ff304f, #ffb11b)" },
];

const MAIN_NAV_ITEMS = [
  { to: "/home", label: "Home", icon: HomeIcon },
  { to: "/servers", label: "Servers", icon: Server },
  { to: "/clans", label: "Clans", icon: Shield },
  { to: "/players", label: "Players", icon: Users },
];

const formatMessageTime = (date: string) => {
  return new Date(date).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
};

const REACTION_EMOJIS = ["👍", "❤️", "😂"];
const GROUP_WINDOW_MS = 5 * 60 * 1000;
const SEND_TIMEOUT_MS = 15000;
const NEAR_BOTTOM_PX = 150;
const URL_PATTERN = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]])/g;

const isTempMessage = (message: ClanMessage) => message._id.startsWith("temp-");

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const formatDayLabel = (date: string) => {
  const day = new Date(date);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (isSameDay(day, today)) return "Today";
  if (isSameDay(day, yesterday)) return "Yesterday";

  return day.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: day.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
  });
};

// Turns plain http(s) links in a message into real links. Everything else stays
// as plain text, so nothing a user types is ever treated as HTML.
const renderMessageContent = (text: string) =>
  text.split(URL_PATTERN).map((part, index) =>
    index % 2 === 1 ? (
      <a key={index} href={part} target="_blank" rel="noopener noreferrer nofollow">
        {part}
      </a>
    ) : (
      part
    )
  );

// One entry per emoji, with how many people used it and who they are.
const getReactionSummary = (message: ClanMessage) => {
  const summary = new Map<string, { count: number; names: string[] }>();

  (message.reactions ?? []).forEach(({ emoji, user: reactor }) => {
    const entry = summary.get(emoji) ?? { count: 0, names: [] };
    entry.count += 1;
    entry.names.push(reactor.displayName || reactor.username);
    summary.set(emoji, entry);
  });

  return Array.from(summary, ([emoji, value]) => ({ emoji, ...value }));
};


// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------

interface MainSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  currentTheme: ThemeOption;
  isThemeMenuOpen: boolean;
  onToggleThemeMenu: () => void;
  onSelectTheme: (value: ThemeValue) => void;
  onLogout: () => void;
}

// Identical markup to Home's sidebar (uses the shared home-* classes).
function MainSidebar({
  isCollapsed,
  onToggleCollapse,
  currentTheme,
  isThemeMenuOpen,
  onToggleThemeMenu,
  onSelectTheme,
  onLogout,
}: MainSidebarProps) {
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
        {MAIN_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className={`home-nav-link${to === "/clans" ? " active" : ""}`}>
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
            style={{ "--theme-option-color": color } as React.CSSProperties}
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

function MobileNav() {
  return (
    <nav className="home-mobile-nav" aria-label="Mobile navigation">
      {MAIN_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <Link key={to} to={to} className={to === "/clans" ? "active" : undefined}>
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

interface ClansLeftSidebarProps {
  activeSection: ClanSection;
  onSelectSection: (section: ClanSection) => void;
}

function ClansLeftSidebar({ activeSection, onSelectSection }: ClansLeftSidebarProps) {
  const [activeChannel, setActiveChannel] = useState("general");
  const { clan } = useClan();
  const { user: currentUser } = useAuth();
  const [clanStats, setClanStats] = useState<{ clanId: string; memberCount: number } | null>(null);
  const [isLeader, setIsLeader] = useState(false);

  useEffect(() => {
    if (!clan) {
      setIsLeader(false);
      return;
    }

    const controller = new AbortController();

    const loadClanInfo = async () => {
      try {
        const [clanResponse, membersResponse] = await Promise.all([
          fetch(`/api/clans/${clan._id}`, {
            credentials: "include",
            signal: controller.signal,
          }),
          fetch(`/api/clans/${clan._id}/members`, {
            credentials: "include",
            signal: controller.signal,
          }),
        ]);

        const clanData = await clanResponse.json().catch(() => null);
        if (!clanResponse.ok) {
          throw new Error(clanData?.message ?? "Failed to load clan details");
        }

        const membersData = await membersResponse.json().catch(() => null);
        if (!membersResponse.ok) {
          throw new Error(membersData?.message ?? "Failed to load clan members");
        }

        setClanStats({ clanId: clan._id, memberCount: clanData.memberCount });
        const currentMember = membersData.members?.find((member: ClanMember) => member.user._id === currentUser?.id);
        setIsLeader(currentMember?.role === "leader");
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load clan details:", error);
        }
        setIsLeader(false);
      }
    };

    void loadClanInfo();
    return () => controller.abort();
  }, [clan, currentUser?.id]);

  return (
    <aside className="clans-left-sidebar">
      <div className="clans-clan-header">
        <div className="clans-clan-info">
          <div className="clans-clan-avatar">
            {clan?.icon ? <img src={clan.icon} alt="" /> : <Shield aria-hidden="true" />}
          </div>
          <div>
            <h3>{clan?.name ?? "No clan"}</h3>
            <span className="clans-clan-members">
              {clanStats && clanStats.clanId === clan?._id ? clanStats.memberCount : "—"} members
            </span>
          </div>
        </div>
      </div>

      <nav className="clans-left-navigation">
        {LEFT_NAV_ITEMS.filter((item) => item.id !== "settings" || isLeader).map((item) => (
          <button
            key={item.id}
            type="button"
            className={`clans-left-nav-item${item.id === activeSection ? " active" : ""}`}
            onClick={() => {
              if (item.id === "chat" || item.id === "members") {
                onSelectSection(item.id);
              }
            }}
          >
            <item.icon aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="clans-channels-section">
        <h4>TEXT CHANNELS</h4>
        <div className="clans-channels">
          {CHANNELS.filter((ch) => ch.type === "text").map((channel) => (
            <button
              key={channel.id}
              type="button"
              className={`clans-channel${channel.id === activeChannel ? " active" : ""}`}
              onClick={() => setActiveChannel(channel.id)}
            >
              <Hash aria-hidden="true" />
              <span>{channel.name}</span>
              {channel.unread && <span className="clans-unread-badge">{channel.unread}</span>}
            </button>
          ))}
        </div>

        <h4>VOICE CHANNELS</h4>
        <div className="clans-channels">
          {CHANNELS.filter((ch) => ch.type === "voice").map((channel) => (
            <button
              key={channel.id}
              type="button"
              className="clans-channel voice"
            >
              <span className="clans-voice-icon">🔊</span>
              <span>{channel.name}</span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}

function ChatArea() {
  const socket = useSocket();
  const { user } = useAuth();
  const { clan } = useClan();

  const [messageInput, setMessageInput] = useState("");
  const [messages, setMessages] = useState<ClanMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [sendError, setSendError] = useState<string | null>(null);
  const [failedIds, setFailedIds] = useState<Set<string>>(new Set());
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [replyingToMessage, setReplyingToMessage] = useState<ClanMessage | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [unseenCount, setUnseenCount] = useState(0);

  const sendLockRef = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesRef = useRef<ClanMessage[]>(messages);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const previousMessageCount = useRef(0);
  const hasInitiallyScrolled = useRef(false);
  const isAtBottomRef = useRef(true);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // ---- Scrolling ----------------------------------------------------------

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
    setUnseenCount(0);
  };

  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < NEAR_BOTTOM_PX;
    isAtBottomRef.current = nearBottom;
    setIsAtBottom(nearBottom);
    if (nearBottom) setUnseenCount(0);
  };

  useEffect(() => {
    if (messages.length === 0) {
      previousMessageCount.current = 0;
      return;
    }

    if (!hasInitiallyScrolled.current) {
      scrollToBottom("auto");
      hasInitiallyScrolled.current = true;
      previousMessageCount.current = messages.length;
      return;
    }

    const added = messages.length - previousMessageCount.current;
    previousMessageCount.current = messages.length;
    if (added <= 0) return;

    const lastMessage = messages[messages.length - 1];
    const sentByMe = lastMessage.sender._id === user?.id;

    if (sentByMe || isAtBottomRef.current) {
      scrollToBottom("smooth");
    } else {
      setUnseenCount((count) => count + added);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, user?.id]);

  // Grow the composer with the text (up to a limit) instead of scrolling sideways.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
  }, [messageInput]);

  // A delete needs a second click; if nobody confirms, it quietly goes away.
  useEffect(() => {
    if (!pendingDeleteId) return;
    const timer = window.setTimeout(() => setPendingDeleteId(null), 4000);
    return () => window.clearTimeout(timer);
  }, [pendingDeleteId]);

  // ---- Loading + live updates --------------------------------------------

  useEffect(() => {
    if (!user || !clan) return;

    const controller = new AbortController();
    const loadMessages = async () => {
      setIsLoading(true);
      setLoadError(null);

      try {
        const response = await fetch(`/api/clan-messages/${clan._id}?page=1&limit=50`, {
          credentials: "include",
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);

        hasInitiallyScrolled.current = false;
        previousMessageCount.current = 0;
        setMessages(data.messages);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load clan messages:", error);
          setLoadError("Couldn't load messages.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void loadMessages();
    return () => controller.abort();
  }, [user, clan, reloadKey]);

  useEffect(() => {
    const handleClanMessage = (newMessage: ClanMessage) => {
      setMessages((currentMessages) => {
        const matchingTempIndex = currentMessages.findIndex((message) => {
          const tempMessage = message as ClanMessage & { clientTempId?: string };
          if (!tempMessage.clientTempId) return false;
          return (
            tempMessage.sender._id === newMessage.sender._id &&
            tempMessage.content === newMessage.content &&
            Math.abs(new Date(tempMessage.createdAt).getTime() - new Date(newMessage.createdAt).getTime()) < 15000
          );
        });

        if (matchingTempIndex >= 0) {
          const nextMessages = [...currentMessages];
          nextMessages[matchingTempIndex] = newMessage;
          return nextMessages;
        }

        const alreadyExists = currentMessages.some((message) => message._id === newMessage._id);
        if (alreadyExists) return currentMessages;
        return [...currentMessages, newMessage];
      });
    };

    const replaceMessage = (updatedMessage: ClanMessage) => {
      setMessages((currentMessages) =>
        currentMessages.map((message) => (message._id === updatedMessage._id ? updatedMessage : message))
      );
    };

    socket.on("clan:message", handleClanMessage);
    socket.on("clan:message:updated", replaceMessage);
    socket.on("clan:message:deleted", replaceMessage);
    socket.on("clan:message:reaction", replaceMessage);

    return () => {
      socket.off("clan:message", handleClanMessage);
      socket.off("clan:message:updated", replaceMessage);
      socket.off("clan:message:deleted", replaceMessage);
      socket.off("clan:message:reaction", replaceMessage);
    };
  }, [socket]);

  // ---- Sending ------------------------------------------------------------

  // If the server never confirms a message, mark it as failed so it can be retried.
  const watchForDelivery = (tempId: string) => {
    window.setTimeout(() => {
      if (messagesRef.current.some((message) => message._id === tempId)) {
        setFailedIds((current) => new Set(current).add(tempId));
      }
    }, SEND_TIMEOUT_MS);
  };

  const offlineMessage = "You're offline, so that message wasn't sent. Check your connection and try again.";

  const handleSendMessage = () => {
    const trimmedMessage = messageInput.trim();
    if (!trimmedMessage || !clan || !user || sendLockRef.current) return;

    // Keep the text in the box if we can't send, instead of losing it.
    if (!socket.connected) {
      setSendError(offlineMessage);
      return;
    }

    sendLockRef.current = true;
    window.setTimeout(() => {
      sendLockRef.current = false;
    }, 500);

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const optimisticMessage = {
      _id: tempId,
      clientTempId: tempId,
      clan: clan._id,
      content: trimmedMessage,
      sender: {
        _id: user.id,
        username: user.username,
        displayName: user.displayName,
        avatar: undefined,
      },
      createdAt: new Date().toISOString(),
      isEdited: false,
      isDeleted: false,
      reactions: [],
      replyTo: replyingToMessage ?? null,
    } as ClanMessage & { clientTempId: string };

    setMessages((currentMessages) => [...currentMessages, optimisticMessage]);
    setMessageInput("");
    setReplyingToMessage(null);
    setSendError(null);

    socket.emit("clan:message", {
      clanId: clan._id,
      content: trimmedMessage,
      replyTo: replyingToMessage?._id ?? null,
    });

    watchForDelivery(tempId);
  };

  const handleRetryMessage = (message: ClanMessage) => {
    if (!clan) return;
    if (!socket.connected) {
      setSendError(offlineMessage);
      return;
    }

    setSendError(null);
    setFailedIds((current) => {
      const next = new Set(current);
      next.delete(message._id);
      return next;
    });
    // Refresh the timestamp so the server's copy can still be matched to this one.
    setMessages((currentMessages) =>
      currentMessages.map((item) =>
        item._id === message._id ? { ...item, createdAt: new Date().toISOString() } : item
      )
    );

    socket.emit("clan:message", {
      clanId: clan._id,
      content: message.content,
      replyTo: message.replyTo?._id ?? null,
    });

    watchForDelivery(message._id);
  };

  const handleDiscardMessage = (messageId: string) => {
    setMessages((currentMessages) => currentMessages.filter((message) => message._id !== messageId));
    setFailedIds((current) => {
      const next = new Set(current);
      next.delete(messageId);
      return next;
    });
  };

  // ---- Reply / edit / delete / react -------------------------------------

  const handleReplyMessage = (msg: ClanMessage) => {
    if (msg.isDeleted) return;
    setReplyingToMessage(msg);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  };

  const handleJumpToMessage = (messageId: string) => {
    const element = document.getElementById(`clan-msg-${messageId}`);
    if (!element) return;

    element.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedId(messageId);
    window.setTimeout(() => setHighlightedId(null), 1600);
  };

  const cancelEditing = () => {
    setEditingMessageId(null);
    setEditingContent("");
  };

  const handleEditMessage = async (messageId: string) => {
    const trimmedContent = editingContent.trim();
    if (!trimmedContent) return;

    try {
      const response = await fetch(`/api/clan-messages/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ content: trimmedContent }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      cancelEditing();
    } catch (error) {
      console.error("❌ Failed to edit message:", error);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    setPendingDeleteId(null);

    try {
      const response = await fetch(`/api/clan-messages/${messageId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
    } catch (error) {
      console.error("❌ Failed to delete message:", error);
    }
  };

  const hasUserReacted = (message: ClanMessage, emoji: string) => {
    if (!user) return false;
    return message.reactions?.some((reaction) => reaction.user._id === user.id && reaction.emoji === emoji) ?? false;
  };

  const handleReaction = async (messageId: string, emoji: string) => {
    if (!user) return;

    const previousMessages = messages;
    const originalMessage = previousMessages.find((message) => message._id === messageId);
    const hasReacted = originalMessage?.reactions?.some(
      (reaction) => reaction.user._id === user.id && reaction.emoji === emoji
    );

    setMessages((currentMessages) =>
      currentMessages.map((message) => {
        if (message._id !== messageId) return message;

        const existingReactions = message.reactions ?? [];
        const nextReactions = hasReacted
          ? existingReactions.filter((reaction) => !(reaction.user._id === user.id && reaction.emoji === emoji))
          : [
              ...existingReactions,
              {
                user: {
                  _id: user.id,
                  username: user.username,
                  displayName: user.displayName,
                },
                emoji,
              },
            ];

        return { ...message, reactions: nextReactions };
      })
    );

    try {
      const response = await fetch(`/api/clan-messages/${messageId}/reaction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ emoji }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);

      setMessages((currentMessages) =>
        currentMessages.map((message) => (message._id === messageId ? data.clanMessage : message))
      );
    } catch (error) {
      setMessages(previousMessages);
      console.error("❌ Failed to update reaction:", error);
    }
  };

  // ---- Render -------------------------------------------------------------

  const showSkeleton = isLoading && !!clan && messages.length === 0;
  const showEmptyState = !showSkeleton && !loadError && messages.length === 0;

  return (
    <main className="clans-chat-area">
      <header className="clans-chat-header">
        <div className="clans-channel-info">
          <Hash aria-hidden="true" />
          <div>
            <h2>general</h2>
            <span>Main chat for the clan</span>
          </div>
        </div>
        <div className="clans-chat-actions">
          <button type="button" aria-label="Search">
            <Search aria-hidden="true" />
          </button>
          <button type="button" aria-label="More options">
            <MoreVertical aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="clans-messages-wrap">
        <div
          className="clans-messages-container"
          ref={messagesContainerRef}
          onScroll={handleScroll}
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label="Clan chat messages"
        >
          <div className="clans-messages">
            {showSkeleton && (
              <div className="clans-skeleton-list" aria-hidden="true">
                {[62, 38, 74, 48, 56].map((width, index) => (
                  <div key={index} className={`clans-skeleton-row${index % 2 ? " own" : ""}`}>
                    <span className="clans-skeleton-avatar" />
                    <span className="clans-skeleton-bubble" style={{ width: `${width}%` }} />
                  </div>
                ))}
              </div>
            )}

            {loadError && (
              <div className="clans-chat-state" role="alert">
                <p>{loadError}</p>
                <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
                  Try again
                </button>
              </div>
            )}

            {showEmptyState && (
              <div className="clans-chat-state">
                <Hash aria-hidden="true" />
                <h3>Welcome to #general</h3>
                <p>No messages yet. Say hi to your clan.</p>
              </div>
            )}

            {messages.map((msg, index) => {
              const previousMessage = messages[index - 1];
              const createdAt = new Date(msg.createdAt);
              const startsDay = !previousMessage || !isSameDay(new Date(previousMessage.createdAt), createdAt);
              const startsGroup =
                startsDay ||
                previousMessage.sender._id !== msg.sender._id ||
                createdAt.getTime() - new Date(previousMessage.createdAt).getTime() > GROUP_WINDOW_MS;

              const isOwner = user?.id === msg.sender._id;
              const isPending = isTempMessage(msg);
              const isFailed = failedIds.has(msg._id);
              const isEditing = editingMessageId === msg._id;
              const isConfirmingDelete = pendingDeleteId === msg._id;
              const reactionSummary = getReactionSummary(msg);
              const canJumpToReply = !!msg.replyTo && messages.some((item) => item._id === msg.replyTo?._id);

              const rowClass = [
                "clans-message",
                isOwner ? "own" : "",
                startsGroup ? "starts-group" : "",
                isPending && !isFailed ? "pending" : "",
                isFailed ? "failed" : "",
                highlightedId === msg._id ? "highlighted" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <Fragment key={msg._id}>
                  {startsDay && (
                    <div className="clans-day-divider" role="separator">
                      <span>{formatDayLabel(msg.createdAt)}</span>
                    </div>
                  )}

                  <div id={`clan-msg-${msg._id}`} className={rowClass}>
                    {!isOwner &&
                      (startsGroup ? (
                        <div className="clans-message-avatar" aria-hidden="true">
                          {msg.sender.avatar ? (
                            <img src={msg.sender.avatar} alt="" />
                          ) : (
                            (msg.sender.displayName || msg.sender.username).charAt(0).toUpperCase()
                          )}
                        </div>
                      ) : (
                        <div className="clans-message-avatar-spacer" aria-hidden="true" />
                      ))}

                    <div className="clans-message-content">
                      {startsGroup && (
                        <div className="clans-message-header">
                          {!isOwner && <span className="clans-message-user">{msg.sender.displayName}</span>}
                          <time className="clans-message-time" dateTime={msg.createdAt}>
                            {formatMessageTime(msg.createdAt)}
                          </time>
                        </div>
                      )}

                      <div className="clans-message-bubble" tabIndex={0}>
                        {isEditing ? (
                          <div className="clans-edit-container">
                            <input
                              type="text"
                              value={editingContent}
                              autoFocus
                              onChange={(e) => setEditingContent(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") void handleEditMessage(msg._id);
                                if (e.key === "Escape") cancelEditing();
                              }}
                              className="clans-edit-input"
                              aria-label="Edit message"
                            />
                            <div className="clans-edit-actions">
                              <span className="clans-edit-hint">Esc to cancel · Enter to save</span>
                              <button type="button" onClick={cancelEditing} className="clans-edit-button">
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleEditMessage(msg._id)}
                                className="clans-edit-button primary"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {msg.replyTo &&
                              (canJumpToReply ? (
                                <button
                                  type="button"
                                  className="clans-reply-preview jumpable"
                                  onClick={() => handleJumpToMessage(msg.replyTo!._id)}
                                  aria-label={`Jump to the message from ${msg.replyTo.sender.displayName}`}
                                >
                                  <small>
                                    Replying to <strong>{msg.replyTo.sender.displayName}</strong>
                                  </small>
                                  <p>{msg.replyTo.isDeleted ? "This message was deleted." : msg.replyTo.content}</p>
                                </button>
                              ) : (
                                <div className="clans-reply-preview">
                                  <small>
                                    Replying to <strong>{msg.replyTo.sender.displayName}</strong>
                                  </small>
                                  <p>{msg.replyTo.isDeleted ? "This message was deleted." : msg.replyTo.content}</p>
                                </div>
                              ))}

                            {msg.isDeleted ? (
                              <p className="clans-deleted-message">This message was deleted.</p>
                            ) : (
                              <p className="clans-message-text">
                                {renderMessageContent(msg.content)}
                                {msg.isEdited && <small className="clans-edited-indicator">(edited)</small>}
                              </p>
                            )}

                            {!msg.isDeleted && !isPending && (
                              <div className={`clans-message-toolbar${isConfirmingDelete ? " confirming" : ""}`}>
                                {isConfirmingDelete ? (
                                  <>
                                    <button
                                      type="button"
                                      className="clans-toolbar-confirm"
                                      onClick={() => void handleDeleteMessage(msg._id)}
                                    >
                                      Delete message?
                                    </button>
                                    <button
                                      type="button"
                                      aria-label="Keep message"
                                      title="Keep message"
                                      onClick={() => setPendingDeleteId(null)}
                                    >
                                      <X aria-hidden="true" />
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    {REACTION_EMOJIS.map((emoji) => (
                                      <button
                                        key={emoji}
                                        type="button"
                                        className={`clans-toolbar-emoji${hasUserReacted(msg, emoji) ? " active" : ""}`}
                                        aria-label={`React with ${emoji}`}
                                        aria-pressed={hasUserReacted(msg, emoji)}
                                        onClick={() => void handleReaction(msg._id, emoji)}
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                    <span className="clans-toolbar-divider" aria-hidden="true" />
                                    <button
                                      type="button"
                                      aria-label="Reply"
                                      title="Reply"
                                      onClick={() => handleReplyMessage(msg)}
                                    >
                                      <ReplyIcon aria-hidden="true" />
                                    </button>
                                    {isOwner && (
                                      <>
                                        <button
                                          type="button"
                                          aria-label="Edit message"
                                          title="Edit"
                                          onClick={() => {
                                            setEditingMessageId(msg._id);
                                            setEditingContent(msg.content);
                                          }}
                                        >
                                          <Pencil aria-hidden="true" />
                                        </button>
                                        <button
                                          type="button"
                                          className="danger"
                                          aria-label="Delete message"
                                          title="Delete"
                                          onClick={() => setPendingDeleteId(msg._id)}
                                        >
                                          <Trash2 aria-hidden="true" />
                                        </button>
                                      </>
                                    )}
                                  </>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      {!isEditing && !msg.isDeleted && reactionSummary.length > 0 && (
                        <div className="clans-message-reactions">
                          {reactionSummary.map(({ emoji, count, names }) => (
                            <button
                              key={emoji}
                              type="button"
                              className={`clans-reaction-button${hasUserReacted(msg, emoji) ? " active" : ""}`}
                              title={names.join(", ")}
                              aria-pressed={hasUserReacted(msg, emoji)}
                              aria-label={`${emoji} ${count}`}
                              onClick={() => void handleReaction(msg._id, emoji)}
                              disabled={isPending}
                            >
                              <span aria-hidden="true">{emoji}</span>
                              <span>{count}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {isFailed && (
                        <div className="clans-send-failed" role="alert">
                          <span>Not sent.</span>
                          <button type="button" onClick={() => handleRetryMessage(msg)}>
                            Retry
                          </button>
                          <button type="button" onClick={() => handleDiscardMessage(msg._id)}>
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </Fragment>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {!isAtBottom && (
          <button type="button" className="clans-jump-latest" onClick={() => scrollToBottom("smooth")}>
            <ArrowDown aria-hidden="true" />
            {unseenCount > 0 ? `${unseenCount} new ${unseenCount === 1 ? "message" : "messages"}` : "Jump to latest"}
          </button>
        )}
      </div>

      {replyingToMessage && (
        <div className="clans-replying-indicator">
          <div className="clans-replying-content">
            <strong>Replying to {replyingToMessage.sender.displayName}</strong>
            <p>{replyingToMessage.content}</p>
          </div>
          <button type="button" onClick={() => setReplyingToMessage(null)} className="clans-cancel-reply" aria-label="Cancel reply">
            <X aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="clans-message-input-container">
        {sendError && (
          <p className="clans-send-error" role="alert">
            {sendError}
          </p>
        )}
        <div className="clans-input-wrapper">
          <textarea
            id="clan-message-input"
            ref={inputRef}
            rows={1}
            className="clans-message-input"
            placeholder={replyingToMessage ? "Type your reply..." : "Message #general"}
            value={messageInput}
            aria-label="Message #general"
            onChange={(e) => {
              setMessageInput(e.target.value);
              if (sendError) setSendError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSendMessage();
              }
              if (e.key === "Escape" && replyingToMessage) setReplyingToMessage(null);
            }}
          />
          <button
            type="button"
            className="clans-send-button"
            onClick={handleSendMessage}
            disabled={!messageInput.trim()}
            aria-label="Send message"
          >
            <Send aria-hidden="true" />
          </button>
        </div>
        {messageInput.length > 0 && (
          <p className="clans-composer-hint">Enter to send · Shift+Enter for a new line</p>
        )}
      </div>
    </main>
  );
}

function MembersArea() {
  const { clan } = useClan();
  const { user: currentUser } = useAuth();
  const socket = useSocket();
  const [memberData, setMemberData] = useState<{
    clanId: string;
    members: ClanMember[];
    loading: boolean;
  } | null>(null);
  const members = clan && memberData?.clanId === clan._id ? memberData.members : [];
  const isLoading = Boolean(clan) && (
    !memberData || memberData.clanId !== clan?._id || memberData.loading
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [friendIds, setFriendIds] = useState<Set<string>>(new Set());
  const [incomingRequests, setIncomingRequests] = useState<Map<string, string>>(new Map());
  const [sentRequestIds, setSentRequestIds] = useState<Set<string>>(new Set());
  const [pendingActionId, setPendingActionId] = useState<string | null>(null);
  const [friendError, setFriendError] = useState<string | null>(null);

  useEffect(() => {
    if (!clan) return;

    const controller = new AbortController();

    const loadMembers = async () => {
      try {
        const response = await fetch(`/api/clans/${clan._id}/members`, {
          credentials: "include",
          signal: controller.signal,
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message ?? "Failed to load clan members");
        }

        setMemberData({ clanId: clan._id, members: data.members, loading: false });
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load clan members:", error);
          setMemberData({ clanId: clan._id, members: [], loading: false });
        }
      }
    };

    void loadMembers();
    return () => controller.abort();
  }, [clan]);

  useEffect(() => {
    const controller = new AbortController();

    const loadFriendships = async () => {
      try {
        const [friendsResponse, requestsResponse] = await Promise.all([
          fetch("/api/friends", { credentials: "include", signal: controller.signal }),
          fetch("/api/friends/requests", { credentials: "include", signal: controller.signal }),
        ]);

        if (!friendsResponse.ok || !requestsResponse.ok) {
          throw new Error("Failed to load friend status");
        }

        const [friends, requests] = await Promise.all([
          friendsResponse.json() as Promise<Friend[]>,
          requestsResponse.json() as Promise<FriendRequest[]>,
        ]);

        setFriendIds(new Set(friends.map((friend) => friend._id)));
        setIncomingRequests(new Map(requests.map((request) => [request.sender._id, request._id])));
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load friend status:", error);
        }
      }
    };

    void loadFriendships();
    return () => controller.abort();
  }, []);

  const sendFriendRequest = async (memberId: string) => {
    setPendingActionId(memberId);
    setFriendError(null);

    try {
      const response = await fetch(`/api/friends/request/${memberId}`, {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to send friend request");
      }

      setSentRequestIds((ids) => new Set(ids).add(memberId));
    } catch (error) {
      setFriendError(error instanceof Error ? error.message : "Failed to send friend request");
    } finally {
      setPendingActionId(null);
    }
  };

  const respondToFriendRequest = async (memberId: string, requestId: string, accept: boolean) => {
    setPendingActionId(memberId);
    setFriendError(null);

    try {
      const response = await fetch(`/api/friends/${accept ? "accept" : "reject"}/${requestId}`, {
        method: "PUT",
        credentials: "include",
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to update friend request");
      }

      setIncomingRequests((requests) => {
        const next = new Map(requests);
        next.delete(memberId);
        return next;
      });
      if (accept) {
        setFriendIds((ids) => new Set(ids).add(memberId));
      }
    } catch (error) {
      setFriendError(error instanceof Error ? error.message : "Failed to update friend request");
    } finally {
      setPendingActionId(null);
    }
  };

  useEffect(() => {
    const handlePresenceChange = ({ userId, status }: {
      userId: string;
      status: ClanMember["user"]["status"];
    }) => {
      setMemberData((currentData) => {
        if (!currentData || currentData.clanId !== clan?._id) return currentData;
        return {
          ...currentData,
          members: currentData.members.map((member) =>
            member.user._id === userId
              ? { ...member, user: { ...member.user, status } }
              : member
          ),
        };
      });
    };

    socket.on("clan:member:presence", handlePresenceChange);
    return () => {
      socket.off("clan:member:presence", handlePresenceChange);
    };
  }, [socket, clan?._id]);

  const filteredMembers = members.filter(({ user }) => {
    const query = searchTerm.trim().toLowerCase();
    return !query || user.displayName.toLowerCase().includes(query) || user.username.toLowerCase().includes(query);
  });

  const isOnline = (member: ClanMember) =>
    member.user.status === "online" || member.user._id === currentUser?.id;

  const onlineCount = members.filter(isOnline).length;

  return (
    <main className="clans-members-area">
      <header className="clans-members-page-header">
        <div>
          <div className="clans-members-title-row">
            <Users aria-hidden="true" />
            <h2>Members</h2>
          </div>
          <p>{members.length} members · {onlineCount} online</p>
        </div>
        <label className="clans-members-search">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search members"
          />
        </label>
      </header>

      <div className="clans-members-grid">
        {isLoading ? (
          <p className="clans-members-state">Loading members…</p>
        ) : filteredMembers.length > 0 ? (
          filteredMembers.map((member) => {
            const status = isOnline(member)
              ? "online"
              : member.user.status === "invisible"
                ? "offline"
                : member.user.status ?? "offline";
            const initial = member.user.displayName.charAt(0).toUpperCase();
            const isCurrentUser = member.user._id === currentUser?.id;
            const requestId = incomingRequests.get(member.user._id);
            const isActionPending = pendingActionId === member.user._id;

            return (
              <article className="clans-member-card" key={member._id}>
                <div className={`clans-member-card-avatar ${status}`}>
                  {member.user.avatar ? <img src={member.user.avatar} alt="" /> : initial}
                </div>
                <div className="clans-member-card-details">
                  <strong>{member.user.displayName}</strong>
                  <span>@{member.user.username}</span>
                </div>
                <span className={`clans-member-card-status ${status}`} aria-label={status} />
                <span className={`clans-member-role ${member.role}`}>{member.role === "coLeader" ? "Co-leader" : member.role}</span>
                {!isCurrentUser && !friendIds.has(member.user._id) && (
                  <div className="clans-member-friend-actions">
                    {requestId ? (
                      <>
                        <button
                          type="button"
                          className="clans-member-friend-button accept"
                          onClick={() => void respondToFriendRequest(member.user._id, requestId, true)}
                          disabled={isActionPending}
                        >
                          <Check aria-hidden="true" /> Accept
                        </button>
                        <button
                          type="button"
                          className="clans-member-friend-button decline"
                          onClick={() => void respondToFriendRequest(member.user._id, requestId, false)}
                          disabled={isActionPending}
                          aria-label={`Decline ${member.user.displayName}'s friend request`}
                        >
                          <X aria-hidden="true" />
                        </button>
                      </>
                    ) : sentRequestIds.has(member.user._id) ? (
                      <span className="clans-member-friend-state pending">Request sent</span>
                    ) : (
                      <button
                        type="button"
                        className="clans-member-friend-button"
                        onClick={() => void sendFriendRequest(member.user._id)}
                        disabled={isActionPending}
                        aria-label={isActionPending ? "Sending friend request" : `Add ${member.user.displayName} as a friend`}
                        title={isActionPending ? "Sending friend request" : "Add friend"}
                      >
                        <UserPlus aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })
        ) : (
          <p className="clans-members-state">No members match your search.</p>
        )}
      </div>
      {friendError && <p className="clans-members-friend-error" role="alert">{friendError}</p>}
    </main>
  );
}

interface ClansRightSidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

function ClansRightSidebar({ isCollapsed, onToggle }: ClansRightSidebarProps) {
  const { clan } = useClan();
  const { user } = useAuth();
  const [memberData, setMemberData] = useState<{ clanId: string; members: Member[] } | null>(null);
  const members = clan && memberData?.clanId === clan._id ? memberData.members : [];

  useEffect(() => {
    if (!clan) return;

    const controller = new AbortController();

    const loadMembers = async () => {
      try {
        const response = await fetch(`/api/clans/${clan._id}/members`, {
          credentials: "include",
          signal: controller.signal,
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message ?? "Failed to load clan members");
        }

        const onlineMembers = data.members
          .filter((membership: { user?: { _id?: string; status?: string } }) =>
            membership.user?.status === "online" || membership.user?._id === user?.id
          )
          .map((membership: {
            user: { _id: string; displayName: string; username: string; avatar?: string };
          }) => ({
            id: membership.user._id,
            name: membership.user.displayName || membership.user.username,
            avatar: membership.user.avatar || membership.user.displayName.charAt(0).toUpperCase(),
            status: "online" as const,
          }));

        setMemberData({ clanId: clan._id, members: onlineMembers });
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load clan members:", error);
        }
      }
    };

    loadMembers();
    return () => controller.abort();
  }, [clan, user?.id]);

  const renderMember = (member: Member) => (
    <div key={member.id} className="clans-member-item">
      <div className={`clans-member-avatar ${member.status}`}>{member.avatar}</div>
      <span className="clans-member-name">{member.name}</span>
      <span className={`clans-status-indicator ${member.status}`} />
    </div>
  );

  return (
    <aside className={`clans-right-sidebar${isCollapsed ? " collapsed" : ""}`}>
      {isCollapsed && (
        <button
          type="button"
          className="clans-members-sidebar-toggle clans-members-sidebar-collapsed-toggle"
          aria-label="Show online players"
          aria-expanded="false"
          onClick={onToggle}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
      )}
      <div className="clans-members-section">
        <div className="clans-role-section">
          <div className="clans-role-header">
            <Users aria-hidden="true" />
            <h4>ONLINE</h4>
            <span>{members.length}</span>
            <button
              type="button"
              className="clans-members-sidebar-toggle"
              aria-label="Hide online players"
              aria-expanded="true"
              onClick={onToggle}
            >
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
          <div className="clans-role-members">
            {members.length > 0 ? members.map(renderMember) : <p className="clans-empty-members">No players online</p>}
          </div>
        </div>
      </div>
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

function Clans() {
  const { logout } = useAuth();
  const { theme, setTheme } = useTheme();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMembersSidebarCollapsed, setIsMembersSidebarCollapsed] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<ClanSection>("chat");

  const currentTheme = THEMES.find(({ value }) => value === theme) ?? THEMES[0];

  const selectTheme = (value: ThemeValue) => {
    void setTheme(value);
    setIsThemeMenuOpen(false);
  };

  return (
    <div className={`home-page clans-page${isSidebarCollapsed ? " sidebar-collapsed" : ""}`}>
      <MainSidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
        currentTheme={currentTheme}
        isThemeMenuOpen={isThemeMenuOpen}
        onToggleThemeMenu={() => setIsThemeMenuOpen((open) => !open)}
        onSelectTheme={selectTheme}
        onLogout={logout}
      />

      <ClansLeftSidebar activeSection={activeSection} onSelectSection={setActiveSection} />
      {activeSection === "chat" ? (
        <>
          <ChatArea />
          <ClansRightSidebar
            isCollapsed={isMembersSidebarCollapsed}
            onToggle={() => setIsMembersSidebarCollapsed((collapsed) => !collapsed)}
          />
        </>
      ) : (
        <MembersArea />
      )}

      <MobileNav />
    </div>
  );
}

export default Clans;