import DirectMessage from "../modules/directMessage/directMessage.model.js";
import User from "../modules/user/user.model.js";
import AppError from "../utils/appError.js";

// Get populated direct message
const getPopulatedMessage = async (messageId) => {
  return await DirectMessage.findById(messageId)
    .populate("sender", "username displayName avatar")
    .populate("receiver", "username displayName avatar")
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

// Validate DM participants
const validateConversationAccess = async (userId, otherUserId) => {
  if (userId.toString() === otherUserId.toString()) {
    throw new AppError("You cannot send a message to yourself", 400);
  }

  const [user, otherUser] = await Promise.all([
    User.findById(userId),
    User.findById(otherUserId),
  ]);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (!otherUser) {
    throw new AppError("Recipient not found", 404);
  }

  return {
    user,
    otherUser,
  };
};

// Send direct message
export const sendDirectMessage = async ({
  senderId,
  receiverId,
  content,
  replyTo = null,
  attachments = [],
  mentions = [],
}) => {
  await validateConversationAccess(senderId, receiverId);

  if (!Array.isArray(attachments) || !Array.isArray(mentions)) {
    throw new AppError("Attachments and mentions must be arrays", 400);
  }

  const trimmedContent = content?.trim() || "";

  const hasContent = trimmedContent.length > 0;

  const hasAttachments = attachments.length > 0;

  if (!hasContent && !hasAttachments) {
    throw new AppError(
      "Message must contain text or at least one attachment",
      400,
    );
  }

  if (replyTo) {
    const replyMessage = await DirectMessage.findOne({
      _id: replyTo,
      $or: [
        { sender: senderId, receiver: receiverId },
        { sender: receiverId, receiver: senderId },
      ],
    }).select("_id");

    if (!replyMessage) {
      throw new AppError("Reply message not found in this conversation", 404);
    }
  }

  const message = await DirectMessage.create({
    sender: senderId,
    receiver: receiverId,
    content: trimmedContent,
    replyTo,
    attachments,
    mentions,
  });

  return await getPopulatedMessage(message._id);
};

// Get conversation messages
export const getDirectMessages = async ({
  userId,
  otherUserId,
  page,
  limit,
}) => {
  const skip = (page - 1) * limit;

  await validateConversationAccess(userId, otherUserId);

  const messages = await DirectMessage.find({
    $or: [
      {
        sender: userId,
        receiver: otherUserId,
      },
      {
        sender: otherUserId,
        receiver: userId,
      },
    ],
  })
    .populate("sender", "username displayName avatar")
    .populate("receiver", "username displayName avatar")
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
    const msg = message;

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
      hasNextPage,
    },
  };
};

// Edit direct message
export const editDirectMessage = async ({ messageId, userId, content }) => {
  const trimmedContent = content?.trim() || "";

  if (!trimmedContent) {
    throw new AppError("Message content is required", 400);
  }

  const message = await DirectMessage.findOne({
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

// Delete direct message
export const deleteDirectMessage = async ({ messageId, userId }) => {
  const message = await DirectMessage.findById(messageId);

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

// Toggle reaction
export const toggleReaction = async ({ messageId, userId, emoji }) => {
  if (typeof emoji !== "string" || !emoji.trim()) {
    throw new AppError("Emoji is required", 400);
  }

  const message = await DirectMessage.findById(messageId);

  if (!message) {
    throw new AppError("Message not found", 404);
  }

  if (message.isDeleted) {
    throw new AppError("Cannot react to a deleted message", 400);
  }

  const isParticipant =
    message.sender.toString() === userId.toString() ||
    message.receiver.toString() === userId.toString();

  if (!isParticipant) {
    throw new AppError("You are not part of this conversation", 403);
  }

  const reactionIndex = message.reactions.findIndex(
    (reaction) => reaction.user.toString() === userId.toString(),
  );

  if (reactionIndex === -1) {
    message.reactions.push({
      user: userId,
      emoji: emoji.trim(),
    });
  } else if (message.reactions[reactionIndex].emoji === emoji.trim()) {
    message.reactions.splice(reactionIndex, 1);
  } else {
    message.reactions[reactionIndex].emoji = emoji.trim();
  }

  await message.save();

  return await getPopulatedMessage(messageId);
};
