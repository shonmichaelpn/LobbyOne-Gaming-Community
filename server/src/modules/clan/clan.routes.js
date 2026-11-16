import express from "express";
import protect from "../../middleware/protect.js";

import {
  createClan,
  getMyClan,
  getPublicClans,
  getClanById,
  updateClan,
  joinClan,
  leaveClan,
  getClanMembers,
  kickClanMember,
  updateMemberRole,
  transferLeadership,
  deleteClan,
  getTrashClan,
  restoreClan,
  regenerateClanInvite,
} from "./clan.controller.js";

const router = express.Router();

router.post("/", protect, createClan);
router.get("/my", protect, getMyClan);
router.get("/trash", protect, getTrashClan);
router.get("/explore", protect, getPublicClans);

router.get("/:clanId", protect, getClanById);
router.patch("/:clanId", protect, updateClan);

router.post("/:clanId/join", protect, joinClan);
router.post("/:clanId/leave", protect, leaveClan);

router.get("/:clanId/members", protect, getClanMembers);
router.delete("/:clanId/members/:memberId", protect, kickClanMember);
router.patch("/:clanId/members/:memberId/role", protect, updateMemberRole);

router.patch("/:clanId/transfer-leadership", protect, transferLeadership);
router.patch("/:clanId/regenerate-invite", protect, regenerateClanInvite);

router.delete("/:clanId", protect, deleteClan);
router.patch("/:clanId/restore", protect, restoreClan);

export default router;