# System Architecture

PropertyCare follows a three-tier client–server architecture using **React + Vite** on the frontend, **Node.js + Express 5** on the backend, and **PostgreSQL + Prisma 7** for relational data storage.

## High-Level Architecture Diagram

```mermaid
flowchart LR
    subgraph Client["Frontend (React 19 + Vite + Tailwind CSS v4)"]
        UI["Landing Page & Role Portals<br/>(Manager / Resident / Repair Staff)"]
        AuthCtx["AuthContext & ProtectedRoute"]
        API["apiRequest()<br/>HTTP-only Cookies + X-CSRF-Token"]
        UI --> AuthCtx --> API
    end

    subgraph Server["Backend API (Node.js + Express 5)"]
        MW["Security & Observability Middleware<br/>Request ID -> Structured Logger -> Helmet -> CORS<br/>Cookie Parser -> CSRF Check -> Rate Limiter"]
        Auth["Auth & RBAC<br/>requireAuth (HS256 JWT + tokenVersion)<br/>requireRole + Organization Check"]
        Val["Zod Input Validation"]
        Ctrl["Controllers<br/>auth, property, user, manager,<br/>complaint, tenant, worker, dashboard, health"]
        MW --> Auth --> Val --> Ctrl
    end

    subgraph Data["Data Layer (Prisma 7 + PostgreSQL)"]
        Prisma["Prisma Client<br/>(@prisma/adapter-pg + pg pool)"]
        DB[("PostgreSQL<br/>propertycare_db")]
        Prisma --> DB
    end

    API -- "REST /api/v1/* (JSON)" --> MW
    Ctrl -- "Parameterized Queries & $transaction" --> Prisma
```

## Layer Responsibilities

### 1. Presentation Layer (`src/`)
- **Routing (`src/routes/AppRoutes.jsx`):** Public landing (`/`), role-hinted sign-in (`/login?role=...`), resident registration (`/get-started`), and role-protected dashboards (`/dashboard/manager`, `/dashboard/tenant`, `/dashboard/worker`).
- **Session State (`src/context/AuthContext.jsx`):** Loads authenticated user state from `GET /api/v1/auth/me` using HTTP-only cookies; never stores JWTs in `localStorage` or `sessionStorage`.
- **CSRF Handling (`src/utils/api.js`):** Reads `pc_csrf` cookie (or fetches `/api/v1/auth/csrf`) and attaches `X-CSRF-Token` on mutating requests (`POST`, `PATCH`, `PUT`, `DELETE`).

### 2. Application & Security Layer (`server/src/`)
- **HTTP Hardening (`app.js`):** `helmet`, strict `cors` origin allowlist, `cookie-parser`, request ID tracking (`requestLogger.js`), and JSON body parsing.
- **CSRF Protection (`middleware/csrf.js`):** Double-submit cookie + Origin/Referer validation for mutating requests.
- **Rate Limiting (`middleware/rateLimiter.js`):** Separate limits for auth endpoints (`authRateLimiter`), general authenticated API calls (`apiRateLimiter`), and sensitive writes (`sensitiveActionRateLimiter`).
- **Authentication & RBAC (`middleware/auth.middleware.js`):** Verifies `HS256` JWT, reloads user from PostgreSQL, checks `tokenVersion` match for instant logout revocation, enforces `UserRole`, and blocks staff accounts with `organizationId === null` (`403`).
- **Validation (`validators/*.js`):** Zod schemas validate request bodies before controllers execute.

### 3. Data Access Layer (`server/prisma/`)
- **Prisma 7 + `@prisma/adapter-pg`:** Connects Express controllers to PostgreSQL (`propertycare_db`).
- **Transaction Safety:** Multi-table updates (manager seeding, task assignment, task status updates syncing complaint status, complaint number `P2002` retry) run inside `prisma.$transaction`.

## API Endpoint Groups (`/api/v1`)

| Prefix | Purpose | Access |
| :--- | :--- | :--- |
| `/api/v1/health` | Liveness (`/health`) and DB readiness (`/health/ready`) | Public |
| `/api/v1/auth` | Register resident, login, logout, current user (`/me`), CSRF token | Public / Authenticated |
| `/api/v1/properties` | Create/list/update buildings, link/unlink residents | `PROPERTY_MANAGER` |
| `/api/v1/users` | Create/list repair staff, list organization residents | `PROPERTY_MANAGER` |
| `/api/v1/manager` | Organization complaints, task assignment/reassignment, tasks list | `PROPERTY_MANAGER` |
| `/api/v1/dashboard` | Manager portfolio KPIs & analytics summary | `PROPERTY_MANAGER` |
| `/api/v1/tenant` | Resident dashboard summary & linked buildings | `TENANT` |
| `/api/v1/complaints` | Submit repair request, list own requests, view detail, submit feedback | `TENANT` |
| `/api/v1/worker` | Repair Staff dashboard summary, assigned tasks list/detail, status updates | `WORKER` |
