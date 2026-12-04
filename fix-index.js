require("dotenv").config();
const mongoose = require("mongoose");

async function fixUserIndex() {
  try {
    console.log("🔌 Connecting to database...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to database\n");

    const User = require("./models/User");

    console.log("🔧 Fixing User indexes...");
    
    // 1. Drop the old global email index
    await User.collection.dropIndex("email_1").catch(() => {
      console.log("  - Old index email_1 not found, skipping drop.");
    });

    // 2. Drop the old global phone index (optional but recommended for consistency)
    await User.collection.dropIndex("phone_1").catch(() => {
      console.log("  - Old index phone_1 not found, skipping drop.");
    });
    
    // 3. Create the new compound unique indexes (Email/Phone + School ID)
    await User.collection.createIndex({ email: 1, schoolId: 1 }, { unique: true });
    console.log("  ✅ Created unique compound index on: { email: 1, schoolId: 1 }");
    
    await User.collection.createIndex({ phone: 1, schoolId: 1 }, { unique: true });
    console.log("  ✅ Created unique compound index on: { phone: 1, schoolId: 1 }");

    console.log("\n🎉 User indexes updated successfully! Emails and phones are now unique per school.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

fixUserIndex();