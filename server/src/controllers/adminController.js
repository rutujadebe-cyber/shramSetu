const User = require('../models/User');
const Job = require('../models/Job');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../config/constants');

exports.stats = asyncHandler(async (req, res) => {
  const [usersByRole, jobsByStatus, appsByStatus, payments, topSkills] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', n: { $sum: 1 } } }]),
    Job.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Application.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Application.aggregate([
      { $match: { 'payment.status': { $exists: true } } },
      { $group: { _id: '$payment.status', n: { $sum: 1 }, amount: { $sum: '$payment.amountDue' } } },
    ]),
    Job.aggregate([
      { $group: { _id: '$skill', n: { $sum: 1 } } },
      { $sort: { n: -1 } },
      { $limit: 5 },
    ]),
  ]);

  const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.n]));
  res.json({
    success: true,
    users: toMap(usersByRole),
    jobs: toMap(jobsByStatus),
    applications: toMap(appsByStatus),
    payments: Object.fromEntries(payments.map((p) => [p._id, { count: p.n, amount: p.amount }])),
    topSkills: topSkills.map((s) => ({ skill: s._id, count: s.n })),
  });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, items: users });
});

exports.disputes = asyncHandler(async (req, res) => {
  const items = await Application.find({ 'payment.status': 'disputed' })
    .populate('worker', 'name phone')
    .populate('employer', 'name phone organization')
    .populate('job', 'title')
    .sort({ 'payment.updatedAt': -1 });
  res.json({ success: true, items });
});

exports.toggleBlock = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (user.role === ROLES.ADMIN) throw ApiError.badRequest('Admins cannot be blocked');
  user.isBlocked = !user.isBlocked;
  await user.save();
  res.json({ success: true, user });
});
