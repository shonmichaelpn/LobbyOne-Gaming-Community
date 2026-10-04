import ClanMessage from "./clanMessage.model.js";

import {
    sendClanMessage as sendClanMessageService,
    getClanMessages as getClanMessagesService,
    editClanMessage as editClanMessageService,
    deleteClanMessage as deleteClanMessageService,
    toggleReaction as toggleReactionService,
} from "../../services/clanMessage.service.js";

// Send clan message //
export const sendClanMessage = async (req, res, next) => {
  try {
    const clanMessage = await sendClanMessageService({
      clanId: req.body.clanId,
      senderId: req.user._id,
      content: req.body.content,
      replyTo: req.body.replyTo,
      attachments: req.body.attachments,
      mentions: req.body.mentions,
    });

    res.status(201).json({
      message: "Message sent successfully",
      clanMessage,
    });

  } catch (error) {
    next(error);
  }
};

// Get clan messages //
export const getClanMessages = async (req, res, next) => {
  try {
    const { clanId } = req.params;

    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit) || 50, 1),
      100
    );

    const result = await getClanMessagesService({
      clanId,
      userId: req.user._id,
      page,
      limit,
    });

    res.status(200).json(result);

  } catch (error) {
    next(error);
  }
};

// Edit clan message //
export const editClanMessage = async (
  req,
  res,
  next
) => {
  try {

    const clanMessage =
      await editClanMessageService({
        messageId: req.params.messageId,
        userId: req.user._id,
        content: req.body.content,
      });

    const io = req.app.get("io");

io.to(`clan:${clanMessage.clan.toString()}`).emit(
  "clan:message:updated",
  clanMessage
);

    res.status(200).json({
      message: "Message updated successfully",
      clanMessage,
    });

  } catch (error) {
    next(error);
  }
};

// Delete clan message //
export const deleteClanMessage = async (
  req,
  res,
  next
) => {
  try {
    const clanMessage =
      await deleteClanMessageService({
        messageId: req.params.messageId,
        userId: req.user._id,
      });

    const io = req.app.get("io");

    console.log(
      "🗑️ Broadcasting deleted message:",
      clanMessage._id.toString()
    );

    io.to(
      `clan:${clanMessage.clan.toString()}`
    ).emit(
      "clan:message:deleted",
      clanMessage
    );

    res.status(200).json({
      message: "Message deleted successfully",
      clanMessage,
    });

  } catch (error) {
    next(error);
  }
};

// Add / remove reaction //
export const toggleReaction = async (
  req,
  res,
  next
) => {
  try {

    const clanMessage =
      await toggleReactionService({
        messageId: req.params.messageId,
        userId: req.user._id,
        emoji: req.body.emoji,
      });

    const io = req.app.get("io");

    console.log(
      "🔄 Broadcasting reaction update for message:",
      clanMessage._id.toString()
    );

    io.to(
      `clan:${clanMessage.clan.toString()}`
    ).emit(
      "clan:message:reaction",
      clanMessage,
    );

    res.status(200).json({
      message: "Reaction updated successfully",
      clanMessage,
    });

  } catch (error) {
    next(error);
  }
};

