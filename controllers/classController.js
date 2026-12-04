const Class = require("../models/Class");
const mongoose = require("mongoose");
const User = require("../models/User");

const createClass = async (req, res) => {
  try {
    const { className, teacherId } = req.body;
    if (!className || !className.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Class name is required." });
    }
    const normalizedClassName = className.trim().toUpperCase();

    // 🔑 TENANT ISOLATION: Check within this school
    const existingClass = await Class.findOne({
      className: normalizedClassName,
      schoolId: req.user.schoolId,
    });
    if (existingClass) {
      return res
        .status(409)
        .json({
          success: false,
          message: "Class already exists in your school.",
        });
    }

    let teacher = null;
    if (teacherId && teacherId.trim() !== "") {
      if (!mongoose.Types.ObjectId.isValid(teacherId)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid teacher ID." });
      }
      teacher = await User.findOne({
        _id: teacherId,
        role: "teacher",
        status: "active",
        schoolId: req.user.schoolId,
      });
      if (!teacher) {
        return res
          .status(404)
          .json({ success: false, message: "Teacher not found or inactive." });
      }

      const teacherAlreadyAssigned = await Class.findOne({
        classTeacher: teacher._id,
        schoolId: req.user.schoolId,
      });
      if (teacherAlreadyAssigned) {
        return res
          .status(409)
          .json({
            success: false,
            message: "This teacher is already assigned as a class teacher.",
          });
      }
    }

    // 🔑 TENANT ISOLATION: Include schoolId in creation
    const newClass = await Class.create({
      className: normalizedClassName,
      classTeacher: teacher ? teacher._id : null,
      schoolId: req.user.schoolId,
    });

    if (teacher) {
      await User.findByIdAndUpdate(teacher._id, {
        assignedClass: newClass._id,
      });
    }

    await newClass.populate({
      path: "classTeacher",
      select: "fullname email phone status",
    });
    return res
      .status(201)
      .json({
        success: true,
        message: "Class created successfully.",
        class: newClass,
      });
  } catch (error) {
    console.error("Create class error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

const getAllClasses = async (req, res) => {
  try {
    const classes = await Class.find({ schoolId: req.user.schoolId })
      .populate("classTeacher", "fullname email phone status")
      .sort({ className: 1 });
    return res
      .status(200)
      .json({ success: true, count: classes.length, classes });
  } catch (error) {
    console.error("Get all classes error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

const getClassById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid class ID." });

    const classData = await Class.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    }).populate("classTeacher", "fullname email phone status");
    if (!classData)
      return res
        .status(404)
        .json({ success: false, message: "Class not found." });

    return res.status(200).json({ success: true, class: classData });
  } catch (error) {
    console.error("Get class by ID error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

const updateClass = async (req, res) => {
  try {
    const { id } = req.params;
    const { className } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid class ID." });
    if (!className || !className.trim())
      return res
        .status(400)
        .json({ success: false, message: "Class name is required." });

    const classData = await Class.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    });
    if (!classData)
      return res
        .status(404)
        .json({ success: false, message: "Class not found." });

    const normalizedClassName = className.trim().toUpperCase();
    const existingClass = await Class.findOne({
      className: normalizedClassName,
      schoolId: req.user.schoolId,
      _id: { $ne: classData._id },
    });
    if (existingClass)
      return res
        .status(409)
        .json({ success: false, message: "Class already exists." });

    classData.className = normalizedClassName;
    await classData.save();
    await classData.populate({
      path: "classTeacher",
      select: "fullname email phone status",
    });

    return res
      .status(200)
      .json({
        success: true,
        message: "Class updated successfully.",
        class: classData,
      });
  } catch (error) {
    console.error("Update class error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

const assignClassTeacher = async (req, res) => {
  try {
    const { id } = req.params;
    const { teacherId } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid class ID." });
    if (!teacherId || !mongoose.Types.ObjectId.isValid(teacherId))
      return res
        .status(400)
        .json({ success: false, message: "Valid teacher ID is required." });

    const classData = await Class.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    });
    if (!classData)
      return res
        .status(404)
        .json({ success: false, message: "Class not found." });

    const teacher = await User.findOne({
      _id: teacherId,
      role: "teacher",
      status: "active",
      schoolId: req.user.schoolId,
    });
    if (!teacher)
      return res
        .status(404)
        .json({ success: false, message: "Teacher not found or inactive." });

    const existingClass = await Class.findOne({
      classTeacher: teacher._id,
      schoolId: req.user.schoolId,
      _id: { $ne: classData._id },
    });
    if (existingClass)
      return res
        .status(409)
        .json({
          success: false,
          message: "This teacher is already assigned as a class teacher.",
        });

    classData.classTeacher = teacher._id;
    await classData.save();
    await User.findByIdAndUpdate(teacher._id, { assignedClass: classData._id });
    await classData.populate({
      path: "classTeacher",
      select: "fullname email phone status",
    });

    return res
      .status(200)
      .json({
        success: true,
        message: "Class teacher assigned successfully.",
        class: classData,
      });
  } catch (error) {
    console.error("Assign class teacher error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

const removeClassTeacher = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid class ID." });

    const classData = await Class.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    });
    if (!classData)
      return res
        .status(404)
        .json({ success: false, message: "Class not found." });
    if (!classData.classTeacher)
      return res
        .status(400)
        .json({
          success: false,
          message: "This class does not have a class teacher.",
        });

    const previousTeacherId = classData.classTeacher;
    classData.classTeacher = null;
    await classData.save();
    await User.findByIdAndUpdate(previousTeacherId, { assignedClass: null });

    return res
      .status(200)
      .json({
        success: true,
        message: "Class teacher removed successfully.",
        class: classData,
      });
  } catch (error) {
    console.error("Remove class teacher error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

const deleteClass = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid class ID." });

    const classData = await Class.findOne({
      _id: id,
      schoolId: req.user.schoolId,
    });
    if (!classData)
      return res
        .status(404)
        .json({ success: false, message: "Class not found." });

    if (classData.classTeacher) {
      await User.findByIdAndUpdate(classData.classTeacher, {
        assignedClass: null,
      });
    }
    await Class.deleteOne({ _id: id, schoolId: req.user.schoolId });

    return res
      .status(200)
      .json({ success: true, message: "Class deleted successfully." });
  } catch (error) {
    console.error("Delete class error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

module.exports = {
  createClass,
  getAllClasses,
  getClassById,
  updateClass,
  assignClassTeacher,
  removeClassTeacher,
  deleteClass,
};
