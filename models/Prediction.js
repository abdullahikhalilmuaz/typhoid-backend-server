const mongoose = require('mongoose');

// Canonical feature order — must match the Flask API / trained model.
const SYMPTOM_FIELDS = [
  'age',
  'fever_days',
  'temperature_c',
  'headache',
  'weakness',
  'abdominal_pain',
  'diarrhea',
  'constipation',
  'vomiting',
  'appetite_loss',
  'chills',
];

const symptomSchema = new mongoose.Schema(
  Object.fromEntries(SYMPTOM_FIELDS.map((f) => [f, { type: Number, required: true }])),
  { _id: false }
);

const predictionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    input: { type: symptomSchema, required: true },
    prediction: { type: Number, required: true, enum: [0, 1] },
    probability: { type: Number, required: true },
    modelName: { type: String, default: 'unknown' },
    disclaimer: {
      type: String,
      default:
        'SYNTHETIC DEMONSTRATION ONLY. Not a confirmed typhoid diagnosis. No clinical validity.',
    },
  },
  { timestamps: true }
);

predictionSchema.index({ userId: 1, createdAt: -1 });

const Prediction = mongoose.model('Prediction', predictionSchema);
Prediction.SYMPTOM_FIELDS = SYMPTOM_FIELDS;

module.exports = Prediction;