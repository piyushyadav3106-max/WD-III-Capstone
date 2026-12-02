# LibraTrack — Library Management System

A complete full-stack library management application built with React, Vite, Tailwind CSS, Node.js, Express, MongoDB, JWT authentication and role-based authorization.

---

## Project Overview

LibraTrack replaces paper registers and scattered spreadsheets with one system for the whole library: a public catalog, real borrowing transactions, due dates, renewals, fines, notifications, an audit trail and role-specific dashboards. Every screen reads from and writes to MongoDB through a documented REST API; there are no mock datasets in the client.

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api`
- **Database:** local MongoDB on `mongodb://127.0.0.1:27017/libratrack` (or MongoDB Atlas)

---

## A. Problem Statement

**Problem.** Small community and college libraries often track books, copies, members and loans in spreadsheets or on paper. This causes stale availability information, lost due dates, no record of who borrowed a copy, no reliable fine calculation, and no way to give members, librarians and administrators different levels of access.

**Target users.**
- **Readers / members** who want to find a book, borrow it, know when it is due and renew it.
- **Librarians** who issue and receive books, maintain the catalog, and need an accurate view of overdue items.
- **Administrators** who manage accounts, roles, library policies and audit activity.

**Real-world use case.** A member signs in, searches the catalog, borrows an available copy, receives a notification with the due date, renews the loan once, and later a librarian records the return; an overdue return automatically records a fine based on the library's configured policy. All of these steps are persisted in the database.

**Why it is needed.** A shared, permission-aware system removes duplicated records, makes availability trustworthy, provides an audit trail for staff, and lets members self-serve routine tasks.

---

## B. Solution & Technology Stack

### Major features
- JWT registration/login/logout, bcrypt hashing, session invalidation on logout/password change.
- Three roles with backend-enforced permissions and matching frontend navigation restrictions.
- Catalog CRUD with search, category/availability filters, sorting, pagination and duplicate ISBN protection.
- Category CRUD with deletion guards.
- Loan lifecycle: borrow → renew → return, atomic copy decrement, borrowing limits, duplicate-loan prevention, due dates and automatically calculated overdue fines.
- Role-aware dashboards built from MongoDB aggregations (borrow trend, category distribution, counts, recent activity).
- Real notification centre and activity/audit log.
- Member profile/password management and administrator-controlled library policies.
- Complete light/dark theme system with no initial-load flicker and persisted preference.
- Loading, empty and error states, toast notifications, confirmation dialogs and responsive layouts.

### Technologies
| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 6, JavaScript (JSX), Tailwind CSS 3, React Router 7, Axios, Lucide React, Context API, React Hooks, Vitest |
| Backend | Node.js 18+, Express 4, REST architecture, express-validator, helmet, CORS, express-rate-limit |
| Database | MongoDB, Mongoose 8 |
| Authentication | jsonwebtoken (JWT), bcryptjs, token version invalidation |
| Tooling | npm workspaces, concurrently, ESLint 9, Git, Postman-compatible endpoints, Node's built-in test runner + Supertest |

### Architecture
```
Browser (React SPA)
   │  Axios + Bearer JWT
   ▼
Express API ── middleware (CORS, helmet, rate limit, JSON, auth, role, validation)
   │
   ├── routes → controllers → services → Mongoose models
   └── global error / not-found middleware → consistent JSON envelope
   ▼
MongoDB (users, books, categories, loans, notifications, activitylogs, systemsettings)
```

The client never writes application data to `localStorage`; it only stores the JWT, cached profile and theme preference. All business data lives in MongoDB.

---

## C. How to Run the Application

### Prerequisites
- Node.js **22.12 or newer** (Node 24 LTS recommended) and npm 10+
  - Verified locally with Node `v24.13.0` and npm `11.6.2`. Vite 6, React Router 7 and Vitest 5 require a modern Node runtime; Node 18/20 are not supported.
