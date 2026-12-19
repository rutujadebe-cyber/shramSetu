const Job = require('../models/Job');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const { JOB_STATUS, ROLES } = require('../config/constants');

// Loads a job and checks the current user posted it (admins may act on any job).
async function findOwnedJob(id, user) {
  const job = await Job.findById(id);
  if (!job) throw ApiError.notFound('Job not found');
  if (user.role !== ROLES.ADMIN && !job.employer.equals(user._id)) {
    throw ApiError.forbidden('You can only manage jobs you posted');
  }
  return job;
}

exports.findOwnedJob = findOwnedJob;

exports.listJobs = asyncHandler(async (req, res) => {
  const { skill, city, q, page, limit } = req.validated.query;
  const filter = { status: JOB_STATUS.OPEN };
  if (skill) filter.skill = skill;
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}`, 'i');
  if (q) filter.$text = { $search: q };

  const [items, total] = await Promise.all([
    Job.find(filter)
      .populate('employer', 'name organization ratingAvg ratingCount')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Job.countDocuments(filter),
  ]);

  res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) });
});

exports.getJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id)
    .populate('employer', 'name organization city ratingAvg ratingCount');
  if (!job) throw ApiError.notFound('Job not found');

  // Tell a logged-in worker whether they already applied, so the UI can
  // show their status instead of an Apply button.
  let myApplication = null;
  if (req.user?.role === ROLES.WORKER) {
    myApplication = await Application.findOne({ job: job._id, worker: req.user._id });
  }
  res.json({ success: true, job, myApplication });
});

exports.createJob = asyncHandler(async (req, res) => {
  const job = await Job.create({ ...req.body, employer: req.user._id });
  res.status(201).json({ success: true, job });
});

exports.updateJob = asyncHandler(async (req, res) => {
  const job = await findOwnedJob(req.params.id, req.user);
  if (job.status !== JOB_STATUS.OPEN) throw ApiError.badRequest('Only open jobs can be edited');
  if (req.body.workersNeeded !== undefined && req.body.workersNeeded < job.selectedCount) {
    throw ApiError.badRequest(`You have already selected ${job.selectedCount} workers`);
  }
  Object.assign(job, req.body);
  await job.save();
  res.json({ success: true, job });
});

exports.closeJob = asyncHandler(async (req, res) => {
  const job = await findOwnedJob(req.params.id, req.user);
  job.status = JOB_STATUS.CLOSED;
  await job.save();
  // Pending applicants should not be left waiting on a closed job.
  await Application.updateMany({ job: job._id, status: 'applied' }, { status: 'rejected' });
  res.json({ success: true, job });
});

exports.myJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ employer: req.user._id }).sort({ createdAt: -1 }).lean();

  // One aggregation for all applicant counts instead of a query per job.
  const counts = await Application.aggregate([
    { $match: { job: { $in: jobs.map((j) => j._id) } } },
    { $group: { _id: { job: '$job', status: '$status' }, n: { $sum: 1 } } },
  ]);
  const byJob = {};
  counts.forEach(({ _id, n }) => {
    byJob[_id.job] = byJob[_id.job] || {};
    byJob[_id.job][_id.status] = n;
  });

  res.json({
    success: true,
    items: jobs.map((j) => ({ ...j, applicationCounts: byJob[j._id] || {} })),
  });
});
