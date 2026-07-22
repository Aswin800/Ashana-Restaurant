const { Booking, Table, User, AuditLog, Payment, Notification } = require('../models/index');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const QRCode = require('qrcode');
const sendEmail = require('../utils/sendEmail');
const sendSms = require('../utils/sendSms');
const generatePdfReceipt = require('../utils/pdfReceipt');

// Initialize Razorpay
const getRazorpayInstance = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  
  if (keyId && keySecret && keyId.trim() !== '' && keySecret.trim() !== '') {
    return new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    });
  }
  return null;
};

// Seeding helper for Seating Tables
const seedTablesIfNeeded = async () => {
  const count = await Table.countDocuments();
  if (count === 0) {
    console.log('Seeding default dining tables...');
    try {
      const defaultTables = [
        { tableNumber: 1, capacity: 2, status: 'Available' },
        { tableNumber: 2, capacity: 2, status: 'Available' },
        { tableNumber: 3, capacity: 4, status: 'Available' },
        { tableNumber: 4, capacity: 4, status: 'Available' },
        { tableNumber: 5, capacity: 4, status: 'Available' },
        { tableNumber: 6, capacity: 6, status: 'Available' },
        { tableNumber: 7, capacity: 6, status: 'Available' },
        { tableNumber: 8, capacity: 8, status: 'Available' },
        { tableNumber: 9, capacity: 8, status: 'Available' },
        { tableNumber: 10, capacity: 10, status: 'Available' }
      ];
      for (const tbl of defaultTables) {
        await Table.create(tbl);
      }
      console.log('Seeded 10 dining tables successfully.');
    } catch (e) {
      console.error('Error seeding tables:', e.message);
    }
  }
};