- MongoDB running locally on port 27017 **or** a MongoDB Atlas connection string
- Git
- Optional: MongoDB Shell (`mongosh`) for manual inspection
- Optional: Postman or `curl` for API testing

### Repository cloning
```bash
git clone <repository-url> libratrack
cd libratrack
```
If you already have this folder without cloning, run `cd "Web Dev"` instead. Replace `<repository-url>` with the HTTPS or SSH URL of your GitHub repository; the repository must be initialised and pushed before this command works for a teammate.

### Installation
The project uses npm workspaces, so one install covers both apps:
```bash
npm install
```

### Environment variables
Copy the examples and adjust values. **Never commit real secrets.**

```bash
copy server\.env.example server\.env
copy client\.env.example client\.env
```
On macOS/Linux use `cp` instead of `copy`.

`server/.env`:
```dotenv
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/libratrack
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
TRUST_PROXY=1
RATE_LIMIT_WINDOW_MS=900000
AUTH_RATE_LIMIT_MAX=60
API_RATE_LIMIT_MAX=600
```
Generate a production secret with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`client/.env`:
```dotenv
VITE_API_URL=http://localhost:5000/api
```

| Variable | Used by | Purpose |
|---|---|---|
| `PORT` | API | HTTP port (default 5000) |
| `NODE_ENV` | API | `development` or `production`; production requires strong secrets |
| `MONGODB_URI` | API | MongoDB connection string |
| `JWT_SECRET` | API | Signs tokens; minimum 32 characters in production |
| `JWT_EXPIRES_IN` | API | Token lifetime, e.g. `7d` |
| `CLIENT_URL` | API | Allowed CORS origin(s), comma-separated |
| `TRUST_PROXY` | API | Trusted reverse-proxy hops for rate limiting; use `false` when exposed directly (default `1`) |
| `RATE_LIMIT_WINDOW_MS` | API | Rate-limit window in ms (default `900000` = 15 min) |
| `AUTH_RATE_LIMIT_MAX` | API | Auth requests per window (default `60`) |
| `API_RATE_LIMIT_MAX` | API | Other API requests per window (default `600`) |
| `VITE_API_URL` | Client | API base URL, must be reachable from the browser |
| `SEED_*_PASSWORD` | Seed script | Optional demo account password overrides |

### Database setup
No manual collection creation is required — Mongoose creates collections and indexes on first use. Load realistic demo data:

```bash
npm run seed
```

This creates five accounts, five categories, twelve books, ten historical loans, notifications and activity entries. Re-running the seed is idempotent for accounts, categories and books: existing records are never duplicated. Loan/notifications/activity samples are added only when the loan collection is empty, and the seed does **not** reset passwords of accounts that already exist. Demo credentials:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@libratrack.demo` | `Admin@12345` |
| Librarian | `librarian@libratrack.demo` | `Librarian@12345` |
| Member | `member@libratrack.demo` | `Member@12345` |
| Member | `noah@libratrack.demo` | `Member@12345` |
| Member | `sofia@libratrack.demo` | `Member@12345` |

The `SEED_ADMIN_PASSWORD`, `SEED_LIBRARIAN_PASSWORD` and `SEED_MEMBER_PASSWORD` overrides apply when an account is first created; set them before the first `npm run seed` if you want custom demo passwords.

For MongoDB Atlas, create a cluster, allow your IP, create a database user, and paste the connection string into `MONGODB_URI`.

### Running the backend
```bash
npm run dev:server     # development, auto-restart with node --watch
npm start              # production (set NODE_ENV, MONGODB_URI, JWT_SECRET, CLIENT_URL)
```
Verify: `http://localhost:5000/api/health`

### Running the frontend
```bash
npm run dev:client     # http://localhost:5173
npm run build          # production bundle in client/dist
npm run lint           # ESLint (client workspace only)
```

Run both together in one terminal:
```bash
npm run dev
```

