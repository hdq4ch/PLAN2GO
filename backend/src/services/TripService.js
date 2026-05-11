const { v4: uuidv4 } = require('uuid');
const Trip = require('../models/Trip');
const Budget = require('../models/Budget');
const AppError = require('../utils/AppError');
const { generateTripPDF } = require('../utils/pdfGenerator');
const logger = require('../utils/logger');

class TripService {
  // ── Create Trip ───────────────────────────────────────────────────────────
  static async createTrip(userId, data) {
    const { title, description, startDate, endDate, totalBudget, currency, destinations, tags } = data;

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) throw new AppError('End date must be after start date', 400);

    const durationDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

    // Auto-generate empty days
    const days = Array.from({ length: durationDays }, (_, i) => ({
      dayIndex: i,
      date: new Date(start.getTime() + i * 86400000),
      stops: [],
      notes: '',
    }));

    const trip = await Trip.create({
      userId,
      title,
      description,
      startDate: start,
      endDate: end,
      days,
      totalBudget: totalBudget || 0,
      currency: currency || 'USD',
      destinations: destinations || [],
      tags: tags || [],
    });

    return trip;
  }

  // ── Get All User Trips ────────────────────────────────────────────────────
  static async getUserTrips(userId, { page = 1, limit = 10, search } = {}) {
    const query = { userId };
    if (search) query.title = { $regex: search, $options: 'i' };

    const [trips, total] = await Promise.all([
      Trip.find(query)
        .select('-days.stops.weather') // exclude heavy weather data in list view
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Trip.countDocuments(query),
    ]);

    return { trips, total, page, pages: Math.ceil(total / limit) };
  }

  // ── Get Single Trip ───────────────────────────────────────────────────────
  static async getTripById(tripId, userId) {
    const trip = await Trip.findById(tripId).populate('userId', 'name email avatar');
    if (!trip) throw new AppError('Trip not found', 404);

    // Allow owner or public trips
    if (!trip.isPublic && trip.userId._id.toString() !== userId.toString()) {
      throw new AppError('Access denied', 403);
    }
    return trip;
  }

  // ── Update Trip ───────────────────────────────────────────────────────────
  static async updateTrip(tripId, userId, data) {
    const trip = await Trip.findOneAndUpdate(
      { _id: tripId, userId },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!trip) throw new AppError('Trip not found or unauthorized', 404);
    return trip;
  }

  // ── Delete Trip ───────────────────────────────────────────────────────────
  static async deleteTrip(tripId, userId) {
    const trip = await Trip.findOneAndDelete({ _id: tripId, userId });
    if (!trip) throw new AppError('Trip not found or unauthorized', 404);
    await Budget.deleteMany({ tripId });
    return { message: 'Trip deleted successfully' };
  }

  // ── Add Stop to Day ───────────────────────────────────────────────────────
  static async addStop(tripId, userId, dayIndex, stopData) {
    const trip = await Trip.findOne({ _id: tripId, userId });
    if (!trip) throw new AppError('Trip not found', 404);

    const day = trip.days.find((d) => d.dayIndex === dayIndex);
    if (!day) throw new AppError(`Day ${dayIndex} not found in trip`, 400);

    const stop = { ...stopData, order: day.stops.length };
    day.stops.push(stop);
    await trip.save();

    return trip;
  }

  // ── Remove Stop ───────────────────────────────────────────────────────────
  static async removeStop(tripId, userId, dayIndex, stopId) {
    const trip = await Trip.findOne({ _id: tripId, userId });
    if (!trip) throw new AppError('Trip not found', 404);

    const day = trip.days.find((d) => d.dayIndex === dayIndex);
    if (!day) throw new AppError(`Day ${dayIndex} not found`, 400);

    day.stops = day.stops.filter((s) => s._id.toString() !== stopId);
    await trip.save();
    return trip;
  }

  // ── Generate Share Link ───────────────────────────────────────────────────
  static async generateShareLink(tripId, userId) {
    const token = uuidv4();
    const trip = await Trip.findOneAndUpdate(
      { _id: tripId, userId },
      { isPublic: true, shareToken: token },
      { new: true }
    );
    if (!trip) throw new AppError('Trip not found', 404);

    const shareUrl = `${process.env.CLIENT_URL}/trips/shared/${token}`;
    return { shareUrl, token };
  }

  // ── Clone Trip ────────────────────────────────────────────────────────────
  static async cloneTrip(tripId, userId) {
    const original = await Trip.findById(tripId);
    if (!original) throw new AppError('Trip not found', 404);

    const clone = original.toObject();
    delete clone._id;
    delete clone.shareToken;
    clone.userId = userId;
    clone.title = `${original.title} (Copy)`;
    clone.isPublic = false;
    clone.createdAt = new Date();

    const newTrip = await Trip.create(clone);
    return newTrip;
  }

  // ── Export PDF ────────────────────────────────────────────────────────────
  static async exportPDF(tripId, userId) {
    const trip = await this.getTripById(tripId, userId);
    const budgets = await Budget.find({ tripId });
    const pdfBuffer = await generateTripPDF(trip, budgets);
    return { pdfBuffer, filename: `${trip.title.replace(/\s+/g, '_')}_itinerary.pdf` };
  }
}

module.exports = TripService;
