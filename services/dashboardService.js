const Student = require("../models/Student");
const User = require("../models/User");
const Class = require("../models/Class");
const Subject = require("../models/Subject");
const Result = require("../models/Result");
const Session = require("../models/Session");
const Term = require("../models/Term");

const getDashboardSummary = async (schoolId) => {
  const [
    totalStudents,
    totalTeachers,
    totalClasses,
    totalSubjects,
    totalResults,
    totalSessions,
    totalTerms,
    publishedResults,
    unpublishedResults,
  ] = await Promise.all([
    Student.countDocuments({ schoolId }),
    User.countDocuments({ role: "teacher", schoolId }),
    Class.countDocuments({ schoolId }),
    Subject.countDocuments({ schoolId }),
    Result.countDocuments({ schoolId }),
    Session.countDocuments({ schoolId }),
    Term.countDocuments({ schoolId }),
    Result.countDocuments({ published: true, schoolId }),
    Result.countDocuments({ published: false, schoolId }),
  ]);

  return {
    totalStudents,
    totalTeachers,
    totalClasses,
    totalSubjects,
    totalResults,
    totalSessions,
    totalTerms,
    publishedResults,
    unpublishedResults,
  };
};

const getRecentActivties = async (schoolId) => {
  const [latestStudents, latestTeachers, latestResults] = await Promise.all([
    Student.find({ schoolId })
      .select("fullname admissionNumber createdAt")
      .sort({ createdAt: -1 })
      .limit(5),
    User.find({ role: "teacher", schoolId })
      .select("fullname email createdAt")
      .sort({ createdAt: -1 })
      .limit(5),
    Result.find({ schoolId })
      .populate("student", "fullname admissionNumber")
      .populate("subject", "subjectName")
      .populate("class", "className")
      .select("student subject class total grade published createdAt")
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  return {
    latestStudents,
    latestTeachers,
    latestResults,
  };
};

module.exports = { getDashboardSummary, getRecentActivties };
