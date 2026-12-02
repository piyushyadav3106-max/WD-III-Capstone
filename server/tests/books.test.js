import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { authHeader, close, init, reset, seedBase } from './setup.js';

describe('Catalog CRUD and validation', () => {
  let app;
  let mongoose;
  let base;

  before(async () => { ({ app, mongoose } = await init()); });
  after(async () => { await close(mongoose); });
  beforeEach(async () => { await reset(mongoose); base = await seedBase(); });

  const validBook = {
    title: 'Clean Code', author: 'Robert Martin', isbn: '9780132350884',
    category: '', copiesTotal: 3, shelf: 'T-01',
  };

  it('lists, searches, filters, sorts and paginates books', async () => {
    const list = await request(app).get('/api/books?limit=1&sortBy=title&order=asc').set(authHeader(base.tokens.member));
    assert.equal(list.status, 200);
    assert.equal(list.body.data.books.length, 1);
    assert.equal(list.body.meta.total, 1);

    const search = await request(app).get('/api/books?q=test').set(authHeader(base.tokens.member));
    assert.equal(search.body.data.books.length, 1);

    const noMatch = await request(app).get('/api/books?q=missing-title').set(authHeader(base.tokens.member));
    assert.equal(noMatch.body.data.books.length, 0);
  });

  it('creates, updates and deletes a book as a librarian', async () => {
    const created = await request(app).post('/api/books').set(authHeader(base.tokens.librarian))
      .send({ ...validBook, category: String(base.category._id) });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.book.copiesAvailable, 3);
    const id = created.body.data.book._id;

    const updated = await request(app).put(`/api/books/${id}`).set(authHeader(base.tokens.admin))
      .send({ title: 'Clean Code (Updated)', copiesTotal: 5 });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.book.copiesTotal, 5);

    const removed = await request(app).delete(`/api/books/${id}`).set(authHeader(base.tokens.librarian));
    assert.equal(removed.status, 200);
    const missing = await request(app).get(`/api/books/${id}`).set(authHeader(base.tokens.librarian));
    assert.equal(missing.status, 404);
  });

  it('rejects invalid input and duplicate ISBNs', async () => {
    const invalid = await request(app).post('/api/books').set(authHeader(base.tokens.librarian))
      .send({ ...validBook, isbn: 'bad', copiesTotal: 0, category: String(base.category._id) });
    assert.equal(invalid.status, 400);
    assert.ok(invalid.body.errors.length >= 2);

    const duplicate = await request(app).post('/api/books').set(authHeader(base.tokens.librarian))
      .send({ ...validBook, isbn: base.book.isbn, category: String(base.category._id) });
    assert.equal(duplicate.status, 409);
  });

  it('performs category CRUD and blocks deletion while books exist', async () => {
    const blocked = await request(app).delete(`/api/categories/${base.category._id}`).set(authHeader(base.tokens.admin));
    assert.equal(blocked.status, 409);

    const created = await request(app).post('/api/categories').set(authHeader(base.tokens.admin))
      .send({ name: 'History', description: 'Historical titles', color: '#b45309' });
    assert.equal(created.status, 201);
    const id = created.body.data.category._id;
    const updated = await request(app).put(`/api/categories/${id}`).set(authHeader(base.tokens.admin)).send({ name: 'World History' });
    assert.equal(updated.status, 200);
    const removed = await request(app).delete(`/api/categories/${id}`).set(authHeader(base.tokens.admin));
    assert.equal(removed.status, 200);
  });
});
