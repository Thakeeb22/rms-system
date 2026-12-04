const mongoose = require("mongoose");
const sessionSchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: [true, "School ID is required"],
      index: true,
    },
    sessionName: {
      type: String,
      required: [true, "Session Name is required"],
      
      trim: true,
      uppercase: true,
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
module.exports = mongoose.model("Session", sessionSchema);
