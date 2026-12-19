const Job = require('../models/Job');
const User = require('../models/User');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { findOwnedJob } = require('./jobController');
const {
  JOB_STATUS, APPLICATION_STATUS: S, PAYMENT_STATUS,
} = require('../config/constants');

async function loadApplication(id) {
  const app = await Application.findById(id);
  if (!app) throw ApiError.notFound('Application not found');
  return app;
}

const assertEmployer = (app, user) => {
  if (!app.employer.equals(user._id)) throw ApiError.forbidden('This application is not for your job');
};
const assertWorker = (app, user) => {
  if (!app.worker.equals(user._id)) throw ApiError.forbidden('This is not your application');
};

exports.apply = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw ApiError.notFound('Job not found');
  if (job.status !== JOB_STATUS.OPEN) throw ApiError.badRequest('This job is no longer accepting applications');
  if (!req.user.workerProfile?.available) {
    throw ApiError.badRequest('Set yourself as available before applying');
  }

  try {
    const app = await Application.create({
      job: job._id,
      worker: req.user._id,
      employer: job.employer,
      message: req.body.message,
    });
    res.status(201).json({ success: true, application: app });
  } catch (err) {
    // The unique (job, worker) index is the source of truth for duplicates,
    // which also covers two clicks arriving at the same time.
    if (err.code === 11000) throw ApiError.conflict('You have already applied to this job');
    throw err;
  }
});

exports.listForJob = asyncHandler(async (req, res) => {
  const job = await findOwnedJob(req.params.id, req.user);
  const items = await Application.find({ job: job._id })
    .populate('worker', 'name phone city workerProfile ratingAvg ratingCount')
    .sort({ createdAt: 1 });
  res.json({ success: true, job, items });
});

exports.myApplications = asyncHandler(async (req, res) => {
  const items = await Application.find({ worker: req.user._id })
    .populate({
      path: 'job',
      select: 'title skill city wagePerDay durationDays startDate status',
    })
    .populate('employer', 'name organization phone')
    .sort({ updatedAt: -1 });

  // Only reveal the employer's phone once the worker has been selected.
  const safe = items.map((a) => {
    const obj = a.toObject();
    if (![S.SELECTED, S.COMPLETED].includes(a.status) && obj.employer) delete obj.employer.phone;
    return obj;
  });
  res.json({ success: true, items: safe });
});

exports.decide = asyncHandler(async (req, res) => {
  const app = await loadApplication(req.params.id);
  assertEmployer(app, req.user);
  if (app.status !== S.APPLIED) throw ApiError.badRequest(`Application is already ${app.status}`);

  if (req.body.status === S.SELECTED) {
    // Atomic "reserve a slot": only succeeds while seats remain, so two quick
    // selections can't over-fill the job.
    const job = await Job.findOneAndUpdate(
      { _id: app.job, status: JOB_STATUS.OPEN, $expr: { $lt: ['$selectedCount', '$workersNeeded'] } },
      { $inc: { selectedCount: 1 } },
      { returnDocument: 'after' }
    );
    if (!job) throw ApiError.badRequest('All positions for this job are already filled');
    if (job.selectedCount >= job.workersNeeded) {
      job.status = JOB_STATUS.FILLED;
      await job.save();
    }
  }

  app.status = req.body.status;
  await app.save();
  res.json({ success: true, application: app });
});

exports.withdraw = asyncHandler(async (req, res) => {
  const app = await loadApplication(req.params.id);
  assertWorker(app, req.user);
  if (app.status !== S.APPLIED) throw ApiError.badRequest('Only pending applications can be withdrawn');
  app.status = S.WITHDRAWN;
  await app.save();
  res.json({ success: true, application: app });
});

// Employer marks the work as done. This opens the wage-confirmation step.
exports.complete = asyncHandler(async (req, res) => {
  const app = await loadApplication(req.params.id);
  assertEmployer(app, req.user);
  if (app.status !== S.SELECTED) throw ApiError.badRequest('Only selected workers can be marked complete');

  const job = await Job.findById(app.job);
  app.status = S.COMPLETED;
  app.completedAt = new Date();
  app.payment = {
    status: PAYMENT_STATUS.PENDING,
    amountDue: job.wagePerDay * job.durationDays,
    updatedAt: new Date(),
  };
  await app.save();
  res.json({ success: true, application: app });
});

// Worker confirms they received the wage, or raises a dispute.
exports.confirmPayment = asyncHandler(async (req, res) => {
  const app = await loadApplication(req.params.id);
  assertWorker(app, req.user);
  if (app.status !== S.COMPLETED) throw ApiError.badRequest('Job has not been marked complete yet');
  if (app.payment.status === PAYMENT_STATUS.PAID) throw ApiError.badRequest('Payment is already confirmed');

  app.payment.status = req.body.status;
  app.payment.note = req.body.note;
  app.payment.updatedAt = new Date();
  await app.save();
  res.json({ success: true, application: app });
});

// Either side rates the other once the job is completed.
exports.rate = asyncHandler(async (req, res) => {
  const app = await loadApplication(req.params.id);
  if (app.status !== S.COMPLETED) throw ApiError.badRequest('You can rate only after the job is completed');

  const isEmployer = app.employer.equals(req.user._id);
  const isWorker = app.worker.equals(req.user._id);
  if (!isEmployer && !isWorker) throw ApiError.forbidden('You were not part of this job');

  const field = isEmployer ? 'ratingByEmployer' : 'ratingByWorker';
  if (app[field]?.score) throw ApiError.conflict('You have already rated this job');

  app[field] = { score: req.body.score, comment: req.body.comment };
  await app.save();

  const target = await User.findById(isEmployer ? app.worker : app.employer);
  target.addRating(req.body.score);
  await target.save();

  res.json({ success: true, application: app });
});
