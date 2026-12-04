const mongoose = require("mongoose");
const termSchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: [true, "School ID is required"],
      index: true,
    },
    termName: {
      type: String,
      required: [true, "Term Name is required"],
      enum: ["First Term", "Second Term", "Third Term"],
      
      trim: true,
    },
    isCurrent: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);
module.exports = mongoose.model("Term", termSchema);
