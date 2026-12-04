import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useClan } from "@/context/ClanContext";
import { fetchJson } from "@/lib/fetchJson";
import { ChevronLeft, ChevronRight, Hash, Home as HomeIcon, MessageSquare, Settings, Shield, Users, X } from "lucide-react";
import type { Channel, ClanMember, ClanSection, NavItem } from "./types";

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

interface ClansLeftSidebarProps {
  activeSection: ClanSection;
  onSelectSection: (section: ClanSection) => void;
  isOpen: boolean;
  onClose: () => void;
  members: ClanMember[];
}

function ClansLeftSidebar({ activeSection, onSelectSection, isOpen, onClose, members }: ClansLeftSidebarProps) {
  const [activeChannel, setActiveChannel] = useState("general");
  const { clan } = useClan();
  const { user: currentUser } = useAuth();
  const [clanStats, setClanStats] = useState<{ clanId: string; memberCount: number } | null>(null);
  const isLeader = members.some((member) => member.user._id === currentUser?.id && member.role === "leader");

  useEffect(() => {
    if (!clan) return;

    const controller = new AbortController();

    const loadClanInfo = async () => {
      try {
        const { response: clanResponse, data: clanData } = await fetchJson<{ message?: string; memberCount?: number }>(
          `/api/clans/${clan._id}`,
          { credentials: "include", signal: controller.signal },
        );

        if (!clanResponse.ok) {
          throw new Error(clanData?.message ?? "Failed to load clan details");
        }
        if (typeof clanData?.memberCount !== "number") {
          throw new Error("Unexpected clan details response");
        }

        setClanStats({ clanId: clan._id, memberCount: clanData.memberCount });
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
    <aside id="clans-left-sidebar" className={`clans-left-sidebar${isOpen ? " open" : ""}`}>
      <div className="clans-clan-header">
        <div className="clans-clan-info">
          <div className="clans-clan-avatar">
            {clan?.icon ? <img src={clan.icon} alt="" /> : <Shield aria-hidden="true" />}
          </div>
          <div className="clans-clan-title">
            <h3>{clan?.name ?? "No clan"}</h3>
            <span className="clans-clan-members">
              {clanStats && clanStats.clanId === clan?._id ? clanStats.memberCount : "—"} members
            </span>
          </div>
        </div>
        <button type="button" className="clans-drawer-close" aria-label="Close clan menu" onClick={onClose}>
          <X aria-hidden="true" />
        </button>
      </div>

      <nav className="clans-left-navigation">
        {LEFT_NAV_ITEMS.filter((item) => item.id !== "settings" || isLeader).map((item) => (
          <button
            key={item.id}
            type="button"
            className={`clans-left-nav-item${item.id === activeSection ? " active" : ""}`}
            onClick={() => {
              if (item.id === "overview" || item.id === "chat" || item.id === "members" || item.id === "settings") {
                onSelectSection(item.id);
                onClose();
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
              onClick={() => {
                setActiveChannel(channel.id);
                onClose();
              }}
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

interface ClansRightSidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
  members: ClanMember[];
}

function ClansRightSidebar({ isCollapsed, onToggle, members: clanMembers }: ClansRightSidebarProps) {
  const { user } = useAuth();
  const members = clanMembers
    .filter((member) => member.user.status === "online" || member.user._id === user?.id)
    .map((membership) => ({
      id: membership.user._id,
      name: membership.user.displayName || membership.user.username,
      avatar: membership.user.avatar || membership.user.displayName.charAt(0).toUpperCase(),
      status: "online" as const,
    }));

  const renderMember = (member: typeof members[number]) => (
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

export { ClansLeftSidebar, ClansRightSidebar };
