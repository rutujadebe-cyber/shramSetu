const { app, request, connect, close, registerWorker, nextPhone } = require('./setup');

beforeAll(connect);
afterAll(close);

describe('Auth', () => {
  test('registers a worker and never returns the password', async () => {
    const { res } = await registerWorker();
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('worker');
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.workerProfile.skills).toEqual(['mason']);
  });

  test('rejects invalid input with field-level messages', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A', phone: '12345', password: '123', role: 'worker', city: '',
    });
    expect(res.status).toBe(400);
    const fields = res.body.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'phone', 'password', 'city']));
  });

  test('workers must provide a work profile', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'No Profile', phone: nextPhone(), password: 'secret123', role: 'worker', city: 'Pune',
    });
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe('workerProfile');
  });

  test('cannot self-register as admin', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sneaky', phone: nextPhone(), password: 'secret123', role: 'admin', city: 'Pune',
    });
    expect(res.status).toBe(400);
  });

  test('duplicate phone returns 409', async () => {
    const phone = nextPhone();
    await registerWorker({ phone });
    const { res } = await registerWorker({ phone });
    expect(res.status).toBe(409);
  });

  test('login works with correct password and fails with wrong one', async () => {
    const phone = nextPhone();
    await registerWorker({ phone });

    const ok = await request(app).post('/api/auth/login').send({ phone, password: 'secret123' });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeDefined();

    const bad = await request(app).post('/api/auth/login').send({ phone, password: 'wrong' });
    expect(bad.status).toBe(401);
  });

  test('/me requires a valid token', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer junk')).status).toBe(401);

    const { token } = await registerWorker();
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
  });
});
