const express = require("express");
const studentRoutes = require("./studentRoutes");
const authRoutes = require("./authRoutes");
const userRoutes = require("./userRoutes");
const gradeCardRoutes = require("./gradeCardRoutes");

const router = express.Router();

router.get("/health", (req, res) => {
  res.status(200).json({ success: true, message: "API is healthy" });
});

router.use("/students", studentRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/grade-cards", gradeCardRoutes);

module.exports = router;
