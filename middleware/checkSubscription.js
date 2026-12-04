const School = require("../models/School");

const requirePlan = (allowedPlans) => {
  return async (req, res, next) => {
    try {
      if (req.user?.role === "super_admin") return next();

      if (!req.user?.schoolId) {
        return res.status(400).json({
          success: false,
          message: "No school associated with this account.",
        });
      }

      const school = await School.findById(req.user.schoolId);
      if (!school) {
        return res.status(404).json({ success: false, message: "School not found." });
      }

      const plan = school.subscriptionPlan || "free";

      if (!allowedPlans.includes(plan)) {
        const planNames = { free: "Free", basic: "Basic", premium: "Premium" };
        return res.status(403).json({
          success: false,
          message: `This feature requires a ${allowedPlans
            .map((p) => planNames[p])
            .join(" or ")} subscription.`,
          currentPlan: plan,
          requiredPlans: allowedPlans,
        });
      }

      req.school = school;
      next();
    } catch (error) {
      console.error("❌ Subscription check error:", error.message);
      return res.status(500).json({
        success: false,
        message: "Subscription check failed",
        debug: error.message,
      });
    }
  };
};

module.exports = { requirePlan };