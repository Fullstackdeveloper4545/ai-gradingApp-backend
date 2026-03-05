const mongoose = require("mongoose");

const gradeCardSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    setName: {
      type: String,
      default: "",
      trim: true
    },
    condition: {
      type: String,
      default: "",
      trim: true
    },
    frontImageUrl: {
      type: String,
      required: true
    },
    backImageUrl: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      enum: ["submitted", "in_review", "graded"],
      default: "submitted"
    },
    score: {
      type: Number,
      min: 0,
      max: 10
    },
    notes: {
      type: String,
      default: ""
    },
    aiSummary: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("GradeCard", gradeCardSchema);
