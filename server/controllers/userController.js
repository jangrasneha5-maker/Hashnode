const User = require('../models/User');
const Post = require('../models/Post');
const AppError = require('../utils/appError');
const asyncHandler = require('../middleware/asyncHandler');
const { isValidObjectId, isSafeHttpUrl } = require('../utils/validators');

// @desc    Get a public author profile and their published posts only
// @route   GET /api/users/:id
// @access  Public
const getUserProfile = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return next(new AppError('Invalid user ID.', 400));
  }

  const user = await User.findById(id);
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  // Drafts are strictly excluded from public author profiles.
  const posts = await Post.find({ author: user._id, status: 'published' })
    .sort({ publishedAt: -1, createdAt: -1 })
    .populate('author', 'name bio avatarUrl')
    .populate('tags', 'name slug')
    .lean();

  res.status(200).json({
    success: true,
    user: user.toPublicProfile(),
    posts,
  });
});

// @desc    Update the authenticated user's own profile
// @route   PUT /api/users/me
// @access  Protected
const updateMyProfile = asyncHandler(async (req, res, next) => {
  const { name, bio, avatarUrl } = req.body || {};

  const user = await User.findById(req.user._id);
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  if (name !== undefined) {
    const trimmedName = String(name).trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      return next(new AppError('Display name must be between 2 and 80 characters.', 400));
    }
    user.name = trimmedName;
  }

  if (bio !== undefined) {
    const trimmedBio = String(bio).trim();
    if (trimmedBio.length > 200) {
      return next(new AppError('Bio cannot exceed 200 characters.', 400));
    }
    user.bio = trimmedBio;
  }

  if (avatarUrl !== undefined) {
    const trimmedAvatar = String(avatarUrl || '').trim();
    if (!isSafeHttpUrl(trimmedAvatar)) {
      return next(new AppError('Avatar URL must be a valid http:// or https:// URL.', 400));
    }
    user.avatarUrl = trimmedAvatar;
  }

  await user.save();

  res.status(200).json({
    success: true,
    user: user.toSafeObject(),
  });
});

module.exports = { getUserProfile, updateMyProfile };
