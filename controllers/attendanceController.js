const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const Session = require("../models/Session");
const Term = require("../models/Term");
const { getLateCutoffDate } = require("../config/attendanceConfig");

// ==========================================
// HELPER: Get Current Active Session & Term (Tenant Aware)
// ==========================================
const getCurrentSessionAndTerm = async (schoolId) => {
  const session = await Session.findOne({ isCurrent: true, schoolId });
  const term = await Term.findOne({ isCurrent: true, schoolId });
  return { session, term };
};

// ==========================================
// 1. SCAN QR (Unified Gate Attendance)
// ==========================================
exports.scanQR = async (req, res) => {
  try {
    const { qrToken, studentId, offlineId } = req.body;
    let student;

    // 🔑 TENANT ISOLATION: Find student ONLY within this school
    if (qrToken) {
      student = await Student.findOne({
        qrToken,
        schoolId: req.user.schoolId,
      }).populate("class", "className");
    } else if (studentId) {
      student = await Student.findOne({
        _id: studentId,
        schoolId: req.user.schoolId,
      }).populate("class", "className");
    }

    if (!student)
      return res
        .status(404)
        .json({ success: false, message: "Student not found." });
    if (!student.class)
      return res
        .status(400)
        .json({
          success: false,
          message: "Student is not assigned to a class.",
        });

    // 2. Get Context (Session/Term) - Pass schoolId
    const { session, term } = await getCurrentSessionAndTerm(req.user.schoolId);
    if (!session || !term) {
      return res
        .status(500)
        .json({
          success: false,
          message: "No active session or term configured.",
        });
    }

    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));

    if (offlineId) {
      // 🔑 TENANT ISOLATION
      const existingById = await Attendance.findOne({
        offlineId,
        schoolId: req.user.schoolId,
      });
      if (existingById) {
        return res
          .status(200)
          .json({
            success: true,
            message: "Already recorded (Synced).",
            data: existingById,
          });
      }
    }

    // 🔑 TENANT ISOLATION
    const existingToday = await Attendance.findOne({
      student: student._id,
      date: startOfDay,
      schoolId: req.user.schoolId,
    });
    if (existingToday) {
      return res
        .status(200)
        .json({
          success: true,
          message: "Student already checked in today.",
          data: existingToday,
        });
    }

    const checkInTime = new Date();
    const cutoffTime = getLateCutoffDate(today);
    const status = checkInTime > cutoffTime ? "Late" : "Present";

    const attendanceRecord = await Attendance.create({
      schoolId: req.user.schoolId, // 🔑 CRITICAL: Assign attendance to the school
      student: student._id,
      class: student.class._id,
      session: session._id,
      term: term._id,
      date: startOfDay,
      checkInTime,
      status,
      method: "QR",
      recordedBy: req.user.id,
      offlineId: offlineId || undefined,
    });

    res.status(201).json({
      success: true,
      message: "Attendance recorded successfully.",
      data: {
        studentName: student.fullname,
        admissionNumber: student.admissionNumber,
        className: student.class.className,
        status,
        checkInTime: attendanceRecord.checkInTime,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(200)
        .json({ success: true, message: "Already checked in today." });
    }
    console.error("Scan QR Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error." });
  }
};

// ==========================================
// 2. GET MY CLASS ATTENDANCE (For Teachers)
// ==========================================
exports.getMyClassAttendance = async (req, res) => {
  try {
    const { date, classId } = req.query;
    const requestedDate = date
      ? new Date(new Date(date).setHours(0, 0, 0, 0))
      : new Date(new Date().setHours(0, 0, 0, 0));

    //  TENANT ISOLATION: Base query ALWAYS filters by schoolId
    const query = {
      class: classId,
      date: requestedDate,
      schoolId: req.user.schoolId,
    };

    const attendanceRecords = await Attendance.find(query).populate(
      "student",
      "fullname admissionNumber photo",
    );
    res
      .status(200)
      .json({
        success: true,
        count: attendanceRecords.length,
        data: attendanceRecords,
      });
  } catch (error) {
    console.error("Get Class Attendance Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error." });
  }
};

// ==========================================
// 3. GET ALL ATTENDANCE (For Admins)
// ==========================================
exports.getAllAttendance = async (req, res) => {
  try {
    const { date, classId } = req.query;
    const requestedDate = date
      ? new Date(new Date(date).setHours(0, 0, 0, 0))
      : new Date(new Date().setHours(0, 0, 0, 0));

    // 🔑 TENANT ISOLATION: Base query ALWAYS filters by schoolId
    const query = { date: requestedDate, schoolId: req.user.schoolId };
    if (classId) query.class = classId;

    const attendanceRecords = await Attendance.find(query)
      .populate("student", "fullname admissionNumber photo")
      .populate("class", "className")
      .sort({ checkInTime: -1 });

    res
      .status(200)
      .json({
        success: true,
        count: attendanceRecords.length,
        data: attendanceRecords,
      });
  } catch (error) {
    console.error("Get All Attendance Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error." });
  }
};

// ==========================================
// 4. UPDATE ATTENDANCE (Admin Correction)
// ==========================================
exports.updateAttendance = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["Present", "Late", "Absent", "Excused"];
    if (!status || !validStatuses.includes(status)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid status." });
    }

    // 🔑 TENANT ISOLATION: Find and update ONLY within this school
    const record = await Attendance.findOneAndUpdate(
      { _id: req.params.id, schoolId: req.user.schoolId },
      { status, method: "MANUAL" },
      { new: true, runValidators: true },
    );

    if (!record) {
      return res
        .status(404)
        .json({ success: false, message: "Attendance record not found." });
    }

    res
      .status(200)
      .json({ success: true, message: "Attendance updated.", data: record });
  } catch (error) {
    console.error("Update Attendance Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error." });
  }
};

// ==========================================
// 5. GET STUDENT ATTENDANCE STATS (For Assessments)
// ==========================================
exports.getStudentAttendanceStats = async (req, res) => {
  try {
    const { studentId, sessionId, termId } = req.query;
    if (!studentId || !sessionId || !termId) {
      return res
        .status(400)
        .json({
          success: false,
          message: "studentId, sessionId, and termId are required.",
        });
    }

    //  TENANT ISOLATION: Add schoolId to the $match stage
    const stats = await Attendance.aggregate([
      {
        $match: {
          student: new mongoose.Types.ObjectId(studentId),
          session: new mongoose.Types.ObjectId(sessionId),
          term: new mongoose.Types.ObjectId(termId),
          schoolId: req.user.schoolId, // 🔑 CRITICAL: Isolate aggregation by school
        },
      },
      {
        $group: {
          _id: null,
          schoolOpened: { $sum: 1 },
          present: {
            $sum: { $cond: [{ $in: ["$status", ["Present", "Late"]] }, 1, 0] },
          },
          absent: {
            $sum: {
              $cond: [{ $in: ["$status", ["Absent", "Excused"]] }, 1, 0],
            },
          },
        },
      },
    ]);

    const result = stats[0] || { schoolOpened: 0, present: 0, absent: 0 };
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("Get Student Attendance Stats Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error." });
  }
};
