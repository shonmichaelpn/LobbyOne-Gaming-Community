import express from "express";
import protect from "../../middleware/protect.js";
import { 
    getServerChannels,
    createChannel,
    getChannelById,
    updateChannel,
    deleteChannel,
    reorderChannels,
} from "./channel.controller.js";

const router = express.Router();

router.get("/server/:serverId", protect, getServerChannels);
router.post("/server/:serverId", protect, createChannel);
router.get("/:channelId", protect, getChannelById);
router.patch("/:channelId", protect, updateChannel);
router.delete("/:channelId", protect, deleteChannel);
router.patch("/reorder", protect, reorderChannels);

export default router;