import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Shield, Users } from "lucide-react";

import AppShell from "@/components/layout/AppShell";
import ExploreDirectory from "@/components/explore/ExploreDirectory";
import MobilePageHeader from "@/components/navigation/MobilePageHeader";
import { useClan } from "@/context/ClanContext";
import { fetchJson } from "@/lib/fetchJson";
import { useFetch } from "@/lib/useFetch";

import "@/features/clans/Clans.css";

type ExploreClan = {
  _id: string;
  name: string;
  tag: string;
  description: string;
  icon: string;
  banner: string;
  memberCount: number;
  memberLimit: number;
};

export default function ExploreClans() {
  const { clan: currentClan, isLoading: isClanLoading, refreshClan } = useClan();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joiningClanId, setJoiningClanId] = useState<string | null>(null);
  const [joinCooldownOverride, setJoinCooldownOverride] = useState<string | null>(null);
  const { data, response, isLoading, error: fetchError } = useFetch<{
    clans?: ExploreClan[];
    joinCooldownUntil?: string | null;
    message?: string;
  }>("/api/clans/explore");
  const clans = Array.isArray(data?.clans) ? data.clans : [];
  const loadError = fetchError?.message
    ?? (response && !Array.isArray(data?.clans) ? "Unexpected public clans response" : null);
  const joinCooldownUntil = joinCooldownOverride ?? data?.joinCooldownUntil ?? null;

  useEffect(() => {
    if (fetchError) console.error("Failed to load public clans:", fetchError);
  }, [fetchError]);

  const activeCooldownUntil =
    joinCooldownUntil && new Date(joinCooldownUntil) > new Date() ? joinCooldownUntil : null;
  const filteredClans = clans.filter((item) => {
    const query = search.trim().toLowerCase();
    return !query || `${item.name} ${item.tag} ${item.description}`.toLowerCase().includes(query);
  });

  const handleJoinClan = async (clanId: string) => {
    setJoiningClanId(clanId);
    setJoinError(null);

    try {
      const { response, data } = await fetchJson<{
        cooldownUntil?: string;
        message?: string;
      }>(`/api/clans/${clanId}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({}),
      });
      if (!response.ok) {
        if (data?.cooldownUntil) setJoinCooldownOverride(data.cooldownUntil);
        throw new Error(data?.message ?? "Failed to join clan");
      }

      await refreshClan();
      navigate("/clans", { replace: true });
    } catch (error) {
      console.error("Failed to join clan:", error);
      setJoinError(error instanceof Error ? error.message : "Failed to join clan");
    } finally {
      setJoiningClanId(null);
    }
  };

  return (
    <AppShell activePage="clans" className="clans-page">
      <MobilePageHeader />

      <ExploreDirectory
        title="Explore clans"
        description="Find a public clan and team up with other players."
        backTo="/clans"
        backLabel="Back to clans"
        backIcon={<ChevronLeft aria-hidden="true" />}
        searchLabel="Search public clans"
        searchPlaceholder="Search clans"
        search={search}
        onSearchChange={setSearch}
      >
        {activeCooldownUntil && (
          <p className="clans-cooldown-notice" role="status">
            You can join or create another clan after {new Date(activeCooldownUntil).toLocaleString()}.
          </p>
        )}

        {isLoading ? (
          <p className="clans-directory-state" role="status">Loading public clans...</p>
        ) : loadError ? (
          <p className="clans-directory-state error" role="alert">{loadError}</p>
        ) : filteredClans.length === 0 ? (
          <p className="clans-directory-state">
            {clans.length === 0 ? "No public clans are available yet." : "No clans match your search."}
          </p>
        ) : (
          <div className="clans-directory-grid">
            {filteredClans.map((item) => {
              const isFull = item.memberCount >= item.memberLimit;
              const isJoining = joiningClanId === item._id;

              return (
                <article className="clans-directory-card" key={item._id}>
                  <div className="clans-directory-card-heading">
                    <div className="clans-directory-avatar">
                      {item.icon ? <img src={item.icon} alt="" /> : <Shield aria-hidden="true" />}
                    </div>
                    <div className="clans-directory-name">
                      <h2>{item.name}</h2>
                      <span>[{item.tag}]</span>
                    </div>
                  </div>
                  <p className="clans-directory-description">
                    {item.description || "This clan hasn't added a description yet."}
                  </p>
                  <div className="clans-directory-card-footer">
                    <span className="clans-directory-members">
                      <Users aria-hidden="true" />
                      {item.memberCount} / {item.memberLimit} members
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleJoinClan(item._id)}
                      disabled={isClanLoading || !!currentClan || isFull || !!activeCooldownUntil || joiningClanId !== null}
                    >
                      {currentClan
                        ? "Already in a clan"
                        : activeCooldownUntil
                          ? "Cooldown active"
                          : isFull
                            ? "Full"
                            : isJoining
                              ? "Joining..."
                              : "Join clan"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {joinError && <p className="clans-directory-error" role="alert">{joinError}</p>}
      </ExploreDirectory>
    </AppShell>
  );
}
