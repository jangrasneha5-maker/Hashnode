const express = require('express');
const { getUserProfile, updateMyProfile } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Specific route MUST precede /:id
router.put('/me', protect, updateMyProfile);
router.get('/:id', getUserProfile);

module.exports = router;
