const express = require('express');
const router = express.Router();
const { createReport, getMyReports, getAllReports, updateReportStatus } = require('../controllers/reportController');
const { protect, admin } = require('../middleware/auth');

router.route('/')
  .post(protect, createReport)
  .get(protect, admin, getAllReports);

router.route('/my-reports')
  .get(protect, getMyReports);

router.route('/:id')
  .put(protect, admin, updateReportStatus);

module.exports = router;
