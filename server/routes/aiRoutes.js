const express = require('express');
const { parseTransaction } = require('../controllers/aiController');
const { askAdvisor } = require('../controllers/advisorController');
const { protect } = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/parse', protect, aiLimiter, parseTransaction);
router.post('/advisor', protect, aiLimiter, askAdvisor);

module.exports = router;