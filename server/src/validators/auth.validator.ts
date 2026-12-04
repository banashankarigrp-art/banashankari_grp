import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .preprocess((v) => (typeof v === 'string' ? v.trim() : v), z.string().min(2, 'Name must be at least 2 characters').max(100)),
  email: z
    .preprocess(
      (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
      z.string().email('Please enter a valid email address')
    ),
  phone: z
    .preprocess(
      (v) => (typeof v === 'string' ? v.trim() : v),
      z.string().min(6, 'Please enter a valid phone number (at least 6 digits)')
    ),
  role: z
    .preprocess(
      () => 'customer',
      z.enum(['customer'])
    ),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().optional(),
  agreeToTerms: z.any().optional(),
}).refine((data) => !data.confirmPassword || data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

export const loginSchema = z.object({
  email: z.string().optional(),
  identifier: z.string().optional(),
  phone: z.string().optional(),
  password: z.string().min(1, 'Password is required'),
}).refine(
  (data) => Boolean((data.email && data.email.trim()) || (data.identifier && data.identifier.trim()) || (data.phone && data.phone.trim())),
  {
    message: 'Please provide either an email or mobile number',
    path: ['email'],
  }
);

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase(),
});

export const adminLoginSchema = z.object({
  adminId: z
    .preprocess(
      (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
      z.string().min(1, 'Admin ID is required')
    ),
  password: z.string().min(1, 'Password is required'),
});

export const updateAdminCredentialsSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newAdminId: z
      .preprocess(
        (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
        z
          .string()
          .min(3, 'Admin ID must be at least 3 characters')
          .max(40, 'Admin ID must be at most 40 characters')
          .regex(/^[a-z0-9_-]+$/, 'Admin ID can only contain letters, numbers, underscores, and hyphens')
          .optional()
      )
      .optional(),
    newPassword: z
      .string()
      .min(6, 'New password must be at least 6 characters')
      .optional()
      .or(z.literal('')),
    confirmPassword: z.string().optional().or(z.literal('')),
  })
  .refine((data) => Boolean(data.newAdminId || (data.newPassword && data.newPassword.length > 0)), {
    message: 'Please provide a new Admin ID or a new password to update',
    path: ['newAdminId'],
  })
  .refine((data) => !data.newPassword || !data.confirmPassword || data.newPassword === data.confirmPassword, {
    message: "New passwords don't match",
    path: ['confirmPassword'],
  });

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});
