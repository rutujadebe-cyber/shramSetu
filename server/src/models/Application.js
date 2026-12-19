const mongoose = require('mongoose');
const { APPLICATION_STATUS, PAYMENT_STATUS } = require('../config/constants');

const ratingSchema = new mongoose.Schema(
  {
    score: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, maxlength: 300, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

// One document tracks the whole life of a worker on a job:
// applied -> selected/rejected -> completed -> payment confirmed -> rated.
const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    worker: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    employer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    message: { type: String, maxlength: 300, default: '' },
    status: {
      type: String,
      enum: Object.values(APPLICATION_STATUS),
      default: APPLICATION_STATUS.APPLIED,
    },
    completedAt: Date,
    payment: {
      status: { type: String, enum: Object.values(PAYMENT_STATUS) },
      amountDue: Number,
      note: { type: String, maxlength: 300 },
      updatedAt: Date,
    },
    ratingByEmployer: ratingSchema,
    ratingByWorker: ratingSchema,
  },
  { timestamps: true }
);

// A worker can apply to a given job only once.
applicationSchema.index({ job: 1, worker: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);
