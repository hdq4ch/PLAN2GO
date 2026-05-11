const AppError = require('../utils/AppError');

// ── RBAC: Require specific roles ───────────────────────────────────────────
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Authentication required', 401));
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(`Access denied. Required role: ${roles.join(' or ')}`, 403)
      );
    }
    next();
  };
};

// ── Shorthand helpers ──────────────────────────────────────────────────────
const adminOnly = requireRole('admin');
const travelerOrAdmin = requireRole('traveler', 'admin');

module.exports = { requireRole, adminOnly, travelerOrAdmin };
