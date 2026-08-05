import ClanInvite from "./clanInvite.model.js";
import Clan from "../clan/clan.model.js";
import ClanMember from "../clanMember/clanMember.model.js";
import Friend from "../friend/friend.model.js";
import User from "../user/user.model.js";

// Send invite //
export const sendClanInvite = async (req, res) => {
  try {
    const { clanId, receiverId } = req.body;

    if (!receiverId) {
      return res.status(400).json({
        message: "Receiver ID is required",
      });
    }

    // Find clan
    const clan = await Clan.findOne({
      _id: clanId,
      isDeleted: false,
    });

    if (!clan) {
      return res.status(404).json({
        message: "Clan not found",
      });
    }

    // Sender must belong to the clan
    const senderMembership = await ClanMember.findOne({
      clan: clanId,
      user: req.user._id,
    });

    if (!senderMembership) {
      return res.status(403).json({
        message: "You are not a member of this clan",
      });
    }

    // Permission check
    if (
      !["leader", "coLeader", "officer"].includes(
        senderMembership.role
      )
    ) {
      return res.status(403).json({
        message: "You do not have permission to invite members",
      });
    }

    // Cannot invite yourself
    if (receiverId === req.user._id.toString()) {
      return res.status(400).json({
        message: "You cannot invite yourself",
      });
    }

    // Receiver exists
    const receiver = await User.findById(receiverId);

    if (!receiver) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Sender and receiver must be friends
    const friendship = await Friend.findOne({
      $or: [
        {
          sender: req.user._id,
          receiver: receiverId,
        },
        {
          sender: receiverId,
          receiver: req.user._id,
        },
      ],
      status: "accepted",
    });

    if (!friendship) {
      return res.status(400).json({
        message: "You can only invite friends",
      });
    }

    // Receiver already belongs to an active clan?
    const receiverMembership = await ClanMember.findOne({
      user: receiverId,
    }).populate("clan");

    if (
      receiverMembership &&
      receiverMembership.clan &&
      !receiverMembership.clan.isDeleted
    ) {
      return res.status(400).json({
        message: "User already belongs to a clan",
      });
    }

    // Existing pending invite?
    const existingInvite = await ClanInvite.findOne({
      clan: clanId,
      receiver: receiverId,
      status: "pending",
    });

    if (existingInvite) {
      return res.status(400).json({
        message: "User already has a pending invite",
      });
    }

    // Clan full?
    const memberCount = await ClanMember.countDocuments({
      clan: clanId,
    });

    if (memberCount >= clan.memberLimit) {
      return res.status(400).json({
        message: "Clan is full",
      });
    }

    const invite = await ClanInvite.create({
      clan: clanId,
      sender: req.user._id,
      receiver: receiverId,
    });

    res.status(201).json({
      message: "Clan invite sent successfully",
      invite,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get recieved invites //
export const getMyClanInvites = async (req, res) => {
  try {
    const invites = await ClanInvite.find({
      receiver: req.user._id,
      status: "pending",
    })
      .populate("clan", "name tag")
      .populate("sender", "username displayName avatar")
      .sort({ createdAt: -1 });

    res.status(200).json({
      invites,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Accept invite //
export const acceptClanInvite = async (req, res) => {
  try {
    const { inviteId } = req.params;

    const invite = await ClanInvite.findById(inviteId);

    if (!invite) {
      return res.status(404).json({
        message: "Invite not found",
      });
    }

    // Only receiver can accept
    if (invite.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Not authorized",
      });
    }

    if (invite.status !== "pending") {
      return res.status(400).json({
        message: "Invite is no longer pending",
      });
    }

    // Expired?
    if (invite.expiresAt < new Date()) {
      invite.status = "expired";

      await invite.save();

      return res.status(400).json({
        message: "Invite has expired",
      });
    }

    const clan = await Clan.findOne({
      _id: invite.clan,
      isDeleted: false,
    });

    if (!clan) {
      return res.status(404).json({
        message: "Clan not found",
      });
    }

    // Check existing clan membership
    const existingMembership = await ClanMember.findOne({
      user: req.user._id,
    }).populate("clan");

    let oldDeletedMembership = null;

    if (existingMembership?.clan) {
      const oldClan = existingMembership.clan;

      if (!oldClan.isDeleted) {
        return res.status(400).json({
          message: "You are already in a clan",
        });
      }

      if (
        oldClan.leader.toString() === req.user._id.toString()
      ) {
        return res.status(400).json({
          message:
            "Restore your deleted clan or wait for permanent deletion before joining another clan.",
        });
      }

      oldDeletedMembership = existingMembership;
    }

    const memberCount = await ClanMember.countDocuments({
      clan: clan._id,
    });

    if (memberCount >= clan.memberLimit) {
      return res.status(400).json({
        message: "Clan is full",
      });
    }

    if (oldDeletedMembership) {
      await ClanMember.deleteOne({
        _id: oldDeletedMembership._id,
      });
    }

    await ClanMember.create({
      clan: clan._id,
      user: req.user._id,
      role: "member",
    });

    invite.status = "accepted";

    await invite.save();

    res.status(200).json({
      message: "Clan invite accepted successfully",
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Reject invite //
export const rejectClanInvite = async (req, res) => {
  try {
    const { inviteId } = req.params;

    const invite = await ClanInvite.findById(inviteId);

    if (!invite) {
      return res.status(404).json({
        message: "Invite not found",
      });
    }

    if (invite.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Not authorized",
      });
    }

    if (invite.status !== "pending") {
      return res.status(400).json({
        message: "Invite is no longer pending",
      });
    }

    invite.status = "rejected";

    await invite.save();

    res.status(200).json({
      message: "Clan invite rejected successfully",
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

