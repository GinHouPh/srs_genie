---
tier: 1
role: business-invariants
depends-on: foundation/brief.md · foundation/glossary.md · domain/capabilities.md
feeds-into: contracts/api_contracts.md · contracts/database_schema.md · execution/tasks.md
updated: 2026-12-08
---

# Domain Rules & Business Invariants

## 1. Tickets & Visibility (`DR-001` – `DR-005`)

- **DR-001 (Tenant Isolation for Clients):** A `client` user may read and reply only to tickets belonging to their own `tenantId` (or `raisedBy === user.id` when `tenantId` is absent). `staff` and `admin` users may view and manage all tickets across tenants.
- **DR-002 (Internal Note Privacy):** Comments marked `isInternal = true` MUST NEVER be returned to or rendered for `client` users. Only `staff` and `admin` may create or view internal notes.
- **DR-003 (Customer-Editable Fields):** A `client` user may create tickets, add public replies/attachments, reopen resolved tickets (when allowed by settings), and submit CSAT feedback. Clients MUST NOT directly modify `slaId`, `assignedTo`, `teamId`, `isInternal` notes, or `statusCategory` directly except via allowed reopen/close actions.
- **DR-004 (Immutable Activity Audit):** Every change to ticket `status`, `priority`, `type`, `assignedTo`, `teamId`, or `slaId` MUST append an immutable `TicketActivity` record with `actorId`, `field`, `oldValue`, `newValue`, and `timestamp`.
- **DR-005 (Ticket Numbering):** Tickets receive a sequential human-readable ID (`TKT-0001`, `TKT-0002`, ...) alongside their internal UUID.

## 2. SLA & Working Hours (`DR-006` – `DR-010`)

- **DR-006 (Working Hours Only):** Only time inside configured `ServiceDay` working hours (excluding `Break` windows and `HolidayList` dates) counts toward SLA `response_by`, `resolution_by`, and elapsed business seconds.
- **DR-007 (Break Constraints):** Each `ServiceDay` row has at most one `Break` (`breakStart`, `breakEnd`), which MUST sit strictly inside that day's `startTime` and `endTime`.
- **DR-008 (Hold / Pause Clock):** When a ticket moves to a status with `statusCategory = 'Paused'` (e.g., `Waiting on Customer`, `On Hold`), `onHoldSince` is recorded and the SLA clock stops. On leaving `Paused`, elapsed business seconds between `onHoldSince` and resume are added to `totalHoldSeconds`, and `response_by`/`resolution_by` shift forward accordingly.
- **DR-009 (First Response Lock):** `firstRespondedOn` is stamped once—on the first `Public Reply` (`isInternal = false`) by a `staff` or `admin` user. Subsequent replies or internal notes do not overwrite `firstRespondedOn`.
- **DR-010 (Outside-Hours Banner):** When the current timestamp is outside the active SLA's working hours (or during a break/holiday), the Customer Portal displays an outside-hours notice with expected next working window.

## 3. Teams & Assignment Rules (`DR-011` – `DR-013`)

- **DR-011 (Active Agent Eligibility):** Only `staff`/`admin` users with `agentEnabled = true` and `availabilityStatus === 'Available'` are eligible for auto-assignment.
- **DR-012 (Assignment Rule Evaluation):** Enabled `AssignmentRule` records are evaluated in ascending `priority` order; the first matching rule assigns the ticket via `RoundRobin` (next eligible agent after `lastAssignedAgentId`) or `LoadBalancing` (eligible agent with fewest `Open` tickets).
- **DR-013 (Manual Override):** An agent or admin may manually reassign a ticket at any time; manual assignment logs a `TicketActivity` entry and does not get overwritten by creation-time rules.

## 4. Knowledge Base (`DR-014` – `DR-019`)

- **DR-014 (One-Level Subcategory Limit):** A `KBCategory` may have `parentCategoryId = null` (top-level) or point to a top-level `KBCategory` (subcategory). Nesting deeper than 1 level MUST be rejected.
- **DR-015 (Reserved `General` Category):** A system category named `General` always exists, cannot be renamed or deleted, and receives articles from any deleted top-level category. Deleting a subcategory moves its articles to its parent category.
- **DR-016 (Pinning Rules):** Only top-level categories (`parentCategoryId === null`) may be pinned. Only `Published` articles may be pinned; unpublishing or archiving an article automatically unpins it.
- **DR-017 (Article Access Enforcement):**
  - `Public`: readable by anyone (including unauthenticated/landing visitors if enabled, and all authenticated users).
  - `Customers`: readable by authenticated `client`, `staff`, and `admin` users.
  - `Private`: readable only by `staff` and `admin` users.
- **DR-018 (Derived Category Access):** A category is visible to a user if and only if they can read at least one `Published` article in that category or its subcategories (agents/admins see all categories for management).
- **DR-019 (Archive Preservation):** Archiving an article sets `status = 'Archived'` and clears `categoryId` (without deleting the record) so tickets citing it retain a valid reference. Restoring sets `status = 'Draft'`.
