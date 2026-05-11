const axios = require('axios');
const logger = require('./logger');

// Hardcoded fallback rates (base: USD)
const FALLBACK_RATES = {
  USD: 1, EUR: 0.92, GBP: 0.79, INR: 83.5, JPY: 149.5,
  CAD: 1.36, AUD: 1.53, CHF: 0.9, CNY: 7.24, SGD: 1.35,
};

let cachedRates = null;
let ratesLastFetched = null;
const RATES_TTL = 6 * 60 * 60 * 1000; // 6 hours

const fetchRates = async () => {
  if (cachedRates && ratesLastFetched && Date.now() - ratesLastFetched < RATES_TTL) {
    return cachedRates;
  }

  const apiKey = process.env.EXCHANGE_RATE_API_KEY;
  if (!apiKey || apiKey === 'your_exchangerate_api_key') {
    logger.warn('Exchange rate API key not set. Using fallback rates.');
    return FALLBACK_RATES;
  }

  try {
    const { data } = await axios.get(
      `https://v6.exchangerate-api.com/v6/${apiKey}/latest/USD`,
      { timeout: 5000 }
    );
    cachedRates = data.conversion_rates;
    ratesLastFetched = Date.now();
    return cachedRates;
  } catch (err) {
    logger.error(`Exchange rate fetch failed: ${err.message}`);
    return FALLBACK_RATES;
  }
};

const convertCurrency = async (amount, fromCurrency, toCurrency = 'USD') => {
  if (fromCurrency === toCurrency) return amount;
  try {
    const rates = await fetchRates();
    const fromRate = rates[fromCurrency.toUpperCase()] || 1;
    const toRate = rates[toCurrency.toUpperCase()] || 1;
    return parseFloat(((amount / fromRate) * toRate).toFixed(2));
  } catch {
    return amount;
  }
};

const getSupportedCurrencies = async () => {
  const rates = await fetchRates();
  return Object.keys(rates);
};

module.exports = { convertCurrency, getSupportedCurrencies };
