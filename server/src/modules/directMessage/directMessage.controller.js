import {
  sendDirectMessage as sendDirectMessageService,
  getDirectMessages as getDirectMessagesService,
  editDirectMessage as editDirectMessageService,
  deleteDirectMessage as deleteDirectMessageService,
  toggleReaction as toggleReactionService,
} from "../../services/directMessage.service.js";

const broadcastDirectMessage = (req, event, directMessage) => {
  const io = req.app.get("io");
  const participantIds = [directMessage.sender, directMessage.receiver]
    .map((participant) => participant?._id ?? participant)
    .filter(Boolean)
    .map((participantId) => participantId.toString());

  for (const participantId of new Set(participantIds)) {
    io.to(`user:${participantId}`).emit(event, directMessage);
  }
};

// Send DM
export const sendDirectMessage = async (req, res, next) => {
  try {
    const { receiverId, content, replyTo, attachments, mentions } = req.body;

    const directMessage = await sendDirectMessageService({
      senderId: req.user._id,
      receiverId,
      content,
      replyTo,
      attachments: attachments ?? [],
      mentions: mentions ?? [],
    });

    broadcastDirectMessage(req, "direct:message", directMessage);

    res.status(201).json({
      message: "Message sent successfully",
      directMessage,
    });
  } catch (error) {
    next(error);
  }
};

// Get conversation
export const getDirectMessages = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const page = Math.max(Number(req.query.page) || 1, 1);

    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);

    const result = await getDirectMessagesService({
      userId: req.user._id,
      otherUserId: userId,
      page,
      limit,
    });

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// Edit DM
export const editDirectMessage = async (req, res, next) => {
  try {
    const { messageId } = req.params;

    const { content } = req.body;

    const directMessage = await editDirectMessageService({
      messageId,
      userId: req.user._id,
      content,
    });

    broadcastDirectMessage(req, "direct:message:updated", directMessage);

    res.status(200).json({
      message: "Message updated successfully",
      directMessage,
    });
  } catch (error) {
    next(error);
  }
};

// Delete DM
export const deleteDirectMessage = async (req, res, next) => {
  try {
    const { messageId } = req.params;

    const directMessage = await deleteDirectMessageService({
      messageId,
      userId: req.user._id,
    });

    broadcastDirectMessage(req, "direct:message:deleted", directMessage);

    res.status(200).json({
      message: "Message deleted successfully",
      directMessage,
    });
  } catch (error) {
    next(error);
  }
};

// Toggle reaction
export const toggleReaction = async (req, res, next) => {
  try {
    const { messageId } = req.params;

    const { emoji } = req.body;

    const directMessage = await toggleReactionService({
      messageId,
      userId: req.user._id,
      emoji,
    });

    broadcastDirectMessage(req, "direct:message:reaction", directMessage);

    res.status(200).json({
      message: "Reaction updated successfully",
      directMessage,
    });
  } catch (error) {
    next(error);
  }
};
