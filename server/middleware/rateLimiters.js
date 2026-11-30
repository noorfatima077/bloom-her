const rateLimit = require('express-rate-limit');

const makeLimiter = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message },
  });

// All API traffic
const apiLimiter = makeLimiter(15, 300, 'Too many requests. Please try again in a few minutes.');

// Login and register: slows down password guessing
const authLimiter = makeLimiter(15, 20, 'Too many attempts. Please try again later.');

// AI routes (used in Phases 8 and 9)
const aiLimiter = makeLimiter(1, 10, 'You are sending AI requests too quickly. Please wait a minute.');

module.exports = { apiLimiter, authLimiter, aiLimiter };