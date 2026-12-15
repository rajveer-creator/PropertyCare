# Maintenance Workflow & Status Transitions

PropertyCare coordinates repair requests across **Residents**, **Managers**, and **Repair Staff** using synchronized `ComplaintStatus` and `TaskStatus` state machines.

## End-to-End Lifecycle Diagram

```mermaid
flowchart TD
    A["Resident Submits Repair Request<br/>POST /api/v1/complaints"] --> B["Complaint Created<br/>status: PENDING<br/>number: PC-YYYY-XXXXXXXX"]
    B --> C["Manager Assigns Repair Staff<br/>POST /api/v1/manager/complaints/:id/assign"]
    C --> D["Task Created (status: ASSIGNED)<br/>Complaint Updated (status: ASSIGNED)"]
    D --> E{"Manager Reassigns?<br/>(Only while Task is ASSIGNED)"}
    E -- "Yes (status === ASSIGNED)" --> D
    E -- "Blocked if IN_PROGRESS or COMPLETED" --> X["HTTP 409 Conflict"]
    D --> F["Repair Staff Starts Work<br/>PATCH /api/v1/worker/tasks/:id/status (IN_PROGRESS)"]
    F --> G["Task: IN_PROGRESS<br/>Complaint: IN_PROGRESS"]
    G --> H["Repair Staff Completes Work<br/>PATCH /api/v1/worker/tasks/:id/status (COMPLETED)"]
    H --> I["Task: COMPLETED (completedAt set)<br/>Complaint: RESOLVED (resolvedAt set)"]
    I --> J["Resident Submits Review<br/>POST /api/v1/complaints/:id/feedback<br/>(Rating 1-5 + Comment)"]
```

## Valid Status Transitions

### Task Status (`TaskStatus`)
| Current Status | Allowed Next Status | Triggered By | Side Effects |
| :--- | :--- | :--- | :--- |
| `ASSIGNED` | `IN_PROGRESS` | Assigned `WORKER` | Linked `Complaint.status` becomes `IN_PROGRESS`. |
| `IN_PROGRESS` | `COMPLETED` | Assigned `WORKER` | Sets `Task.completedAt`; linked `Complaint.status` becomes `RESOLVED` and sets `Complaint.resolvedAt`. |
| `COMPLETED` | *(none)* | — | Further updates rejected (`400 Bad Request`). |

*Note:* Direct `ASSIGNED → COMPLETED` skipping `IN_PROGRESS`, or reversing `COMPLETED → IN_PROGRESS`, is rejected by the backend (`worker.controller.js`).

### Reassignment Rules (`manager.controller.js`)
- If a complaint has no task yet (`PENDING`), `assignComplaintToWorker` creates a `Task` (`ASSIGNED`) and updates `Complaint.status` to `ASSIGNED` inside a transaction.
- If a task already exists, reassignment is allowed **only when `Task.status === 'ASSIGNED'`**.
- Attempting to reassign a task that is already `IN_PROGRESS` or `COMPLETED` is rejected atomically with **HTTP `409 Conflict`**.

### Feedback Rules (`complaint.controller.js`)
- Only the resident who created the complaint can submit feedback.
- Feedback is allowed **only when `Complaint.status === 'RESOLVED'`**.
- Rating must be an integer from `1` to `5`.
- Duplicate feedback on the same complaint is blocked by a unique constraint (`Feedback.complaintId`) and returns **HTTP `409 Conflict`**.
