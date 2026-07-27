import express from "express";
import protect from "../../middleware/protect.js";
import { 
    getServerChannels,
    createChannel,
} from "./channel.controller.js";

const router = express.Router();

router.get("/server/:serverId", protect, getServerChannels);
router.post("/server/:serverId", protect, createChannel);

export default router;