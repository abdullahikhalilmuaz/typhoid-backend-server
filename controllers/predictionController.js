const axios = require('axios');
const Prediction = require('../models/Prediction');

const FEATURE_FIELDS = Prediction.SYMPTOM_FIELDS;
const BINARY_FIELDS = new Set([
  'headache',
  'weakness',
  'abdominal_pain',
  'diarrhea',
  'constipation',
  'vomiting',
  'appetite_loss',
  'chills',
]);
const RANGES = {
  age: [5, 80],
  fever_days: [0, 14],
  temperature_c: [35.5, 41.5],
};

const DISCLAIMER =
  'SYNTHETIC DEMONSTRATION ONLY. This prediction is produced by a model ' +
  'trained on artificial data. It is NOT a confirmed typhoid diagnosis, has ' +
  'NO clinical validity, and must NOT be used for medical decision-making.';

// Validates and returns { cleaned } on success, { error } on failure.
const validateSymptoms = (payload) => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { error: 'Request body must be a JSON object.' };
  }

  const cleaned = {};
  for (const field of FEATURE_FIELDS) {
    if (!(field in payload)) {
      return { error: `Missing required field: '${field}'.` };
    }
    const value = payload[field];
    if (
      typeof value !== 'number' ||
      Number.isNaN(value) ||
      !Number.isFinite(value)
    ) {
      return { error: `Field '${field}' must be a finite number.` };
    }
    if (BINARY_FIELDS.has(field) && value !== 0 && value !== 1) {
      return { error: `Field '${field}' must be 0 or 1.` };
    }
    if (RANGES[field]) {
      const [lo, hi] = RANGES[field];
      if (value < lo || value > hi) {
        return { error: `Field '${field}' must be between ${lo} and ${hi}.` };
      }
    }
    cleaned[field] = value;
  }
  return { cleaned };
};

const createPrediction = async (req, res, next) => {
  try {
    const { error, cleaned } = validateSymptoms(req.body);
    if (error) return res.status(400).json({ success: false, error });

    const flaskURL = process.env.FLASK_API_URL || 'http://127.0.0.1:5000';
    let flaskResponse;
    try {
      flaskResponse = await axios.post(`${flaskURL}/predict`, cleaned, {
        timeout: 10000,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (apiErr) {
      const mlStatus = apiErr.response?.status;
      const detail = apiErr.response?.data || apiErr.message;
      return res.status(502).json({
        success: false,
        error: 'Machine learning service is unavailable or returned an error.',
        mlStatus: mlStatus || null,
        detail,
      });
    }

    const ml = flaskResponse.data || {};
    if (
      typeof ml.prediction !== 'number' ||
      typeof ml.probability !== 'number'
    ) {
      return res.status(502).json({
        success: false,
        error: 'ML service returned an unexpected response shape.',
        detail: ml,
      });
    }

    const saved = await Prediction.create({
      userId: req.user._id,
      input: cleaned,
      prediction: ml.prediction,
      probability: ml.probability,
      modelName: ml.model || 'unknown',
      disclaimer: DISCLAIMER,
    });

    return res.status(201).json({
      success: true,
      prediction: {
        id: saved._id,
        input: saved.input,
        prediction: saved.prediction,
        probability: saved.probability,
        model: saved.modelName,
        createdAt: saved.createdAt,
      },
      disclaimer: DISCLAIMER,
    });
  } catch (err) {
    return next(err);
  }
};

const getHistory = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
    const items = await Prediction.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.json({
      success: true,
      count: items.length,
      items,
      disclaimer: DISCLAIMER,
    });
  } catch (err) {
    return next(err);
  }
};

const getStats = async (req, res, next) => {
  try {
    const [agg] = await Prediction.aggregate([
      { $match: { userId: req.user._id } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          positives: {
            $sum: { $cond: [{ $eq: ['$prediction', 1] }, 1, 0] },
          },
          negatives: {
            $sum: { $cond: [{ $eq: ['$prediction', 0] }, 1, 0] },
          },
          avgProbability: { $avg: '$probability' },
          lastPredictionAt: { $max: '$createdAt' },
        },
      },
    ]);

    return res.json({
      success: true,
      stats:
        agg || {
          total: 0,
          positives: 0,
          negatives: 0,
          avgProbability: 0,
          lastPredictionAt: null,
        },
      disclaimer: DISCLAIMER,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = { createPrediction, getHistory, getStats };