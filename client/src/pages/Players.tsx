import { Fragment, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useSocket } from "@/socket/SocketProvider";
import BrandLogo from "@/components/navigation/BrandLogo";
import MobilePageHeader from "@/components/navigation/MobilePageHeader";

import {
  ArrowDown,
  ArrowLeft,
  Check,
  Home as HomeIcon,
  LogOut,
  MessageSquare,
  Pencil,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  SendHorizonal,
  Server,
  Settings,
  Shield,
  Reply,
  Trash2,
  Users,
  X,
} from "lucide-react";

// Home.css owns the shared design tokens and the sidebar styles, so the
// sidebar here is guaranteed to match Home pixel for pixel.
import "./Home.css";
import "./Players.css";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ViewTab = "friends" | "find-players";
type ThemeValue = "neon-blue" | "light" | "dark" | "neon-red";

interface NavItem {
  to: string;
  label: string;
  icon: typeof HomeIcon;
}

interface ThemeOption {
  value: ThemeValue;
  label: string;
  color: string;
}

interface Friend {
  _id: string;
  username: string;
  displayName: string;
  avatar?: string;
  status?: "online" | "offline" | "idle" | "dnd" | "invisible";
  customStatus?: string;
}

interface ChatMessage {
  id: string;
  sender: "me" | "them";
  text: string;
  time: string;
  createdAt: string;
  isEdited: boolean;
  isDeleted: boolean;
  reactions: DirectMessageReaction[];
  replyTo?: {
    _id: string;
    content: string;
    isDeleted: boolean;
    sender: DirectMessageUser;
  } | null;
  isPending?: boolean;
  isFailed?: boolean;
}

interface DirectMessageUser {
  _id: string;
}

interface DirectMessageReaction {
  user: string | DirectMessageUser;
  emoji: string;
}

interface DirectMessage {
  _id: string;
  sender: string | DirectMessageUser;
  receiver: string | DirectMessageUser;
  content: string;
  createdAt: string;
  isEdited: boolean;
  isDeleted: boolean;
  reactions?: DirectMessageReaction[];
  replyTo?: {
    _id: string;
    content: string;
    isDeleted: boolean;
    sender: DirectMessageUser;
  } | null;
}

const REACTION_OPTIONS = ["👍", "❤️", "😂", "🎮"];

const getUserId = (user: string | DirectMessageUser) =>
  typeof user === "string" ? user : user._id;

const toChatMessage = (message: DirectMessage, currentUserId: string): ChatMessage => ({
  id: message._id,
  sender: getUserId(message.sender) === currentUserId ? "me" : "them",
  text: message.content,
  time: new Date(message.createdAt).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  }),
  createdAt: message.createdAt,
  isEdited: message.isEdited,
  isDeleted: message.isDeleted,
  reactions: message.reactions ?? [],
  replyTo: message.replyTo,
});

const getConversationUserId = (message: DirectMessage, currentUserId: string) => {
  const senderId = getUserId(message.sender);
  const receiverId = getUserId(message.receiver);
  return senderId === currentUserId ? receiverId : senderId;
};

const upsertChatMessage = (messages: ChatMessage[], nextMessage: ChatMessage) => {
  const existingIndex = messages.findIndex(({ id }) => id === nextMessage.id);
  if (existingIndex === -1) {
    return [...messages, nextMessage].sort(
      (first, second) => Date.parse(first.createdAt) - Date.parse(second.createdAt),
    );
  }

  return messages.map((message) => message.id === nextMessage.id ? nextMessage : message);
};

const GROUP_WINDOW_MS = 5 * 60 * 1000;
const NEAR_BOTTOM_PX = 150;
const URL_PATTERN = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]])/g;

