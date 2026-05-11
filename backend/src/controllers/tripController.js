const TripService = require('../services/TripService');
const WeatherService = require('../services/WeatherService');
const catchAsync = require('../utils/catchAsync');

// GET /api/trips
exports.getTrips = catchAsync(async (req, res) => {
  const { page, limit, search } = req.query;
  const result = await TripService.getUserTrips(req.user._id, {
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 10,
    search,
  });
  res.json({ success: true, ...result });
});

// POST /api/trips
exports.createTrip = catchAsync(async (req, res) => {
  const trip = await TripService.createTrip(req.user._id, req.body);
  res.status(201).json({ success: true, data: trip });
});

// GET /api/trips/:id
exports.getTripById = catchAsync(async (req, res) => {
  const trip = await TripService.getTripById(req.params.id, req.user._id);
  res.json({ success: true, data: trip });
});

// PUT /api/trips/:id
exports.updateTrip = catchAsync(async (req, res) => {
  const trip = await TripService.updateTrip(req.params.id, req.user._id, req.body);
  res.json({ success: true, data: trip });
});

// DELETE /api/trips/:id
exports.deleteTrip = catchAsync(async (req, res) => {
  const result = await TripService.deleteTrip(req.params.id, req.user._id);
  res.json({ success: true, ...result });
});

// POST /api/trips/:id/days/:dayIndex/stops
exports.addStop = catchAsync(async (req, res) => {
  const { id, dayIndex } = req.params;
  const trip = await TripService.addStop(id, req.user._id, parseInt(dayIndex), req.body);
  res.status(201).json({ success: true, data: trip });
});

// DELETE /api/trips/:id/days/:dayIndex/stops/:stopId
exports.removeStop = catchAsync(async (req, res) => {
  const { id, dayIndex, stopId } = req.params;
  const trip = await TripService.removeStop(id, req.user._id, parseInt(dayIndex), stopId);
  res.json({ success: true, data: trip });
});

// POST /api/trips/:id/share
exports.shareTrip = catchAsync(async (req, res) => {
  const result = await TripService.generateShareLink(req.params.id, req.user._id);
  res.json({ success: true, ...result });
});

// POST /api/trips/:id/clone
exports.cloneTrip = catchAsync(async (req, res) => {
  const trip = await TripService.cloneTrip(req.params.id, req.user._id);
  res.status(201).json({ success: true, data: trip });
});

// GET /api/trips/:id/export
exports.exportPDF = catchAsync(async (req, res) => {
  const { pdfBuffer, filename } = await TripService.exportPDF(req.params.id, req.user._id);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(pdfBuffer);
});

// GET /api/trips/shared/:token
exports.getSharedTrip = catchAsync(async (req, res) => {
  const Trip = require('../models/Trip');
  const trip = await Trip.findOne({ shareToken: req.params.token, isPublic: true });
  if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });
  res.json({ success: true, data: trip });
});

// GET /api/trips/:id/weather
exports.getTripWeather = catchAsync(async (req, res) => {
  const trip = await TripService.getTripById(req.params.id, req.user._id);
  const city = trip.destinations?.[0] || trip.title;
  const weather = await WeatherService.getForecast(city);
  res.json({ success: true, ...weather });
});
