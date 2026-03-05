const express = require("express");
const {
  register,
  verifyEmail,
  login,
  adminLogin,
  requestMagicLink,
  verifyMagicLink,
  forgotPassword,
  verifyForgotPasswordOtp,
  resetPassword
} = require("../controllers/authController");

const router = express.Router();

router.post("/register", register);
router.post("/reister", register);
router.get("/verify-email", verifyEmail);
router.post("/login", login);
router.post("/admin/login", adminLogin);
router.post("/magic-link/request", requestMagicLink);
router.get("/magic-link/verify", verifyMagicLink);
router.post("/forgot-password", forgotPassword);
router.post("/forgot-password/verify-otp", verifyForgotPasswordOtp);
router.post("/forgot-password/reset", resetPassword);
router.post("/change-password", resetPassword);

module.exports = router;
