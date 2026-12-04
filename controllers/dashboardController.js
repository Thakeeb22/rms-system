const {
  getDashboardSummary,
  getRecentActivties,
} = require("../services/dashboardService");

const dashboardSummary = async (req, res) => {
  try {
    // 🔑 Pass schoolId to the service
    const summary = await getDashboardSummary(req.user.schoolId);
    return res.status(200).json({ success: true, ...summary });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const recentActivities = async (req, res) => {
  try {
    // 🔑 Pass schoolId to the service
    const activities = await getRecentActivties(req.user.schoolId);
    return res.status(200).json({ success: true, ...activities });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { dashboardSummary, recentActivities };
