const axios = require('axios');
const { cache } = require('../config/redis');
const logger = require('../utils/logger');

const WEATHER_API = 'https://api.openweathermap.org/data/2.5';
const API_KEY = process.env.OPENWEATHER_API_KEY;
const CACHE_TTL = parseInt(process.env.WEATHER_CACHE_TTL) || 3600;

// Mock fallback when no API key
const MOCK_WEATHER = {
  temp: 22,
  feelsLike: 21,
  description: 'Partly cloudy',
  icon: '02d',
  humidity: 65,
  windSpeed: 12,
  forecast: Array.from({ length: 5 }, (_, i) => ({
    date: new Date(Date.now() + i * 86400000).toISOString().split('T')[0],
    temp: Math.round(20 + Math.random() * 10),
    description: ['Sunny', 'Cloudy', 'Light rain', 'Clear sky', 'Partly cloudy'][i],
    icon: ['01d', '03d', '10d', '01d', '02d'][i],
  })),
};

class WeatherService {
  static _cacheKey(city, date) {
    return `weather:${city.toLowerCase().replace(/\s+/g, '_')}:${date || 'now'}`;
  }

  // Current weather by city
  static async getCurrentWeather(city) {
    const key = this._cacheKey(city, 'current');
    const cached = await cache.get(key);
    if (cached) return { ...cached, fromCache: true };

    if (!API_KEY || API_KEY === 'your_openweather_api_key') {
      logger.warn('OpenWeather API key not set. Using mock data.');
      return MOCK_WEATHER;
    }

    try {
      const { data } = await axios.get(`${WEATHER_API}/weather`, {
        params: { q: city, appid: API_KEY, units: 'metric' },
        timeout: 5000,
      });

      const result = {
        temp: Math.round(data.main.temp),
        feelsLike: Math.round(data.main.feels_like),
        description: data.weather[0].description,
        icon: data.weather[0].icon,
        humidity: data.main.humidity,
        windSpeed: data.wind.speed,
      };

      await cache.set(key, result, CACHE_TTL);
      return result;
    } catch (err) {
      logger.error(`Weather API error for "${city}": ${err.message}`);
      return MOCK_WEATHER;
    }
  }

  // 5-day forecast by city
  static async getForecast(city) {
    const key = this._cacheKey(city, '5day');
    const cached = await cache.get(key);
    if (cached) return { forecast: cached, fromCache: true };

    if (!API_KEY || API_KEY === 'your_openweather_api_key') {
      return { forecast: MOCK_WEATHER.forecast, fromCache: false, mock: true };
    }

    try {
      const { data } = await axios.get(`${WEATHER_API}/forecast`, {
        params: { q: city, appid: API_KEY, units: 'metric', cnt: 40 },
        timeout: 5000,
      });

      // Group by day (one entry per day at noon)
      const byDay = {};
      data.list.forEach((item) => {
        const day = item.dt_txt.split(' ')[0];
        const hour = parseInt(item.dt_txt.split(' ')[1]);
        if (!byDay[day] || Math.abs(hour - 12) < Math.abs(byDay[day].hour - 12)) {
          byDay[day] = { ...item, hour };
        }
      });

      const forecast = Object.entries(byDay)
        .slice(0, 5)
        .map(([date, item]) => ({
          date,
          temp: Math.round(item.main.temp),
          description: item.weather[0].description,
          icon: item.weather[0].icon,
          humidity: item.main.humidity,
          windSpeed: item.wind.speed,
        }));

      await cache.set(key, forecast, CACHE_TTL);
      return { forecast, fromCache: false };
    } catch (err) {
      logger.error(`Forecast API error for "${city}": ${err.message}`);
      return { forecast: MOCK_WEATHER.forecast, fromCache: false, mock: true };
    }
  }

  // Attach weather to a stop
  static async attachToStop(stop) {
    if (!stop.location) return stop;
    const weather = await this.getCurrentWeather(stop.location);
    return {
      ...stop.toObject ? stop.toObject() : stop,
      weather: { ...weather, cachedAt: new Date() },
    };
  }
}

module.exports = WeatherService;
