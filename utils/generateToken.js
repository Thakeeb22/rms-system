const jwt = require("jsonwebtoken");

const generateToken = (id, role, schoolId) => {
  return jwt.sign(
    { id, role, schoolId }, 
    process.env.JWT_SECRET,
    {
      expiresIn: "30d",
    }
  );
};

module.exports = generateToken;