import express from "express";
import protect from "../../middleware/protect.js";
import {
  sendChannelMessage,
  getChannelMessages,
  editChannelMessage,
  deleteChannelMessage,
  toggleReaction,
} from "./channelMessage.controller.js";

const router = express.Router();

router.post("/", protect, sendChannelMessage);
router.get("/:channelId", protect, getChannelMessages);
router.patch("/:messageId", protect, editChannelMessage);
router.delete("/:messageId", protect, deleteChannelMessage);
router.post("/:messageId/reaction", protect, toggleReaction);

export default router;
