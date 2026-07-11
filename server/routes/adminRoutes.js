const express = require('express');
const router = express.Router();
const { 
  getAdminStats, 
  getAdminCharts, 
  getAdminTables, 
  createAdminTable, 
  updateAdminTable, 
  deleteAdminTable, 
  getAdminAuditLogs,
  getAllPayments,
  approvePayment,
  rejectPayment,
  verifyBookingQR,
  getSystemSettings,
  updateSystemSettings,
  getLockedUsers,
  unlockUser,
  exportDatabaseReports
} = require('../controllers/adminController');
const { protect, admin } = require('../middleware/auth');

router.use(protect);
router.use(admin);

router.get('/stats', getAdminStats);
router.get('/charts', getAdminCharts);
router.get('/audit-logs', getAdminAuditLogs);

// Payments Management
router.get('/payments', getAllPayments);
router.post('/payments/:bookingId/approve', approvePayment);
router.post('/payments/:bookingId/reject', rejectPayment);

// Booking Scan Check-in Verification
router.post('/verify-booking', verifyBookingQR);

router.route('/tables')
  .get(getAdminTables)
  .post(createAdminTable);

router.route('/tables/:id')
  .put(updateAdminTable)
  .delete(deleteAdminTable);

// Settings Configuration Routes
router.get('/settings', getSystemSettings);
router.put('/settings', updateSystemSettings);

// Lockout Security Routes
router.get('/locked-users', getLockedUsers);
router.post('/users/:id/unlock', unlockUser);

// Database Report Export Route
router.get('/export', exportDatabaseReports);

module.exports = router;
