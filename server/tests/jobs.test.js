const {
  app, request, connect, close, registerWorker, registerEmployer, createJob,
} = require('./setup');

beforeAll(connect);
afterAll(close);

describe('Jobs', () => {
  test('employer can post a job; worker cannot', async () => {
    const emp = await registerEmployer();
    const res = await createJob(emp.token);
    expect(res.status).toBe(201);
    expect(res.body.job.status).toBe('open');

    const worker = await registerWorker();
    expect((await createJob(worker.token)).status).toBe(403);
  });

  test('validates job fields and rejects past start dates', async () => {
    const emp = await registerEmployer();
    const res = await createJob(emp.token, { wagePerDay: 10, skill: 'astronaut', startDate: '2020-01-01' });
    expect(res.status).toBe(400);
    const fields = res.body.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['wagePerDay', 'skill']));

    const past = await createJob(emp.token, { startDate: '2020-01-01' });
    expect(past.status).toBe(400);
    expect(past.body.details[0].field).toBe('startDate');
  });

  test('public listing filters by skill and city', async () => {
    const emp = await registerEmployer();
    await createJob(emp.token, { skill: 'plumber', city: 'Nagpur' });
    await createJob(emp.token, { skill: 'painter', city: 'Nagpur' });

    const res = await request(app).get('/api/jobs?skill=plumber&city=nag');
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].skill).toBe('plumber');
  });

  test('city search treats regex characters literally', async () => {
    const res = await request(app).get('/api/jobs?city=(.*');
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(0);
  });

  test('only the owner can edit or close a job', async () => {
    const owner = await registerEmployer();
    const other = await registerEmployer();
    const { body } = await createJob(owner.token);
    const id = body.job._id;

    const denied = await request(app).patch(`/api/jobs/${id}/close`).set('Authorization', `Bearer ${other.token}`);
    expect(denied.status).toBe(403);

    const closed = await request(app).patch(`/api/jobs/${id}/close`).set('Authorization', `Bearer ${owner.token}`);
    expect(closed.status).toBe(200);
    expect(closed.body.job.status).toBe('closed');
  });

  test('bad ids give 400 and unknown ids give 404', async () => {
    expect((await request(app).get('/api/jobs/not-an-id')).status).toBe(400);
    expect((await request(app).get('/api/jobs/64b000000000000000000000')).status).toBe(404);
  });
});
