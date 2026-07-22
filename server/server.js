require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const dns = require('dns');
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  console.warn('Warning: Could not set custom DNS servers:', e.message);
}
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const { connectDB } = require('./config/db');
const { User, Table, FoodItem } = require('./models/index');
const { seedSettings } = require('./utils/settings');
const { checkBirthdaysAndSendEmails } = require('./utils/birthdayChecker');
const { seedTablesIfNeeded } = require('./controllers/bookingController');

// Import routes
const authRoutes = require('./routes/authRoutes');
const menuRoutes = require('./routes/menuRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const reportRoutes = require('./routes/reportRoutes');
const adminRoutes = require('./routes/adminRoutes');
const galleryRoutes = require('./routes/galleryRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const chatbotRoutes = require('./routes/chatbotRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();

// Middlewares
app.use(helmet({
  crossOriginResourcePolicy: false
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 300 : 100000, // high limit for local dev / testing
  message: { success: false, message: 'Too many requests from this IP. Try again in 15 minutes.' }
});
app.use('/api', limiter);

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/Images', express.static(path.join(__dirname, '../Images')));
app.use('/images', express.static(path.join(__dirname, '../Images')));

// Database seeding helper
const seedDefaultData = async () => {
  try {
    // Seed default admin settings
    await seedSettings();

    // Seed default tables
    await seedTablesIfNeeded();

    // 1. Seed admin user if empty
    const adminExists = await User.findOne({ email: 'admin@ashanakitchen.com' });
    if (!adminExists) {
      console.log('Seeding default administrator account...');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('adminpassword', salt);
      await User.create({
        name: 'Ashana Admin',
        email: 'admin@ashanakitchen.com',
        password: hashedPassword,
        phone: '+91 98765 43210',
        role: 'admin'
      });
      console.log('Seeded admin credentials: admin@ashanakitchen.com / adminpassword');
    }
  } catch (e) {
    console.error('Error seeding default data:', e.message);
  }
};

// Start Server Setup
const startServer = async () => {
  // API Routes Mounting
  app.use('/api/auth', authRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/gallery', galleryRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/chatbot', chatbotRoutes);
  app.use('/api/orders', orderRoutes);

  // Email Testing Endpoint
  app.get('/api/test/email', async (req, res) => {
    try {
      const sendEmail = require('./utils/sendEmail');
      const recipient = process.env.RESTAURANT_OWNER_EMAIL;

      await sendEmail({
        email: recipient,
        subject: 'Ashana Kitchen Email Test',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #fafaf9;">
            <h2 style="color: #cf6e4b; border-bottom: 2px solid #cf6e4b; padding-bottom: 8px;">Ashana Kitchen Email Test</h2>
            <p style="font-size: 14px; color: #292524; line-height: 1.5;">If you received this email, Nodemailer is configured correctly.</p>
          </div>
        `
      });

      res.status(200).json({ success: true, message: `Test email sent successfully to ${recipient}!` });
    } catch (error) {
      res.status(500).json({ success: false, message: `Email test failed: ${error.message}` });
    }
  });

  // Health-check / Root API route
  app.get('/api', (req, res) => {
    res.status(200).json({ success: true, message: 'Ashana Kitchen API is active and running.' });
  });

  // 404 Fallback
  app.use('*', (req, res) => {
    res.status(404).json({ success: false, message: 'Resource not found' });
  });

  const PORT = process.env.PORT || 5000;
  const http = require('http');
  const socketIo = require('socket.io');

  const httpServer = http.createServer(app);
  const io = socketIo(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST", "PUT"]
    }
  });

  app.set('io', io);

  io.on('connection', (socket) => {
    socket.on('joinOrderRoom', (orderId) => {
      socket.join(orderId);
      console.log(`Socket joined order tracking room: ${orderId}`);
    });
    socket.on('disconnect', () => {
      // Disconnected
    });
  });

  httpServer.listen(PORT, async () => {
    console.log(`Ashana Kitchen Backend Server with Socket.IO running on port ${PORT}`);

    // Connect to Database and Seeding in the background to prevent proxy connection refusals
    try {
      await connectDB();
      console.log(`[Config Verification] Loaded RESTAURANT_UPI_ID: "${process.env.RESTAURANT_UPI_ID}"`);
      await seedDefaultData();

      // Run database image path corrections
      console.log('[Migration] Verifying image mappings in MongoDB...');
      const result1 = await FoodItem.updateMany(
        { image: 'Images/lunch/south-indian-meals.png' },
        { $set: { image: 'Images/lunch/south-indian-meals.png.png' } }
      );
      const result2 = await FoodItem.updateMany(
        { image: 'Images/lunch/mini-meals.png' },
        { $set: { image: 'Images/lunch/mini-meals.png.png' } }
      );
      const result3 = await FoodItem.updateMany(
        { image: 'Images/lunch/veg-meals-deluxe.png' },
        { $set: { image: 'Images/lunch/mini-meals.png' } }
      );
      console.log(`[Migration] Database mapping verification complete. (Updated South Indian Meals: ${result1.modifiedCount || 0}, Mini Meals: ${result2.modifiedCount || 0}, Veg Meals Deluxe: ${result3.modifiedCount || 0})`);

      // Run daily birthday check on boot
      checkBirthdaysAndSendEmails();
      // Scheduled every 24 hours
      setInterval(checkBirthdaysAndSendEmails, 24 * 60 * 60 * 1000);
    } catch (err) {
      console.error('Failure during background database initialization:', err.message);
    }
  });
};

startServer().catch(err => {
  console.error('Critical server failure during initialization:', err);
});
