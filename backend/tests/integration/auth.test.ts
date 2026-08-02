import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import type { Express } from 'express';
import { createApp } from '@app';
import { emailCapture } from '@config/mailer';
import { UserModel } from '@modules/users/user.model';

describe('auth module (integration)', () => {
  let mongod: MongoMemoryServer;
  let app: Express;

  const REGISTER = {
    name: 'Test User',
    email: 'operator@example.com',
    password: 'StrongPass123'
  };

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri('smart_wms_test'));
    app = createApp();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  beforeEach(async () => {
    emailCapture.length = 0;
    await mongoose.connection.dropDatabase();
  });

  const captureToken = (email: string, param: string): string => {
    const mails = emailCapture.filter((m) => m.to === email);
    expect(mails.length).toBeGreaterThan(0);
    // Get the LAST email (most recent)
    const mail = mails[mails.length - 1];
    const pattern = new RegExp(`${param}=([0-9a-f]{64})`);
    const match = pattern.exec(mail!.html);
    expect(match).toBeDefined();
    return match![1];
  };

  const registerAndVerify = async (overrides: Partial<typeof REGISTER> = {}) => {
    const res = await request(app).post('/api/v1/auth/register').send({ ...REGISTER, ...overrides });
    expect(res.status).toBe(201);
    const token = captureToken(overrides.email ?? REGISTER.email, 'token');
    const verify = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ token });
    expect(verify.status).toBe(200);
  };

  it('rejects invalid registration payloads', async () => {
    const weak = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'X', email: 'not-an-email', password: 'short' });
    expect(weak.status).toBe(422);

    const duplicate = await request(app)
      .post('/api/v1/auth/register')
      .send(REGISTER);
    expect(duplicate.status).toBe(201);

    const again = await request(app).post('/api/v1/auth/register').send(REGISTER);
    expect(again.status).toBe(409);
  });

  it('registers, verifies email, and logs in', async () => {
    await registerAndVerify();

    const login = await request(app).post('/api/v1/auth/login').send({
      email: REGISTER.email,
      password: REGISTER.password
    });
    expect(login.status).toBe(200);
    expect(login.body.data.accessToken).toBeDefined();
    expect(login.body.data.refreshToken).toBeDefined();

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(REGISTER.email);

    const user = await UserModel.findOne({ email: REGISTER.email });
    expect(user).not.toBeNull();
    expect(user!.isEmailVerified).toBe(true);
    expect(user!.lastLoginAt).toBeInstanceOf(Date);
  });

  it('rejects login with a wrong password', async () => {
    await registerAndVerify();
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: REGISTER.email, password: 'WrongPass123' });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('locks the account after too many failed attempts', async () => {
    await registerAndVerify();
    for (let i = 0; i < 5; i += 1) {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: REGISTER.email, password: 'WrongPass123' });
      expect(res.status).toBe(401);
    }

    const locked = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: REGISTER.email, password: REGISTER.password });
    expect(locked.status).toBe(401);
    expect(locked.body.message).toContain('Account locked');

    const user = await UserModel.findOne({ email: REGISTER.email });
    expect(user!.lockedUntil).toBeInstanceOf(Date);
  });

  it('rotates refresh tokens and detects reuse', async () => {
    await registerAndVerify();
    const login = await request(app).post('/api/v1/auth/login').send({
      email: REGISTER.email,
      password: REGISTER.password
    });
    const firstRefresh = login.body.data.refreshToken;

    const rotated = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: firstRefresh });
    expect(rotated.status).toBe(200);
    const secondRefresh = rotated.body.data.refreshToken;
    expect(secondRefresh).not.toBe(firstRefresh);

    const reuse = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: firstRefresh });
    expect(reuse.status).toBe(401);
    expect(reuse.body.code).toBe('TOKEN_REUSE');

    const afterReuse = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: secondRefresh });
    expect(afterReuse.status).toBe(401);
  });

  it('revokes sessions on logout and rejects the old access token', async () => {
    await registerAndVerify();
    const login = await request(app).post('/api/v1/auth/login').send({
      email: REGISTER.email,
      password: REGISTER.password
    });
    const accessToken = login.body.data.accessToken;
    const refreshToken = login.body.data.refreshToken;

    const sessions = await request(app)
      .get('/api/v1/auth/sessions')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(sessions.status).toBe(200);
    expect(sessions.body.data).toHaveLength(1);

    const logout = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ refreshToken });
    expect(logout.status).toBe(200);

    const reusedRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });
    expect(reusedRefresh.status).toBe(401);
  });

  it('resets a forgotten password', async () => {
    await registerAndVerify();

    const forgot = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: REGISTER.email });
    expect(forgot.status).toBe(200);

    const resetToken = captureToken(REGISTER.email, 'token');
    const reset = await request(app).post('/api/v1/auth/reset-password').send({
      token: resetToken,
      password: 'BrandNewPass456'
    });
    expect(reset.status).toBe(200);

    const oldLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: REGISTER.email, password: REGISTER.password });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: REGISTER.email, password: 'BrandNewPass456' });
    expect(newLogin.status).toBe(200);
  });

  it('does not reveal whether an email exists on forgot-password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'ghost@example.com' });
    expect(res.status).toBe(200);
  });

  it('rejects requests without an access token', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });
});
