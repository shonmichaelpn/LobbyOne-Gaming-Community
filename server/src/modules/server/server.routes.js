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
    leaveServer,
    regenerateInvite,
} from "./server.controller.js";

const router = express.Router();

router.post("/", protect, createServer);
router.get("/", protect, getMyServers);
router.get("/trash", protect, getTrashServers);
router.post("/join/:inviteCode", protect, joinServer);

router.get("/:serverId", protect, getServerById);
router.put("/:serverId", protect, updateServer);
router.delete("/:serverId", protect, deleteServer);
router.put("/:serverId/restore", protect, restoreServer);

router.put("/:serverId/invite", protect, regenerateInvite);
router.put("/:serverId/leave", protect, leaveServer);

export default router;