const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const axios = require('axios');
const { User, Coupon, Referral, LoginDevice } = require('../models/index');
const sendEmail = require('../utils/sendEmail');
const { getSetting } = require('../utils/settings');
const { createCoupon } = require('../utils/coupons');

const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'ashana_kitchen_super_secret_jwt_key_123',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  const { name, email, password, phone, dob, referredByCode } = req.body;

  if (!name || !email || !password || !phone) {
    return res.status(400).json({ success: false, message: 'Please provide all details' });
  }

  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    // Generate unique referral code
    let referralCode;
    let codeExists = true;
    while (codeExists) {
      const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
      referralCode = `REF-${name.replace(/\s+/g, '').substring(0, 4).toUpperCase()}-${rand}`;
      const found = await User.findOne({ referralCode });
      if (!found) codeExists = false;
    }

    // Check referral code
    let referredByUser = null;
    if (referredByCode && referredByCode.trim() !== '') {
      referredByUser = await User.findOne({ referralCode: referredByCode.trim() });
      if (!referredByUser) {
        return res.status(400).json({ success: false, message: 'Invalid referral code' });
      }
      if (referredByUser.email === email) {
        return res.status(400).json({ success: false, message: 'Self-referral is not permitted' });
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      dob: dob || undefined,
      referralCode,
      referredBy: referredByUser ? referredByUser._id : undefined,
      role: 'user'
    });

    // Handle Referral entry & Referee coupon reward if referred
    if (referredByUser) {
      const rewardVal = await getSetting('referralRefereeReward');
      
      await Referral.create({
        referrer: referredByUser._id,
        referee: user._id,
        status: 'pending',
        rewardValue: rewardVal
      });

      // Award referee a referral discount coupon immediately (10% off)
      const expiry = await getSetting('birthdayCouponExpiry') || 30;
      await createCoupon({
        userId: user._id,
        discountPercentage: 10,
        expiryDays: expiry,
        type: 'referral'
      });
    }

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        dob: user.dob,
        referralCode: user.referralCode,
        membershipLevel: user.membershipLevel,
        twoFactorEnabled: user.twoFactorEnabled
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server registration error' });
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide email and password' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check account lockout
    if (user.lockUntil && user.lockUntil > Date.now()) {
      const remainingMinutes = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));
      return res.status(403).json({
        success: false,
        message: `Your account is locked due to multiple failed login attempts. Try again in ${remainingMinutes} minutes.`
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      user.loginAttempts = (user.loginAttempts || 0) + 1;
      
      if (user.loginAttempts >= 5) {
        const lockoutDuration = await getSetting('accountLockoutDuration') || 15;
        user.lockUntil = Date.now() + lockoutDuration * 60 * 1000;
        await user.save();

        // Send Lockout Notification Email
        try {
          await sendEmail({
            email: user.email,
            subject: 'Ashana Kitchen - Account Locked Alert',
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #fafaf9;">
                <h2 style="color: #dc2626; border-bottom: 2px solid #dc2626; padding-bottom: 10px; margin-bottom: 20px;">Account Locked Alert</h2>
                <p>Hello ${user.name},</p>
                <p>Your Ashana Kitchen account has been locked for <strong>${lockoutDuration} minutes</strong> due to 5 consecutive failed login attempts.</p>
                <p>If this was not you, please reset your password immediately or contact our admin support team.</p>
              </div>
            `
          });
        } catch (emailErr) {
          console.error('Failed to send account lockout notification email:', emailErr.message);
        }

        return res.status(403).json({
          success: false,
          message: `Account locked due to 5 failed attempts. Automatically unlocking in ${lockoutDuration} minutes.`
        });
      }

      await user.save();
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Reset login attempts
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    // Device Tracking Setup
    const userAgent = req.headers['user-agent'] || '';
    const ip = req.headers['x-forwarded-for'] || req.ip || req.connection.remoteAddress || '';
    const actualIp = ip.split(',')[0].trim();

    const browser = userAgent.includes('Firefox') ? 'Firefox' :
                    userAgent.includes('Chrome') ? 'Chrome' :
                    userAgent.includes('Safari') ? 'Safari' :
                    userAgent.includes('MSIE') || userAgent.includes('Trident') ? 'Internet Explorer' : 'Other Browser';

    const os = userAgent.includes('Windows') ? 'Windows' :
               userAgent.includes('Macintosh') ? 'MacOS' :
               userAgent.includes('Linux') ? 'Linux' :
               userAgent.includes('Android') ? 'Android' :
               userAgent.includes('iPhone') || userAgent.includes('iPad') ? 'iOS' : 'Other OS';

    let deviceType = 'Desktop';
    if (userAgent.includes('Mobi') || userAgent.includes('Android')) {
      deviceType = userAgent.includes('Tablet') || userAgent.includes('iPad') ? 'Tablet' : 'Mobile';
    }

    let location = 'Local Host / Development Environment';
    if (actualIp && actualIp !== '127.0.0.1' && actualIp !== '::1' && actualIp !== '::ffff:127.0.0.1') {
      try {
        const geo = await axios.get(`http://ip-api.com/json/${actualIp}`);
        if (geo.data && geo.data.status === 'success') {
          location = `${geo.data.city}, ${geo.data.country}`;
        }
      } catch (err) {
        console.error('Geo IP error:', err.message);
      }
    }

    // Check if device already registered
    const existingDevice = await LoginDevice.findOne({
      user: user._id,
      browser,
      os,
      deviceType
    });

    const isNewDevice = !existingDevice;

    await LoginDevice.create({
      user: user._id,
      browser,
      os,
      deviceType,
      ipAddress: actualIp,
      location
    });

    if (isNewDevice) {
      try {
        await sendEmail({
          email: user.email,
          subject: 'Ashana Kitchen - New Device Login Alert',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #fafaf9;">
              <h2 style="color: #cf6e4b; border-bottom: 2px solid #cf6e4b; padding-bottom: 10px; margin-bottom: 20px;">New Device Login Alert</h2>
              <p>Hello ${user.name},</p>
              <p>A new login has been detected on your account with a device profile we don't recognize:</p>
              <table style="width: 100%; border-collapse: collapse; margin: 15px 0; font-size: 14px;">
                <tr><td style="font-weight: bold; padding: 5px 0; width: 140px;">Device Type:</td><td>${deviceType}</td></tr>
                <tr><td style="font-weight: bold; padding: 5px 0;">OS:</td><td>${os}</td></tr>
                <tr><td style="font-weight: bold; padding: 5px 0;">Browser:</td><td>${browser}</td></tr>
                <tr><td style="font-weight: bold; padding: 5px 0;">IP Address:</td><td>${actualIp}</td></tr>
                <tr><td style="font-weight: bold; padding: 5px 0;">Approx. Location:</td><td>${location}</td></tr>
                <tr><td style="font-weight: bold; padding: 5px 0;">Time:</td><td>${new Date().toLocaleString()}</td></tr>
              </table>
              <p>If this was you, no action is needed. If you do not recognize this activity, please reset your password immediately to protect your account.</p>
            </div>
          `
        });
      } catch (emailErr) {
        console.error('Failed to send new device login notification email:', emailErr.message);
      }
    }

    // Two-Factor Authentication Flow
    if (user.twoFactorEnabled) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const hashedOtp = await bcrypt.hash(otp, 10);
      user.twoFactorOtp = hashedOtp;
      user.twoFactorOtpExpires = Date.now() + 5 * 60 * 1000; // 5 mins
      await user.save();

      try {
        await sendEmail({
          email: user.email,
          subject: 'Ashana Kitchen - Two-Factor Authentication OTP',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #fafaf9;">
              <h2 style="color: #cf6e4b; text-align: center; border-bottom: 2px solid #cf6e4b; padding-bottom: 10px; margin-bottom: 20px;">Two-Factor OTP Verification</h2>
              <p>Hello ${user.name},</p>
              <p>Your 6-digit one-time passcode for two-factor authentication log-in is:</p>
              <div style="text-align: center; margin: 30px 0;">
                <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #cf6e4b; background-color: #fbeee9; padding: 10px 20px; border-radius: 8px; border: 1px dashed #cf6e4b; font-family: monospace;">${otp}</span>
              </div>
              <p>This code is valid for <strong>5 minutes</strong> only.</p>
            </div>
          `
        });
      } catch (emailErr) {
        console.error('Failed to send 2FA OTP email:', emailErr.message);
        return res.status(500).json({
          success: false,
          message: 'Failed to send 2FA OTP code. Please verify SMTP setup or try again later.'
        });
      }

      return res.status(200).json({
        success: true,
        twoFactorRequired: true,
        userId: user._id,
        message: '2FA verification code sent to your email.'
      });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        dob: user.dob,
        referralCode: user.referralCode,
        membershipLevel: user.membershipLevel,
        twoFactorEnabled: user.twoFactorEnabled
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server login error' });
  }
};

// @desc    Verify 2FA OTP Code
// @route   POST /api/auth/verify-2fa
// @access  Public
const verifyTwoFactor = async (req, res) => {
  const { userId, otp } = req.body;

  if (!userId || !otp) {
    return res.status(400).json({ success: false, message: 'Please provide all details' });
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!user.twoFactorOtp || !user.twoFactorOtpExpires || user.twoFactorOtpExpires < Date.now()) {
      return res.status(400).json({ success: false, message: 'OTP code has expired or is invalid.' });
    }

    const isMatch = await bcrypt.compare(otp, user.twoFactorOtp);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid OTP code' });
    }

    // Success - Clear OTP fields
    user.twoFactorOtp = undefined;
    user.twoFactorOtpExpires = undefined;
    await user.save();

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        dob: user.dob,
        referralCode: user.referralCode,
        membershipLevel: user.membershipLevel,
        twoFactorEnabled: user.twoFactorEnabled
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server 2FA verification error' });
  }
};

// @desc    Resend 2FA OTP Code
// @route   POST /api/auth/resend-2fa
// @access  Public
const resendTwoFactorOtp = async (req, res) => {
  const { userId } = req.body;

  if (!userId) {
    return res.status(400).json({ success: false, message: 'Please provide userId' });
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = await bcrypt.hash(otp, 10);
    user.twoFactorOtp = hashedOtp;
    user.twoFactorOtpExpires = Date.now() + 5 * 60 * 1000;
    await user.save();

    try {
      await sendEmail({
        email: user.email,
        subject: 'Ashana Kitchen - Two-Factor Authentication OTP (Resent)',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #fafaf9;">
            <h2 style="color: #cf6e4b; text-align: center; border-bottom: 2px solid #cf6e4b; padding-bottom: 10px; margin-bottom: 20px;">Two-Factor OTP Verification (Resent)</h2>
            <p>Hello ${user.name},</p>
            <p>Your new 6-digit one-time passcode is:</p>
            <div style="text-align: center; margin: 30px 0;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #cf6e4b; background-color: #fbeee9; padding: 10px 20px; border-radius: 8px; border: 1px dashed #cf6e4b; font-family: monospace;">${otp}</span>
            </div>
            <p>This code is valid for <strong>5 minutes</strong> only.</p>
          </div>
        `
      });
    } catch (emailErr) {
      console.error('Failed to resend 2FA OTP email:', emailErr.message);
      return res.status(500).json({
        success: false,
        message: 'Failed to resend 2FA OTP code. Please verify SMTP setup or try again later.'
      });
    }

    res.status(200).json({ success: true, message: 'A new 2FA code has been sent to your email.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error resending OTP' });
  }
};

// @desc    Toggle 2FA Settings
// @route   POST /api/auth/toggle-2fa
// @access  Private
const toggleTwoFactor = async (req, res) => {
  const { enable } = req.body;

  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.twoFactorEnabled = enable === true;
    await user.save();

    res.status(200).json({
      success: true,
      message: `Two-factor authentication has been ${user.twoFactorEnabled ? 'enabled' : 'disabled'}.`,
      twoFactorEnabled: user.twoFactorEnabled
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error configuring 2FA' });
  }
};

// @desc    Get user login devices
// @route   GET /api/auth/devices
// @access  Private
const getMyDevices = async (req, res) => {
  try {
    const devices = await LoginDevice.find({ user: req.user._id }).sort({ loginTime: -1 }).limit(10);
    res.status(200).json({ success: true, devices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error loading devices log' });
  }
};

// @desc    Get user referral details & reward coupons
// @route   GET /api/auth/referrals
// @access  Private
const getMyReferrals = async (req, res) => {
  try {
    const referrals = await Referral.find({ referrer: req.user._id })
      .populate('referee', 'name email createdAt')
      .sort({ createdAt: -1 });

    const coupons = await Coupon.find({ user: req.user._id, type: 'referral' }).sort({ createdAt: -1 });

    res.status(200).json({ success: true, referrals, coupons });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error loading referrals history' });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    // Check if user has active birthday coupon to alert client
    const birthdayCoupon = await Coupon.findOne({
      user: req.user._id,
      type: 'birthday',
      isUsed: false,
      expiresAt: { $gt: Date.now() }
    });

    res.status(200).json({
      success: true,
      user: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        role: req.user.role,
        dob: req.user.dob,
        referralCode: req.user.referralCode,
        membershipLevel: req.user.membershipLevel,
        twoFactorEnabled: req.user.twoFactorEnabled,
        totalSpent: req.user.totalSpent || 0,
        birthdayCoupon: birthdayCoupon ? birthdayCoupon.code : null,
        birthdayDiscount: birthdayCoupon ? birthdayCoupon.discountPercentage : 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error retrieving details' });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/me
// @access  Private
const updateProfile = async (req, res) => {
  const { name, phone, password, dob } = req.body;

  try {
    const updates = {};
    if (name) updates.name = name;
    if (phone) updates.phone = phone;
    if (dob) updates.dob = dob;
    
    if (password && password.trim() !== '') {
      const salt = await bcrypt.genSalt(10);
      updates.password = await bcrypt.hash(password, salt);
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true }
    );

    res.status(200).json({
      success: true,
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        role: updatedUser.role,
        dob: updatedUser.dob,
        referralCode: updatedUser.referralCode,
        membershipLevel: updatedUser.membershipLevel,
        twoFactorEnabled: updatedUser.twoFactorEnabled,
        totalSpent: updatedUser.totalSpent || 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error updating profile' });
  }
};

// @desc    Forgot Password
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, message: 'Please provide an email address' });
  }

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ success: false, message: 'No account associated with this email' });
    }

    const resetToken = crypto.randomBytes(20).toString('hex');

    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000;

    await user.save();

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

    const htmlMessage = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
        <h2 style="color: #cf6e4b; text-align: center;">Ashana Kitchen - Password Reset Request</h2>
        <p>Hello ${user.name},</p>
        <p>We received a request to reset the password for your account.</p>
        <p>Please click the button below to set a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: #cf6e4b; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Password</a>
        </div>
        <p>If you did not request this, you can safely ignore this email. Your password will remain unchanged.</p>
        <p>This link is valid for 10 minutes only.</p>
        <hr style="border: 0; border-top: 1px solid #e0e0e0; margin-top: 30px;" />
        <p style="font-size: 11px; color: #777; text-align: center;">Ashana Kitchen | 123 Culinary Boulevard, Chennai</p>
      </div>
    `;

    const emailSent = await sendEmail({
      email: user.email,
      subject: 'Ashana Kitchen - Password Reset Request',
      html: htmlMessage
    });

    if (!emailSent) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();
      return res.status(500).json({ success: false, message: 'Email could not be sent' });
    }

    res.status(200).json({ success: true, message: 'Password reset link sent to your email.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error on forgot password request' });
  }
};

// @desc    Reset Password
// @route   POST /api/auth/reset-password/:token
// @access  Public
const resetPassword = async (req, res) => {
  const { password } = req.body;
  const { token } = req.params;

  if (!password) {
    return res.status(400).json({ success: false, message: 'Please provide a new password' });
  }

  try {
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired password reset token' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    await user.save();

    res.status(200).json({ success: true, message: 'Password reset successful!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error on reset password' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  forgotPassword,
  resetPassword,
  verifyTwoFactor,
  resendTwoFactorOtp,
  toggleTwoFactor,
  getMyDevices,
  getMyReferrals
};
