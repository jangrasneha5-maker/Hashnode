const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const AppError = require('../utils/appError');
const asyncHandler = require('../middleware/asyncHandler');
const { isValidEmail } = require('../utils/validators');

// @desc    Register a new user account
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res, next) => {
  const { name, email, password } = req.body || {};

  if (!name || !String(name).trim()) {
    return next(new AppError('Name is required.', 400));
  }
  if (String(name).trim().length < 2) {
    return next(new AppError('Name must be at least 2 characters.', 400));
  }
  if (!email || !isValidEmail(email)) {
    return next(new AppError('Please provide a valid email address.', 400));
  }
  if (!password || String(password).length < 6) {
    return next(new AppError('Password must be at least 6 characters.', 400));
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password),
  });

  const token = generateToken(user._id);

  res.status(201).json({
    success: true,
    token,
    user: user.toSafeObject(),
  });
});

// @desc    Authenticate user and return JWT
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return next(new AppError('Email and password are required.', 400));
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const isMatch = await user.comparePassword(String(password));
  if (!isMatch) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const token = generateToken(user._id);

  res.status(200).json({
    success: true,
    token,
    user: user.toSafeObject(),
  });
});

// @desc    Get currently logged-in user profile
// @route   GET /api/auth/me
// @access  Protected
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
  });
});

module.exports = { register, login, getMe };
