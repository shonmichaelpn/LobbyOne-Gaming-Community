import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { useAuth } from "./AuthContext";

type Clan = {
  _id: string;
  name: string;
  tag: string;
  description: string;
  icon: string;
  banner: string;
};

type ClanContextType = {
  clan: Clan | null;
  isLoading: boolean;
  refreshClan: () => Promise<void>;
};

const ClanContext = createContext<
  ClanContextType | undefined
>(undefined);

export const ClanProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { user, isLoading: authLoading } = useAuth();

  const [clan, setClan] = useState<Clan | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshClan = async () => {
    if (!user) {
      setClan(null);
      setIsLoading(false);
      return;
    }

    try {
      if (!clan) setIsLoading(true);
      console.log("🔄 Fetching current clan for:", user.id);

      const response = await fetch("/api/clans/my", {
        credentials: "include",
      });

      console.log("🔄 Clan fetch status:", response.status);

      if (response.status === 404) {
        setClan(null);
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to load clan");
      }

      const data = await response.json();

      setClan(data.clan);
      console.log("✅ Clan loaded:", data.clan);
    } catch (error) {
      console.error("❌ Failed to load clan:", error);
      setClan(null);
    } finally {
      setIsLoading(false);
      console.log("🔄 Clan loading finished");
    }
  };

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
        setClan(null);
        setIsLoading(false);
        return;
    }

    refreshClan();
    }, [user, authLoading]);

  return (
    <ClanContext.Provider
      value={{
        clan,
        isLoading,
        refreshClan,
      }}
    >
      {children}
    </ClanContext.Provider>
  );
};

export const useClan = () => {
  const context = useContext(ClanContext);

  if (!context) {
    throw new Error(
      "useClan must be used inside ClanProvider"
    );
  }

  return context;
};
