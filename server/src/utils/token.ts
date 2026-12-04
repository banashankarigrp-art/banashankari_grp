import jwt from 'jsonwebtoken';
import { Response } from 'express';
import { ENV } from '../config/env.js';

export interface TokenPayload {
  userId: string;
  email?: string;
  adminId?: string;
  role: 'customer' | 'seller' | 'admin';
}

export interface TokenUserInput {
  _id: any;
  email?: string;
  adminId?: string;
  role: 'customer' | 'seller' | 'admin';
}

export const generateAccessToken = (user: TokenUserInput): string => {
  return jwt.sign(
    {
      userId: user._id.toString(),
      ...(user.email ? { email: user.email } : {}),
      ...(user.adminId ? { adminId: user.adminId } : {}),
      role: user.role,
    },
    ENV.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );
};

export const generateRefreshToken = (user: TokenUserInput): string => {
  return jwt.sign(
    {
      userId: user._id.toString(),
      ...(user.email ? { email: user.email } : {}),
      ...(user.adminId ? { adminId: user.adminId } : {}),
      role: user.role,
    },
    ENV.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );
};

export const verifyAccessToken = (token: string): TokenPayload | null => {
  try {
    return jwt.verify(token, ENV.JWT_ACCESS_SECRET) as TokenPayload;
  } catch (error) {
    return null;
  }
};

export const verifyRefreshToken = (token: string): TokenPayload | null => {
  try {
    return jwt.verify(token, ENV.JWT_REFRESH_SECRET) as TokenPayload;
  } catch (error) {
    return null;
  }
};

export const setAuthCookies = (res: Response, accessToken: string, refreshToken: string) => {
  const isProd = ENV.NODE_ENV === 'production';

  res.cookie('access_token', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 15 * 60 * 1000, // 15 minutes
    path: '/',
  });

  res.cookie('refresh_token', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  });
};

export const clearAuthCookies = (res: Response) => {
  const isProd = ENV.NODE_ENV === 'production';
  res.clearCookie('access_token', {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    path: '/',
  });
  res.clearCookie('refresh_token', {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    path: '/',
  });
};
