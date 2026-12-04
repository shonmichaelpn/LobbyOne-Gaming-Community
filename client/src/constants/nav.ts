import { Home, Server, Shield, Users } from "lucide-react";

export const APP_NAV_ITEMS = [
  { to: "/home", label: "Home", icon: Home, page: "home" },
  { to: "/servers", label: "Servers", icon: Server, page: "servers" },
  { to: "/clans", label: "Clans", icon: Shield, page: "clans" },
  { to: "/players", label: "Players", icon: Users, page: "players" },
] as const;

export type AppPage = (typeof APP_NAV_ITEMS)[number]["page"] | "settings";
