const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');
const { ROLES } = require('../config/constants');

exports.register = asyncHandler(async (req, res) => {
  const { workerProfile, ...data } = req.body;

  if (await User.exists({ phone: data.phone })) {
    throw ApiError.conflict('This phone number is already registered');
  }

  const user = await User.create({
    ...data,
    ...(data.role === ROLES.WORKER && { workerProfile }),
  });

  res.status(201).json({ success: true, token: signToken(user), user });
});

exports.login = asyncHandler(async (req, res) => {
  const { phone, password } = req.body;
  const user = await User.findOne({ phone }).select('+password');

  // Same message for unknown phone and wrong password so we don't leak which
  // numbers are registered.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Incorrect phone number or password');
  }
  if (user.isBlocked) throw ApiError.forbidden('Your account has been blocked by an admin');

  res.json({ success: true, token: signToken(user), user });
});

exports.me = (req, res) => res.json({ success: true, user: req.user });
