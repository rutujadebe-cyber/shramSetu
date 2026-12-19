const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES, SKILLS } = require('../config/constants');

// Worker-only details live in a sub-document so one collection holds all
// roles (simpler auth) while employers simply leave it empty.
const workerProfileSchema = new mongoose.Schema(
  {
    skills: { type: [{ type: String, enum: SKILLS }], default: [] },
    experienceYears: { type: Number, min: 0, max: 60, default: 0 },
    dailyWage: { type: Number, min: 0, default: 0 },
    available: { type: Boolean, default: true },
    bio: { type: String, maxlength: 500, default: '' },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, unique: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: Object.values(ROLES), required: true },
    city: { type: String, required: true, trim: true },
    pincode: { type: String, trim: true },
    organization: { type: String, trim: true, maxlength: 120 }, // employers: firm / contractor name
    workerProfile: { type: workerProfileSchema, default: undefined },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    isBlocked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Fast filtering on the "find workers" page.
userSchema.index({ role: 1, city: 1, 'workerProfile.skills': 1, 'workerProfile.available': 1 });
// Email is optional, so only enforce uniqueness when it is present.
userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' } } });

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Folds a new 1-5 score into the running average without re-reading all ratings.
userSchema.methods.addRating = function addRating(score) {
  const total = this.ratingAvg * this.ratingCount + score;
  this.ratingCount += 1;
  this.ratingAvg = Math.round((total / this.ratingCount) * 10) / 10;
};

userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
