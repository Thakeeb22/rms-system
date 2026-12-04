
const tenantIsolation = (req, res, next) => {
  
  if (!req.user || !req.user.schoolId) {
    return res.status(403).json({
      success: false,
      message: "Access denied. Invalid tenant context.",
    });
  }

  req.schoolId = req.user.schoolId;

  const originalFind = req.model?.find; 
  
  next();
};

module.exports = tenantIsolation;