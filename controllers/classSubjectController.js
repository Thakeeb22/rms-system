const mongoose = require("mongoose");
const Class = require("../models/Class");
const Subject = require("../models/Subject");
const ClassSubject = require("../models/classSubject");
const User = require("../models/User");

const assignSubjectToClass = async (req, res) => {
  try {
    const { classId, subjectId, subjectTeacher } = req.body;

    if (!classId || !subjectId) {
      return res.status(400).json({
        success: false,
        message: "Class ID and Subject ID are required.",
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(classId) ||
      !mongoose.Types.ObjectId.isValid(subjectId)
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid Class ID or Subject ID." });
    }

    if (subjectTeacher && !mongoose.Types.ObjectId.isValid(subjectTeacher)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid subject teacher ID." });
    }

    const classData = await Class.findOne({
      _id: classId,
      schoolId: req.user.schoolId,
    });
    if (!classData) {
      return res.status(404).json({ success: false, message: "Class not found." });
    }

    const subjectData = await Subject.findOne({
      _id: subjectId,
      schoolId: req.user.schoolId,
    });
    if (!subjectData) {
      return res.status(404).json({ success: false, message: "Subject not found." });
    }

    if (subjectTeacher) {
      const teacher = await User.findOne({
        _id: subjectTeacher,
        role: "teacher",
        status: "active",
        schoolId: req.user.schoolId,
      });
      if (!teacher) {
        return res.status(404).json({
          success: false,
          message: "Subject teacher not found or inactive.",
        });
      }
    }

    const existingAssignment = await ClassSubject.findOne({
      class: classId,
      subject: subjectId,
      schoolId: req.user.schoolId,
    });
    if (existingAssignment) {
      return res.status(409).json({
        success: false,
        message: "Subject is already assigned to this class.",
      });
    }

    // 🔑 TENANT ISOLATION: Include schoolId in creation
    const assignment = await ClassSubject.create({
      schoolId: req.user.schoolId, // ✅ CRITICAL FIX
      class: classId,
      subject: subjectId,
      subjectTeacher: subjectTeacher || null,
    });

    await assignment.populate([
      { path: "class", select: "className" },
      { path: "subject", select: "subjectName" },
      { path: "subjectTeacher", select: "fullname email phone status" },
    ]);

    return res.status(201).json({
      success: true,
      message: "Subject assigned to class successfully.",
      assignment,
    });
  } catch (error) {
    console.error("Assign subject error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const getAllClassSubjects = async (req, res) => {
  try {
    const assignments = await ClassSubject.find({ schoolId: req.user.schoolId })
      .populate("class", "className")
      .populate("subject", "subjectName")
      .populate("subjectTeacher", "fullname email phone status")
      .sort({ createdAt: -1 });
      
    return res.status(200).json({ success: true, count: assignments.length, assignments });
  } catch (error) {
    console.error("Get class subjects error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const getClassSubjectById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid Class Subject ID." });
    }
    
    const assignment = await ClassSubject.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    })
      .populate("class", "className")
      .populate("subject", "subjectName")
      .populate("subjectTeacher", "fullname email phone status");
      
    if (!assignment) {
      return res.status(404).json({ success: false, message: "Class Subject not found." });
    }
    
    return res.status(200).json({ success: true, assignment });
  } catch (error) {
    console.error("Get class subject error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error." });
  }
};

const updateSubjectTeacher = async (req, res) => {
  try {
    const { id } = req.params;
    const { subjectTeacher } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid Class Subject ID." });
    }

    if (!subjectTeacher || !mongoose.Types.ObjectId.isValid(subjectTeacher)) {
      return res.status(400).json({
        success: false,
        message: "Valid subject teacher ID is required.",
      });
    }

    const assignment = await ClassSubject.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    });

    if (!assignment) {
      return res.status(404).json({ success: false, message: "Class Subject not found." });
    }

    const teacher = await User.findOne({
      _id: subjectTeacher,
      role: "teacher",
      status: "active",
      schoolId: req.user.schoolId,
    });

    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher not found or inactive." });
    }

    assignment.subjectTeacher = subjectTeacher;
    await assignment.save();
    
    await assignment.populate([
      { path: "class", select: "className" },
      { path: "subject", select: "subjectName" },
      { path: "subjectTeacher", select: "fullname email phone status" },
    ]);

    return res.status(200).json({
      success: true,
      message: "Subject teacher assigned successfully.",
      assignment,
    });
  } catch (error) {
    console.error("Update subject teacher error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error." });
  }
};

const deleteClassSubject = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid Class Subject ID." });
    }

    const assignment = await ClassSubject.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    });

    if (!assignment) {
      return res.status(404).json({ success: false, message: "Class Subject not found." });
    }

    await ClassSubject.deleteOne({ _id: id, schoolId: req.user.schoolId });
    
    return res.status(200).json({ success: true, message: "Class Subject deleted successfully." });
  } catch (error) {
    console.error("Delete class subject error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error." });
  }
};

module.exports = {
  assignSubjectToClass,
  getAllClassSubjects,
  getClassSubjectById,
  updateSubjectTeacher,
  deleteClassSubject,
};