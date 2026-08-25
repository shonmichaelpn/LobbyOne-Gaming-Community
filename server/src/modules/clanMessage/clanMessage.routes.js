import express from "express";
import protect from "../../middleware/protect.js";

import {
  sendClanMessage,
  getClanMessages,
  editClanMessage,
  deleteClanMessage,
  toggleReaction,
} from "./clanMessage.controller.js";

const router = express.Router();

router.post("/", protect, sendClanMessage);

router.get("/:clanId", protect, getClanMessages);
router.patch("/:messageId", protect, editClanMessage);
router.delete("/:messageId", protect, deleteClanMessage);
router.post("/:messageId/reaction", protect, toggleReaction);

export default router;