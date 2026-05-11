const AuthService = require('../services/AuthService');
const catchAsync = require('../utils/catchAsync');

// POST /api/auth/register
exports.register = catchAsync(async (req, res) => {
  const { name, email, password } = req.body;
  const result = await AuthService.register({ name, email, password });

  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'Strict', maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.status(201).json({ success: true, data: result.user, accessToken: result.accessToken });
});

// POST /api/auth/login
exports.login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const result = await AuthService.login({ email, password });

  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'Strict', maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({ success: true, data: result.user, accessToken: result.accessToken });
});

// POST /api/auth/refresh
exports.refresh = catchAsync(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body.refreshToken;
  if (!token) return res.status(401).json({ success: false, message: 'Refresh token required' });

  const result = await AuthService.refreshToken(token);

  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'Strict', maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({ success: true, accessToken: result.accessToken });
});

// POST /api/auth/logout
exports.logout = catchAsync(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body.refreshToken;
  if (token && req.user) {
    await AuthService.logout(req.user._id, token);
  }
  res.clearCookie('refreshToken');
  res.json({ success: true, message: 'Logged out successfully' });
});

// GET /api/auth/me
exports.getMe = catchAsync(async (req, res) => {
  res.json({ success: true, data: req.user });
});

// Google OAuth callback handler
exports.googleCallback = catchAsync(async (req, res) => {
  const result = await AuthService.oauthCallback(req.user);
  const frontendUrl = process.env.CLIENT_URL || 'http://localhost:5173';

  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'Lax', maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  // Redirect to frontend with access token in query (frontend will store in memory)
  res.redirect(`${frontendUrl}/auth/callback?token=${result.accessToken}`);
});