// Trigger alerts for confirmed reservation
const triggerBookingAlerts = async (booking, user, table, paymentId) => {
  try {
    const formattedDate = new Date(booking.date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const tableNumber = table ? table.tableNumber : 'Auto-Allocated';
    
    // Generate PDF receipt buffer
    const pdfBuffer = await generatePdfReceipt(booking, user, table);

    // Email html for customer
    const customerEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; color: #1c1917; background-color: #fafaf9;">
        <div style="text-align: center; border-bottom: 2px solid #cf6e4b; padding-bottom: 15px; margin-bottom: 25px;">
          <h1 style="margin: 0; color: #cf6e4b; font-size: 24px; font-weight: bold; letter-spacing: 1px;">ASHANA KITCHEN</h1>
          <p style="margin: 5px 0 0 0; font-size: 10px; text-transform: uppercase; color: #78716c; letter-spacing: 2px;">Table Reservation Confirmed</p>
        </div>
        <p>Dear <strong>${user.name}</strong>,</p>
        <p>Thank you for choosing Ashana Kitchen. We are pleased to confirm your reservation. Below are your booking details:</p>
        
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
          <tr><td style="padding: 8px 0; font-weight: bold; color: #292524; width: 140px;">Booking ID:</td><td style="color: #cf6e4b; font-weight: bold;">${booking.bookingId}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #292524;">Date:</td><td>${formattedDate}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #292524;">Time Slot:</td><td>${booking.time}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #292524;">Guests Count:</td><td>${booking.guests} Persons</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #292524;">Table Number:</td><td style="font-weight: bold; color: #cf6e4b;">#${tableNumber}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #292524;">Occasion:</td><td>${booking.occasion}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #292524;">Deposit Amount:</td><td>₹${booking.advanceAmount} (PAID)</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #292524;">Payment ID:</td><td style="font-family: monospace; font-size: 12px;">${paymentId}</td></tr>
        </table>

        <div style="background-color: #fff; border: 1px solid #e7e5e4; padding: 20px; border-radius: 8px; text-align: center; margin: 25px 0;">
          <h3 style="margin-top: 0; font-size: 14px; text-transform: uppercase; color: #78716c; letter-spacing: 1px;">Your check-in QR Code</h3>
          <img src="${booking.qrCode}" alt="Check-in QR" style="width: 150px; height: 150px; border: 1px solid #e7e5e4; padding: 5px; border-radius: 6px;" />
          <p style="font-size: 11px; color: #a8a29e; margin-bottom: 0;">Please present this code at the restaurant gate to scan and check-in</p>
        </div>

        <p style="font-size: 12px; line-height: 1.5; color: #57534e;">
          📍 <strong>Restaurant Address:</strong> 123 Culinary Boulevard, Foodie Street, Chennai - 600001 <br />
          📞 <strong>Phone:</strong> +91 90801 51296 | ✉️ <strong>Email:</strong> ashanarestaurant09@gmail.com
        </p>

        <div style="border-top: 1px solid #e7e5e4; padding-top: 15px; margin-top: 25px; text-align: center; font-size: 11px; color: #a8a29e;">
          &copy; ${new Date().getFullYear()} Ashana Kitchen. All Rights Reserved.
        </div>
      </div>
    `;

    await sendEmail({
      email: user.email,
      subject: `Table Reservation Confirmed - ${booking.bookingId}`,
      html: customerEmailHtml,
      attachments: [
        {
          filename: `Receipt_${booking.bookingId}.pdf`,
          content: pdfBuffer
        }
      ]
    });

    // Alert Owner
    const ownerEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #dcdcdc; border-radius: 10px;">
        <h2 style="color: #cf6e4b; text-align: center;">New Reservation Alert - Ashana Kitchen</h2>
        <p>A new table reservation has been successfully confirmed and paid.</p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
          <tr><td style="padding: 8px 0; font-weight: bold; width: 140px;">Booking ID:</td><td>${booking.bookingId}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold;">Customer Name:</td><td>${user.name}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold;">Customer Phone:</td><td>${user.phone}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold;">Customer Email:</td><td>${user.email}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold;">Reserved Date:</td><td>${formattedDate}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold;">Time Slot:</td><td>${booking.time}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold;">Table Number:</td><td>#${tableNumber}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold;">Party Size:</td><td>${booking.guests} Guests</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold;">Paid Deposit:</td><td>₹${booking.advanceAmount}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold;">Payment ID:</td><td>${paymentId}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold;">Special Request:</td><td>${booking.specialRequest || 'None'}</td></tr>
        </table>
      </div>
    `;

    const ownerEmail = process.env.RESTAURANT_OWNER_EMAIL;
    await sendEmail({
      email: ownerEmail,
      subject: `ALERT: New Reservation Paid - ${booking.bookingId}`,
      html: ownerEmailHtml
    });

    // Customer SMS
    const customerSmsText = `Your reservation has been confirmed. Booking ID: ${booking.bookingId}. Date: ${booking.date}. Time: ${booking.time}. Table #${tableNumber}. Thank you for choosing Ashana Kitchen!`;
    await sendSms(user.phone, customerSmsText);

    // Owner SMS
    const ownerSmsText = `New Reservation Received. Customer Name: ${user.name}. Date: ${booking.date}. Time: ${booking.time}. Persons: ${booking.guests}. Booking ID: ${booking.bookingId}.`;
    const ownerPhone = process.env.RESTAURANT_OWNER_PHONE || '+919876543210';
    await sendSms(ownerPhone, ownerSmsText);

  } catch (error) {
    console.error(`Alert dispatch failed: ${error.message}`);
  }
};

// @desc    Get list of available tables
// @route   GET /api/bookings/available-tables
const getAvailableTables = async (req, res) => {
  const { date, time, guests } = req.query;

  if (!date || !time) {
    return res.status(400).json({ success: false, message: 'Please provide date and time' });
  }

  try {
    const guestCount = parseInt(guests || '1');

    // Find all active bookings for this date and time
    const activeBookings = await Booking.find({
      date,
      time,
      bookingStatus: { $in: ['Confirmed', 'Pending'] }
    });

    const bookedTableIds = activeBookings.map(b => b.table ? b.table.toString() : '');

    // Find eligible tables
    const eligibleTables = await Table.find({
      capacity: { $gte: guestCount },
      status: { $ne: 'Maintenance' }
    });

    const freeTables = eligibleTables.filter(t => !bookedTableIds.includes(t._id.toString()));

    res.status(200).json({
      success: true,
      tables: freeTables
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error loading available tables' });
  }
};

const getAvailableTablesPublic = getAvailableTables;

// @desc    Initiate booking (automatic Razorpay order or fallback to static UPI QR)
// @route   POST /api/bookings/reserve
// @access  Private
const initiateBooking = async (req, res) => {
  const { date, time, guests, occasion, specialRequest } = req.body;

  if (!date || !time || !guests || !occasion) {
    return res.status(400).json({ success: false, message: 'Please fill in all required fields' });
  }

  try {
    const guestCount = parseInt(guests);

    if (isNaN(guestCount) || guestCount <= 0 || guestCount > 10) {
      return res.status(400).json({ success: false, message: 'Party size must be between 1 and 10 guests.' });
    }

    const bookingDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(bookingDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid date format.' });
    }

    if (bookingDate < today) {
      return res.status(400).json({ success: false, message: 'Cannot book reservations for past dates.' });
    }

    if (bookingDate.getTime() === today.getTime()) {
      const matches = time.match(/^(\d+):(\d+)\s*(AM|PM)$/i);
      if (matches) {
        let hrs = parseInt(matches[1]);
        const mins = parseInt(matches[2]);
        const ampm = matches[3].toUpperCase();
        if (ampm === 'PM' && hrs < 12) hrs += 12;
        if (ampm === 'AM' && hrs === 12) hrs = 0;
        
        const now = new Date();
        const slotTime = new Date();
        slotTime.setHours(hrs, mins, 0, 0);
        
        if (slotTime < now) {
          return res.status(400).json({ success: false, message: 'Selected time slot has already passed for today.' });
        }
      }
    }

    if (!['Birthday', 'Anniversary', 'Family Dinner', 'Business Meeting', 'Other'].includes(occasion)) {
      return res.status(400).json({ success: false, message: 'Invalid occasion type selected.' });
    }

    // Find all active bookings for this date and time
    const activeBookings = await Booking.find({
      date,
      time,
      bookingStatus: { $in: ['Confirmed', 'Pending'] }
    });

    const bookedTableIds = activeBookings.map(b => b.table ? b.table.toString() : '');

    // Find eligible tables
    const eligibleTables = await Table.find({
      capacity: { $gte: guestCount },
      status: { $ne: 'Maintenance' }
    });

    const freeTables = eligibleTables.filter(t => !bookedTableIds.includes(t._id.toString()));

    if (freeTables.length === 0) {
      return res.status(400).json({ success: false, message: 'No table available for selected time.' });
    }

    freeTables.sort((a, b) => a.capacity - b.capacity);
    const allocatedTable = freeTables[0];

    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const bookingId = `ASH-${randomSuffix}`;

    const rzp = getRazorpayInstance();
    const paymentMethod = rzp ? 'Razorpay' : 'UPI_QR';

    const booking = await Booking.create({
      bookingId,
      user: req.user._id,
      date,
      time,
      guests: guestCount,
      occasion,
      specialRequest: specialRequest || '',
      advanceAmount: 200,
      paymentStatus: 'Pending',
      bookingStatus: 'Pending',
      table: allocatedTable._id,
      paymentMethod
    });

    if (paymentMethod === 'Razorpay') {
      const order = await rzp.orders.create({
        amount: 200 * 100, // paise
        currency: 'INR',
        receipt: bookingId,
        notes: { bookingId: booking._id.toString() }
      });

      booking.razorpayOrderId = order.id;
      await booking.save();

      res.status(201).json({
        success: true,
        paymentMethod: 'Razorpay',
        razorpayKeyId: process.env.RAZORPAY_KEY_ID,
        razorpayOrderId: order.id,
        advanceAmount: 200,
        booking
      });
    } else {
      // Dynamic Static UPI QR Generation from dodgaming007007@oksbi
      const upiId = (process.env.RESTAURANT_UPI_ID || 'dodgaming007007@oksbi').trim();
      const upiUrl = `upi://pay?pa=${upiId}&pn=Ashana Kitchen&am=200.00&cu=INR&tn=Booking-${bookingId}`;
      console.log(`[UPI QR] Generated Booking UPI URI: ${upiUrl}`);
      const qrCodeImage = await QRCode.toDataURL(upiUrl);

      res.status(201).json({
        success: true,
        paymentMethod: 'UPI_QR',
        upiId,
        qrCode: qrCodeImage,
        advanceAmount: 200,
        booking
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error initiating reservation' });
  }
};

// @desc    Verify payment (cryptographic Razorpay verify or customer UPI UTR submission)
// @route   POST /api/bookings/verify-payment
// @access  Private
const verifyPayment = async (req, res) => {
  const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature, utr } = req.body;

  try {
    const booking = await Booking.findOne({ bookingId }).populate('table');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }

    const table = booking.table;
    const user = await User.findById(booking.user);

    if (booking.paymentMethod === 'Razorpay') {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ success: false, message: 'Razorpay verification details missing' });
      }

      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (!keySecret) {
        return res.status(500).json({ success: false, message: 'Server configuration error: Razorpay secret missing' });
      }

      const generatedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (generatedSignature !== razorpay_signature) {
        booking.bookingStatus = 'Failed';
        booking.paymentStatus = 'Failed';
        await booking.save();

        await Payment.create({
          paymentId: razorpay_payment_id,
          orderId: razorpay_order_id,
          booking: booking._id,
          amount: booking.advanceAmount,
          status: 'Failed',
          signature: razorpay_signature,
          user: user._id
        });

        return res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' });
      }

      // Success
      const qrDetails = `Restaurant: Ashana Kitchen\nBooking ID: ${booking.bookingId}\nName: ${user.name}\nDate: ${booking.date}\nTime: ${booking.time}\nGuests: ${booking.guests}\nTable: #${table ? table.tableNumber : 'Auto'}\nPayment ID: ${razorpay_payment_id}`;
      const localQrDataUrl = await QRCode.toDataURL(qrDetails);

      booking.paymentStatus = 'Paid';
      booking.bookingStatus = 'Confirmed';
      booking.qrCode = localQrDataUrl;
      booking.razorpayPaymentId = razorpay_payment_id;
      await booking.save();

      if (table && table.status === 'Available') {
        table.status = 'Reserved';
        await table.save();
      }

      await Payment.create({
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        booking: booking._id,
        amount: booking.advanceAmount,
        currency: 'INR',
        status: 'Paid',
        signature: razorpay_signature,
        method: 'Razorpay Checkout',
        user: user._id
      });

      await triggerBookingAlerts(booking, user, table, razorpay_payment_id);

      res.status(200).json({ success: true, message: 'Payment verified successfully!', booking });
    } else {
      // Static UPI QR UTR Submission Flow
      if (!utr || utr.trim() === '') {
        return res.status(400).json({ success: false, message: 'Please provide the transaction UTR number to verify your payment.' });
      }

      const cleanUtr = utr.trim();
      if (!/^\d{12}$/.test(cleanUtr)) {
        return res.status(400).json({ success: false, message: 'UTR must be exactly a 12-digit number.' });
      }

      // Check if this payment or UTR already recorded to prevent duplicate tickets
      const existingPayment = await Payment.findOne({ signature: cleanUtr });
      if (existingPayment) {
        return res.status(400).json({ success: false, message: 'This UTR has already been submitted for audit.' });
      }

      booking.utr = cleanUtr;
      booking.paymentStatus = 'Pending';
      booking.bookingStatus = 'Pending';
      await booking.save();

      // Create a pending Payment record
      await Payment.create({
        paymentId: `PENDING_UPI_${utr}`,
        orderId: 'UPI_STATIC_QR',
        booking: booking._id,
        amount: booking.advanceAmount,
        currency: 'INR',
        status: 'Pending',
        signature: utr,
        method: 'UPI QR Code',
        user: user._id
      });

      const ownerEmail = process.env.RESTAURANT_OWNER_EMAIL;
      const upiVerifyEmail = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #dcdcdc; border-radius: 10px; background-color: #fafaf9;">
          <h2 style="color: #cf6e4b; text-align: center;">UPI Payment Action Required</h2>
          <p>A customer has paid via Static UPI QR code and submitted their transaction UTR reference for verification.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #eee;">Booking ID:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${booking.bookingId}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #eee;">Customer:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${user.name}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #eee;">Submitted UTR:</td><td style="padding: 8px; font-weight: bold; color: #cf6e4b; border-bottom: 1px solid #eee;">${utr}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #eee;">Amount:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">₹200</td></tr>
          </table>
          <p style="text-align: center;">Please review and approve this payment in the Admin Dashboard Control Center.</p>
        </div>
      `;

      try {
        await sendEmail({
          email: ownerEmail,
          subject: `ACTION REQUIRED: Verify UPI payment for Booking ${booking.bookingId}`,
          html: upiVerifyEmail
        });
      } catch (emailErr) {
        console.error('Failed to send UPI payment verification notification email to owner:', emailErr.message);
      }

      res.status(200).json({
        success: true,
        message: 'Payment verification pending. Showing: Payment Verification Pending.',
        booking
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error verifying payment' });
  }
};

// @desc    Get user bookings history
// @route   GET /api/bookings/history
// @access  Private
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .sort({ date: -1, time: -1 })
      .populate('table');

    res.status(200).json({
      success: true,
      bookings
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error retrieving booking history' });
  }
};

// @desc    Cancel booking
// @route   POST /api/bookings/cancel/:id
// @access  Private
const cancelBooking = async (req, res) => {
  const bookingId = req.params.id;

  try {
    const booking = await Booking.findById(bookingId).populate('table');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }

    if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const bookingDateTime = new Date(`${booking.date}T${booking.time.split(' ')[0]}`);
    const timeDiff = bookingDateTime.getTime() - Date.now();
    const hoursDiff = timeDiff / (1000 * 3600);

    if (hoursDiff < 4 && req.user.role !== 'admin') {
      return res.status(400).json({ success: false, message: 'Cancellations are only permitted up to 4 hours before seating slot.' });
    }

    booking.bookingStatus = 'Cancelled';
    await booking.save();
    
    if (booking.table) {
      await Table.findByIdAndUpdate(booking.table, { $set: { status: 'Available' } });
    }

    // Log administrative audit logs
    if (req.user.role === 'admin') {
      await AuditLog.create({
        admin: req.user._id,
        action: 'CANCEL_RESERVATION',
        details: `Administrator cancelled Booking ID: ${booking.bookingId}`
      });
    }

    // Email owner of cancellation
    const ownerEmail = process.env.RESTAURANT_OWNER_EMAIL;
    const cancellationHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #dcdcdc; border-radius: 10px; background-color: #fafaf9;">
        <h2 style="color: #dc2626; text-align: center;">Reservation Cancelled</h2>
        <p>A reservation has been cancelled.</p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
          <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #eee; width: 140px;">Booking ID:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${booking.bookingId}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #eee;">Reserved Date:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${booking.date}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #eee;">Time Slot:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${booking.time}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #eee;">Table Number:</td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">#${booking.table ? booking.table.tableNumber : 'N/A'}</td></tr>
        </table>
      </div>
    `;

    try {
      await sendEmail({
        email: ownerEmail,
        subject: `ALERT: Reservation Cancelled - ${booking.bookingId}`,
        html: cancellationHtml
      });
    } catch (emailErr) {
      console.error('Failed to send reservation cancellation email to owner:', emailErr.message);
    }

    res.status(200).json({
      success: true,
      message: 'Reservation cancelled successfully.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error cancelling reservation' });
  }
};

module.exports = {
  getAvailableTables,
  getAvailableTablesPublic,
  initiateBooking,
  verifyPayment,
  getMyBookings,
  cancelBooking,
  triggerBookingAlerts,
  seedTablesIfNeeded
};
