const express = require('express');
const router = express.Router();
const passport = require('passport');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const validators = require('../middleware/validators');

// Auth limiter on all auth routes
router.use(authLimiter);

router.post('/register', validators.register, authController.register);
router.post('/login', validators.login, authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);

// Google OAuth
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }));
router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/api/auth/google/failure' }),
  authController.googleCallback
);
router.get('/google/failure', (req, res) => {
  res.redirect(`${process.env.CLIENT_URL}/login?error=oauth_failed`);
});

module.exports = router;
