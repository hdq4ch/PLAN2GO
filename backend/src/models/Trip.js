const mongoose = require('mongoose');

// ── Sub-schema: Stop ──────────────────────────────────────────────────────────
const StopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    location: { type: String, required: true },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    transportMode: {
      type: String,
      enum: ['walking', 'driving', 'cycling', 'transit', 'flight', 'boat'],
      default: 'driving',
    },
    durationHours: { type: Number, default: 0 },
    notes: { type: String, maxlength: 500 },
    weather: {
      temp: Number,
      description: String,
      icon: String,
      humidity: Number,
      cachedAt: Date,
    },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

// ── Sub-schema: Day ───────────────────────────────────────────────────────────
const DaySchema = new mongoose.Schema(
  {
    dayIndex: { type: Number, required: true },
    date: { type: Date, required: true },
    stops: [StopSchema],
    notes: { type: String, maxlength: 1000 },
  },
  { _id: false }
);

// ── Main Trip Schema ──────────────────────────────────────────────────────────
const tripSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Trip title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: { type: String, maxlength: 500 },
    coverImage: { type: String, default: null },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    days: [DaySchema],
    totalBudget: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'USD', uppercase: true, maxlength: 3 },
    isPublic: { type: Boolean, default: false },
    shareToken: { type: String, unique: true, sparse: true },
    destinations: [{ type: String }],
    tags: [{ type: String, lowercase: true }],
  },
  { timestamps: true }
);

// Virtual: duration in days
tripSchema.virtual('durationDays').get(function () {
  if (!this.startDate || !this.endDate) return 0;
  return Math.ceil((this.endDate - this.startDate) / (1000 * 60 * 60 * 24)) + 1;
});

tripSchema.set('toJSON', { virtuals: true });
tripSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Trip', tripSchema);
