const mongoose = require("mongoose");
const subjectSchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: [true, "School ID is required"],
      index: true,
    },
    subjectName: {
      type: String,
      required: [true, "Subject Name is required"],
      
      trim: true,
    },
  },
  { timestamps: true },
);
module.exports = mongoose.model("Subject", subjectSchema);
