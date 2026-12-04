import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { AdminCredential } from '../models/AdminCredential.js';
import { connectDatabase } from '../config/database.js';
import { ENV } from '../config/env.js';

const bootstrapAdmin = async () => {
  console.log('--- Banashankari Enterprises Admin Bootstrap ---');
  await connectDatabase();

  if (mongoose.connection.readyState !== 1) {
    console.error('❌ Cannot bootstrap admin: MongoDB is not connected.');
    console.log('Please ensure your MONGODB_URI in server/.env is active.');
    process.exit(1);
  }

  const normalizedAdminId = ENV.INITIAL_ADMIN_ID.toLowerCase().trim();
  const existingAdmin = await AdminCredential.findOne({ adminId: normalizedAdminId });

  if (existingAdmin) {
    console.log(`ℹ️ Admin credential already exists: ${existingAdmin.adminId} (Role: ${existingAdmin.role})`);
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(ENV.INITIAL_ADMIN_PASSWORD, 12);

  const admin = await AdminCredential.create({
    adminId: normalizedAdminId,
    name: ENV.INITIAL_ADMIN_NAME,
    passwordHash,
    role: 'admin',
    accountStatus: 'active',
  });

  console.log('✅ Administrator credential created successfully:');
  console.log(`   Admin ID: ${admin.adminId}`);
  console.log(`   Name:     ${admin.name}`);
  console.log(`   Role:     ${admin.role}`);
  console.log('⚠️ Please change your temporary password upon first login at /admin/login');

  await mongoose.disconnect();
  process.exit(0);
};

bootstrapAdmin().catch((err) => {
  console.error('Admin bootstrap error:', err);
  process.exit(1);
});
