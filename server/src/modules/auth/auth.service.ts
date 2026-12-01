import bcrypt from 'bcryptjs';
import { User } from '../../models/User';
import { AppError } from '../../utils/AppError';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/jwt';
import { LoginInput, RegisterInput } from './auth.schema';

export async function registerUser(input: RegisterInput) {
  const existing = await User.findOne({ email: input.email });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
  });

  const payload = { userId: user._id.toString(), email: user.email };
  return {
    user: { id: user._id.toString(), name: user.name, email: user.email },
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

export async function loginUser(input: LoginInput) {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isMatch = await bcrypt.compare(input.password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const payload = { userId: user._id.toString(), email: user.email };
  return {
    user: { id: user._id.toString(), name: user.name, email: user.email },
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

export async function refreshSession(refreshToken: string) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError('Session expired, please log in again', 401);
  }

  const user = await User.findById(payload.userId);
  if (!user) {
    throw new AppError('User no longer exists', 401);
  }

  const nextPayload = { userId: user._id.toString(), email: user.email };
  return {
    user: { id: user._id.toString(), name: user.name, email: user.email },
    accessToken: signAccessToken(nextPayload),
    refreshToken: signRefreshToken(nextPayload),
  };
}

export async function getCurrentUser(userId: string) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return { id: user._id.toString(), name: user.name, email: user.email };
}