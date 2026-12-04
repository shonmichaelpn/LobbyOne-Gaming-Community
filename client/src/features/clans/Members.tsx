import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useClan } from "@/context/ClanContext";
import { fetchJson } from "@/lib/fetchJson";
import { Check, Menu, Search, Trash2, UserPlus, Users, X } from "lucide-react";
import type { ClanMember, Friend, FriendRequest } from "./types";

type MembersAreaProps = {
  onOpenPanel: () => void;
  members: ClanMember[];
  setMembers: React.Dispatch<React.SetStateAction<ClanMember[]>>;
  isLoading: boolean;
  userRole: string | null;
  loadError: Error | null;
  onRetry: () => void;
};

export default function MembersArea({
  onOpenPanel,
  members,
  setMembers,
  isLoading,
  userRole,
  loadError,
  onRetry,
}: MembersAreaProps) {
  const { clan } = useClan();
  const { user: currentUser } = useAuth();
  const isLeader = userRole === "leader";
  const [searchTerm, setSearchTerm] = useState("");
  const [friendIds, setFriendIds] = useState<Set<string>>(new Set());
  const [incomingRequests, setIncomingRequests] = useState<Map<string, string>>(new Map());
  const [sentRequestIds, setSentRequestIds] = useState<Set<string>>(new Set());
  const [pendingActionId, setPendingActionId] = useState<string | null>(null);
  const [friendError, setFriendError] = useState<string | null>(null);
  const [memberManagementError, setMemberManagementError] = useState<string | null>(null);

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
      const { response, data } = await fetchJson<{ message?: string }>(`/api/friends/request/${memberId}`, {
        method: "POST",
        credentials: "include",
      });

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
      const { response, data } = await fetchJson<{ message?: string }>(
        `/api/friends/${accept ? "accept" : "reject"}/${requestId}`,
        {
        method: "PUT",
        credentials: "include",
        },
      );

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

  const updateMemberRole = async (memberId: string, role: "coLeader" | "officer" | "member") => {
    if (!clan || !isLeader) return;

    setPendingActionId(memberId);
    setMemberManagementError(null);
    try {
      const { response, data } = await fetchJson<{ message?: string }>(`/api/clans/${clan._id}/members/${memberId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ role }),
      });
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to update member role");
      }

      setMembers((currentMembers) =>
        currentMembers.map((member) =>
          member.user._id === memberId ? { ...member, role } : member
        )
      );
    } catch (error) {
      console.error("Failed to update clan member role:", error);
      setMemberManagementError(error instanceof Error ? error.message : "Failed to update member role");
    } finally {
      setPendingActionId(null);
    }
  };

  const removeMember = async (member: ClanMember) => {
    if (!clan || !isLeader) return;
    if (!window.confirm(`Remove ${member.user.displayName} from this clan?`)) return;

    setPendingActionId(member.user._id);
    setMemberManagementError(null);
    try {
      const { response, data } = await fetchJson<{ message?: string }>(`/api/clans/${clan._id}/members/${member.user._id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to remove clan member");
      }

      setMembers((currentMembers) =>
        currentMembers.filter((item) => item.user._id !== member.user._id)
      );
    } catch (error) {
      console.error("Failed to remove clan member:", error);
      setMemberManagementError(error instanceof Error ? error.message : "Failed to remove clan member");
    } finally {
      setPendingActionId(null);
    }
  };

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
        <div className="clans-members-heading">
          <button
            type="button"
            className="clans-panel-toggle"
            aria-label="Open clan menu"
            aria-controls="clans-left-sidebar"
            onClick={onOpenPanel}
          >
            <Menu aria-hidden="true" />
          </button>
          <div>
            <div className="clans-members-title-row">
              <Users aria-hidden="true" />
              <h2>Members</h2>
            </div>
            <p>{members.length} members · {onlineCount} online</p>
          </div>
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
        ) : loadError ? (
          <p className="clans-members-state error" role="alert">
            {loadError.message} <button type="button" onClick={onRetry}>Try again</button>
          </p>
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
                {isLeader && !isCurrentUser && member.role !== "leader" && (
                  <div className="clans-member-management">
                    <label className="clans-member-role-select">
                      <span>Role</span>
                      <select
                        value={member.role}
                        onChange={(event) => {
                          const role = event.target.value;
                          if (role === "coLeader" || role === "officer" || role === "member") {
                            void updateMemberRole(member.user._id, role);
                          }
                        }}
                        disabled={isActionPending}
                        aria-label={`Change role for ${member.user.displayName}`}
                      >
                        <option value="member">Member</option>
                        <option value="officer">Officer</option>
                        <option value="coLeader">Co-leader</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      className="clans-member-remove-button"
                      onClick={() => void removeMember(member)}
                      disabled={isActionPending}
                    >
                      <Trash2 aria-hidden="true" />
                      Remove
                    </button>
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
      {memberManagementError && <p className="clans-members-friend-error" role="alert">{memberManagementError}</p>}
    </main>
  );
}
