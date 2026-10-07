import {
  sendChannelMessage as sendChannelMessageService,
  getChannelMessages as getChannelMessagesService,
  editChannelMessage as editChannelMessageService,
  deleteChannelMessage as deleteChannelMessageService,
  toggleReaction as toggleReactionService,
} from "../../services/channelMessage.service.js";

export const sendChannelMessage = async (req, res, next) => {
  try {
    const channelMessage = await sendChannelMessageService({
      serverId: req.body.serverId,
      channelId: req.body.channelId,
      senderId: req.user._id,
      content: req.body.content,
      replyTo: req.body.replyTo,
      attachments: req.body.attachments ?? [],
      mentions: req.body.mentions ?? [],
    });

    const io = req.app.get("io");
    io.to(`channel:${channelMessage.channel.toString()}`).emit("server:message", channelMessage);

    res.status(201).json({
      message: "Message sent successfully",
      channelMessage,
    });
  } catch (error) {
    next(error);
  }
};

export const getChannelMessages = async (req, res, next) => {
  try {
    const { channelId } = req.params;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 50, 1), 100);

    const result = await getChannelMessagesService({
      channelId,
      userId: req.user._id,
      page,
      limit,
    });

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const editChannelMessage = async (req, res, next) => {
  try {
    const channelMessage = await editChannelMessageService({
      messageId: req.params.messageId,
      userId: req.user._id,
      content: req.body.content,
    });

    const io = req.app.get("io");
    io.to(`channel:${channelMessage.channel.toString()}`).emit("server:message:updated", channelMessage);

    res.status(200).json({
      message: "Message updated successfully",
      channelMessage,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteChannelMessage = async (req, res, next) => {
  try {
    const channelMessage = await deleteChannelMessageService({
      messageId: req.params.messageId,
      userId: req.user._id,
    });

    const io = req.app.get("io");
    io.to(`channel:${channelMessage.channel.toString()}`).emit("server:message:deleted", channelMessage);

    res.status(200).json({
      message: "Message deleted successfully",
      channelMessage,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleReaction = async (req, res, next) => {
  try {
    const channelMessage = await toggleReactionService({
      messageId: req.params.messageId,
      userId: req.user._id,
      emoji: req.body.emoji,
    });

    const io = req.app.get("io");
    io.to(`channel:${channelMessage.channel.toString()}`).emit("server:message:reaction", channelMessage);

    res.status(200).json({
      message: "Reaction updated successfully",
      channelMessage,
    });
  } catch (error) {
    next(error);
  }
};
