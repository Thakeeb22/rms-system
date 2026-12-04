const mongoose = require("mongoose");
const School = require("../models/School");
const User = require("../models/User");
const bcrypt = require("bcrypt");

// 1. Get All Schools (For Master Dashboard)
const getAllSchools = async (req, res) => {
  try {
    const schools = await School.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, schools });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// 2. Get Current School (For Tenant Dashboards)
const getMySchool = async (req, res) => {
  try {
    const school = await School.findById(req.user.schoolId);
    if (!school)
      return res
        .status(404)
        .json({ success: false, message: "School not found." });
    res.status(200).json({ success: true, school });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// 3. Onboard New School & Admin (Super Admin Only)
const onboardSchool = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      schoolName,
      address,
      phone,
      email,
      adminFullname,
      adminEmail,
      adminPhone,
    } = req.body;

    // Validate inputs
    if (!schoolName || !adminFullname || !adminEmail || !adminPhone) {
      throw new Error("All required fields must be filled.");
    }

    // 1. Create School
    const school = await School.create(
      [
        {
          name: schoolName.trim(),
          address: address?.trim() || "",
          phone: phone?.trim() || "",
          email: email?.trim() || "",
          status: "active",
          subscriptionPlan: "free", // Default plan
        },
      ],
      { session },
    );

    // 2. Generate Temporary Password for the new Admin
    const tempPassword = Math.random().toString(36).slice(-8);
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    // 3. Create Admin linked to the new School
    const admin = await User.create(
      [
        {
          schoolId: school[0]._id,
          fullname: adminFullname.trim(),
          email: adminEmail.toLowerCase().trim(),
          password: hashedPassword,
          phone: adminPhone.trim(),
          role: "admin",
          status: "active",
          mustChangePassword: true, // Force them to change password on first login
        },
      ],
      { session },
    );

    // Commit transaction
    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      success: true,
      message: "School and Admin created successfully!",
      school: school[0],
      adminCredentials: {
        email: adminEmail.toLowerCase().trim(),
        tempPassword: tempPassword, // Show this ONCE to the Super Admin
      },
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error("Onboarding error:", error);

    // Handle duplicate email error specifically
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A user with this email already exists.",
      });
    }

    res.status(500).json({ success: false, message: error.message });
  }
};

// 4. Update School Details (Super Admin Only)
const updateSchool = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, address, phone, email, subscriptionPlan, logo } = req.body; // ✅ Added logo

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid School ID." });
    }

    const school = await School.findById(id);
    if (!school) {
      return res.status(404).json({ success: false, message: "School not found." });
    }

    if (name && name.trim()) school.name = name.trim();
    if (address !== undefined) school.address = address.trim();
    if (phone !== undefined) school.phone = phone.trim();
    if (email !== undefined) school.email = email.trim();
    if (subscriptionPlan) school.subscriptionPlan = subscriptionPlan;
    if (logo !== undefined) school.logo = logo.trim(); // ✅ Save logo

    await school.save();

    res.status(200).json({
      success: true,
      message: "School details updated successfully!",
      school,
    });
  } catch (error) {
    console.error("Update school error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
// 5. Toggle School Status (Activate/Deactivate)
const toggleSchoolStatus = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid School ID." });
    }

    const school = await School.findById(id);
    if (!school) {
      return res.status(404).json({ success: false, message: "School not found." });
    }

    // Toggle the status
    school.status = school.status === "active" ? "inactive" : "active";
    await school.save();

    if (school.status === "inactive") {
      // 🔑 When deactivating: Lock out ALL users of this school
      await User.updateMany(
        { schoolId: school._id, status: "active" },
        { $set: { status: "inactive" } }
      );
    } else {
      // ✅ NEW: When reactivating: Reactivate ALL users of this school
      await User.updateMany(
        { schoolId: school._id, status: "inactive" },
        { $set: { status: "active" } }
      );
    }

    res.status(200).json({
      success: true,
      message: `School ${school.status === "active" ? "activated" : "deactivated"} successfully!`,
      school,
    });
  } catch (error) {
    console.error("Toggle school status error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

module.exports = {
  getAllSchools,
  getMySchool,
  onboardSchool,
  updateSchool,
  toggleSchoolStatus,
};
