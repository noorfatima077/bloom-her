require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const { apiLimiter, authLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const missingEnv = ['MONGO_URI', 'JWT_SECRET'].filter((key) => !process.env[key]);
const dashboardRoutes = require('./routes/dashboardRoutes');
if (missingEnv.length) {
  console.error(`Missing in server/.env: ${missingEnv.join(', ')}`);
  process.exit(1);
}
const aiRoutes = require('./routes/aiRoutes');
const app = express();

// On hosts like Render, this lets rate limiting see the real visitor IP
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' })); // reject oversized request bodies
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

// Health check: placed before the rate limiter so a monitor can always reach it
app.get('/api/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    ok: dbConnected,
    app: 'Bloom Her',
    message: dbConnected ? 'Server is running' : 'Database is not connected',
    uptimeSeconds: Math.round(process.uptime()),
  });
});

app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/ai', aiRoutes);

// These two must always stay after all routes
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
let server;

connectDB().then(() => {
  server = app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
});

// Graceful shutdown: finish current requests, then close the database connection
const shutdown = (signal) => {
  console.log(`${signal} received. Shutting down gracefully...`);
  if (!server) process.exit(0);
  server.close(async () => {
    await mongoose.connection.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => console.error('Unhandled rejection:', reason));