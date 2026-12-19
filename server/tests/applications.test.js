const {
  app, request, connect, close, registerWorker, registerEmployer, createJob,
} = require('./setup');

beforeAll(connect);
afterAll(close);

const auth = (t) => ({ Authorization: `Bearer ${t}` });

describe('Application lifecycle and wage confirmation', () => {
  let emp; let worker; let jobId; let appId;

  beforeAll(async () => {
    emp = await registerEmployer();
    worker = await registerWorker();
    jobId = (await createJob(emp.token, { workersNeeded: 1, wagePerDay: 800, durationDays: 3 })).body.job._id;
  });

  test('worker applies once; a second attempt is a conflict', async () => {
    const first = await request(app).post(`/api/jobs/${jobId}/apply`).set(auth(worker.token)).send({ message: 'Ready' });
    expect(first.status).toBe(201);
    appId = first.body.application._id;

    const again = await request(app).post(`/api/jobs/${jobId}/apply`).set(auth(worker.token)).send({});
    expect(again.status).toBe(409);
  });

  test('employer phone is hidden until the worker is selected', async () => {
    const res = await request(app).get('/api/applications/mine').set(auth(worker.token));
    expect(res.body.items[0].employer.phone).toBeUndefined();
  });

  test('cannot rate or confirm payment before completion', async () => {
    expect((await request(app).post(`/api/applications/${appId}/rate`).set(auth(worker.token)).send({ score: 5 })).status).toBe(400);
    expect((await request(app).patch(`/api/applications/${appId}/payment`).set(auth(worker.token)).send({ status: 'paid' })).status).toBe(400);
  });

  test('another employer cannot select this applicant', async () => {
    const stranger = await registerEmployer();
    const res = await request(app).patch(`/api/applications/${appId}/status`).set(auth(stranger.token)).send({ status: 'selected' });
    expect(res.status).toBe(403);
  });

  test('selecting the last needed worker marks the job filled', async () => {
    const res = await request(app).patch(`/api/applications/${appId}/status`).set(auth(emp.token)).send({ status: 'selected' });
    expect(res.status).toBe(200);
    expect(res.body.application.status).toBe('selected');

    const job = await request(app).get(`/api/jobs/${jobId}`);
    expect(job.body.job.status).toBe('filled');
    expect(job.body.job.selectedCount).toBe(1);
  });

  test('a filled job no longer accepts applications', async () => {
    const late = await registerWorker();
    const res = await request(app).post(`/api/jobs/${jobId}/apply`).set(auth(late.token)).send({});
    expect(res.status).toBe(400);
  });

  test('completing sets the amount due from wage x days', async () => {
    const res = await request(app).patch(`/api/applications/${appId}/complete`).set(auth(emp.token));
    expect(res.status).toBe(200);
    expect(res.body.application.payment).toMatchObject({ status: 'pending', amountDue: 2400 });
  });

  test('only the worker can confirm payment, and only once', async () => {
    expect((await request(app).patch(`/api/applications/${appId}/payment`).set(auth(emp.token)).send({ status: 'paid' })).status).toBe(403);

    const ok = await request(app).patch(`/api/applications/${appId}/payment`).set(auth(worker.token)).send({ status: 'paid' });
    expect(ok.status).toBe(200);
    expect(ok.body.application.payment.status).toBe('paid');

    const again = await request(app).patch(`/api/applications/${appId}/payment`).set(auth(worker.token)).send({ status: 'disputed' });
    expect(again.status).toBe(400);
  });

  test('both sides rate once and averages update', async () => {
    const e = await request(app).post(`/api/applications/${appId}/rate`).set(auth(emp.token)).send({ score: 4, comment: 'Good' });
    expect(e.status).toBe(200);
    const w = await request(app).post(`/api/applications/${appId}/rate`).set(auth(worker.token)).send({ score: 5 });
    expect(w.status).toBe(200);
    expect((await request(app).post(`/api/applications/${appId}/rate`).set(auth(emp.token)).send({ score: 1 })).status).toBe(409);

    const profile = await request(app).get(`/api/users/workers/${worker.user._id}`).set(auth(emp.token));
    expect(profile.body.worker.ratingAvg).toBe(4);
    expect(profile.body.history).toHaveLength(1);
  });

  test('unavailable workers cannot apply', async () => {
    const w = await registerWorker();
    await request(app).patch('/api/users/me').set(auth(w.token)).send({ workerProfile: { available: false } });
    const open = (await createJob(emp.token)).body.job._id;
    const res = await request(app).post(`/api/jobs/${open}/apply`).set(auth(w.token)).send({});
    expect(res.status).toBe(400);
  });

  test('worker can raise a payment dispute', async () => {
    const w = await registerWorker();
    const j = (await createJob(emp.token)).body.job._id;
    const a = (await request(app).post(`/api/jobs/${j}/apply`).set(auth(w.token)).send({})).body.application._id;
    await request(app).patch(`/api/applications/${a}/status`).set(auth(emp.token)).send({ status: 'selected' });
    await request(app).patch(`/api/applications/${a}/complete`).set(auth(emp.token));
    const res = await request(app).patch(`/api/applications/${a}/payment`).set(auth(w.token)).send({ status: 'disputed', note: 'Paid only half' });
    expect(res.status).toBe(200);
    expect(res.body.application.payment).toMatchObject({ status: 'disputed', note: 'Paid only half' });
  });
});
