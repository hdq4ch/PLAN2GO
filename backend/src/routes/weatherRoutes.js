const express = require('express');
const router = express.Router();
const weatherController = require('../controllers/weatherController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', weatherController.getCurrentWeather);
router.get('/forecast', weatherController.getForecast);
router.get('/currencies', weatherController.getCurrencies);

module.exports = router;
