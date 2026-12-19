// Test helpers: connect to a throwaway database and build common fixtures.
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');

const TEST_URI = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/shramsetu_test';

async function connect() {
  await mongoose.connect(TEST_URI);
  await mongoose.connection.db.dropDatabase();
  // Make sure unique indexes exist before tests rely on them.
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}

async function close() {
  await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
}

let phoneSeq = 0;
const nextPhone = () => `98${String(10000000 + (phoneSeq += 1)).slice(-8)}`;

async function registerWorker(overrides = {}) {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Test Worker',
    phone: nextPhone(),
    password: 'secret123',
    role: 'worker',
    city: 'Pune',
    workerProfile: { skills: ['mason'], experienceYears: 3, dailyWage: 700 },
    ...overrides,
  });
  return { token: res.body.token, user: res.body.user, res };
}

async function registerEmployer(overrides = {}) {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Test Employer',
    phone: nextPhone(),
    password: 'secret123',
    role: 'employer',
    city: 'Pune',
    ...overrides,
  });
  return { token: res.body.token, user: res.body.user, res };
}

const tomorrow = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

async function createJob(token, overrides = {}) {
  const res = await request(app)
    .post('/api/jobs')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'Need masons for house',
      description: 'Brick work for a small house, tools provided on site.',
      skill: 'mason',
      city: 'Pune',
      wagePerDay: 800,
      workersNeeded: 1,
      durationDays: 3,
      startDate: tomorrow(),
      ...overrides,
    });
  return res;
}

module.exports = { app, request, connect, close, registerWorker, registerEmployer, createJob, nextPhone };
