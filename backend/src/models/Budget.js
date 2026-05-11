const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: ['lodging', 'food', 'transport', 'activities', 'misc'],
      required: [true, 'Budget category is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
    currency: { type: String, default: 'USD', uppercase: true, maxlength: 3 },
    amountUSD: { type: Number, default: null }, // normalized amount
    date: { type: Date, required: true },
    dayIndex: { type: Number, default: null },
    note: { type: String, maxlength: 200 },
    receiptUrl: { type: String, default: null },
  },
  { timestamps: true }
);

// Index for fast trip budget queries
budgetSchema.index({ tripId: 1, category: 1 });
budgetSchema.index({ tripId: 1, date: 1 });

module.exports = mongoose.model('Budget', budgetSchema);
