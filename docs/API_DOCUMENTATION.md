# LibraTrack REST API Documentation

Version 1.0 — matches the implementation in `server/`.

## 1. Conventions

| Item | Value |
|---|---|
| Base URL (development) | `http://localhost:5000/api` |
| Base URL (production) | Value of the deployed API origin + `/api` |
| Authentication | `Authorization: Bearer <JWT>` |
| Content type | `application/json` |
| Response envelope | `{ "success": true, "message": "...", "data": {...}, "meta": {...} }` |
| Error envelope | `{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }` |
| Pagination query | `page` (default 1), `limit` (max 100; defaults: 10 general, 12 books, 20 notifications/activity), `sortBy`, `order=asc\|desc` |
| Rate limiting | Auth routes: 60 requests / 15 min; other API routes: 600 requests / 15 min |

**Roles:** `member` (reader), `librarian` (catalog & loans), `admin` (everything including users and policies).
Staff means `librarian` or `admin`.

**Common status codes:** `200` OK, `201` Created, `400` validation/business rule, `401` missing/expired/invalid token, `403` insufficient role, `404` not found, `409` duplicate/conflict, `429` rate limited, `500` unexpected server error.

Every **paginated** list response includes a `meta` object (the category list is the one exception — it returns all categories without pagination):
```json
{ "page": 1, "limit": 12, "total": 24, "totalPages": 2, "hasNext": true, "hasPrev": false }
```

---

## 2. Actor: Public Visitor

Public endpoints require no token.

| Method | Endpoint | Purpose | Authentication | Authorization |
|---|---|---|---|---|
| GET | `/api/health` | API health/uptime check | None | Public |
| GET | `/api/catalog/highlights` | Landing-page library info, real statistics and featured books | None | Public |
| POST | `/api/auth/register` | Create a member account | None | Public |
| POST | `/api/auth/login` | Obtain a JWT | None | Public |

### GET /api/health
- Parameters: none. Body: none.
- Example: `GET http://localhost:5000/api/health`
- Success `200`:
```json
{ "success": true, "message": "API is running", "data": { "uptime": 124.5 } }
```

### GET /api/catalog/highlights
- Parameters: none. Body: none. Returns only non-sensitive library information and counts from MongoDB.
- Success `200`:
```json
{
  "success": true,
  "message": "Catalog highlights retrieved",
  "data": {
    "library": { "name": "LibraTrack Public Library", "description": "A community library…", "address": "…", "phone": "…", "email": "library@libratrack.demo" },
    "featuredBooks": [{ "_id": "…", "title": "Matilda", "author": "Roald Dahl", "copiesAvailable": 3, "category": { "name": "Fiction" } }],
    "stats": { "titles": 12, "copies": 39, "categories": 5, "members": 3 }
  }
}
```

### POST /api/auth/register
- Body: `name` (2–80), `email` (valid, unique), `password` (8–72, letter + number), `confirmPassword` (must match). Any submitted `role` is ignored; new accounts are always `member`.
- Example request:
```json
{ "name": "Alex Taylor", "email": "alex@example.com", "password": "Reader2026", "confirmPassword": "Reader2026" }
```
- Success `201`:
```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "user": { "_id": "…", "name": "Alex Taylor", "email": "alex@example.com", "role": "member", "isActive": true },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…"
  }
}
```
- Errors: `400` invalid fields (`errors[].field`), `409` email already registered.

### POST /api/auth/login
- Body: `email`, `password`.
- Example: `{ "email": "member@libratrack.demo", "password": "Member@12345" }`
- Success `200`: `{ "success": true, "message": "Signed in successfully", "data": { "user": {…}, "token": "…" } }`
- Errors: `400` malformed fields, `401` incorrect credentials, `403` deactivated account.

---

## 3. Actor: Member

Members may read the catalog/categories, borrow and renew their own books, view their own loans and dashboard, manage their own profile/password, and manage their own notifications.

