# ShramSetu – Daily wage work, without the middleman

ShramSetu ("bridge of labour") is a MERN web app that connects daily wage workers (masons, plumbers,
electricians, painters…) directly with the people who need them, and tracks every job through to
**confirmed payment of wages**.

## The problem

Most daily wage hiring in India still happens at roadside labour points (*naka* / *chowk*) or
through middlemen:

- Workers have no way to show their skills, experience or track record, so every job starts from zero trust.
- Employers can't search for a specific skill in their area, so they depend on contractors who take a cut.
- **Wages are often paid late, partially, or not at all**, and there is no record a worker can point to.

ShramSetu tackles all three: skill profiles and search for discovery, a structured application
flow for hiring, and a **wage-confirmation step** where the worker (not the employer) confirms they
were paid in full or raises a dispute that an admin can see.

> The idea is inspired by an academic concept for a labour-management portal. This implementation,
> scope and the wage-confirmation workflow were designed and built for this assessment in the MERN stack.

## Features

| Role | What they can do |
|---|---|
| **Worker** | Register with skills, experience and expected daily wage · toggle *Available / Not available* · browse and filter jobs · apply with a note · withdraw · see employer contact only after being selected · **confirm wage received or raise a dispute** · rate the employer · public work history and rating |
| **Employer** | Register (individual or contractor/firm) · post jobs with wage, duration, number of workers · see applicants with their rating and experience · select / reject · job auto-switches to *filled* when all seats are taken · mark work complete · rate the worker · close a job · search workers by skill, city, availability |
| **Admin** | Platform stats (users, jobs, applications) · wages confirmed / pending / disputed in ₹ · list of open wage disputes with both parties' contacts · block / unblock users |

### Job and application lifecycle

```
Job:          open ──(selected = workersNeeded)──► filled
                └────────(employer closes)───────► closed

Application:  applied ──► selected ──► completed ──► payment: pending ──► paid
                 │            (employer)  (employer)                 └──► disputed
                 ├──► rejected (employer, or automatically when the job is closed)
                 └──► withdrawn (worker)

After "completed", both sides can rate each other once (1–5 ★).
```

### Business rules enforced by the API

