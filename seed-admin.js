require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("./models/User");
const School = require("./models/School");
const Class = require("./models/Class");

async function seedAdmin() {
  try {
    console.log("🔌 Connecting to database...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to database\n");

    // 1. Create or Find a default School
    let school = await School.findOne({ name: "Edulog Academy" });
    if (!school) {
      school = await School.create({
        name: "Edulog Academy",
        address: "123 Education Street, Lagos",
        phone: "08000000000",
        email: "info@edulogacademy.com",
        status: "active",
        subscriptionPlan: "premium",
      });
      console.log("✅ Default School 'Edulog Academy' created.\n");
    } else {
      console.log("ℹ️  School 'Edulog Academy' already exists.\n");
    }

    // 2. Check if admin already exists by email (to catch old admins without schoolId)
        // 2. Check if admin already exists by email
    const existingAdmin = await User.findOne({ email: "admin@example.com" });
    
    if (existingAdmin) {
      console.log("⚠️  An admin with this email already exists in the database.");
      
      // ✅ FORCE UPGRADE TO SUPER ADMIN for the seed account
      existingAdmin.role = "super_admin";
      existingAdmin.schoolId = school._id;
      existingAdmin.status = "active";
      await existingAdmin.save();
      console.log("   ✅ Upgraded existing admin to 'super_admin' and linked to school.\n");
      
      console.log("📋 You can log in with your Super Admin credentials:");
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      console.log(`   School:   ${school.name}`);
      console.log(`   Email:    admin@example.com`);
      console.log(`   Password: admin123 (or your current password)`);
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
      
      process.exit(0);
    }

    // 3. If no admin exists, create a new one linked to the school
    const adminData = {
      schoolId: school._id,
      fullname: "Platform Owner",
      email: "superadmin@rms.com", // Change this email
      phone: "08000000000",
      password: await bcrypt.hash("super123", 10), // Change this password
      role: "super_admin", // ✅ CRITICAL CHANGE
      status: "active",
      mustChangePassword: false,
    };

    await User.create(adminData);
    console.log("✅ New Admin account created successfully!\n");
    console.log("📋 Login Credentials:");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`   School:   ${school.name}`);
    console.log(`   Email:    ${adminData.email}`);
    console.log(`   Password: admin123`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    // 4. Clean up orphaned classTeacher references
    console.log("🧹 Cleaning up orphaned class teacher references...");
    const classesWithOrphanedTeachers = await Class.find({
      classTeacher: { $ne: null },
    });

    let cleanedCount = 0;
    for (const cls of classesWithOrphanedTeachers) {
      const teacherExists = await User.findById(cls.classTeacher);
      if (!teacherExists) {
        cls.classTeacher = null;
        await cls.save();
        cleanedCount++;
      }
    }

    if (cleanedCount === 0) {
      console.log("   ✅ No orphaned references found.");
    } else {
      console.log(`\n   Total cleaned: ${cleanedCount} class(es)`);
    }

    console.log("\n🎉 You can now log in with the credentials above!");
    console.log(
      "⚠️  Note: You may need to re-assign class teachers via the Admin UI since the schema changed.\n",
    );

    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

seedAdmin();
