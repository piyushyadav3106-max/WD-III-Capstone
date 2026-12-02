import { describe, expect, it } from 'vitest';
import {
  isEmail, isStrongPassword, validateBook, validateCategory, validateLogin, validatePasswordChange,
  validateRegister, validateSettings,
} from './validation.js';

describe('client-side validation', () => {
  it('recognises valid and invalid emails', () => {
    expect(isEmail('reader@example.com')).toBe(true);
    expect(isEmail('reader@invalid')).toBe(false);
  });

  it('enforces password complexity', () => {
    expect(isStrongPassword('short1')).toBe(false);
    expect(isStrongPassword('lettersonly')).toBe(false);
    expect(isStrongPassword('Reader2026')).toBe(true);
  });

  it('reports login errors', () => {
    expect(validateLogin({ email: 'bad', password: '' })).toHaveProperty('email');
    expect(validateLogin({ email: 'bad', password: '' })).toHaveProperty('password');
    expect(validateLogin({ email: 'reader@example.com', password: 'secret' })).toEqual({});
  });

  it('checks registration confirmation and strength', () => {
    const errors = validateRegister({ name: 'A', email: 'reader@example.com', password: 'abcdefgh', confirmPassword: 'different' });
    expect(errors).toHaveProperty('name');
    expect(errors).toHaveProperty('password');
    expect(errors).toHaveProperty('confirmPassword');
  });

  it('checks password change confirmation', () => {
    const errors = validatePasswordChange({ currentPassword: '', newPassword: 'Reader2026', confirmPassword: 'other' });
    expect(errors).toHaveProperty('currentPassword');
    expect(errors).toHaveProperty('confirmPassword');
  });

  it('validates book form fields', () => {
    const valid = { title: 'The Hobbit', author: 'Tolkien', isbn: '9780261103344', category: 'id', copiesTotal: 3 };
    expect(validateBook(valid)).toEqual({});
    expect(validateBook({ ...valid, isbn: '123', copiesTotal: 0 })).toHaveProperty('isbn');
  });

  it('enforces category server-side length limits', () => {
    const valid = { name: 'History', description: 'Historical titles', color: '#0d9488' };
    expect(validateCategory(valid)).toEqual({});
    expect(validateCategory({ ...valid, name: 'x'.repeat(61) })).toHaveProperty('name');
    expect(validateCategory({ ...valid, description: 'y'.repeat(301) })).toHaveProperty('description');
    expect(validateCategory({ ...valid, color: 'not-a-color' })).toHaveProperty('color');
  });

  it('validates library settings against server constraints', () => {
    const valid = {
      libraryName: 'LibraTrack Public Library', address: '12 Knowledge Avenue',
      phone: '+1 555 010 2024', email: 'library@libratrack.demo',
      description: 'A community library', loanPeriodDays: 14,
      maxBooksPerMember: 5, finePerDay: 0.5, maxRenewals: 2,
    };
    expect(validateSettings(valid)).toEqual({});
    expect(validateSettings({ ...valid, loanPeriodDays: 0, maxBooksPerMember: 21, finePerDay: 101, maxRenewals: 6 })).toMatchObject({
      loanPeriodDays: expect.any(String), maxBooksPerMember: expect.any(String),
      finePerDay: expect.any(String), maxRenewals: expect.any(String),
    });
    expect(validateSettings({ ...valid, libraryName: 'A', email: 'bad-email' })).toMatchObject({
      libraryName: expect.any(String), email: expect.any(String),
    });
    expect(validateSettings({ ...valid, loanPeriodDays: '' })).toHaveProperty('loanPeriodDays', 'Loan period is required');
  });
});
