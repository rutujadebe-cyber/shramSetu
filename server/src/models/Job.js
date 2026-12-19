const mongoose = require('mongoose');
const { SKILLS, JOB_STATUS } = require('../config/constants');

const jobSchema = new mongoose.Schema(
  {
    employer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    skill: { type: String, enum: SKILLS, required: true },
    city: { type: String, required: true, trim: true },
    pincode: { type: String, trim: true },
    address: { type: String, trim: true, maxlength: 200 },
    wagePerDay: { type: Number, required: true, min: 1 },
    workersNeeded: { type: Number, required: true, min: 1, max: 100 },
    durationDays: { type: Number, required: true, min: 1, max: 365 },
    startDate: { type: Date, required: true },
    status: { type: String, enum: Object.values(JOB_STATUS), default: JOB_STATUS.OPEN },
    selectedCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, skill: 1, city: 1, createdAt: -1 });
jobSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Job', jobSchema);
