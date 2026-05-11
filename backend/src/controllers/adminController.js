const User = require('../models/User');
const Trip = require('../models/Trip');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

// GET /api/admin/users
exports.listUsers = catchAsync(async (req, res) => {
  const { page = 1, limit = 20, search, role } = req.query;
  const query = {};
  if (search) query.$or = [
    { name: { $regex: search, $options: 'i' } },
    { email: { $regex: search, $options: 'i' } },
  ];
  if (role) query.role = role;

  const [users, total] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(parseInt(limit)),
    User.countDocuments(query),
  ]);

  res.json({ success: true, data: users, total, page: parseInt(page), pages: Math.ceil(total / limit) });
});

// PATCH /api/admin/users/:id/ban
exports.banUser = catchAsync(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isBanned: true, refreshTokens: [] },
    { new: true }
  );
  if (!user) throw new AppError('User not found', 404);
  res.json({ success: true, message: `User ${user.email} banned`, data: user });
});

// PATCH /api/admin/users/:id/unban
exports.unbanUser = catchAsync(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isBanned: false },
    { new: true }
  );
  if (!user) throw new AppError('User not found', 404);
  res.json({ success: true, message: `User ${user.email} unbanned`, data: user });
});

// PATCH /api/admin/users/:id/role
exports.changeRole = catchAsync(async (req, res) => {
  const { role } = req.body;
  if (!['traveler', 'admin'].includes(role)) throw new AppError('Invalid role', 400);
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  if (!user) throw new AppError('User not found', 404);
  res.json({ success: true, data: user });
});

// GET /api/admin/trips
exports.listAllTrips = catchAsync(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const [trips, total] = await Promise.all([
    Trip.find({})
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit)),
    Trip.countDocuments(),
  ]);
  res.json({ success: true, data: trips, total, page: parseInt(page) });
});

// GET /api/admin/stats
exports.getStats = catchAsync(async (req, res) => {
  const [totalUsers, totalTrips, bannedUsers] = await Promise.all([
    User.countDocuments(),
    Trip.countDocuments(),
    User.countDocuments({ isBanned: true }),
  ]);
  res.json({ success: true, data: { totalUsers, totalTrips, bannedUsers } });
});