### Application URLs
| Resource | URL | Access |
|---|---|---|
| Landing page | `http://localhost:5173/` | Public |
| Sign in | `http://localhost:5173/login` | Public |
| Register | `http://localhost:5173/register` | Public |
| Dashboard | `http://localhost:5173/app/dashboard` | Authenticated |
| Catalog | `http://localhost:5173/app/books` | Authenticated |
| Add book | `http://localhost:5173/app/books/new` | Staff |
| Book details | `http://localhost:5173/app/books/:id` | Authenticated |
| Edit book | `http://localhost:5173/app/books/:id/edit` | Staff |
| Loans | `http://localhost:5173/app/loans` | Authenticated |
| Members | `http://localhost:5173/app/members` | Staff |
| Categories | `http://localhost:5173/app/categories` | Staff |
| Activity log | `http://localhost:5173/app/activity` | Staff |
| Notifications | `http://localhost:5173/app/notifications` | Authenticated |
| Profile | `http://localhost:5173/app/profile` | Authenticated |
| Settings | `http://localhost:5173/app/settings` | Authenticated |
| Unauthorized | `http://localhost:5173/app/unauthorized` | Authenticated |
| API base | `http://localhost:5000/api` | — |
| Health check | `http://localhost:5000/api/health` | Public |

`/app` redirects signed-in users to `/app/dashboard`; unknown routes render the 404 page.

### Deployment notes
- Set `NODE_ENV=production` and supply all required environment variables; the API refuses to start with weak/missing secrets.
- Set `CLIENT_URL` to the deployed frontend origin; multiple origins may be comma-separated.
- Build the client (`npm run build`) and serve `client/dist` from any static host; set `VITE_API_URL` at build time.
- Serve the API behind HTTPS and a reverse proxy; it honours `X-Forwarded-*` via `trust proxy`.
- CORS allows requests without an `Origin` header (curl, mobile clients) and only the configured origins from browsers.

---

## D. Actors / User Roles

| Actor | Responsibilities | Permissions | Accessible pages |
|---|---|---|---|
| **Member** (default registration role) | Browse the catalog, borrow/renew books, track dues, manage own profile | Read books/categories; borrow and renew **own** loans; read **own** loans, dashboard and notifications; update own profile/password | Landing, Login, Register, Dashboard, Catalog, Book details, My loans, Notifications, Profile, Settings |
| **Librarian** | Run daily library operations | Everything a member can, plus create/edit/delete books and categories, view members, issue loans on their behalf, return books, view any loan and the activity log | All member pages plus Members, Categories, Activity log, Add/Edit book |
| **Admin** | Own the system | Everything a librarian can, plus change roles/active status, delete accounts, configure library policies | All pages |

Authorization is enforced in the API by `protect` (JWT + active user + token version) and `authorize(...roles)`; frontend route guards only improve usability.

### Authentication & Authorization Requirements

Every protected request must send the JWT returned by `POST /api/auth/login` or `POST /api/auth/register`:

```http
Authorization: Bearer <jwt>
Content-Type: application/json
```

- **Obtaining a token:** log in with `POST /api/auth/login` using `email` and `password`; registration also returns a token for the new member.
- **Token lifetime:** configurable with `JWT_EXPIRES_IN` (default `7d`). On every request the API checks the signature, expiry, account existence, `isActive`, and the user's `tokenVersion`.
- **Session invalidation:** logout, password changes, role/status changes and account deletion invalidate previously issued tokens. After logout, call `GET /api/auth/me` with the old token and expect `401`.
- **Role requirements:** public endpoints need no token; member endpoints need any authenticated active user; librarian/admin endpoints additionally require `authorize('librarian', 'admin')`; user role/status changes and settings edits require `authorize('admin')`.
- **Ownership:** members can read/renew/delete only their own loans, notifications and profile; staff can view all loans and members.
- **Frontend behaviour:** `ProtectedRoute` redirects unauthenticated users to `/login` and insufficient roles to `/app/unauthorized`. This is UX only — the API is the real security boundary.

Example failed authorization response:
```json
{ "success": false, "message": "You do not have permission to perform this action", "errors": [] }
```

