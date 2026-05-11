const BudgetService = require('../services/BudgetService');
const catchAsync = require('../utils/catchAsync');

// GET /api/budget/:tripId
exports.getExpenses = catchAsync(async (req, res) => {
  const expenses = await BudgetService.getTripExpenses(req.params.tripId, req.user._id);
  res.json({ success: true, data: expenses });
});

// POST /api/budget/:tripId
exports.addExpense = catchAsync(async (req, res) => {
  const expense = await BudgetService.addExpense(req.params.tripId, req.user._id, req.body);
  res.status(201).json({ success: true, data: expense });
});

// PUT /api/budget/expense/:expenseId
exports.updateExpense = catchAsync(async (req, res) => {
  const expense = await BudgetService.updateExpense(req.params.expenseId, req.user._id, req.body);
  res.json({ success: true, data: expense });
});

// DELETE /api/budget/expense/:expenseId
exports.deleteExpense = catchAsync(async (req, res) => {
  const result = await BudgetService.deleteExpense(req.params.expenseId, req.user._id);
  res.json({ success: true, ...result });
});

// GET /api/budget/:tripId/summary
exports.getSummary = catchAsync(async (req, res) => {
  const summary = await BudgetService.getSummary(req.params.tripId, req.user._id);
  res.json({ success: true, data: summary });
});

// GET /api/budget/:tripId/daily
exports.getDailyBreakdown = catchAsync(async (req, res) => {
  const data = await BudgetService.dailyTotal(req.params.tripId, req.user._id);
  res.json({ success: true, data });
});

// GET /api/budget/:tripId/categories
exports.getCategoryBreakdown = catchAsync(async (req, res) => {
  const data = await BudgetService.byCategory(req.params.tripId, req.user._id);
  res.json({ success: true, data });
});
