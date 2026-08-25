import express from "express";
import protect from "../../middleware/protect.js";
import { 
    getCurrentUser, 
    updateProfile, 
    getUserByUsername, 
    changePassword, 
    searchUsers,
    updateTheme,
} from "./user.controller.js";

const router = express.Router();

router.get("/me", protect, getCurrentUser);

router.put("/profile", protect, updateProfile);

router.put("/change-password", protect, changePassword);

router.get("/search", protect, searchUsers);

router.patch("/theme", protect, updateTheme);

router.get("/:username", getUserByUsername);

export default router;