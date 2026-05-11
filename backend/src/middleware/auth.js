const passport = require('passport');
const AppError = require('../utils/AppError');

// ── Require Authentication ─────────────────────────────────────────────────
const authenticate = (req, res, next) => {
  passport.authenticate('jwt', { session: false }, (err, user, info) => {
    if (err) return next(err);
    if (!user) {
      const message = info?.message || 'Authentication required';
      return next(new AppError(message, 401));
    }
    if (user.isBanned) {
      return next(new AppError('Your account has been suspended', 403));
    }
    req.user = user;
    next();
  })(req, res, next);
};

// ── Optional Authentication (public routes that show more if logged in) ─────
const optionalAuth = (req, res, next) => {
  passport.authenticate('jwt', { session: false }, (err, user) => {
    if (user && !user.isBanned) req.user = user;
    next();
  })(req, res, next);
};

module.exports = { authenticate, optionalAuth };