---

## E. Actor-Wise API Documentation

Actor-wise summary of all 38 endpoints, with representative request and response examples. Complete endpoint reference: [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md).

### Actor: Public Visitor
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/health` | Health check | None |
| GET | `/api/catalog/highlights` | Landing statistics and featured books | None |
| POST | `/api/auth/register` | Create member account | None |
| POST | `/api/auth/login` | Obtain JWT | None |

Example:
```bash
curl -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"member@libratrack.demo","password":"Member@12345"}'
```
```json
{ "success": true, "message": "Signed in successfully", "data": { "user": { "role": "member" }, "token": "<jwt>" } }
```

### Actor: Member (also inherited by librarian and admin)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/auth/check-email?email=` | Email availability | Authenticated |
| POST | `/api/auth/logout` | End session | Authenticated |
| GET | `/api/auth/me` | Current user | Authenticated |
| GET | `/api/users/me` | View profile | Authenticated |
| PUT | `/api/users/me` | Update profile | Authenticated |
| PUT | `/api/users/me/password` | Change password | Authenticated |
| GET | `/api/books` | Search/filter/paginate books | Authenticated |
| GET | `/api/books/:id` | Book details | Authenticated |
| GET | `/api/categories` / `/api/categories/:id` | Browse categories | Authenticated |
| GET | `/api/loans` / `/api/loans/:id` | Own loans | Owner or staff |
| POST | `/api/loans` | Borrow a book | Authenticated |
| PATCH | `/api/loans/:id/renew` | Renew a loan | Owner or staff |
| GET | `/api/dashboard` | Personal overview | Authenticated |
| GET | `/api/settings` | Library information/policies | Authenticated |
| GET | `/api/notifications` | Own notifications | Authenticated |
| PATCH | `/api/notifications/read-all` | Mark all read | Authenticated |
| PATCH | `/api/notifications/:id/read` | Mark one read | Authenticated |
| DELETE | `/api/notifications/:id` | Delete notification | Authenticated |

Example (borrow):
```json
POST /api/loans   { "bookId": "650f..." }
```
```json
{ "success": true, "message": "Book borrowed successfully", "data": { "loan": { "status": "active", "dueDate": "2026-12-13T..." } } }
```

### Actor: Librarian (also inherited by admin)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/users` / `/api/users/:id` | View members | Librarian, Admin |
| POST | `/api/books` | Add book | Librarian, Admin |
| PUT | `/api/books/:id` | Edit book | Librarian, Admin |
| DELETE | `/api/books/:id` | Delete book | Librarian, Admin |
| GET | `/api/books/:id/loans` | Book loan history | Librarian, Admin |
| POST | `/api/categories` | Add category | Librarian, Admin |
| PUT | `/api/categories/:id` | Edit category | Librarian, Admin |
| DELETE | `/api/categories/:id` | Delete empty category | Librarian, Admin |
| PATCH | `/api/loans/:id/return` | Return book + calculate fine | Librarian, Admin |
| GET | `/api/activity` | Audit log | Librarian, Admin |

Example (return):
```json
PATCH /api/loans/<id>/return   { "notes": "Returned at desk" }
```
```json
{ "success": true, "message": "Book returned successfully", "data": { "loan": { "status": "returned", "fineAmount": 1.5 } } }
```

### Actor: Admin
| Method | Endpoint | Description | Access |
|---|---|---|---|
| PUT | `/api/users/:id` | Change role / active status | Admin |
| DELETE | `/api/users/:id` | Delete account without active loans | Admin |
| PUT | `/api/settings` | Update library policies | Admin |

Example:
```json
PUT /api/settings
{ "loanPeriodDays": 14, "maxBooksPerMember": 5, "finePerDay": 0.5, "maxRenewals": 2 }
```
```json
{ "success": true, "message": "Settings saved", "data": { "settings": { "loanPeriodDays": 14 } } }
```

---

## F. Database Design

