const User = require('../models/User');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const { ROLES } = require('../config/constants');

exports.updateMe = asyncHandler(async (req, res) => {
  const { workerProfile, ...rest } = req.body;
  const user = req.user;

  Object.assign(user, rest);
  if (workerProfile) {
    if (user.role !== ROLES.WORKER) throw ApiError.badRequest('Only workers have a work profile');
    // Merge so the client can send just { available: false } from the toggle.
    user.workerProfile = { ...user.workerProfile.toObject(), ...workerProfile };
  }
  await user.save();
  res.json({ success: true, user });
});

exports.listWorkers = asyncHandler(async (req, res) => {
  const { skill, city, available, page, limit } = req.validated.query;
  const filter = { role: ROLES.WORKER, isBlocked: false };
  if (skill) filter['workerProfile.skills'] = skill;
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}`, 'i');
  if (available) filter['workerProfile.available'] = available === 'true';

  const [items, total] = await Promise.all([
    User.find(filter)
      .select('name city pincode workerProfile ratingAvg ratingCount createdAt')
      .sort({ 'workerProfile.available': -1, ratingAvg: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) });
});

exports.getWorker = asyncHandler(async (req, res) => {
  const worker = await User.findOne({ _id: req.params.id, role: ROLES.WORKER })
    .select('name city pincode workerProfile ratingAvg ratingCount createdAt');
  if (!worker) throw ApiError.notFound('Worker not found');

  // Public work history: finished jobs and what employers said.
  const history = await Application.find({ worker: worker._id, status: 'completed' })
    .populate('job', 'title skill city')
    .populate('employer', 'name organization')
    .select('job employer ratingByEmployer completedAt payment.status')
    .sort({ completedAt: -1 })
    .limit(10);

  res.json({ success: true, worker, history });
});
