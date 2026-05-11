const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Trip = require('../../src/models/Trip');

let accessToken;
let userId;
let tripId;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/plan2go_test');

  // Create and login test user
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Trip Tester',
      email: `trip_${Date.now()}@test.plan2go.com`,
      password: 'Test@1234',
    });

  accessToken = res.body.accessToken;
  userId = res.body.data._id;
});

afterAll(async () => {
  await Trip.deleteMany({ userId });
  await User.findByIdAndDelete(userId);
  await mongoose.connection.close();
});

describe('Trips API', () => {
  // ── Create Trip ────────────────────────────────────────────────────────────
  describe('POST /api/trips', () => {
    it('should create a new trip', async () => {
      const res = await request(app)
        .post('/api/trips')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Paris Adventure',
          startDate: '2026-07-01',
          endDate: '2026-07-05',
          totalBudget: 1500,
          currency: 'USD',
          destinations: ['Paris', 'Versailles'],
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe('Paris Adventure');
      expect(res.body.data.days).toHaveLength(5); // 5-day trip auto-generates 5 days
      tripId = res.body.data._id;
    });

    it('should reject trip without title', async () => {
      await request(app)
        .post('/api/trips')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ startDate: '2026-07-01', endDate: '2026-07-03' })
        .expect(400);
    });

    it('should require authentication', async () => {
      await request(app).post('/api/trips').send({ title: 'No Auth' }).expect(401);
    });
  });

  // ── Get Trips ──────────────────────────────────────────────────────────────
  describe('GET /api/trips', () => {
    it('should return paginated list of user trips', async () => {
      const res = await request(app)
        .get('/api/trips')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.trips)).toBe(true);
      expect(res.body.total).toBeGreaterThan(0);
    });

    it('should support search query', async () => {
      const res = await request(app)
        .get('/api/trips?search=Paris')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.trips.every(t => t.title.toLowerCase().includes('paris'))).toBe(true);
    });
  });

  // ── Get Single Trip ────────────────────────────────────────────────────────
  describe('GET /api/trips/:id', () => {
    it('should return a trip by ID', async () => {
      const res = await request(app)
        .get(`/api/trips/${tripId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.data._id).toBe(tripId);
      expect(res.body.data.title).toBe('Paris Adventure');
    });

    it('should return 404 for non-existent trip', async () => {
      await request(app)
        .get(`/api/trips/${new mongoose.Types.ObjectId()}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });
  });

  // ── Add Stop ───────────────────────────────────────────────────────────────
  describe('POST /api/trips/:id/days/:dayIndex/stops', () => {
    it('should add a stop to day 0', async () => {
      const res = await request(app)
        .post(`/api/trips/${tripId}/days/0/stops`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Eiffel Tower',
          location: 'Paris, France',
          transportMode: 'walking',
          durationHours: 2,
          notes: 'Get tickets in advance',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      const day0 = res.body.data.days.find(d => d.dayIndex === 0);
      expect(day0.stops).toHaveLength(1);
      expect(day0.stops[0].name).toBe('Eiffel Tower');
    });
  });

  // ── Update Trip ────────────────────────────────────────────────────────────
  describe('PUT /api/trips/:id', () => {
    it('should update trip title', async () => {
      const res = await request(app)
        .put(`/api/trips/${tripId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'Paris & Versailles Adventure' })
        .expect(200);

      expect(res.body.data.title).toBe('Paris & Versailles Adventure');
    });
  });

  // ── Share Trip ─────────────────────────────────────────────────────────────
  describe('POST /api/trips/:id/share', () => {
    it('should generate a public share link', async () => {
      const res = await request(app)
        .post(`/api/trips/${tripId}/share`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.shareUrl).toContain('/trips/shared/');
      expect(res.body.token).toBeDefined();
    });
  });

  // ── Delete Trip ────────────────────────────────────────────────────────────
  describe('DELETE /api/trips/:id', () => {
    it('should delete the trip', async () => {
      // First create a throwaway trip
      const create = await request(app)
        .post('/api/trips')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'Delete Me', startDate: '2026-08-01', endDate: '2026-08-02' });

      const delId = create.body.data._id;

      await request(app)
        .delete(`/api/trips/${delId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      // Confirm gone
      await request(app)
        .get(`/api/trips/${delId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });
  });
});
