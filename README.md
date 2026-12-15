# PropertyCare – Digital Property Maintenance Platform

**PropertyCare** is a full-stack digital property maintenance platform built as a B.Tech Project-Based Learning (PBL) project. It replaces scattered phone calls, WhatsApp messages, and paper logs with a structured, role-based workflow connecting **Managers**, **Residents**, and **Repair Staff**.

> **Documentation Index:**
> - [ER Diagram (`docs/ER_DIAGRAM.md`)](docs/ER_DIAGRAM.md)
> - [System Architecture (`docs/SYSTEM_ARCHITECTURE.md`)](docs/SYSTEM_ARCHITECTURE.md)
> - [Maintenance Workflow (`docs/WORKFLOW.md`)](docs/WORKFLOW.md)
> - [PPT Outline (`docs/PPT_OUTLINE.md`)](docs/PPT_OUTLINE.md)
> - [Viva Questions & Answers (`docs/VIVA_QUESTIONS.md`)](docs/VIVA_QUESTIONS.md)
> - [Screenshots Checklist (`docs/SCREENSHOTS_CHECKLIST.md`)](docs/SCREENSHOTS_CHECKLIST.md)

---

## 1. Project Introduction

Residential apartments, hostels, and managed buildings often handle repair requests through informal channels such as phone calls, text messages, or manual registers. As the number of residents and buildings grows, tracking who reported an issue, who was assigned to fix it, and whether it was resolved becomes error-prone.

**PropertyCare** centralizes the entire maintenance lifecycle into one web application backed by PostgreSQL, Prisma ORM, Express 5, and React 19. Every repair request receives a unique tracking number (`PC-YYYY-XXXXXXXX`), clear priority and status tracking, organization-level data isolation, and post-resolution resident feedback.

---

## 2. Abstract

PropertyCare is a multi-tenant, role-based web platform designed to streamline building maintenance operations. The system supports three distinct roles: **Manager** (`PROPERTY_MANAGER`), **Resident** (`TENANT`), and **Repair Staff** (`WORKER`). Managers register buildings, onboard residents by email, create repair staff accounts, and assign maintenance tasks. Residents submit categorized repair requests, track live progress, and submit star ratings and reviews once work is completed. Repair Staff view their assigned job queue and update progress from `ASSIGNED` to `IN_PROGRESS` and `COMPLETED`, which automatically resolves the linked repair request. Security is enforced using `bcryptjs` password hashing, `HS256` JWTs stored in HTTP-only cookies, `tokenVersion`-based session revocation on logout, double-submit CSRF protection, Zod input validation, rate limiting, and database-enforced organization isolation.

---

## 3. Problem Statement

Traditional property maintenance suffers from four recurring operational problems:
1. **Lost & Unstructured Requests:** Issues reported over phone calls or chat messages lack categories, priorities, and searchable history.
2. **Zero Accountability:** Managers cannot easily see which repair staff member is handling which task, or which requests are overdue.
3. **No Visibility for Residents:** Residents do not know whether their request was received, assigned, or being worked on, leading to repeated follow-up calls.
4. **Cross-Organization Data Risks:** In multi-building environments, improper scoping can expose one property organization's buildings, staff, or complaints to another.

---

## 4. Proposed Solution

PropertyCare solves these problems with a unified digital workflow:
- **Structured Repair Intake:** Residents submit requests with building selection, category, priority (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), description, and optional image URL.
- **Controlled Task Assignment:** Managers filter incoming requests and assign them to Repair Staff within the same organization inside atomic database transactions.
- **Synchronized Progress Tracking:** Repair Staff update task status (`ASSIGNED → IN_PROGRESS → COMPLETED`), automatically keeping the parent repair request status (`PENDING → ASSIGNED → IN_PROGRESS → RESOLVED`) consistent.
- **Closed-Loop Quality Review:** Once a request is marked `RESOLVED`, residents submit a 1–5 star rating and optional comment.
- **Organization Isolation:** Every `PROPERTY_MANAGER`, `WORKER`, `Property`, `Complaint`, and `Task` is scoped to an `Organization` at both the API and PostgreSQL schema levels.

---

## 5. Project Objectives

1. Design and implement a clean, responsive 3-role web interface (Manager, Resident, Repair Staff) using React, Vite, and Tailwind CSS.
2. Build a modular REST API using Node.js, Express 5, Zod validation, and Prisma 7 with PostgreSQL.
3. Enforce role-based access control (RBAC) and strict multi-tenant organization isolation.
4. Implement secure authentication using HTTP-only JWT cookies, CSRF protection, and `tokenVersion` session revocation.
5. Guarantee data consistency for concurrent task assignments and status transitions using Prisma transactions and conditional updates.
6. Verify all security, isolation, workflow, pagination, and concurrency rules with automated backend tests.

