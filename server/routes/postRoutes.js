const express = require('express');
const {
  getPublishedPosts,
  getMyPosts,
  getPostByIdForOwner,
  getPostBySlug,
  createPost,
  updatePost,
  deletePost,
} = require('../controllers/postController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Specific routes MUST precede dynamic /:slug route to avoid collisions
router.get('/mine', protect, getMyPosts);
router.get('/id/:id', protect, getPostByIdForOwner);

router.get('/', getPublishedPosts);
router.post('/', protect, createPost);
router.put('/:id', protect, updatePost);
router.delete('/:id', protect, deletePost);
router.get('/:slug', getPostBySlug);

module.exports = router;
