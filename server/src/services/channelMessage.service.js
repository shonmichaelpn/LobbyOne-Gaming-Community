import ChannelMessage from "../modules/channelMessage/channelMessage.model.js";
import Channel from "../modules/channel/channel.model.js";
import Server from "../modules/server/server.model.js";
import AppError from "../utils/appError.js";

const getPopulatedMessage = async (messageId) => {
  return await ChannelMessage.findById(messageId)
    .populate("sender", "username displayName avatar")
    .populate("reactions.user", "username displayName avatar")
    .populate({
      path: "replyTo",
      select: "content sender isDeleted",
      populate: {
        path: "sender",
        select: "username displayName avatar",
      },
    });
};

const validateChannelAccess = async ({ channelId, userId }) => {
  const channel = await Channel.findOne({
    _id: channelId,
    isDeleted: false,
  })
    .select("server type")
    .lean();

  if (!channel) {
    throw new AppError("Channel not found", 404);
  }

  if (channel.type !== "text") {
    throw new AppError("Only text channels support messages", 400);
  }

  const server = await Server.findOne({
    _id: channel.server,
    isDeleted: false,
    members: userId,
  })
    .select("_id")
    .lean();

  if (!server) {
    const serverExists = await Server.exists({
      _id: channel.server,
      isDeleted: false,
    });
    if (!serverExists) {
      throw new AppError("Server not found", 404);
    }
    throw new AppError("You are not a member of this server", 403);
  }

  return { channel, server };
};

export const sendChannelMessage = async ({
  serverId,
  channelId,
  senderId,
  content,
  replyTo = null,
  attachments = [],
  mentions = [],
}) => {
  const { channel, server } = await validateChannelAccess({
    channelId,
    userId: senderId,
  });

  if (server._id.toString() !== serverId.toString()) {
    throw new AppError("Channel does not belong to the selected server", 400);
  }

  const trimmedContent = content?.trim() || "";
  const hasContent = trimmedContent.length > 0;
  const hasAttachments = attachments.length > 0;

  if (!hasContent && !hasAttachments) {
    throw new AppError("Message must contain text or at least one attachment", 400);
  }

  if (replyTo) {
    const replyMessage = await ChannelMessage.findOne({
      _id: replyTo,
      channel: channelId,
    }).select("_id");

    if (!replyMessage) {
      throw new AppError("Reply message not found in this channel", 404);
    }
  }

  const message = await ChannelMessage.create({
    server: serverId,
    channel: channelId,
    sender: senderId,
    content: trimmedContent,
    replyTo,
    attachments,
    mentions,
  });

  return await getPopulatedMessage(message._id);
};

export const getChannelMessages = async ({ channelId, userId, page, limit }) => {
  const skip = (page - 1) * limit;

  await validateChannelAccess({ channelId, userId });

  const messages = await ChannelMessage.find({
    channel: channelId,
    isDeleted: false,
  })
    .populate("sender", "username displayName avatar")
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
    .limit(limit + 1)
    .lean();

  const hasNextPage = messages.length > limit;
  if (hasNextPage) {
    messages.pop();
  }

  const formattedMessages = messages.reverse().map((message) => {
    if (message.isDeleted) {
      message.content = "This message was deleted.";
      message.attachments = [];
      message.mentions = [];
    }

    if (message.replyTo?.isDeleted) {
      message.replyTo.content = "This message was deleted.";
    }

    return message;
  });

  return {
    messages: formattedMessages,
    pagination: {
      page,
      limit,
      hasNextPage,
    },
  };
};

export const editChannelMessage = async ({ messageId, userId, content }) => {
  const trimmedContent = content?.trim() || "";
  if (!trimmedContent) {
    throw new AppError("Message content is required", 400);
  }

  const message = await ChannelMessage.findOne({
    _id: messageId,
    isDeleted: false,
  });

  if (!message) {
    throw new AppError("Message not found", 404);
  }

  if (message.sender.toString() !== userId.toString()) {
    throw new AppError("You can only edit your own messages", 403);
  }

  if (message.content === trimmedContent) {
    throw new AppError("Message content is unchanged", 400);
  }

  message.content = trimmedContent;
  message.isEdited = true;
  message.editedAt = new Date();

  await message.save();

  return await getPopulatedMessage(message._id);
};

export const deleteChannelMessage = async ({ messageId, userId }) => {
  const message = await ChannelMessage.findById(messageId);

  if (!message) {
    throw new AppError("Message not found", 404);
  }

  if (message.isDeleted) {
    throw new AppError("Message already deleted", 400);
  }

  if (message.sender.toString() !== userId.toString()) {
    throw new AppError("You can only delete your own messages", 403);
  }

  message.isDeleted = true;
  message.deletedAt = new Date();
  message.deletedBy = userId;
 
  await message.save();

  return await getPopulatedMessage(messageId);
};

export const toggleReaction = async ({ messageId, userId, emoji }) => {
  if (!emoji) {
    throw new AppError("Emoji is required", 400);
  }

  const message = await ChannelMessage.findById(messageId);

  if (!message) {
    throw new AppError("Message not found", 404);
  }

  if (message.isDeleted) {
    throw new AppError("Cannot react to a deleted message", 400);
  }

  const { server } = await validateChannelAccess({
    channelId: message.channel,
    userId,
  });

  if (message.server.toString() !== server._id.toString()) {
    throw new AppError("Message does not belong to this server", 400);
  }

  const reactionIndex = message.reactions.findIndex(
    (reaction) => reaction.user.toString() === userId.toString()
  );

  if (reactionIndex === -1) {
    message.reactions.push({ user: userId, emoji });
  } else if (message.reactions[reactionIndex].emoji === emoji) {
    message.reactions.splice(reactionIndex, 1);
  } else {
    message.reactions[reactionIndex].emoji = emoji;
  }

  await message.save();

  return await getPopulatedMessage(messageId);
};
