const { body, param, query, validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

// Middleware: run after validators
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => `${e.path}: ${e.msg}`).join('; ');
    return next(new AppError(messages, 400));
  }
  next();
};

const validators = {
  register: [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 60 }),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    validate,
  ],
  login: [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
    validate,
  ],
  createTrip: [
    body('title').trim().notEmpty().withMessage('Trip title required').isLength({ max: 120 }),
    body('startDate').isISO8601().withMessage('Valid start date required'),
    body('endDate').isISO8601().withMessage('Valid end date required'),
    body('totalBudget').optional().isNumeric().isFloat({ min: 0 }),
    body('currency').optional().isLength({ min: 3, max: 3 }),
    validate,
  ],
  addExpense: [
    body('category')
      .isIn(['lodging', 'food', 'transport', 'activities', 'misc'])
      .withMessage('Invalid category'),
    body('amount').isFloat({ min: 0 }).withMessage('Valid amount required'),
    body('date').isISO8601().withMessage('Valid date required'),
    body('currency').optional().isLength({ min: 3, max: 3 }),
    validate,
  ],
  objectIdParam: (paramName) => [
    param(paramName).isMongoId().withMessage(`Invalid ${paramName}`),
    validate,
  ],
};

module.exports = validators;
