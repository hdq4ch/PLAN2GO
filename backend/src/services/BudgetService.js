const Budget = require('../models/Budget');
const Trip = require('../models/Trip');
const AppError = require('../utils/AppError');
const { convertCurrency } = require('../utils/currencyConverter');
const { sendBudgetAlert } = require('../utils/emailService');
const logger = require('../utils/logger');

class BudgetService {
  // ── Add Expense ───────────────────────────────────────────────────────────
  static async addExpense(tripId, userId, data) {
    const trip = await Trip.findOne({ _id: tripId, userId });
    if (!trip) throw new AppError('Trip not found or unauthorized', 404);

    // Normalize to USD for comparisons
    let amountUSD = data.amount;
    if (data.currency && data.currency !== 'USD') {
      amountUSD = await convertCurrency(data.amount, data.currency, 'USD');
    }

    const expense = await Budget.create({ ...data, tripId, userId, amountUSD });

    // Check if total exceeds budget
    await this._checkBudgetAlert(tripId, userId, trip);

    return expense;
  }

  // ── Get All Expenses for Trip ─────────────────────────────────────────────
  static async getTripExpenses(tripId, userId) {
    const trip = await Trip.findOne({ _id: tripId, userId });
    if (!trip) throw new AppError('Trip not found', 404);

    return Budget.find({ tripId }).sort({ date: 1 });
  }

  // ── Daily Totals ──────────────────────────────────────────────────────────
  static async dailyTotal(tripId, userId) {
    await this._assertOwner(tripId, userId);

    const result = await Budget.aggregate([
      { $match: { tripId: require('mongoose').Types.ObjectId.createFromHexString(tripId) } },
      {
        $group: {
          _id: '$dayIndex',
          total: { $sum: '$amountUSD' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return result.map((r) => ({ dayIndex: r._id, total: r.total, count: r.count }));
  }

  // ── Trip Total ────────────────────────────────────────────────────────────
  static async tripTotal(tripId, userId) {
    await this._assertOwner(tripId, userId);

    const result = await Budget.aggregate([
      { $match: { tripId: require('mongoose').Types.ObjectId.createFromHexString(tripId) } },
      { $group: { _id: null, total: { $sum: '$amountUSD' } } },
    ]);

    return result[0]?.total || 0;
  }

  // ── By Category ───────────────────────────────────────────────────────────
  static async byCategory(tripId, userId) {
    await this._assertOwner(tripId, userId);

    const result = await Budget.aggregate([
      { $match: { tripId: require('mongoose').Types.ObjectId.createFromHexString(tripId) } },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amountUSD' },
          count: { $sum: 1 },
          avgAmount: { $avg: '$amountUSD' },
        },
      },
      { $sort: { total: -1 } },
    ]);

    return result.map((r) => ({
      category: r._id,
      total: parseFloat(r.total.toFixed(2)),
      count: r.count,
      average: parseFloat(r.avgAmount.toFixed(2)),
    }));
  }

  // ── Summary (combined) ────────────────────────────────────────────────────
  static async getSummary(tripId, userId) {
    const [trip, totalSpent, byCategory, dailyBreakdown] = await Promise.all([
      Trip.findOne({ _id: tripId, userId }),
      this.tripTotal(tripId, userId),
      this.byCategory(tripId, userId),
      this.dailyTotal(tripId, userId),
    ]);

    if (!trip) throw new AppError('Trip not found', 404);

    return {
      tripBudget: trip.totalBudget,
      totalSpent,
      remaining: trip.totalBudget - totalSpent,
      percentUsed: trip.totalBudget > 0 ? ((totalSpent / trip.totalBudget) * 100).toFixed(1) : 0,
      byCategory,
      dailyBreakdown,
    };
  }

  // ── Update Expense ────────────────────────────────────────────────────────
  static async updateExpense(expenseId, userId, data) {
    const expense = await Budget.findOneAndUpdate(
      { _id: expenseId, userId },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!expense) throw new AppError('Expense not found', 404);
    return expense;
  }

  // ── Delete Expense ────────────────────────────────────────────────────────
  static async deleteExpense(expenseId, userId) {
    const expense = await Budget.findOneAndDelete({ _id: expenseId, userId });
    if (!expense) throw new AppError('Expense not found', 404);
    return { message: 'Expense deleted' };
  }

  // ── Internal helpers ──────────────────────────────────────────────────────
  static async _assertOwner(tripId, userId) {
    const trip = await Trip.findOne({ _id: tripId, userId });
    if (!trip) throw new AppError('Trip not found or unauthorized', 404);
    return trip;
  }

  static async _checkBudgetAlert(tripId, userId, trip) {
    try {
      const total = await this.tripTotal(tripId, userId.toString());
      if (trip.totalBudget > 0) {
        const percent = (total / trip.totalBudget) * 100;
        if (percent >= 90) {
          const user = await require('../models/User').findById(userId);
          if (user) {
            await sendBudgetAlert(user.email, trip.title, percent, total, trip.totalBudget);
          }
        }
      }
    } catch (err) {
      logger.warn(`Budget alert check failed: ${err.message}`);
    }
  }
}

module.exports = BudgetService;
