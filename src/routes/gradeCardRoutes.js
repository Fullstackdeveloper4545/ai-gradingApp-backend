const express = require("express");

const {
  createGradeCard,
  listMyGradeCards,
  listAllGradeCards,
  updateGradeResult,
  runAiSummary,
  deleteGradeCard
} = require("../controllers/gradeCardController");
const { requireAuth, requireAdmin } = require("../middlewares/auth");

const router = express.Router();

router.post("/", requireAuth, createGradeCard);
router.get("/me", requireAuth, listMyGradeCards);
router.delete("/:id", requireAuth, deleteGradeCard);

router.get("/", requireAuth, requireAdmin, listAllGradeCards);
router.patch("/:id/grade", requireAuth, requireAdmin, updateGradeResult);
router.post("/:id/ai-summary", requireAuth, requireAdmin, runAiSummary);

module.exports = router;
