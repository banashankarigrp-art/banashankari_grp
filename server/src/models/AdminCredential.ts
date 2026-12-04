import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import { ENV } from '../config/env.js';

export interface IAdminCredentialDocument extends Document {
  adminId: string;
  name: string;
  passwordHash: string;
  role: 'admin';
  accountStatus: 'active' | 'suspended';
  lastLoginAt?: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
  toSafeObject(): Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const AdminCredentialSchema = new Schema<IAdminCredentialDocument>(
  {
    adminId: {
      type: String,
      required: [true, 'Admin ID is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      minlength: 3,
      maxlength: 40,
    },
    name: {
      type: String,
      default: 'Ramesh S H (Admin)',
      trim: true,
      maxlength: 100,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ['admin'],
      default: 'admin',
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
    lastLoginAt: Date,
  },
  {
    timestamps: true,
    collection: 'admin_credentials',
  }
);

AdminCredentialSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

AdminCredentialSchema.methods.toSafeObject = function (): Record<string, any> {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.__v;
  return obj;
};

export const AdminCredential = mongoose.model<IAdminCredentialDocument>('AdminCredential', AdminCredentialSchema);

export const ensureDefaultAdminCredential = async (): Promise<IAdminCredentialDocument | null> => {
  if (mongoose.connection.readyState !== 1) {
    return null;
  }

  const count = await AdminCredential.countDocuments();
  if (count > 0) {
    return null;
  }

  const passwordHash = await bcrypt.hash(ENV.INITIAL_ADMIN_PASSWORD, 12);
  const admin = await AdminCredential.create({
    adminId: ENV.INITIAL_ADMIN_ID.toLowerCase().trim(),
    name: ENV.INITIAL_ADMIN_NAME,
    passwordHash,
    role: 'admin',
    accountStatus: 'active',
  });

  console.log(`✅ Seeded default Admin ID in admin_credentials collection: ${admin.adminId}`);
  return admin;
};
