const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const AppError = require('../utils/AppError');

class AuthService {
  // ── Token Generation ──────────────────────────────────────────────────────
  static generateAccessToken(userId, role) {
    return jwt.sign(
      { sub: userId, role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
    );
  }

  static generateRefreshToken() {
    return crypto.randomBytes(40).toString('hex');
  }

  // ── Register ──────────────────────────────────────────────────────────────
  static async register({ name, email, password }) {
    const existing = await User.findOne({ email });
    if (existing) throw new AppError('Email already in use', 409);

    const user = await User.create({ name, email, passwordHash: password });
    const accessToken = this.generateAccessToken(user._id, user.role);
    const refreshToken = this.generateRefreshToken();

    await User.findByIdAndUpdate(user._id, {
      $push: { refreshTokens: refreshToken },
      lastLogin: new Date(),
    });

    return { user: user.toPublicProfile(), accessToken, refreshToken };
  }

  // ── Login ─────────────────────────────────────────────────────────────────
  static async login({ email, password }) {
    const user = await User.findOne({ email }).select('+passwordHash +refreshTokens');
    if (!user || !user.passwordHash)
      throw new AppError('Invalid credentials', 401);

    if (user.isBanned) throw new AppError('Account has been suspended', 403);

    const isMatch = await user.comparePassword(password);
    if (!isMatch) throw new AppError('Invalid credentials', 401);

    const accessToken = this.generateAccessToken(user._id, user.role);
    const refreshToken = this.generateRefreshToken();

    // Limit stored refresh tokens to last 5
    const tokens = [...(user.refreshTokens || []).slice(-4), refreshToken];
    await User.findByIdAndUpdate(user._id, {
      refreshTokens: tokens,
      lastLogin: new Date(),
    });

    return { user: user.toPublicProfile(), accessToken, refreshToken };
  }

  // ── Refresh Token ─────────────────────────────────────────────────────────
  static async refreshToken(token) {
    const user = await User.findOne({ refreshTokens: token }).select('+refreshTokens');
    if (!user) throw new AppError('Invalid refresh token', 401);

    // Rotate: remove old, add new
    const newRefreshToken = this.generateRefreshToken();
    const tokens = user.refreshTokens.filter((t) => t !== token);
    tokens.push(newRefreshToken);

    await User.findByIdAndUpdate(user._id, { refreshTokens: tokens });

    const accessToken = this.generateAccessToken(user._id, user.role);
    return { accessToken, refreshToken: newRefreshToken };
  }

  // ── Logout ────────────────────────────────────────────────────────────────
  static async logout(userId, refreshToken) {
    await User.findByIdAndUpdate(userId, {
      $pull: { refreshTokens: refreshToken },
    });
  }

  // ── OAuth Callback ────────────────────────────────────────────────────────
  static async oauthCallback(user) {
    const accessToken = this.generateAccessToken(user._id, user.role);
    const refreshToken = this.generateRefreshToken();

    const dbUser = await User.findById(user._id).select('+refreshTokens');
    const tokens = [...(dbUser.refreshTokens || []).slice(-4), refreshToken];
    await User.findByIdAndUpdate(user._id, {
      refreshTokens: tokens,
      lastLogin: new Date(),
    });

    return { user: user.toPublicProfile(), accessToken, refreshToken };
  }
}

module.exports = AuthService;
