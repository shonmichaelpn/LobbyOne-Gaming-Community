import ClanMessage from "../modules/clanMessage/clanMessage.model.js";
import AppError from "../utils/appError.js";

import {
  getActiveClan,
  isClanMember,
} from "../utils/clanHelpers.js";

// Get populated clan message //  -- avoid repeating population logic
const getPopulatedMessage = async (messageId) => {
  return await ClanMessage.findById(messageId)
    .populate(
      "sender",
      "username displayName avatar"
    )
    .populate(
      "reactions.user",
      "username displayName avatar"
    )
    .populate({
      path: "replyTo",
      select: "content sender isDeleted",
      populate: {
        path: "sender",
        select: "username displayName avatar",
      },
    });
};

// Validate clan access and membership // -- avoid repeating validation logic
const validateClanAccess = async (
  clanId,
  userId
) => {

  const clan = await getActiveClan(clanId);

  if (!clan) {
    throw new AppError(
      "Clan not found",
      404
    );
  }

  const membership = await isClanMember(
    clanId,
    userId
  );

  if (!membership) {
    throw new AppError(
      "You are not a member of this clan",
      403
    );
  }
};


export const sendClanMessage = async ({
  clanId,
  senderId,
  content,
  replyTo = null,
  attachments = [],
  mentions = [],
}) => {

  await validateClanAccess(
    clanId,
    senderId
  );

  // Message validation
  const trimmedContent = content?.trim() || "";
  const hasContent = trimmedContent.length > 0;
  const hasAttachments = attachments.length > 0;

  if (!hasContent && !hasAttachments) {
    throw new AppError(
      "Message must contain text or at least one attachment",
      400
    );
  }

  const message = await ClanMessage.create({
    clan: clanId,
    sender: senderId,
    content: trimmedContent,
    replyTo,
    attachments,
    mentions,
  });

  return await getPopulatedMessage(
    message._id
  );
};

export const getClanMessages = async ({
  clanId,
  userId,
  page,
  limit,
}) => {

  const skip = (page - 1) * limit;

  await validateClanAccess(
    clanId,
    userId
  );

  // Total messages
  const totalMessages = await ClanMessage.countDocuments({
    clan: clanId,
  });

  // Fetch latest messages first
  const messages = await ClanMessage.find({
    clan: clanId,
  })
    .populate(
      "sender",
      "username displayName avatar"
    )
    .populate({
      path: "replyTo",
      select: "content sender isDeleted",
      populate: {
          path: "sender",
          select: "username displayName avatar",
      },
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const formattedMessages = messages
  .reverse()
  .map((message) => {
      const msg = message.toObject();

      if (msg.isDeleted) {
          msg.content = "This message was deleted.";
          msg.attachments = [];
          msg.mentions = [];
      }

      if (msg.replyTo?.isDeleted) {
          msg.replyTo.content = "This message was deleted.";
      }

      return msg;
  });

  return {
    messages: formattedMessages,
    pagination: {
      page,
      limit,
      totalMessages,
      totalPages: Math.ceil(totalMessages / limit),
      hasNextPage: page * limit < totalMessages,
    },
  };
};

export const editClanMessage = async ({
  messageId,
  userId,
  content,
}) => {

  const trimmedContent = content?.trim() || "";
  if (!trimmedContent) {
    throw new AppError(
      "Message content is required",
      400
    );
  }

  const message = await ClanMessage.findOne({
    _id: messageId,
    isDeleted: false,
  });

  if (!message) {
    throw new AppError(
      "Message not found",
      404
    );
  }

  if (
    message.sender.toString() !==
    userId.toString()
  ) {
    throw new AppError(
      "You can only edit your own messages",
      403
    );
  }

  if (message.content === trimmedContent) {
    throw new AppError(
      "Message content is unchanged",
      400
    );
  }

  message.content = trimmedContent;
  message.isEdited = true;
  message.editedAt = new Date();

  await message.save();

  return await getPopulatedMessage(
    message._id
  );
};

export const deleteClanMessage = async ({
  messageId,
  userId,
}) => {

  const message = await ClanMessage.findById(messageId);

  if (!message) {
    throw new AppError(
      "Message not found",
      404
    );
  }

  if (message.isDeleted) {
    throw new AppError(
      "Message already deleted",
      400
    );
  }

  if (
    message.sender.toString() !==
    userId.toString()
  ) {
    throw new AppError(
      "You can only delete your own messages",
      403
    );
  }

  message.isDeleted = true;
  message.deletedAt = new Date();
  message.deletedBy = userId;

  await message.save();

  return await getPopulatedMessage(
    messageId
  );
};

export const toggleReaction = async ({
  messageId,
  userId,
  emoji,
}) => {

  if (!emoji) {
    throw new AppError(
      "Emoji is required",
      400
    );
  }

  const message = await ClanMessage.findById(messageId);

  if (!message) {
    throw new AppError(
      "Message not found",
      404
    );
  }

  if (message.isDeleted) {
    throw new AppError(
      "Cannot react to a deleted message",
      400
    );
  }

  // User must belong to the clan
  await validateClanAccess(
    message.clan,
    userId
  );

  const reactionIndex = message.reactions.findIndex(
    (reaction) =>
      reaction.user.toString() ===
      userId.toString()
  );

  if (reactionIndex === -1) {
    message.reactions.push({
      user: userId,
      emoji,
    });

  } else if (
    message.reactions[reactionIndex].emoji === emoji
  ) {

    message.reactions.splice(reactionIndex, 1);

  } else {

    message.reactions[reactionIndex].emoji = emoji;

  }

  await message.save();

  return await getPopulatedMessage(
    messageId
  );
};