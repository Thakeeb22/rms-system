const Student = require("../models/Student");
const School = require("../models/School");
const Class = require("../models/Class");

// Get students for ID Card generation
const getStudentsForIdCards = async (req, res) => {
  try {
    const { classId, studentIds } = req.query;
    
    // 🔑 TENANT ISOLATION: Base query ALWAYS filters by schoolId
    const query = { 
      isActive: true,
      schoolId: req.user.schoolId 
    };

    if (studentIds) {
      const idsArray = studentIds.split(",");
      // 🔑 TENANT ISOLATION: Ensure requested students belong to this school
      query._id = { $in: idsArray };
    } else if (classId) {
      // 🔑 TENANT ISOLATION: Verify the class belongs to this school
      const classData = await Class.findOne({ 
        _id: classId, 
        schoolId: req.user.schoolId 
      });
      
      if (!classData) {
        return res.status(404).json({ 
          success: false, 
          message: "Class not found or access denied." 
        });
      }
      
      query.class = classId;
    }

    const students = await Student.find(query)
      .populate("class", "className")
      .select("fullname admissionNumber guardianName class qrToken photo status")
      .sort({ "class.className": 1, admissionNumber: 1 });

    // ✅ Fetch School Details for the logged-in user
    const school = await School.findById(req.user.schoolId).select("name address phone logo");

    res.status(200).json({
      success: true,
      count: students.length,
      students,
      school, // ✅ Include school data in response
    });
  } catch (error) {
    console.error("Get ID Card Students Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

module.exports = { getStudentsForIdCards };