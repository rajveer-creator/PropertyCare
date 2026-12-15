# PropertyCare – Viva Questions & Answers (32 Questions)

### Project Overview & Architecture

**1. What is PropertyCare?**
PropertyCare is a full-stack digital property maintenance platform that connects Managers, Residents, and Repair Staff to submit, assign, track, and review building repair requests.

**2. What problem does PropertyCare solve?**
It replaces unorganized phone calls, WhatsApp messages, and manual registers with structured tracking numbers (`PC-YYYY-XXXXXXXX`), clear ownership, real-time status visibility, and post-repair feedback.

**3. Why did you choose React + Vite for the frontend?**
React provides reusable component architecture for three role-specific dashboards, while Vite offers fast hot-module replacement (HMR) in development and optimized production bundling.

**4. Why did you choose Express 5 and PostgreSQL with Prisma 7?**
Express 5 gives a clean, modular REST API with middleware support, PostgreSQL provides strong relational integrity and transactions, and Prisma 7 provides type-safe schema modeling, migrations, and parameterized queries.

**5. What is the three-tier architecture in your project?**
Presentation Layer (React + Vite), Application/API Layer (Node.js + Express 5 middleware and controllers), and Data Layer (Prisma 7 + PostgreSQL `propertycare_db`).

**6. How does the frontend communicate with the backend?**
Through `apiRequest()` in `src/utils/api.js` using `fetch` with `credentials: 'include'` (so HTTP-only cookies are sent) and `X-CSRF-Token` headers on mutating requests.

---

### User Roles & Workflows

**7. What are the three user roles in PropertyCare?**
`PROPERTY_MANAGER` (shown as Manager), `TENANT` (shown as Resident), and `WORKER` (shown as Repair Staff).

**8. Why is public registration restricted to Residents (`TENANT`) only?**
If anyone could self-register as a `PROPERTY_MANAGER`, they could gain administrative control. Managers are seeded securely via `npm run seed:manager`, and Repair Staff are created only by an authenticated Manager.

**9. How does a Resident get linked to a building?**
A Manager adds the Resident to a building using the Resident's registered email address (`POST /api/v1/properties/:id/members`), creating a `PropertyMember` record.

**10. Can a Resident submit a repair request for any building?**
No. The backend verifies that a `PropertyMember` record exists linking that Resident (`userId`) to that `propertyId`.

**11. How is a complaint number generated, and what if a duplicate occurs?**
It uses `PC-<YEAR>-<8 hex chars>` via `crypto.randomBytes(4)`. In `complaint.controller.js`, `createComplaint` wraps the `prisma.$transaction()` in up to 5 retry attempts if Prisma returns unique constraint error `P2002`.

**12. What are the status stages of a Repair Request (`ComplaintStatus`)?**
`PENDING` → `ASSIGNED` → `IN_PROGRESS` → `RESOLVED` (with `CANCELLED` also defined in the schema enum).

**13. What are the status stages of a Task (`TaskStatus`)?**
`ASSIGNED` → `IN_PROGRESS` → `COMPLETED`.

**14. Can Repair Staff mark an `ASSIGNED` task directly as `COMPLETED`?**
No. The backend enforces the sequential transition `ASSIGNED → IN_PROGRESS → COMPLETED` and rejects skipping or reversing states with HTTP `400`.

**15. Can a Manager reassign a task that is already `IN_PROGRESS` or `COMPLETED`?**
No. `assignComplaintToWorker` uses an atomic conditional `updateMany` requiring `status: 'ASSIGNED'`. If the task is already `IN_PROGRESS` or `COMPLETED`, the API returns HTTP `409 Conflict`.

**16. When can a Resident submit feedback?**
Only after the repair request status is `RESOLVED`, and only once per complaint (enforced by `@unique` on `Feedback.complaintId`). Ratings must be integers from `1` to `5`.

---

### Database & Multi-Tenancy

