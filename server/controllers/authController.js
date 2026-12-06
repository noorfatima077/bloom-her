const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');
const { BUSINESS_TYPES } = require('../utils/constants');

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  businessName: user.businessName,
  businessType: user.businessType,
});

const isFilledString = (value) => typeof value === 'string' && value.trim() !== '';

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, businessName, businessType } = req.body || {};

  if (![name, email, password, businessName, businessType].every(isFilledString)) {
    res.status(400);
    throw new Error('Please fill in all fields');
  }
  const normalizedEmail = email.toLowerCase().trim();
  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
    res.status(400);
    throw new Error('Please enter a valid email address');
  }
  if (password.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters');
  }
  if (!BUSINESS_TYPES.includes(businessType)) {
    res.status(400);
    throw new Error('Invalid business type');
  }

  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) {
    res.status(409);
    throw new Error('An account with this email already exists');
  }

  const user = await User.create({ name, email: normalizedEmail, password, businessName, businessType });

  res.status(201).json({ user: formatUser(user), token: generateToken(user._id) });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (!isFilledString(email) || !isFilledString(password)) {
    res.status(400);
    throw new Error('Please enter your email and password');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  res.json({ user: formatUser(user), token: generateToken(user._id) });
});

// GET /api/auth/me  (protected)
const getMe = asyncHandler(async (req, res) => {
  res.json({ user: formatUser(req.user) });
});

module.exports = { register, login, getMe };