const WeatherService = require('../services/WeatherService');
const { getSupportedCurrencies } = require('../utils/currencyConverter');
const catchAsync = require('../utils/catchAsync');

// GET /api/weather?city=Paris
exports.getCurrentWeather = catchAsync(async (req, res) => {
  const { city } = req.query;
  if (!city) return res.status(400).json({ success: false, message: 'City is required' });
  const data = await WeatherService.getCurrentWeather(city);
  res.json({ success: true, data });
});

// GET /api/weather/forecast?city=Paris
exports.getForecast = catchAsync(async (req, res) => {
  const { city } = req.query;
  if (!city) return res.status(400).json({ success: false, message: 'City is required' });
  const data = await WeatherService.getForecast(city);
  res.json({ success: true, ...data });
});

// GET /api/weather/currencies
exports.getCurrencies = catchAsync(async (req, res) => {
  const currencies = await getSupportedCurrencies();
  res.json({ success: true, data: currencies });
});
