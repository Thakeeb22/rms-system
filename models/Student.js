const mongoose = require("mongoose");
const crypto = require("crypto");

const studentSchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: [true, "School ID is required"],
      index: true,
    },
    admissionNumber: {
      type: String,
      required: [true, "Admission Number is required"],
      trim: true,
      uppercase: true,
    },
    fullname: {
      type: String,
      required: [true, "Student Name is required"],
      trim: true,
    },
    guardianName: {
      type: String,
      required: [true, "Guardian Name is required"],
      trim: true,
    },
    gender: {
      type: String,
      enum: ["Male", "Female"],
      required: true,
    },
    dateOfBirth: {
      type: Date,
      required: true,
    },
    guardianPhone: {
      type: String,
      required: true,
      trim: true,
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    status: {
      type: String,
      enum: ["Active", "Graduated", "Transferred"],
      default: "Active",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    qrToken: {
      type: String,
      unique: true,
      required: true,
      immutable: true,
      index: true,
      default: () =>
        "EDU-" + crypto.randomBytes(12).toString("hex").toUpperCase(),
    },
    photo: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);
module.exports = mongoose.model("Student", studentSchema);
