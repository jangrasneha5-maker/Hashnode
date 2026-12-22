const Post = require('../models/Post');
const Tag = require('../models/Tag');
const AppError = require('../utils/appError');
const asyncHandler = require('../middleware/asyncHandler');
const { slugify, generateUniqueSlug } = require('../utils/slugify');
const { generateExcerpt } = require('../utils/excerpt');
const { isValidObjectId, isSafeHttpUrl, escapeRegex } = require('../utils/validators');

const resolveTagIdsFromSlugs = async (rawTags) => {
  if (rawTags === undefined || rawTags === null) {
    return [];
  }
  if (!Array.isArray(rawTags)) {
    throw new AppError('Tags must be provided as an array of tag slugs.', 400);
  }

  const normalizedSlugs = [
    ...new Set(
      rawTags
        .map((item) => slugify(String(item || ''), ''))
        .filter(Boolean)
    ),
  ];

  if (normalizedSlugs.length === 0) {
    return [];
  }

  if (normalizedSlugs.length > 5) {
    throw new AppError('A post can have at most 5 tags.', 400);
  }

  const foundTags = await Tag.find({ slug: { $in: normalizedSlugs } }).select('_id slug').lean();
  const foundSlugs = new Set(foundTags.map((t) => t.slug));
  const missing = normalizedSlugs.filter((s) => !foundSlugs.has(s));

  if (missing.length > 0) {
    throw new AppError(`Unknown tag(s): ${missing.join(', ')}. Please create them first.`, 400);
  }

  return foundTags.map((t) => t._id);
};

// @desc    List published posts for the public feed (supports search, tag, pagination)
// @route   GET /api/posts
// @access  Public
const getPublishedPosts = asyncHandler(async (req, res) => {
  const { search, tag } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);

  // Strict server-side filter: drafts are never exposed on the public feed.
  const filter = { status: 'published' };

  if (search && String(search).trim()) {
    const safePattern = escapeRegex(String(search).trim());
    filter.title = { $regex: safePattern, $options: 'i' };
  }

  if (tag && String(tag).trim()) {
    const tagSlug = String(tag).toLowerCase().trim();
    const tagDoc = await Tag.findOne({ slug: tagSlug }).select('_id').lean();
    if (!tagDoc) {
      return res.status(200).json({
        success: true,
        posts: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      });
    }
    filter.tags = tagDoc._id;
  }

  const total = await Post.countDocuments(filter);
  const totalPages = Math.ceil(total / limit);

  const posts = await Post.find(filter)
    .sort({ publishedAt: -1, createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('author', 'name bio avatarUrl')
    .populate('tags', 'name slug')
    .lean();

  res.status(200).json({
    success: true,
    posts,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  });
});

// @desc    List all posts (draft + published) owned by the authenticated user
// @route   GET /api/posts/mine
// @access  Protected
const getMyPosts = asyncHandler(async (req, res) => {
  const posts = await Post.find({ author: req.user._id })
    .sort({ updatedAt: -1, createdAt: -1 })
    .populate('author', 'name bio avatarUrl')
    .populate('tags', 'name slug')
    .lean();

  const publishedCount = posts.filter((p) => p.status === 'published').length;
  const draftCount = posts.length - publishedCount;

  res.status(200).json({
    success: true,
    posts,
    stats: {
      total: posts.length,
      published: publishedCount,
      drafts: draftCount,
    },
  });
});

// @desc    Get a single post by ID for owner editing
// @route   GET /api/posts/id/:id
// @access  Protected (Owner only)
const getPostByIdForOwner = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return next(new AppError('Invalid post ID.', 400));
  }

  const post = await Post.findById(id)
    .populate('author', 'name bio avatarUrl')
    .populate('tags', 'name slug');

  if (!post) {
    return next(new AppError('Post not found.', 404));
  }

  if (!post.author._id.equals(req.user._id)) {
    return next(new AppError('Forbidden: you do not have permission to access this post.', 403));
  }

  res.status(200).json({
    success: true,
    post,
  });
});

// @desc    Get a single published post by slug
// @route   GET /api/posts/:slug
// @access  Public
const getPostBySlug = asyncHandler(async (req, res, next) => {
  const slug = String(req.params.slug || '').toLowerCase().trim();

  const post = await Post.findOne({ slug, status: 'published' })
    .populate('author', 'name bio avatarUrl')
    .populate('tags', 'name slug')
    .lean();

  if (!post) {
    return next(new AppError('Post not found.', 404));
  }

  res.status(200).json({
    success: true,
    post,
  });
});

