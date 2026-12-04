const Term = require("../models/Term");
const mongoose = require("mongoose");

const createTerm = async (req, res) => {
  try {
    const { termName } = req.body;
    if (!termName) {
      return res
        .status(400)
        .json({ success: false, message: "Term name is required" });
    }
    const normalizedTerm = termName.trim();
    const existingTerm = await Term.findOne({
      termName: normalizedTerm,
      schoolId: req.user.schoolId,
    });
    if (existingTerm) {
      return res
        .status(409)
        .json({ success: false, message: "Term already exists." });
    }
    const term = await Term.create({
      termName: normalizedTerm,
      schoolId: req.user.schoolId,
    });
    return res
      .status(201)
      .json({ success: true, message: "Term created successfully.", term });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const getAllTerms = async (req, res) => {
  try {
    const terms = await Term.find({ schoolId: req.user.schoolId }).sort({
      termName: 1,
    });
    return res.status(200).json({ success: true, count: terms.length, terms });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const getTermById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid Term ID." });
    }
    const term = await Term.findOne({ _id: id, schoolId: req.user.schoolId });
    if (!term) {
      return res
        .status(404)
        .json({ success: false, message: "Term not found" });
    }
    return res.status(200).json({ success: true, term });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const updateTerm = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid Term ID." });
    }
    const termData = await Term.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    });
    if (!termData) {
      return res
        .status(404)
        .json({ success: false, message: "Term not found." });
    }
    const { termName } = req.body;
    if (!termName) {
      return res
        .status(400)
        .json({ success: false, message: "Term name required" });
    }
    const normalizedTermName = termName.trim();
    const existingTerm = await Term.findOne({
      termName: normalizedTermName,
      schoolId: req.user.schoolId,
      _id: { $ne: termData._id },
    });
    if (existingTerm) {
      return res
        .status(409)
        .json({ success: false, message: "Term already exists." });
    }
    termData.termName = normalizedTermName;
    await termData.save();
    return res
      .status(200)
      .json({
        success: true,
        message: "Term updated successfully",
        term: termData,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const setCurrentTerm = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "invalid Term ID." });
    }
    const term = await Term.findOne({ _id: id, schoolId: req.user.schoolId });
    if (!term) {
      return res
        .status(400)
        .json({ success: false, message: "Term not found" });
    }
    await Term.updateMany(
      { schoolId: req.user.schoolId },
      { isCurrent: false },
    );
    term.isCurrent = true;
    await term.save();
    return res
      .status(200)
      .json({
        success: true,
        message: "Current term updated successfully",
        term,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const deleteTerm = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid Term ID." });
    }
    const termData = await Term.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    });
    if (!termData) {
      return res
        .status(404)
        .json({ success: false, message: "Term not found." });
    }
    if (termData.isCurrent) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            "Cannot delete the current term. Set another term as current first.",
        });
    }
    await Term.deleteOne({ _id: id, schoolId: req.user.schoolId });
    return res
      .status(200)
      .json({ success: true, message: "Term deleted successfully." });
  } catch (error) {
    console.error("Delete term error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

module.exports = {
  createTerm,
  getAllTerms,
  getTermById,
  updateTerm,
  setCurrentTerm,
  deleteTerm,
};
