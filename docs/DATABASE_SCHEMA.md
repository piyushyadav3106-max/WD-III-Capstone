# LibraTrack Database Schema

Database: MongoDB (default database `libratrack`, test database `libratrack_test`). ODM: Mongoose 8.

## Relationship overview

```
User (1) ─────< (N) Loan >───── (1) Book ─────> (1) Category
  │                    │              │
  │                    │              └── addedBy → User
  │                    └── issuedBy / returnedBy → User
  ├────< Notification
  └────< ActivityLog (actor)

SystemSetting ── single "global" document (policies used by loan service)
```

References use `ObjectId` (`ref`) so names can be populated, while `Loan` also stores `userName` and `bookTitle` snapshots so history survives deletion of a book or member.

---

## 1. `users`

| Field | Type | Required | Validation / default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | Primary key |
| `name` | String | yes | 2–80 chars, trimmed | Display name |
| `email` | String | yes | email regex, lowercased, trimmed, **unique** | Login identifier |
| `password` | String | yes | min 8; `select: false` | bcrypt hash (cost 12), never returned by APIs |
| `role` | String | yes | enum `member`/`librarian`/`admin`, default `member` | Drives authorization |
| `phone` | String | no | max 20, default `''` | Contact number |
| `isActive` | Boolean | yes | default `true` | Deactivated users cannot authenticate |
| `tokenVersion` | Number | yes | default `0` | Incremented on logout, role/status change, password change → invalidates old JWTs |
| `lastLoginAt` | Date | no | default `null` | Updated on login |
| `createdAt`, `updatedAt` | Date | auto | timestamps | — |

**Indexes:** unique `email`; `role`.
**Hooks:** `pre('save')` hashes a modified password; `toJSON` strips `password`, `tokenVersion`, `__v`.
**Methods:** `comparePassword(candidate)`, `invalidateTokens()`.

---

## 2. `categories`

| Field | Type | Required | Validation / default |
|---|---|---|---|
| `name` | String | yes | 2–60 chars, trimmed, **unique** |
| `description` | String | no | max 300, default `''` |
| `color` | String | no | `#RRGGBB`, default `#0d9488` |
| `createdBy` | ObjectId → `users` | no | default `null` |
| `createdAt`, `updatedAt` | Date | auto | timestamps |

**Indexes:** unique `name`. Book counts are computed from `books` (not stored) to avoid stale duplicated data. Deletion is blocked while books reference the category.

---

## 3. `books`

| Field | Type | Required | Validation / default |
|---|---|---|---|
| `title` | String | yes | 2–180 chars, trimmed |
| `author` | String | yes | 2–120 chars, trimmed |
| `isbn` | String | yes | 10/13-digit format, trimmed, **unique** |
| `category` | ObjectId → `categories` | yes | indexed |
| `description` | String | no | max 1200, default `''` |
| `publisher` | String | no | max 120, default `''` |
| `publishedYear` | Number | no | 1450–2100 |
| `shelf` | String | no | max 40, default set by schema (`General`) |
| `copiesTotal` | Number | yes | integer 1–1000 |
| `copiesAvailable` | Number | yes | integer ≥ 0 and ≤ `copiesTotal` |
| `coverColor` | String | no | `#RRGGBB`, default `#0f766e` |
| `addedBy` | ObjectId → `users` | no | default `null` |
| `createdAt`, `updatedAt` | Date | auto | timestamps |

**Indexes:** unique `isbn`; `category`; `title`; `author`.
**Business rules:**
- On creation `copiesAvailable = copiesTotal`.
- On edit `copiesAvailable = copiesTotal − activeLoans`; reducing below active loans is rejected.
- Borrowing uses `findOneAndUpdate({ copiesAvailable: { $gt: 0 } }, { $inc: { copiesAvailable: -1 } })` — atomic, prevents overselling the last copy.
- Returns recompute `copiesAvailable = copiesTotal − activeLoans` from the current active-loan count, so a retried or concurrent return can never push availability above `copiesTotal`; deletion is blocked while active loans exist.

---

## 4. `loans`

