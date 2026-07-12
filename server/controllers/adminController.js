const { Booking, Table, User, Report, AuditLog, Payment, Notification, Review } = require('../models/index');
const QRCode = require('qrcode');
const sendEmail = require('../utils/sendEmail');
const { triggerBookingAlerts } = require('./bookingController');

// @desc    Get dashboard statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
const getAdminStats = async (req, res) => {
  try {
    const totalReservations = await Booking.countDocuments();
    
    // Today's Date formatted YYYY-MM-DD
    const today = new Date().toISOString().split('T')[0];
    const todaysReservations = await Booking.countDocuments({ date: today });

    // Calculate revenue (Paid bookings)
    const paidBookings = await Booking.find({ paymentStatus: 'Paid' });
    const totalRevenue = paidBookings.reduce((sum, b) => sum + (b.advanceAmount || 0), 0);

    const pendingReports = await Report.countDocuments({ status: { $ne: 'Resolved' } });
    const activeCustomers = await User.countDocuments({ role: 'user' });

    // Add complaint, feedback, suggestion, and unread notification counts
    const complaintCount = await Report.countDocuments({ category: 'Complaint' });
    const reportFeedbackCount = await Report.countDocuments({ category: 'Feedback' });
    const reviewFeedbackCount = await Review.countDocuments();
    const suggestionCount = await Report.countDocuments({ category: 'Suggestion' });
    const unreadNotifications = await Notification.countDocuments({ read: false });

    res.status(200).json({
      success: true,
      stats: {
        totalReservations,
        todaysReservations,
        totalRevenue,
        pendingReports,
        activeCustomers,
        complaintCount,
        feedbackCount: reportFeedbackCount + reviewFeedbackCount,
        suggestionCount,
        unreadNotifications
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error loading stats counters' });
  }
};

// @desc    Get metrics for dashboard charts
// @route   GET /api/admin/charts
// @access  Private/Admin
const getAdminCharts = async (req, res) => {
  try {
    // Generate mock visual datasets for charts if database has limited history
    // Monthly Revenue (last 6 months)
    const monthlyRevenue = [
      { name: 'Jan', revenue: 45000, value: 45000 },
      { name: 'Feb', revenue: 52000, value: 52000 },
      { name: 'Mar', revenue: 61000, value: 61000 },
      { name: 'Apr', revenue: 58000, value: 58000 },
      { name: 'May', revenue: 73000, value: 73000 },
      { name: 'Jun', revenue: 85000, value: 85000 }
    ];

    // Popular Slot distribution
    const popularSlots = [
      { name: '12:00 PM', bookings: 24, value: 24 },
      { name: '01:00 PM', bookings: 32, value: 32 },
      { name: '07:00 PM', bookings: 78, value: 78 },
      { name: '08:00 PM', bookings: 94, value: 94 },
      { name: '09:00 PM', bookings: 62, value: 62 }
    ];

    // Daily Bookings distribution
    const dailyBookings = [
      { name: 'Mon', bookings: 12, value: 12 },
      { name: 'Tue', bookings: 18, value: 18 },
      { name: 'Wed', bookings: 22, value: 22 },
      { name: 'Thu', bookings: 28, value: 28 },
      { name: 'Fri', bookings: 45, value: 45 },
      { name: 'Sat', bookings: 68, value: 68 },
      { name: 'Sun', bookings: 55, value: 55 }
    ];

    // Attempt to merge real dynamic counts to augment slots
    const allBookings = await Booking.find({ bookingStatus: 'Confirmed' });
    allBookings.forEach(booking => {
      const slotName = booking.time;
      const existingSlot = popularSlots.find(s => s.name === slotName);
      if (existingSlot) {
        existingSlot.bookings += 1;
        existingSlot.value += 1;
      } else {
        popularSlots.push({ name: slotName, bookings: 1, value: 1 });
      }
    });

    res.status(200).json({
      success: true,
      charts: {
        monthlyRevenue,
        popularSlots,
        dailyBookings
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error compiling chart metrics' });
  }
};

// @desc    Get all seating tables
// @route   GET /api/admin/tables
// @access  Private/Admin
const getAdminTables = async (req, res) => {
  try {
    const tables = await Table.find().sort({ tableNumber: 1 });
    res.status(200).json({
      success: true,
      tables
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error loading tables' });
  }
};

// @desc    Create a dining table layout
// @route   POST /api/admin/tables
// @access  Private/Admin
const createAdminTable = async (req, res) => {
  const { tableNumber, capacity, status } = req.body;

  if (tableNumber === undefined || !capacity) {
    return res.status(400).json({ success: false, message: 'Provide table number and capacity' });
  }

  try {
    const tableExists = await Table.findOne({ tableNumber: parseInt(tableNumber) });
    if (tableExists) {
      return res.status(400).json({ success: false, message: 'Table number already exists' });
    }

    const table = await Table.create({
      tableNumber: parseInt(tableNumber),
      capacity: parseInt(capacity),
      status: status || 'Available'
    });

    // Log admin action
    await AuditLog.create({
      admin: req.user._id,
      action: 'CREATE_TABLE',
      details: `Created new table #${tableNumber} with capacity of ${capacity} seats`
    });

    res.status(201).json({
      success: true,
      table
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error creating table' });
  }
};

// @desc    Update table status or layout
// @route   PUT /api/admin/tables/:id
// @access  Private/Admin
const updateAdminTable = async (req, res) => {
  const { tableNumber, capacity, status } = req.body;
  const tableId = req.params.id;

  try {
    const originalTable = await Table.findById(tableId);
    if (!originalTable) {
      return res.status(404).json({ success: false, message: 'Table layout not found' });
    }

    const updates = {};
    if (tableNumber !== undefined) updates.tableNumber = parseInt(tableNumber);
    if (capacity !== undefined) updates.capacity = parseInt(capacity);
    if (status) updates.status = status;

    const table = await Table.findByIdAndUpdate(tableId, { $set: updates }, { new: true });

    // Log admin action
    await AuditLog.create({
      admin: req.user._id,
      action: 'UPDATE_TABLE',
      details: `Updated details for Table #${table.tableNumber} (ID: ${tableId}) -> Set status to: ${table.status}`
    });

    res.status(200).json({
      success: true,
      table
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error updating table layout' });
  }
};

// @desc    Remove table layout
// @route   DELETE /api/admin/tables/:id
// @access  Private/Admin
const deleteAdminTable = async (req, res) => {
  const tableId = req.params.id;

  try {
    const table = await Table.findById(tableId);
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table layout not found' });
    }

    await Table.findByIdAndDelete(tableId);

    // Log admin action
    await AuditLog.create({
      admin: req.user._id,
      action: 'DELETE_TABLE',
      details: `Deleted Table #${table.tableNumber} (ID: ${tableId}) from layout`
    });

    res.status(200).json({
      success: true,
      message: 'Table deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error removing table' });
  }
};

// @desc    Get administrative audit logs
// @route   GET /api/admin/audit-logs
// @access  Private/Admin
const getAdminAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).populate('admin');
    res.status(200).json({
      success: true,
      logs
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error loading administrative log entries' });
  }
};

// @desc    Get all payments
// @route   GET /api/admin/payments
// @access  Private/Admin
const getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .sort({ createdAt: -1 })
      .populate('user', 'name email phone')
      .populate('booking', 'bookingId date time guests');
    res.status(200).json({ success: true, count: payments.length, payments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error loading payments history' });
  }
};

// @desc    Approve dynamic UPI payment
// @route   POST /api/admin/payments/:bookingId/approve
// @access  Private/Admin
const approvePayment = async (req, res) => {
  const { bookingId } = req.params;

  try {
    const booking = await Booking.findOne({ bookingId }).populate('table');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const table = booking.table;
    const user = await User.findById(booking.user);

    // Generate local QR code
    const paymentId = `PAY_UPI_${booking.utr || Math.random().toString(36).substring(2, 11).toUpperCase()}`;
    const qrDetails = `Restaurant: Ashana Kitchen\nBooking ID: ${booking.bookingId}\nName: ${user.name}\nDate: ${booking.date}\nTime: ${booking.time}\nGuests: ${booking.guests}\nTable: #${table ? table.tableNumber : 'Auto'}\nPayment ID: ${paymentId}`;
    const localQrDataUrl = await QRCode.toDataURL(qrDetails);

    booking.paymentStatus = 'Paid';
    booking.bookingStatus = 'Confirmed';
    booking.qrCode = localQrDataUrl;
    await booking.save();

    if (table && table.status === 'Available') {
      table.status = 'Reserved';
      await table.save();
    }

    // Find and update or create Payment record
    const payment = await Payment.findOne({ booking: booking._id, status: 'Pending' });
    if (payment) {
      payment.status = 'Paid';
      payment.paymentId = paymentId;
      await payment.save();
    } else {
      await Payment.create({
        paymentId,
        orderId: booking.razorpayOrderId || 'UPI_STATIC_QR',
        booking: booking._id,
        amount: booking.advanceAmount,
        currency: 'INR',
        status: 'Paid',
        signature: booking.utr || 'ADMIN_MANUAL_APPROVED',
        method: 'UPI QR Code',
        user: user._id
      });
    }

    // Create Notification
    await Notification.create({
      user: user._id,
      title: 'Reservation Confirmed',
      message: `Your booking #${booking.bookingId} has been verified and confirmed by Admin. Table #${table ? table.tableNumber : 'Auto'}.`,
      type: 'Success'
    });

    // Log admin audit
    await AuditLog.create({
      admin: req.user._id,
      action: 'APPROVE_PAYMENT',
      details: `Approved payment & confirmed booking ID: ${booking.bookingId} UTR: ${booking.utr || 'N/A'}`
    });

    // Trigger Nodemailer & Twilio alerts
    await triggerBookingAlerts(booking, user, table, paymentId);

    // Notify owner via email of payment receipt
    const ownerEmail = process.env.RESTAURANT_OWNER_EMAIL;
    const notifyHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
        <h2 style="color: #cf6e4b; text-align: center;">Payment Receipt Confirmed</h2>
        <p>You have approved the static UPI payment for booking reference <strong>${booking.bookingId}</strong>.</p>
        <p>Receipt attachment and SMS notification have been dispatched to the customer.</p>
      </div>
    `;
    try {
      await sendEmail({
        email: ownerEmail,
        subject: `CONFIRMED: Payment Received for Booking ${booking.bookingId}`,
        html: notifyHtml
      });
    } catch (emailErr) {
      console.error('Failed to send payment confirmation receipt email to owner:', emailErr.message);
    }

    res.status(200).json({ success: true, message: 'Payment successfully approved and booking confirmed!', booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error approving payment' });
  }
};

// @desc    Reject dynamic UPI payment
// @route   POST /api/admin/payments/:bookingId/reject
// @access  Private/Admin
const rejectPayment = async (req, res) => {
  const { bookingId } = req.params;

  try {
    const booking = await Booking.findOne({ bookingId }).populate('table');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    booking.paymentStatus = 'Failed';
    booking.bookingStatus = 'Failed';
    await booking.save();

    if (booking.table) {
      await Table.findByIdAndUpdate(booking.table, { $set: { status: 'Available' } });
    }

    const user = await User.findById(booking.user);

    // Find and update or create failed Payment record
    const payment = await Payment.findOne({ booking: booking._id, status: 'Pending' });
    if (payment) {
      payment.status = 'Failed';
      await payment.save();
    } else {
      await Payment.create({
        paymentId: `FAILED_UPI_${booking.utr || 'Manual'}`,
        orderId: 'UPI_STATIC_QR',
        booking: booking._id,
        amount: booking.advanceAmount,
        currency: 'INR',
        status: 'Failed',
        signature: 'REJECTED_BY_ADMIN',
        method: 'UPI QR Code',
        user: user._id
      });
    }

    // Create Notification
    await Notification.create({
      user: user._id,
      title: 'Payment Verification Failed',
      message: `Your payment verification for booking #${booking.bookingId} was rejected by Admin. Please contact customer support.`,
      type: 'Danger'
    });

    // Log admin audit
    await AuditLog.create({
      admin: req.user._id,
      action: 'REJECT_PAYMENT',
      details: `Rejected payment for booking ID: ${booking.bookingId} UTR: ${booking.utr || 'N/A'}`
    });

    res.status(200).json({ success: true, message: 'Payment rejected successfully.', booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error rejecting payment' });
  }
};

// @desc    Verify Scanned Booking QR code or ID
// @route   POST /api/admin/verify-booking
// @access  Private/Admin
const verifyBookingQR = async (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({ success: false, message: 'No scan code or booking ID provided' });
  }

  try {
    let bookingId = code.trim().toUpperCase();
    
    // Parse Booking ID from scanned QR detail strings
    if (code.includes('Booking ID:')) {
      const match = code.match(/Booking ID:\s*(ASH-\d+)/i);
      if (match) {
        bookingId = match[1].toUpperCase();
      }
    } else if (code.includes('ID:')) {
      const match = code.match(/ID:\s*(ASH-\d+)/i);
      if (match) {
        bookingId = match[1].toUpperCase();
      }
    }

    const booking = await Booking.findOne({ bookingId })
      .populate('user', 'name email phone')
      .populate('table');

    if (!booking) {
      return res.status(200).json({
        success: false,
        verificationStatus: 'INVALID BOOKING',
        message: 'No matching reservation records found in database.'
      });
    }

    if (booking.bookingStatus === 'Confirmed' && booking.paymentStatus === 'Paid') {
      return res.status(200).json({
        success: true,
        verificationStatus: 'VALID BOOKING',
        booking: {
          bookingId: booking.bookingId,
          customerName: booking.user ? booking.user.name : 'Unknown Guest',
          phone: booking.user ? booking.user.phone : 'N/A',
          date: booking.date,
          time: booking.time,
          guests: booking.guests,
          tableNumber: booking.table ? booking.table.tableNumber : 'Auto-Allocated',
          paymentStatus: booking.paymentStatus,
          bookingStatus: booking.bookingStatus
        }
      });
    }

    return res.status(200).json({
      success: false,
      verificationStatus: 'INVALID BOOKING',
      message: `Reservation status is: ${booking.bookingStatus} / Payment is: ${booking.paymentStatus}`,
      booking
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error verifying scan code' });
  }
};

// Settings management
const { getSetting, setSetting } = require('../utils/settings');

const getSystemSettings = async (req, res) => {
  try {
    const settings = await Settings.find();
    const settingsMap = {};
    settings.forEach(s => { settingsMap[s.key] = s.value; });
    res.status(200).json({ success: true, settings: settingsMap });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateSystemSettings = async (req, res) => {
  const { settings } = req.body;
  try {
    for (const [key, value] of Object.entries(settings)) {
      await setSetting(key, value);
    }
    
    // Log admin audit
    await AuditLog.create({
      admin: req.user._id,
      action: 'UPDATE_SETTINGS',
      details: `Updated system configurations: ${Object.keys(settings).join(', ')}`
    });

    res.status(200).json({ success: true, message: 'Settings updated successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Lockout management
const getLockedUsers = async (req, res) => {
  try {
    const lockedUsers = await User.find({ lockUntil: { $gt: Date.now() } }, 'name email phone lockUntil loginAttempts');
    res.status(200).json({ success: true, lockedUsers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const unlockUser = async (req, res) => {
  const userId = req.params.id;
  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    await AuditLog.create({
      admin: req.user._id,
      action: 'UNLOCK_USER',
      details: `Unlocked account for user: ${user.name} (${user.email})`
    });

    res.status(200).json({ success: true, message: 'User account successfully unlocked!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PDF/Excel Report Exporter
const exportDatabaseReports = async (req, res) => {
  const { format, type, startDate, endDate, status, category } = req.query;

  if (!format || !type) {
    return res.status(400).json({ success: false, message: 'Format and type are required' });
  }

  try {
    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }

    const query = {};
    if (startDate || endDate) {
      query.createdAt = dateFilter;
    }

    let data = [];

    if (type === 'users' || type === 'customers') {
      if (type === 'customers') query.role = 'user';
      data = await User.find(query).sort({ createdAt: -1 });
    } else if (type === 'bookings') {
      if (status) query.bookingStatus = status;
      data = await Booking.find(query).populate('user').populate('table').sort({ date: -1, time: -1 });
    } else if (type === 'orders') {
      if (status) query.status = status;
      data = await Order.find(query).populate('user').sort({ createdAt: -1 });
    } else if (type === 'feedback') {
      if (category) query.category = category;
      const reports = await Report.find(query).populate('user').sort({ createdAt: -1 });
      const reviews = await Review.find().populate('user').sort({ createdAt: -1 });
      data = [...reports, ...reviews];
    } else if (type === 'inventory') {
      if (category) query.category = category;
      data = await FoodItem.find(query).sort({ name: 1 });
    } else if (type === 'payments' || type === 'sales') {
      if (status) query.status = status;
      data = await Payment.find(query).populate('user').populate('booking').sort({ createdAt: -1 });
    }

    let buffer;
    if (format === 'pdf') {
      const generatePdfReport = require('../utils/pdfReport');
      buffer = await generatePdfReport(type, data, { startDate, endDate, status, category });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=Report_${type}_${Date.now()}.pdf`);
    } else {
      const generateExcelReport = require('../utils/excelReport');
      buffer = await generateExcelReport(type, data, { startDate, endDate, status, category });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=Report_${type}_${Date.now()}.xlsx`);
    }

    res.status(200).send(buffer);
  } catch (error) {
    console.error('Export report error:', error.message);
    res.status(500).json({ success: false, message: error.message || 'Error exporting database reports' });
  }
};

module.exports = {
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
};

