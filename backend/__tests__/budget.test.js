const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Trip = require('../../src/models/Trip');
const Budget = require('../../src/models/Budget');

let accessToken;
let userId;
let tripId;
let expenseId;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/plan2go_test');

  // Register user
  const regRes = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Budget Tester',
      email: `budget_${Date.now()}@test.plan2go.com`,
      password: 'Test@1234',
    });
  accessToken = regRes.body.accessToken;
  userId = regRes.body.data._id;

  // Create a trip
  const tripRes = await request(app)
    .post('/api/trips')
    .set('Authorization', `Bearer ${accessToken}`)
    .send({
      title: 'Budget Test Trip',
      startDate: '2026-09-01',
      endDate: '2026-09-03',
      totalBudget: 500,
    });
  tripId = tripRes.body.data._id;
});

afterAll(async () => {
  await Budget.deleteMany({ userId });
  await Trip.deleteMany({ userId });
  await User.findByIdAndDelete(userId);
  await mongoose.connection.close();
});

describe('Budget API', () => {
  // ── Add Expense ────────────────────────────────────────────────────────────
  describe('POST /api/budget/:tripId', () => {
    it('should add a lodging expense', async () => {
      const res = await request(app)
        .post(`/api/budget/${tripId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          category: 'lodging',
          amount: 120,
          currency: 'USD',
          date: '2026-09-01',
          dayIndex: 0,
          note: 'Hotel Ibis Paris',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.category).toBe('lodging');
      expenseId = res.body.data._id;
    });

    it('should add a food expense', async () => {
      await request(app)
        .post(`/api/budget/${tripId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ category: 'food', amount: 40, currency: 'USD', date: '2026-09-01', dayIndex: 0 })
        .expect(201);
    });

    it('should reject invalid category', async () => {
      await request(app)
        .post(`/api/budget/${tripId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ category: 'vacation', amount: 50, date: '2026-09-01' })
        .expect(400);
    });

    it('should reject negative amount', async () => {
      await request(app)
        .post(`/api/budget/${tripId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ category: 'food', amount: -10, date: '2026-09-01' })
        .expect(400);
    });
  });

  // ── Get Summary ────────────────────────────────────────────────────────────
  describe('GET /api/budget/:tripId/summary', () => {
    it('should return complete budget summary', async () => {
      const res = await request(app)
        .get(`/api/budget/${tripId}/summary`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.data.tripBudget).toBe(500);
      expect(res.body.data.totalSpent).toBeGreaterThan(0);
      expect(res.body.data.byCategory).toBeDefined();
      expect(res.body.data.dailyBreakdown).toBeDefined();
      expect(res.body.data.percentUsed).toBeDefined();
    });
  });

  // ── Category Breakdown ─────────────────────────────────────────────────────
  describe('GET /api/budget/:tripId/categories', () => {
    it('should return category totals', async () => {
      const res = await request(app)
        .get(`/api/budget/${tripId}/categories`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body.data)).toBe(true);
      const lodgingCat = res.body.data.find(c => c.category === 'lodging');
      expect(lodgingCat).toBeDefined();
      expect(lodgingCat.total).toBe(120);
    });
  });

  // ── Delete Expense ─────────────────────────────────────────────────────────
  describe('DELETE /api/budget/expense/:expenseId', () => {
    it('should delete an expense', async () => {
      await request(app)
        .delete(`/api/budget/expense/${expenseId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
    });

    it('should return 404 for non-existent expense', async () => {
      await request(app)
        .delete(`/api/budget/expense/${new mongoose.Types.ObjectId()}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });
  });
});
