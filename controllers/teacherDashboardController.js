const mongoose = require("mongoose");
const User = require("../models/User");
const Student = require("../models/Student");
const Result = require("../models/Result");
const Session = require("../models/Session");
const Term = require("../models/Term");
const ClassSubject = require("../models/classSubject");
const StudentAssessment = require("../models/StudentAssessment");

const getTeacherDashboard = async (req, res) => {
  try {
    const teacherId = req.user.id;
    const schoolId = req.user.schoolId; // 🔑 TENANT ISOLATION

    const teacher = await User.findById(teacherId)
      .select("-password")
      .populate("assignedClass", "className")
      .populate("subjects", "subjectName");
    if (!teacher || teacher.role !== "teacher")
      return res
        .status(403)
        .json({ success: false, message: "Not authorized as a teacher." });

    // 🔑 TENANT ISOLATION: Add schoolId to Session/Term queries
    const currentSession = await Session.findOne({ isCurrent: true, schoolId });
    const currentTerm = await Term.findOne({ isCurrent: true, schoolId });

    // 🔑 TENANT ISOLATION: Fetch subject assignments early for student count
    const myAssignments = await ClassSubject.find({
      subjectTeacher: teacherId,
      schoolId,
    })
      .populate("class", "className")
      .populate("subject", "subjectName");

    let totalStudents = 0;
    let myClassStudents = 0;
    let students = [];

    // Build a Set of unique class IDs from assignedClass + ClassSubject assignments
    const allClassIds = new Set();
    if (teacher.assignedClass && teacher.assignedClass._id) {
      allClassIds.add(teacher.assignedClass._id.toString());
    }
    if (myAssignments && myAssignments.length > 0) {
      myAssignments
        .filter(a => a.class && a.class._id)
        .forEach(a => allClassIds.add(a.class._id.toString()));
    }

    const uniqueClassIds = [...allClassIds];

    // Calculate totalStudents: unique active students across ALL classes the teacher teaches
    if (uniqueClassIds.length > 0) {
      students = await Student.find({
        class: { $in: uniqueClassIds },
        isActive: true,
        schoolId,
      })
        .select("fullname admissionNumber gender guardianName guardianPhone class")
        .sort({ fullname: 1 });
      totalStudents = students.length;
    }

    // Calculate myClassStudents: active students in assignedClass only
    // Reuse the already-fetched students list to avoid duplicate query
    if (teacher.assignedClass && teacher.assignedClass._id && students.length > 0) {
      const assignedClassId = teacher.assignedClass._id.toString();
      myClassStudents = students.filter(s => s.class.toString() === assignedClassId).length;
    }

    let totalResults = 0,
      publishedResults = 0,
      unpublishedResults = 0,
      myRecentResults = [];
    if (currentSession && currentTerm) {
      const results = await Result.find({
        teacher: teacherId,
        session: currentSession._id,
        term: currentTerm._id,
        schoolId,
      });
      totalResults = results.length;
      publishedResults = results.filter((r) => r.published).length;
      unpublishedResults = totalResults - publishedResults;
      myRecentResults = await Result.find({ teacher: teacherId, schoolId })
        .populate("student", "fullname admissionNumber")
        .populate("subject", "subjectName")
        .populate("class", "className")
        .select("student subject class total grade published createdAt")
        .sort({ createdAt: -1 })
        .limit(5);
    }

    let totalAssessments = 0;
    if (currentSession && currentTerm && teacher.assignedClass) {
      const studentsInClass = await Student.find({
        class: teacher.assignedClass._id,
        isActive: true,
        schoolId,
      }).select("_id");
      const studentIds = studentsInClass.map((s) => s._id);
      // 🔑 TENANT ISOLATION: Add schoolId
      totalAssessments = await StudentAssessment.countDocuments({
        student: { $in: studentIds },
        session: currentSession._id,
        term: currentTerm._id,
        schoolId,
      });
    }

    return res.status(200).json({
      success: true,
      dashboard: {
        teacher: {
          _id: teacher._id.toString(),
          fullname: teacher.fullname,
          email: teacher.email,
          phone: teacher.phone,
          assignedClass: teacher.assignedClass,
          subjects: teacher.subjects,
        },
        currentSession,
        currentTerm,
        totalStudents,
        myClassStudents,
        students,
        totalAssignments: myAssignments.length,
        myAssignments,
        totalResults,
        publishedResults,
        unpublishedResults,
        totalAssessments,
        recentResults: myRecentResults,
      },
    });
  } catch (error) {
    console.error("Get teacher dashboard error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

const getTeacherStudents = async (req, res) => {
  try {
    const teacherId = req.user.id;
    const schoolId = req.user.schoolId; // 🔑 TENANT ISOLATION
    const { classId } = req.query;

    const teacher = await User.findById(teacherId).populate(
      "assignedClass",
      "_id className",
    );
    if (!teacher || teacher.role !== "teacher")
      return res
        .status(403)
        .json({ success: false, message: "Not authorized as a teacher." });

    let targetClassId = null;
    if (classId) {
      if (!mongoose.Types.ObjectId.isValid(classId))
        return res
          .status(400)
          .json({ success: false, message: "Invalid class ID." });
      // 🔑 TENANT ISOLATION: Add schoolId
      const classSubjectAssignment = await ClassSubject.findOne({
        class: classId,
        subjectTeacher: teacherId,
        schoolId,
      });
      // ✅ FIX: Also allow if class teacher for this class
      const isClassTeacher = teacher.assignedClass &&
        teacher.assignedClass._id &&
        teacher.assignedClass._id.toString() === classId;
      if (!classSubjectAssignment && !isClassTeacher)
        return res
          .status(403)
          .json({
            success: false,
            message: "You are not assigned to teach in this class.",
          });
      targetClassId = classId;
    } else if (teacher.assignedClass) {
      targetClassId = teacher.assignedClass._id;
    } else {
      return res
        .status(200)
        .json({
          success: true,
          students: [],
          message: "No class assigned to this teacher.",
        });
    }

    // 🔑 TENANT ISOLATION: Add schoolId
    const students = await Student.find({
      class: targetClassId,
      isActive: true,
      schoolId,
    })
      .select(
        "fullname admissionNumber gender dateOfBirth guardianName guardianPhone",
      )
      .sort({ fullname: 1 });

    return res
      .status(200)
      .json({ success: true, count: students.length, students });
  } catch (error) {
    console.error("Get teacher students error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

module.exports = { getTeacherDashboard, getTeacherStudents };