| Method | Endpoint | Purpose | Authentication | Authorization |
|---|---|---|---|---|
| POST | `/api/auth/register` | Register (public) | None | Public |
| POST | `/api/auth/login` | Sign in (public) | None | Public |
| GET | `/api/auth/check-email?email=` | Check whether an email is available | Bearer | Any authenticated |
| POST | `/api/auth/logout` | Invalidate all tokens issued before now | Bearer | Any authenticated |
| GET | `/api/auth/me` | Current authenticated user | Bearer | Any authenticated |
| GET | `/api/users/me` | View own profile | Bearer | Any authenticated |
| PUT | `/api/users/me` | Update own name/phone | Bearer | Any authenticated |
| PUT | `/api/users/me/password` | Change own password | Bearer | Any authenticated |
| GET | `/api/books` | Search/filter/paginate catalog | Bearer | Any authenticated |
| GET | `/api/books/:id` | Book details and loan statistics | Bearer | Any authenticated |
| GET | `/api/categories` | List categories with `bookCount` | Bearer | Any authenticated |
| GET | `/api/categories/:id` | Single category with `bookCount` | Bearer | Any authenticated |
| GET | `/api/loans` | List **only own** loans | Bearer | Any authenticated |
| GET | `/api/loans/:id` | View own loan | Bearer | Owner or staff |
| POST | `/api/loans` | Borrow an available book | Bearer | Any authenticated |
| PATCH | `/api/loans/:id/renew` | Renew own active loan | Bearer | Owner or staff |
| GET | `/api/dashboard` | Personal reading overview | Bearer | Any authenticated |
| GET | `/api/settings` | Library information and policies | Bearer | Any authenticated |
| GET | `/api/notifications` | Own notifications | Bearer | Any authenticated |
| PATCH | `/api/notifications/read-all` | Mark all own notifications read | Bearer | Any authenticated |
| PATCH | `/api/notifications/:id/read` | Mark one own notification read | Bearer | Any authenticated |
| DELETE | `/api/notifications/:id` | Delete one own notification | Bearer | Any authenticated |

### GET /api/auth/check-email
- Query: `email` (required). Example: `GET /api/auth/check-email?email=alex%40example.com`
- Success `200`:
```json
{ "success": true, "message": "Email availability checked", "data": { "available": true } }
```
- Errors: `400` missing email, `401` unauthenticated.

### POST /api/auth/logout
- No body. Success `200`:
```json
{ "success": true, "message": "Signed out successfully", "data": {} }
```
- Effect: increments `tokenVersion`; previously issued JWTs are rejected with `401`.

### GET /api/auth/me
- No parameters. Success `200`:
```json
{ "success": true, "message": "Profile retrieved", "data": { "user": { "_id": "…", "name": "Alex Taylor", "email": "alex@example.com", "role": "member", "isActive": true } } }
```

### GET /api/users/me / PUT /api/users/me
- Update body (partial): `{ "name": "Alex Taylor", "phone": "+1 555 010 9999" }`
- Success `200`:
```json
{ "success": true, "message": "Profile updated", "data": { "user": { "_id": "…", "name": "Alex Taylor", "email": "alex@example.com", "phone": "+1 555 010 9999", "role": "member" } } }
```
- Errors: `400` validation, `401` token expired.

### PUT /api/users/me/password
- Body:
```json
{ "currentPassword": "Reader2026", "newPassword": "Reader2027", "confirmPassword": "Reader2027" }
```
- Success `200`: `{ "success": true, "message": "Password updated. Please use your new session.", "data": { "token": "new-jwt" } }`
- Errors: `400` wrong current password / weak new password / mismatch / same as current.

### GET /api/books
- Query: `q` (title, author, ISBN, description), `category` (ObjectId), `author`, `available=true|false`, `minYear`, `maxYear` (1450–2100), `page`, `limit`, `sortBy=createdAt|title|author|publishedYear`, `order`. Invalid ObjectIds or year ranges return `400`.
- Example: `GET /api/books?q=hobbit&available=true&page=1&limit=12&sortBy=title&order=asc`
- Success `200`:
```json
{
  "success": true,
  "message": "Books retrieved",
  "data": { "books": [{ "_id": "…", "title": "The Hobbit", "author": "J. R. R. Tolkien", "isbn": "9780261103344", "copiesTotal": 3, "copiesAvailable": 2, "shelf": "A-04", "category": { "name": "Fiction", "color": "#0d9488" } }] },
  "meta": { "page": 1, "limit": 12, "total": 1, "totalPages": 1, "hasNext": false, "hasPrev": false }
}
```

### GET /api/books/:id
- Path: `id` (24-char ObjectId). Success `200`:
```json
{ "success": true, "message": "Book retrieved", "data": { "book": {…}, "stats": { "activeLoans": 1, "totalLoans": 4 } } }
```
- Errors: `400` invalid id, `404` book not found.

### GET /api/categories and GET /api/categories/:id
- No request body. Success `200` example:
```json
{ "success": true, "message": "Categories retrieved", "data": { "categories": [{ "_id": "…", "name": "Fiction", "color": "#0d9488", "bookCount": 5 }] } }
```
- Errors: `400` invalid id (single), `404` not found.

