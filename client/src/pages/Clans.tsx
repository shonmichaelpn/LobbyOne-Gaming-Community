import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { useClan } from "@/context/ClanContext";
import { useTheme } from "@/context/ThemeContext";
import { useSocket } from "@/socket/SocketProvider";

import {
  Home as HomeIcon,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Server,
  Settings,
  Shield,
  Users,
  MessageSquare,
  Calendar,
  Mail,
  Hash,
  Send,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Check,
  UserPlus,
  X,
} from "lucide-react";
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
  { id: "events", label: "Events", icon: Calendar },
  { id: "invites", label: "Invites", icon: Mail },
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

const formatMessageTime = (date: string) => {
  return new Date(date).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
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
    <aside className="clans-main-sidebar">
      <div className="clans-logo-row">
        <Link to="/home" className="clans-logo">
          <span className="clans-logo-mark" />
          <span className="clans-logo-text">LOBBY<span>ONE</span></span>
        </Link>
        <button
          className="clans-sidebar-toggle"
          type="button"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={onToggleCollapse}
        >
          {isCollapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
        </button>
      </div>

      <nav className="clans-main-navigation">
        <Link to="/home" className="clans-nav-link">
          <HomeIcon aria-hidden="true" />
          <span className="clans-nav-label">Home</span>
        </Link>
        <Link to="/servers" className="clans-nav-link">
          <Server aria-hidden="true" />
          <span className="clans-nav-label">Servers</span>
        </Link>
        <Link to="/clans" className="clans-nav-link active">
          <Shield aria-hidden="true" />
          <span className="clans-nav-label">Clans</span>
        </Link>
        <Link to="/players" className="clans-nav-link">
          <Users aria-hidden="true" />
          <span className="clans-nav-label">Players</span>
        </Link>
      </nav>

      <div className="clans-sidebar-bottom">
        <ThemeControl
          currentTheme={currentTheme}
          isOpen={isThemeMenuOpen}
          onToggle={onToggleThemeMenu}
          onSelect={onSelectTheme}
        />

        <Link to="/settings" className="clans-nav-link">
          <Settings aria-hidden="true" />
          <span className="clans-nav-label">Settings</span>
        </Link>
        <button className="clans-logout" type="button" onClick={onLogout}>
          <LogOut aria-hidden="true" />
          <span className="clans-nav-label">Logout</span>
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
    <div className="clans-theme-control">
      <button
        className="clans-nav-link clans-theme-trigger"
        type="button"
        aria-expanded={isOpen}
        aria-controls="clans-theme-menu"
        onClick={onToggle}
      >
        <span className="clans-theme-icon" aria-hidden="true">🎨</span>
        <span className="clans-nav-label">Appearance</span>
        <span className="clans-theme-current">{currentTheme.label}</span>
      </button>
      <div className={`clans-theme-popover${isOpen ? " open" : ""}`} id="clans-theme-menu" role="menu" aria-label="Choose theme">
        <span className="clans-theme-menu-title">Choose theme</span>
        {THEMES.map(({ value, label, color }) => (
          <button
            key={value}
            type="button"
            role="menuitemradio"
            className={`clans-theme-option${currentTheme.value === value ? " active" : ""}`}
            style={{ "--theme-option-color": color } as React.CSSProperties}
            aria-checked={currentTheme.value === value}
            onClick={() => onSelect(value)}
          >
            <span className="clans-theme-swatch" />
            <span>{label}</span>
            {currentTheme.value === value && <span className="clans-theme-check" aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

interface ClansLeftSidebarProps {
  activeSection: ClanSection;
  onSelectSection: (section: ClanSection) => void;
}

function ClansLeftSidebar({ activeSection, onSelectSection }: ClansLeftSidebarProps) {
  const [activeChannel, setActiveChannel] = useState("general");
  const { clan } = useClan();
  const [clanStats, setClanStats] = useState<{ clanId: string; memberCount: number } | null>(null);

  useEffect(() => {
    if (!clan) return;

    const controller = new AbortController();
    const loadClanInfo = async () => {
      try {
        const response = await fetch(`/api/clans/${clan._id}`, {
          credentials: "include",
          signal: controller.signal,
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message ?? "Failed to load clan details");
        }

        setClanStats({ clanId: clan._id, memberCount: data.memberCount });
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load clan details:", error);
        }
      }
    };

    void loadClanInfo();
    return () => controller.abort();
  }, [clan]);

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
        {LEFT_NAV_ITEMS.map((item) => (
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
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [replyingToMessage, setReplyingToMessage] = useState<ClanMessage | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const previousMessageCount = useRef(messages.length);
  const hasInitiallyScrolled = useRef(false);

  useEffect(() => {
    if (messages.length > previousMessageCount.current) {
      const addedMessages = messages.length - previousMessageCount.current;
      if (addedMessages === 1) {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }
    previousMessageCount.current = messages.length;
  }, [messages]);

  useEffect(() => {
    if (messages.length > 0 && !hasInitiallyScrolled.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
      hasInitiallyScrolled.current = true;
      return;
    }

    if (messages.length > 0) {
      const container = messagesContainerRef.current;
      if (!container) return;

      const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
      if (distanceFromBottom < 150) {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [messages]);

  const getReactionCount = (message: ClanMessage, emoji: string) => {
    return message.reactions?.filter((reaction) => reaction.emoji === emoji).length ?? 0;
  };

  const hasUserReacted = (message: ClanMessage, emoji: string) => {
    if (!user) return false;
    return message.reactions?.some((reaction) => reaction.user._id === user.id && reaction.emoji === emoji) ?? false;
  };

  useEffect(() => {
    if (!user || !clan) return;

    const controller = new AbortController();
    const loadMessages = async () => {
      try {
        const response = await fetch(`/api/clan-messages/${clan._id}?page=1&limit=50`, {
          credentials: "include",
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        setMessages(data.messages);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load clan messages:", error);
        }
      }
    };

    void loadMessages();
    return () => controller.abort();
  }, [user, clan]);

  useEffect(() => {
    const handleClanMessage = (newMessage: ClanMessage) => {
      console.log("📨 New clan message:", newMessage);
      setMessages((currentMessages) => {
        const alreadyExists = currentMessages.some((message) => message._id === newMessage._id);
        if (alreadyExists) return currentMessages;
        return [...currentMessages, newMessage];
      });
    };

    const handleClanMessageUpdated = (updatedMessage: ClanMessage) => {
      console.log("✏️ Clan message updated:", updatedMessage);
      setMessages((currentMessages) =>
        currentMessages.map((message) => (message._id === updatedMessage._id ? updatedMessage : message))
      );
    };

    const handleClanMessageDeleted = (deletedMessage: ClanMessage) => {
      console.log("🗑️ Clan message deleted:", deletedMessage);
      setMessages((currentMessages) =>
        currentMessages.map((message) => (message._id === deletedMessage._id ? deletedMessage : message))
      );
    };

    const handleClanMessageReaction = (updatedMessage: ClanMessage) => {
      console.log("❤️ Clan message reaction updated:", updatedMessage);
      setMessages((currentMessages) =>
        currentMessages.map((message) => (message._id === updatedMessage._id ? updatedMessage : message))
      );
    };

    socket.on("clan:message", handleClanMessage);
    socket.on("clan:message:updated", handleClanMessageUpdated);
    socket.on("clan:message:deleted", handleClanMessageDeleted);
    socket.on("clan:message:reaction", handleClanMessageReaction);

    return () => {
      socket.off("clan:message", handleClanMessage);
      socket.off("clan:message:updated", handleClanMessageUpdated);
      socket.off("clan:message:deleted", handleClanMessageDeleted);
      socket.off("clan:message:reaction", handleClanMessageReaction);
    };
  }, [socket]);

  const handleSendMessage = () => {
    const trimmedMessage = messageInput.trim();
    if (!trimmedMessage || !clan) return;
    if (!socket.connected) {
      console.error("❌ Socket is not connected");
      return;
    }

    socket.emit("clan:message", {
      clanId: clan._id,
      content: trimmedMessage,
      replyTo: replyingToMessage?._id ?? null,
    });

    setMessageInput("");
    setReplyingToMessage(null);
  };

  const handleReplyMessage = (msg: ClanMessage) => {
    if (msg.isDeleted) return;
    setReplyingToMessage(msg);
    setTimeout(() => {
      document.getElementById("clan-message-input")?.focus();
    }, 0);
  };

  const handleCancelReply = () => {
    setReplyingToMessage(null);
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
      console.log("✏️ Message edited:", data.clanMessage);
      setEditingMessageId(null);
      setEditingContent("");
    } catch (error) {
      console.error("❌ Failed to edit message:", error);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      const response = await fetch(`/api/clan-messages/${messageId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      console.log("🗑️ Message deleted:", data.clanMessage);
    } catch (error) {
      console.error("❌ Failed to delete message:", error);
    }
  };

  const handleReaction = async (messageId: string, emoji: string) => {
    try {
      const response = await fetch(`/api/clan-messages/${messageId}/reaction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ emoji }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      console.log("❤️ Reaction updated:", data.clanMessage);
    } catch (error) {
      console.error("❌ Failed to update reaction:", error);
    }
  };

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

      <div className="clans-messages-container" ref={messagesContainerRef}>
        <div className="clans-messages">
          {messages.map((msg, index) => {
            const previousMessage = messages[index - 1];
            const showSender = !previousMessage || previousMessage.sender._id !== msg.sender._id;
            const isOwner = user?.id === msg.sender._id;

            return (
              <div key={msg._id} className={`clans-message${isOwner ? " own" : ""}`}>
                {showSender && (
                  <div className="clans-message-avatar">
                    {msg.sender.avatar || msg.sender.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="clans-message-content">
                  {showSender && (
                    <div className="clans-message-header">
                      <span className="clans-message-user">{msg.sender.displayName}</span>
                      <span className="clans-message-time">{formatMessageTime(msg.createdAt)}</span>
                    </div>
                  )}

                  {editingMessageId === msg._id ? (
                    <div className="clans-edit-container">
                      <input
                        type="text"
                        value={editingContent}
                        onChange={(e) => setEditingContent(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleEditMessage(msg._id);
                          if (e.key === "Escape") {
                            setEditingMessageId(null);
                            setEditingContent("");
                          }
                        }}
                        className="clans-edit-input"
                      />
                      <button onClick={() => handleEditMessage(msg._id)} className="clans-edit-button">
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setEditingMessageId(null);
                          setEditingContent("");
                        }}
                        className="clans-edit-button"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      {msg.replyTo && (
                        <div className="clans-reply-preview">
                          <small>
                            Replying to <strong>{msg.replyTo.sender.displayName}</strong>
                          </small>
                          <p>{msg.replyTo.isDeleted ? "This message was deleted." : msg.replyTo.content}</p>
                        </div>
                      )}

                      {msg.isDeleted ? (
                        <p className="clans-deleted-message">This message was deleted.</p>
                      ) : (
                        <>
                          <p className="clans-message-text">{msg.content}</p>
                          {msg.isEdited && <small className="clans-edited-indicator">(edited)</small>}

                          <div className="clans-message-reactions">
                            <button
                              onClick={() => handleReaction(msg._id, "👍")}
                              className="clans-reaction-button"
                            >
                              👍 {getReactionCount(msg, "👍")}
                              {hasUserReacted(msg, "👍") && " ✓"}
                            </button>
                            <button
                              onClick={() => handleReaction(msg._id, "❤️")}
                              className="clans-reaction-button"
                            >
                              ❤️ {getReactionCount(msg, "❤️")}
                              {hasUserReacted(msg, "❤️") && " ✓"}
                            </button>
                            <button
                              onClick={() => handleReaction(msg._id, "😂")}
                              className="clans-reaction-button"
                            >
                              😂 {getReactionCount(msg, "😂")}
                              {hasUserReacted(msg, "😂") && " ✓"}
                            </button>
                          </div>

                          <div className="clans-message-actions">
                            <button onClick={() => handleReplyMessage(msg)} className="clans-action-button">
                              Reply
                            </button>
                            {isOwner && (
                              <>
                                <button
                                  onClick={() => {
                                    setEditingMessageId(msg._id);
                                    setEditingContent(msg.content);
                                  }}
                                  className="clans-action-button"
                                >
                                  Edit
                                </button>
                                <button onClick={() => handleDeleteMessage(msg._id)} className="clans-action-button">
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {replyingToMessage && (
        <div className="clans-replying-indicator">
          <div className="clans-replying-content">
            <strong>Replying to {replyingToMessage.sender.displayName}</strong>
            <p>{replyingToMessage.content}</p>
          </div>
          <button onClick={handleCancelReply} className="clans-cancel-reply">
            Cancel
          </button>
        </div>
      )}

      <div className="clans-message-input-container">
        <div className="clans-input-wrapper">
          <input
            id="clan-message-input"
            type="text"
            className="clans-message-input"
            placeholder={replyingToMessage ? "Type your reply..." : "Message #general"}
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSendMessage();
            }}
          />
          <button type="button" className="clans-send-button" onClick={handleSendMessage} aria-label="Send message">
            <Send aria-hidden="true" />
          </button>
        </div>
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
    <div className={`clans-page${isSidebarCollapsed ? " sidebar-collapsed" : ""}`}>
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
    </div>
  );
}

export default Clans;
