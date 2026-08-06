# Role-Based Access Control (RBAC) & Permission Matrix

VeriReview AI supports four distinct system roles: **EMPLOYEE**, **MANAGER**, **HR_ADMIN**, and **SYSTEM**.

## Permission Matrix

| Role | View Access | Submission Actions | Review / Decision Actions | Audit & Admin Access |
|---|---|---|---|---|
| **EMPLOYEE** | Own finalized reports, own submitted feedback, own review progress | Self-assessment, Peer feedback | None (cannot edit or approve claims) | None |
| **MANAGER** | Direct team member reviews, team draft & final reports, team evidence | Manager feedback, Goals, Project outcomes, Meeting notes | Accept, edit, reject claim candidates; finalize team reports | Team-level review progress |
| **HR_ADMIN** | All employees, all review cycles, all draft & final reports | All feedback types | All review actions + Reopen review cycle | Full immutable audit log, Ingestion Issues queue, Ops Queue, System agents health |
| **SYSTEM** | Pipeline execution scope | Automated normalized evidence creation | AI Agent pipeline processing | Immutable audit trail generation |

## Isolation & Enforcement
- Enforced at both the Express API middleware layer (`backend/middleware/rbac.ts`) and database Row-Level Security (RLS) policies.
- Direct API calls attempting cross-employee access outside role scope return HTTP `403 Forbidden`.

## Agent Orchestration & Audit Event Types

### `agent_decision` Audit Event Type
The system records two distinct levels of agent activity in the immutable audit log:
- **`agent_run`**: Technical telemetry tracking execution duration, status (`SUCCEEDED`, `FAILED`), and confidence scores for each individual agent (Collector, Retrieval, Bias Detection, Synthesis).
- **`agent_decision`**: High-level consequential orchestration decisions made by the **Planner Agent**. Each decision logs the chosen tool, prompt/turn reasoning summary, before/after states, and parameters.

### Non-Linear Agent Orchestration Flow
Unlike fixed linear pipelines, the **Planner Agent** dynamically evaluates review cycle state on every turn and makes consequential, non-linear decisions:

1. **Evidence Request Loop (`request_more_evidence`)**:
   - When claim coverage floor check (`apply-floor.ts`) or Retrieval stage reports `INSUFFICIENT_EVIDENCE` for a claim candidate (confidence < 0.30), the Planner issues an evidence request.
   - Creates an entry in the `evidence_requests` table, notifies the manager/org via notifications, and pauses the pipeline for that claim/cycle (`NEEDS_EVIDENCE`) rather than writing incomplete or hallucinated data into the report.

2. **Bias Remediation Re-Synthesis (`run_synthesis`)**:
   - When Bias Detection identifies any **HIGH severity** bias flag (e.g. Recency Bias, Single-Source Reliance), the Planner calls `run_synthesis` with explicit remediation instructions appended to the prompt (e.g., `"address the following flagged claims before drafting: [...]"`).
   - Ensures biased claims are explicitly calibrated or mitigated before placing the draft into human review.

3. **Human Escalation (`escalate_to_human`)**:
   - Unrecoverable errors or persistent failures escalate the review cycle directly to the Operations Queue for human intervention.