**17. What are the 7 models in your Prisma schema?**
`Organization`, `User`, `Property`, `PropertyMember`, `Complaint`, `Task`, and `Feedback`.

**18. How is multi-tenant organization isolation implemented?**
Every `PROPERTY_MANAGER`, `WORKER`, `Property`, `Complaint`, and `Task` belongs to an `Organization` via `organizationId`. All queries filter by `req.user.organizationId` on the server, never trusting client-supplied `organizationId`.

**19. Why can `TENANT` users have `organizationId = NULL`?**
Because a Resident can live in or rent properties managed by different organizations over time. Residents are linked to buildings through the `PropertyMember` join table instead.

**20. How does PostgreSQL enforce organization ownership at the database level?**
`Property.organizationId`, `Complaint.organizationId`, and `Task.organizationId` are `NOT NULL`, and the `users` table has a PostgreSQL CHECK constraint (`users_org_required_for_staff_chk`) requiring `organizationId` for `PROPERTY_MANAGER` and `WORKER`.

**21. How do you prevent duplicate memberships or duplicate tasks for one complaint?**
`PropertyMember` has `@@unique([userId, propertyId])`, `Task.complaintId` is `@unique`, and `Feedback.complaintId` is `@unique`.

**22. Why do you use `prisma.$transaction()` in assignment and status updates?**
To keep `Task` and `Complaint` tables synchronized atomically—either both update together or both roll back on error.

---

### Security & Authentication

**23. Why do you store JWTs in HTTP-only cookies instead of `localStorage`?**
HTTP-only cookies cannot be read by JavaScript (`document.cookie`), protecting authentication tokens from XSS token theft.

**24. Which JWT signing algorithm do you use and why?**
`HS256` is explicitly pinned in both `jwt.sign` and `jwt.verify` (`algorithms: ['HS256']`) to prevent algorithm-confusion attacks.

**25. How does logout invalidate old JWTs if JWTs are stateless?**
Each `User` has a `tokenVersion` integer in PostgreSQL, which is embedded in the JWT. `requireAuth` checks that the token's `tokenVersion` matches the database. On logout, `tokenVersion` is atomically incremented via `updateMany`, immediately invalidating old tokens.

**26. How do you protect against CSRF attacks when using cookies?**
Using double-submit CSRF protection (`pc_csrf` cookie + `X-CSRF-Token` header) combined with `Origin`/`Referer` validation in `server/src/middleware/csrf.js` for state-changing requests.

**27. How are passwords stored?**
Hashed with `bcryptjs` using 12 salt rounds. Passwords are never stored in plain text and are excluded from API responses via `SAFE_USER_SELECT`.

**28. How do you validate user inputs?**
Using Zod schemas (`server/src/validators/*.js`) via `validateBody` middleware before reaching controllers, returning HTTP `400` on invalid input.

**29. How do you prevent brute-force or excessive API requests?**
Using `express-rate-limit` with three tiers: `authRateLimiter` (auth routes), `apiRateLimiter` (authenticated API routes), and `sensitiveActionRateLimiter` (creates/assignments).

**30. How do you prevent exposing internal database errors to users?**
A centralized `errorHandler` middleware maps known Prisma/Zod errors to safe HTTP status codes (`400`, `404`, `409`) and logs full details internally with a unique `requestId`.

---

### Testing & Verification

**31. How is the backend tested?**
Using Node.js's built-in test runner (`node --test`) across 10 test files covering auth, manager, tenant, workflow, end-to-end flow, cross-organization isolation, security, pagination, concurrency, and logging (64 tests total).

**32. How do you verify environment configuration and database readiness?**
`server/src/config/env.js` validates `DATABASE_URL`, `JWT_SECRET`, and `CORS_ORIGIN` at startup, and `GET /api/v1/health/ready` checks live PostgreSQL connectivity (`200` if ready, `503` if unavailable).
