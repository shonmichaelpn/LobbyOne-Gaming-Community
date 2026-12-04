import { useCallback, useEffect, type Dispatch, type SetStateAction } from "react";
import { useSocket } from "@/socket/SocketProvider";
import { useFetch } from "@/lib/useFetch";
import type { ClanMember } from "./types";

type ClanMembersResponse = {
  members?: ClanMember[];
  userRole?: string | null;
};

const INVALID_CLAN_MEMBERS_RESPONSE = new Error("Unexpected clan members response");

export function useClanMembers(clanId: string | null) {
  const { data, isLoading, error, refetch, setData } = useFetch<ClanMembersResponse>(
    clanId ? `/api/clans/${clanId}/members` : null,
  );
  const socket = useSocket();
  const members = Array.isArray(data?.members) ? data.members : [];
  const setMembers = useCallback<Dispatch<SetStateAction<ClanMember[]>>>((action) => {
    setData((currentData) => {
      if (!currentData || !Array.isArray(currentData.members)) return currentData;
      const members = typeof action === "function" ? action(currentData.members) : action;
      return { ...currentData, members };
    });
  }, [setData]);
  const isInvalidResponse = Boolean(
    clanId && !isLoading && (!data || !Array.isArray(data.members))
  );
  const loadError = error ?? (isInvalidResponse ? INVALID_CLAN_MEMBERS_RESPONSE : null);

  useEffect(() => {
    if (loadError) console.error("Failed to load clan members:", loadError);
  }, [loadError]);

  useEffect(() => {
    const handlePresenceChange = ({ userId, status }: {
      userId: string;
      status: ClanMember["user"]["status"];
    }) => {
      setMembers((currentMembers) =>
        currentMembers.map((member) =>
          member.user._id === userId
            ? { ...member, user: { ...member.user, status } }
            : member
        )
      );
    };

    socket.on("clan:member:presence", handlePresenceChange);
    return () => {
      socket.off("clan:member:presence", handlePresenceChange);
    };
  }, [socket, setMembers]);

  return {
    members,
    setMembers,
    userRole: data?.userRole ?? null,
    isLoading,
    error: loadError,
    refetch,
  };
}