- A worker can apply to a job **only once** (unique index on `job + worker`, so even a double-click can't create two).
- Only **available** workers can apply, and only to **open** jobs.
- Selecting a worker **atomically reserves a seat** (`findOneAndUpdate` with `selectedCount < workersNeeded`), so a job can't be over-filled by two quick clicks.
- Amount due = `wagePerDay × durationDays`, frozen at completion time.
- Only the **worker** can confirm payment, and a confirmed payment can't be changed.
- Employer's phone number is hidden from the worker until they are selected.
- Admin accounts can't be created through public signup.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router 7, Vite, Tailwind CSS 4, Axios |
| Backend | Node.js 22, Express 5 |
| Database | MongoDB with Mongoose 9 |
| Auth | JWT (Bearer token), bcrypt password hashing |
| Validation | Zod schemas on every request body / query / route param |
| Security | Helmet, CORS whitelist, rate limit on login/register, regex-escaped search input |
| Testing | Vitest + Supertest (API integration tests against a real MongoDB test database) |

## Architecture

```
┌────────────── React (Vite) ───────────────┐        ┌──────────────── Express API ────────────────┐       ┌─────────┐
│ pages/  ── components/                    │  /api  │ routes/ ─► middleware/ ─► controllers/       │       │         │
│   │                                       │ ─────► │            auth (JWT)      │                 │ ────► │ MongoDB │
│ context/AuthContext (user + token)        │  JSON  │            validate (zod)  ▼                 │       │         │
│ api/client.js (axios, token, errors)      │ ◄───── │            errorHandler ◄─ models/ (Mongoose)│ ◄──── │         │
└───────────────────────────────────────────┘        └──────────────────────────────────────────────┘       └─────────┘
```

```
shramsetu/
├── server/
│   ├── src/
│   │   ├── app.js                 # Express app (exported for tests)
│   │   ├── server.js              # connects DB, starts HTTP server
│   │   ├── config/                # env, db connection, shared enums
│   │   ├── models/                # User, Job, Application
│   │   ├── validators/schemas.js  # all zod request schemas
│   │   ├── middleware/            # auth (protect/authorize), validate, errorHandler
│   │   ├── controllers/           # auth, user, job, application, admin
│   │   ├── routes/                # one router per resource
│   │   └── utils/                 # ApiError, asyncHandler, token, escapeRegex
│   ├── scripts/seed.js            # demo data
│   └── tests/                     # API integration tests
├── client/
│   └── src/
│       ├── api/client.js          # axios instance + interceptors
│       ├── context/AuthContext.jsx
│       ├── components/            # Navbar, ProtectedRoute, Field, JobCard, RatingForm, …
│       ├── pages/                 # Home, Jobs, JobDetail, PostJob, dashboards, Admin, …
│       └── utils/
└── docs/screenshots/
```

**Data model (3 collections)**

- `users` – one collection for all roles; workers have an embedded `workerProfile` (skills, experience, dailyWage, available, bio). Running `ratingAvg` / `ratingCount`.
- `jobs` – employer ref, skill, city, wagePerDay, workersNeeded, durationDays, startDate, status, selectedCount.
- `applications` – job + worker + employer refs, status, `payment { status, amountDue, note }`, `ratingByEmployer`, `ratingByWorker`. One document holds the whole story of a worker on a job.

**Error handling**: every controller throws `ApiError` (or lets Mongoose throw); a single
`errorHandler` turns validation errors, bad ObjectIds, duplicate keys and malformed JSON into a
consistent `{ success: false, message, details? }` response. The React client's Axios interceptor
maps `details` onto form fields, so users see the error next to the input that caused it.

## Using Code0 in Development

| # | Type | Prompt to Code0 |
|---|------|-----------------|
| 1 | Understanding code | Explain how JWT auth works in server/src/middleware |
| 2 | Debugging | Why does NODE_ENV=test fail on Windows and how do I fix it? |
| 3 | Testing | Write a test for the job application API that rejects duplicate applications |
| 4 | Feature | Add validation so wage amount can't be negative |
| 5 | Code review | Review the jobs controller for bugs or security issues |

## API reference

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create worker / employer account |
| POST | `/api/auth/login` | public | Login with phone + password |
| GET | `/api/auth/me` | logged in | Current user |
| PATCH | `/api/users/me` | logged in | Update profile / availability |
| GET | `/api/users/workers?skill&city&available&page` | employer, admin | Search workers |
| GET | `/api/users/workers/:id` | employer, admin | Worker profile + work history |
| GET | `/api/jobs?skill&city&q&page` | public | Open jobs |
| GET | `/api/jobs/mine` | employer | My jobs with applicant counts |
| GET | `/api/jobs/:id` | public | Job detail (+ my application if worker) |
| POST | `/api/jobs` | employer | Post a job |
| PATCH | `/api/jobs/:id` | owner, admin | Edit an open job |
| PATCH | `/api/jobs/:id/close` | owner, admin | Close job (rejects pending applicants) |
| POST | `/api/jobs/:id/apply` | worker | Apply |
| GET | `/api/jobs/:id/applications` | owner, admin | Applicants |
| GET | `/api/applications/mine` | worker | My applications |
| PATCH | `/api/applications/:id/status` | employer | `selected` / `rejected` |
| PATCH | `/api/applications/:id/withdraw` | worker | Withdraw pending application |
| PATCH | `/api/applications/:id/complete` | employer | Mark work done, open payment step |
| PATCH | `/api/applications/:id/payment` | worker | `paid` / `disputed` (+ note) |
| POST | `/api/applications/:id/rate` | worker, employer | Rate the other party (1–5) |
| GET | `/api/admin/stats` · `/users` · `/disputes` | admin | Dashboard data |
| PATCH | `/api/admin/users/:id/block` | admin | Block / unblock |

## Setup and installation

**Prerequisites**: Node.js 20+ and MongoDB 6+ running locally (or a MongoDB Atlas connection string).

```bash
git clone <this-repo-url> shramsetu
cd shramsetu
npm run install:all                 # installs server and client dependencies

cp server/.env.example server/.env  # then edit MONGO_URI / JWT_SECRET if needed
npm run seed                        # optional: loads demo users and jobs (clears existing data)
```

No local MongoDB? Either run `docker run -d -p 27017:27017 mongo:7` or put a free MongoDB Atlas
URI in `server/.env`.

## Running the application

Open two terminals:

```bash
npm run dev:server   # API on http://localhost:5000
npm run dev:client   # React app on http://localhost:5173 (proxies /api to the server)
```

**Demo accounts** (after `npm run seed`, password for all: `password123`)

| Role | Phone |
|---|---|
| Admin | 9000000000 |
| Employer | 9123400001 (Rohit Sharma, Sharma Constructions) |
| Employer | 9123400002 (Neha Kulkarni) |
| Worker | 9876500001 (Ramesh Pawar, mason) … 9876500008 |

**Suggested walkthrough**: log in as the employer → post a job → log in as a worker → apply →
back to employer → *Select* → *Mark work complete* → worker dashboard → *Yes, I was paid* (or raise
a dispute) → both sides rate → log in as admin to see the wage totals and disputes.

## Testing

```bash
npm test     # runs server API tests (needs MongoDB; uses the shramsetu_test database)
```

24 integration tests cover the major workflows end to end through HTTP:

- **Auth**: registration, field-level validation, workers must have a profile, no self-registered admins, duplicate phone → 409, login success/failure, token checks.
- **Jobs**: role restrictions, validation (wage, skill, past start date), skill + city filtering, regex-safe search, owner-only close, invalid / unknown ids.
- **Applications**: duplicate apply → 409, phone hidden until selection, can't rate/confirm before completion, other employers can't act, job auto-fills, filled jobs reject applicants, amount-due calculation, worker-only payment confirmation (once), rating once each + average update, unavailable workers can't apply, dispute with note.

The whole UI flow above was also clicked through in a headless browser (register, post job,
apply, select, complete, confirm payment, rate, admin dashboard, protected-route redirect);
the screenshots below come from that run.

## Screenshots

| | |
|---|---|
| Home ![](docs/screenshots/01-home.png) | Browse jobs ![](docs/screenshots/02-jobs.png) |
| Field-level validation ![](docs/screenshots/03-register-validation.png) | Employer dashboard ![](docs/screenshots/04-employer-dashboard.png) |
| Post a job ![](docs/screenshots/05-post-job.png) | Apply ![](docs/screenshots/06-job-detail-applied.png) |
| Worker confirms wage ![](docs/screenshots/07-worker-confirm-wage.png) | After payment + rating ![](docs/screenshots/08-worker-dashboard.png) |
| Applicants (select / complete / rate) ![](docs/screenshots/09-applicants.png) | Find workers ![](docs/screenshots/10-find-workers.png) |
| Admin overview ![](docs/screenshots/11-admin.png) | |

<!-- TODO: add a link to a short screen recording (Loom / YouTube unlisted / Google Drive) here -->

## AI development experience – Code0

<!--
  TODO: fill this section in your own words after using Code0 in VS Code.
  Keep it honest: what you asked, what Code0 produced, what YOU checked, and the result.
  Delete this comment when done.
-->

I used the **Code0 VS Code extension** during development for … *(describe overall: understanding
code, generating components, debugging, writing tests, refactoring).*

### Tasks where I used Code0

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |

## Known limitations

- **No OTP / phone verification**: phone numbers are trusted as entered. A real deployment needs SMS OTP at signup.
- **Wage disputes are recorded, not resolved**: admins can see disputes and both parties' contacts, but there is no in-app resolution workflow yet.
- **Single language (English)**: many workers would prefer Hindi or Marathi; the UI is not yet translated.
- **City matching is text-based** (prefix, case-insensitive). No geo-location or distance search.
- **No real-time notifications**: users see changes when they open their dashboard.
- **JWT is stored in `localStorage`** for simplicity; an httpOnly cookie would be safer against XSS.
- **No frontend unit tests**; the UI was verified with a scripted browser walkthrough, and the API has integration tests.
- Admin user list is capped at the latest 200 users (no pagination yet).

## Future scope

- Hindi / Marathi UI and voice-first input for low-literacy users
- SMS / WhatsApp notifications when a worker is selected or payment is due
- Group leader / contractor accounts that apply on behalf of a team, and NGO accounts that verify workers
- Location-based search (MongoDB geospatial index)
- Dispute resolution workflow and payment integration (UPI) so payment proof is automatic
