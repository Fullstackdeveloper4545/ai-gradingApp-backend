const GradeCard = require("../models/GradeCard");
const { createGradeSummary } = require("../utils/openai");

const createGradeCard = async (req, res, next) => {
  try {
    const { title, setName, condition, frontImageUrl, backImageUrl } = req.body;
    if (!title || !frontImageUrl) {
      return res
        .status(400)
        .json({ success: false, message: "title and frontImageUrl are required" });
    }

    const gradeCard = await GradeCard.create({
      owner: req.user._id,
      title: String(title).trim(),
      setName: String(setName || "").trim(),
      condition: String(condition || "").trim(),
      frontImageUrl: String(frontImageUrl).trim(),
      backImageUrl: String(backImageUrl || "").trim()
    });

    return res.status(201).json({
      success: true,
      message: "Grade card submitted successfully",
      data: gradeCard
    });
  } catch (error) {
    return next(error);
  }
};

const listMyGradeCards = async (req, res, next) => {
  try {
    const cards = await GradeCard.find({ owner: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: cards });
  } catch (error) {
    return next(error);
  }
};

const listAllGradeCards = async (_req, res, next) => {
  try {
    const cards = await GradeCard.find()
      .populate("owner", "firstName lastName email profileImageUrl")
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: cards });
  } catch (error) {
    return next(error);
  }
};

const updateGradeResult = async (req, res, next) => {
  try {
    const { status, score, notes } = req.body;
    const payload = {};
    if (status) {
      payload.status = status;
    }
    if (typeof score === "number") {
      payload.score = score;
    }
    if (typeof notes === "string") {
      payload.notes = notes.trim();
    }

    const card = await GradeCard.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });
    if (!card) {
      return res.status(404).json({ success: false, message: "Grade card not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Grade card updated successfully",
      data: card
    });
  } catch (error) {
    return next(error);
  }
};

const runAiSummary = async (req, res, next) => {
  try {
    const card = await GradeCard.findById(req.params.id);
    if (!card) {
      return res.status(404).json({ success: false, message: "Grade card not found" });
    }

    const aiResult = await createGradeSummary({
      title: card.title,
      setName: card.setName,
      condition: card.condition,
      notes: card.notes,
      score: card.score
    });

    if (!aiResult.success) {
      return res.status(500).json({ success: false, message: aiResult.reason || "AI summary failed" });
    }

    card.aiSummary = aiResult.summary;
    await card.save();

    return res.status(200).json({
      success: true,
      message: "AI summary generated successfully",
      data: card
    });
  } catch (error) {
    return next(error);
  }
};

const deleteGradeCard = async (req, res, next) => {
  try {
    const card = await GradeCard.findById(req.params.id);
    if (!card) {
      return res.status(404).json({ success: false, message: "Grade card not found" });
    }

    const isOwner = req.auth.role === "user" && String(card.owner) === String(req.user._id);
    const isAdmin = req.auth.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: "Not allowed to delete this card" });
    }

    await GradeCard.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: "Grade card deleted successfully" });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createGradeCard,
  listMyGradeCards,
  listAllGradeCards,
  updateGradeResult,
  runAiSummary,
  deleteGradeCard
};
