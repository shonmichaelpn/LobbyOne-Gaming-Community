import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useClan } from "@/context/ClanContext";
import { fetchJson } from "@/lib/fetchJson";
import { useClanMembers } from "./useClanMembers";
import MobilePageHeader from "@/components/navigation/MobilePageHeader";
import AppShell from "@/components/layout/AppShell";
import { ClansLeftSidebar, ClansRightSidebar } from "./Sidebars";
import ChatArea from "./Chat";
import ClanOverviewArea from "./Overview";
import ClanSettingsArea from "./Settings";
import MembersArea from "./Members";
import type { ClanSection } from "./types";
import { Shield } from "lucide-react";
import "./Clans.css";

export default function Clans() {
  const { clan, isLoading: isClanLoading, refreshClan } = useClan();
  const clanMembers = useClanMembers(clan?._id ?? null);

  const [isMembersSidebarCollapsed, setIsMembersSidebarCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState<ClanSection>("chat");
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false);
  const [clanName, setClanName] = useState("");
  const [clanTag, setClanTag] = useState("");
  const [clanDescription, setClanDescription] = useState("");
  const [clanIcon, setClanIcon] = useState("");
  const [clanBanner, setClanBanner] = useState("");
  const [clanPrivacy, setClanPrivacy] = useState<"public" | "private">("public");
  const [clanMemberLimit, setClanMemberLimit] = useState(20);
  const [isCreatingClan, setIsCreatingClan] = useState(false);
  const [createClanError, setCreateClanError] = useState<string | null>(null);
  // Mobile/tablet only: the clan menu (sections + channels) opens as a slide-in drawer.
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  useEffect(() => {
    if (!isPanelOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsPanelOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPanelOpen]);

  const handleCreateClan = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsCreatingClan(true);
    setCreateClanError(null);

    try {
      const { response, data } = await fetchJson<{ message?: string }>("/api/clans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: clanName.trim(),
          tag: clanTag.trim().toUpperCase(),
          description: clanDescription.trim(),
          icon: clanIcon.trim(),
          banner: clanBanner.trim(),
          privacy: clanPrivacy,
          memberLimit: clanMemberLimit,
        }),
      });
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to create clan");
      }

      await refreshClan();
    } catch (error) {
      console.error("Failed to create clan:", error);
      setCreateClanError(error instanceof Error ? error.message : "Failed to create clan");
    } finally {
      setIsCreatingClan(false);
    }
  };

  return (
    <AppShell activePage="clans" className="clans-page">
      <MobilePageHeader />

      {isPanelOpen && !isClanLoading && clan && (
        <button
          type="button"
          className="clans-drawer-backdrop"
          aria-label="Close clan menu"
          onClick={() => setIsPanelOpen(false)}
        />
      )}

      {isClanLoading ? (
        <main className="clans-empty-page" role="status">
          <p>Loading your clan...</p>
        </main>
      ) : clan ? (
        <>
          <ClansLeftSidebar
            activeSection={activeSection}
            onSelectSection={setActiveSection}
            isOpen={isPanelOpen}
            onClose={() => setIsPanelOpen(false)}
            members={clanMembers.members}
          />
          {activeSection === "chat" ? (
            <>
              <ChatArea onOpenPanel={() => setIsPanelOpen(true)} />
              <ClansRightSidebar
                isCollapsed={isMembersSidebarCollapsed}
                onToggle={() => setIsMembersSidebarCollapsed((collapsed) => !collapsed)}
                members={clanMembers.members}
              />
            </>
          ) : activeSection === "members" ? (
            <MembersArea
              onOpenPanel={() => setIsPanelOpen(true)}
              members={clanMembers.members}
              setMembers={clanMembers.setMembers}
              isLoading={clanMembers.isLoading}
              userRole={clanMembers.userRole}
              loadError={clanMembers.error}
              onRetry={clanMembers.refetch}
            />
          ) : activeSection === "overview" ? (
            <ClanOverviewArea onOpenPanel={() => setIsPanelOpen(true)} />
          ) : (
            <ClanSettingsArea onOpenPanel={() => setIsPanelOpen(true)} />
          )}
        </>
      ) : (
        <main className="clans-empty-page">
          <section
            className={`clans-empty-card${isCreateFormOpen ? " clans-empty-card-create-open" : ""}`}
            aria-labelledby="clans-empty-title"
          >
            <div className="clans-empty-icon">
              <Shield aria-hidden="true" />
            </div>
            <h1 id="clans-empty-title">Join a clan</h1>
            <p>
              You’re not part of a clan yet. Join one to meet teammates, chat, and plan your next game.
            </p>
            <div className="clans-empty-actions">
              <Link to="/clans/explore" className="clans-empty-explore-button">
                Explore clans
              </Link>
              <button
                type="button"
                className="clans-create-toggle"
                aria-expanded={isCreateFormOpen}
                aria-controls="clans-create-form"
                onClick={() => {
                  setIsCreateFormOpen((open) => !open);
                  setCreateClanError(null);
                }}
              >
                {isCreateFormOpen ? "Cancel" : "Create a clan"}
              </button>
            </div>
            {isCreateFormOpen && (
              <form id="clans-create-form" className="clans-create-form" onSubmit={(event) => void handleCreateClan(event)}>
                <label>
                  Clan name
                  <input
                    type="text"
                    value={clanName}
                    onChange={(event) => setClanName(event.target.value)}
                    placeholder="My Awesome Clan"
                    maxLength={50}
                    required
                  />
                </label>
                <label>
                  Clan tag
                  <input
                    type="text"
                    value={clanTag}
                    onChange={(event) => setClanTag(event.target.value.toUpperCase())}
                    placeholder="MAW"
                    maxLength={6}
                    required
                  />
                </label>
                <label>
                  Description <span>(optional)</span>
                  <textarea
                    value={clanDescription}
                    onChange={(event) => setClanDescription(event.target.value)}
                    placeholder="Tell players what your clan is about"
                    maxLength={300}
                    rows={3}
                  />
                </label>
                <div className="clans-create-form-grid">
                  <label>
                    Icon image URL <span>(optional)</span>
                    <input
                      type="url"
                      value={clanIcon}
                      onChange={(event) => setClanIcon(event.target.value)}
                      placeholder="https://example.com/icon.png"
                    />
                  </label>
                  <label>
                    Banner image URL <span>(optional)</span>
                    <input
                      type="url"
                      value={clanBanner}
                      onChange={(event) => setClanBanner(event.target.value)}
                      placeholder="https://example.com/banner.png"
                    />
                  </label>
                  <label>
                    Visibility
                    <select
                      value={clanPrivacy}
                      onChange={(event) => setClanPrivacy(event.target.value as "public" | "private")}
                    >
                      <option value="public">Public - visible to everyone</option>
                      <option value="private">Private - invite only</option>
                    </select>
                  </label>
                  <label>
                    Member limit
                    <select
                      value={clanMemberLimit}
                      onChange={(event) => setClanMemberLimit(Number(event.target.value))}
                    >
                      <option value={20}>20 members</option>
                      <option value={50}>50 members</option>
                      <option value={80}>80 members</option>
                    </select>
                  </label>
                </div>
                {createClanError && <p className="clans-create-form-error" role="alert">{createClanError}</p>}
                <button type="submit" className="clans-empty-explore-button" disabled={isCreatingClan}>
                  {isCreatingClan ? "Creating..." : "Create clan"}
                </button>
              </form>
            )}
          </section>
        </main>
      )}

    </AppShell>
  );
}
