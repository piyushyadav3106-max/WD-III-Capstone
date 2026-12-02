import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { authHeader, close, init, reset, seedBase } from './setup.js';

describe('Validation, concurrency and virtual robustness', () => {
  let app;
  let mongoose;
  let base;

  before(async () => { ({ app, mongoose } = await init()); });
  after(async () => { await close(mongoose); });
  beforeEach(async () => { await reset(mongoose); base = await seedBase(); });

  it('exposes loan virtuals in book history and dashboards', async () => {
    const Loan = (await import('../models/Loan.js')).default;
    const borrowed = await request(app).post('/api/loans').set(authHeader(base.tokens.member))
      .send({ bookId: String(base.book._id) });
    assert.equal(borrowed.status, 201);
    const id = borrowed.body.data.loan._id;
    await Loan.updateOne({ _id: id }, { $set: { dueDate: new Date(Date.now() - 2 * 86_400_000) } });

    const history = await request(app).get(`/api/books/${base.book._id}/loans`).set(authHeader(base.tokens.librarian));
    assert.equal(history.status, 200);
    assert.equal(history.body.data.loans[0].effectiveStatus, 'overdue');
    assert.equal(history.body.data.loans[0].isOverdue, true);

    const dashboard = await request(app).get('/api/dashboard').set(authHeader(base.tokens.member));
    assert.equal(dashboard.status, 200);
    const recent = dashboard.body.data.recentLoans.find((loan) => loan._id === id);
    assert.equal(recent.effectiveStatus, 'overdue');
    assert.equal(recent.isOverdue, true);
    assert.ok(recent.daysOverdue >= 2);
  });

  it('validates ObjectId parameters with field-based errors', async () => {
    const response = await request(app).get('/api/users/not-an-id').set(authHeader(base.tokens.admin));
    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.ok(response.body.errors.some((item) => item.field === 'id'));
  });

  it('rejects invalid query filters instead of silently ignoring them', async () => {
    const cases = [
      ['/api/books?minYear=abc', base.tokens.member],
      ['/api/books?category=xyz', base.tokens.member],
      ['/api/loans?userId=bad', base.tokens.admin],
      ['/api/loans?from=not-a-date', base.tokens.admin],
      ['/api/users?role=superuser', base.tokens.admin],
    ];
    for (const [url, token] of cases) {
      const response = await request(app).get(url).set(authHeader(token));
      assert.equal(response.status, 400, `expected 400 for ${url}, got ${response.status}`);
    }
  });

  it('treats an empty isActive query as no filter', async () => {
    const response = await request(app).get('/api/users?isActive=&limit=100').set(authHeader(base.tokens.admin));
    assert.equal(response.status, 200);
    assert.ok(response.body.data.users.some((user) => user.isActive === true));
  });

  it('returns 403 for a disallowed CORS origin', async () => {
    const response = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    assert.equal(response.status, 403);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, 'Origin not allowed by CORS');
  });

  it('creates the singleton settings document atomically', async () => {
    const SystemSetting = (await import('../models/SystemSetting.js')).default;
    const results = await Promise.all([
      request(app).get('/api/settings').set(authHeader(base.tokens.member)),
      request(app).get('/api/settings').set(authHeader(base.tokens.member)),
      request(app).get('/api/settings').set(authHeader(base.tokens.member)),
    ]);
    for (const response of results) assert.equal(response.status, 200);
    assert.equal(await SystemSetting.countDocuments({ key: 'global' }), 1);
  });

  it('exposes real library contact details in catalog highlights', async () => {
    const response = await request(app).get('/api/catalog/highlights');
    assert.equal(response.status, 200);
    assert.equal(typeof response.body.data.library.email, 'string');
    assert.ok(response.body.data.library.email.length > 0);
  });

  it('rejects staff loans to non-member accounts', async () => {
    const response = await request(app).post('/api/loans').set(authHeader(base.tokens.admin))
      .send({ bookId: String(base.book._id), userId: String(base.librarian._id) });
    assert.equal(response.status, 400);
  });

  it('sets issuedBy to null for member self-service borrows', async () => {
    const Loan = (await import('../models/Loan.js')).default;
    const response = await request(app).post('/api/loans').set(authHeader(base.tokens.member))
      .send({ bookId: String(base.book._id) });
    assert.equal(response.status, 201);
    const loan = await Loan.findById(response.body.data.loan._id);
    assert.equal(loan.issuedBy, null);
  });

  it('serialises concurrent duplicate borrows and concurrent returns', async () => {
    const Book = (await import('../models/Book.js')).default;
    const [first, second] = await Promise.all([
      request(app).post('/api/loans').set(authHeader(base.tokens.member)).send({ bookId: String(base.book._id) }),
      request(app).post('/api/loans').set(authHeader(base.tokens.member)).send({ bookId: String(base.book._id) }),
    ]);
    assert.equal([first.status, second.status].sort().join(','), '201,409');
    assert.equal((await Book.findById(base.book._id)).copiesAvailable, 1);

    const id = (first.status === 201 ? first : second).body.data.loan._id;
    const [returnA, returnB] = await Promise.all([
      request(app).patch(`/api/loans/${id}/return`).set(authHeader(base.tokens.librarian)),
      request(app).patch(`/api/loans/${id}/return`).set(authHeader(base.tokens.librarian)),
    ]);
    assert.equal([returnA.status, returnB.status].sort().join(','), '200,400');
    assert.equal((await Book.findById(base.book._id)).copiesAvailable, 2);
  });
});
