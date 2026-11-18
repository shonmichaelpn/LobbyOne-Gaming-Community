import express from "express";
import protect from "../../middleware/protect.js";
import { 
    createServer,
    getMyServers,
    getServerById,
    updateServer,
    deleteServer,
    restoreServer,
    getTrashServers,
    joinServer,
    joinPublicServer,
    leaveServer,
    regenerateInvite,
    banMember,
    unbanMember,
    exploreServers,
    kickMember,
    transferOwnership,
} from "./server.controller.js";

const router = express.Router();

router.post("/", protect, createServer);
router.get("/", protect, getMyServers);
router.get("/trash", protect, getTrashServers);
router.post("/join/:inviteCode", protect, joinServer);
router.post("/:serverId/join", protect, joinPublicServer);
router.post("/:serverId/ban/:memberId", protect, banMember);
router.get("/explore", protect, exploreServers);

router.get("/:serverId", protect, getServerById);
router.put("/:serverId", protect, updateServer);

router.patch("/:serverId/transfer", protect, transferOwnership);

router.delete("/:serverId/ban/:memberId", protect, unbanMember);
router.delete("/:serverId/members/:memberId", protect, kickMember);
router.delete("/:serverId", protect, deleteServer);
router.put("/:serverId/restore", protect, restoreServer);

router.put("/:serverId/invite", protect, regenerateInvite);
router.put("/:serverId/leave", protect, leaveServer);

export default router;