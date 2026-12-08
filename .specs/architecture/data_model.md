---
tier: 2
role: conceptual-data-model
depends-on: domain/domain_rules.md · domain/capabilities.md
feeds-into: contracts/database_schema.md · contracts/api_contracts.md
updated: 2026-12-08
---

# Data Model

Normalized entity model covering all Frappe Helpdesk domain concepts natively in TypeScript & MySQL.

```mermaid
erDiagram
  HelpDeskCustomer ||--o{ HelpDeskTicket : raises
  HelpDeskTicket ||--o{ TicketComment : has
  HelpDeskTicket ||--o{ TicketActivity : logs
  HelpDeskTicket }o--|| TicketStatus : status
  HelpDeskTicket }o--|| TicketPriority : priority
  HelpDeskTicket }o--o| TicketType : type
  HelpDeskTicket }o--o| SLAPolicy : sla
  HelpDeskTicket }o--o| SupportTeam : team
  SLAPolicy ||--o{ SLAPriorityTarget : targets
  SLAPolicy ||--o{ ServiceDay : schedule
  SLAPolicy }o--o| HolidayList : holidays
  SupportTeam ||--o{ SupportAgent : members
  KBCategory ||--o{ KBCategory : subcategories
  KBCategory ||--o{ KBArticle : contains
  HelpDeskTicket ||--o{ CallLog : links
```

## Core Entities

1. **Ticket & Conversation:**
   - `HelpDeskTicket`: `id` (UUID), `ticketNumber` (`TKT-0001`), `subject`, `description`, `statusId`, `statusCategory` (`Open` | `Paused` | `Resolved`), `priorityId`, `typeId?`, `templateId?`, `customFields` (JSON), `source` (`Portal` | `Email` | `Phone`), `raisedByUserId`, `tenantId?`, `customerId?`, `assignedToUserId?`, `teamId?`, `slaId?`, `responseBy?`, `resolutionBy?`, `firstRespondedOn?`, `onHoldSince?`, `totalHoldSeconds`, `resolutionDate?`, `tags` (`string[]`), `linkedTicketIds` (`string[]`), `mergedIntoId?`, `csatRating?` (1–5), `csatFeedback?`, `createdAt`, `updatedAt`.
   - `TicketComment`: `id`, `ticketId`, `authorId`, `authorName`, `authorRole`, `body`, `isInternal` (boolean), `attachments` (`Attachment[]`), `reactions` (`Record<string, string[]>`), `citedArticleIds` (`string[]`), `createdAt`.
   - `TicketActivity`: `id`, `ticketId`, `actorId`, `actorName`, `field`, `oldValue`, `newValue`, `createdAt`.

2. **Config & Automation:**
   - `TicketStatus`: `id`, `name`, `statusCategory` (`Open` | `Paused` | `Resolved`), `color`, `isDefaultOpen`, `isDefaultReopen`.
   - `TicketPriority`: `id`, `name` (`Low` | `Medium` | `High` | `Urgent`), `sortOrder`, `color`.
   - `TicketType`: `id`, `name`, `description`.
   - `TicketTemplate`: `id`, `name`, `defaultTypeId?`, `defaultPriorityId?`, `fields` (`CustomFieldDef[]`).
   - `SupportTeam`: `id`, `name`, `description`, `agentIds` (`string[]`).
   - `SupportAgent`: `userId`, `name`, `email`, `availability` (`Available` | `Busy` | `Offline`), `teamIds` (`string[]`).
   - `AssignmentRule`: `id`, `name`, `enabled`, `priority` (order), `strategy` (`RoundRobin` | `LoadBalance`), `matchPriorityIds`, `matchTypeIds`, `teamId?`, `agentIds`, `lastAssignedAgentId?`.

3. **SLA & Calendar:**
   - `SLAPolicy`: `id`, `name`, `isDefault`, `enabled`, `holidayListId?`, `workingDays` (`ServiceDay[]`), `priorityTargets` (`SLAPriorityTarget[]` with `responseMinutes`, `resolutionMinutes`).
   - `ServiceDay`: `dayOfWeek` (0–6), `enabled`, `startTime` (`HH:mm`), `endTime` (`HH:mm`), `breakStart?`, `breakEnd?`.
   - `HolidayList`: `id`, `name`, `dates` (`YYYY-MM-DD[]`).

4. **Knowledge Base & Productivity:**
   - `KBCategory`: `id`, `name`, `slug`, `description`, `parentCategoryId?`, `isPinned`, `pinOrder`, `isSystemGeneral` (boolean).
   - `KBArticle`: `id`, `title`, `slug`, `content`, `categoryId?`, `authorId`, `status` (`Draft` | `Published` | `Archived`), `access` (`Public` | `Customers` | `Private`), `weight`, `isPinned`, `pinOrder`, `views`, `helpfulCount`, `notHelpfulCount`, `votedUserIds` (`string[]`), `createdAt`, `updatedAt`.
   - `KBSearchConfig`: `stopwords` (`string[]`), `synonyms` (`string[][]`).
   - `SavedReply`: `id`, `title`, `body`, `scope` (`Personal` | `Team`), `ownerUserId?`, `teamId?`.
   - `CustomView`: `id`, `name`, `ownerUserId`, `filters` (JSON), `sortBy`, `columns` (`string[]`).
   - `HelpDeskNotification`: `id`, `userId`, `ticketId?`, `title`, `message`, `isRead`, `createdAt`.

5. **Customers, Email & Call Logs:**
   - `HelpDeskCustomer`: `id`, `name`, `tenantId`, `domain?`, `memberUserIds` (`string[]`), `notes?`.
   - `HelpDeskIntegrationConfig`: `outgoingEmailEnabled`, `fromEmail`, `inboundWebhookSecret`, `callWebhookSecret`, `allowClientReopen`, `defaultTicketStatusId`, `reopenStatusId`.
   - `CallLog`: `id`, `direction` (`Inbound` | `Outbound`), `callerNumber`, `calleeNumber`, `durationSeconds`, `status` (`Completed` | `Missed` | `Voicemail`), `ticketId?`, `customerId?`, `agentUserId?`, `notes`, `createdAt`.
