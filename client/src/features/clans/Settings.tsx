import { useEffect, useState, type FormEvent } from "react";
import { useClan } from "@/context/ClanContext";
import { fetchJson } from "@/lib/fetchJson";
import { Menu } from "lucide-react";
import type { ClanSettingsForm } from "./types";

export default function ClanSettingsArea({ onOpenPanel }: { onOpenPanel: () => void }) {
  const { clan, refreshClan } = useClan();
  const [form, setForm] = useState<ClanSettingsForm>({
    name: "",
    tag: "",
    description: "",
    icon: "",
    banner: "",
    privacy: "public",
    memberLimit: 20,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isLeader, setIsLeader] = useState<boolean | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!clan) return;

    const controller = new AbortController();
    const loadSettings = async () => {
      setIsLoading(true);
      try {
        const { response, data } = await fetchJson<{
          message?: string;
          userRole?: string;
          clan: Partial<ClanSettingsForm>;
        }>(`/api/clans/${clan._id}`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(data?.message ?? "Failed to load clan settings");
        }
        if (!data?.clan) throw new Error("Unexpected clan settings response");

        const clanData = data.clan;
        setForm({
          name: clanData.name ?? "",
          tag: clanData.tag ?? "",
          description: clanData.description ?? "",
          icon: clanData.icon ?? "",
          banner: clanData.banner ?? "",
          privacy: clanData.privacy === "private" ? "private" : "public",
          memberLimit: clanData.memberLimit ?? 20,
        });
        setIsLeader(data.userRole === "leader");
        setError(null);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        console.error("Failed to load clan settings:", loadError);
        setError(loadError instanceof Error ? loadError.message : "Failed to load clan settings");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void loadSettings();
    return () => controller.abort();
  }, [clan]);

  const updateForm = <K extends keyof ClanSettingsForm>(key: K, value: ClanSettingsForm[K]) => {
    setForm((currentForm) => ({ ...currentForm, [key]: value }));
    setSuccess(null);
  };

  const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!clan || !isLeader) return;

    setIsSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const { response, data } = await fetchJson<{
        message?: string;
        clan: ClanSettingsForm;
      }>(`/api/clans/${clan._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form),
      });
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to save clan settings");
      }
      if (!data?.clan) throw new Error("Unexpected clan settings response");

      setForm({
        name: data.clan.name,
        tag: data.clan.tag,
        description: data.clan.description ?? "",
        icon: data.clan.icon ?? "",
        banner: data.clan.banner ?? "",
        privacy: data.clan.privacy,
        memberLimit: data.clan.memberLimit,
      });
      setSuccess("Clan settings saved.");
      await refreshClan();
    } catch (saveError) {
      console.error("Failed to save clan settings:", saveError);
      setError(saveError instanceof Error ? saveError.message : "Failed to save clan settings");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="clans-settings-area">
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
          <h2>Clan settings</h2>
          <p>Update your clan details and membership options</p>
        </div>
      </header>

      {isLoading ? (
        <p className="clans-settings-state" role="status">Loading clan settings...</p>
      ) : isLeader ? (
        <form className="clans-settings-form" onSubmit={(event) => void saveSettings(event)}>
          <label>
            Clan name
            <input
              value={form.name}
              onChange={(event) => updateForm("name", event.target.value)}
              maxLength={50}
              required
            />
          </label>
          <label>
            Clan tag
            <input
              value={form.tag}
              onChange={(event) => updateForm("tag", event.target.value.toUpperCase())}
              maxLength={6}
              required
            />
          </label>
          <label className="wide">
            Clan description
            <textarea
              value={form.description}
              onChange={(event) => updateForm("description", event.target.value)}
              maxLength={300}
              rows={4}
            />
          </label>
          <label>
            Icon image URL
            <input
              type="url"
              value={form.icon}
              onChange={(event) => updateForm("icon", event.target.value)}
              placeholder="https://example.com/icon.png"
            />
          </label>
          <label>
            Banner image URL
            <input
              type="url"
              value={form.banner}
              onChange={(event) => updateForm("banner", event.target.value)}
              placeholder="https://example.com/banner.png"
            />
          </label>
          <label>
            Visibility
            <select
              value={form.privacy}
              onChange={(event) => updateForm("privacy", event.target.value as ClanSettingsForm["privacy"])}
            >
              <option value="public">Public</option>
              <option value="private">Private</option>
            </select>
          </label>
          <label>
            Member limit
            <select
              value={form.memberLimit}
              onChange={(event) => updateForm("memberLimit", Number(event.target.value))}
            >
              <option value={20}>20 members</option>
              <option value={50}>50 members</option>
              <option value={80}>80 members</option>
            </select>
          </label>

          {error && <p className="clans-settings-message error" role="alert">{error}</p>}
          {success && <p className="clans-settings-message success" role="status">{success}</p>}
          <div className="clans-settings-actions">
            <button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      ) : error ? (
        <p className="clans-settings-message error" role="alert">{error}</p>
      ) : (
        <p className="clans-settings-message error" role="alert">
          Only the clan leader can update clan settings.
        </p>
      )}
    </main>
  );
}
