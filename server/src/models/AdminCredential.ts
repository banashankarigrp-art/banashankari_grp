import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import { ENV } from '../config/env.js';

export interface IAdminCredentialDocument extends Document {
  adminId: string;
  email: string;
  name: string;
  passwordHash: string;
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
    },
    email: {
      type: String,
      required: [true, 'Admin email is required'],
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      default: 'Ramesh S H (Admin)',
      trim: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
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
  return {
    _id: this._id.toString(),
    adminId: this.adminId,
    email: this.email,
    name: this.name,
    role: 'admin',
    accountStatus: 'active',
    emailVerified: true,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const AdminCredential = mongoose.model<IAdminCredentialDocument>(
  'AdminCredential',
  AdminCredentialSchema
);

export const ensureDefaultAdminCredential = async (): Promise<void> => {
  if (mongoose.connection.readyState !== 1) return;
  const count = await AdminCredential.countDocuments();
  if (count > 0) return;

  const passwordHash = await bcrypt.hash(ENV.INITIAL_ADMIN_PASSWORD, 12);
  await AdminCredential.create({
    adminId: ENV.INITIAL_ADMIN_ID,
    email: ENV.INITIAL_ADMIN_EMAIL.toLowerCase(),
    name: ENV.INITIAL_ADMIN_NAME,
    passwordHash,
  });
  console.log(`✅ Created default AdminCredential in MongoDB (adminId: "${ENV.INITIAL_ADMIN_ID}")`);
};
