import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import type { CSSProperties } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home as HomeIcon,
  Check,
  LogOut,
  MessageSquare,
  Pencil,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Send,
  Server,
  Settings,
  Shield,
  Users,
  Hash,
  Bell,
  Menu,
  ArrowLeft,
  ArrowRight,
  Palette,
  Reply,
  Trash2,
  Volume2,
  X,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useSocket } from "@/socket/SocketProvider";
import BrandLogo from "@/components/navigation/BrandLogo";
import MobilePageHeader from "@/components/navigation/MobilePageHeader";
import { AppMobileNav, AppSidebar } from "@/components/layout/AppNavigation";
import { ChatComposer, ChatJumpButton } from "@/components/chat/ChatComponents";

// Home.css owns the shared design tokens, the page shell and the main sidebar,
// so the sidebar here is guaranteed to match Home.
import "./Home.css";
import "./Servers.css";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ViewSection = "overview" | "chat" | "members" | "settings";

type ThemeValue = "neon-blue" | "light" | "dark" | "neon-red";

type ThemeOption = {
  value: ThemeValue;
  label: string;
  color: string;
};

type ServerMember = {
  _id: string;
  username: string;
  displayName: string;
  avatar?: string;
  status?: "online" | "idle" | "dnd" | "offline" | "invisible";
};

type ServerChannel = {
  _id: string;
  name: string;
  type: "text" | "voice";
  position?: number;
};

type ServerItem = {
  _id: string;
  name: string;
  description?: string;
  icon?: string;
  owner?: string;
  isPublic?: boolean;
  inviteCode?: string;
  members?: ServerMember[];
  memberCount?: number;
};

type ServerChatMessage = {
  _id: string;
  content: string;
  createdAt: string;
  own?: boolean;
  isPending?: boolean;
  isEdited?: boolean;
  isDeleted?: boolean;
  replyTo?: {
    _id: string;
    content: string;
    isDeleted: boolean;
    sender: { _id: string; displayName?: string; username?: string };
  } | null;
  user: {
    _id: string;
    username: string;
    displayName: string;
    avatar?: string;
  };
};

type ServerMessagePayload = {
  _id: string;
  content: string;
  createdAt: string;
  channel: string;
  isEdited?: boolean;
  isDeleted?: boolean;
  isPending?: boolean;
  replyTo?: {
    _id: string;
    content: string;
    isDeleted: boolean;
    sender: { _id: string; displayName?: string; username?: string };
  } | null;
  sender: {
    _id: string;
    username: string;
    displayName: string;
    avatar?: string;
  };
};

type ServerMessageAcknowledgement = {
  ok: boolean;
  channelMessage?: ServerMessagePayload;
  message?: string;
};

const mapServerMessage = (message: ServerMessagePayload, userId?: string): ServerChatMessage => ({
  _id: message._id,
  content: message.content,
  createdAt: message.createdAt,
  own: message.sender?._id === userId,
  isEdited: message.isEdited,
  isDeleted: message.isDeleted,
  replyTo: message.replyTo,
  user: {
    _id: message.sender?._id ?? "unknown",
    username: message.sender?.username ?? "unknown",
    displayName: message.sender?.displayName ?? message.sender?.username ?? "Unknown",
    avatar: message.sender?.avatar,
  },
});

// ---------------------------------------------------------------------------
// Static data (same nav + themes as Home)
// ---------------------------------------------------------------------------

const MAIN_NAV_ITEMS = [
  { to: "/home", label: "Home", icon: HomeIcon },
  { to: "/servers", label: "Servers", icon: Server },
  { to: "/clans", label: "Clans", icon: Shield },
  { to: "/players", label: "Players", icon: Users },
];

const THEME_OPTIONS: ThemeOption[] = [
  { value: "neon-blue", label: "Neon Blue", color: "linear-gradient(135deg, #7c3aed, #06b6d4)" },
  { value: "light", label: "Light", color: "linear-gradient(135deg, #ffffff, #b9bdc9)" },
  { value: "dark", label: "Dark", color: "linear-gradient(135deg, #35363c, #999aa2)" },
  { value: "neon-red", label: "Neon Red", color: "linear-gradient(135deg, #ff304f, #ffb11b)" },
];

const LEFT_NAV_ITEMS: { id: ViewSection; label: string; icon: typeof HomeIcon }[] = [
  { id: "overview", label: "Overview", icon: HomeIcon },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "members", label: "Members", icon: Users },
  { id: "settings", label: "Settings", icon: Settings },
];

