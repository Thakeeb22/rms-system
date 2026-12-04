const Session = require("../models/Session");
const mongoose = require("mongoose");

const createSession = async (req, res) => {
  try {
    const { sessionName } = req.body;
    if (!sessionName) {
      return res
        .status(400)
        .json({ success: false, message: "Session name is required" });
    }
    const normalizedSession = sessionName.trim().toUpperCase();
    const existingSession = await Session.findOne({
      sessionName: normalizedSession,
      schoolId: req.user.schoolId,
    });
    if (existingSession) {
      return res
        .status(409)
        .json({ success: false, message: "Session already exists." });
    }
    const session = await Session.create({
      sessionName: normalizedSession,
      schoolId: req.user.schoolId,
    });
    return res
      .status(201)
      .json({
        success: true,
        message: "Session created successfully.",
        session,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const getAllSessions = async (req, res) => {
  try {
    const sessions = await Session.find({ schoolId: req.user.schoolId }).sort({
      sessionName: 1,
    });
    return res
      .status(200)
      .json({ success: true, count: sessions.length, sessions });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const getSessionById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid Session ID." });
    }
    const session = await Session.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    });
    if (!session) {
      return res
        .status(404)
        .json({ success: false, message: "Session not found" });
    }
    return res.status(200).json({ success: true, session });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const updateSession = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid Session ID." });
    }
    const sessionData = await Session.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    });
    if (!sessionData) {
      return res
        .status(404)
        .json({ success: false, message: "Session not found." });
    }
    const { sessionName } = req.body;
    if (!sessionName) {
      return res
        .status(400)
        .json({ success: false, message: "Session name required" });
    }
    const normalizedSessionName = sessionName.trim().toUpperCase();
    const existingSession = await Session.findOne({
      sessionName: normalizedSessionName,
      schoolId: req.user.schoolId,
      _id: { $ne: sessionData._id },
    });
    if (existingSession) {
      return res
        .status(409)
        .json({ success: false, message: "Session already exists." });
    }
    sessionData.sessionName = normalizedSessionName;
    await sessionData.save();
    return res
      .status(200)
      .json({
        success: true,
        message: "Session updated successfully",
        session: sessionData,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const setCurrentSession = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid Session ID." });
    }
    const session = await Session.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    });
    if (!session) {
      return res
        .status(404)
        .json({ success: false, message: "Session not found" });
    }
    await Session.updateMany(
      { schoolId: req.user.schoolId },
      { isCurrent: false },
    );
    session.isCurrent = true;
    await session.save();
    return res
      .status(200)
      .json({
        success: true,
        message: "Current session updated successfully",
        session,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const deleteSession = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid Session ID." });
    }
    const sessionData = await Session.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    });
    if (!sessionData) {
      return res
        .status(404)
        .json({ success: false, message: "Session not found." });
    }
    if (sessionData.isCurrent) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            "Cannot delete the current session. Set another session as current first.",
        });
    }
    await Session.deleteOne({ _id: id, schoolId: req.user.schoolId });
    return res
      .status(200)
      .json({ success: true, message: "Session deleted successfully." });
  } catch (error) {
    console.error("Delete session error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

module.exports = {
  createSession,
  getAllSessions,
  getSessionById,
  updateSession,
  setCurrentSession,
  deleteSession,
};