const formatMessageTime = (date: string) =>
  new Date(date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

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

// One entry per emoji: how many people used it, who they are, and whether you did.
// In a DM there are only two people, so a reactor is either "You" or the friend.
const getReactionSummary = (message: ChatMessage, currentUserId?: string, friendName = "Friend") => {
  const summary = new Map<string, { count: number; reacted: boolean; names: string[] }>();

  message.reactions.forEach((reaction) => {
    const isMine = getUserId(reaction.user) === currentUserId;
    const entry = summary.get(reaction.emoji) ?? { count: 0, reacted: false, names: [] };
    entry.count += 1;
    entry.names.push(isMine ? "You" : friendName);
    if (isMine) entry.reacted = true;
    summary.set(reaction.emoji, entry);
  });

  return Array.from(summary, ([emoji, value]) => ({ emoji, ...value }));
};

// ---------------------------------------------------------------------------
// Static data (same nav + themes as Home)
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

const FRIEND_TABS: { id: ViewTab; label: string }[] = [
  { id: "friends", label: "Friends" },
  { id: "find-players", label: "Find Players" },
];

// ---------------------------------------------------------------------------
// Sidebar (identical markup to Home's sidebar)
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
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className={`home-nav-link${to === "/players" ? " active" : ""}`}>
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
            {THEMES.map(({ value, label, color }) => (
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

function MobileNav() {
  return (
    <nav className="home-mobile-nav" aria-label="Mobile navigation">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <Link key={to} to={to} className={to === "/players" ? "active" : undefined}>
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

function Players() {
  const { logout, user } = useAuth();
  const { theme, setTheme } = useTheme();
  const socket = useSocket();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ViewTab>("friends");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [chatMessages, setChatMessages] = useState<Record<string, ChatMessage[]>>({});
  const [loadedConversations, setLoadedConversations] = useState<string[]>([]);
  const [reactingMessageIds, setReactingMessageIds] = useState<string[]>([]);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isSavingMessage, setIsSavingMessage] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [chatError, setChatError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [unseenCount, setUnseenCount] = useState(0);
  // On narrow screens the page shows either the friends list or one chat (like WhatsApp).
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);

  const messageListRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const isAtBottomRef = useRef(true);
  const initialScrollRef = useRef<string | null>(null);
  const previousCountRef = useRef(0);

  const currentTheme = THEMES.find(({ value }) => value === theme) ?? THEMES[0];

  useEffect(() => {
    const loadFriends = async () => {
      try {
        const response = await fetch("/api/friends", { credentials: "include" });

        if (!response.ok) {
          throw new Error("Failed to fetch friends");
        }

        const data: Friend[] = await response.json();
        setFriends(data);
        // On phones, start on the friends list instead of silently opening the first chat.
        const isNarrow = window.matchMedia("(max-width: 900px)").matches;
        if (data.length > 0 && !isNarrow) {
          setSelectedFriendId((current) => current ?? data[0]._id);
        }
      } catch (error) {
        console.error("Failed to load friends:", error);
      } finally {
        setIsLoading(false);
      }
    };

    void loadFriends();
  }, []);

  // Escape goes back to the friends list on narrow screens.
  useEffect(() => {
    if (!isMobileChatOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMobileChatOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileChatOpen]);

  const selectedFriend = friends.find((friend) => friend._id === selectedFriendId) ?? null;

  useEffect(() => {
    if (!selectedFriendId || !user) return;

    const abortController = new AbortController();
    setLoadError(null);

    const loadConversation = async () => {
      try {
        const response = await fetch(
          `/api/direct-messages/conversation/${selectedFriendId}?page=1&limit=50`,
          { credentials: "include", signal: abortController.signal },
        );
        const data: { messages: DirectMessage[]; message?: string } = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load conversation");
        }

        setChatMessages((current) => {
          const loadedMessages = data.messages.map((message) =>
            toChatMessage(message, user.id),
          );
          const loadedIds = new Set(loadedMessages.map(({ id }) => id));
          const messagesReceivedWhileLoading = (current[selectedFriendId] ?? [])
            .filter(({ id }) => !loadedIds.has(id));

          return {
            ...current,
            [selectedFriendId]: [...loadedMessages, ...messagesReceivedWhileLoading].sort(
              (first, second) => Date.parse(first.createdAt) - Date.parse(second.createdAt),
            ),
          };
        });
        setLoadedConversations((current) =>
          current.includes(selectedFriendId) ? current : [...current, selectedFriendId],
        );
      } catch (error) {
        if (!abortController.signal.aborted) {
          console.error("Failed to load direct messages:", error);
          setLoadError(error instanceof Error ? error.message : "Failed to load conversation");
          setLoadedConversations((current) =>
            current.includes(selectedFriendId) ? current : [...current, selectedFriendId],
          );
        }
      }
    };

    void loadConversation();
    return () => abortController.abort();
  }, [selectedFriendId, user, reloadKey]);

  useEffect(() => {
    if (!user) return;

    const handleDirectMessage = (message: DirectMessage) => {
      const conversationUserId = getConversationUserId(message, user.id);
      const chatMessage = toChatMessage(message, user.id);

      setChatMessages((current) => {
        const conversation = current[conversationUserId] ?? [];
        // If the server's copy of my own message arrives before the send finishes,
        // drop the "sending" placeholder so it doesn't show twice.
        const withoutPlaceholder =
          chatMessage.sender === "me"
            ? conversation.filter((item) => !(item.isPending && item.text === chatMessage.text))
            : conversation;

        return {
          ...current,
          [conversationUserId]: upsertChatMessage(withoutPlaceholder, chatMessage),
        };
      });
    };

    const handleDirectMessageUpdate = (message: DirectMessage) => {
      const conversationUserId = getConversationUserId(message, user.id);
      const chatMessage = toChatMessage(message, user.id);

      setChatMessages((current) => {
        const conversation = current[conversationUserId];
        if (!conversation?.some(({ id }) => id === message._id)) return current;

        return {
          ...current,
          [conversationUserId]: upsertChatMessage(conversation, chatMessage),
        };
      });
    };

    socket.on("direct:message", handleDirectMessage);
    socket.on("direct:message:updated", handleDirectMessageUpdate);
    socket.on("direct:message:deleted", handleDirectMessageUpdate);
    socket.on("direct:message:reaction", handleDirectMessageUpdate);

    return () => {
      socket.off("direct:message", handleDirectMessage);
      socket.off("direct:message:updated", handleDirectMessageUpdate);
      socket.off("direct:message:deleted", handleDirectMessageUpdate);
      socket.off("direct:message:reaction", handleDirectMessageUpdate);
    };
  }, [socket, user]);

  // Sends one message. The placeholder (tempId) is swapped for the real message on
  // success, or marked "not sent" so it can be retried.
  const deliverMessage = async (
    friendId: string,
    content: string,
    tempId: string,
    replyToId: string | null = null,
  ) => {
    try {
      const response = await fetch("/api/direct-messages", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiverId: friendId,
          content,
          replyTo: replyToId,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to send message");
      }

      const chatMessage = toChatMessage(data.directMessage, user?.id ?? "");
      setChatMessages((current) => ({
        ...current,
        [friendId]: upsertChatMessage(
          (current[friendId] ?? []).filter(({ id }) => id !== tempId),
          chatMessage,
        ),
      }));
    } catch (error) {
      console.error("Failed to send direct message:", error);
      setChatMessages((current) => ({
        ...current,
        [friendId]: (current[friendId] ?? []).map((message) =>
          message.id === tempId ? { ...message, isPending: false, isFailed: true } : message,
        ),
      }));
    }
  };

  const sendMessage = () => {
    const content = draft.trim();
    if (editingMessageId) {
      void saveEditedMessage();
      return;
    }
    if (!selectedFriend || !content || !user || isSavingMessage) return;

    const friendId = selectedFriend._id;
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const createdAt = new Date().toISOString();

    const placeholder: ChatMessage = {
      id: tempId,
      sender: "me",
      text: content,
      time: formatMessageTime(createdAt),
      createdAt,
      isEdited: false,
      isDeleted: false,
      reactions: [],
      replyTo: replyingTo ? {
        _id: replyingTo.id,
        content: replyingTo.isDeleted ? "This message was deleted." : replyingTo.text,
        isDeleted: replyingTo.isDeleted,
        sender: { _id: replyingTo.sender === "me" ? user.id : selectedFriend._id },
      } : null,
      isPending: true,
    };

    setChatMessages((current) => ({
      ...current,
      [friendId]: [...(current[friendId] ?? []), placeholder],
    }));
    setDraft("");
    setReplyingTo(null);
    setChatError(null);

    void deliverMessage(friendId, content, tempId, replyingTo?.id ?? null);
  };

  const beginReply = (message: ChatMessage) => {
    setReplyingTo(message);
    setEditingMessageId(null);
    setDraft("");
    inputRef.current?.focus();
  };

  const beginEdit = (message: ChatMessage) => {
    setEditingMessageId(message.id);
    setEditDraft(message.text);
    setReplyingTo(null);
    setDeleteConfirmId(null);
    inputRef.current?.focus();
  };

  const cancelEdit = () => {
    setEditingMessageId(null);
    setEditDraft("");
  };

  const saveEditedMessage = async () => {
    const content = editDraft.trim();
    if (!editingMessageId || !content || isSavingMessage || !user) return;

    setIsSavingMessage(true);
    setChatError(null);
    try {
      const response = await fetch(`/api/direct-messages/${editingMessageId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data: { directMessage?: DirectMessage; message?: string } = await response.json();
      if (!response.ok || !data.directMessage) {
        throw new Error(data.message || "Failed to edit message");
      }

      const updatedMessage = toChatMessage(data.directMessage, user.id);
      const conversationUserId = getConversationUserId(data.directMessage, user.id);
      setChatMessages((current) => ({
        ...current,
        [conversationUserId]: upsertChatMessage(current[conversationUserId] ?? [], updatedMessage),
      }));
      cancelEdit();
    } catch (error) {
      console.error("Failed to edit direct message:", error);
      setChatError(error instanceof Error ? error.message : "Failed to edit message");
    } finally {
      setIsSavingMessage(false);
    }
  };

  const deleteMessage = async (messageId: string) => {
    if (!user) return;
    setChatError(null);
    try {
      const response = await fetch(`/api/direct-messages/${messageId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data: { directMessage?: DirectMessage; message?: string } = await response.json();
      if (!response.ok || !data.directMessage) {
        throw new Error(data.message || "Failed to delete message");
      }

      const updatedMessage = toChatMessage(data.directMessage, user.id);
      const conversationUserId = getConversationUserId(data.directMessage, user.id);
      setChatMessages((current) => ({
        ...current,
        [conversationUserId]: upsertChatMessage(current[conversationUserId] ?? [], updatedMessage),
      }));
      setDeleteConfirmId(null);
      if (editingMessageId === messageId) cancelEdit();
      if (replyingTo?.id === messageId) setReplyingTo(null);
    } catch (error) {
      console.error("Failed to delete direct message:", error);
      setChatError(error instanceof Error ? error.message : "Failed to delete message");
    }
  };

  const retryMessage = (friendId: string, message: ChatMessage) => {
    setChatError(null);
    setChatMessages((current) => ({
      ...current,
      [friendId]: (current[friendId] ?? []).map((item) =>
        item.id === message.id ? { ...item, isPending: true, isFailed: false } : item,
      ),
    }));

    void deliverMessage(friendId, message.text, message.id, message.replyTo?._id ?? null);
  };

  const discardMessage = (friendId: string, messageId: string) => {
    setChatMessages((current) => ({
      ...current,
      [friendId]: (current[friendId] ?? []).filter(({ id }) => id !== messageId),
    }));
  };

  const toggleMessageReaction = async (messageId: string, emoji: string) => {
    if (!user || !selectedFriend || reactingMessageIds.includes(messageId)) return;

    const friendId = selectedFriend._id;
    const originalReactions = (chatMessages[friendId] ?? []).find(({ id }) => id === messageId)?.reactions ?? [];

    setReactingMessageIds((current) => [...current, messageId]);
    setChatError(null);

    // Show the change instantly; it is corrected below if the server disagrees.
    setChatMessages((current) => ({
      ...current,
      [friendId]: (current[friendId] ?? []).map((message) => {
        if (message.id !== messageId) return message;

        const hasReacted = message.reactions.some(
          (reaction) => reaction.emoji === emoji && getUserId(reaction.user) === user.id,
        );

        return {
          ...message,
          reactions: hasReacted
            ? message.reactions.filter(
                (reaction) => !(reaction.emoji === emoji && getUserId(reaction.user) === user.id),
              )
            : [...message.reactions, { user: user.id, emoji }],
        };
      }),
    }));

    try {
      const response = await fetch(`/api/direct-messages/${messageId}/reaction`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emoji }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update reaction");
      }

      const chatMessage = toChatMessage(data.directMessage, user.id);
      const conversationUserId = getConversationUserId(data.directMessage, user.id);
      setChatMessages((current) => ({
        ...current,
        [conversationUserId]: upsertChatMessage(
          current[conversationUserId] ?? [],
          chatMessage,
        ),
      }));
    } catch (error) {
      console.error("Failed to update direct message reaction:", error);
      // Put back only this message's reactions, leaving everything else alone.
      setChatMessages((current) => ({
        ...current,
        [friendId]: (current[friendId] ?? []).map((message) =>
          message.id === messageId ? { ...message, reactions: originalReactions } : message,
        ),
      }));
      setChatError(error instanceof Error ? error.message : "Failed to update reaction");
    } finally {
      setReactingMessageIds((current) =>
        current.filter((id) => id !== messageId),
      );
    }
  };

  const currentMessages = selectedFriend ? chatMessages[selectedFriend._id] ?? [] : [];
  const isConversationLoaded = !!selectedFriend && loadedConversations.includes(selectedFriend._id);
  const friendName = selectedFriend ? selectedFriend.displayName || selectedFriend.username : "";
  const friendInitial = friendName.charAt(0).toUpperCase();

  const handleMessageScroll = () => {
    const container = messageListRef.current;
    if (!container) return;

    const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < NEAR_BOTTOM_PX;
    isAtBottomRef.current = nearBottom;
    setIsAtBottom(nearBottom);
    if (nearBottom) setUnseenCount(0);
  };

  const scrollToLatest = () => {
    messageListRef.current?.scrollTo({ top: messageListRef.current.scrollHeight, behavior: "smooth" });
    setUnseenCount(0);
  };

  // Jump to the newest message when a conversation opens, then follow new messages
  // only if you're already at the bottom (or you sent them yourself).
  useEffect(() => {
    const container = messageListRef.current;
    if (!container || !selectedFriendId || !isConversationLoaded) return;

    if (initialScrollRef.current !== selectedFriendId) {
      initialScrollRef.current = selectedFriendId;
      previousCountRef.current = currentMessages.length;
      container.scrollTo({ top: container.scrollHeight, behavior: "auto" });
      isAtBottomRef.current = true;
      setIsAtBottom(true);
      setUnseenCount(0);
      return;
    }

    const added = currentMessages.length - previousCountRef.current;
    previousCountRef.current = currentMessages.length;
    if (added <= 0) return;

    const lastMessage = currentMessages[currentMessages.length - 1];
    if (lastMessage.sender === "me" || isAtBottomRef.current) {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
      setUnseenCount(0);
    } else {
      setUnseenCount((count) => count + added);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentMessages.length, isConversationLoaded, selectedFriendId]);

  // Grow the composer with the text (up to a limit) instead of scrolling sideways.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
  }, [draft]);

  const selectTheme = async (value: ThemeValue) => {
    try {
      await setTheme(value);
      setIsThemeMenuOpen(false);
    } catch (error) {
      console.error("Failed to change theme:", error);
    }
  };

  return (
    <div className={`home-page players-page${isSidebarCollapsed ? " sidebar-collapsed" : ""}`}>
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
        currentTheme={currentTheme}
        isThemeMenuOpen={isThemeMenuOpen}
        onToggleThemeMenu={() => setIsThemeMenuOpen((open) => !open)}
        onSelectTheme={(value) => void selectTheme(value)}
        onLogout={logout}
      />

      <MobilePageHeader />

      <main className="players-main">
        <header className="players-topbar">
          <div className="players-tab-switcher" role="tablist" aria-label="Players sections">
            {FRIEND_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`players-tab${activeTab === tab.id ? " active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button type="button" className="players-tools-button" aria-label="Search players">
            <Search aria-hidden="true" />
          </button>
        </header>

        {activeTab === "friends" ? (
          <div className={`players-content${isMobileChatOpen ? " mobile-chat-open" : ""}`}>
            <aside className="players-friends-panel">
              <div className="players-friends-header">
                <span>Friends</span>
                <strong>{friends.length}</strong>
              </div>

              {isLoading ? (
                <div className="players-empty-state">Loading friends...</div>
              ) : friends.length === 0 ? (
                <div className="players-empty-state">No friends yet</div>
              ) : (
                <div className="players-friend-list">
                  {friends.map((friend) => {
                    const isSelected = friend._id === selectedFriendId;
                    const status = friend.status ?? "offline";
                    const initial = (friend.displayName || friend.username || "?").charAt(0).toUpperCase();

                    return (
                      <button
                        key={friend._id}
                        type="button"
                        className={`players-friend-item${isSelected ? " active" : ""}`}
                        onClick={() => {
                          setSelectedFriendId(friend._id);
                          setIsMobileChatOpen(true);
                          setChatError(null);
                          setReplyingTo(null);
                          setEditingMessageId(null);
                          setEditDraft("");
                          setDeleteConfirmId(null);
                        }}
                      >
                        <div className={`players-friend-avatar ${status}`}>
                          {friend.avatar ? <img src={friend.avatar} alt="" /> : initial}
                        </div>
                        <div className="players-friend-meta">
                          <strong>{friend.displayName || friend.username}</strong>
                          <span>{friend.customStatus || (status === "online" ? "online" : "offline")}</span>
                        </div>
                        <span className={`players-friend-status ${status}`} aria-label={status} />
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            <section className="players-chat-panel">
              {selectedFriend ? (
                <>
                  <div className="players-chat-header">
                    <div className="players-chat-user">
                      <button
                        type="button"
                        className="players-chat-back"
                        aria-label="Back to friends"
                        onClick={() => setIsMobileChatOpen(false)}
                      >
                        <ArrowLeft aria-hidden="true" />
                      </button>
                      <div className={`players-friend-avatar ${selectedFriend.status ?? "offline"}`}>
                        {selectedFriend.avatar ? (
                          <img src={selectedFriend.avatar} alt="" />
                        ) : (
                          (selectedFriend.displayName || selectedFriend.username).charAt(0).toUpperCase()
                        )}
                      </div>
                      <div>
                        <h3>{selectedFriend.displayName || selectedFriend.username}</h3>
                        <span>
                          {selectedFriend.customStatus || (selectedFriend.status === "online" ? "online" : "offline")}
                        </span>
                      </div>
                    </div>
                    <button type="button" className="players-dm-button">
                      <MessageSquare aria-hidden="true" />
                      DM
                    </button>
                  </div>

                  <div className="players-messages-wrap">
                    <div
                      className="players-message-list"
                      ref={messageListRef}
                      onScroll={handleMessageScroll}
                      role="log"
                      aria-live="polite"
                      aria-relevant="additions"
                      aria-label={`Conversation with ${friendName}`}
                    >
                      <div className="players-messages">
                        {!isConversationLoaded && (
                          <div className="players-skeleton-list" aria-hidden="true">
                            {[62, 38, 74, 48, 56].map((width, index) => (
                              <div key={index} className={`players-skeleton-row${index % 2 ? " own" : ""}`}>
                                <span className="players-skeleton-avatar" />
                                <span className="players-skeleton-bubble" style={{ width: `${width}%` }} />
                              </div>
                            ))}
                          </div>
                        )}

                        {isConversationLoaded && loadError && currentMessages.length === 0 && (
                          <div className="players-chat-state" role="alert">
                            <p>{loadError}</p>
                            <button
                              type="button"
                              onClick={() => {
                                setLoadedConversations((current) => current.filter((id) => id !== selectedFriend._id));
                                setReloadKey((key) => key + 1);
                              }}
                            >
                              Try again
                            </button>
                          </div>
                        )}

                        {isConversationLoaded && !loadError && currentMessages.length === 0 && (
                          <div className="players-chat-state">
                            <MessageSquare aria-hidden="true" />
                            <h3>{friendName}</h3>
                            <p>No messages yet. Say hello!</p>
                          </div>
                        )}

                        {isConversationLoaded && loadError && currentMessages.length > 0 && (
                          <p className="players-load-warning" role="alert">
                            Couldn't refresh this conversation.
                            <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
                              Retry
                            </button>
                          </p>
                        )}

                        {isConversationLoaded && currentMessages.map((message, index) => {
                          const previousMessage = currentMessages[index - 1];
                          const createdAt = new Date(message.createdAt);
                          const startsDay = !previousMessage || !isSameDay(new Date(previousMessage.createdAt), createdAt);
                          const startsGroup =
                            startsDay ||
                            previousMessage.sender !== message.sender ||
                            createdAt.getTime() - new Date(previousMessage.createdAt).getTime() > GROUP_WINDOW_MS;

                          const isMe = message.sender === "me";
                          const canReact = !message.isDeleted && !message.isPending && !message.isFailed;
                          const reactionSummary = message.isDeleted ? [] : getReactionSummary(message, user?.id, friendName);

                          const rowClass = [
                            "players-message",
                            isMe ? "own" : "",
                            startsGroup ? "starts-group" : "",
                            message.isPending ? "pending" : "",
                            message.isFailed ? "failed" : "",
                          ]
                            .filter(Boolean)
                            .join(" ");

                          return (
                            <Fragment key={message.id}>
                              {startsDay && (
                                <div className="players-day-divider" role="separator">
                                  <span>{formatDayLabel(message.createdAt)}</span>
                                </div>
                              )}

                              <div id={`dm-message-${message.id}`} className={rowClass}>
                                {!isMe &&
                                  (startsGroup ? (
                                    <div className="players-message-avatar" aria-hidden="true">
                                      {selectedFriend.avatar ? <img src={selectedFriend.avatar} alt="" /> : friendInitial}
                                    </div>
                                  ) : (
                                    <div className="players-message-avatar-spacer" aria-hidden="true" />
                                  ))}

                                <div className="players-message-content">
                                  {canReact && (
                                    <div className={`players-message-toolbar${startsGroup ? " grouped" : ""}`}>
                                      <button
                                        type="button"
                                        aria-label="Reply to message"
                                        title="Reply"
                                        onClick={() => beginReply(message)}
                                      >
                                        <Reply aria-hidden="true" />
                                      </button>
                                      {isMe && (
                                        <>
                                          <button
                                            type="button"
                                            aria-label="Edit message"
                                            title="Edit"
                                            onClick={() => beginEdit(message)}
                                          >
                                            <Pencil aria-hidden="true" />
                                          </button>
                                          {deleteConfirmId === message.id ? (
                                            <>
                                              <button
                                                type="button"
                                                aria-label="Confirm delete message"
                                                title="Confirm delete"
                                                className="danger"
                                                onClick={() => void deleteMessage(message.id)}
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
                                              onClick={() => setDeleteConfirmId(message.id)}
                                            >
                                              <Trash2 aria-hidden="true" />
                                            </button>
                                          )}
                                        </>
                                      )}
                                      <span className="players-toolbar-divider" />
                                      {REACTION_OPTIONS.map((emoji) => {
                                        const reacted = reactionSummary.some((item) => item.emoji === emoji && item.reacted);

                                        return (
                                          <button
                                            key={emoji}
                                            type="button"
                                            className={`players-toolbar-emoji${reacted ? " active" : ""}`}
                                            aria-label={`${reacted ? "Remove" : "Add"} ${emoji} reaction`}
                                            aria-pressed={reacted}
                                            onClick={() => void toggleMessageReaction(message.id, emoji)}
                                          >
                                            {emoji}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}
                                  {startsGroup && (
                                    <div className="players-message-header">
                                      <time className="players-message-time" dateTime={message.createdAt}>
                                        {message.time}
                                      </time>
                                    </div>
                                  )}

                                  <div className="players-message-bubble" tabIndex={0}>
                                    {message.replyTo && (
                                      <button
                                        type="button"
                                        className="players-reply-preview"
                                        onClick={() =>
                                          document.getElementById(`dm-message-${message.replyTo?._id}`)
                                            ?.scrollIntoView({ behavior: "smooth", block: "center" })
                                        }
                                      >
                                        <small>Replying to message</small>
                                        <span>{message.replyTo.isDeleted ? "This message was deleted." : message.replyTo.content}</span>
                                      </button>
                                    )}
                                    {message.isDeleted ? (
                                      <p className="players-deleted-message">This message was deleted.</p>
                                    ) : (
                                      <p className="players-message-text">
                                        {renderMessageContent(message.text)}
                                        {message.isEdited && <small className="players-edited-indicator">(edited)</small>}
                                      </p>
                                    )}

                                  </div>

                                  {reactionSummary.length > 0 && (
                                    <div className="players-message-reactions">
                                      {reactionSummary.map(({ emoji, count, reacted, names }) => (
                                        <button
                                          key={emoji}
                                          type="button"
                                          className={`players-reaction-button${reacted ? " active" : ""}`}
                                          title={names.join(", ")}
                                          aria-pressed={reacted}
                                          aria-label={`${emoji} ${count}`}
                                          disabled={message.isPending}
                                          onClick={() => void toggleMessageReaction(message.id, emoji)}
                                        >
                                          <span aria-hidden="true">{emoji}</span>
                                          <span>{count}</span>
                                        </button>
                                      ))}
                                    </div>
                                  )}

                                  {message.isFailed && (
                                    <div className="players-send-failed" role="alert">
                                      <span>Not sent.</span>
                                      <button type="button" onClick={() => retryMessage(selectedFriend._id, message)}>
                                        Retry
                                      </button>
                                      <button type="button" onClick={() => discardMessage(selectedFriend._id, message.id)}>
                                        Remove
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </Fragment>
                          );
                        })}
                      </div>
                    </div>

                    {!isAtBottom && (
                      <button type="button" className="players-jump-latest" onClick={scrollToLatest}>
                        <ArrowDown aria-hidden="true" />
                        {unseenCount > 0 ? `${unseenCount} new ${unseenCount === 1 ? "message" : "messages"}` : "Jump to latest"}
                      </button>
                    )}
                  </div>

                  <div className="players-composer">
                    {(replyingTo || editingMessageId) && (
                      <div className="players-composer-context">
                        <div>
                          <strong>{editingMessageId ? "Editing message" : "Replying to message"}</strong>
                          <span>{editingMessageId ? editDraft : replyingTo?.text}</span>
                        </div>
                        <button
                          type="button"
                          aria-label={editingMessageId ? "Cancel edit" : "Cancel reply"}
                          onClick={() => {
                            if (editingMessageId) cancelEdit();
                            else setReplyingTo(null);
                          }}
                        >
                          <X aria-hidden="true" />
                        </button>
                      </div>
                    )}
                    {chatError && (
                      <p className="players-send-error" role="alert">
                        {chatError}
                      </p>
                    )}
                    <div className="players-input-wrapper">
                      <textarea
                        ref={inputRef}
                        rows={1}
                        className="players-message-input"
                        value={editingMessageId ? editDraft : draft}
                        placeholder={`Message ${friendName}`}
                        aria-label={`Message ${friendName}`}
                        onChange={(event) => {
                          if (editingMessageId) setEditDraft(event.target.value);
                          else setDraft(event.target.value);
                          if (chatError) setChatError(null);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                            event.preventDefault();
                            sendMessage();
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="players-send-button"
                        onClick={sendMessage}
                        aria-label={editingMessageId ? "Save message edit" : "Send direct message"}
                        disabled={editingMessageId ? !editDraft.trim() || isSavingMessage : !draft.trim()}
                      >
                        {editingMessageId ? <Check aria-hidden="true" /> : <SendHorizonal aria-hidden="true" />}
                      </button>
                    </div>
                    {!editingMessageId && draft.length > 0 && (
                      <p className="players-composer-hint">Enter to send · Shift+Enter for a new line</p>
                    )}
                  </div>
                </>
              ) : (
                <div className="players-empty-chat">Select a friend to start a DM.</div>
              )}
            </section>
          </div>
        ) : (
          <div className="players-placeholder">
            <Users aria-hidden="true" />
            <h3>Find Players</h3>
            <p>This section is coming soon.</p>
          </div>
        )}
      </main>

      <MobileNav />
    </div>
  );
}

export default Players;