// @desc    Create a new post (draft or published)
// @route   POST /api/posts
// @access  Protected
const createPost = asyncHandler(async (req, res, next) => {
  const { title, content, tags, coverImage, status, excerpt } = req.body || {};

  const trimmedTitle = String(title || '').trim();
  const rawContent = String(content || '');
  const trimmedCover = String(coverImage || '').trim();
  const postStatus = status === 'published' ? 'published' : 'draft';

  if (status !== undefined && status !== 'draft' && status !== 'published') {
    return next(new AppError('Status must be either "draft" or "published".', 400));
  }
  if (!trimmedTitle || trimmedTitle.length < 3) {
    return next(new AppError('Title must be at least 3 characters.', 400));
  }
  if (trimmedTitle.length > 160) {
    return next(new AppError('Title cannot exceed 160 characters.', 400));
  }
  if (!rawContent.trim() || rawContent.trim().length < 10) {
    return next(new AppError('Post content must be at least 10 characters.', 400));
  }
  if (!isSafeHttpUrl(trimmedCover)) {
    return next(new AppError('Cover image must be a valid http:// or https:// URL.', 400));
  }

  const tagIds = await resolveTagIdsFromSlugs(tags);
  if (postStatus === 'published' && tagIds.length === 0) {
    return next(new AppError('Please add at least one tag before publishing.', 400));
  }

  const slug = await generateUniqueSlug(Post, trimmedTitle);
  const finalExcerpt = generateExcerpt(rawContent, excerpt, 250);

  const created = await Post.create({
    title: trimmedTitle,
    slug,
    content: rawContent,
    excerpt: finalExcerpt,
    coverImage: trimmedCover,
    status: postStatus,
    author: req.user._id, // Always derived from verified JWT
    tags: tagIds,
    publishedAt: postStatus === 'published' ? new Date() : null,
  });

  const populated = await Post.findById(created._id)
    .populate('author', 'name bio avatarUrl')
    .populate('tags', 'name slug')
    .lean();

  res.status(201).json({
    success: true,
    post: populated,
  });
});

// @desc    Update an existing post (owner only)
// @route   PUT /api/posts/:id
// @access  Protected (Owner only)
const updatePost = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return next(new AppError('Invalid post ID.', 400));
  }

  const post = await Post.findById(id);
  if (!post) {
    return next(new AppError('Post not found.', 404));
  }

  // Critical server-side ownership enforcement
  if (!post.author.equals(req.user._id)) {
    return next(new AppError('Forbidden: you can only edit your own posts.', 403));
  }

  const { title, content, tags, coverImage, status, excerpt } = req.body || {};

  if (status !== undefined) {
    if (status !== 'draft' && status !== 'published') {
      return next(new AppError('Status must be either "draft" or "published".', 400));
    }
    post.status = status;
  }

  if (title !== undefined) {
    const trimmedTitle = String(title).trim();
    if (trimmedTitle.length < 3 || trimmedTitle.length > 160) {
      return next(new AppError('Title must be between 3 and 160 characters.', 400));
    }
    if (trimmedTitle !== post.title) {
      post.slug = await generateUniqueSlug(Post, trimmedTitle, post._id);
      post.title = trimmedTitle;
    }
  }

  if (content !== undefined) {
    const rawContent = String(content);
    if (rawContent.trim().length < 10) {
      return next(new AppError('Post content must be at least 10 characters.', 400));
    }
    post.content = rawContent;
  }

  if (coverImage !== undefined) {
    const trimmedCover = String(coverImage || '').trim();
    if (!isSafeHttpUrl(trimmedCover)) {
      return next(new AppError('Cover image must be a valid http:// or https:// URL.', 400));
    }
    post.coverImage = trimmedCover;
  }

  if (tags !== undefined) {
    const tagIds = await resolveTagIdsFromSlugs(tags);
    post.tags = tagIds;
  }

  if (post.status === 'published' && (!post.tags || post.tags.length === 0)) {
    return next(new AppError('Please add at least one tag before publishing.', 400));
  }

  if (excerpt !== undefined || content !== undefined) {
    post.excerpt = generateExcerpt(post.content, excerpt !== undefined ? excerpt : '', 250);
  }

  if (post.status === 'published' && !post.publishedAt) {
    post.publishedAt = new Date();
  } else if (post.status === 'draft') {
    post.publishedAt = null;
  }

  await post.save();

  const updated = await Post.findById(post._id)
    .populate('author', 'name bio avatarUrl')
    .populate('tags', 'name slug')
    .lean();

  res.status(200).json({
    success: true,
    post: updated,
  });
});

// @desc    Delete a post (owner only)
// @route   DELETE /api/posts/:id
// @access  Protected (Owner only)
const deletePost = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return next(new AppError('Invalid post ID.', 400));
  }

  const post = await Post.findById(id);
  if (!post) {
    return next(new AppError('Post not found.', 404));
  }

  // Critical server-side ownership enforcement
  if (!post.author.equals(req.user._id)) {
    return next(new AppError('Forbidden: you can only delete your own posts.', 403));
  }

  await post.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Post deleted successfully.',
    id: post._id,
  });
});

module.exports = {
  getPublishedPosts,
  getMyPosts,
  getPostByIdForOwner,
  getPostBySlug,
  createPost,
  updatePost,
  deletePost,
};
