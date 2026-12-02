import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEST_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/libratrack_test';

export async function init() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters';
  process.env.MONGODB_URI = TEST_URI;
  process.env.CLIENT_URL = 'http://localhost:5173';

  const mongoose = (await import('mongoose')).default;
  const app = (await import('../app.js')).default;
  await mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 10000 });
  return { app, mongoose };
}

export async function reset(mongoose) {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function seedBase() {
  const User = (await import('../models/User.js')).default;
  const Category = (await import('../models/Category.js')).default;
  const Book = (await import('../models/Book.js')).default;
  const { signToken } = await import('../utils/token.js');

  const admin = await User.create({ name: 'Test Admin', email: 'admin@test.dev', password: 'Admin@12345', role: 'admin' });
  const librarian = await User.create({ name: 'Test Librarian', email: 'lib@test.dev', password: 'Lib@12345', role: 'librarian' });
  const member = await User.create({ name: 'Test Member', email: 'member@test.dev', password: 'Member@12345', role: 'member' });
  const category = await Category.create({ name: 'Fiction', color: '#0d9488' });
  const book = await Book.create({
    title: 'Test Book', author: 'Test Author', isbn: '9780140328721',
    category: category._id, copiesTotal: 2, copiesAvailable: 2, shelf: 'A-1',
  });

  return {
    admin, librarian, member, category, book,
    tokens: {
      admin: signToken(admin),
      librarian: signToken(librarian),
      member: signToken(member),
    },
  };
}

export async function close(mongoose) {
  await mongoose.disconnect();
}

export const authHeader = (token) => ({ Authorization: `Bearer ${token}` });
