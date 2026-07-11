const express = require('express');
const router = express.Router();
const { 
  getAvailableTables, 
  initiateBooking, 
  verifyPayment, 
  getMyBookings, 
  cancelBooking
} = require('../controllers/bookingController');
const { protect } = require('../middleware/auth');

router.get('/available-tables', getAvailableTables);
router.post('/reserve', protect, initiateBooking);
router.post('/verify-payment', protect, verifyPayment);
router.get('/history', protect, getMyBookings);
router.post('/cancel/:id', protect, cancelBooking);

module.exports = router;
