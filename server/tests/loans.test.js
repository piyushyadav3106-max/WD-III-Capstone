import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { authHeader, close, init, reset, seedBase } from './setup.js';

describe('Loan workflow', () => {
  let app;
  let mongoose;
  let base;

  before(async () => { ({ app, mongoose } = await init()); });
  after(async () => { await close(mongoose); });
  beforeEach(async () => { await reset(mongoose); base = await seedBase(); });

  const borrow = (token, bookId = base.book._id, extra = {}) =>
    request(app).post('/api/loans').set(authHeader(token)).send({ bookId: String(bookId), ...extra });

  it('borrows a book, decrements copies and creates a notification', async () => {
    const response = await borrow(base.tokens.member);
    assert.equal(response.status, 201);
    assert.equal(response.body.data.loan.status, 'active');
    const Book = (await import('../models/Book.js')).default;
    const Notification = (await import('../models/Notification.js')).default;
    assert.equal((await Book.findById(base.book._id)).copiesAvailable, 1);
    assert.ok(await Notification.countDocuments({ user: base.member._id }));
  });

  it('prevents duplicate active loans and borrowing unavailable copies', async () => {
    const User = (await import('../models/User.js')).default;
    const second = await User.create({ name: 'Second Member', email: 'second@test.dev', password: 'Second@1234', role: 'member' });
    const third = await User.create({ name: 'Third Member', email: 'third@test.dev', password: 'Third@1234', role: 'member' });

    const first = await borrow(base.tokens.member);
    assert.equal(first.status, 201);
    const duplicate = await borrow(base.tokens.member);
    assert.equal(duplicate.status, 409);

    // Staff borrow on behalf of a member; both copies are now taken.
    const other = await borrow(base.tokens.librarian, base.book._id, { userId: String(second._id) });
    assert.equal(other.status, 201);
    const exhausted = await borrow(base.tokens.admin, base.book._id, { userId: String(third._id) });
    assert.equal(exhausted.status, 409);
  });

  it('renews and returns a loan with a fine for overdue books', async () => {
    const Loan = (await import('../models/Loan.js')).default;
    const borrowed = await borrow(base.tokens.member);
    const id = borrowed.body.data.loan._id;

    const renewed = await request(app).patch(`/api/loans/${id}/renew`).set(authHeader(base.tokens.member));
    assert.equal(renewed.status, 200);
    assert.equal(renewed.body.data.loan.renewals, 1);

    await Loan.updateOne({ _id: id }, {
      $set: {
        issuedAt: new Date(Date.now() - 20 * 86_400_000),
        dueDate: new Date(Date.now() - 3 * 86_400_000 + 3_600_000),
      },
    });
    const returned = await request(app).patch(`/api/loans/${id}/return`).set(authHeader(base.tokens.librarian)).send({ notes: 'Returned at desk' });
    assert.equal(returned.status, 200);
    assert.equal(returned.body.data.loan.status, 'returned');
    assert.equal(returned.body.data.loan.fineAmount, 1.5);

    const Book = (await import('../models/Book.js')).default;
    assert.equal((await Book.findById(base.book._id)).copiesAvailable, 2);
  });

  it('restricts loan visibility and returns to the right roles', async () => {
    const borrowed = await borrow(base.tokens.member);
    const id = borrowed.body.data.loan._id;
    const forbiddenReturn = await request(app).patch(`/api/loans/${id}/return`).set(authHeader(base.tokens.member));
    assert.equal(forbiddenReturn.status, 403);

    const secondMember = await request(app).post('/api/auth/register').send({
      name: 'Other Member', email: 'other@test.dev', password: 'Other@1234', confirmPassword: 'Other@1234',
    });
    const otherToken = secondMember.body.data.token;
    const forbiddenView = await request(app).get(`/api/loans/${id}`).set(authHeader(otherToken));
    assert.equal(forbiddenView.status, 403);

    const ownList = await request(app).get('/api/loans').set(authHeader(base.tokens.member));
    assert.equal(ownList.body.data.loans.length, 1);
    const staffList = await request(app).get('/api/loans').set(authHeader(base.tokens.admin));
    assert.equal(staffList.body.data.loans.length, 1);
  });

  it('exposes role-aware dashboard data from the database', async () => {
    await borrow(base.tokens.member);
    const member = await request(app).get('/api/dashboard').set(authHeader(base.tokens.member));
    assert.equal(member.status, 200);
    assert.equal(member.body.data.role, 'member');
    assert.equal(member.body.data.stats.activeLoans, 1);
    assert.equal(member.body.data.recommendations.length, 1);

    const admin = await request(app).get('/api/dashboard').set(authHeader(base.tokens.admin));
    assert.equal(admin.body.data.role, 'admin');
    assert.equal(admin.body.data.stats.totalTitles, 1);
    assert.equal(admin.body.data.stats.activeLoans, 1);
    assert.equal(admin.body.data.borrowTrend.length, 7);
  });
});
