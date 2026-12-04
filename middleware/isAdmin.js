const isAdmin = (req, res, next) => {
  if (req.user.role !== "admin" && req.user.role !== "super_admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin Priviledges are required",
    });
  }
  next();
};
module.exports = isAdmin;