### GET /api/loans
- Query: `status=active|returned|overdue`, `q` (matches the `bookTitle`/`userName` snapshots recorded when the loan was issued), `userId`, `bookId` (ObjectIds, staff only), `from`, `to` (ISO dates), `page`, `limit`, `sortBy=issuedAt|dueDate|createdAt`, `order`.
- For members, `user` is forced to their own id; query filters for other users are ignored. Invalid ObjectIds or dates return `400`.
- Success `200`:
```json
{
  "success": true,
  "message": "Loans retrieved",
  "data": { "loans": [{ "_id": "…", "bookTitle": "Clean Code", "issuedAt": "2026-11-27T…", "dueDate": "2026-12-11T…", "status": "active", "effectiveStatus": "active", "isOverdue": false, "daysOverdue": 0, "fineAmount": 0, "renewals": 0 }] },
  "meta": {…}
}
```

### GET /api/loans/:id
- Success `200`: `{ "success": true, "message": "Loan retrieved", "data": { "loan": {…} } }`
- Errors: `400` invalid id, `403` another member's loan, `404` not found.

### POST /api/loans
- Body: `bookId` (required ObjectId), `notes` (optional, max 300). Staff may additionally send `userId` to borrow on behalf of a **member** account (staff/admin targets are rejected with `400`); `issuedBy` is `null` for a member's self-service borrow and the staff member's id otherwise.
- Example: `{ "bookId": "650f…", "notes": "Reserved at desk" }`
- Success `201`:
```json
{ "success": true, "message": "Book borrowed successfully", "data": { "loan": { "_id": "…", "status": "active", "dueDate": "2026-12-13T…", "effectiveStatus": "active" } } }
```
- Business rules / errors: `400` invalid input, inactive member or non-member target, `404` book/member not found, `409` no copies available, duplicate active loan for the same member+book, or borrowing limit reached (`maxBooksPerMember`). Borrow checks and writes are serialised per member, and a partial unique index on `(user, book)` where `status = active` provides a database-level guarantee against concurrent duplicate loans.

### PATCH /api/loans/:id/renew
- No body. Success `200`: `{ "success": true, "message": "Loan renewed successfully", "data": { "loan": {…, "renewals": 1, "dueDate": "…"} } }`
- Errors: `400` renewing a returned loan, `403` another member's loan, `404` not found, `409` overdue loan or renewal limit reached.

### GET /api/dashboard
- No parameters. Success `200` (member variant):
```json
{
  "success": true,
  "message": "Dashboard overview retrieved",
  "data": {
    "role": "member",
    "stats": { "activeLoans": 2, "overdueLoans": 0, "returnedLoans": 3, "totalFines": 0, "borrowLimit": 5, "loanPeriodDays": 14 },
    "dueSoon": [ … ],
    "recentLoans": [ … ],
    "recommendations": [ … ],
    "unreadNotifications": 2,
    "settings": { "libraryName": "LibraTrack Public Library", "loanPeriodDays": 14, "finePerDay": 0.5 }
  }
}
```

### GET /api/settings
- No parameters. Success `200`: `{ "success": true, "message": "Library settings retrieved", "data": { "settings": { "libraryName": "…", "address": "…", "loanPeriodDays": 14, "maxBooksPerMember": 5, "finePerDay": 0.5, "maxRenewals": 2 } } }`

### Notification endpoints

#### GET /api/notifications?unread=true&page=1&limit=20
```json
{
  "success": true,
  "message": "Notifications retrieved",
  "data": { "notifications": [{ "_id": "…", "title": "Book borrowed", "read": false }], "unread": 3 },
  "meta": { "page": 1, "limit": 20, "total": 3, "totalPages": 1, "hasNext": false, "hasPrev": false }
}
```

#### PATCH /api/notifications/read-all
```json
{ "success": true, "message": "All notifications marked as read", "data": { "updated": 3 } }
```

#### PATCH /api/notifications/:id/read
```json
{ "success": true, "message": "Notification marked as read", "data": { "notification": { "_id": "…", "read": true } } }
```

#### DELETE /api/notifications/:id
```json
{ "success": true, "message": "Notification deleted", "data": {} }
```

Errors: `400` invalid id, `404` notification not found or not owned by the caller.

---

## 4. Actor: Librarian

A librarian has **all member permissions** (see section 3) plus catalog management, member viewing, loan returns and the activity log.

