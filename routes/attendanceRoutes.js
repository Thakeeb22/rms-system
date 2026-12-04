const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const isAdminOrTeacher = require("../middleware/isAdminorTeacher");
const { requirePlan } = require("../middleware/checkSubscription");
const {
  scanQR,
  getMyClassAttendance,
  getAllAttendance,
  updateAttendance,
  getStudentAttendanceStats,
} = require("../controllers/attendanceController");

router.post(
  "/scan",
  auth,
  isAdminOrTeacher,
  requirePlan(["basic", "premium"]),
  scanQR,
);
router.get(
  "/my-class",
  auth,
  isAdminOrTeacher,
  requirePlan(["basic", "premium"]),
  getMyClassAttendance,
);
router.get(
  "/all",
  auth,
  isAdminOrTeacher,
  requirePlan(["basic", "premium"]),
  getAllAttendance,
);
router.put(
  "/:id",
  auth,
  isAdminOrTeacher,
  requirePlan(["basic", "premium"]),
  updateAttendance,
);
router.get(
  "/student-stats",
  auth,
  isAdminOrTeacher,
  requirePlan(["basic", "premium"]),
  getStudentAttendanceStats,
);

module.exports = router;

module.exports = router;
