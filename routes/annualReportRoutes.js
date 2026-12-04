const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const { requirePlan } = require("../middleware/checkSubscription"); // ✅ ADD THIS

const { getAnnualReport } = require("../controllers/annualReportController");
const { generateAnnualReportPDF } = require("../controllers/annualPdfController");

router.get("/", auth, requirePlan(["basic", "premium"]), getAnnualReport); // ✅ UPDATED
router.get("/pdf", auth, requirePlan(["basic", "premium"]), generateAnnualReportPDF); // ✅ UPDATED

module.exports = router;