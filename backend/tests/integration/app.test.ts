import request from 'supertest';
import { createApp } from '@app';

describe('app bootstrapping', () => {
  const app = createApp();

  it('returns service metadata on root', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ service: 'SmartWMS', status: 'running' });
  });

  it('serves swagger documentation', async () => {
    const res = await request(app).get('/api-docs/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('swagger-ui');
  });

  it('serves liveness probe', async () => {
    const res = await request(app).get('/api/v1/health/live');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ status: 'alive', uptime: expect.any(Number) });
  });

  it('returns 404 for unknown routes with structured error body', async () => {
    const res = await request(app).get('/api/v1/nonexistent');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      success: false,
      statusCode: 404,
      method: 'GET'
    });
  });

  it('rejects prototype pollution attempts in body', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"__proto__":{"polluted":true}}');
    expect(res.status).toBe(400);
  });
});
