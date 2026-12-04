const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth"); // ✅ ADD THIS
const { generateStudentReportPDF } = require("../controllers/pdfController");

// ✅ ADD 'auth' MIDDLEWARE HERE
router.get("/student-report", auth, generateStudentReportPDF);

module.exports = router;