| Method | Endpoint | Purpose | Authentication | Authorization |
|---|---|---|---|---|
| GET | `/api/users` | Search/filter/paginate accounts | Bearer | `librarian`, `admin` |
| GET | `/api/users/:id` | Member details + loan counts | Bearer | `librarian`, `admin` |
| POST | `/api/books` | Add a book | Bearer | `librarian`, `admin` |
| PUT | `/api/books/:id` | Edit a book | Bearer | `librarian`, `admin` |
| DELETE | `/api/books/:id` | Delete a book | Bearer | `librarian`, `admin` |
| GET | `/api/books/:id/loans` | Loan history for one book | Bearer | `librarian`, `admin` |
| POST | `/api/categories` | Create a category | Bearer | `librarian`, `admin` |
| PUT | `/api/categories/:id` | Edit a category | Bearer | `librarian`, `admin` |
| DELETE | `/api/categories/:id` | Delete an empty category | Bearer | `librarian`, `admin` |
| PATCH | `/api/loans/:id/return` | Return a book and calculate fine | Bearer | `librarian`, `admin` |
| GET | `/api/activity` | Search the audit trail | Bearer | `librarian`, `admin` |

### GET /api/users
- Query: `q` (name/email), `role=member|librarian|admin`, `isActive=true|false`, `page`, `limit`, `sortBy=name|createdAt`, `order`.
- Success `200`:
```json
{
  "success": true,
  "message": "Members retrieved",
  "data": { "users": [{ "_id": "…", "name": "Mia Reader", "email": "…", "role": "member", "isActive": true }] },
  "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1, "hasNext": false, "hasPrev": false }
}
```
- Errors: `401`, `403` (member).

### GET /api/users/:id
- Success `200`:
```json
{ "success": true, "message": "Member retrieved", "data": { "user": { "_id": "…", "name": "Mia Reader", "email": "…", "role": "member" }, "loans": { "active": 2, "returned": 1 } } }
```
- Errors: `400` invalid id, `403`, `404`.

### POST /api/books
- Body:
```json
{
  "title": "Clean Code", "author": "Robert C. Martin", "isbn": "9780132350884",
  "category": "650f…", "description": "A handbook…", "publisher": "Prentice Hall",
  "publishedYear": 2008, "shelf": "T-21", "copiesTotal": 4, "coverColor": "#0f766e"
}
```
- `copiesAvailable` is set to `copiesTotal` automatically.
- Success `201`:
```json
{ "success": true, "message": "Book added to the catalog", "data": { "book": { "_id": "…", "title": "Clean Code", "copiesTotal": 4, "copiesAvailable": 4 } } }
```
- Errors: `400` validation or unknown category, `409` duplicate ISBN, `403` member.

### PUT /api/books/:id
- Body: any subset of the create fields. `copiesAvailable` is recalculated as `copiesTotal - activeLoans`.
- Example: `{ "title": "Clean Code (2nd Ed.)", "copiesTotal": 6 }`
- Success `200`:
```json
{ "success": true, "message": "Book updated", "data": { "book": { "_id": "…", "title": "Clean Code (2nd Ed.)", "copiesTotal": 6, "copiesAvailable": 5 } } }
```
- Errors: `400` validation, `404` not found, `409` copies below number currently on loan.

### DELETE /api/books/:id
- No body. Success `200`:
```json
{ "success": true, "message": "Book deleted", "data": {} }
```
- Errors: `404` not found, `409` active loans exist (historical loan records are preserved).

### GET /api/books/:id/loans
- Query: `status=active|returned`, `page`, `limit`, `sortBy`, `order`.
- Success `200`:
```json
{
  "success": true,
  "message": "Loan history retrieved",
  "data": { "loans": [{ "_id": "…", "bookTitle": "Clean Code", "user": { "name": "Mia Reader", "email": "…" } }] },
  "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1, "hasNext": false, "hasPrev": false }
}
```

### POST /api/categories
- Body: `{ "name": "History", "description": "Historical titles", "color": "#b45309" }`
- Success `201`:
```json
{ "success": true, "message": "Category created", "data": { "category": { "_id": "…", "name": "History", "color": "#b45309" } } }
```
- Errors: `400` validation, `409` duplicate name.

### PUT /api/categories/:id / DELETE /api/categories/:id
- Update body: any subset of `name`, `description`, `color`. Delete has no body.
- Update success `200`:
```json
{ "success": true, "message": "Category updated", "data": { "category": { "_id": "…", "name": "History", "description": "Historical titles", "color": "#b45309" } } }
```
- Delete success `200`:
```json
{ "success": true, "message": "Category deleted", "data": {} }
```
- Delete errors: `409` if the category still contains books.

