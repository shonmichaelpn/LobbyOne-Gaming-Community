import express from "express";
import protect from "../../middleware/protect.js";

import {
  sendClanInvite,
  getMyClanInvites,
  acceptClanInvite,
  rejectClanInvite,
} from "./clanInvite.controller.js";

const router = express.Router();
router.get("/", protect, getMyClanInvites);
router.post("/", protect, sendClanInvite);
router.put("/:inviteId/accept", protect, acceptClanInvite);
router.put("/:inviteId/reject", protect, rejectClanInvite);

export default router;