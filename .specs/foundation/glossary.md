---
tier: 0
role: domain-glossary
depends-on: foundation/brief.md
feeds-into: all-specs
updated: 2026-12-08
---

# Domain Glossary

Canonical terms for the `srs_genie` HelpDesk module, aligned with `D:\repos\Frappe\helpdesk\CONTEXT.md`.

## Tickets & Conversations

- **Ticket:** A tracked customer/client support request with a unique ID (e.g., `TKT-0001`), subject, description, status, priority, type, source, optional assignee/team, and SLA clocks.
- **Source:** The channel a ticket came in through: `Portal`, `Email`, or `Phone` (tickets raised by an agent from the desk count as `Portal`).
- **Status Category:** Broad lifecycle bucket of a ticket status: `Open` (active work), `Paused` (waiting on customer / on hold — pauses SLA), or `Resolved` (closed/completed).
- **Public Reply:** A message on a ticket visible to both the customer/client and support agents.
- **Internal Note:** A private comment on a ticket visible only to `staff` and `admin` agents, never to `client` users.
- **Ticket Activity:** Immutable audit entry recording field changes (status, priority, assignee, SLA breach, merge/split).
- **Ticket Template:** A reusable form schema defining custom fields and default type/priority for specific issue categories.
- **CSAT Feedback:** Post-resolution customer satisfaction rating and optional comment submitted by the client.

## Teams, Agents & Assignment

- **Support Agent:** A `staff` or `admin` user in `srs_genie` enabled to handle tickets, with an availability status (`Available`, `Busy`, `Offline`).
- **Support Team:** A named group of Support Agents (e.g., `Billing Support`, `Technical Support`) used for ticket routing and scoped Saved Replies.
- **Assignment Rule:** An automated rule matching ticket attributes (priority, type, team, keywords) to assign an agent via Round Robin or Load Balancing.
- **Saved Reply:** A pre-written response template (personal or team-scoped) supporting variable placeholders (e.g., `{{customer_name}}`, `{{ticket_id}}`).
- **Custom View:** A saved filter, sort, and column configuration on the ticket list (`hd_view` equivalent).

## SLA & Working Hours

- **SLA (Service Level Agreement):** A policy defining First Response and Resolution time targets per Ticket Priority, bound to a Working Hours schedule and Holiday List.
- **Working Hours:** Per-weekday start and end times on an SLA policy. Only working hours count toward SLA due dates and elapsed times.
- **Break:** An optional single pause inside a workday (e.g., lunch) strictly within working hours; the SLA clock stops during breaks.
- **Holiday List:** Calendar dates excluded from SLA working hours.
- **First Response Time / Due (`response_by`):** Target timestamp for the first agent Public Reply.
- **Resolution Time / Due (`resolution_by`):** Target timestamp for the ticket reaching a `Resolved` status category.

## Knowledge Base

- **Article:** A help page belonging to at most one Category or Subcategory, with an Access level, Status (`Draft`, `Published`, `Archived`), and Weight.
- **Category:** A top-level group of Articles shown on the Knowledge Base home; can hold Subcategories.
- **Subcategory:** A Category nested one level under a top-level Category (cannot nest further). Deleting it moves its Articles to its parent Category.
- **General:** The reserved top-level Category that receives Articles of a deleted Category; cannot be renamed or deleted.
- **Pinned Category / Pinned Article:** Top-level Category or Published Article featured in a chosen order on the KB home.
- **Article Weight:** Whole number controlling sort order inside a Category (heavier lists first).
- **Access:** Who can read an Article: `Public` (anyone), `Customers` (signed-in `client`/`staff`/`admin`), or `Private` (`staff`/`admin` agents only).
- **Archived Article:** An Article removed from public/customer browsing without deleting it so existing ticket citations remain valid.
