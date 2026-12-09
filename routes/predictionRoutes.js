const express = require('express');
const {
  createPrediction,
  getHistory,
  getStats,
} = require('../controllers/predictionController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All prediction routes are protected.
router.post('/', protect, createPrediction);
router.get('/history', protect, getHistory);
router.get('/stats', protect, getStats);

module.exports = router;