---

## 6. Main Features

- **Role-Aware Landing & Auth Flow:** Public landing page with interactive workflow previews, role-hinted sign-in (`/login?role=manager|worker|tenant`), and public Resident registration (`/get-started`).
- **Building & Membership Management:** Managers create/edit buildings and link/unlink residents using their registered email addresses.
- **Repair Staff Management:** Managers create `WORKER` accounts scoped to their organization and monitor active/completed job counts.
- **Repair Request Tracking:** Auto-generated `PC-YYYY-XXXXXXXX` request numbers with collision-safe retry logic, category/priority tagging, and full status timeline.
- **Work Board & Assignment Guard:** Atomic task creation/reassignment; prevents reassigning tasks that are already `IN_PROGRESS` or `COMPLETED` (`409 Conflict`).
- **Reports & Analytics:** Organization-scoped breakdown of complaints by status, priority, category, and average resident feedback rating.
- **Feedback & Ratings:** One unique review (1–5 stars + optional comment) per resolved repair request.
- **Structured Logging & Health Checks:** JSON structured logs with request IDs, `/api/v1/health` liveness, and `/api/v1/health/ready` database readiness endpoint.

---

## 7. Three User Roles

| UI Label | Backend Role (`UserRole`) | Key Capabilities |
| :--- | :--- | :--- |
| **Manager** | `PROPERTY_MANAGER` | Manage buildings, link/unlink residents, create repair staff, view & filter repair requests, assign/reassign work, view reports & analytics. |
| **Resident** | `TENANT` | View linked buildings, submit repair requests, track request & task progress, submit star rating & review after resolution. |
| **Repair Staff** | `WORKER` | View assigned jobs (`Today's Jobs` & `Completed Work`), inspect resident/building contact details for assigned jobs, update status (`Being Fixed` → `Fixed`). |

---

## 8. Technology Stack

### Frontend
- **React** (`^19.3.1`) & **React Router DOM** (`^7.18.7`)
- **Vite** (`^8.4.3`)
- **Tailwind CSS** (`^4.3.5` via `@tailwindcss/vite`)
- **Framer Motion** (`^15.0.2`) & **Lucide React** (`^1.92.0`)
- **Oxlint** (`^1.97.0`) for linting

### Backend & Database
- **Node.js** (ES Modules, `node --watch` for dev, `node --test` for tests)
- **Express** (`^5.3.0`)
- **PostgreSQL** with **Prisma ORM** (`^7.10.1`) & `@prisma/adapter-pg` + `pg` (`^8.23.1`)
- **Security & Validation:** `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `cors`, `helmet`, `express-rate-limit`, `zod`

---

## 9. System Requirements

- **Node.js:** v20+ recommended (verified on Node.js v24)
- **npm:** v10+
- **PostgreSQL:** v14+ running locally on port `5432` (with database `propertycare_db`)
- **OS:** Windows, macOS, or Linux (tested on Windows 11 with PowerShell)

---

## 10. Project Folder Structure

```text
PropertyCare/
├── docs/                       # PBL diagrams, PPT outline, viva Q&A, screenshot checklist
├── public/                     # Static public assets & _redirects
├── src/                        # React + Vite frontend
│   ├── assets/                 # Images and icons
│   ├── components/
│   │   ├── auth/               # ProtectedRoute
│   │   ├── common/             # BrandMark, Button, Card, Badge, Reveal, SectionHeading
│   │   ├── landing/            # Hero, ProblemSolution, HowItWorks, Roles, Features, FinalCta
│   │   ├── layout/             # Navbar, Footer
│   │   ├── manager/            # Manager dashboard sections & layout
│   │   ├── tenant/             # Resident portal sections & layout
│   │   └── worker/             # Repair Staff dashboard sections & layout
│   ├── context/                # AuthContext
│   ├── hooks/                  # useAuth, useScrollPosition
│   ├── layouts/                # MainLayout
│   ├── pages/                  # HomePage, LoginPage, GetStartedPage, Role Dashboards, NotFoundPage
│   ├── routes/                 # AppRoutes
│   └── utils/                  # api.js (CSRF + cookie fetch), labels.js, cn.js
├── server/                     # Node.js + Express 5 backend
│   ├── prisma/
│   │   ├── schema.prisma       # 7 PostgreSQL models & 4 enums
│   │   └── migrations/         # Versioned Prisma SQL migrations
│   ├── prisma7.config.ts       # Prisma 7 CLI configuration
│   ├── src/
│   │   ├── config/             # env.js, prisma.js, runtimeContext.js
│   │   ├── controllers/        # auth, complaint, dashboard, health, manager, property, tenant, user, worker
│   │   ├── middleware/         # auth.middleware, csrf, errorHandler, rateLimiter, requestLogger, validate
│   │   ├── routes/             # Modular /api/v1/* Express routers
│   │   ├── scripts/            # seedManager.js, backfillOrganizations.js, verifyOrganizations.js
│   │   ├── utils/              # jwt.js, logger.js, pagination.js, userSelect.js
│   │   ├── validators/         # Zod schemas
│   │   ├── app.js              # Express application setup
│   │   └── server.js           # Local HTTP server entry point
│   └── tests/                  # 10 integration & security test suites (64 tests)
├── .env.example                # Frontend environment template
└── package.json                # Frontend scripts & dependencies
```

---

## 11. PostgreSQL Database Setup

1. Ensure PostgreSQL is installed and running on `localhost:5432`.
2. Create a database named `propertycare_db` (for example using **pgAdmin 4** or `psql`):
   ```sql
   CREATE DATABASE propertycare_db;
   ```
3. Apply the existing Prisma migrations from the `server` directory:
   ```powershell
   cd server
   npx prisma migrate deploy
   npx prisma generate
   ```

---

## 12. Environment Configuration

Never commit real `.env` files to Git. Use the provided `.env.example` templates.

### Frontend (`/.env` — optional in local dev)
Copy `.env.example` to `.env` if you need to override the API base URL:
```env
VITE_API_URL=http://localhost:5000
```
*(In local development, `vite.config.js` proxies `/api` requests to `http://localhost:5000` when `VITE_API_URL` is omitted.)*

