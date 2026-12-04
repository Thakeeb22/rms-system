const User = require("../models/User");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");

const createTeacher = async (req, res) => {
  try {
    const { fullname, email, phone } = req.body;
    if (!fullname || !email || !phone) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Fullname, email and phone are required.",
        });
    }
    // 🔑 TENANT ISOLATION: Check email within this school only
    const existingUser = await User.findOne({
      email: email.toLowerCase().trim(),
      schoolId: req.user.schoolId,
    });
    if (existingUser) {
      return res
        .status(409)
        .json({
          success: false,
          message: "A user with this email already exists in your school.",
        });
    }

    const temporaryPassword = Math.random().toString(36).slice(-8);
    const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

    const teacher = await User.create({
      schoolId: req.user.schoolId, // 🔑 CRITICAL
      fullname: fullname.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      phone: phone.trim(),
      role: "teacher",
      status: "active",
      mustChangePassword: true,
    });

    return res.status(201).json({
      success: true,
      message: "Teacher created successfully.",
      temporaryPassword,
      teacher: {
        id: teacher.id,
        fullname: teacher.fullname,
        email: teacher.email,
        phone: teacher.phone,
        role: teacher.role,
        status: teacher.status,
      },
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const getAllTeachers = async (req, res) => {
  try {
    // 🔑 TENANT ISOLATION
    const teachers = await User.find({
      role: "teacher",
      schoolId: req.user.schoolId,
    })
      .select("-password -__v")
      .populate("assignedClass", "className")
      .populate("subjects", "subjectName")
      .sort({ createdAt: -1 });
    return res
      .status(200)
      .json({ success: true, count: teachers.length, teachers });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const getTeacherById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid teacher ID." });

    //  TENANT ISOLATION
    const teacher = await User.findOne({
      _id: id,
      role: "teacher",
      schoolId: req.user.schoolId,
    })
      .select("-password -__v")
      .populate("assignedClass", "className")
      .populate("subjects", "subjectName");

    if (!teacher)
      return res
        .status(404)
        .json({ success: false, message: "Teacher not found." });
    return res.status(200).json({ success: true, teacher });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const updateTeacher = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid Teacher ID." });

    // 🔑 TENANT ISOLATION
    const teacher = await User.findOne({
      _id: id,
      role: "teacher",
      schoolId: req.user.schoolId,
    });
    if (!teacher)
      return res
        .status(404)
        .json({ success: false, message: "Teacher not found." });

    const { fullname, email, password, phone, status } = req.body;
    if (fullname) teacher.fullname = fullname.trim();
    if (phone) teacher.phone = phone.trim();

    if (email) {
      const normalizedEmail = email.toLowerCase().trim();
      // 🔑 TENANT ISOLATION: Check duplicate email within school
      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: teacher._id },
        schoolId: req.user.schoolId,
      });
      if (existingUser)
        return res
          .status(409)
          .json({
            success: false,
            message: "A user with this email already exists.",
          });
      teacher.email = normalizedEmail;
    }
    if (status) {
      if (!["active", "inactive"].includes(status))
        return res
          .status(400)
          .json({ success: false, message: "Invalid teacher status." });
      teacher.status = status;
    }
    if (password) {
      teacher.password = await bcrypt.hash(password, 10);
      teacher.mustChangePassword = true;
    }

    await teacher.save();
    return res.status(200).json({
      success: true,
      message: "Teacher updated successfully.",
      teacher: {
        id: teacher.id,
        fullname: teacher.fullname,
        email: teacher.email,
        phone: teacher.phone,
        role: teacher.role,
        status: teacher.status,
      },
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const deactivateTeacher = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid teacher ID." });

    const teacher = await User.findOne({
      _id: id,
      role: "teacher",
      schoolId: req.user.schoolId,
    });
    if (!teacher)
      return res
        .status(404)
        .json({ success: false, message: "Teacher not found." });
    if (teacher.status === "inactive")
      return res
        .status(400)
        .json({ success: false, message: "Teacher is already inactive." });

    teacher.status = "inactive";
    await teacher.save();
    return res
      .status(200)
      .json({
        success: true,
        message: "Teacher deactivated.",
        teacher: {
          id: teacher.id,
          fullname: teacher.fullname,
          email: teacher.email,
          status: teacher.status,
        },
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const activateTeacher = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid teacher ID." });

    const teacher = await User.findOne({
      _id: id,
      role: "teacher",
      schoolId: req.user.schoolId,
    });
    if (!teacher)
      return res
        .status(404)
        .json({ success: false, message: "Teacher not found." });
    if (teacher.status === "active")
      return res
        .status(400)
        .json({ success: false, message: "Teacher is already active." });

    teacher.status = "active";
    await teacher.save();
    return res
      .status(200)
      .json({
        success: true,
        message: "Teacher activated.",
        teacher: {
          id: teacher.id,
          fullname: teacher.fullname,
          email: teacher.email,
          status: teacher.status,
        },
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const resetTeacherPassword = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid Teacher ID." });

    const teacher = await User.findOne({
      _id: id,
      role: "teacher",
      schoolId: req.user.schoolId,
    });
    if (!teacher)
      return res
        .status(404)
        .json({ success: false, message: "Teacher not found." });

    const temporaryPassword = Math.random().toString(36).slice(-8);
    teacher.password = await bcrypt.hash(temporaryPassword, 10);
    teacher.mustChangePassword = true;
    await teacher.save();
    return res
      .status(200)
      .json({
        success: true,
        message: "Password reset successfully.",
        temporaryPassword,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

module.exports = {
  createTeacher,
  getAllTeachers,
  getTeacherById,
  updateTeacher,
  deactivateTeacher,
  activateTeacher,
  resetTeacherPassword,
};
