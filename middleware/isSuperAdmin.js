const isSuperAdmin = (req, res, next) => {
  if (req.user.role !== "super_admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Super Admin privileges are required.",
    });
  }
  next();
};

module.exports = isSuperAdmin;