const NEAR_BOTTOM_PX = 150;
const GROUP_WINDOW_MS = 5 * 60 * 1000;
const URL_PATTERN = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]])/g;

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const formatMessageTime = (date: string) =>
  new Date(date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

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

// ---------------------------------------------------------------------------
// Main sidebar (identical markup to Home's sidebar)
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

export function MainSidebar({
  isCollapsed,
  onToggleCollapse,
  currentTheme,
  isThemeMenuOpen,
  onToggleThemeMenu,
  onSelectTheme,
  onLogout,
}: MainSidebarProps) {
  const { pathname } = useLocation();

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

      <nav className="home-navigation">
        {MAIN_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={`home-nav-link${pathname === to || (to === "/servers" && pathname.startsWith("/servers/")) ? " active" : ""}`}
          >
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
          <div
            className={`home-theme-popover${isThemeMenuOpen ? " open" : ""}`}
            id="home-theme-menu"
            role="menu"
            aria-label="Choose theme"
          >
            <span className="home-theme-menu-title">Choose theme</span>
            {THEME_OPTIONS.map(({ value, label, color }) => (
              <button
                key={value}
                type="button"
                role="menuitemradio"
                className={`home-theme-option${currentTheme.value === value ? " active" : ""}`}
                style={{ "--theme-option-color": color } as CSSProperties}
                aria-checked={currentTheme.value === value}
                onClick={() => onSelectTheme(value)}
              >
                <span className="home-theme-swatch" />
                <span>{label}</span>
                {currentTheme.value === value && (
                  <span className="home-theme-check" aria-hidden="true">✓</span>
                )}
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

export function MobileNav() {
  const { pathname } = useLocation();

  return (
    <nav className="home-mobile-nav" aria-label="Mobile navigation">
      {MAIN_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className={pathname === to || (to === "/servers" && pathname.startsWith("/servers/")) ? "active" : undefined}
        >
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

function Servers() {
  const socket = useSocket();
  const { logout, user } = useAuth();
  const { theme, setTheme } = useTheme();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<ViewSection>("chat");
  const [servers, setServers] = useState<ServerItem[]>([]);
  const [selectedServerId, setSelectedServerId] = useState<string | null>(null);
  const [selectedServer, setSelectedServer] = useState<ServerItem | null>(null);
  const [serverLoadError, setServerLoadError] = useState<string | null>(null);
  const [serverReloadKey, setServerReloadKey] = useState(0);
  const [channels, setChannels] = useState<ServerChannel[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [serverMessages, setServerMessages] = useState<ServerChatMessage[]>([]);
  const [serverMessageInput, setServerMessageInput] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isMessagesLoading, setIsMessagesLoading] = useState(false);
  const [loadedMessagesChannelId, setLoadedMessagesChannelId] = useState<string | null>(null);
  const [messageLoadError, setMessageLoadError] = useState<string | null>(null);
  const [messageSendError, setMessageSendError] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<ServerChatMessage | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isSavingMessage, setIsSavingMessage] = useState(false);
  const sendLockRef = useRef(false);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);
  const previousMessageCountRef = useRef(0);
  const initialScrollChannelRef = useRef<string | null>(null);
  const isAtBottomRef = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [unseenCount, setUnseenCount] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  // Mobile/tablet only: the server + channel list opens as a slide-in drawer.
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);

  useEffect(() => {
    if (!isPanelOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsPanelOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPanelOpen]);

  useEffect(() => {
    const container = chatContainerRef.current;
    if (!container || isMessagesLoading || loadedMessagesChannelId !== selectedChannelId) {
      return;
    }

    if (initialScrollChannelRef.current !== selectedChannelId) {
      initialScrollChannelRef.current = selectedChannelId;
      previousMessageCountRef.current = serverMessages.length;
      container.scrollTo({ top: container.scrollHeight, behavior: "auto" });
      isAtBottomRef.current = true;
      setIsAtBottom(true);
      setUnseenCount(0);
      return;
    }

    const addedMessages = serverMessages.length - previousMessageCountRef.current;
    previousMessageCountRef.current = serverMessages.length;

    if (addedMessages <= 0) {
      return;
    }

    const lastMessage = serverMessages[serverMessages.length - 1];
    if (lastMessage.own || isAtBottomRef.current) {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
      isAtBottomRef.current = true;
      setUnseenCount(0);
    } else {
      setUnseenCount((count) => count + addedMessages);
    }
  }, [isMessagesLoading, loadedMessagesChannelId, selectedChannelId, serverMessages]);

  const handleChatScroll = () => {
    const container = chatContainerRef.current;
    if (!container) {
      return;
    }

    const nearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight < NEAR_BOTTOM_PX;
    isAtBottomRef.current = nearBottom;
    setIsAtBottom(nearBottom);
    if (nearBottom) setUnseenCount(0);
  };

  const scrollToLatest = () => {
    chatContainerRef.current?.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: "smooth" });
    setUnseenCount(0);
  };

  // Grow the composer with the text (up to a limit) instead of scrolling sideways.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
  }, [serverMessageInput]);

  const currentTheme = THEME_OPTIONS.find(({ value }) => value === theme) ?? THEME_OPTIONS[0];

  useEffect(() => {
    const controller = new AbortController();

    const loadMyServers = async () => {
      try {
        const response = await fetch("/api/servers", {
          credentials: "include",
          signal: controller.signal,
        });
        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(data?.message ?? "Failed to fetch servers");
        }
        if (!Array.isArray(data)) {
          throw new Error("Unexpected servers response");
        }

        setServers(data);
        setServerLoadError(null);
        if (data.length > 0) {
          setSelectedServerId((current) => current ?? data[0]._id);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Failed to load servers:", error);
        setServerLoadError(error instanceof Error ? error.message : "Failed to load servers");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void loadMyServers();
    return () => controller.abort();
  }, [serverReloadKey]);

  useEffect(() => {
    if (!selectedServerId) return;

    const controller = new AbortController();
    setSelectedServer(null);
    setChannels([]);
    setSelectedChannelId(null);
    setServerMessages([]);
    setMessageLoadError(null);

    const loadServerData = async () => {
      try {
        const [serverResponse, channelsResponse] = await Promise.all([
          fetch(`/api/servers/${selectedServerId}`, { credentials: "include", signal: controller.signal }),
          fetch(`/api/channels/server/${selectedServerId}`, { credentials: "include", signal: controller.signal }),
        ]);

        const serverData = await serverResponse.json();
        const channelData = await channelsResponse.json();

        if (!serverResponse.ok) {
          throw new Error(serverData.message ?? "Failed to load server");
        }

        if (!channelsResponse.ok) {
          throw new Error(channelData.message ?? "Failed to load channels");
        }

        const nextChannels = channelData.channels ?? [];
        setSelectedServer(serverData.server ?? serverData);
        setChannels(nextChannels);
        setSelectedChannelId(nextChannels.find((channel: ServerChannel) => channel.type === "text")?._id ?? null);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load server data:", error);
        }
      }
    };

    void loadServerData();
    return () => controller.abort();
  }, [selectedServerId]);

  useEffect(() => {
    if (!selectedServerId || !selectedChannelId) {
      setServerMessages([]);
      setIsMessagesLoading(false);
      setLoadedMessagesChannelId(null);
      return;
    }

    const controller = new AbortController();
    setServerMessages([]);
    setIsMessagesLoading(true);
    setLoadedMessagesChannelId(null);
    setMessageLoadError(null);
    setUnseenCount(0);

    const loadMessages = async () => {
      try {
        const response = await fetch(`/api/channel-messages/${selectedChannelId}?page=1&limit=50`, {
          credentials: "include",
          signal: controller.signal,
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message ?? "Failed to load server messages");
        }

        const nextMessages = (data.messages ?? []).map((message: ServerMessagePayload) =>
          mapServerMessage(message, user?.id)
        );
        setServerMessages(nextMessages);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load channel messages:", error);
          setMessageLoadError(error instanceof Error ? error.message : "Failed to load channel messages");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsMessagesLoading(false);
          setLoadedMessagesChannelId(selectedChannelId);
        }
      }
    };

    void loadMessages();
    return () => controller.abort();
  }, [selectedChannelId, selectedServerId, user?.id, reloadKey]);

  useEffect(() => {
    if (!selectedServerId || !selectedChannelId) {
      return;
    }

    const joinSelectedChannel = () => {
      socket.emit("server:join", {
        serverId: selectedServerId,
        channelId: selectedChannelId,
      }, (acknowledgement: { ok: boolean; message?: string }) => {
        if (!acknowledgement?.ok) {
          const errorMessage = acknowledgement?.message ?? "Could not join server channel.";
          console.error(errorMessage);
          setMessageLoadError(errorMessage);
        }
      });
    };

    socket.on("connect", joinSelectedChannel);
    if (socket.connected) {
      joinSelectedChannel();
    }

    return () => {
      socket.off("connect", joinSelectedChannel);
    };
  }, [socket, selectedChannelId, selectedServerId]);

  useEffect(() => {
    const handleServerMessage = (message: ServerMessagePayload) => {
      if (!message || message.channel !== selectedChannelId) {
        return;
      }

      const mappedMessage = mapServerMessage(message, user?.id);

      setServerMessages((currentMessages) => {
        const exists = currentMessages.some((item) => item._id === mappedMessage._id);
        return exists ? currentMessages : [...currentMessages, mappedMessage];
      });
    };

    const handleServerMessageUpdated = (message: ServerMessagePayload) => {
      if (!message || message.channel !== selectedChannelId) {
        return;
      }

      setServerMessages((currentMessages) =>
        currentMessages.map((item) => item._id === message._id
          ? { ...item, ...mapServerMessage(message, user?.id) }
          : item)
      );
    };

    const handleServerMessageDeleted = (message: ServerMessagePayload) => {
      if (!message || message.channel !== selectedChannelId) {
        return;
      }

      setServerMessages((currentMessages) =>
        currentMessages.map((item) => (item._id === message._id ? {
          ...item,
          content: "This message was deleted.",
          isDeleted: true,
        } : item))
      );
    };

    const handleServerMessageReaction = (message: ServerMessagePayload) => {
      if (!message || message.channel !== selectedChannelId) {
        return;
      }

      setServerMessages((currentMessages) =>
        currentMessages.map((item) => (item._id === message._id ? {
          ...item,
          content: message.content,
        } : item))
      );
    };

    socket.on("server:message", handleServerMessage);
    socket.on("server:message:updated", handleServerMessageUpdated);
    socket.on("server:message:deleted", handleServerMessageDeleted);
    socket.on("server:message:reaction", handleServerMessageReaction);

    return () => {
      socket.off("server:message", handleServerMessage);
      socket.off("server:message:updated", handleServerMessageUpdated);
      socket.off("server:message:deleted", handleServerMessageDeleted);
      socket.off("server:message:reaction", handleServerMessageReaction);
    };
  }, [selectedChannelId, socket, user?.id]);

  const onlineMembers = (selectedServer?.members ?? []).filter(
    (member) => member.status === "online" || member.status === "idle"
  );

  const selectTheme = async (value: ThemeValue) => {
    try {
      await setTheme(value);
      setIsThemeMenuOpen(false);
    } catch (error) {
      console.error("Failed to update theme:", error);
    }
  };

  const saveServerMessageEdit = async () => {
    const content = editDraft.trim();
    if (!editingMessageId || !content || !user || isSavingMessage) return;

    setIsSavingMessage(true);
    setMessageSendError(null);
    try {
      const response = await fetch(`/api/channel-messages/${editingMessageId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data: { channelMessage?: ServerMessagePayload; message?: string } = await response.json();
      if (!response.ok || !data.channelMessage) {
        throw new Error(data.message ?? "Failed to edit message.");
      }

      const updatedMessage = mapServerMessage(data.channelMessage, user.id);
      setServerMessages((current) =>
        current.map((message) => message._id === updatedMessage._id ? updatedMessage : message),
      );
      setEditingMessageId(null);
      setEditDraft("");
    } catch (error) {
      console.error("Failed to edit server message:", error);
      setMessageSendError(error instanceof Error ? error.message : "Failed to edit message.");
    } finally {
      setIsSavingMessage(false);
    }
  };

  const deleteServerMessage = async (messageId: string) => {
    setMessageSendError(null);
    try {
      const response = await fetch(`/api/channel-messages/${messageId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data: { channelMessage?: ServerMessagePayload; message?: string } = await response.json();
      if (!response.ok || !data.channelMessage) {
        throw new Error(data.message ?? "Failed to delete message.");
      }

      const updatedMessage = mapServerMessage(data.channelMessage, user?.id);
      setServerMessages((current) =>
        current.map((message) => message._id === updatedMessage._id ? updatedMessage : message),
      );
      setDeleteConfirmId(null);
      if (editingMessageId === messageId) {
        setEditingMessageId(null);
        setEditDraft("");
      }
      if (replyingTo?._id === messageId) setReplyingTo(null);
    } catch (error) {
      console.error("Failed to delete server message:", error);
      setMessageSendError(error instanceof Error ? error.message : "Failed to delete message.");
    }
  };

  const beginServerReply = (message: ServerChatMessage) => {
    setReplyingTo(message);
    setEditingMessageId(null);
    setServerMessageInput("");
    inputRef.current?.focus();
  };

  const beginServerEdit = (message: ServerChatMessage) => {
    setEditingMessageId(message._id);
    setEditDraft(message.content);
    setReplyingTo(null);
    setDeleteConfirmId(null);
    inputRef.current?.focus();
  };

  const handleSendServerMessage = () => {
    if (editingMessageId) {
      void saveServerMessageEdit();
      return;
    }
    const trimmed = serverMessageInput.trim();
    if (!trimmed || !selectedServerId || !selectedChannelId || sendLockRef.current) {
      return;
    }

    if (!user) {
      setMessageSendError("Sign in to send messages.");
      return;
    }

    sendLockRef.current = true;
    setMessageSendError(null);

    const temporaryId = `temp-${Date.now()}`;
    const optimisticMessage: ServerChatMessage = {
      _id: temporaryId,
      content: trimmed,
      createdAt: new Date().toISOString(),
      own: true,
      isPending: true,
      user: {
        _id: user.id,
        username: user.username,
        displayName: user.displayName,
      },
      replyTo: replyingTo ? {
        _id: replyingTo._id,
        content: replyingTo.content,
        isDeleted: replyingTo.isDeleted ?? false,
        sender: {
          _id: replyingTo.user._id,
          displayName: replyingTo.user.displayName,
          username: replyingTo.user.username,
        },
      } : null,
    };

    setServerMessages((currentMessages) => [...currentMessages, optimisticMessage]);
    setServerMessageInput("");
    setReplyingTo(null);

    const replaceOptimistic = (message: ServerMessagePayload) => {
      const mappedMessage = mapServerMessage(message, user.id);
      setServerMessages((currentMessages) => {
        if (currentMessages.some((item) => item._id === mappedMessage._id)) {
          return currentMessages.filter((item) => item._id !== temporaryId);
        }

        return currentMessages.map((item) => item._id === temporaryId ? mappedMessage : item);
      });
    };

    const failOptimistic = (error: unknown) => {
      console.error("Failed to send server message:", error);
      setServerMessages((currentMessages) =>
        currentMessages.filter((item) => item._id !== temporaryId)
      );
      setServerMessageInput(trimmed);
      setReplyingTo(replyingTo);
      setMessageSendError(error instanceof Error ? error.message : "Failed to send message. Please try again.");
    };

    if (socket.connected) {
      socket.timeout(10000).emit(
        "server:message",
        {
          serverId: selectedServerId,
          channelId: selectedChannelId,
          content: trimmed,
          replyTo: replyingTo?._id ?? null,
        },
        (timeoutError: Error | null, acknowledgement: ServerMessageAcknowledgement) => {
          sendLockRef.current = false;
          if (timeoutError) {
            failOptimistic(new Error("Server did not confirm the message. Please try again."));
            return;
          }

          if (!acknowledgement?.ok || !acknowledgement.channelMessage) {
            failOptimistic(new Error(acknowledgement?.message ?? "Failed to send message."));
            return;
          }

          replaceOptimistic(acknowledgement.channelMessage);
        }
      );
      return;
    }

    const sendWithHttp = async () => {
      try {
        const response = await fetch("/api/channel-messages", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            serverId: selectedServerId,
            channelId: selectedChannelId,
            content: trimmed,
            replyTo: replyingTo?._id ?? null,
          }),
        });
        const data = await response.json();

        if (!response.ok || !data.channelMessage) {
          throw new Error(data.message ?? "Failed to send message.");
        }

        replaceOptimistic(data.channelMessage);
      } catch (error) {
        failOptimistic(error);
      } finally {
        sendLockRef.current = false;
      }
    };

    void sendWithHttp();
  };

  const textChannels = channels.filter((channel) => channel.type === "text");
  const currentChannelId = selectedChannelId ?? textChannels[0]?._id ?? null;
  const currentChannelName = textChannels.find((channel) => channel._id === currentChannelId)?.name ?? "general";
  const selectServer = (serverId: string) => {
    setSelectedServerId(serverId);
    setMessageSendError(null);
    setReplyingTo(null);
    setEditingMessageId(null);
    setEditDraft("");
    setDeleteConfirmId(null);
    setIsMobileChatOpen(false);
  };

  return (
    <div className={`home-page servers-page${isSidebarCollapsed ? " sidebar-collapsed" : ""}`}>
      <AppSidebar
        activePage="servers"
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
        currentTheme={currentTheme}
        isThemeMenuOpen={isThemeMenuOpen}
        onToggleThemeMenu={() => setIsThemeMenuOpen((open) => !open)}
        onSelectTheme={(value) => void selectTheme(value)}
        onLogout={logout}
      />

      <MobilePageHeader />

      <main className={`servers-main-panel${isMobileChatOpen ? " mobile-chat-open" : ""}${!isLoading && servers.length === 0 ? " empty-servers" : ""}`}>
        {servers.length > 0 && <nav className="servers-mobile-rail" aria-label="Joined servers">
          {servers.map((server) => (
            <button
              key={server._id}
              type="button"
              className={`servers-mobile-rail-item${selectedServerId === server._id ? " active" : ""}`}
              aria-label={server.name}
              aria-current={selectedServerId === server._id ? "page" : undefined}
              title={server.name}
              onClick={() => selectServer(server._id)}
            >
              {server.icon ? (
                <img src={server.icon} alt="" />
              ) : (
                <span>{(server.name ?? "S").charAt(0).toUpperCase()}</span>
              )}
            </button>
          ))}
        </nav>}

        {isPanelOpen && (
          <button
            type="button"
            className="servers-drawer-backdrop"
            aria-label="Close servers and channels"
            onClick={() => setIsPanelOpen(false)}
          />
        )}

        <aside id="servers-left-panel" className={`servers-left-panel${isPanelOpen ? " open" : ""}`}>
          <div className="servers-server-header">
            <div className="servers-server-tile">
              <div className="servers-server-avatar">
                {selectedServer?.icon ? <img src={selectedServer.icon} alt="" /> : (selectedServer?.name ?? "S").charAt(0).toUpperCase()}
              </div>
              <div className="servers-server-title-block">
                <h3>{selectedServer?.name ?? (!isLoading && servers.length === 0 ? "Explore servers" : "Server")}</h3>
                <span>
                  {selectedServer
                    ? `${selectedServer.memberCount ?? 0} members`
                    : !isLoading && servers.length === 0
                      ? "Join a community to get started"
                      : "Loading..."}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="servers-drawer-close"
              aria-label="Close servers and channels"
              onClick={() => setIsPanelOpen(false)}
            >
              <X aria-hidden="true" />
            </button>
          </div>

          {servers.length > 0 && (
            <div className="servers-content-nav">
              {LEFT_NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`servers-content-nav-item${activeSection === item.id ? " active" : ""}`}
                  onClick={() => setActiveSection(item.id)}
                >
                  <item.icon aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}

          {servers.length > 0 && <section className="servers-channels-section" aria-label="Server channels">
            {textChannels.length === 0 ? (
              <div className="servers-channel-group">
                <div className="servers-channels-heading">TEXT CHANNELS</div>
                <div className="servers-empty-state">
                  {selectedServerId ? "No text channels in this server" : "Select a server to view channels"}
                </div>
              </div>
            ) : (
              <div className="servers-channel-group">
                <div className="servers-channels-heading">TEXT CHANNELS</div>
                <div className="servers-channel-list">
                  {textChannels.map((channel) => (
                    <button
                      key={channel._id}
                      type="button"
                      className={`servers-channel-item${currentChannelId === channel._id ? " active" : ""}`}
                      aria-current={currentChannelId === channel._id ? "page" : undefined}
                      onClick={() => {
                        setSelectedChannelId(channel._id);
                        setIsPanelOpen(false);
                        setIsMobileChatOpen(true);
                        setMessageSendError(null);
                        setReplyingTo(null);
                        setEditingMessageId(null);
                        setEditDraft("");
                        setDeleteConfirmId(null);
                      }}
                    >
                      <Hash aria-hidden="true" />
                      <span>{channel.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {channels.some((channel) => channel.type === "voice") && (
              <div className="servers-channel-group">
                <div className="servers-channels-heading">VOICE CHANNELS</div>
                <div className="servers-channel-list">
                  {channels.filter((channel) => channel.type === "voice").map((channel) => (
                    <div key={channel._id} className="servers-channel-item voice" title="Voice chat is not available yet">
                      <Volume2 aria-hidden="true" />
                      <span>{channel.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>}

          <div className="servers-list-section">
            <div className="servers-list-header">
              <span>Servers</span>
              <div className="servers-list-header-actions">
                <strong>{servers.length}</strong>
                <Link to="/servers/explore">Explore</Link>
              </div>
            </div>
            <div className="servers-list">
              {isLoading ? (
                <div className="servers-empty-state">Loading servers...</div>
              ) : servers.length === 0 ? (
                <div className="servers-empty-state">
                  No servers joined.
                  <Link to="/servers/explore">Explore servers</Link>
                </div>
              ) : (
                servers.map((server) => (
                  <button
                    key={server._id}
                    type="button"
                    className={`servers-item${selectedServerId === server._id ? " active" : ""}`}
                    onClick={() => selectServer(server._id)}
                  >
                    <div className="servers-item-avatar">
                      {server.icon ? <img src={server.icon} alt="" /> : (server.name ?? "S").charAt(0).toUpperCase()}
                    </div>
                    <div className="servers-item-meta">
                      <strong>{server.name}</strong>
                      <span>{server.description || "No description"}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </aside>

        <section className="servers-center-panel">
          {!isLoading && serverLoadError ? (
            <div className="servers-empty-page" role="alert">
              <h2>Couldn’t load your servers</h2>
              <p>{serverLoadError}</p>
              <button
                type="button"
                className="servers-explore-button"
                onClick={() => {
                  setIsLoading(true);
                  setServerLoadError(null);
                  setServerReloadKey((key) => key + 1);
                }}
              >
                Try again
              </button>
            </div>
          ) : !isLoading && servers.length === 0 ? (
            <div className="servers-empty-page">
              <div className="servers-empty-icon"><Server aria-hidden="true" /></div>
              <h2>You haven’t joined a server yet</h2>
              <p>Explore public gaming communities and find your people.</p>
              <Link to="/servers/explore" className="servers-explore-button">
                Explore servers <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <>
          <header className="servers-center-header">
            <button
              type="button"
              className="servers-mobile-back"
              aria-label="Back to channels"
              onClick={() => setIsMobileChatOpen(false)}
            >
              <ArrowLeft aria-hidden="true" />
            </button>
            <button
              type="button"
              className="servers-panel-toggle"
              aria-label="Open servers and channels"
              aria-controls="servers-left-panel"
              aria-expanded={isPanelOpen}
              onClick={() => setIsPanelOpen(true)}
            >
              <Menu aria-hidden="true" />
            </button>
            <div className="servers-channel-head">
              <Hash aria-hidden="true" />
              <div>
                <h2>{currentChannelName}</h2>
                <span>Main chat for the server</span>
              </div>
            </div>
            <div className="servers-header-actions">
              <button type="button" aria-label="Search channels">
                <Search aria-hidden="true" />
              </button>
              <button type="button" aria-label="Notifications">
                <Bell aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="servers-chat-wrap">
            <div
              className="servers-chat-area"
              ref={chatContainerRef}
              onScroll={handleChatScroll}
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-label={`#${currentChannelName} messages`}
            >
              <div className="servers-messages">
                {isMessagesLoading && (
                  <div className="servers-skeleton-list" aria-hidden="true">
                    {[62, 38, 74, 48, 56].map((width, index) => (
                      <div key={index} className={`servers-skeleton-row${index % 2 ? " own" : ""}`}>
                        <span className="servers-skeleton-avatar" />
                        <span className="servers-skeleton-bubble" style={{ width: `${width}%` }} />
                      </div>
                    ))}
                  </div>
                )}

                {!isMessagesLoading && messageLoadError && (
                  <div className="servers-chat-state" role="alert">
                    <p>{messageLoadError}</p>
                    <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
                      Try again
                    </button>
                  </div>
                )}

                {!isMessagesLoading && !messageLoadError && serverMessages.length === 0 && (
                  <div className="servers-chat-state">
                    <Hash aria-hidden="true" />
                    <h3>Welcome to #{currentChannelName}</h3>
                    <p>No messages yet. Start the conversation.</p>
                  </div>
                )}

                {!isMessagesLoading && !messageLoadError && serverMessages.map((message, index) => {
                  const previousMessage = serverMessages[index - 1];
                  const createdAt = new Date(message.createdAt);
                  const startsDay = !previousMessage || !isSameDay(new Date(previousMessage.createdAt), createdAt);
                  const startsGroup =
                    startsDay ||
                    previousMessage.user._id !== message.user._id ||
                    createdAt.getTime() - new Date(previousMessage.createdAt).getTime() > GROUP_WINDOW_MS;

                  const isOwn = Boolean(message.own) || message.user._id === user?.id;
                  const senderName = message.user.displayName || message.user.username;
                  const senderInitial = senderName.charAt(0).toUpperCase();

                  const rowClass = [
                    "servers-message",
                    isOwn ? "own" : "",
                    startsGroup ? "starts-group" : "",
                    message.isPending ? "pending" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <Fragment key={message._id}>
                      {startsDay && (
                        <div className="servers-day-divider" role="separator">
                          <span>{formatDayLabel(message.createdAt)}</span>
                        </div>
                      )}

                      <div id={`server-message-${message._id}`} className={rowClass}>
                        {!isOwn &&
                          (startsGroup ? (
                            <div className="servers-message-avatar" aria-hidden="true">
                              {message.user.avatar ? <img src={message.user.avatar} alt="" /> : senderInitial}
                            </div>
                          ) : (
                            <div className="servers-message-avatar-spacer" aria-hidden="true" />
                          ))}

                        <div className="servers-message-content">
                          {startsGroup && (
                            <div className="servers-message-header">
                              {!isOwn && <span className="servers-message-user">{senderName}</span>}
                              <time className="servers-message-time" dateTime={message.createdAt}>
                                {formatMessageTime(message.createdAt)}
                              </time>
                            </div>
                          )}

                          <div className="servers-message-bubble" tabIndex={0}>
                            {message.replyTo && (
                              <button
                                type="button"
                                className="servers-reply-preview"
                                onClick={() =>
                                  document.getElementById(`server-message-${message.replyTo?._id}`)
                                    ?.scrollIntoView({ behavior: "smooth", block: "center" })
                                }
                              >
                                <small>
                                  Replying to {message.replyTo.sender.displayName || message.replyTo.sender.username || "message"}
                                </small>
                                <span>{message.replyTo.isDeleted ? "This message was deleted." : message.replyTo.content}</span>
                              </button>
                            )}
                            {message.isDeleted ? (
                              <p className="servers-deleted-message">This message was deleted.</p>
                            ) : (
                              <p className="servers-message-text">
                                {renderMessageContent(message.content)}
                                {message.isEdited && <small className="servers-edited-indicator">(edited)</small>}
                              </p>
                            )}
                            {message.isPending && <span className="servers-message-pending">Sending...</span>}
                          {!message.isPending && !message.isDeleted && (
                            <div className="servers-message-toolbar">
                              <button
                                type="button"
                                aria-label="Reply to message"
                                title="Reply"
                                onClick={() => beginServerReply(message)}
                              >
                                <Reply aria-hidden="true" />
                              </button>
                              {isOwn && (
                                <>
                                  <button
                                    type="button"
                                    aria-label="Edit message"
                                    title="Edit"
                                    onClick={() => beginServerEdit(message)}
                                  >
                                    <Pencil aria-hidden="true" />
                                  </button>
                                  {deleteConfirmId === message._id ? (
                                    <>
                                      <button
                                        type="button"
                                        aria-label="Confirm delete message"
                                        title="Confirm delete"
                                        className="danger"
                                        onClick={() => void deleteServerMessage(message._id)}
                                      >
                                        <Check aria-hidden="true" />
                                      </button>
                                      <button
                                        type="button"
                                        aria-label="Cancel delete"
                                        title="Cancel"
                                        onClick={() => setDeleteConfirmId(null)}
                                      >
                                        <X aria-hidden="true" />
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      aria-label="Delete message"
                                      title="Delete"
                                      className="danger"
                                      onClick={() => setDeleteConfirmId(message._id)}
                                    >
                                      <Trash2 aria-hidden="true" />
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                          </div>
                        </div>
                      </div>
                    </Fragment>
                  );
                })}
              </div>
            </div>

            {!isAtBottom && (
              <ChatJumpButton
                className="servers-jump-latest"
                unseenCount={unseenCount}
                onClick={scrollToLatest}
              />
            )}
          </div>

          <ChatComposer
            className="servers-message-input"
            containerClass="servers-composer"
            wrapperClass="servers-input-wrapper"
            inputClass="servers-message-input"
            sendClass="servers-send-button"
            errorClass="servers-send-error"
            hintClass="servers-composer-hint"
            context={
              (replyingTo || editingMessageId) && (
              <div className="servers-composer-context">
                <div>
                  <strong>{editingMessageId ? "Editing message" : `Replying to ${replyingTo?.user.displayName ?? "message"}`}</strong>
                  <span>{editingMessageId ? editDraft : replyingTo?.content}</span>
                </div>
                <button
                  type="button"
                  aria-label={editingMessageId ? "Cancel edit" : "Cancel reply"}
                  onClick={() => {
                    if (editingMessageId) {
                      setEditingMessageId(null);
                      setEditDraft("");
                    } else {
                      setReplyingTo(null);
                    }
                  }}
                >
                  <X aria-hidden="true" />
                </button>
              </div>
              )
            }
            error={messageSendError}
            value={editingMessageId ? editDraft : serverMessageInput}
            placeholder={selectedServer ? `Message #${currentChannelName}` : "Message #general"}
            ariaLabel={`Message #${currentChannelName}`}
            sendLabel={editingMessageId ? "Save message edit" : "Send message"}
            disabled={editingMessageId ? !editDraft.trim() || isSavingMessage : !serverMessageInput.trim()}
            hint={!editingMessageId && serverMessageInput.length > 0 ? "Enter to send · Shift+Enter for a new line" : undefined}
            sendIcon={editingMessageId ? <Check aria-hidden="true" /> : <Send aria-hidden="true" />}
            inputRef={inputRef}
            onChange={(value) => {
              if (editingMessageId) setEditDraft(value);
              else setServerMessageInput(value);
              if (messageSendError) setMessageSendError(null);
            }}
            onSend={handleSendServerMessage}
          />
            </>
          )}
        </section>

        {servers.length > 0 && <aside className="servers-right-panel">
          <div className="servers-right-header">
            <div className="servers-user-status">
              <Users aria-hidden="true" />
              <span>ONLINE</span>
            </div>
            <strong>{onlineMembers.length}</strong>
          </div>

          <div className="servers-member-list">
            {(selectedServer?.members ?? []).map((member) => {
              const status = member.status ?? "offline";
              const initial = (member.displayName || member.username || "?").charAt(0).toUpperCase();

              return (
                <div key={member._id} className="servers-member-item">
                  <div className={`servers-member-avatar ${status}`}>
                    {member.avatar ? <img src={member.avatar} alt="" /> : initial}
                  </div>
                  <span>{member.displayName || member.username}</span>
                  <span className={`servers-member-dot ${status}`} aria-label={status} />
                </div>
              );
            })}
          </div>
        </aside>}
      </main>

      <AppMobileNav activePage="servers" />
    </div>
  );
}

export default Servers;

export function ExploreServers() {
  const { logout, user } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [servers, setServers] = useState<ServerItem[]>([]);
  const [hasCreatedServer, setHasCreatedServer] = useState(false);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joiningServerId, setJoiningServerId] = useState<string | null>(null);
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false);
  const [serverName, setServerName] = useState("");
  const [serverDescription, setServerDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [isCreatingServer, setIsCreatingServer] = useState(false);
  const [createServerError, setCreateServerError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadServers = async () => {
      try {
        const [publicResponse, joinedResponse, trashResponse] = await Promise.all([
          fetch("/api/servers/explore", { credentials: "include", signal: controller.signal }),
          fetch("/api/servers", { credentials: "include", signal: controller.signal }),
          fetch("/api/servers/trash", { credentials: "include", signal: controller.signal }),
        ]);
        const [data, joinedData, trashData] = await Promise.all([
          publicResponse.json().catch(() => null),
          joinedResponse.json().catch(() => null),
          trashResponse.json().catch(() => null),
        ]);
        if (!publicResponse.ok) {
          throw new Error(data?.message ?? "Failed to load public servers");
        }
        if (!joinedResponse.ok) {
          throw new Error(joinedData?.message ?? "Failed to load your servers");
        }
        if (!trashResponse.ok) {
          throw new Error(trashData?.message ?? "Failed to check your created servers");
        }
        if (!Array.isArray(data) || !Array.isArray(joinedData) || !Array.isArray(trashData?.servers)) {
          throw new Error("Unexpected public servers response");
        }

        setServers(data);
        setHasCreatedServer(
          [...joinedData, ...trashData.servers].some((server: ServerItem) => String(server.owner) === user?.id)
        );
        setLoadError(null);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Failed to load public servers:", error);
        setLoadError(error instanceof Error ? error.message : "Failed to load public servers");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void loadServers();
    return () => controller.abort();
  }, [user?.id]);

  const currentTheme = THEME_OPTIONS.find(({ value }) => value === theme) ?? THEME_OPTIONS[0];
  const query = search.trim().toLowerCase();
  const filteredServers = servers.filter((server) =>
    `${server.name} ${server.description ?? ""}`.toLowerCase().includes(query)
  );

  const handleSelectTheme = (value: ThemeValue) => {
    void setTheme(value);
    setIsThemeMenuOpen(false);
  };

  const handleJoinServer = async (serverId: string) => {
    setJoiningServerId(serverId);
    setJoinError(null);

    try {
      const response = await fetch(`/api/servers/${serverId}/join`, {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to join server");
      }

      navigate("/servers", { replace: true });
    } catch (error) {
      console.error("Failed to join server:", error);
      setJoinError(error instanceof Error ? error.message : "Failed to join server");
    } finally {
      setJoiningServerId(null);
    }
  };

  const handleCreateServer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsCreatingServer(true);
    setCreateServerError(null);

    try {
      const response = await fetch("/api/servers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: serverName.trim(),
          description: serverDescription.trim(),
          isPublic,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to create server");
      }

      navigate("/servers", { replace: true });
    } catch (error) {
      console.error("Failed to create server:", error);
      setCreateServerError(error instanceof Error ? error.message : "Failed to create server");
    } finally {
      setIsCreatingServer(false);
    }
  };

  return (
    <div className={`home-page servers-page${isSidebarCollapsed ? " sidebar-collapsed" : ""}`}>
      <AppSidebar
        activePage="servers"
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
        currentTheme={currentTheme}
        isThemeMenuOpen={isThemeMenuOpen}
        onToggleThemeMenu={() => setIsThemeMenuOpen((open) => !open)}
        onSelectTheme={handleSelectTheme}
        onLogout={logout}
      />
      <MobilePageHeader />

      <main className="servers-directory-page">
        <header className="servers-directory-header">
          <Link to="/servers" className="servers-directory-back">
            <ArrowLeft aria-hidden="true" />
            <span>Back to servers</span>
          </Link>
          <div>
            <h1>Explore servers</h1>
            <p>Find a public gaming community and start playing together.</p>
          </div>
          <label className="servers-directory-search">
            <Search aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search servers"
              aria-label="Search public servers"
            />
          </label>
        </header>

        <section className="servers-directory-create">
          {isLoading ? (
            <p role="status">Checking your server limit...</p>
          ) : loadError ? null : hasCreatedServer ? (
            <p>You’ve already created a server. You can still join other public servers.</p>
          ) : (
            <button
              type="button"
              className="servers-explore-button"
              aria-expanded={isCreateFormOpen}
              aria-controls="servers-create-form"
              onClick={() => {
                setIsCreateFormOpen((open) => !open);
                setCreateServerError(null);
              }}
            >
              {isCreateFormOpen ? "Cancel" : "Create a server"}
            </button>
          )}
        </section>

        {isCreateFormOpen && !hasCreatedServer && (
          <form id="servers-create-form" className="servers-create-form" onSubmit={(event) => void handleCreateServer(event)}>
            <label>
              Server name
              <input
                type="text"
                value={serverName}
                onChange={(event) => setServerName(event.target.value)}
                maxLength={50}
                required
              />
            </label>
            <label>
              Description <span>(optional)</span>
              <textarea
                value={serverDescription}
                onChange={(event) => setServerDescription(event.target.value)}
                maxLength={300}
                rows={3}
              />
            </label>
            <label className="servers-create-public">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(event) => setIsPublic(event.target.checked)}
              />
              List this server publicly so others can find it
            </label>
            {createServerError && <p className="servers-directory-error" role="alert">{createServerError}</p>}
            <button type="submit" className="servers-explore-button" disabled={isCreatingServer}>
              {isCreatingServer ? "Creating..." : "Create server"}
            </button>
          </form>
        )}

        {isLoading ? (
          <p className="servers-directory-state" role="status">Loading public servers...</p>
        ) : loadError ? (
          <p className="servers-directory-state error" role="alert">{loadError}</p>
        ) : filteredServers.length === 0 ? (
          <p className="servers-directory-state">
            {servers.length === 0 ? "No public servers are available yet." : "No servers match your search."}
          </p>
        ) : (
          <div className="servers-directory-grid">
            {filteredServers.map((server) => (
              <article className="servers-directory-card" key={server._id}>
                <div className="servers-directory-card-heading">
                  <div className="servers-directory-avatar">
                    {server.icon ? <img src={server.icon} alt="" /> : <Server aria-hidden="true" />}
                  </div>
                  <h2>{server.name}</h2>
                </div>
                <p className="servers-directory-description">
                  {server.description || "This server hasn't added a description yet."}
                </p>
                <div className="servers-directory-card-footer">
                  <span><Users aria-hidden="true" />{server.memberCount ?? 0} members</span>
                  <button
                    type="button"
                    onClick={() => void handleJoinServer(server._id)}
                    disabled={joiningServerId !== null}
                  >
                    {joiningServerId === server._id ? "Joining..." : "Join server"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {joinError && <p className="servers-directory-error" role="alert">{joinError}</p>}
      </main>
      <AppMobileNav activePage="servers" />
    </div>
  );
}