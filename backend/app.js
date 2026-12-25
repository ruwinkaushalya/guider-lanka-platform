require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// Initialize Firebase Admin early so it loads on startup
require('./server/firebaseAdmin');

const app = express();

// Middleware
app.use(helmet());

// CORS configuration - support dynamic localhost ports for development
const corsOrigin = process.env.ALLOWED_ORIGIN || /^http:\/\/localhost:\d+$/;

app.use(cors({ origin: corsOrigin }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests. Please wait before trying again.',
});
app.use('/api/', limiter);

// Auth rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many auth requests. Please wait before trying again.',
});
app.use('/api/auth/', authLimiter);

// Stricter admin-specific rate limiting (brute-force protection)
// Increased for development - REMEMBER TO REDUCE FOR PRODUCTION
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100, // Increased from 5 for development testing
  message: 'Too many admin requests. Please wait before trying again.',
});
app.use('/api/admin/', adminLimiter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', require('./server/routes/authRoutes'));
app.use('/api/guides', require('./server/routes/guideRoutes'));
app.use('/api/agencies', require('./server/routes/agencyRoutes'));
app.use('/api/jobs', require('./server/routes/jobRoutes'));
app.use('/api/allocations', require('./server/routes/allocationRoutes'));
app.use('/api/notifications', require('./server/routes/notificationRoutes'));
app.use('/api/admin', require('./server/routes/adminRoutes'));
app.use('/api/sms', require('./server/routes/smsRoutes'));

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: err.message, code: 'INTERNAL_ERROR' });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;