### PATCH /api/loans/:id/return
- Body (optional): `{ "notes": "Returned at the front desk" }`
- Success `200`:
```json
{ "success": true, "message": "Book returned successfully", "data": { "loan": { "status": "returned", "returnedAt": "…", "fineAmount": 1.5 } } }
```
- Fine = `ceil(overdue days) × finePerDay`, rounded to two decimal places. Available copies are incremented.
- Errors: `400` already returned, `403` member, `404`.

### GET /api/activity
- Query: `q` (description), `action`, `entity=Book|Loan|User|Category|SystemSetting`, `page`, `limit`, `order`.
- Success `200`:
```json
{
  "success": true,
  "message": "Activity log retrieved",
  "data": { "activities": [{ "action": "BOOK_BORROWED", "description": "Mia Reader borrowed Clean Code", "actorName": "Mia Reader", "createdAt": "2026-11-29T…" }] },
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1, "hasNext": false, "hasPrev": false }
}
```
- Errors: `401`, `403`, `500`.

---

## 5. Actor: Admin

An admin has **all librarian and member permissions** (sections 3 and 4) plus account role/status management and library policy settings.

| Method | Endpoint | Purpose | Authentication | Authorization |
|---|---|---|---|---|
| PUT | `/api/users/:id` | Change another account's role or active status | Bearer | `admin` |
| DELETE | `/api/users/:id` | Delete an account with no active loans | Bearer | `admin` |
| PUT | `/api/settings` | Update library details and borrowing policies | Bearer | `admin` |

### PUT /api/users/:id
- Body (partial): `{ "name": "…", "phone": "…", "role": "librarian", "isActive": true }`
- Success `200`:
```json
{ "success": true, "message": "Member updated", "data": { "user": { "_id": "…", "name": "Mia Reader", "role": "librarian", "isActive": true } } }
```
- Effects: increments the target's `tokenVersion` (existing sessions end); writes an activity log; notifies the user on deactivation.
- Errors: `400` invalid role or attempting to change your own account here, `403`, `404`.

### DELETE /api/users/:id
- No body. Success `200`:
```json
{ "success": true, "message": "Member deleted", "data": {} }
```
- Errors: `400` deleting yourself, `409` member has active loans, `403`, `404`.

### PUT /api/settings
- Body (partial):
```json
{
  "libraryName": "LibraTrack Public Library",
  "address": "12 Knowledge Avenue", "phone": "+1 (555) 014-2024",
  "email": "library@libratrack.demo", "description": "A community library…",
  "loanPeriodDays": 14, "maxBooksPerMember": 5, "finePerDay": 0.5, "maxRenewals": 2
}
```
- Success `200`:
```json
{ "success": true, "message": "Settings saved", "data": { "settings": { "libraryName": "LibraTrack Public Library", "loanPeriodDays": 14, "maxBooksPerMember": 5, "finePerDay": 0.5, "maxRenewals": 2 } } }
```
- Errors: `400` validation, `403` non-admin.

---

## 6. Error response reference

| Scenario | Status | Example message |
|---|---|---|
| Missing/invalid/expired JWT | 401 | `Session expired. Please log in again` |
| Wrong role | 403 | `You do not have permission to perform this action` |
| Validation failure | 400 | `Please correct the highlighted fields` |
| Duplicate email / ISBN / category | 409 | `This isbn is already in use` |
| No copies left | 409 | `No copies are currently available` |
| Borrowing limit reached | 409 | `… has reached the limit of 5 borrowed books` |
| Active loan blocks delete/return | 409 / 400 | `This book has active loans and cannot be deleted` |
| Unknown endpoint | 404 | `Endpoint GET /api/unknown was not found` |
| Too many requests | 429 | `Too many requests. Please try again later.` |

Validation example:
```json
{
  "success": false,
  "message": "Please correct the highlighted fields",
  "errors": [
    { "field": "email", "message": "Please provide a valid email" },
    { "field": "password", "message": "Password must be between 8 and 72 characters" }
  ]
}
```

## 7. Postman / curl example

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@libratrack.demo","password":"Admin@12345"}'

curl http://localhost:5000/api/books \
  -H "Authorization: Bearer <token-from-login>"
```

Import tip: create an environment variable `baseUrl = http://localhost:5000/api` and a `token` variable populated from the login response using the test script `pm.environment.set("token", pm.response.json().data.token)`.
