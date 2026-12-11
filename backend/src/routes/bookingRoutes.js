const express = require('express');
const bookingController = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', bookingController.getBookings);
router.post('/demo', bookingController.loadDemoBookings);
router.get('/:id', bookingController.getBookingById);

module.exports = router;
