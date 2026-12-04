const express = require("express");
const router = express.Router();
const { dashboardSummary, recentActivities } = require("../controllers/dashboardController");
const auth = require("../middleware/auth"); 

// ✅ ADD 'auth' MIDDLEWARE TO THESE ROUTES
router.get("/summary", auth, dashboardSummary);
router.get("/recent-activities", auth, recentActivities);

module.exports = router;