Seven Mongoose collections: `users`, `categories`, `books`, `loans`, `notifications`, `activitylogs`, `systemsettings`.

- `users` → `loans`, `notifications`, `activitylogs`; passwords hashed, email unique.
- `books` → `categories`; `isbn` unique; `copiesAvailable` constrained by `copiesTotal`.
- `loans` → `users` and `books`, with `userName`/`bookTitle` snapshots; computed overdue virtuals.
- `systemsettings` is a singleton (`key: 'global'`) holding loan period, borrowing limit, fine per day and renewal limit.
- Indexes on emails, ISBN, category, loan status/due dates and notification recipient/read state.
- Deletion guards prevent orphaned or inconsistent records.

Full field tables, validation rules and indexes: [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md).

---

## G. Project Structure

```
Web Dev/
├── package.json                 # npm workspaces + shared scripts
├── .env.example                 # deployment environment reference
├── .gitignore
├── README.md
├── client/
│   ├── index.html               # includes no-flicker theme bootstrap
│   ├── tailwind.config.js / postcss.config.js / vite.config.js
│   └── src/
│       ├── components/layout/   # AppLayout, Sidebar, Topbar, NotificationBell, Logo
│       ├── components/ui/       # Button, Fields, Modal, States, Pagination, …
│       ├── context/             # Auth, Theme, Toast providers
│       ├── hooks/               # useFetch, useDebounce
│       ├── pages/               # Landing, auth, dashboard, catalog, loans, …
│       ├── routes/              # ProtectedRoute
│       ├── services/            # Axios service modules
│       ├── utils/               # api, format, validation (+ tests)
│       ├── App.jsx / main.jsx / index.css
├── server/
│   ├── config/                  # env, MongoDB connection
│   ├── controllers/             # request handling
│   ├── middleware/              # auth, roles, validation, errors, 404
│   ├── models/                  # Mongoose schemas
│   ├── routes/                  # REST route definitions
│   ├── services/                # settings, notifications, activity
│   ├── validators/              # express-validator chains
│   ├── utils/                   # API helpers, tokens, pagination, logger
│   ├── tests/                   # integration tests
│   ├── scripts/seed.js
│   ├── app.js / server.js
│   └── .env.example
└── docs/
    ├── API_DOCUMENTATION.md
    ├── DATABASE_SCHEMA.md
    └── screenshots/
```

---

## H. Screenshots

Captured from the running application at 1440×900 after `npm run seed`. Full-resolution files are in [`docs/screenshots/`](docs/screenshots/).

| | |
|---|---|
| **Public landing page — live statistics**<br><img src="docs/screenshots/01-landing.png" alt="Public landing page" width="420"> | **Sign in (development demo shortcuts)**<br><img src="docs/screenshots/02-login.png" alt="Sign in page" width="420"> |
| **Administrator dashboard**<br><img src="docs/screenshots/03-dashboard-admin.png" alt="Admin dashboard" width="420"> | **Member dashboard**<br><img src="docs/screenshots/04-dashboard-member.png" alt="Member dashboard" width="420"> |
| **Searchable, filterable catalog**<br><img src="docs/screenshots/05-catalog.png" alt="Book catalog" width="420"> | **Book details and borrow action**<br><img src="docs/screenshots/06-book-details.png" alt="Book details" width="420"> |
| **Loan management table**<br><img src="docs/screenshots/07-loans.png" alt="Loan management" width="420"> | **Member administration**<br><img src="docs/screenshots/08-members.png" alt="Member administration" width="420"> |
| **Dark theme**<br><img src="docs/screenshots/09-dark-mode.png" alt="Dark theme dashboard" width="420"> | **Notification centre**<br><img src="docs/screenshots/10-notifications.png" alt="Notifications" width="420"> |
| **Mobile dashboard (390×844)**<br><img src="docs/screenshots/11-mobile-dashboard.png" alt="Mobile dashboard" width="200"> | **Mobile catalog (390×844)**<br><img src="docs/screenshots/12-mobile-catalog.png" alt="Mobile catalog" width="200"> |

