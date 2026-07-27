import express from "express";
import protect from "../../middleware/protect.js";
import { 
    sendFriendRequest,
    getFriendRequests,
    acceptFriendRequest,
    rejectFriendRequest,
    getFriends,
} from "./friend.controller.js";

const router = express.Router();

router.post("/request/:userId", protect, sendFriendRequest);

router.get("/requests", protect, getFriendRequests);

router.put("/accept/:requestId", protect, acceptFriendRequest);

router.put("/reject/:requestId", protect, rejectFriendRequest);

router.get("/", protect, getFriends);

export default router;