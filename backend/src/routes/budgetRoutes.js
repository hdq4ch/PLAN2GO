const express = require('express');
const router = express.Router();
const budgetController = require('../controllers/budgetController');
const { authenticate } = require('../middleware/auth');
const validators = require('../middleware/validators');

router.use(authenticate);

// Trip-scoped budget routes
router.route('/:tripId')
  .get(budgetController.getExpenses)
  .post(validators.addExpense, budgetController.addExpense);

router.get('/:tripId/summary', budgetController.getSummary);
router.get('/:tripId/daily', budgetController.getDailyBreakdown);
router.get('/:tripId/categories', budgetController.getCategoryBreakdown);

// Individual expense operations
router.route('/expense/:expenseId')
  .put(budgetController.updateExpense)
  .delete(budgetController.deleteExpense);

module.exports = router;
