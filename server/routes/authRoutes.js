const express = require('express');
const router = express.Router();
const { 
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
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);
router.get('/me', protect, getMe);
router.put('/me', protect, updateProfile);

// 2FA Routes
router.post('/verify-2fa', verifyTwoFactor);
router.post('/resend-2fa', resendTwoFactorOtp);
router.post('/toggle-2fa', protect, toggleTwoFactor);

// Security & Referral Routes
router.get('/devices', protect, getMyDevices);
router.get('/referrals', protect, getMyReferrals);

module.exports = router;
