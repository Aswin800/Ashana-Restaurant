const express = require('express');
const router = express.Router();
const { 
  createOrder, 
  verifyOrderPayment, 
  getMyOrders, 
  getActiveOrders, 
  updateOrderStatus,
  approveOrderPayment 
} = require('../controllers/orderController');
const { protect, admin } = require('../middleware/auth');

router.post('/', protect, createOrder);
router.post('/verify-payment', protect, verifyOrderPayment);
router.get('/my-orders', protect, getMyOrders);

// Kitchen / Admin Routes
router.get('/active', protect, getActiveOrders);
router.put('/:id/status', protect, updateOrderStatus);
router.post('/:id/approve-payment', protect, admin, approveOrderPayment);

module.exports = router;
