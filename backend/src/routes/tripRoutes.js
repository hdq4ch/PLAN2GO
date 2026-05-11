const express = require('express');
const router = express.Router();
const tripController = require('../controllers/tripController');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { exportLimiter } = require('../middleware/rateLimiter');
const validators = require('../middleware/validators');

// Public shared trip (no auth needed)
router.get('/shared/:token', tripController.getSharedTrip);

// All routes below require authentication
router.use(authenticate);

router.route('/')
  .get(tripController.getTrips)
  .post(validators.createTrip, tripController.createTrip);

router.route('/:id')
  .get(...validators.objectIdParam('id'), tripController.getTripById)
  .put(...validators.objectIdParam('id'), tripController.updateTrip)
  .delete(...validators.objectIdParam('id'), tripController.deleteTrip);

router.post('/:id/days/:dayIndex/stops', tripController.addStop);
router.delete('/:id/days/:dayIndex/stops/:stopId', tripController.removeStop);

router.post('/:id/share', tripController.shareTrip);
router.post('/:id/clone', tripController.cloneTrip);
router.get('/:id/export', exportLimiter, tripController.exportPDF);
router.get('/:id/weather', tripController.getTripWeather);

module.exports = router;
