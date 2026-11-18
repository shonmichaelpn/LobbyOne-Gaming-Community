import { nanoid } from "nanoid";

import Clan from "./clan.model.js";
import ClanMember from "../clanMember/clanMember.model.js";
import User from "../user/user.model.js";
import { isClanLeader } from "../../utils/clanHelpers.js";

const CLAN_JOIN_COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000;

const getActiveClanJoinCooldown = async (userId) => {
  const user = await User.findById(userId).select("clanJoinCooldownUntil");
  if (!user) {
    throw new Error("Authenticated user no longer exists");
  }

  const cooldownUntil = user.clanJoinCooldownUntil;
  return cooldownUntil > new Date() ? cooldownUntil : null;
};

// Clan creation //
export const createClan = async (req, res) => {
  try {
    const {
      name,
      tag,
      description,
      icon,
      banner,
      memberLimit,
      privacy,
    } = req.body;

    if (!name || !tag) {
      return res.status(400).json({
        message: "Clan name and tag are required",
      });
    }

    const clanName = name.trim();
    const clanTag = tag.trim().toUpperCase();

    if (!clanName || !clanTag) {
      return res.status(400).json({
        message: "Clan name and tag cannot be empty",
      });
    }

    if (clanName.length > 50) {
      return res.status(400).json({
        message: "Clan name cannot exceed 50 characters",
      });
    }

    if (clanTag.length > 6) {
      return res.status(400).json({
        message: "Clan tag cannot exceed 6 characters",
      });
    }

    if (typeof description === "string" && description.length > 300) {
      return res.status(400).json({
        message: "Clan description cannot exceed 300 characters",
      });
    }

    // Validate member limit
    if (
      memberLimit !== undefined &&
      ![20, 50, 80].includes(memberLimit)
    ) {
      return res.status(400).json({
        message: "Member limit must be 20, 50, or 80",
      });
    }

    // Validate privacy
    if (
      privacy !== undefined &&
      !["public", "private"].includes(privacy)
    ) {
      return res.status(400).json({
        message: "Privacy must be public or private",
      });
    }

    /*
      Creation Rules:

      1. If already has an active clan
         -> Cannot create another clan

      2. For leaders of a deleted clan
         -> Cannot create another clan for 30 days

      3. If clan deleted for normal member
         -> User is allowed to create another clan
         -> Old membership will be removed later
    */

    const existingMembership = await ClanMember.findOne({
      user: req.user._id,
    }).populate("clan");

    let oldDeletedMembership = null;

    if (existingMembership?.clan) {
      const oldClan = existingMembership.clan;

      // User belongs to an active clan
      if (!oldClan.isDeleted) {
        return res.status(400).json({
          message: "You are already a member of a clan",
        });
      }

      if (
        oldClan.leader.toString() === req.user._id.toString()
      ) {
        return res.status(400).json({
          message:
            "Your clan is currently in trash. Restore it or wait for permanent deletion before creating another clan.",
        });
      }

      // Normal member of deleted clan
      // Delete only after — first validate the new clan
      oldDeletedMembership = existingMembership;
    }

    const cooldownUntil = await getActiveClanJoinCooldown(req.user._id);
    if (cooldownUntil) {
      return res.status(403).json({
        message: "Your clan cooldown is active. Please wait before joining or creating another clan.",
        cooldownUntil,
      });
    }

    // Check clan name
    const existingName = await Clan.findOne({
      name: clanName,
      isDeleted: false,
    });

    if (existingName) {
      return res.status(400).json({
        message: "Clan name already exists",
      });
    }

    // Check clan tag
    const existingTag = await Clan.findOne({
      tag: clanTag,
      isDeleted: false,
    });

    if (existingTag) {
      return res.status(400).json({
        message: "Clan tag already exists",
      });
    }

    let inviteCode;

    do {
      inviteCode = nanoid(10);
    } while (await Clan.exists({ inviteCode }));

    /*
      If user belonged to a deleted clan as a normal member,
      permanently remove that old membership now.
    */

    if (oldDeletedMembership) {
      await ClanMember.deleteOne({
        _id: oldDeletedMembership._id,
      });
    }

    // Create new clan
    const clan = await Clan.create({
      name: clanName,
      tag: clanTag,
      description: typeof description === "string" ? description.trim() : "",
      icon: typeof icon === "string" ? icon.trim() : "",
      banner: typeof banner === "string" ? banner.trim() : "",
      leader: req.user._id,
      memberLimit: memberLimit || 20,
      privacy: privacy || "public",
      inviteCode,
    });

    await ClanMember.create({
      clan: clan._id,
      user: req.user._id,
      role: "leader",
    });

    res.status(201).json({
      message: "Clan created successfully",
      clan,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get clan //
export const getMyClan = async (req, res) => {
  try {
    const membership = await ClanMember.findOne({
      user: req.user._id,
    });

    if (!membership) {
      return res.status(404).json({
        message: "You are not a member of any clan",
      });
    }

    const clan = await Clan.findOne({
      _id: membership.clan,
      isDeleted: false,
    });

    if (!clan) {
      return res.status(404).json({
        message: "Clan not found",
      });
    }

    res.status(200).json({
      clan,
      role: membership.role,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

export const getPublicClans = async (req, res) => {
  try {
    const clans = await Clan.find({
      privacy: "public",
      isDeleted: false,
    })
      .select("name tag description icon banner memberLimit")
      .sort({ name: 1 })
      .lean();

    const memberCounts = clans.length
      ? await ClanMember.aggregate([
          { $match: { clan: { $in: clans.map((clan) => clan._id) } } },
          { $group: { _id: "$clan", memberCount: { $sum: 1 } } },
        ])
      : [];
    const countsByClanId = new Map(
      memberCounts.map(({ _id, memberCount }) => [_id.toString(), memberCount])
    );
    const joinCooldownUntil = await getActiveClanJoinCooldown(req.user._id);

    res.status(200).json({
      clans: clans.map((clan) => ({
        ...clan,
        memberCount: countsByClanId.get(clan._id.toString()) ?? 0,
      })),
      joinCooldownUntil,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get clan by ID //
export const getClanById = async (req, res) => {
  try {
    const { clanId } = req.params;

    const clan = await Clan.findOne({
      _id: clanId,
      isDeleted: false,
    }).populate("leader", "username profilePicture");

    if (!clan) {
      return res.status(404).json({
        message: "Clan not found",
      });
    }

    const memberCount = await ClanMember.countDocuments({
      clan: clanId,
    });

    const membership = await ClanMember.findOne({
      clan: clanId,
      user: req.user._id,
    });

    res.status(200).json({
      clan,
      memberCount,
      isMember: !!membership,
      userRole: membership?.role || null,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Update clan details //
export const updateClan = async (req, res) => {
  try {
    const { clanId } = req.params;

    const clan = await isClanLeader(clanId, req.user._id);

    if (!clan) {
      return res.status(403).json({
        message: "Only the clan leader can update the clan",
      });
    }

    const {
      name,
      tag,
      description,
      icon,
      banner,
      privacy,
      memberLimit,
    } = req.body;

    // Validate member limit
    if (
      memberLimit !== undefined &&
      ![20, 50, 80].includes(memberLimit)
    ) {
      return res.status(400).json({
        message: "Member limit must be 20, 50, or 80",
      });
    }

    if (memberLimit !== undefined) {
      const currentMemberCount = await ClanMember.countDocuments({ clan: clanId });
      if (memberLimit < currentMemberCount) {
        return res.status(400).json({
          message: "Member limit cannot be lower than the current member count",
        });
      }
    }

    // Validate privacy
    if (
      privacy !== undefined &&
      !["public", "private"].includes(privacy)
    ) {
      return res.status(400).json({
        message: "Privacy must be public or private",
      });
    }

    // Update name
    if (name) {
      const existingName = await Clan.findOne({
        name: name.trim(),
        _id: { $ne: clanId },
        isDeleted: false,
      });

      if (existingName) {
        return res.status(400).json({
          message: "Clan name already exists",
        });
      }

      clan.name = name.trim();
    }

    // Update tag
    if (tag) {
      const clanTag = tag.trim().toUpperCase();

      const existingTag = await Clan.findOne({
        tag: clanTag,
        _id: { $ne: clanId },
        isDeleted: false,
      });

      if (existingTag) {
        return res.status(400).json({
          message: "Clan tag already exists",
        });
      }

      clan.tag = clanTag;
    }

    if (description !== undefined) {
      clan.description = description;
    }

    if (icon !== undefined) {
      clan.icon = icon;
    }

    if (banner !== undefined) {
      clan.banner = banner;
    }

    if (privacy !== undefined) {
      clan.privacy = privacy;
    }

    if (memberLimit !== undefined) {
      clan.memberLimit = memberLimit;
    }

    await clan.save();

    res.status(200).json({
      message: "Clan updated successfully",
      clan,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Join clan //
export const joinClan = async (req, res) => {
  try {
    const { clanId } = req.params;
    const { inviteCode } = req.body;

    /*
      Join Rules:

      1. Already in an active clan
         -> Cannot join another clan

      2. Leader of delete clan
         -> Cannot join another clan during trash period

      3. For normal members of deleted clan
         -> Can join another clan
         -> Old membership removed after new clan is validated
    */

    const existingMembership = await ClanMember.findOne({
      user: req.user._id,
    }).populate("clan");

    let oldDeletedMembership = null;

    if (existingMembership?.clan) {
      const oldClan = existingMembership.clan;

      // Already belongs to an active clan
      if (!oldClan.isDeleted) {
        return res.status(400).json({
          message: "You are already a member of a clan",
        });
      }

      // Leader of deleted clan is locked out for some time 30d
      if (
        oldClan.leader.toString() === req.user._id.toString()
      ) {
        return res.status(400).json({
          message:
            "Your clan is currently in trash. Restore it or wait for permanent deletion before joining another clan.",
        });
      }

      // Normal member of deleted clan
      // Keep membership until new clan is fully validated
      oldDeletedMembership = existingMembership;
    }

    const cooldownUntil = await getActiveClanJoinCooldown(req.user._id);
    if (cooldownUntil) {
      return res.status(403).json({
        message: "Your clan cooldown is active. Please wait before joining another clan.",
        cooldownUntil,
      });
    }

    // Find clan user wants to join
    const clan = await Clan.findOne({
      _id: clanId,
      isDeleted: false,
    });

    if (!clan) {
      return res.status(404).json({
        message: "Clan not found",
      });
    }

    // Private clan -> invite code?
    if (
      clan.privacy === "private" &&
      clan.inviteCode !== inviteCode
    ) {
      return res.status(403).json({
        message: "Invalid invite code",
      });
    }

    // Check clan member limit
    const memberCount = await ClanMember.countDocuments({
      clan: clanId,
    });

    if (memberCount >= clan.memberLimit) {
      return res.status(400).json({
        message: "Clan is full",
      });
    }

    /*
      If user belonged to a deleted clan as a normal member,
      permanently remove their old membership.
    */

    if (oldDeletedMembership) {
      await ClanMember.deleteOne({
        _id: oldDeletedMembership._id,
      });
    }

    // Join new clan
    const membership = await ClanMember.create({
      clan: clan._id,
      user: req.user._id,
      role: "member",
    });

    res.status(200).json({
      message: "Joined clan successfully",
      clan,
      role: membership.role,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Leave clan //
export const leaveClan = async (req, res) => {
  try {
    const { clanId } = req.params;

    const clan = await Clan.findOne({
      _id: clanId,
      isDeleted: false,
    });

    if (!clan) {
      return res.status(404).json({
        message: "Clan not found",
      });
    }

    const membership = await ClanMember.findOne({
      clan: clanId,
      user: req.user._id,
    });

    if (!membership) {
      return res.status(400).json({
        message: "You are not a member of this clan",
      });
    }

    // Leader cannot leave
    if (clan.leader.toString() === req.user._id.toString()) {
      return res.status(400).json({
        message:
          "Clan leader cannot leave. Transfer leadership or delete the clan.",
      });
    }

    const cooldownUntil = new Date(Date.now() + CLAN_JOIN_COOLDOWN_MS);
    const session = await User.startSession();
    try {
      await session.withTransaction(async () => {
        const updateResult = await User.updateOne(
          { _id: req.user._id },
          { $set: { clanJoinCooldownUntil: cooldownUntil } },
          { session }
        );
        if (updateResult.matchedCount !== 1) {
          throw new Error("Authenticated user no longer exists");
        }

        const deleteResult = await ClanMember.deleteOne(
          { _id: membership._id },
          { session }
        );
        if (deleteResult.deletedCount !== 1) {
          throw new Error("Clan membership changed before leaving completed");
        }
      });
    } finally {
      await session.endSession();
    }

    res.status(200).json({
      message: "Left clan successfully",
      cooldownUntil,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get clan memberes //
export const getClanMembers = async (req, res) => {
  try {
    const { clanId } = req.params;

    const clan = await Clan.findOne({
      _id: clanId,
      isDeleted: false,
    });

    if (!clan) {
      return res.status(404).json({
        message: "Clan not found",
      });
    }

    const membership = await ClanMember.findOne({
      clan: clanId,
      user: req.user._id,
    });

    if (!membership) {
      return res.status(403).json({
        message: "You are not a member of this clan",
      });
    }

    const members = await ClanMember.find({
      clan: clanId,
    })
      .populate(
        "user",
        "username displayName avatar status"
      )
      .sort({ createdAt: 1 });

    res.status(200).json({
      members,
      memberCount: members.length,
      memberLimit: clan.memberLimit,
      userRole: membership.role,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Kick member //
export const kickClanMember = async (req, res) => {
  try {
    const { clanId, memberId } = req.params;

    const clan = await Clan.findOne({
      _id: clanId,
      isDeleted: false,
    });

    if (!clan) {
      return res.status(404).json({
        message: "Clan not found",
      });
    }

    // who is kicking
    const requester = await ClanMember.findOne({
      clan: clanId,
      user: req.user._id,
    });

    if (!requester) {
      return res.status(403).json({
        message: "You are not a member of this clan",
      });
    }

    if (!["leader", "coLeader"].includes(requester.role)) {
      return res.status(403).json({
        message: "You do not have permission to kick members",
      });
    }

    // who is being kicked
    const targetMember = await ClanMember.findOne({
      clan: clanId,
      user: memberId,
    });

    if (!targetMember) {
      return res.status(404).json({
        message: "Member not found",
      });
    }

    // not kicking yourself
    if (req.user._id.toString() === memberId.toString()) {
      return res.status(400).json({
        message: "You cannot kick yourself",
      });
    }

    // Leader cannot be kicked
    if (targetMember.role === "leader") {
      return res.status(403).json({
        message: "Clan leader cannot be kicked",
      });
    }

    // Co-leader cannot kick another co-leader
    if (
      requester.role === "coLeader" &&
      targetMember.role === "coLeader"
    ) {
      return res.status(403).json({
        message: "Co-leaders cannot kick other co-leaders",
      });
    }

    await ClanMember.deleteOne({
      _id: targetMember._id,
    });

    res.status(200).json({
      message: "Member kicked successfully",
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Promote or Demote //
export const updateMemberRole = async (req, res) => {
  try {
    const { clanId, memberId } = req.params;
    const { role } = req.body;

    const allowedRoles = [
      "coLeader",
      "officer",
      "member",
    ];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        message: "Invalid clan role",
      });
    }

    const clan = await Clan.findOne({
      _id: clanId,
      isDeleted: false,
    });

    if (!clan) {
      return res.status(404).json({
        message: "Clan not found",
      });
    }

    // only leader changes role
    if (clan.leader.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Only the clan leader can change member roles",
      });
    }

    const targetMember = await ClanMember.findOne({
      clan: clanId,
      user: memberId,
    });

    if (!targetMember) {
      return res.status(404).json({
        message: "Member not found",
      });
    }

    // cannot change leader here
    if (targetMember.role === "leader") {
      return res.status(400).json({
        message: "Leader role cannot be changed",
      });
    }

    // No updating to same role
    if (targetMember.role === role) {
      return res.status(400).json({
        message: `Member is already ${role}`,
      });
    }

    targetMember.role = role;

    await targetMember.save();

    res.status(200).json({
      message: "Member role updated successfully",
      member: targetMember,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Transfer leadership //
export const transferLeadership = async (req, res) => {
  try {
    const { clanId } = req.params;
    const { newLeaderId } = req.body;

    if (!newLeaderId) {
      return res.status(400).json({
        message: "New leader ID is required",
      });
    }

    const clan = await Clan.findOne({
      _id: clanId,
      isDeleted: false,
    });

    if (!clan) {
      return res.status(404).json({
        message: "Clan not found",
      });
    }

    // Only current leader can transfer leadership
    if (clan.leader.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Only the clan leader can transfer leadership",
      });
    }

    // Cannot transfer to yourself
    if (newLeaderId === req.user._id.toString()) {
      return res.status(400).json({
        message: "You are already the clan leader",
      });
    }

    // New leader must already belong to the clan
    const newLeaderMembership = await ClanMember.findOne({
      clan: clanId,
      user: newLeaderId,
    });

    if (!newLeaderMembership) {
      return res.status(400).json({
        message: "New leader must be a clan member",
      });
    }

    const currentLeaderMembership = await ClanMember.findOne({
      clan: clanId,
      user: req.user._id,
    });

    if (!currentLeaderMembership) {
      return res.status(404).json({
        message: "Current leader membership not found",
      });
    }

    // Update roles
    currentLeaderMembership.role = "coLeader";
    newLeaderMembership.role = "leader";

    // Update clan leader
    clan.leader = newLeaderId;

    await currentLeaderMembership.save();
    await newLeaderMembership.save();
    await clan.save();

    res.status(200).json({
      message: "Clan leadership transferred successfully",
      newLeader: newLeaderId,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Delete clan //
export const deleteClan = async (req, res) => {
  try {
    const { clanId } = req.params;

    const clan = await isClanLeader(
      clanId,
      req.user._id
    );

    if (!clan) {
      return res.status(403).json({
        message: "Only the clan leader can delete the clan",
      });
    }

    clan.isDeleted = true;
    clan.deletedAt = new Date();

    await clan.save();

    res.status(200).json({
      message: "Clan deleted successfully",
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get clan in trash //
export const getTrashClan = async (req, res) => {
  try {
    const clan = await Clan.findOne({
      leader: req.user._id,
      isDeleted: true,
    });

    if (!clan) {
      return res.status(404).json({
        message: "No clan found in trash",
      });
    }

    const memberCount = await ClanMember.countDocuments({
      clan: clan._id,
    });

    // Calculate remaining trash time
    const deletionDate = new Date(clan.deletedAt);

    const permanentDeleteDate = new Date(
      deletionDate.getTime() + 30 * 24 * 60 * 60 * 1000
    );

    const remainingTime =
      permanentDeleteDate.getTime() - Date.now();

    const daysRemaining = Math.max(
      0,
      Math.ceil(remainingTime / (24 * 60 * 60 * 1000))
    );

    res.status(200).json({
      clan,
      memberCount,
      daysRemaining,
      permanentDeleteDate,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Restore deleted clan //
export const restoreClan = async (req, res) => {
  try {
    const { clanId } = req.params;

    const clan = await Clan.findOne({
      _id: clanId,
      leader: req.user._id,
      isDeleted: true,
    });

    if (!clan) {
      return res.status(404).json({
        message: "Deleted clan not found",
      });
    }

    const THIRTY_DAYS =
      30 * 24 * 60 * 60 * 1000;

    const deletionTime =
      new Date(clan.deletedAt).getTime();

    const permanentDeleteTime =
      deletionTime + THIRTY_DAYS;

    if (Date.now() >= permanentDeleteTime) {
      return res.status(400).json({
        message: "Clan restoration period has expired",
      });
    }

    clan.isDeleted = false;
    clan.deletedAt = null;

    await clan.save();

    res.status(200).json({
      message: "Clan restored successfully",
      clan,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Regenerate clan invite code //
export const regenerateClanInvite = async (req, res) => {
  try {
    const { clanId } = req.params;

    const clan = await Clan.findOne({
      _id: clanId,
      isDeleted: false,
    });

    if (!clan) {
      return res.status(404).json({
        message: "Clan not found",
      });
    }

    // Only leader can regenerate invite code
    if (clan.leader.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Only the clan leader can regenerate the invite code",
      });
    }

    let inviteCode;

    do {
      inviteCode = nanoid(10);
    } while (await Clan.exists({ inviteCode }));

    clan.inviteCode = inviteCode;

    await clan.save();

    res.status(200).json({
      message: "Clan invite code regenerated successfully",
      inviteCode,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

