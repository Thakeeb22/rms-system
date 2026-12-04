const mongoose = require("mongoose");

const Student = require("../models/Student");
const User = require("../models/User");
const Class = require("../models/Class");
const Subject = require("../models/Subject");
const Result = require("../models/Result");

// ✅ Attendance is optional — don't crash the whole page if it's missing/different name
let Attendance = null;
try {
  Attendance = require("../models/Attendance");
} catch (err) {
  console.warn("⚠️ Attendance model not found — skipping attendance analytics.");
}

const getAnalytics = async (req, res) => {
  try {
    const schoolId = req.user?.schoolId;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "No school is associated with this account.",
      });
    }

    // ---------- 1. BASE DATA ----------
    const [classes, students, subjects] = await Promise.all([
      Class.find({ schoolId }).lean(),
      Student.find({ schoolId }).lean(),
      Subject.find({ schoolId }).lean(),
    ]);

    const classIds = classes.map((c) => c._id);
    const studentIds = students.map((s) => s._id);

    const totalStudents = students.filter((s) => s.isActive !== false).length;
    const totalClasses = classes.length;
    const totalSubjects = subjects.length;

    let totalTeachers = 0;
    try {
      totalTeachers = await User.countDocuments({
        schoolId,
        role: "teacher",
        status: "active",
      });
    } catch (e) {
      console.warn("Teacher count failed:", e.message);
    }

    // ---------- 2. RESULTS ----------
    let allResults = [];
    try {
      allResults = await Result.find({
        class: { $in: classIds },
        published: true,
      })
        .populate("subject", "subjectName")
        .populate("class", "className")
        .lean();
    } catch (e) {
      console.warn("Result fetch failed:", e.message);
    }

    // ---------- 3. PERFORMANCE BY CLASS ----------
    const performanceByClass = classes
      .map((cls) => {
        const classResults = allResults.filter(
          (r) => r.class && r.class._id && r.class._id.toString() === cls._id.toString()
        );
        const avg = classResults.length
          ? classResults.reduce((sum, r) => sum + (r.total || 0), 0) / classResults.length
          : 0;
        return {
          className: cls.className,
          average: Number(avg.toFixed(2)),
          totalResults: classResults.length,
        };
      })
      .filter((c) => c.totalResults > 0);

    // ---------- 4. GRADE DISTRIBUTION ----------
    const gradeDistribution = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
    allResults.forEach((r) => {
      if (r.grade && gradeDistribution[r.grade] !== undefined) {
        gradeDistribution[r.grade]++;
      }
    });

    // ---------- 5. SUBJECT PERFORMANCE ----------
    const subjectPerformance = subjects
      .map((subj) => {
        const subjResults = allResults.filter(
          (r) => r.subject && r.subject._id && r.subject._id.toString() === subj._id.toString()
        );
        const avg = subjResults.length
          ? subjResults.reduce((sum, r) => sum + (r.total || 0), 0) / subjResults.length
          : 0;
        return {
          subjectName: subj.subjectName,
          average: Number(avg.toFixed(2)),
          totalResults: subjResults.length,
        };
      })
      .filter((s) => s.totalResults > 0)
      .sort((a, b) => b.average - a.average)
      .slice(0, 10);

    // ---------- 6. ATTENDANCE (safe) ----------
    let attendance = { present: 0, absent: 0, late: 0, total: 0 };
    if (Attendance && studentIds.length) {
      try {
        const records = await Attendance.find({
          student: { $in: studentIds },
        })
          .select("status")
          .lean();

        attendance = {
          present: records.filter((a) => a.status === "present").length,
          absent: records.filter((a) => a.status === "absent").length,
          late: records.filter((a) => a.status === "late").length,
          total: records.length,
        };
      } catch (e) {
        console.warn("Attendance fetch failed:", e.message);
      }
    }

    return res.status(200).json({
      success: true,
      analytics: {
        totalStudents,
        totalTeachers,
        totalClasses,
        totalSubjects,
        totalResults: allResults.length,
        performanceByClass,
        gradeDistribution,
        subjectPerformance,
        attendance,
      },
    });
  } catch (error) {
    console.error("❌ Analytics error:", error.message);
    console.error(error.stack);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      debug: error.message, // remove in production
    });
  }
};

module.exports = { getAnalytics };