| Field | Type | Required | Validation / default |
|---|---|---|---|
| `user` | ObjectId → `users` | yes | Member who borrowed |
| `userName` | String | yes | Snapshot for history |
| `book` | ObjectId → `books` | yes | Borrowed title |
| `bookTitle` | String | yes | Snapshot for history |
| `issuedAt` | Date | yes | default `now` |
| `dueDate` | Date | yes | must be later than `issuedAt` |
| `returnedAt` | Date | no | default `null`, not before `issuedAt` |
| `issuedBy` | ObjectId → `users` | no | Staff member who issued the loan; `null` for member self-service borrows |
| `returnedBy` | ObjectId → `users` | no | Staff member who accepted the return |
| `status` | String | yes | enum `active`/`returned`, default `active` |
| `fineAmount` | Number | yes | ≥ 0, default `0`; calculated on return |
| `renewals` | Number | yes | 0–5, default `0` |
| `notes` | String | no | max 300, default `''` |
| `createdAt`, `updatedAt` | Date | auto | timestamps |

**Virtuals (computed, never stored):**
- `isOverdue` — active and `dueDate < now`
- `daysOverdue` — ceiling of days past due
- `effectiveStatus` — `returned` / `overdue` / `active`

**Indexes:** `user + status`; `book + status`; `status + dueDate`; `issuedAt`; and a **unique partial index** on `(user, book)` filtered to `status = active` (`one_active_loan_per_user_book`), which enforces the one-active-loan-per-member+book rule at the database level even under concurrent requests.
**Business rules:** one active loan per member+book (DB-enforced); max active loans from settings (serialised per member in the API); renewals limited and blocked once overdue; fine = `ceil(overdue days) × finePerDay`, rounded to two decimal places.

---

## 5. `notifications`

| Field | Type | Required | Validation / default |
|---|---|---|---|
| `user` | ObjectId → `users` | yes | Recipient |
| `title` | String | yes | max 120 |
| `message` | String | yes | max 400 |
| `type` | String | no | enum `loan`/`return`/`overdue`/`account`/`system`, default `system` |
| `read` | Boolean | no | default `false` |
| `link` | String | no | in-app route, default `''` |
| `createdAt`, `updatedAt` | Date | auto | timestamps |

**Index:** `user + read + createdAt`. Notifications are created by real events (registration, borrow, renew, return, password change, deactivation), never generated client-side.

---

## 6. `activitylogs`

| Field | Type | Required | Validation / default |
|---|---|---|---|
| `actor` | ObjectId → `users` | no | default `null` |
| `actorName` | String | no | default `System` |
| `action` | String | yes | e.g. `BOOK_BORROWED`, `USER_UPDATED`, `SETTINGS_UPDATED` |
| `entity` | String | yes | `Book`, `Loan`, `User`, `Category`, `SystemSetting`, `System` |
| `entityId` | ObjectId | no | Related record |
| `description` | String | yes | Human-readable summary |
| `createdAt`, `updatedAt` | Date | auto | timestamps |

**Indexes:** `createdAt`; `actor + createdAt`. Logging failures never break the primary operation.

---

## 7. `systemsettings`

Singleton document with `key: 'global'` (unique, enum-restricted). Created automatically on first read.

| Field | Type | Default | Purpose |
|---|---|---|---|
| `key` | String | `global` | Singleton identifier |
| `libraryName` | String | `LibraTrack Public Library` | Branding |
| `address`, `phone`, `email`, `description` | String | demo values | Public library information |
| `loanPeriodDays` | Number (1–90) | `14` | New loan due date calculation |
| `maxBooksPerMember` | Number (1–20) | `5` | Borrow limit |
| `finePerDay` | Number (0–100) | `0.5` | Overdue fine calculation |
| `maxRenewals` | Number (0–5) | `2` | Renewal limit |
| `updatedBy` | ObjectId → `users` | `null` | Last administrator to save |
| `createdAt`, `updatedAt` | Date | auto | timestamps |

Changing policies affects new and renewed loans; existing due dates and recorded fines are preserved.

---

## Validation and integrity summary

- Mongoose schema validation on every write (`required`, `enum`, length/range, regex).
- `express-validator` middleware validates request bodies and path ObjectIds before controllers run; list-query filters (`category`, `minYear`/`maxYear`, `userId`, `bookId`, `from`/`to`, `role`) are validated in the controllers. Any remaining Mongoose `CastError` is normalised to a field-based `400` response.
- Unique indexes enforce unique emails, ISBNs and category names; duplicate-key errors are translated to HTTP `409`.
- Referential guards reject deletion of categories with books, books with active loans, and users with active loans.
- Sensitive fields (`password`, `tokenVersion`) are never present in API responses.
- Seed data (`server/scripts/seed.js`) writes real documents for every collection, including activity logs.
