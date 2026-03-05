const express = require("express");

const {
  getMyProfile,
  updateMyProfile,
  uploadProfileImage,
  listUsers,
  getUserById,
  addUserByAdmin,
  setUserBanStatus,
  setUserVerifyStatus,
  banUserByAdmin,
  unbanUserByAdmin,
  verifyUserByAdmin,
  unverifyUserByAdmin,
  deactivateUserByAdmin,
  deleteUserByAdmin
} = require("../controllers/userController");
const { requireAuth, requireAdmin } = require("../middlewares/auth");

const router = express.Router();

router.get("/me", requireAuth, getMyProfile);
router.patch("/me", requireAuth, updateMyProfile);
router.post("/me/profile-image", requireAuth, uploadProfileImage);

router.get("/", requireAuth, requireAdmin, listUsers);
router.post("/", requireAuth, requireAdmin, addUserByAdmin);
router.get("/:id", requireAuth, requireAdmin, getUserById);
router.patch("/:id/ban-status", requireAuth, requireAdmin, setUserBanStatus);
router.patch("/:id/verify-status", requireAuth, requireAdmin, setUserVerifyStatus);
router.patch("/:id/ban", requireAuth, requireAdmin, banUserByAdmin);
router.patch("/:id/unban", requireAuth, requireAdmin, unbanUserByAdmin);
router.patch("/:id/verify", requireAuth, requireAdmin, verifyUserByAdmin);
router.patch("/:id/unverify", requireAuth, requireAdmin, unverifyUserByAdmin);
router.patch("/:id/deactivate", requireAuth, requireAdmin, deactivateUserByAdmin);
router.delete("/:id", requireAuth, requireAdmin, deleteUserByAdmin);

module.exports = router;
