import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { authHeader, close, init, reset, seedBase } from './setup.js';

describe('Authentication and authorization', () => {
  let app;
  let mongoose;
  let base;

  before(async () => { ({ app, mongoose } = await init()); });
  after(async () => { await close(mongoose); });
  beforeEach(async () => {
    await reset(mongoose);
    base = await seedBase();
  });

  it('registers a new member with a hashed password', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'New Reader', email: 'new@test.dev', password: 'Reader@123', confirmPassword: 'Reader@123',
    });
    assert.equal(response.status, 201);
    assert.equal(response.body.data.user.role, 'member');
    assert.ok(response.body.data.token);
    assert.equal(response.body.data.user.password, undefined);
    const User = (await import('../models/User.js')).default;
    const saved = await User.findOne({ email: 'new@test.dev' }).select('+password');
    assert.notEqual(saved.password, 'Reader@123');
    assert.ok(saved.password.startsWith('$2'));
  });

  it('rejects weak passwords, mismatches and duplicate emails', async () => {
    const weak = await request(app).post('/api/auth/register').send({
      name: 'Weak', email: 'weak@test.dev', password: 'short', confirmPassword: 'short',
    });
    assert.equal(weak.status, 400);
    assert.ok(weak.body.errors.some((error) => error.field === 'password'));

    const mismatch = await request(app).post('/api/auth/register').send({
      name: 'Mismatch', email: 'mismatch@test.dev', password: 'Reader@123', confirmPassword: 'Other@123',
    });
    assert.equal(mismatch.status, 400);

    const duplicate = await request(app).post('/api/auth/register').send({
      name: 'Duplicate', email: 'member@test.dev', password: 'Reader@123', confirmPassword: 'Reader@123',
    });
    assert.equal(duplicate.status, 409);
  });

  it('logs in with correct credentials and rejects wrong ones', async () => {
    const good = await request(app).post('/api/auth/login').send({ email: 'member@test.dev', password: 'Member@12345' });
    assert.equal(good.status, 200);
    assert.equal(good.body.data.user.email, 'member@test.dev');

    const bad = await request(app).post('/api/auth/login').send({ email: 'member@test.dev', password: 'wrong-password' });
    assert.equal(bad.status, 401);
    assert.equal(bad.body.success, false);
  });

  it('blocks unauthenticated requests and member-only API access', async () => {
    const anonymous = await request(app).get('/api/books');
    assert.equal(anonymous.status, 401);

    const forbidden = await request(app).post('/api/books')
      .set(authHeader(base.tokens.member))
      .send({ title: 'Unauthorised', author: 'Nobody', isbn: '9780061120084', category: String(base.category._id), copiesTotal: 1 });
    assert.equal(forbidden.status, 403);
  });

  it('lets admins change roles and enforces the new permission', async () => {
    const promoted = await request(app).put(`/api/users/${base.member._id}`)
      .set(authHeader(base.tokens.admin)).send({ role: 'librarian' });
    assert.equal(promoted.status, 200);

    // The old member token carries tokenVersion 0; the update bumped it to 1.
    const stale = await request(app).get('/api/users').set(authHeader(base.tokens.member));
    assert.equal(stale.status, 401);
  });

  it('invalidates tokens on logout and updates passwords securely', async () => {
    const login = await request(app).post('/api/auth/login').send({ email: 'member@test.dev', password: 'Member@12345' });
    const token = login.body.data.token;
    const logout = await request(app).post('/api/auth/logout').set(authHeader(token));
    assert.equal(logout.status, 200);
    const afterLogout = await request(app).get('/api/auth/me').set(authHeader(token));
    assert.equal(afterLogout.status, 401);

    const relogin = await request(app).post('/api/auth/login').send({ email: 'member@test.dev', password: 'Member@12345' });
    const changed = await request(app).put('/api/users/me/password').set(authHeader(relogin.body.data.token)).send({
      currentPassword: 'Member@12345', newPassword: 'NewPass@123', confirmPassword: 'NewPass@123',
    });
    assert.equal(changed.status, 200);
    const oldLogin = await request(app).post('/api/auth/login').send({ email: 'member@test.dev', password: 'Member@12345' });
    assert.equal(oldLogin.status, 401);
    const newLogin = await request(app).post('/api/auth/login').send({ email: 'member@test.dev', password: 'NewPass@123' });
    assert.equal(newLogin.status, 200);
  });
});
