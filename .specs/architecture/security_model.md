---
tier: 2
role: security-and-rbac
depends-on: foundation/brief.md · domain/domain_rules.md
feeds-into: contracts/api_contracts.md · architecture/system_design.md
updated: 2026-12-08
---

# Security Model & Permission Matrix

## 1. Permission Matrix

| Resource / Action | Guest (Unauth) | Client (`client`) | Support Agent (`staff`) | Support Admin (`admin`) |
|---|---|---|---|---|
| **Create Ticket** | No | Yes (own/tenant) | Yes | Yes |
| **Read Ticket** | No | Own `tenantId` / `raisedBy` only | All | All |
| **Update Ticket Status/Priority/Assignee** | No | Reopen/Close own only | Yes | Yes |
| **Post Public Reply** | No | Own/tenant tickets | All | All |
| **Create / Read Internal Note (`isInternal`)** | No | **NEVER** | Yes | Yes |
| **Submit CSAT Feedback** | No | Own/tenant resolved tickets | No | No |
| **Bulk Actions / Merge / Split** | No | No | Yes | Yes |
| **Saved Replies / Custom Views** | No | No | Yes (own + team) | Yes (all) |
| **KB Read (`Public`)** | Yes | Yes | Yes | Yes |
| **KB Read (`Customers`)** | No | Yes | Yes | Yes |
| **KB Read (`Private`)** | No | **NEVER** | Yes | Yes |
| **KB Create / Edit / Publish / Archive** | No | No | Yes | Yes |
| **Analytics & Call Logs** | No | No | Yes | Yes |
| **SLA, Teams, Assignment, Templates, Webhooks** | No | No | Read-only | Full CRUD |

## 2. Threat Model & Mitigations

- **Broken Object Level Authorization (BOLA / Cross-Tenant Read):**
  - *Mitigation:* Every `/api/helpdesk/tickets/*` query and `helpdeskStore` selector scopes `client` users by `ticket.tenantId === user.tenantId || ticket.raisedByUserId === user.id`.
- **Internal Note / Private KB Leakage:**
  - *Mitigation:* Server PHP endpoints strip `isInternal === true` comments and `access === 'Private'` articles before serializing JSON for `client` sessions; frontend selectors enforce the same filter as defense-in-depth.
- **Stored XSS via Markdown:**
  - *Mitigation:* Render ticket bodies, comments, and KB articles strictly with `react-markdown` (HTML disabled by default) and sanitize attachment URLs (`https://`, `http://`, or `data:image/*` only).
- **Unauthenticated Webhook Spoofing (`/api/helpdesk/email-webhook`, `/api/helpdesk/call-logs`):**
  - *Mitigation:* Require `X-HelpDesk-Secret` header matching configured `inboundWebhookSecret` / `callWebhookSecret` (constant-time comparison in PHP).