### Backend (`/server/.env`)
Copy `server/.env.example` to `server/.env` and fill in your local PostgreSQL password and JWT secret:
- `DATABASE_URL`: PostgreSQL connection string pointing to `propertycare_db`
- `JWT_SECRET`: A long random secret string (minimum 32 characters)
- `CORS_ORIGIN`: `http://localhost:5173`
- `SEED_MANAGER_*` variables: Used by `npm run seed:manager`

---

## 13. Installation and Local Run Commands

### 1. Install Dependencies
From the project root:
```powershell
npm install
```
From the `server` directory:
```powershell
cd server
npm install
```

### 2. Start the Backend Server
From `server/`:
```powershell
npm run dev
```
The API server starts on `http://localhost:5000` (health check: `GET http://localhost:5000/api/v1/health`).

### 3. Start the Frontend Dev Server
From the project root (in a second terminal):
```powershell
npm run dev
```
Open `http://localhost:5173` in your browser.

### 4. Production Frontend Build (Optional Check)
```powershell
npm run build
```

---

## 14. Demo Manager Setup

Public registration (`/get-started`) creates **Resident** (`TENANT`) accounts only. **Manager** (`PROPERTY_MANAGER`) accounts are created securely using the seed script so public users cannot assign themselves manager privileges.

1. Set `SEED_ORG_NAME`, `SEED_MANAGER_NAME`, `SEED_MANAGER_EMAIL`, `SEED_MANAGER_PASSWORD`, and optional `SEED_MANAGER_PHONE` in `server/.env`.
2. Run the idempotent seed script from `server/`:
   ```powershell
   npm run seed:manager
   ```
3. Sign in at `http://localhost:5173/login?role=manager` using the configured email and password.
4. From the Manager Dashboard, you can create **Buildings**, register **Residents** (via `/get-started`) and link their emails to a building, and create **Repair Staff** (`WORKER`) accounts.

---

## 15. Testing Instructions

### Backend Integration & Security Tests
Run all 10 test suites (64 tests) from `server/` (requires local PostgreSQL running):
```powershell
cd server
npm test
```

### Additional Verification Commands
From `server/`:
```powershell
npx prisma validate
npx prisma migrate status
npm run verify:orgs
npm audit
```
From the project root:
```powershell
npm run lint
npm run build
```

---

## 16. Future Scope

- Direct file/image upload to cloud object storage (e.g., S3 / Cloudflare R2) instead of URL-only photo links.
- Real-time notifications (WebSockets or email/SMS alerts) when repair requests are assigned or resolved.
- Resident cancellation workflow for `PENDING` repair requests and UI pagination controls for large portfolios.
- Profile editing and password-change workflows inside user settings.
- Preventive maintenance scheduling and vendor invoice/cost tracking.

---

## 17. Conclusion

PropertyCare demonstrates how a modern full-stack web application can solve real-world building maintenance coordination challenges while maintaining strong engineering standards. By combining a responsive React interface, a modular Express 5 REST API, PostgreSQL + Prisma 7 transactions, and verified multi-tenant security controls, PropertyCare delivers a complete, production-inspired B.Tech PBL system.
