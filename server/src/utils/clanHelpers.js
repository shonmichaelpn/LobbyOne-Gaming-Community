import Clan from "../modules/clan/clan.model.js";

export const isClanLeader = async (clanId, userId) => {
  return await Clan.findOne({
    _id: clanId,
    leader: userId,
    isDeleted: false,
  });
};