const { z } = require('zod');
const { ROLES, SKILLS, APPLICATION_STATUS, PAYMENT_STATUS } = require('../config/constants');

const phone = z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');
const pincode = z.string().trim().regex(/^\d{6}$/, 'Pincode must be 6 digits');
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const skill = z.enum(SKILLS, { error: 'Choose a skill from the list' });

const workerProfile = z.object({
  skills: z.array(skill).min(1, 'Pick at least one skill').max(5),
  experienceYears: z.coerce.number().int().min(0).max(60),
  dailyWage: z.coerce.number().int().min(100, 'Daily wage should be at least ₹100').max(10000),
  available: z.boolean().optional(),
  bio: z.string().trim().max(500).optional(),
});

const register = z
  .object({
    name: z.string().trim().min(2, 'Name is too short').max(80),
    phone,
    email: z.union([z.email('Enter a valid email'), z.literal('')]).optional(),
    password: z.string().min(6, 'Password must be at least 6 characters').max(72),
    // Admin accounts are never created through public signup.
    role: z.enum([ROLES.WORKER, ROLES.EMPLOYER], { error: 'Role must be worker or employer' }),
    city: z.string().trim().min(2, 'City is required').max(60),
    pincode: pincode.optional().or(z.literal('')),
    organization: z.string().trim().max(120).optional(),
    workerProfile: workerProfile.optional(),
  })
  .refine((d) => d.role !== ROLES.WORKER || d.workerProfile, {
    message: 'Workers must fill in their skills and wage',
    path: ['workerProfile'],
  })
  .transform(({ email, pincode: pin, ...rest }) => ({
    ...rest,
    ...(email ? { email } : {}),
    ...(pin ? { pincode: pin } : {}),
  }));

const login = z.object({
  phone,
  password: z.string().min(1, 'Password is required'),
});

const updateProfile = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  city: z.string().trim().min(2).max(60).optional(),
  pincode: pincode.optional(),
  organization: z.string().trim().max(120).optional(),
  workerProfile: workerProfile.partial().optional(),
});

const jobBody = z.object({
  title: z.string().trim().min(5, 'Title should be at least 5 characters').max(120),
  description: z.string().trim().min(20, 'Describe the work in at least 20 characters').max(2000),
  skill,
  city: z.string().trim().min(2, 'City is required').max(60),
  pincode: pincode.optional().or(z.literal('')),
  address: z.string().trim().max(200).optional(),
  wagePerDay: z.coerce.number().int().min(100, 'Wage should be at least ₹100/day').max(10000),
  workersNeeded: z.coerce.number().int().min(1).max(100),
  durationDays: z.coerce.number().int().min(1).max(365),
  startDate: z.coerce.date({ error: 'Enter a valid start date' }),
});

const createJob = jobBody.refine(
  (d) => d.startDate >= new Date(new Date().toDateString()),
  { message: 'Start date cannot be in the past', path: ['startDate'] }
);
const updateJob = jobBody.partial();

const listQuery = z.object({
  skill: skill.optional(),
  city: z.string().trim().max(60).optional(),
  q: z.string().trim().max(100).optional(),
  available: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const apply = z.object({ message: z.string().trim().max(300).optional() });

const decide = z.object({
  status: z.enum([APPLICATION_STATUS.SELECTED, APPLICATION_STATUS.REJECTED]),
});

const payment = z.object({
  status: z.enum([PAYMENT_STATUS.PAID, PAYMENT_STATUS.DISPUTED]),
  note: z.string().trim().max(300).optional(),
});

const rate = z.object({
  score: z.coerce.number().int().min(1, 'Rating must be 1-5').max(5, 'Rating must be 1-5'),
  comment: z.string().trim().max(300).optional(),
});

const idParam = z.object({ id: objectId });

module.exports = {
  register, login, updateProfile, createJob, updateJob, listQuery,
  apply, decide, payment, rate, idParam,
};
