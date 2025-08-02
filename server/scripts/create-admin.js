const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import User model
const User = require('../models/User');

const createAdminUser = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-system');
    console.log('Connected to MongoDB');

    // Check if admin user already exists
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('Admin user already exists');
      process.exit(0);
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash('admin123', salt);

    // Create admin user
    const adminUser = new User({
      role: 'admin',
      customName: 'System Administrator',
      loginId: 'ADMIN001',
      password: hashedPassword,
      isBlocked: false,
      isOnline: false
    });

    await adminUser.save();

    console.log('✅ Admin user created successfully!');
    console.log('📋 Login credentials:');
    console.log('   Login ID: ADMIN001');
    console.log('   Password: admin123');
    console.log('');
    console.log('⚠️  IMPORTANT: Change these credentials after first login!');

  } catch (error) {
    console.error('❌ Error creating admin user:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

// Run the script
createAdminUser(); 