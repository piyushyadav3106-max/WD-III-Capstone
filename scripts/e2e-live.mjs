const BASE = 'http://localhost:5000/api';
const stamp = Date.now();
const results = [];
let failures = 0;

function assert(condition, message) {
  if (!condition) throw new Error(`ASSERT: ${message}`);
}

function makeIsbn13(prefix12) {
  const sum = [...prefix12].reduce((total, digit, index) => total + Number(digit) * (index % 2 ? 3 : 1), 0);
  return `${prefix12}${(10 - (sum % 10)) % 10}`;
}

async function req(method, path, { body, token, expect } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null;
  try { json = await response.json(); } catch { /* non-JSON response */ }
  const expected = expect ?? (response.status >= 200 && response.status < 300);
  const pass = response.status === expected;
  if (!pass) failures += 1;
  results.push(`${pass ? 'PASS' : 'FAIL'} ${method} ${path} -> ${response.status} (expected ${expected})`);
  if (!pass) {
    console.error(JSON.stringify({ method, path, status: response.status, body: json }, null, 2));
    throw new Error(`Request failed: ${method} ${path}`);
  }
  return json;
}

async function main() {
  await req('GET', '/health', { expect: 200 });
  const highlights = await req('GET', '/catalog/highlights', { expect: 200 });
  assert(typeof highlights.data.library.email === 'string', 'highlights expose configured library email');

  const admin = await req('POST', '/auth/login', {
    body: { email: 'admin@libratrack.demo', password: 'Admin@12345' }, expect: 200,
  });
  const member = await req('POST', '/auth/login', {
    body: { email: 'member@libratrack.demo', password: 'Member@12345' }, expect: 200,
  });
  const adminToken = admin.data.token;
  const memberToken = member.data.token;

  await req('POST', '/auth/login', {
    body: { email: 'admin@libratrack.demo', password: 'WrongPassword123' }, expect: 401,
  });
  await req('GET', '/books', { expect: 401 });

  const email = `audit.${stamp}@example.com`;
  const password = 'AuditPass123';
  const registered = await req('POST', '/auth/register', {
    body: { name: 'Audit Reader', email, password, confirmPassword: password }, expect: 201,
  });
  const userId = registered.data.user._id;
  let userToken = registered.data.token;
  assert(registered.data.user.role === 'member', 'registration forces member role');
  assert(!('password' in registered.data.user), 'password is not returned');

  await req('POST', '/auth/register', {
    body: { name: 'Audit Reader', email, password, confirmPassword: password }, expect: 409,
  });
  await req('POST', '/auth/register', {
    body: { name: 'A', email: `weak.${stamp}@example.com`, password: 'weak', confirmPassword: 'weak' }, expect: 400,
  });

  await req('GET', '/auth/me', { token: userToken, expect: 200 });
  await req('GET', `/auth/check-email?email=${encodeURIComponent(email)}`, { token: userToken, expect: 200 });
  await req('PUT', '/users/me', { token: userToken, body: { name: 'Audit Reader Updated' }, expect: 200 });

  await req('POST', '/books', { token: userToken, body: { title: 'No permission' }, expect: 403 });
  await req('GET', '/users', { token: userToken, expect: 403 });
  await req('GET', '/activity', { token: userToken, expect: 403 });
  await req('PUT', '/settings', { token: memberToken, body: { loanPeriodDays: 99 }, expect: 403 });

  // Remove temporary records left by an earlier interrupted audit run.
  const staleBooks = await req('GET', '/books?q=Audit%20Book&limit=100', { token: adminToken, expect: 200 });
  for (const item of staleBooks.data.books) {
    try { await req('DELETE', `/books/${item._id}`, { token: adminToken, expect: 200 }); }
    catch { /* book may have an active loan from an interrupted run */ }
  }
  const staleCategories = await req('GET', '/categories', { token: adminToken, expect: 200 });
  for (const item of staleCategories.data.categories) {
    if (/^Audit Category \d+$/.test(item.name)) {
      try { await req('DELETE', `/categories/${item._id}`, { token: adminToken, expect: 200 }); }
      catch { /* category may still contain a book from an interrupted run */ }
    }
  }
  const staleUsers = await req('GET', '/users?q=audit&limit=100', { token: adminToken, expect: 200 });
  for (const item of staleUsers.data.users) {
    if (/^audit\.\d+@example\.com$/.test(item.email) && item._id !== userId) {
      try { await req('DELETE', `/users/${item._id}`, { token: adminToken, expect: 200 }); }
      catch { /* user may have an active loan from an interrupted run */ }
    }
  }

  const category = await req('POST', '/categories', {
    token: adminToken,
    body: { name: `Audit Category ${stamp}`, description: 'Temporary audit category', color: '#2563eb' },
    expect: 201,
  });
  const categoryId = category.data.category._id;

  const book = await req('POST', '/books', {
    token: adminToken,
    body: {
      title: `Audit Book ${stamp}`,
      author: 'QA Team',
      isbn: makeIsbn13(`978${String(stamp).slice(-9)}`),
      category: categoryId,
      description: 'Temporary book used by the capstone audit.',
      publisher: 'Audit Press',
      publishedYear: 2024,
      shelf: 'QA-01',
      copiesTotal: 2,
      coverColor: '#0f766e',
    },
    expect: 201,
  });
  const bookId = book.data.book._id;
  assert(book.data.book.copiesAvailable === 2, 'new book copiesAvailable equals copiesTotal');

  const listed = await req('GET', `/books?q=${encodeURIComponent('Audit Book')}&available=true&page=1&limit=5&sortBy=title&order=asc`, { token: userToken, expect: 200 });
  assert(Array.isArray(listed.data.books), 'book list returns an array');
  assert(listed.meta && typeof listed.meta.total === 'number', 'book list includes pagination meta');

  await req('GET', `/books/${bookId}`, { token: userToken, expect: 200 });
  await req('GET', '/books/not-an-object-id', { token: userToken, expect: 400 });

  const loan = await req('POST', '/loans', { token: userToken, body: { bookId }, expect: 201 });
  const loanId = loan.data.loan._id;
  await req('POST', '/loans', { token: userToken, body: { bookId }, expect: 409 });

  const loans = await req('GET', '/loans?status=active&page=1&limit=10', { token: userToken, expect: 200 });
  assert(loans.data.loans.some((item) => item._id === loanId), 'active loan appears in own loan list');

  await req('PATCH', `/loans/${loanId}/renew`, { token: userToken, expect: 200 });
  await req('PATCH', `/loans/${loanId}/return`, { token: userToken, expect: 403 });
  await req('PATCH', `/loans/${loanId}/return`, { token: adminToken, body: { notes: 'Returned after audit' }, expect: 200 });

  const notifications = await req('GET', '/notifications?page=1&limit=20', { token: userToken, expect: 200 });
  assert(notifications.data.notifications.length > 0, 'borrow creates a notification');
  const notificationId = notifications.data.notifications[0]._id;
  await req('PATCH', `/notifications/${notificationId}/read`, { token: userToken, expect: 200 });
  await req('PATCH', '/notifications/read-all', { token: userToken, expect: 200 });
  await req('DELETE', `/notifications/${notificationId}`, { token: userToken, expect: 200 });

  const memberDashboard = await req('GET', '/dashboard', { token: userToken, expect: 200 });
  assert(memberDashboard.data.role === 'member', 'member dashboard role is member');
  assert(memberDashboard.data.stats, 'member dashboard returns stats');
  assert(typeof memberDashboard.data.settings.maxRenewals === 'number', 'member dashboard exposes maxRenewals policy');

  const adminDashboard = await req('GET', '/dashboard', { token: adminToken, expect: 200 });
  assert(adminDashboard.data.role === 'admin', 'admin dashboard role is admin');
  assert(adminDashboard.data.stats, 'admin dashboard returns stats');

  await req('GET', '/settings', { token: userToken, expect: 200 });
  const allStatuses = await req('GET', '/users?isActive=&limit=100', { token: adminToken, expect: 200 });
  assert(allStatuses.data.users.some((item) => item.isActive === true), 'empty isActive filter does not hide active members');
  await req('GET', '/users?q=audit&role=member&page=1&limit=5', { token: adminToken, expect: 200 });
  await req('GET', `/users/${userId}`, { token: adminToken, expect: 200 });
  await req('GET', '/activity?q=Audit&page=1&limit=10', { token: adminToken, expect: 200 });
  await req('GET', `/books/${bookId}/loans`, { token: adminToken, expect: 200 });

  await req('PUT', `/users/${userId}`, { token: adminToken, body: { isActive: false }, expect: 200 });
  await req('GET', '/auth/me', { token: userToken, expect: 401 });
  await req('PUT', `/users/${userId}`, { token: adminToken, body: { isActive: true }, expect: 200 });
  userToken = (await req('POST', '/auth/login', { body: { email, password }, expect: 200 })).data.token;

  await req('DELETE', `/books/${bookId}`, { token: adminToken, expect: 200 });
  await req('DELETE', `/categories/${categoryId}`, { token: adminToken, expect: 200 });

  const changed = await req('PUT', '/users/me/password', {
    token: userToken,
    body: { currentPassword: password, newPassword: 'AuditPass456', confirmPassword: 'AuditPass456' },
    expect: 200,
  });
  userToken = changed.data.token;
  assert(userToken, 'password change returns a new token');

  await req('POST', '/auth/logout', { token: userToken, expect: 200 });
  await req('GET', '/auth/me', { token: userToken, expect: 401 });
  await req('DELETE', `/users/${userId}`, { token: adminToken, expect: 200 });

  console.log(results.join('\n'));
  console.log(`TOTAL: ${results.length} requests, ${failures} failures`);
}

main().catch((error) => {
  console.log(results.join('\n'));
  console.error(error.message);
  process.exitCode = 1;
});
