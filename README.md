# HIMS — Hospital Management System

A full-stack hospital management system.
It covers the complete front-desk flow: patient registration with auto-generated
UHID, appointment booking, consultation completion, admission with bed
allocation, itemised billing, and discharge — **blocked by the server while
dues are pending**.

**Stack:** React + Vite + Tailwind CSS (frontend) · Node.js + Express +
MongoDB/Mongoose (backend) · JWT authentication with Admin and Reception roles.

## Demo credentials

| Role      | Email               | Password     |
|-----------|---------------------|--------------|
| Admin     | admin@hims.demo     | admin123     |
| Reception | reception@hims.demo | reception123 |

(Also shown on the login page with one-click fill buttons.)

## The core flow

1. **Register patient** — server auto-generates a UHID (`UHID-2026-0001`).
2. **Book appointment** — patient + doctor + date + slot; a daily token
   number is assigned per doctor.
3. **Complete consultation** — diagnosis, prescription, notes, visit fee;
   the appointment becomes *Completed*.
4. **Admit + allocate bed** — only *Available* beds can be chosen;
   double-allocation and double-admission are rejected by the server (409).
   The bed flips to *Occupied*.
5. **Generate itemised bill** — room charge is computed on the server
   (days stayed × bed daily rate) plus extra charges (medicines, lab, …).
   Total, paid amount and balance are always recomputed server-side.
6. **Settle the bill** — partial payments supported; status moves
   Pending → Partially Paid → Settled.
7. **Discharge** — the server **blocks discharge while balance > 0** and
   returns the pending amount. After settlement, discharge succeeds and the
   bed returns to *Available*.

## Project structure

```
hims/
├── client/                  React + Vite + Tailwind
│   └── src/
│       ├── api.js           Axios instance + JWT interceptor
│       ├── App.jsx          Sidebar layout, state-based navigation
│       └── pages/           Login, Dashboard, Patients, Appointments,
│                            Admissions, Billing
└── server/                  Node + Express + Mongoose
    └── src/
        ├── index.js         App setup, CORS, route mounting
        ├── config/db.js     MongoDB connection
        ├── middleware/      JWT protect + role authorize
        ├── models/          User, Patient, Doctor, Appointment,
        │                    Consultation, Bed, Admission, Bill
        ├── routes/          One route file per module
        ├── utils/uhid.js    UHID generation
        └── seed.js          Demo data seeder
```

## Running locally

Prerequisites: Node.js 18+ and MongoDB (local or Atlas).

**Backend**

```bash
cd server
cp .env.example .env        # fill in MONGO_URI and JWT_SECRET
npm install
npm run seed                # demo users, doctors, beds, patients
npm run dev                 # API on http://localhost:5000
```

**Frontend**

```bash
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # app on http://localhost:5173
```

## Environment variables

Server (`server/.env`):

| Variable         | Purpose                                                        |
|------------------|----------------------------------------------------------------|
| `PORT`           | API port (default 5000)                                        |
| `MONGO_URI`      | MongoDB connection string                                      |
| `JWT_SECRET`     | Secret used to sign login tokens                               |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`)                                  |
| `CLIENT_ORIGINS` | Comma-separated CORS allowlist (local + Vercel frontend URLs)  |

Client (`client/.env`):

| Variable       | Purpose                                          |
|----------------|--------------------------------------------------|
| `VITE_API_URL` | Backend base URL, e.g. `https://…onrender.com/api` |

## API reference

All routes except `POST /api/auth/login` need `Authorization: Bearer <token>`.

| Method | Route                              | Description                                   |
|--------|------------------------------------|-----------------------------------------------|
| POST   | `/api/auth/login`                  | Login, returns JWT + user                     |
| GET    | `/api/auth/me`                     | Current logged-in user                        |
| POST   | `/api/auth/register`               | Create staff account (Admin only)             |
| GET    | `/api/patients?search=`            | List / search patients (name, phone, UHID)    |
| POST   | `/api/patients`                    | Register patient (auto UHID)                  |
| GET    | `/api/patients/:id`                | Patient details                               |
| PUT    | `/api/patients/:id`                | Update patient                                |
| GET    | `/api/doctors`                     | List active doctors                           |
| POST   | `/api/doctors`                     | Add doctor (Admin only)                       |
| PUT    | `/api/doctors/:id`                 | Update doctor (Admin only)                    |
| GET    | `/api/appointments?date=&status=`  | List appointments                             |
| POST   | `/api/appointments`                | Book appointment (assigns daily token)        |
| PATCH  | `/api/appointments/:id/cancel`     | Cancel appointment                            |
| POST   | `/api/consultations`               | Complete visit for a booked appointment       |
| GET    | `/api/consultations?patient=`      | Consultation history                          |
| GET    | `/api/beds?status=`                | List beds / bed board                         |
| POST   | `/api/beds`                        | Add bed (Admin only)                          |
| GET    | `/api/admissions?status=`          | Admissions with their bill attached           |
| POST   | `/api/admissions`                  | Admit + allocate bed (blocks double-booking)  |
| POST   | `/api/admissions/:id/discharge`    | Discharge (blocked while dues pending)        |
| GET    | `/api/billing`                     | All bills                                     |
| POST   | `/api/billing/generate`            | Generate itemised bill (room charge auto)     |
| PATCH  | `/api/billing/:id/pay`             | Record payment / settle balance               |
| GET    | `/api/dashboard/stats`             | Dashboard stat-card numbers                   |
| GET    | `/api/health`                      | Health check                                  |

## Design decisions

- **Business rules live on the server.** Discharge blocking, bed
  double-allocation, bill totals/balance — none of these trust the client.
  The Bill model recomputes total/balance/status in a pre-save hook, so the
  numbers can never drift apart.
- **Two roles only** (Admin, Reception) — enough to demonstrate role-based
  access without over-engineering. Admin-only: staff accounts, doctors, beds.
- **State-based navigation** instead of a router — this is a single-screen
  staff tool; one `view` state keeps it simple and explainable.
- **UHID** is `UHID-<year>-<sequence>` from a per-year count, protected by a
  unique index.
- **Seed script** creates demo data only and is safe to re-run.

## Live deployment

- Frontend: https://hims-hospital-management.onrender.com
  (Render Static Site, root `client`, `VITE_API_URL` points at the backend)
- Backend API: Render Web Service (root `server`; health check at
  `/api/health`; `CLIENT_ORIGINS` includes the frontend URL so CORS passes)
- Database: MongoDB Atlas (seeded once with demo users, doctors, beds and
  patients via `npm run seed`)

Note: both services are on free tiers, so the first request after a period
of inactivity can take ~30–60 seconds while the backend wakes up.

---

Built by **Ayushi Singh** — B.Tech CSE (AKTU), graduating 2027.
