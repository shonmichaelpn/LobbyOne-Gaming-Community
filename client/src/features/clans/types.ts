import { Home as HomeIcon } from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  icon: typeof HomeIcon;
  active?: boolean;
}

export interface Channel {
  id: string;
  name: string;
  type: "text" | "voice";
  unread?: number;
}

export interface ReactionUser {
  _id: string;
  username: string;
  displayName: string;
  avatar?: string;
}

export interface Reaction {
  user: ReactionUser;
  emoji: string;
}

export interface ReplyMessage {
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

export interface ClanMessage {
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

export interface Member {
  id: string;
  name: string;
  avatar: string;
  status: "online";
}

export type ClanMember = {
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

export type Friend = {
  _id: string;
};

export type FriendRequest = {
  _id: string;
  sender: {
    _id: string;
  };
};

export type ClanSection = "overview" | "chat" | "members" | "settings";

export type ClanOverviewDetails = {
  clanId: string;
  memberCount: number;
  memberLimit: number;
  privacy: "public" | "private";
  userRole: string | null;
  createdAt: string;
};

export type ClanSettingsForm = {
  name: string;
  tag: string;
  description: string;
  icon: string;
  banner: string;
  privacy: "public" | "private";
  memberLimit: number;
};
