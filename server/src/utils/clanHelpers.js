import Clan from "../modules/clan/clan.model.js";
import ClanMember from "../modules/clanMember/clanMember.model.js";

export const isClanLeader = async (clanId, userId) => {
  return await Clan.findOne({
    _id: clanId,
    leader: userId,
    isDeleted: false,
  });
};

// Check if user belongs to clan
export const isClanMember = async (clanId, userId) => {
  return await ClanMember.findOne({
    clan: clanId,
    user: userId,
  });
};

// Check if user can manage clan
export const canManageClan = async (clanId, userId) => {
  return await ClanMember.findOne({
    clan: clanId,
    user: userId,
    role: {
      $in: ["leader", "coLeader", "officer"],
    },
  });
};

// Get active clan
export const getActiveClan = async (clanId) => {
  return await Clan.findOne({
    _id: clanId,
    isDeleted: false,
  });
};