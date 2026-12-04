import { useEffect, useState } from "react";
import { useClan } from "@/context/ClanContext";
import { fetchJson } from "@/lib/fetchJson";
import { Menu, Shield } from "lucide-react";
import type { ClanOverviewDetails } from "./types";

export default function ClanOverviewArea({ onOpenPanel }: { onOpenPanel: () => void }) {
  const { clan, refreshClan } = useClan();
  const [details, setDetails] = useState<ClanOverviewDetails | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const [isConfirmingLeave, setIsConfirmingLeave] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const currentDetails = clan && details?.clanId === clan._id ? details : null;

  useEffect(() => {
    if (!clan) return;

    const controller = new AbortController();
    const loadDetails = async () => {
      try {
        const { response, data } = await fetchJson<{
          message?: string;
          memberCount: number;
          userRole: string | null;
          clan: { memberLimit: number; privacy: "public" | "private"; createdAt: string };
        }>(`/api/clans/${clan._id}`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(data?.message ?? "Failed to load clan details");
        }
        if (
          !data?.clan ||
          typeof data.memberCount !== "number" ||
          typeof data.clan.memberLimit !== "number" ||
          typeof data.clan.createdAt !== "string"
        ) {
          throw new Error("Unexpected clan details response");
        }

        setDetails({
          clanId: clan._id,
          memberCount: data.memberCount,
          memberLimit: data.clan.memberLimit,
          privacy: data.clan.privacy,
          userRole: data.userRole,
          createdAt: data.clan.createdAt,
        });
        setLoadError(null);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Failed to load clan overview:", error);
        setLoadError(error instanceof Error ? error.message : "Failed to load clan details");
      }
    };

    void loadDetails();
    return () => controller.abort();
  }, [clan]);

  const handleLeaveClan = async () => {
    if (!clan || !currentDetails || currentDetails.userRole === "leader") return;

    setIsLeaving(true);
    setLeaveError(null);

    try {
      const { response, data } = await fetchJson<{ message?: string }>(`/api/clans/${clan._id}/leave`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to leave clan");
      }

      await refreshClan();
    } catch (error) {
      console.error("Failed to leave clan:", error);
      setLeaveError(error instanceof Error ? error.message : "Failed to leave clan");
    } finally {
      setIsLeaving(false);
      setIsConfirmingLeave(false);
    }
  };

  return (
    <main className="clans-overview-area">
      <header className="clans-overview-header">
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
          <h2>Overview</h2>
          <p>Clan details and membership information</p>
        </div>
      </header>

      {clan && (
        <div className="clans-overview-content">
          <section className="clans-overview-details">
            {clan.banner && (
              <div className="clans-overview-banner">
                <img src={clan.banner} alt="" />
              </div>
            )}
            <div className="clans-overview-identity">
              <div className="clans-overview-icon">
                {clan.icon ? <img src={clan.icon} alt="" /> : <Shield aria-hidden="true" />}
              </div>
              <div>
                <h3>{clan.name}</h3>
                <span>[{clan.tag}]</span>
              </div>
            </div>
            <p className="clans-overview-description">
              {clan.description || "This clan hasn't added a description yet."}
            </p>

            {loadError ? (
              <p className="clans-overview-error" role="alert">{loadError}</p>
            ) : currentDetails ? (
              <dl className="clans-overview-stats">
                <div>
                  <dt>Members</dt>
                  <dd>{currentDetails.memberCount} / {currentDetails.memberLimit}</dd>
                </div>
                <div>
                  <dt>Visibility</dt>
                  <dd>{currentDetails.privacy === "public" ? "Public" : "Private"}</dd>
                </div>
                <div>
                  <dt>Created</dt>
                  <dd>{new Date(currentDetails.createdAt).toLocaleDateString()}</dd>
                </div>
              </dl>
            ) : (
              <p className="clans-overview-loading" role="status">Loading clan details...</p>
            )}
          </section>

          <section className="clans-overview-leave">
            <div>
              <h3>Leave clan</h3>
              <p>
                Leaving removes you from this clan and its member chat. You can join or create another clan after 3 days.
              </p>
              {currentDetails?.userRole === "leader" && (
                <p className="clans-overview-leader-note">
                  Clan leaders must transfer leadership or delete the clan before leaving.
                </p>
              )}
              {leaveError && <p className="clans-overview-error" role="alert">{leaveError}</p>}
            </div>
            <div className="clans-overview-leave-actions">
              {isConfirmingLeave ? (
                <>
                  <button
                    type="button"
                    className="clans-overview-cancel"
                    onClick={() => setIsConfirmingLeave(false)}
                    disabled={isLeaving}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="clans-overview-leave-button"
                    onClick={() => void handleLeaveClan()}
                    disabled={isLeaving}
                  >
                    {isLeaving ? "Leaving..." : "Confirm leave"}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="clans-overview-leave-button"
                  onClick={() => setIsConfirmingLeave(true)}
                  disabled={!currentDetails || currentDetails.userRole === "leader"}
                >
                  Leave clan
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
