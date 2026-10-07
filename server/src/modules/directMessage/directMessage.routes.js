import express from "express";

import protect from "../../middleware/protect.js";

import {
  sendDirectMessage,
  getDirectMessages,
  editDirectMessage,
  deleteDirectMessage,
  toggleReaction,
} from "./directMessage.controller.js";

const router = express.Router();

router.get("/conversation/:userId", protect, getDirectMessages);

router.post("/", protect, sendDirectMessage);

router.patch("/:messageId", protect, editDirectMessage);

router.delete("/:messageId", protect, deleteDirectMessage);

router.post("/:messageId/reaction", protect, toggleReaction);

export default router;
