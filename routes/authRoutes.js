import express from "express";
import { login, getEmailByUsername } from "../controllers/authController.js";
import { sendOtp, verifyOtp, setupAccount, resetPassword, checkEmail } from "../controllers/authSetupController.js";

const router = express.Router();

// POST /api/auth/login
router.post("/login", login);

// GET /api/auth/email/:username
router.get("/email/:username", getEmailByUsername);

// POST /api/auth/send-otp
router.post("/send-otp", sendOtp);

// GET /api/auth/check-email
router.get("/check-email", checkEmail);

// POST /api/auth/verify-otp
router.post("/verify-otp", verifyOtp);

// POST /api/auth/setup-account
router.post("/setup-account", setupAccount);

// POST /api/auth/reset-password
router.post("/reset-password", resetPassword);

export default router;
