# PropertyCare – PBL Presentation (PPT) Outline (11 Slides)

### Slide 1: Title Slide
- **Title:** PropertyCare – Digital Property Maintenance Platform
- **Subtitle:** B.Tech Project-Based Learning (PBL) Presentation
- **Details:** Team Member Names, Roll Numbers, Guide Name, Department & College, Academic Year

### Slide 2: Introduction & Problem Statement
- Why traditional property maintenance fails (phone calls, WhatsApp, paper logs)
- Key pain points: lost requests, no priority visibility, unclear staff accountability, lack of resident updates

### Slide 3: Objectives & Proposed Solution
- Centralized web platform connecting **Managers**, **Residents**, and **Repair Staff**
- Structured repair intake (`PC-YYYY-XXXXXXXX`), controlled task assignment, live status tracking, and verified resident reviews

### Slide 4: Technology Stack
- **Frontend:** React 19, Vite 8, Tailwind CSS v4, React Router DOM, Framer Motion, Lucide Icons
- **Backend:** Node.js, Express 5, Zod, `bcryptjs`, `jsonwebtoken`, Helmet, Express Rate Limit
- **Database:** PostgreSQL with Prisma 7 ORM (`@prisma/adapter-pg`)

### Slide 5: System Architecture
- Include the diagram from `docs/SYSTEM_ARCHITECTURE.md`
- Highlight 3-tier flow: React SPA → Express 5 Security & API Layer → Prisma + PostgreSQL

### Slide 6: Database Design (ER Diagram)
- Include the ER diagram from `docs/ER_DIAGRAM.md`
- Highlight the 7 tables (`Organization`, `User`, `Property`, `PropertyMember`, `Complaint`, `Task`, `Feedback`) and multi-tenant `organizationId` scoping

### Slide 7: Role-Based Access & Security Highlights
- Three distinct roles: `PROPERTY_MANAGER`, `TENANT` (Resident), `WORKER` (Repair Staff)
- HTTP-only `HS256` JWT cookies + double-submit CSRF protection
- `tokenVersion` session revocation on logout
- Organization-level data isolation & DB CHECK constraint

### Slide 8: End-to-End Maintenance Workflow
- Include the flowchart from `docs/WORKFLOW.md`
- Walk through: Request Created (`PENDING`) → Assigned (`ASSIGNED`) → Started (`IN_PROGRESS`) → Completed (`RESOLVED`) → Resident Feedback (1–5 stars)

### Slide 9: Live Demo / Dashboard Screenshots
- Show screenshots of:
  1. Landing Page & Role-Aware Login
  2. Manager Dashboard (Buildings, Requests, Assign Work, Reports)
  3. Resident Portal (Request a Repair, Track Status, Review)
  4. Repair Staff Dashboard (Today's Jobs, Status Update)

### Slide 10: Testing & Verification Results
- Automated backend test suite: **64/64 tests passing across 10 suites** (`npm test`)
- Covers: Authentication, Multi-Tenant Isolation, Security (CSRF/RBAC/JWT), Concurrency, Pagination, Workflow, and Logging
- Zero `npm audit` vulnerabilities; clean `vite build`

### Slide 11: Conclusion & Future Scope
- Summary of achievements
- Future enhancements: Cloud image upload (S3/R2), real-time email/SMS notifications, preventive maintenance schedules, and mobile app support
- Thank You & Q&A
