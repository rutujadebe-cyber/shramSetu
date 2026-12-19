// Fills the database with demo data so the app can be explored right away.
// Usage: npm run seed   (WARNING: clears existing users, jobs and applications)
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Job = require('../src/models/Job');
const Application = require('../src/models/Application');

const PASSWORD = 'password123';
const day = 24 * 60 * 60 * 1000;

const workers = [
  ['Ramesh Pawar', '9876500001', 'Pune', ['mason', 'helper'], 8, 800, 'Brick work, plastering and RCC shuttering.'],
  ['Sunil Jadhav', '9876500002', 'Pune', ['electrician'], 5, 900, 'House wiring, MCB panels, fan and light fitting.'],
  ['Anita Kamble', '9876500003', 'Pune', ['painter'], 4, 700, 'Interior and exterior painting, putty work.'],
  ['Mohd. Irfan', '9876500004', 'Mumbai', ['plumber'], 10, 1000, 'Bathroom fitting, leakage repair, pipeline work.'],
  ['Santosh More', '9876500005', 'Pimpri', ['carpenter'], 12, 1100, 'Modular furniture, doors and window frames.'],
  ['Lakshmi Shinde', '9876500006', 'Pune', ['cleaner', 'helper'], 2, 500, 'Site cleaning and post-construction cleanup.'],
  ['Vijay Gaikwad', '9876500007', 'Mumbai', ['welder'], 6, 950, 'Grill, gate and shed fabrication.'],
  ['Prakash Yadav', '9876500008', 'Pune', ['driver'], 7, 850, 'Tempo and tractor driver, material transport.'],
];

(async () => {
  await connectDB(env.mongoUri);
  await Promise.all([User.deleteMany({}), Job.deleteMany({}), Application.deleteMany({})]);

  await User.create({
    name: 'Admin', phone: '9000000000', password: PASSWORD, role: 'admin', city: 'Pune',
  });

  const employers = await User.create([
    { name: 'Rohit Sharma', phone: '9123400001', password: PASSWORD, role: 'employer', city: 'Pune', organization: 'Sharma Constructions' },
    { name: 'Neha Kulkarni', phone: '9123400002', password: PASSWORD, role: 'employer', city: 'Mumbai', organization: 'Homeowner' },
  ]);

  const ws = await User.create(
    workers.map(([name, phone, city, skills, experienceYears, dailyWage, bio], i) => ({
      name, phone, city, password: PASSWORD, role: 'worker', pincode: '411001',
      workerProfile: { skills, experienceYears, dailyWage, bio, available: i !== 5 },
    }))
  );

  const jobs = await Job.create([
    { employer: employers[0]._id, title: 'Masons needed for 2-floor house', description: 'Brick work and plastering for a G+1 residential house near Hinjewadi. Tools provided.', skill: 'mason', city: 'Pune', pincode: '411057', wagePerDay: 850, workersNeeded: 3, durationDays: 20, startDate: new Date(Date.now() + 3 * day) },
    { employer: employers[0]._id, title: 'Electrician for office wiring', description: 'Complete wiring for a 1500 sq ft office including DB panel and lighting points.', skill: 'electrician', city: 'Pune', wagePerDay: 950, workersNeeded: 1, durationDays: 5, startDate: new Date(Date.now() + 1 * day) },
    { employer: employers[1]._id, title: 'Bathroom leakage repair', description: 'Leakage from bathroom into lower flat. Need to fix pipeline and re-tile a small area.', skill: 'plumber', city: 'Mumbai', wagePerDay: 1000, workersNeeded: 1, durationDays: 2, startDate: new Date(Date.now() + 2 * day) },
    { employer: employers[1]._id, title: '2BHK flat painting', description: 'Interior painting of a 2BHK flat, two coats, putty where needed. Paint provided by owner.', skill: 'painter', city: 'Mumbai', wagePerDay: 750, workersNeeded: 2, durationDays: 6, startDate: new Date(Date.now() + 5 * day) },
  ]);

  // A finished job with paid wages and ratings, so profiles show history.
  const done = await Job.create({
    employer: employers[0]._id, title: 'Compound wall plastering', description: 'Plastering of 60 ft compound wall, completed last month.', skill: 'mason', city: 'Pune', wagePerDay: 800, workersNeeded: 1, durationDays: 4, startDate: new Date(Date.now() - 30 * day), status: 'filled', selectedCount: 1,
  });
  await Application.create({
    job: done._id, worker: ws[0]._id, employer: employers[0]._id, status: 'completed', completedAt: new Date(Date.now() - 25 * day),
    payment: { status: 'paid', amountDue: 3200, updatedAt: new Date(Date.now() - 24 * day) },
    ratingByEmployer: { score: 5, comment: 'Neat work and on time.' },
    ratingByWorker: { score: 4, comment: 'Paid on time.' },
  });
  ws[0].ratingAvg = 5; ws[0].ratingCount = 1; await ws[0].save();
  employers[0].ratingAvg = 4; employers[0].ratingCount = 1; await employers[0].save();

  await Application.create([
    { job: jobs[0]._id, worker: ws[0]._id, employer: employers[0]._id, message: 'I have 8 years of experience in brick work.' },
    { job: jobs[1]._id, worker: ws[1]._id, employer: employers[0]._id, message: 'Available from tomorrow.' },
  ]);

  console.log('Seed complete. Every account uses password:', PASSWORD);
  console.log('  Admin    9000000000');
  console.log('  Employer 9123400001 (Rohit Sharma), 9123400002 (Neha Kulkarni)');
  console.log('  Worker   9876500001 (Ramesh Pawar) ... 9876500008');
  await disconnectDB();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