Capture notes and file inventory: [`docs/screenshots/README.md`](docs/screenshots/README.md).

---

## I. Security Features

- Password hashing with bcrypt (cost 12); plain passwords are never stored or returned.
- JWT signed with an environment secret; token expiry and `tokenVersion` checks on every request.
- Logout, password changes and role/status changes invalidate existing sessions.
- Backend role checks on every privileged route (`protect` + `authorize`).
- `express-validator` on all bodies and ObjectId params; Mongoose schema validation as a second layer.
- Helmet security headers, CORS allow-list, rate limiting, JSON body size limit.
- Duplicate-key and database errors mapped to safe client messages; internal stack traces never returned.
- No secrets committed; `.env` files ignored by Git; production start validates required secrets.
- Destructive actions require confirmation in the UI and are guarded server-side (active loans, self-deletion).

---

## J. Testing

Commands:
```bash
npm test          # backend (25 integration tests) + frontend (8 unit tests) = 33 tests
npm run lint
npm run build
npm run test:e2e  # live API smoke suite — requires npm run dev + a seeded MongoDB
```

`test:e2e` creates and deletes its own timestamped fixture users, books, categories and loans through the public API; it does not rely on demo seed data. Start `npm run dev` first.

**Executed and passing:**
- **33/33 automated tests**: 25 backend integration tests (Node test runner + Supertest) against `libratrack_test`, plus 8 frontend validation unit tests (Vitest). Coverage includes registration/hashing, validation, login, logout/session invalidation, password change, protected routes, role escalation, unauthorized access, book/category CRUD, duplicate ISBN, search/filter/pagination, borrow limits, duplicate loans, renew, return with fine, role-aware dashboards, ObjectId/query validation, CORS rejection, settings upsert races, loan virtual fields and concurrent borrow/return.
- **Live E2E: 52 requests, 0 failures** against the running API (`npm run test:e2e`) — full role flows plus error cases (401/403/404/409/400) and cleanup.
- Production build succeeded (`vite v6.4.6`, 1701 modules transformed); ESLint (client workspace) completed with zero errors.
- Both servers verified over HTTP: frontend `200` with root element, API health `200`.
- All 12 gallery screens (10 desktop + 2 mobile at 390×844) verified in a real headless Chrome session via CDP text checks (no fabricated images).
- `npm audit --audit-level=high` reports 0 vulnerabilities.

**Bugs found and fixed during testing:** ESM import of `jsonwebtoken`'s error class; incorrect validator import in user routes; password field excluded from verification query; missing `publishedYear` in server-side sort whitelist; impossible loan dates and duplicate-ISBN fixtures; stale `lean({ virtuals: true })` that silently omitted loan virtuals; a React StrictMode double-effect that left authenticated sessions stuck at “Verifying your session…”; rate limiting that blocked screenshot tooling; staff self-borrow rules that contradicted the documented API.

Tests use a separate database and never touch demo data. `server/.env` supplies the local connection string; tests override `MONGODB_URI` before importing the app.

---

## K. Future Improvements

- Email/SMS delivery for due-date reminders (currently in-app notifications only).
- Reservations/queue per title and a holds workflow.
- Barcode/ISBN scanner support in the librarian issue/return screen.
- Fine payment records and receipts.
- Refresh tokens with rotating sessions and per-device logout.
- Scheduled overdue notification job and monthly reports/export.
- Richer analytics (popular titles, member segments) and print-friendly reports.
- Internationalisation and accessibility audit.

---

## L. Contributors

- **Primary developer:** Capstone candidate (full-stack implementation, UI/UX, database design, documentation).
- **Guidance:** Web Development 3 course instructor and peers who reviewed the demo.

Contribution workflow:
```bash
git checkout -b feature/your-feature
git add .
git commit -m "feat: describe change"
git push -u origin feature/your-feature
```
Open a pull request with a short description and screenshots for UI changes.
