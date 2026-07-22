const mongoose = require('mongoose');

// ==========================================
// MONGOOSE SCHEMAS & MODELS (PRODUCTION)
// ==========================================

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  resetPasswordToken: { type: String },
  resetPasswordExpire: { type: Date },
  dob: { type: String }, // YYYY-MM-DD
  referralCode: { type: String, unique: true, sparse: true },
  referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  totalSpent: { type: Number, default: 0 },
  membershipLevel: { type: String, enum: ['Bronze', 'Silver', 'Gold', 'Platinum'], default: 'Bronze' },
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorSecret: { type: String },
  twoFactorOtp: { type: String },
  twoFactorOtpExpires: { type: Date },
  loginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date }
}, { timestamps: true });

const bookingSchema = new mongoose.Schema({
  bookingId: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  time: { type: String, required: true },
  guests: { type: Number, required: true },
  occasion: { type: String, required: true },
  specialRequest: { type: String },
  advanceAmount: { type: Number, default: 200 },
  paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Failed'], default: 'Pending' },
  bookingStatus: { type: String, enum: ['Pending', 'Confirmed', 'Cancelled', 'Failed'], default: 'Pending' },
  qrCode: { type: String },
  table: { type: mongoose.Schema.Types.ObjectId, ref: 'Table' },
  paymentMethod: { type: String, enum: ['Razorpay', 'UPI_QR'], default: 'UPI_QR' },
  utr: { type: String },
  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String }
}, { timestamps: true });

bookingSchema.index({ user: 1 });
bookingSchema.index({ date: 1 });

const tableSchema = new mongoose.Schema({
  tableNumber: { type: Number, required: true, unique: true },
  capacity: { type: Number, required: true },
  status: { type: String, enum: ['Available', 'Reserved', 'Occupied', 'Maintenance'], default: 'Available' }
}, { timestamps: true });

const foodItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  type: { type: String, required: true },
  price: { type: Number, required: true },
  image: { type: String },
  ingredients: [{ type: String }],
  availability: { type: Boolean, default: true }
}, { timestamps: true });

const reportSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String, required: true },
  image: { type: String },
  status: { type: String, enum: ['Pending', 'In Progress', 'Resolved'], default: 'Pending' }
}, { timestamps: true });

const auditLogSchema = new mongoose.Schema({
  admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  details: { type: String, required: true }
}, { timestamps: true });

const paymentSchema = new mongoose.Schema({
  paymentId: { type: String }, // Razorpay Payment ID
  orderId: { type: String, required: true },   // Razorpay Order ID
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  status: { type: String, enum: ['Pending', 'Paid', 'Failed'], default: 'Pending' },
  signature: { type: String },
  method: { type: String },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

const gallerySchema = new mongoose.Schema({
  imageUrl: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String }
}, { timestamps: true });

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewerName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true }
}, { timestamps: true });

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['Info', 'Success', 'Warning', 'Danger'], default: 'Info' },
  read: { type: Boolean, default: false }
}, { timestamps: true });

// New Schemas
const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  discountPercentage: { type: Number, required: true },
  expiresAt: { type: Date, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isUsed: { type: Boolean, default: false },
  type: { type: String, enum: ['birthday', 'referral', 'general'], default: 'general' }
}, { timestamps: true });

couponSchema.index({ user: 1 });

const referralSchema = new mongoose.Schema({
  referrer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  referee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending', 'rewarded'], default: 'pending' },
  rewardValue: { type: Number }
}, { timestamps: true });

referralSchema.index({ referrer: 1 });

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    foodItem: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem', required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true }
  }],
  totalAmount: { type: Number, required: true },
  discountAmount: { type: Number, default: 0 },
  finalAmount: { type: Number, required: true },
  status: { type: String, enum: ['Received', 'Preparing', 'Cooking', 'Ready', 'Served', 'Completed'], default: 'Received' },
  paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Failed'], default: 'Pending' },
  paymentMethod: { type: String, enum: ['Razorpay', 'UPI_QR'], default: 'UPI_QR' },
  utr: { type: String },
  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String },
  estimatedPrepTime: { type: Number, default: 30 }, // in minutes
  deliveryType: { type: String, enum: ['Dine-In', 'Delivery'], default: 'Dine-In' },
  tableNumber: { type: Number },
  deliveryAddress: { type: String }
}, { timestamps: true });

orderSchema.index({ user: 1 });

const loginDeviceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  browser: String,
  os: String,
  deviceType: String,
  ipAddress: String,
  location: String,
  loginTime: { type: Date, default: Date.now }
}, { timestamps: true });

const settingsSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: mongoose.Schema.Types.Mixed, required: true }
});

const User = mongoose.model('User', userSchema);
const Booking = mongoose.model('Booking', bookingSchema);
const Table = mongoose.model('Table', tableSchema);
const FoodItem = mongoose.model('FoodItem', foodItemSchema);
const Report = mongoose.model('Report', reportSchema);
const AuditLog = mongoose.model('AuditLog', auditLogSchema);
const Payment = mongoose.model('Payment', paymentSchema);
const Gallery = mongoose.model('Gallery', gallerySchema);
const Review = mongoose.model('Review', reviewSchema);
const Notification = mongoose.model('Notification', notificationSchema);
const Coupon = mongoose.model('Coupon', couponSchema);
const Referral = mongoose.model('Referral', referralSchema);
const Order = mongoose.model('Order', orderSchema);
const LoginDevice = mongoose.model('LoginDevice', loginDeviceSchema);
const Settings = mongoose.model('Settings', settingsSchema);

module.exports = {
  User,
  Booking,
  Table,
  FoodItem,
  Report,
  AuditLog,
  Payment,
  Gallery,
  Review,
  Notification,
  Coupon,
  Referral,
  Order,
  LoginDevice,
  Settings
};

