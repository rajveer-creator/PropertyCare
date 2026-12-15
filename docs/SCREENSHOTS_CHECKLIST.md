# Screenshots Checklist for PBL Report & PPT

Capture these screenshots on your local running app (`http://localhost:5173`) at desktop width (and optionally 1–2 mobile views) for your project report and presentation.

## 1. Public Landing & Authentication
- [ ] **Landing Page – Hero Section** (`/`): Shows headline, navigation bar, and Work Board preview.
- [ ] **Landing Page – Workflow / Roles Section** (`/`): Shows how PropertyCare connects Manager, Resident, and Repair Staff.
- [ ] **Manager Sign In** (`/login?role=manager`): Shows role-specific sign-in view.
- [ ] **Resident Registration** (`/get-started`): Shows public Resident sign-up form.

## 2. Manager Dashboard (`/dashboard/manager`)
- [ ] **Home (Overview):** KPI cards and recent repair requests.
- [ ] **Buildings (`Properties`):** Building list + Create Building modal/form.
- [ ] **Residents (`Tenants`):** Linked residents list + Add Resident by email form.
- [ ] **Repair Staff (`Workers`):** Staff list + Add Repair Staff form.
- [ ] **Repair Requests (`Complaints`):** Filtered list of requests (`Waiting`, `Assigned`, `Being Fixed`, `Fixed`).
- [ ] **Assign Work Detail View:** Assigning a Repair Staff member with due date and notes.
- [ ] **Reports (`Analytics`):** Status, priority, category charts, and average feedback rating.

## 3. Resident Portal (`/dashboard/tenant`)
- [ ] **My Home (Overview):** Resident summary and linked building card.
- [ ] **Request a Repair (`Submit Complaint`):** Filled repair request form (Building, Title, Category, Priority, Description).
- [ ] **My Requests & Request Details:** Tracking number (`PC-YYYY-XXXXXXXX`), status badge, and assigned worker progress.
- [ ] **Your Review (`Feedback`):** Submitting a 1–5 star rating and comment on a `Fixed` (`RESOLVED`) request.

## 4. Repair Staff Dashboard (`/dashboard/worker`)
- [ ] **My Work (Overview):** Assigned jobs summary.
- [ ] **Today's Jobs (`My Tasks`):** Active job queue.
- [ ] **Job Details:** Updating status from `Assigned` → `Being Fixed` (`IN_PROGRESS`) → `Fixed` (`COMPLETED`).
- [ ] **Completed Work:** History of completed jobs.

## 5. Verification & Database Proof (Terminal / pgAdmin)
- [ ] **Backend Test Suite:** Terminal screenshot showing `npm test` passing **64/64** tests across **10 suites**.
- [ ] **Database Verification:** Terminal screenshot of `npm run verify:orgs` or pgAdmin 4 showing the 7 tables in `propertycare_db`.
