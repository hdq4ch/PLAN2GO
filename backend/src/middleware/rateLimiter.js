const rateLimit = require('express-rate-limit');

const createLimiter = (windowMin, max, message) =>
  rateLimit({
    windowMs: windowMin * 60 * 1000,
    max,
    message: { success: false, message },
    standardHeaders: true,
    legacyHeaders: false,
  });

// General API limiter
const apiLimiter = createLimiter(15, 200, 'Too many requests. Please try again later.');

// Strict limiter for auth routes
const authLimiter = createLimiter(15, 20, 'Too many auth attempts. Please wait 15 minutes.');

// Export/PDF limiter
const exportLimiter = createLimiter(60, 10, 'Export limit reached. Try again in an hour.');

module.exports = { apiLimiter, authLimiter, exportLimiter };
