const { Order, User, Coupon, Referral, Notification } = require('../models/index');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const QRCode = require('qrcode');
const sendEmail = require('../utils/sendEmail');
const { getSetting } = require('../utils/settings');
const { createCoupon } = require('../utils/coupons');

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

// Helper: Update customer membership level based on spending
const updateMembershipAndSpent = async (userId, paidAmount) => {
  try {
    const user = await User.findById(userId);
    if (!user) return;

    const previousSpent = user.totalSpent || 0;
    const isFirstSpent = previousSpent === 0;

    user.totalSpent = previousSpent + paidAmount;

    // Get thresholds
    const silver = await getSetting('membershipSilverThreshold') || 1000;
    const gold = await getSetting('membershipGoldThreshold') || 5000;
    const platinum = await getSetting('membershipPlatinumThreshold') || 10000;

    let newLevel = 'Bronze';
    if (user.totalSpent >= platinum) newLevel = 'Platinum';
    else if (user.totalSpent >= gold) newLevel = 'Gold';
    else if (user.totalSpent >= silver) newLevel = 'Silver';

    const upgraded = newLevel !== user.membershipLevel;
    const oldLevel = user.membershipLevel;
    user.membershipLevel = newLevel;
    await user.save();

    if (upgraded) {
      // Create user notification
      await Notification.create({
        user: user._id,
        title: 'Membership Tier Upgraded!',
        message: `Congratulations! You've been upgraded from ${oldLevel} to ${newLevel}. Check out your new tier benefits in the Dashboard!`,
        type: 'Success'
      });

      // Send upgrade email
      await sendEmail({
        email: user.email,
        subject: `Ashana Kitchen - Membership Upgraded to ${newLevel}!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #fafaf9; text-align: center;">
            <h2 style="color: #cf6e4b; font-family: Georgia, serif;">Membership Upgraded! 🎉</h2>
            <p>Dear ${user.name},</p>
            <p>Congratulations! Your total spend of <strong>₹${user.totalSpent}</strong> has qualified you for our <strong>${newLevel}</strong> membership tier.</p>
            <p>Thank you for being a loyal customer of Ashana Kitchen.</p>
          </div>
        `
      });
    }

    // Trigger Referrer Reward on referee's first paid transaction
    if (isFirstSpent && user.referredBy) {
      const referral = await Referral.findOne({ referrer: user.referredBy, referee: user._id, status: 'pending' });
      if (referral) {
        referral.status = 'rewarded';
        await referral.save();

        const rewardAmt = await getSetting('referralReferrerReward') || 100;
        const referrerUser = await User.findById(user.referredBy);
        
        if (referrerUser) {
          // Award referrer a referral coupon code (15% off)
          const expiry = await getSetting('birthdayCouponExpiry') || 30;
          const coupon = await createCoupon({
            userId: referrerUser._id,
            discountPercentage: 15,
            expiryDays: expiry,
            type: 'referral'
          });

          // Notify Referrer
          await Notification.create({
            user: referrerUser._id,
            title: 'Referral Reward Earned!',
            message: `Your friend ${user.name} placed their first order! You've been awarded a discount coupon.`,
            type: 'Success'
          });

          await sendEmail({
            email: referrerUser.email,
            subject: 'Referral Reward Claimed! 🎁',
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #fafaf9; text-align: center;">
                <h2 style="color: #cf6e4b; font-family: Georgia, serif;">Referral Reward Claimed! 🎁</h2>
                <p>Hello ${referrerUser.name},</p>
                <p>Your referred friend <strong>${user.name}</strong> has just made their first payment at Ashana Kitchen.</p>
                <p>As a thank you, here is your <strong>15% discount coupon</strong> for your next meal:</p>
                <div style="margin: 20px auto; display: inline-block;">
                  <span style="font-size: 24px; font-weight: bold; color: #cf6e4b; background-color: #fbeee9; padding: 8px 16px; border-radius: 6px; border: 1.5px dashed #cf6e4b; font-family: monospace;">${coupon.code}</span>
                </div>
                <p style="font-size: 11px; color: #a8a29e;">Valid for ${expiry} days.</p>
              </div>
            `
          });
        }
      }
    }
  } catch (error) {
    console.error('Error updating spent/membership level:', error.message);
  }
};

// @desc    Place a new food order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
  const { items, couponCode, deliveryType, tableNumber, deliveryAddress } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Your shopping cart is empty' });
  }

  try {
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      totalAmount += item.price * item.quantity;
      orderItems.push({
        foodItem: item.id || item.foodItem,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      });
    }

    // Apply Coupon if applicable
    let discountAmount = 0;
    let appliedCoupon = null;

    if (couponCode && couponCode.trim() !== '') {
      appliedCoupon = await Coupon.findOne({
        code: couponCode.trim().toUpperCase(),
        isUsed: false,
        expiresAt: { $gt: Date.now() },
        $or: [{ user: req.user._id }, { user: null }]
      });

      if (appliedCoupon) {
        discountAmount = Math.round(totalAmount * (appliedCoupon.discountPercentage / 100));
      } else {
        return res.status(400).json({ success: false, message: 'Invalid or expired coupon code' });
      }
    }

    const finalAmount = totalAmount - discountAmount;
    const randomId = Math.floor(100000 + Math.random() * 900000);
    const orderId = `ORD-${randomId}`;

    const rzp = getRazorpayInstance();
    const paymentMethod = rzp ? 'Razorpay' : 'UPI_QR';

    const order = await Order.create({
      orderId,
      user: req.user._id,
      items: orderItems,
      totalAmount,
      discountAmount,
      finalAmount,
      status: 'Received',
      paymentStatus: 'Pending',
      paymentMethod,
      deliveryType: deliveryType || 'Dine-In',
      tableNumber: deliveryType === 'Dine-In' ? tableNumber : undefined,
      deliveryAddress: deliveryType === 'Delivery' ? deliveryAddress : undefined
    });

    // Mark Coupon as used if applied
    if (appliedCoupon) {
      appliedCoupon.isUsed = true;
      await appliedCoupon.save();
    }

    if (paymentMethod === 'Razorpay') {
      const rzpOrder = await rzp.orders.create({
        amount: finalAmount * 100, // paise
        currency: 'INR',
        receipt: orderId
      });

      order.razorpayOrderId = rzpOrder.id;
      await order.save();

      res.status(201).json({
        success: true,
        paymentMethod: 'Razorpay',
        razorpayKeyId: process.env.RAZORPAY_KEY_ID,
        razorpayOrderId: rzpOrder.id,
        finalAmount,
        order
      });
    } else {
      // Generate static UPI QR code link
      const upiId = (process.env.RESTAURANT_UPI_ID || 'dodgaming007007@oksbi').trim();
      const upiUrl = `upi://pay?pa=${upiId}&pn=Ashana Kitchen&am=${finalAmount.toFixed(2)}&cu=INR&tn=Order-${orderId}`;
      console.log(`[UPI QR] Generated Order UPI URI: ${upiUrl}`);
      const qrCodeImage = await QRCode.toDataURL(upiUrl);

      res.status(201).json({
        success: true,
        paymentMethod: 'UPI_QR',
        upiId,
        qrCode: qrCodeImage,
        finalAmount,
        order
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error placing order' });
  }
};

// @desc    Verify food order payment (Razorpay verify or static UPI QR UTR submission)
// @route   POST /api/orders/verify-payment
// @access  Private
const verifyOrderPayment = async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature, utr } = req.body;

  try {
    const order = await Order.findOne({ orderId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const user = await User.findById(order.user);

    if (order.paymentMethod === 'Razorpay') {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ success: false, message: 'Razorpay signature missing' });
      }

      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      const generatedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (generatedSignature !== razorpay_signature) {
        order.paymentStatus = 'Failed';
        await order.save();
        return res.status(400).json({ success: false, message: 'Signature mismatch' });
      }

      order.paymentStatus = 'Paid';
      order.razorpayPaymentId = razorpay_payment_id;
      await order.save();

      // Update Spent & Membership Level
      await updateMembershipAndSpent(user._id, order.finalAmount);

      // Create Notification
      await Notification.create({
        user: user._id,
        title: 'Order Received!',
        message: `Your food order #${order.orderId} is received and will start preparing shortly.`,
        type: 'Success'
      });

      // Socket update
      if (req.app.get('io')) {
        req.app.get('io').to(order._id.toString()).emit('orderStatusUpdate', order);
        req.app.get('io').emit('newKitchenOrder', order);
      }

      res.status(200).json({ success: true, message: 'Payment verified successfully!', order });
    } else {
      // UPI QR submission
      if (!utr || utr.trim() === '') {
        return res.status(400).json({ success: false, message: 'Please provide transaction UTR' });
      }

      const cleanUtr = utr.trim();
      if (!/^\d{12}$/.test(cleanUtr)) {
        return res.status(400).json({ success: false, message: 'UTR must be exactly a 12-digit number.' });
      }

      // Check for duplicate UTR usage to prevent fraud
      const existingOrderWithUtr = await Order.findOne({ utr: cleanUtr });
      if (existingOrderWithUtr) {
        return res.status(400).json({ success: false, message: 'This UTR has already been submitted for another order.' });
      }

      order.utr = cleanUtr;
      order.paymentStatus = 'Pending';
      await order.save();

      // Alert owner of payment approval required
      const ownerEmail = process.env.RESTAURANT_OWNER_EMAIL;
      const htmlMessage = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #dcdcdc; border-radius: 10px;">
          <h2 style="color: #cf6e4b; text-align: center;">Verify Food Order UPI Payment</h2>
          <p>A customer has paid ₹${order.finalAmount} via Static UPI QR for food order <strong>${order.orderId}</strong>.</p>
          <p>Submitted UTR: <strong>${utr}</strong></p>
          <p>Please review and approve this payment in the Admin Dashboard to push order into preparation.</p>
        </div>
      `;

      try {
        await sendEmail({
          email: ownerEmail,
          subject: `ACTION REQUIRED: Verify Food Order UPI payment for Order ${order.orderId}`,
          html: htmlMessage
        });
      } catch (emailErr) {
        console.error('Failed to send food order UPI payment verification email to owner:', emailErr.message);
      }

      res.status(200).json({ success: true, message: 'UTR submitted. Payment verification pending admin approval.', order });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error verifying payment' });
  }
};

// @desc    Get logged in user order history
// @route   GET /api/orders/my-orders
// @access  Private
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error retrieving order history' });
  }
};

// @desc    Get active orders (Kitchen Dashboard / Admin tracking)
// @route   GET /api/orders/active
// @access  Private
const getActiveOrders = async (req, res) => {
  try {
    const orders = await Order.find({ status: { $ne: 'Completed' } }).sort({ createdAt: 1 });
    res.status(200).json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error loading active kitchen orders' });
  }
};

// @desc    Update order preparation status (socket broadcast)
// @route   PUT /api/orders/:id/status
// @access  Private
const updateOrderStatus = async (req, res) => {
  const { status, estimatedPrepTime } = req.body;
  const orderId = req.params.id;

  try {
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (status) order.status = status;
    if (estimatedPrepTime !== undefined) order.estimatedPrepTime = estimatedPrepTime;
    await order.save();

    // Trigger socket updates
    if (req.app.get('io')) {
      req.app.get('io').to(order._id.toString()).emit('orderStatusUpdate', order);
      req.app.get('io').emit('kitchenOrderUpdate', order);
    }

    res.status(200).json({ success: true, message: 'Order status updated successfully!', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error updating order status' });
  }
};

// @desc    Admin Approve Food Order UPI payment
// @route   POST /api/orders/:id/approve-payment
// @access  Private/Admin
const approveOrderPayment = async (req, res) => {
  const orderId = req.params.id;

  try {
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    order.paymentStatus = 'Paid';
    await order.save();

    // Update spent total & membership
    await updateMembershipAndSpent(order.user, order.finalAmount);

    // Create user Notification
    await Notification.create({
      user: order.user,
      title: 'Payment Approved!',
      message: `Your payment for order #${order.orderId} was approved. Cooking will begin shortly!`,
      type: 'Success'
    });

    // Notify client via WebSockets
    if (req.app.get('io')) {
      req.app.get('io').to(order._id.toString()).emit('orderStatusUpdate', order);
      req.app.get('io').emit('kitchenOrderUpdate', order);
    }

    res.status(200).json({ success: true, message: 'Order payment successfully approved!', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error approving order payment' });
  }
};

module.exports = {
  createOrder,
  verifyOrderPayment,
  getMyOrders,
  getActiveOrders,
  updateOrderStatus,
  approveOrderPayment
};
