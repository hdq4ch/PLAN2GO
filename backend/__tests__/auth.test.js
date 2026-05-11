const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');

// Use in-memory test DB
beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/plan2go_test');
});

afterAll(async () => {
  await User.deleteMany({ email: /@test\.plan2go\.com$/ });
  await mongoose.connection.close();
});

describe('Auth API', () => {
  const testUser = {
    name: 'Test Traveler',
    email: `traveler_${Date.now()}@test.plan2go.com`,
    password: 'Test@1234',
  };
  let accessToken;
  let refreshToken;

  // ── Register ───────────────────────────────────────────────────────────────
  describe('POST /api/auth/register', () => {
    it('should register a new user and return access token', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send(testUser)
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.data.email).toBe(testUser.email);
      expect(res.body.data.role).toBe('traveler');
      expect(res.headers['set-cookie']).toBeDefined();

      accessToken = res.body.accessToken;
    });

    it('should reject duplicate email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send(testUser)
        .expect(409);

      expect(res.body.success).toBe(false);
    });

    it('should validate required fields', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'nope@example.com' })
        .expect(400);

      expect(res.body.success).toBe(false);
    });
  });

  // ── Login ──────────────────────────────────────────────────────────────────
  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: testUser.email, password: testUser.password })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.accessToken).toBeDefined();
      accessToken = res.body.accessToken;

      // Extract refresh token from cookie
      const cookie = res.headers['set-cookie']?.[0] || '';
      refreshToken = cookie.split('refreshToken=')[1]?.split(';')[0];
    });

    it('should reject wrong password', async () => {
      await request(app)
        .post('/api/auth/login')
        .send({ email: testUser.email, password: 'WrongPass!' })
        .expect(401);
    });

    it('should reject unknown email', async () => {
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@plan2go.com', password: 'Test@1234' })
        .expect(401);
    });
  });

  // ── Get Me ─────────────────────────────────────────────────────────────────
  describe('GET /api/auth/me', () => {
    it('should return current user with valid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.data.email).toBe(testUser.email);
    });

    it('should reject request without token', async () => {
      await request(app).get('/api/auth/me').expect(401);
    });

    it('should reject invalid token', async () => {
      await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.here')
        .expect(401);
    });
  });

  // ── Logout ─────────────────────────────────────────────────────────────────
  describe('POST /api/auth/logout', () => {
    it('should logout successfully', async () => {
      const res = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.headers['set-cookie']).toBeDefined();
    });
  });
});
