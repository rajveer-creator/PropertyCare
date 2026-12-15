# Entity-Relationship (ER) Diagram

This document describes the PostgreSQL database schema defined in [server/prisma/schema.prisma](../server/prisma/schema.prisma) for **PropertyCare** (`propertycare_db`).

## ER Diagram (Mermaid)

```mermaid
erDiagram
    Organization ||--o{ User : "employs (manager/worker)"
    Organization ||--o{ Property : "owns"
    Organization ||--o{ Complaint : "scopes"
    Organization ||--o{ Task : "scopes"

    User ||--o{ Property : "manages (managerId)"
    User ||--o{ PropertyMember : "joins"
    Property ||--o{ PropertyMember : "has"

    Property ||--o{ Complaint : "receives"
    User ||--o{ Complaint : "submits (createdById)"

    Complaint ||--o| Task : "assigned as"
    User ||--o{ Task : "assigns (assignedById)"
    User ||--o{ Task : "executes (assignedToId)"

    Complaint ||--o| Feedback : "receives"
    User ||--o{ Feedback : "writes (userId)"

    Organization {
        uuid id PK
        string name
        string slug UK
        datetime createdAt
        datetime updatedAt
    }

    User {
        uuid id PK
        string name
        string email UK
        string password
        string phone
        UserRole role
        uuid organizationId FK
        int tokenVersion
        datetime createdAt
        datetime updatedAt
    }

    Property {
        uuid id PK
        string name
        string address
        string description
        uuid managerId FK
        uuid organizationId FK
        datetime createdAt
        datetime updatedAt
    }

    PropertyMember {
        uuid id PK
        uuid userId FK
        uuid propertyId FK
        datetime createdAt
    }

    Complaint {
        uuid id PK
        string complaintNumber UK
        string title
        string description
        string category
        Priority priority
        ComplaintStatus status
        string imageUrl
        uuid propertyId FK
        uuid createdById FK
        uuid organizationId FK
        datetime createdAt
        datetime updatedAt
        datetime resolvedAt
    }

    Task {
        uuid id PK
        uuid complaintId FK
        uuid assignedById FK
        uuid assignedToId FK
        uuid organizationId FK
        datetime dueDate
        TaskStatus status
        string notes
        datetime completedAt
        datetime createdAt
        datetime updatedAt
    }

    Feedback {
        uuid id PK
        uuid complaintId FK
        uuid userId FK
        int rating
        string comment
        datetime createdAt
    }
```

## Key Database Rules & Constraints

1. **UUID Primary Keys:** All 7 tables use UUID primary keys (`@id @default(uuid()) @db.Uuid`).
2. **Multi-Tenant Organization Ownership:**
   - `Property`, `Complaint`, and `Task` have non-nullable `organizationId` foreign keys referencing `Organization`.
   - PostgreSQL CHECK constraint `users_org_required_for_staff_chk` requires `organizationId IS NOT NULL` for `PROPERTY_MANAGER` and `WORKER` users, while allowing `TENANT` users to have `organizationId = NULL` (since residents can belong to buildings across organizations via `PropertyMember`).
3. **Preventing Duplicates:**
   - `PropertyMember` has a composite unique constraint `@@unique([userId, propertyId])`.
   - `Task.complaintId` is `@unique` (at most one task per repair request).
   - `Feedback.complaintId` is `@unique` (at most one review per repair request).
   - `Complaint.complaintNumber` (`PC-YYYY-XXXXXXXX`) and `User.email` and `Organization.slug` are `@unique`.
4. **Enums:**
   - `UserRole`: `PROPERTY_MANAGER`, `TENANT`, `WORKER`
   - `ComplaintStatus`: `PENDING`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`, `CANCELLED`
   - `Priority`: `LOW`, `MEDIUM`, `HIGH`, `URGENT`
   - `TaskStatus`: `ASSIGNED`, `IN_PROGRESS`, `COMPLETED`
