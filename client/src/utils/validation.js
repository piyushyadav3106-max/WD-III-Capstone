export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

export const isStrongPassword = (value) =>
  String(value || '').length >= 8 && /[A-Za-z]/.test(value) && /[0-9]/.test(value);

export function validateLogin(values) {
  const errors = {};
  if (!isEmail(values.email)) errors.email = 'Enter a valid email address';
  if (!values.password) errors.password = 'Password is required';
  return errors;
}

export function validateRegister(values) {
  const errors = validateLogin(values);
  if (String(values.name || '').trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!isStrongPassword(values.password)) errors.password = 'Use at least 8 characters with a letter and a number';
  if (values.confirmPassword !== values.password) errors.confirmPassword = 'Passwords do not match';
  return errors;
}

export function validateProfile(values) {
  const errors = {};
  if (String(values.name || '').trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (String(values.phone || '').length > 20) errors.phone = 'Phone number is too long';
  return errors;
}

export function validatePasswordChange(values) {
  const errors = {};
  if (!values.currentPassword) errors.currentPassword = 'Current password is required';
  if (!isStrongPassword(values.newPassword)) errors.newPassword = 'Use at least 8 characters with a letter and a number';
  if (values.newPassword && values.confirmPassword !== values.newPassword) errors.confirmPassword = 'Passwords do not match';
  return errors;
}

export function validateBook(values) {
  const errors = {};
  if (String(values.title || '').trim().length < 2) errors.title = 'Title must be at least 2 characters';
  if (String(values.author || '').trim().length < 2) errors.author = 'Author is required';
  if (!/^(97[89])?[0-9]{9}[0-9Xx]$/.test(String(values.isbn || '').trim())) errors.isbn = 'Enter a valid 10 or 13 digit ISBN';
  if (!values.category) errors.category = 'Choose a category';
  const copies = Number(values.copiesTotal);
  if (!Number.isInteger(copies) || copies < 1 || copies > 1000) errors.copiesTotal = 'Copies must be between 1 and 1000';
  if (values.publishedYear && (Number(values.publishedYear) < 1450 || Number(values.publishedYear) > 2100)) {
    errors.publishedYear = 'Enter a realistic publication year';
  }
  return errors;
}

export function validateCategory(values) {
  const errors = {};
  const name = String(values.name || '').trim();
  if (name.length < 2) errors.name = 'Name must be at least 2 characters';
  if (name.length > 60) errors.name = 'Name must be 60 characters or fewer';
  if (String(values.description || '').trim().length > 300) errors.description = 'Description must be 300 characters or fewer';
  if (values.color && !/^#[0-9a-fA-F]{6}$/.test(values.color)) errors.color = 'Choose a valid hex color';
  return errors;
}

export function validateSettings(values) {
  const errors = {};
  const libraryName = String(values.libraryName || '').trim();
  if (libraryName.length < 2 || libraryName.length > 100) errors.libraryName = 'Library name must be 2–100 characters';
  if (String(values.address || '').trim().length > 200) errors.address = 'Address is too long';
  if (String(values.phone || '').trim().length > 40) errors.phone = 'Phone is too long';
  if (values.email && !isEmail(values.email)) errors.email = 'Enter a valid contact email';
  if (String(values.description || '').trim().length > 300) errors.description = 'Description is too long';

  const numeric = (field, min, max, integer, label) => {
    if (values[field] === '' || values[field] === null || values[field] === undefined) {
      errors[field] = `${label} is required`;
      return;
    }
    const value = Number(values[field]);
    if (Number.isNaN(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
      errors[field] = `${label} must be ${integer ? 'a whole number ' : ''}between ${min} and ${max}`;
    }
  };

  numeric('loanPeriodDays', 1, 90, true, 'Loan period');
  numeric('maxBooksPerMember', 1, 20, true, 'Borrowing limit');
  numeric('finePerDay', 0, 100, false, 'Fine per day');
  numeric('maxRenewals', 0, 5, true, 'Renewal limit');
  return errors;
}

export function firstError(errors) {
  const values = Object.values(errors || {});
  return values[0] || '';
}
