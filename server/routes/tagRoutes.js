const express = require('express');
const { getTags, createTag, getPostsByTag } = require('../controllers/tagController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getTags);
router.post('/', protect, createTag);
router.get('/:slug/posts', getPostsByTag);

module.exports = router;
