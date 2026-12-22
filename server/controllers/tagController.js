const Tag = require('../models/Tag');
const Post = require('../models/Post');
const AppError = require('../utils/appError');
const asyncHandler = require('../middleware/asyncHandler');
const { slugify } = require('../utils/slugify');

// @desc    List all tags with published-only post counts
// @route   GET /api/tags
// @access  Public
const getTags = asyncHandler(async (req, res) => {
  const counts = await Post.aggregate([
    { $match: { status: 'published' } },
    { $unwind: '$tags' },
    { $group: { _id: '$tags', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(counts.map((item) => [String(item._id), item.count]));
  const tags = await Tag.find().sort({ name: 1 }).lean();

  const formattedTags = tags
    .map((tag) => ({
      _id: tag._id,
      name: tag.name,
      slug: tag.slug,
      postCount: countMap.get(String(tag._id)) || 0,
      createdAt: tag.createdAt,
    }))
    .sort((a, b) => b.postCount - a.postCount || a.name.localeCompare(b.name));

  res.status(200).json({
    success: true,
    tags: formattedTags,
  });
});

// @desc    Create a new tag (authenticated, used while writing)
// @route   POST /api/tags
// @access  Protected
const createTag = asyncHandler(async (req, res, next) => {
  const rawName = req.body?.name;
  const name = String(rawName || '').toLowerCase().trim();

  if (!name) {
    return next(new AppError('Tag name is required.', 400));
  }
  if (name.length > 40) {
    return next(new AppError('Tag name cannot exceed 40 characters.', 400));
  }

  const slug = slugify(name, '');
  if (!slug) {
    return next(new AppError('Tag name must contain alphanumeric characters.', 400));
  }

  const existing = await Tag.findOne({ $or: [{ name }, { slug }] });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: `Tag "${existing.name}" already exists.`,
      tag: {
        _id: existing._id,
        name: existing.name,
        slug: existing.slug,
        postCount: 0,
      },
    });
  }

  const tag = await Tag.create({ name, slug });

  res.status(201).json({
    success: true,
    tag: {
      _id: tag._id,
      name: tag.name,
      slug: tag.slug,
      postCount: 0,
      createdAt: tag.createdAt,
    },
  });
});

// @desc    List published posts under a specific tag
// @route   GET /api/tags/:slug/posts
// @access  Public
const getPostsByTag = asyncHandler(async (req, res, next) => {
  const slug = String(req.params.slug || '').toLowerCase().trim();
  const tag = await Tag.findOne({ slug }).lean();

  if (!tag) {
    return next(new AppError('Tag not found.', 404));
  }

  const posts = await Post.find({
    status: 'published',
    tags: tag._id,
  })
    .sort({ publishedAt: -1, createdAt: -1 })
    .populate('author', 'name bio avatarUrl')
    .populate('tags', 'name slug')
    .lean();

  res.status(200).json({
    success: true,
    tag: {
      _id: tag._id,
      name: tag.name,
      slug: tag.slug,
      postCount: posts.length,
    },
    posts,
  });
});

module.exports = { getTags, createTag, getPostsByTag };
