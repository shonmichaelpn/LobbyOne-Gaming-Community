import express from "express";
import protect from "../../middleware/protect.js";
import { 
    register, 
    login , 
    logout, 
    getMe} from "./auth.controller.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", protect, getMe);

export default router;