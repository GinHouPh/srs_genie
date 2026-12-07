import { DomainSpecsOverrides, ProjectInput, SRSFormData, VibeTask } from '../types';
import { cloneSpecsTemplateForProject } from './specsTemplateRepository';

/**
 * Extracts a matching section from the frontier AI model's draft text
 */
export function extractSectionFromDraft(draft: string | undefined, keywords: string[]): string {
  if (!draft) return '';
  const lines = draft.split('\n');
  let capturing = false;
  let captureLevel = 0;
  const captured: string[] = [];

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,3})\s+(.+)/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const lower = headingMatch[2].toLowerCase();
      const matches = keywords.some(kw => lower.includes(kw.toLowerCase()));
      if (!capturing && matches) {
        capturing = true;
        captureLevel = level;
        captured.push(line);
        continue;
      } else if (capturing && level <= captureLevel) {
        break;
      }
    }
    if (capturing) {
      captured.push(line);
    }
  }

  // Require meaningful body content beyond a bare heading
  const bodyLines = captured.slice(1).filter(l => l.trim().length > 0);
  if (bodyLines.length < 2) return '';
  return captured.join('\n').trim();
}

/**
 * Generates bespoke, authentic domain terminology tailored to the target industry
 */
export function getIndustryGlossary(industry: string): { term: string; definition: string; context: string }[] {
  const ind = (industry || '').toLowerCase();

  if (ind.includes('logistics') || ind.includes('transport') || ind.includes('fleet') || ind.includes('supply')) {
    return [
      { term: 'Waybill / Bill of Lading (BOL)', definition: 'Legally binding freight contract detailing consignor, consignee, cargo weight, and chain of custody.', context: 'Digitally signed on pickup and delivery with SHA-256 integrity hash.' },
      { term: 'Telematics Ingestion', definition: 'Continuous IoT stream of vehicle GPS location, speed, fuel telemetry, and driver duty hours.', context: 'Ingested via MQTT / Kafka into Redis time-series with 10s P99 latency.' },
      { term: 'Demurrage & Detention', definition: 'Financial penalty accrued when terminal, port, or warehouse loading exceeds free detention window.', context: 'Auto-calculated in settlement module against verified carrier SLAs.' },
      { term: 'Consignee Verification', definition: 'The designated receiver authorized to accept cargo transfer upon delivery.', context: 'Requires OTP SMS verification or biometric geo-fence confirmation.' },
      { term: 'LTL / Multi-Drop Manifest', definition: 'Consolidated route schedule combining multiple smaller freight parcels into one vehicle load.', context: 'Optimized via vehicle routing algorithms (VRP) to minimize route mileage.' },
      { term: 'Proof of Delivery (POD)', definition: 'Cryptographically sealed confirmation including receiver signature, timestamped GPS, and cargo photo.', context: 'Stored immutably in S3/GCS with signed URLs.' }
    ];
  }

  if (ind.includes('commerce') || ind.includes('retail') || ind.includes('shop') || ind.includes('marketplace')) {
    return [
      { term: 'Stock Keeping Unit (SKU)', definition: 'Unique alphanumeric code assigned to distinct merchandise variants (size, color, material).', context: 'Indexed in PostgreSQL with composite key (tenant_id, sku).' },
      { term: 'Cart Abandonment Funnel', definition: 'Pipeline tracking cart creation through checkout drop-off for retargeting campaigns.', context: 'Triggers automated event worker via Redis queue after 30 mins of inactivity.' },
      { term: 'Gross Merchandise Value (GMV)', definition: 'Total monetary value of processed orders over a given reporting period prior to discounts or returns.', context: 'Computed in real-time analytics aggregation views.' },
      { term: 'PCI-DSS Tokenization Vault', definition: 'Secure token exchange where sensitive PAN data is replaced by stateless surrogate tokens.', context: 'Card numbers NEVER touch core application memory or persistence layers.' },
      { term: 'Return Merchandise Auth (RMA)', definition: 'State machine governing return eligibility, barcode label generation, inspection, and refund release.', context: 'Enforces invariant state progression: Requested -> Approved -> Received -> Inspected -> Refunded.' }
    ];
  }

  if (ind.includes('health') || ind.includes('medical') || ind.includes('patient') || ind.includes('pharma')) {
    return [
      { term: 'Protected Health Information (PHI)', definition: 'Individually identifiable health data regulated under HIPAA and regional medical privacy statutes.', context: 'Encrypted with column-level AES-256-GCM using dedicated customer-managed KMS keys.' },
      { term: 'Electronic Health Record (EHR)', definition: 'Longitudinal digital record of patient encounters, vitals, prescriptions, and lab diagnostics.', context: 'Interoperable via HL7 FHIR v4 JSON APIs.' },
      { term: 'Provider NPI Registry', definition: '10-digit National Provider Identifier uniquely certifying licensed healthcare practitioners.', context: 'Validated against national registry on practitioner onboarding.' },
      { term: 'Telehealth Encounter Room', definition: 'WebRTC end-to-end encrypted video/audio session with real-time clinical notes recording.', context: 'Session keys destroyed immediately following consultation termination.' }
    ];
  }

  if (ind.includes('finance') || ind.includes('bank') || ind.includes('fintech') || ind.includes('payment')) {
    return [
      { term: 'Double-Entry Accounting Ledger', definition: 'Bookkeeping standard where every transaction creates equal and balancing debit and credit entries.', context: 'Enforced at DB constraint level: SUM(debit) == SUM(credit) in every transaction.' },
      { term: 'Automated Bank Reconciliation', definition: 'Systematic matching of internal ledger transactions with external settlement bank statements.', context: 'Daily batch job flagging variance anomalies > 0.01 currency units.' },
      { term: 'KYC / AML Screening Pipeline', definition: 'Know Your Customer and Anti-Money Laundering regulatory verification on onboarding.', context: 'Must transition to "verified" before disbursement capabilities are unlocked.' },
      { term: 'Escrow Vault Partition', definition: 'Multi-party conditional fund holding released solely upon verifiable delivery triggers.', context: 'Enforced by dual-authorization cryptographic signatures.' }
    ];
  }

  // Default Enterprise SaaS domain terms
  return [
    { term: 'Tenant Partition', definition: 'Strict logical boundary isolating an organization\'s datasets, encryption keys, and configurations.', context: 'Enforced via Row-Level Security (RLS) and query middleware.' },
    { term: 'Sliding Session Token', definition: 'Short-lived JWT (15 mins) that automatically renews during active user interaction.', context: 'Backed by rotating refresh tokens stored in secure HttpOnly SameSite=Strict cookies.' },
    { term: 'Idempotency Key', definition: 'Client-generated UUID transmitted in HTTP headers to prevent duplicate executions on network retry.', context: 'Stored in Redis cache with 24-hour expiration.' },
    { term: 'Model Context Protocol (MCP)', definition: 'Standardized RPC protocol exposing specification tools to autonomous AI coding agents.', context: 'Directly consumed by Cursor, Windsurf, and Claude Code.' }
  ];
}

/**
 * Detects whether the project has a user-facing UI based on system_type and frontend_stack.
 */
export function detectHasUi(fd: SRSFormData): boolean {
  const rawTypes = fd['system_type']?.['application_type'];
  const typesList = Array.isArray(rawTypes)
    ? rawTypes.map(t => String(t).toLowerCase())
    : rawTypes
    ? [String(rawTypes).toLowerCase()]
    : [];

  if (typesList.length === 0) return true;
  const uiIndicators = ['web', 'mobile', 'desktop', 'pwa', 'frontend', 'portal', 'saas', 'dashboard', 'app'];
  const hasExplicitUiType = typesList.some(t => uiIndicators.some(ind => t.includes(ind)));
  if (hasExplicitUiType) return true;

  const headlessOnly = typesList.every(t =>
    t.includes('api only') || t.includes('backend') || t.includes('cli') || t.includes('worker') || t.includes('microservice')
  );
  return !headlessOnly;
}

/**
 * Scores the 6 system2specs profile factors (0-2 each) to determine Light | Standard | Deep.
 */
export function detectProjectProfile(fd: SRSFormData): 'Light' | 'Standard' | 'Deep' {
  let score = 0;
  const appTypes = Array.isArray(fd['system_type']?.['application_type']) ? fd['system_type']!['application_type'] as string[] : [];
  const compliance = Array.isArray(fd['security']?.['compliance_standards']) ? fd['security']!['compliance_standards'] as string[] : [];
  const ecom = Array.isArray(fd['core_features']?.['ecommerce_features']) ? fd['core_features']!['ecommerce_features'] as string[] : [];
  const userMgmt = Array.isArray(fd['core_features']?.['user_management']) ? fd['core_features']!['user_management'] as string[] : [];

  if (appTypes.length > 1) score += 2;
  else if (appTypes.length === 1) score += 1;
  if (compliance.length >= 2) score += 2;
  else if (compliance.length === 1) score += 1;
  if (ecom.length > 0) score += 2;
  if (userMgmt.length >= 2) score += 1;
  if ((fd['project_overview']?.['project_summary'] as string || '').length > 500) score += 1;
  if (fd['deployment']?.['cloud_provider']) score += 1;

  if (score <= 3) return 'Light';
  if (score <= 7) return 'Standard';
  return 'Deep';
}

/**
 * Builds the complete system2specs v2.0.0 canonical .specs hierarchy
 */
export function buildCanonicalSpecsSuite(
  input: ProjectInput,
  dynamicTasks: VibeTask[],
  draftText: string | undefined,
  recordFileCallback?: (path: string, tier: string, title: string, content: string) => void,
  domainOverrides?: DomainSpecsOverrides
): Record<string, string> {
  const fd = input.formData || {};
  const projectName = input.name || (fd['project_overview']?.['project_name'] as string) || 'Modern Web Application';
  const baseTemplates = cloneSpecsTemplateForProject(projectName);
  const files: Record<string, string> = { ...baseTemplates };
  const recordedPaths = new Set<string>();

  const recordFile = (path: string, tier: string, title: string, content: string) => {
    files[path] = content;
    recordedPaths.add(path);
    if (recordFileCallback) {
      recordFileCallback(path, tier, title, content);
    }
  };

  const industry = (fd['project_overview']?.['industry'] as string) || 'Technology & Software';
  const projectType = (fd['project_overview']?.['project_type'] as string) || 'Full-Scale Production System';
  const projectSummary = (fd['project_overview']?.['project_summary'] as string) || '';
  const attachedFileName = (fd['project_overview']?.['project_summary_file_name'] as string) || '';
  const appTypes = Array.isArray(fd['system_type']?.['application_type'])
    ? (fd['system_type']?.['application_type'] as string[]).join(', ')
    : (fd['system_type']?.['application_type'] as string) || 'Web Application (React + Node.js)';
  const targetUsers = Array.isArray(fd['project_overview']?.['target_users'])
    ? (fd['project_overview']?.['target_users'] as string[]).join(', ')
    : (fd['project_overview']?.['target_users'] as string) || 'End Users, Administrators, Operations Managers';
  const timeline = (fd['project_overview']?.['expected_timeline'] as string) || '3-4 months';
  const budget = (fd['project_overview']?.['budget_range'] as string) || '$25,000 - $50,000';

  const userMgmt = Array.isArray(fd['core_features']?.['user_management'])
    ? (fd['core_features']?.['user_management'] as string[]).join(', ')
    : 'Registration, JWT Auth, Role-based Access Control (RBAC), MFA';
  const ecom = Array.isArray(fd['core_features']?.['ecommerce_features'])
    ? (fd['core_features']?.['ecommerce_features'] as string[]).join(', ')
    : 'Cashfree / Stripe Instant Billing, Subscriptions, Automated Invoicing';
  const comms = Array.isArray(fd['core_features']?.['communication_features'])
    ? (fd['core_features']?.['communication_features'] as string[]).join(', ')
    : 'In-app Notifications, Email Alerts (SendGrid), Webhook Events';
  const security = Array.isArray(fd['security']?.['compliance_standards'])
    ? (fd['security']?.['compliance_standards'] as string[]).join(', ')
    : 'GDPR, OWASP Top 10, SOC 2 Type II, ISO 27001';
  const database = (fd['technical_requirements']?.['database_preference'] as string) || 'PostgreSQL 16 + Redis 7';
  const backend = (fd['technical_requirements']?.['backend_stack'] as string) || 'Node.js 22 LTS / Express TypeScript';
  const frontend = (fd['technical_requirements']?.['frontend_stack'] as string) || 'React 19 / TypeScript / Tailwind CSS';
  const hosting = (fd['deployment']?.['cloud_provider'] as string) || 'Serverbyt Cloud StackCP / Docker Containers';
  const archPattern = (fd['architecture']?.['architecture_pattern'] as string) || 'Modular Monolith with Domain-Driven Partitioning';
  const apiStyle = (fd['architecture']?.['api_style'] as string) || 'RESTful JSON / OpenAPI 3.1';
  const cachingStrategy = (fd['technical_requirements']?.['caching_strategy'] as string) || 'Redis L2 Cache with Cache-Aside Strategy';

  const dateStr = new Date().toISOString().split('T')[0];
  const hasUi = domainOverrides?.hasUi ?? detectHasUi(fd);
  const profile = domainOverrides?.profile ?? detectProjectProfile(fd);
  const plans = domainOverrides?.strategicPlans || {};
  const prdPlan = plans['PRD.md'] || '';
  const archPlan = plans['architecture.md'] || '';
  const techPlan = plans['tech_spec.md'] || '';
  const riskPlan = plans['risk_management.md'] || '';
  const roadmapPlan = plans['roadmap_resourceplan.md'] || '';
  const deployPlan = plans['deployment_releaseplan.md'] || '';
  const designsPlan = plans['designs.md'] || '';

  // Extract sections from frontier AI draft if available
  const aiExecutiveVision = extractSectionFromDraft(draftText, ['executive', 'vision', 'scope', 'architecture classification']);
  const aiDomainInvariants = extractSectionFromDraft(draftText, ['domain', 'entities', 'invariants', 'business rules']);
  const aiSecurityModel = extractSectionFromDraft(draftText, ['security', 'access', 'rbac', 'permission']);
  const aiSystemDesign = extractSectionFromDraft(draftText, ['system', 'architecture', 'component', 'layer']);
  const aiDatabaseSchema = extractSectionFromDraft(draftText, ['database', 'schema', 'relational', 'ddl', 'migrations']);
  const aiApiContracts = extractSectionFromDraft(draftText, ['api & integration', 'api contracts', 'rest api', 'endpoints']);
  const aiUiContracts = extractSectionFromDraft(draftText, ['ui', 'ux', 'frontend', 'route', 'components']);
  const aiTestingVerification = extractSectionFromDraft(draftText, ['verification', 'testing', 'quality', 'pyramid']);

  const industryGlossary = getIndustryGlossary(industry);

  // 0. AGENTS.md (Root Universal Manifest — preserved from system2specs v2.0.0 template)
  if (baseTemplates['AGENTS.md']) {
    recordFile('AGENTS.md', 'Root', 'Universal Agent Directives & Manifest', baseTemplates['AGENTS.md']);
  }

  // 1. _index.md (Derived from system2specs v2.0.0 template with project summary injected)
  const indexSummaryBlock = `**${projectName}** — ${projectType} engineered for the **${industry}** sector, providing ${targetUsers} with ${archPattern} workflows.\n\n**Stack:** ${backend} · ${database} · ${frontend} · hosted on ${hosting}${projectSummary.trim() ? `\n\n> **Build Vision:** ${projectSummary.trim().replace(/\n+/g, ' ').slice(0, 320)}${projectSummary.trim().length > 320 ? '...' : ''}` : ''}`;
  const populatedIndex = (baseTemplates['_index.md'] || '')
    .replace(/\*\*\[Project name\]\*\* — \[one-line description\]\r?\n\r?\n\*\*Stack:\*\* \[e\.g\.[^\]]+\]/, indexSummaryBlock)
    .replace('<!-- Replace this paragraph with a 3–5 sentence description of the product. -->', '')
    .replace('<!-- What does it do, who uses it, what problem does it solve, what is the core tech stack. -->', '');
  recordFile('_index.md', 'Entry', 'Project Index & Navigation Manifest', populatedIndex);

  // 2. foundation/brief.md
  recordFile('foundation/brief.md', 'Tier 0', 'Product Brief', `---
tier: 0
role: source-of-truth
owner: human
triggers-regen: all tiers below
updated: ${dateStr}
---

# Product Brief: ${projectName}

> **AI Directive:** This document represents the authoritative root source of truth.
> Do not infer capabilities or scope not explicitly outlined here. Every downstream specification derives from this brief.

---

## 1. Product Vision & Value Proposition

**${projectName}** is an enterprise-grade platform developed for the **${industry}** sector.
It empowers **${targetUsers}** by eliminating manual operational overhead, providing automated workflow execution, and guaranteeing continuous multi-tenant data isolation.

${projectSummary.trim() ? `### User-Provided Build Specification & Project Summary
${attachedFileName ? `> *Source Document: Attached file \`${attachedFileName}\`*\n\n` : ''}${projectSummary.trim()}

` : ''}### Core Value Drivers:
- **Operational Automation:** Streamlines ${userMgmt} and automated business workflows.
- **Financial Integrity:** Seamless ${ecom} with automated tax calculation and invoice reconciliation.
- **Unified Communications:** ${comms} with multi-channel event broadcasting.
- **Enterprise Security:** Built to satisfy ${security} standards from day one.

---

## 2. User Roles & Persona Matrix

| Role | Primary Responsibilities | Core Workflows | Pain Points Resolved |
|:---|:---|:---|:---|
| **Standard User / Customer** | Day-to-day platform interaction | Self-service onboarding, item creation, order tracking | Eliminates slow manual approvals and friction |
| **Team / Operations Manager** | Workspace management & team coordination | Role assignments, approval flows, operational dashboards | Provides real-time visibility across workflows |
| **Tenant Administrator** | Workspace governance & billing | Plan upgrades, payment methods, VAT invoices, audit logs | Prevents quota exhaustion and unexpected billing |
| **Super Admin / Platform Lead** | Global platform health & configuration | Global telemetry, revenue metrics, provider configs | Centralized governance with zero downtime |

---

## 3. Non-Negotiable Engineering Constraints

- **Latency SLA:** P95 API response times under **200ms** across all core transactional paths.
- **Availability Target:** **99.9% uptime SLA** with automated container health-checks and self-healing.
- **Tenant Partitioning:** Zero-tolerance data bleed across tenant partitions enforced via database Row-Level Security (RLS).
- **Compliance Baseline:** Enforce **${security}** controls, AES-256 data-at-rest encryption, and TLS 1.3 in-transit.
- **Recovery Targets:** Recovery Point Objective (RPO) < 5 minutes; Recovery Time Objective (RTO) < 15 minutes.

---

## 4. Release Scope & Boundaries

### In-Scope (Phase 1 / MVP):
- Complete self-service tenant registration and authentication.
- Core business resource management and status progression.
- Automated billing integration and downloadable invoices.
- Model Context Protocol (MCP) server integration for Cursor, Windsurf, and Claude Code.
- Automated testing suites (Vitest, Supertest, Playwright) achieving 85%+ coverage.

### Explicitly Out-of-Scope (Deferred to v2.0):
- Legacy native desktop wrappers (Windows 7 / legacy macOS).
- Multi-region active-active database replication.
- Physical hardware telemetry gateways without IP connectivity.

${aiExecutiveVision ? `\n---\n\n## 5. Frontier AI Architectural Directives\n\n${aiExecutiveVision}\n` : ''}
`);

  // 3. foundation/glossary.md
  recordFile('foundation/glossary.md', 'Tier 0', 'Domain Glossary', `---
tier: 0
role: canonical-vocabulary
owner: human
triggers-regen: consistency check across all specs
updated: ${dateStr}
---

# Domain Glossary & Vocabulary Standard: ${projectName}

> **AI Directive:** Use only the canonical terms defined below in code, schemas, and specifications.
> Synonyms or informal terms must be mapped to their canonical equivalents to prevent terminology drift.

---

## Industry & Domain Terminology (${industry})

| Canonical Term | Definition | Technical Context & Invariant Rules |
|:---|:---|:---|
${industryGlossary.map(g => `| **${g.term}** | ${g.definition} | ${g.context} |`).join('\n')}

---

## Architectural & System Acronyms

| Acronym | Canonical Expansion | Engineering Context |
|:---|:---|:---|
| **RBAC** | Role-Based Access Control | Permission matrix mapping roles (Viewer, Member, Admin, Super Admin) to resources |
| **RLS** | Row-Level Security | PostgreSQL database-level isolation filtering queries by current \`tenant_id\` |
| **JWT** | JSON Web Token | Stateless sliding bearer tokens signed with asymmetric keys (RS256) |
| **MCP** | Model Context Protocol | Standardized RPC protocol allowing AI agents to query specifications and code context |
| **ADR** | Architecture Decision Record | Immutable record documenting significant technical choices and consequences |
| **P95 / P99** | 95th / 99th Percentile | Latency thresholds ensuring the majority of requests meet performance SLAs |
| **ACID** | Atomicity, Consistency, Isolation, Durability | Database transaction guarantees preventing partial data corruption |
`);

  // 4. domain/user_stories.md
  recordFile('domain/user_stories.md', 'Tier 1', 'User Stories & Acceptance Criteria', `---
tier: 1
role: user-stories
depends-on: foundation/brief.md
updated: ${dateStr}
---

# User Stories & Gherkin Acceptance Criteria: ${projectName}

### US-001: Multi-Tenant Registration & Onboarding
**As an** organization manager  
**I want to** register an account with email, password, and company name  
**So that** an isolated workspace and tenant database partition are provisioned automatically.

\`\`\`gherkin
Scenario: Successful organization registration
  Given a visitor submits a valid registration payload with email "lead@company.com" and password
  When the registration endpoint is executed
  Then a new Tenant record with status "active" is provisioned
  And a User record with role "admin" is linked to the tenant
  And a verification email containing a secure one-time token is dispatched
  And an HTTP 201 Created status with session tokens is returned

Scenario: Duplicate email rejection
  Given a user with email "lead@company.com" already exists in the system
  When another registration request with the same email is submitted
  Then the system returns HTTP 409 Conflict with code "EMAIL_ALREADY_REGISTERED"
  And no duplicate records or tenant workspaces are created
\`\`\`

---

### US-002: Core Resource Lifecycle Management
**As an** authenticated team member  
**I want to** create, view, update, and search our operational domain records  
**So that** business operations progress accurately through their lifecycle.

\`\`\`gherkin
Scenario: Create and transition domain resource
  Given an authenticated user with role "member" or "admin"
  When they submit a valid resource payload with title and required attributes
  Then the resource is created in status "draft" linked to the user's "tenant_id"
  When the user executes the "publish" or "activate" mutation
  Then the state machine transitions status to "active"
  And an audit log entry is written with timestamp and user ID
\`\`\`

---

### US-003: Subscription & Automated Billing Management
**As a** tenant administrator  
**I want to** upgrade our plan, manage billing details, and download invoices  
**So that** our team retains uninterrupted access to platform quotas.

\`\`\`gherkin
Scenario: Plan upgrade with webhook confirmation
  Given a tenant administrator on the "free" tier
  When they select the "pro" plan and complete payment via Cashfree / Stripe
  Then an external webhook is received with valid HMAC-SHA256 signature
  And the tenant's plan attribute is upgraded to "pro"
  And the quota limit is immediately adjusted to the pro entitlement
  And an automated tax invoice PDF is generated and emailed to the billing contact
\`\`\`

---

### US-004: Role-Based Access Enforcement
**As a** security administrator  
**I want** unauthorized actions to be blocked before execution  
**So that** sensitive data and administrative controls are protected.

\`\`\`gherkin
Scenario: Viewer attempts mutating action
  Given an authenticated user assigned the role "viewer"
  When they attempt to execute a POST, PUT, or DELETE request on protected resources
  Then the RBAC middleware intercepts the request
  And returns HTTP 403 Forbidden with code "INSUFFICIENT_PERMISSIONS"
  And the violation is recorded in the security audit stream
\`\`\`
`);

  // 5. domain/domain_rules.md
  recordFile('domain/domain_rules.md', 'Tier 1', 'Business Rules & Invariants', `---
tier: 1
role: business-invariants
depends-on: foundation/brief.md
updated: ${dateStr}
---

# Domain Invariants & Business Rules: ${projectName}

> **AI Directive:** These rules are non-negotiable system invariants. Code generation that violates
> any domain rule must be flagged and rejected by automated test assertions.

---

## Invariant Catalog

### DR-001: Zero-Tolerance Multi-Tenant Partitioning
Every database query, insert, update, and delete MUST include an explicit \`tenant_id\` condition.
Cross-tenant data exposure is categorized as a P0 security incident. Database Row-Level Security (RLS) policies serve as defense-in-depth behind application middleware.

### DR-002: Idempotent Payment & Mutation Operations
All payment charges, subscription changes, and mutating API calls must accept an \`Idempotency-Key\` HTTP header.
If a duplicate request is received within 24 hours with an identical key, the server must return the cached original response without re-executing business logic.

### DR-003: Immutability of Security & Financial Audit Logs
Audit log entries (\`audit_logs\`) and completed invoice records are append-only.
No user role, including platform Super Admin, possesses permission to execute \`UPDATE\` or \`DELETE\` statements on audit tables.

### DR-004: Quota & Entitlement Hard Gates
When a tenant consumes 100% of their allocated monthly specification or resource quota, subsequent requests must return \`HTTP 402 Payment Required\` with upgrade links rather than failing silently or causing unexpected charges.

### DR-005: State Machine Transition Integrity
Domain entities must strictly follow defined state machines (e.g. \`draft\` -> \`active\` -> \`completed\` -> \`archived\`).
Direct jumps across unauthorized states (e.g. \`draft\` directly to \`completed\`) must trigger domain validation exceptions.

### DR-006: Soft Deletion & GDPR Scrubbing
Operational entities are marked soft-deleted via \`deleted_at TIMESTAMPTZ\` to preserve relational integrity.
GDPR "Right to be Forgotten" requests anonymize personal identifiers (\`email\`, \`name\`, \`phone\`) while retaining financial records for legal tax obligations.

### DR-007: Concurrency & Optimistic Lock Verification
Mutating updates on shared resources require an incrementing \`version\` integer.
If an update query detects that the current database version does not match the client's submitted version, the transaction aborts with \`HTTP 409 Conflict\`.

${aiDomainInvariants ? `\n---\n\n## Frontier Model Domain Invariants\n\n${aiDomainInvariants}\n` : ''}
`);

  // 6. architecture/system_design.md
  recordFile('architecture/system_design.md', 'Tier 2', 'System Design & Components', `---
tier: 2
role: system-architecture
depends-on: foundation/brief.md · domain/domain_rules.md
updated: ${dateStr}
---

# System Design & Component Architecture: ${projectName}

## 1. System Topology Flowchart

\`\`\`mermaid
flowchart TD
    Client["Client Browser & Mobile UI (${frontend})"]
    CDN["Cloud CDN / WAF / DDoS Shield"]
    Gateway["Edge API Gateway (${apiStyle})"]
    AppService["Application Core Services (${backend})"]
    AuthModule["Argon2id Auth & Session Vault"]
    Workers["Background Queue Workers (BullMQ)"]
    Cache[("Redis 7 Cache & Rate Limiter")]
    DB[("Primary Database (${database})")]
    MCP["Model Context Protocol (MCP) Server"]
    ThirdParty["External Services (Cashfree, SendGrid, S3)"]

    Client -->|HTTPS / TLS 1.3| CDN
    CDN --> Gateway
    Gateway --> AuthModule
    Gateway --> AppService
    AppService --> Cache
    AppService --> DB
    AppService --> Workers
    Workers --> DB
    Workers --> ThirdParty
    MCP --> DB
    MCP --> AppService
\`\`\`

---

## 2. Architectural Subsystems

### Edge API Gateway
- Terminates TLS 1.3 with automated SSL certificate rotation.
- Enforces IP rate limiting and DDoS mitigation via Redis sliding windows.
- Injects standardized correlation IDs (\`X-Request-ID\`) into all request headers.

### Application Core (${backend})
- Structured as a **${archPattern}**.
- Enforces strict separation of concerns: Presentation -> Controller -> Service -> Repository -> Data Access.
- Operates statelessly: all user sessions are verified via JWT and Redis session stores.

### Storage & Persistence Layer (${database})
- PostgreSQL 16 relational database with connection pooling (PgBouncer).
- Multi-tenant partitioning enforced by Row-Level Security (RLS).
- Redis 7 used for L2 query caching, rate limit counters, and queue state.

### Background Queue Worker Fleet
- Asynchronous tasks (email delivery, invoice generation, webhooks, heavy AI spec synthesis) run out-of-band via Redis BullMQ.
- Retries transient errors up to 5 times with exponential backoff and dead-letter queues (DLQ).

${aiSystemDesign ? `\n---\n\n## 3. Frontier Architecture Blueprint Synthesis\n\n${aiSystemDesign}\n` : ''}
`);

  // 7. architecture/data_model.md
  recordFile('architecture/data_model.md', 'Tier 2', 'Canonical Data Model', domainOverrides?.dataModel
    ? `---
tier: 2
role: canonical-data-model
depends-on: domain/user_stories.md · domain/domain_rules.md
updated: ${dateStr}
---

# Canonical Data Model & Relational Schema: ${projectName}

${domainOverrides.dataModel}
`
    : `---
tier: 2
role: canonical-data-model
depends-on: domain/user_stories.md · domain/domain_rules.md
updated: ${dateStr}
---

# Canonical Data Model & Relational Schema: ${projectName}

## 1. Entity-Relationship Diagram

\`\`\`mermaid
erDiagram
    TENANTS ||--o{ USERS : "has members"
    TENANTS ||--o{ SUBSCRIPTIONS : "subscribes"
    TENANTS ||--o{ INVOICES : "billed"
    TENANTS ||--o{ DOMAIN_RESOURCES : "owns"
    TENANTS ||--o{ AUDIT_LOGS : "logs"
    USERS ||--o{ AUDIT_LOGS : "triggers"
    USERS ||--o{ SESSIONS : "authenticates"

    TENANTS {
        uuid id PK
        string name
        string slug
        string plan
        string status
        timestamptz created_at
    }

    USERS {
        uuid id PK
        uuid tenant_id FK
        string email
        string password_hash
        string role
        string status
        timestamptz created_at
    }

    DOMAIN_RESOURCES {
        uuid id PK
        uuid tenant_id FK
        uuid created_by FK
        string title
        string status
        jsonb metadata
        integer version
        timestamptz created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid tenant_id FK
        uuid user_id FK
        string action
        string entity_type
        uuid entity_id
        jsonb diff_data
        string ip_address
        timestamptz created_at
    }
\`\`\`

---

## 2. Relational Entity Specifications

### Entity: \`tenants\`
- \`id\`: UUID (Primary Key, default \`uuid_generate_v4()\`)
- \`name\`: VARCHAR(120) NOT NULL
- \`slug\`: VARCHAR(120) UNIQUE NOT NULL
- \`plan\`: VARCHAR(30) DEFAULT 'free'
- \`status\`: VARCHAR(30) DEFAULT 'active'
- \`settings\`: JSONB DEFAULT '{}'
- \`created_at\`: TIMESTAMPTZ DEFAULT NOW()
- \`updated_at\`: TIMESTAMPTZ DEFAULT NOW()

### Entity: \`users\`
- \`id\`: UUID (Primary Key, default \`uuid_generate_v4()\`)
- \`tenant_id\`: UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE
- \`email\`: VARCHAR(255) UNIQUE NOT NULL
- \`password_hash\`: VARCHAR(255) NOT NULL
- \`role\`: VARCHAR(30) DEFAULT 'member' CHECK (role IN ('super_admin', 'admin', 'member', 'viewer'))
- \`status\`: VARCHAR(30) DEFAULT 'active'
- \`last_login_at\`: TIMESTAMPTZ
- \`created_at\`: TIMESTAMPTZ DEFAULT NOW()

### Entity: \`domain_resources\`
- \`id\`: UUID (Primary Key, default \`uuid_generate_v4()\`)
- \`tenant_id\`: UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE
- \`created_by\`: UUID REFERENCES users(id) ON DELETE SET NULL
- \`title\`: VARCHAR(200) NOT NULL
- \`status\`: VARCHAR(50) DEFAULT 'draft'
- \`data\`: JSONB DEFAULT '{}'
- \`version\`: INTEGER DEFAULT 1
- \`created_at\`: TIMESTAMPTZ DEFAULT NOW()
- \`updated_at\`: TIMESTAMPTZ DEFAULT NOW()
`);

  // 8. architecture/security_model.md
  recordFile('architecture/security_model.md', 'Tier 2', 'Security & Auth Model', `---
tier: 2
role: security-and-auth
depends-on: domain/user_stories.md
updated: ${dateStr}
---

# Security & Authentication Model: ${projectName}

## 1. Role-Based Access Control (RBAC) Matrix

| Resource / Action | Viewer | Member | Admin | Super Admin | System Worker |
|:---|:---:|:---:|:---:|:---:|:---:|
| **Read Domain Resources** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Create / Update Resources** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Delete Resources (Soft)** | ❌ | ❌ | ✅ | ✅ | ❌ |
| **Manage Billing & Payment** | ❌ | ❌ | ✅ | ✅ | ❌ |
| **Invite & Manage Users** | ❌ | ❌ | ✅ | ✅ | ❌ |
| **Global System Configs** | ❌ | ❌ | ❌ | ✅ | ❌ |
| **Read Immutable Audit Logs** | ❌ | ❌ | ✅ (Tenant) | ✅ (Global) | ❌ |

---

## 2. Authentication & Credential Architecture

- **Password Hashing:** **Argon2id** with memory cost 64MB, time cost 3 iterations, and parallelism 4.
- **Session Tokens:** Stateless JWT tokens signed via asymmetric RS256 private keys.
  - \`access_token\`: 15-minute lifespan stored in memory or short-lived auth header.
  - \`refresh_token\`: 7-day sliding expiration stored in an \`HttpOnly\`, \`SameSite=Strict\`, \`Secure\` cookie.
- **Rotation Policy:** Refresh token reuse triggers immediate invalidation of all active user sessions.
- **CSRF Defense:** Custom request header requirement (\`X-Requested-With: XMLHttpRequest\`) combined with double-submit cookie validation.

---

## 3. Cryptographic Data Protection

- **Data at Rest:** Encrypted using **AES-256-GCM** across all database disk volumes and cloud backups.
- **Data in Transit:** Enforced **TLS 1.3** across all HTTP and WebSocket connections; TLS 1.0/1.1 disabled.
- **Secrets Management:** Environment secrets and API keys managed through cloud vault KMS envelopes.

${aiSecurityModel ? `\n---\n\n## Frontier Model Security Architecture Directives\n\n${aiSecurityModel}\n` : ''}
`);

  // 9. contracts/api_contracts.md
  recordFile('contracts/api_contracts.md', 'Tier 3', 'REST / GraphQL API Contracts', domainOverrides?.apiContracts
    ? `---
tier: 3
role: api-contracts
depends-on: architecture/data_model.md · architecture/security_model.md
updated: ${dateStr}
---

# REST API Contracts & Endpoint Specifications: ${projectName}

> **Global API Protocol:** All endpoints return standard JSON envelopes formatted as:  
> \`{ "success": boolean, "data"?: any, "error"?: { "code": string, "message": string }, "meta"?: any }\`

---

${domainOverrides.apiContracts}
`
    : `---
tier: 3
role: api-contracts
depends-on: architecture/data_model.md · architecture/security_model.md
updated: ${dateStr}
---

# REST API Contracts & Endpoint Specifications: ${projectName}

> **Global API Protocol:** All endpoints return standard JSON envelopes formatted as:  
> \`{ "success": boolean, "data"?: any, "error"?: { "code": string, "message": string }, "meta"?: any }\`

---

## 1. Authentication Endpoints

### \`POST /api/v1/auth/register\`
- **Headers:** \`Content-Type: application/json\`
- **Request Body:**
\`\`\`json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "StrongPassword123!",
  "organizationName": "${projectName} Workspace"
}
\`\`\`
- **Response (201 Created):**
\`\`\`json
{
  "success": true,
  "data": {
    "user": { "id": "b3e944a1-0001", "email": "jane@example.com", "role": "admin" },
    "tenant": { "id": "t7a109c4-0001", "name": "${projectName} Workspace", "plan": "pro" },
    "token": "eyJhbGciOiJSUzI1NiIs..."
  }
}
\`\`\`

---

### \`POST /api/v1/auth/login\`
- **Request Body:**
\`\`\`json
{
  "email": "jane@company.com",
  "password": "StrongPassword123!"
}
\`\`\`
- **Response (200 OK):** Returns authenticated user profile and JWT bearer token.

---

## 2. Domain Resource Endpoints

### \`GET /api/v1/resources\`
- **Headers:** \`Authorization: Bearer <token>\`, \`X-Tenant-ID: <uuid>\`
- **Query Params:** \`page=1&limit=20&status=active&search=query\`
- **Response (200 OK):**
\`\`\`json
{
  "success": true,
  "data": [
    {
      "id": "res_84920482",
      "title": "Production Workstream",
      "status": "active",
      "version": 2,
      "updatedAt": "${dateStr}T10:00:00Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
\`\`\`

### \`POST /api/v1/resources\`
- **Headers:** \`Authorization: Bearer <token>\`, \`Idempotency-Key: <uuid>\`
- **Request Body:** \`{ "title": "New Operational Batch", "data": { "category": "primary" } }\`
- **Response (201 Created):** Created resource record.

${aiApiContracts ? `\n---\n\n## Frontier Model API Contracts\n\n${aiApiContracts}\n` : ''}
`);

  // 10. contracts/database_schema.md
  recordFile('contracts/database_schema.md', 'Tier 3', 'Database Schema & Migrations', domainOverrides?.databaseSchema
    ? `---
tier: 3
role: database-schema
depends-on: architecture/data_model.md
updated: ${dateStr}
---

# Production Database Schema & SQL Migrations: ${projectName}

${domainOverrides.databaseSchema}
`
    : `---
tier: 3
role: database-schema
depends-on: architecture/data_model.md
updated: ${dateStr}
---

# Production Database Schema & SQL Migrations: ${projectName}

\`\`\`sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Tenants table
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(120) UNIQUE NOT NULL,
    plan VARCHAR(30) DEFAULT 'free' NOT NULL,
    status VARCHAR(30) DEFAULT 'active' NOT NULL,
    settings JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) DEFAULT 'member' NOT NULL CHECK (role IN ('super_admin', 'admin', 'member', 'viewer')),
    status VARCHAR(30) DEFAULT 'active' NOT NULL,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Domain Resources table
CREATE TABLE domain_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(200) NOT NULL,
    status VARCHAR(50) DEFAULT 'draft' NOT NULL,
    data JSONB DEFAULT '{}'::jsonb NOT NULL,
    version INTEGER DEFAULT 1 NOT NULL,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Audit logs table (Append-only)
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id UUID,
    diff_data JSONB DEFAULT '{}'::jsonb NOT NULL,
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes for high-throughput queries
CREATE INDEX idx_users_tenant ON users(tenant_id);
CREATE INDEX idx_resources_tenant_status ON domain_resources(tenant_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_audit_logs_tenant_time ON audit_logs(tenant_id, created_at DESC);

-- Automated updated_at trigger function
CREATE OR REPLACE FUNCTION update_timestamp_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trg_tenants_updated BEFORE UPDATE ON tenants FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trg_resources_updated BEFORE UPDATE ON domain_resources FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
\`\`\`

${aiDatabaseSchema ? `\n---\n\n## Frontier Model DDL Migrations\n\n${aiDatabaseSchema}\n` : ''}
`);

  // 11. contracts/ui_contracts.md (if UI)
  if (hasUi) {
    recordFile('contracts/ui_contracts.md', 'Tier 3', 'UI Component & State Contracts', domainOverrides?.uiContracts
    ? `---
tier: 3
role: ui-contracts
depends-on: architecture/system_design.md · contracts/api_contracts.md
updated: ${dateStr}
---

# UI Architecture, Routes & Component Contracts: ${projectName}

${domainOverrides.uiContracts}
`
    : `---
tier: 3
role: ui-contracts
depends-on: architecture/system_design.md
updated: ${dateStr}
---

# UI Contracts, Component Tree & Route Specifications: ${projectName}

## 1. Application Route Hierarchy

| Route Path | View Component | Access Guard | Primary Layout |
|:---|:---|:---|:---|
| \`/\` | \`LandingPage\` | Public | Marketing Navbar & Footer |
| \`/auth/login\` | \`AuthModal (login)\` | Public | Centered Modal Shell |
| \`/auth/register\` | \`AuthModal (register)\` | Public | Centered Modal Shell |
| \`/dashboard\` | \`DashboardOverview\` | Authenticated | App Shell with Top Telemetry & Sidebar |
| \`/wizard\` | \`WizardForm\` | Authenticated | 15-Section Step Navigator |
| \`/preview\` | \`DocumentPreview\` | Authenticated | Spec Tree Split Viewer |
| \`/mcp-hub\` | \`McpHub\` | Authenticated | Agent Key Generator & Log Viewer |
| \`/billing\` | \`ClientBillingPage\` | Role: Admin | Plan Card Grid & Invoice Table |
| \`/admin\` | \`AdminConsole\` | Role: Super Admin | Tabbed SaaS Backoffice |

---

## 2. Design System Tokens & Typography

- **Dark Interface Foundation:** Background \`#05080f\` (slate-950), Box Card \`#0d1117\`, Line Border \`#21262d\`.
- **Accent Brand Color:** \`#38bdf8\` (cyan-400) / \`#6366f1\` (indigo-500).
- **Typography Scale:**
  - Headings: \`font-display\` uppercase tracking \`[0.06em]\`.
  - Body: \`font-sans\` high legibility dark mode contrast.
  - Telemetry & Code: \`font-mono\` with subtle border boxes.

${aiUiContracts ? `\n---\n\n## Frontier Model UI Specifications\n\n${aiUiContracts}\n` : ''}
`);
  }

  // 12. implementation/backend_guide.md
  recordFile('implementation/backend_guide.md', 'Tier 4', 'Backend Engineering Guide', `---
tier: 4
role: backend-guide
depends-on: architecture/system_design.md
updated: ${dateStr}
---

# Backend Engineering & Implementation Guide: ${projectName}

## 1. Modular Directory Layout

\`\`\`
server/
├── src/
│   ├── modules/
│   │   ├── auth/              # Auth controller, Argon2id service, JWT tokens
│   │   ├── tenants/           # Tenant provisioning, RLS context middleware
│   │   ├── resources/         # Core domain controllers, services, repositories
│   │   ├── billing/           # Cashfree webhook handlers, subscription plans
│   │   └── mcp/               # Model Context Protocol RPC handlers
│   ├── shared/
│   │   ├── database/          # Connection pooling, migration runner
│   │   ├── middleware/        # Rate limiting, auth guard, error handler
│   │   └── utils/             # Crypto helpers, validation schemas
│   └── app.ts                 # Express / Fastify server bootstrap
└── tests/
    ├── unit/                  # Vitest service unit tests
    └── integration/           # Supertest API endpoint tests
\`\`\`

---

## 2. Service & Repository Pattern Example

\`\`\`typescript
// src/modules/resources/resource.service.ts
export class ResourceService {
  constructor(private repo: ResourceRepository) {}

  async createResource(tenantId: string, userId: string, dto: CreateResourceDto) {
    // 1. Enforce business rules
    if (!dto.title || dto.title.length < 3) {
      throw new ValidationError('Resource title must be at least 3 characters.');
    }

    // 2. Persist with tenant context
    const resource = await this.repo.create({
      tenantId,
      createdBy: userId,
      title: dto.title,
      status: 'draft',
      version: 1
    });

    return resource;
  }
}
\`\`\`
`);

  // 13. implementation/frontend_guide.md (if UI)
  if (hasUi) {
    recordFile('implementation/frontend_guide.md', 'Tier 4', 'Frontend Engineering Guide', `---
tier: 4
role: frontend-guide
depends-on: contracts/ui_contracts.md
updated: ${dateStr}
---

# Frontend Engineering Guide: ${projectName}

- **Framework:** React 19 with strictly typed TypeScript.
- **State Management:** Modular Zustand or custom React context stores with persistent storage sync.
- **Styling Architecture:** Utility-first Tailwind CSS enforcing brand token consistency.
- **Custom Hook Conventions:**
  - \`useAuth()\`: Returns current authenticated user and session refresh controls.
  - \`useFormDraft()\`: Auto-saves questionnaire state to local storage with restore capabilities.
  - \`useSpecStream()\`: Streams live AI progress events during specification compilation.
- **Accessibility:** Meets WCAG 2.1 AA standards; keyboard navigable with full ARIA attributes.
`);
  }

  // 14. implementation/infrastructure.md
  recordFile('implementation/infrastructure.md', 'Tier 4', 'Infrastructure & Deployment', `---
tier: 4
role: infrastructure
depends-on: architecture/system_design.md
updated: ${dateStr}
---

# Infrastructure, Containerization & CI/CD: ${projectName}

## 1. Production Multi-Stage Dockerfile

\`\`\`dockerfile
# Stage 1: Build
FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Production Runner
FROM nginx:alpine AS runner
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
\`\`\`

---

## 2. GitHub Actions CI/CD Pipeline (\`.github/workflows/deploy.yml\`)

\`\`\`yaml
name: Deploy Production
on:
  push:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: 'npm'
      - run: npm ci
      - run: npx tsc --noEmit
      - run: npm run build
      - name: Deploy to Serverbyt StackCP
        uses: appleboy/ssh-action@v1.0.3
        with:
          host: ssh.gb.stackcp.com
          username: \${{ secrets.SSH_USER }}
          key: \${{ secrets.SSH_KEY }}
          script: |
            cd ~/srsgenie && git pull origin main && bash deploy.sh
\`\`\`
`);

  // 15. implementation/testing_strategy.md
  recordFile('implementation/testing_strategy.md', 'Tier 4', 'QA & Testing Strategy', `---
tier: 4
role: testing-strategy
depends-on: domain/user_stories.md
updated: ${dateStr}
---

# QA, Testing Strategy & Coverage Gates: ${projectName}

## 1. Testing Pyramid Allocations

- **Unit Tests (70%):** Vitest tests for domain invariants, validation rules, crypto helpers, and state machines.
- **Integration Tests (20%):** Supertest API tests verifying database transactions, RLS filters, and role guards.
- **End-to-End Tests (10%):** Playwright automated browser tests covering login, questionnaire flow, and spec downloads.

---

## 2. Coverage Gates
- Minimum **85% statement coverage** on core business domain logic.
- 100% test passage required before pull requests can merge to \`main\`.

${aiTestingVerification ? `\n---\n\n## Frontier Model Verification Plan\n\n${aiTestingVerification}\n` : ''}
`);

  // 16. implementation/coding_standards.md
  recordFile('implementation/coding_standards.md', 'Tier 4', 'Coding Standards & Style', `---
tier: 4
role: coding-standards
updated: ${dateStr}
---

# Coding Standards & Engineering Hygiene: ${projectName}

- **Strict TypeScript:** \`noImplicitAny: true\`, \`strictNullChecks: true\`.
- **Formatting:** Prettier with 2 spaces, single quotes, and trailing commas.
- **Git Commit Convention:** Conventional Commits (\`feat:\`, \`fix:\`, \`refactor:\`, \`docs:\`, \`test:\`, \`chore:\`).
- **Error Handling:** Never swallow caught exceptions; always log structured context or bubble via custom \`AppError\`.
`);

  // 17. execution/tasks.md (system2specs v2.0.0 task contracts)
  const tasksMarkdown = dynamicTasks.map(t => `### ${t.id}: ${t.title}
**Complexity:** ${t.complexity || 'M'}  
**Execution mode:** ${t.dependsOn && t.dependsOn !== '—' ? 'sequential' : 'parallel'}  
**Governs:** ${t.governs || 'US-001 · DR-001'}  
**Spec refs:** ${(t.specRefs && t.specRefs.length > 0) ? t.specRefs.map(r => `\`${r}\``).join(' · ') : '`implementation/coding_standards.md` · `contracts/api_contracts.md`'}  
**Depends on:** ${t.dependsOn || '—'}  
**Required capabilities:** ${(t.requiredCapabilities && t.requiredCapabilities.length > 0) ? t.requiredCapabilities.map(c => `\`${c}\``).join(', ') : '`backend`'}  
**Scope boundary:**  
- **INCLUDED:** ${(t.scopeIncluded && t.scopeIncluded.length > 0) ? t.scopeIncluded.map(p => `\`${p}\``).join(', ') : `\`${t.fileContext || 'src/'}\``}  
- **EXCLUDED:** ${(t.scopeExcluded && t.scopeExcluded.length > 0) ? t.scopeExcluded.map(p => `\`${p}\``).join(', ') : '`.specs/**`'}  
**Tests first:** Write failing unit/integration tests for all governed requirements before implementing production code.  
**Done when:** ${t.verificationTarget || 'npm test and npm run build succeed with 0 errors.'}  
**Review required:** ${t.reviewRequired ? 'yes' : 'no'}  
${t.notes ? `**Notes:** ${t.notes}  \n` : ''}
**Description:**
${t.description}

**Autonomous Agent Execution Prompt:**
> ${t.prompt}
`).join('\n---\n\n');

  const taskIndexTable = dynamicTasks.map(t => `| ${t.id} | ${t.title.slice(0, 36)} | ${t.type} | ${t.status || 'todo'} | ${t.complexity || 'M'} | ${t.dependsOn || '—'} | ${(t.requiredCapabilities || ['backend']).map(c => `\`${c}\``).join(', ')} |`).join('\n');

  recordFile('execution/tasks.md', 'Tier 5', 'Master Canonical Task Backlog', `---
tier: 5
role: canonical-task-list
depends-on: all Tier 4 guides · domain/user_stories.md
feeds-into: execution/sprint_plan.md · coordination/task_board.md · state/current_state.md
owner: AI-generated · human-curated priorities
updated: ${dateStr}
---

# Master Task List & Work Breakdown: ${projectName}

> AI instruction: This is the canonical work breakdown for the project.
> For active execution and claiming, refer to \`.specs/coordination/task_board.md\`.
> Never start a task whose dependencies are not marked \`done\`.
> Every task must be executed strictly within its declared \`Scope boundary: INCLUDED\` files.

---

## Status Values
\`todo\` · \`claimed\` · \`in-progress\` · \`review\` · \`done\` · \`blocked\` · \`abandoned\`

## Complexity Values
\`XS\` (< 1h) · \`S\` (1–3h) · \`M\` (3–6h) · \`L\` (1–2d) · \`XL\` (2–5d — must be decomposed)

---

## Detailed Task Manifests (${dynamicTasks.length} Formulated Tasks)

${tasksMarkdown}

---

## Task Index

| ID | Title | Phase | Status | Complexity | Depends on | Required Capabilities |
|----|-------|:---:|:---:|:---:|:---:|:---:|
${taskIndexTable}
`);

  // 18. execution/dependency_graph.md
  const mermaidEdges = dynamicTasks
    .filter(t => t.dependsOn)
    .map(t => `    ${t.dependsOn!.replace(/[^a-zA-Z0-9]/g, '')}["${t.dependsOn}"] --> ${t.id.replace(/[^a-zA-Z0-9]/g, '')}["${t.id}: ${t.title.slice(0, 24)}..."]`)
    .join('\n');

  recordFile('execution/dependency_graph.md', 'Tier 5', 'Task Dependency Graph', `---
tier: 5
role: dependency-graph
depends-on: execution/tasks.md
updated: ${dateStr}
---

# Task Execution Dependency Graph (DAG): ${projectName}

\`\`\`mermaid
flowchart TD
${mermaidEdges || '    T001["TASK-001: Genesis Setup"] --> T002["TASK-002: Relational Schema"]'}
\`\`\`
`);

  // 19. execution/sprint_plan.md
  const quarter = Math.ceil(dynamicTasks.length / 4);
  const sprint1List = dynamicTasks.slice(0, Math.min(quarter, 6));
  const sprint2List = dynamicTasks.slice(quarter, quarter + Math.min(quarter, 6));
  const sprint1Rows = sprint1List.map(t => `| \`${t.id}\` | ${t.title.slice(0, 32)} | P0 | ${(t.requiredCapabilities || ['devops']).map(c => `\`${c}\``).join(', ')} | — | — | ${t.status || 'todo'} |`).join('\n');

  recordFile('execution/sprint_plan.md', 'Tier 5', 'Sprint Roadmap', `---
tier: 5
role: current-sprint-scope
depends-on: execution/tasks.md · execution/dependency_graph.md · coordination/task_board.md
feeds-into: state/current_state.md
owner: human-curated · AI-drafted
updated: ${dateStr}
---

# Sprint Plan (Multi-Agent Scope): ${projectName}

> AI instruction: When asked "what should I work on next?", check this file and \`coordination/task_board.md\`.
> Only claim tasks listed as In Scope below. If a task not in this sprint is needed
> to complete a sprint task, flag it via a message rather than pulling it in silently.

---

## Current Sprint

**Sprint:** Sprint 1 — MVP Foundation  
**Start:** ${dateStr}  
**Goal:** Establish repository infrastructure, database containerization, initial migration, and secure authentication endpoints.

---

## In Scope

| Task ID | Title | Priority | Required Capabilities | Claimed By (Session ID) | Worktree Branch | Status |
|:--- |:--- |:---:|:--- |:--- |:--- |:---:|
${sprint1Rows}

---

## Out of Scope this Sprint

> Explicitly excluded — do not start these even if time allows.

- Feature tasks beyond Sprint 1 (${sprint2List.map(t => `\`${t.id}\``).join(', ')}) — Deferred to Sprint 2
- Production deployment scripts — Deferred to Release Sprint

---

## Sprint Notes

- Multi-agent teams must adhere to \`.specs/coordination/protocol.md\`.
- \`${dynamicTasks[0]?.id || 'TASK-001'}\` must be completed and merged before subsequent tasks can be claimed.
- Core features begin once foundations pass verification gates.

---

## Multi-Agent Definition of Done

- [ ] All in-scope tasks marked \`done\` in \`coordination/task_board.md\`.
- [ ] Every completed task includes verified completion evidence per \`agents/verification.md\`.
- [ ] Peer reviews executed and approved for all Tier 2/3 impacted tasks.
- [ ] CI pipeline passes on \`main\` branch with zero regressions.
`);

  // 20. coordination/protocol.md is preserved from system2specs v2.0.0 baseTemplates

  // 21. coordination/task_board.md (Derived Snapshot — system2specs v2.0.0)
  const doneCount = dynamicTasks.filter(t => t.status === 'done').length;
  const reviewCount = dynamicTasks.filter(t => t.status === 'review').length;
  const claimedCount = dynamicTasks.filter(t => t.status === 'claimed' || t.status === 'in-progress').length;
  const blockedCount = dynamicTasks.filter(t => Boolean(t.dependsOn && t.dependsOn !== '—')).length;
  const todoCount = Math.max(0, dynamicTasks.length - doneCount - reviewCount - claimedCount - blockedCount);

  const snapshotRows = dynamicTasks.map(t => {
    const derivedStatus = t.status === 'done'
      ? 'done'
      : (t.dependsOn && t.dependsOn !== '—')
        ? 'blocked'
        : 'todo';
    return `| \`${t.id}\` | ${t.title.slice(0, 40)} | ${derivedStatus} | ${t.dependsOn || '—'} | — |`;
  }).join('\n');

  recordFile('coordination/task_board.md', 'Coordination', 'Task Board (Derived Snapshot)', `---
tier: coordination
role: task-board-snapshot
read: for a human-readable overview only — live state comes from git
updated: ${dateStr}
---

# Task Board (Derived Snapshot): ${projectName}

> AI instruction: **Do not edit this file to claim, start or finish a task.** Live status is derived from git, not from this file:
>
> | Status | How it is determined |
> |---|---|
> | \`done\` | \`.specs/state/completed/TASK-NNN.md\` exists on \`origin/main\` |
> | \`claimed\` | ref \`origin/claim/TASK-NNN\` exists |
> | \`review\` | an open Pull Request from the claimant's \`agent/*\` branch names the task |
> | \`blocked\` | not done/claimed, and a \`Depends on\` task is not \`done\` |
> | \`todo\` | none of the above and all dependencies are \`done\` |
>
> Get the live view with \`bash .specs/tools/specs.sh status\` and the next claimable tasks with \`bash .specs/tools/specs.sh next\`.
> Only the integrator (or \`specs.sh status --write\`) refreshes the snapshot below, at merge time.

---

## Snapshot

**Generated:** ${new Date().toISOString()} from \`origin/main\`

| Total | Todo | Blocked | Claimed | Review | Done |
| :---: | :---: | :---: | :---: | :---: | :---: |
| ${dynamicTasks.length} | ${todoCount} | ${blockedCount} | ${claimedCount} | ${reviewCount} | ${doneCount} |

<!-- BEGIN DERIVED -->
| Task ID | Title | Status | Depends On | Claim Ref |
| :--- | :--- | :---: | :--- | :--- |
${snapshotRows}
<!-- END DERIVED -->

---

## Why this file is not the source of truth

Task *definitions* live only in \`execution/tasks.md\`; task *state* lives in git refs (\`claim/TASK-NNN\`) and completion evidence files (\`state/completed/TASK-NNN.md\`).
`);

  // 22..29. coordination/agent_registry.md, messages/.gitkeep, sessions/.gitkeep, and agents/* are preserved from system2specs v2.0.0 baseTemplates

  // 30. state/current_state.md (system2specs v2.0.0)
  recordFile('state/current_state.md', 'State', 'Project State & Phase Ledger', `---
role: project-state-and-handoff-ledger
read: start of EVERY session (immediately after _index.md)
write: only at phase changes, milestone changes, and by the integrator at merge time
owner: AI writes · human reviews
format: short, pruned, no per-session blocks
updated: ${dateStr}
---

# Current State: ${projectName}

> AI instruction: Read this at the start of every session. It answers four questions: what phase is the project in, what is the active milestone, what is blocked, and what should happen next.
>
> **Do not write per-session progress here.** Session progress belongs in your own message stream and session file (\`coordination/messages/\`, \`coordination/sessions/\`). Editing one shared ledger from many agents causes merge conflicts. This file changes rarely.

---

## Quick Context

**Phase:** \`building\`  <!-- planning | building | releasing | maintaining -->
**Planning stage:** P7 — Baseline ready  <!-- P0..P7; only meaningful while Phase = planning -->
**Project profile:** \`${profile}\`  <!-- Light | Standard | Deep, set in P0, see foundation/brief.md -->
**Autonomy level:** \`A2\`  <!-- A1 guided | A2 gated (default) | A3 autonomous; see agents/human_gates.md -->
**Active milestone:** \`Sprint 1 — MVP Foundation\`  <!-- see execution/milestones.md -->
**Baseline:** \`baseline/v1\`  <!-- latest git tag baseline/vN, set at Gate G3 -->
**Trunk status:** \`main\` passing all lint and test gates
**Next recommended action:** Run \`bash .specs/tools/specs.sh next\` and claim \`${dynamicTasks[0]?.id || 'TASK-001'}\` (${dynamicTasks[0]?.title || 'Initialize project repository'}).

---

## Open Gates & Pending Decisions

*(none)*

---

## Persistent State

### What's working (confirmed)
- \`system2specs\` v2.0.0 multi-agent specification architecture formulated (${dynamicTasks.length} bespoke tasks across Tiers 0–5 + Operations + Coordination + Agents + State).
- Universal agent entrypoints established at \`AGENTS.md\` and \`CLAUDE.md\`.

### What's broken or incomplete
- Source code implementation not yet begun (all Phase 0 tasks in \`todo\` status).
- Tracked issues: None currently open (see \`state/known_issues.md\`).

### Active constraints
- Git worktree isolation is mandatory for parallel sessions.
- Zero out-of-scope modifications during task execution.
- Contracts change only through \`state/change_requests.md\`.

---

## Session Start Checklist

- [ ] Read \`AGENTS.md\` and \`_index.md\`.
- [ ] Read this file; note the Phase and which mode you are in.
- [ ] **Build mode:** run \`agents/onboarding.md\` (worktree, session file, message stream), then claim a task with \`specs.sh next\` / \`specs.sh claim\`.
- [ ] Implement only within the task's \`INCLUDED\` scope; verify; write the evidence file in \`state/completed/\`; open the PR.
`);

  // 31. state/decisions_log.md
  recordFile('state/decisions_log.md', 'State', 'Architecture Decision Records (ADR)', `---
tier: state
role: decisions-log
read: scan at session start · read fully before making architectural decisions
owner: AI appends · human reviews
updated: ${dateStr}
---

# Architecture Decisions Log (ADR): ${projectName}

> AI instruction: Before making any architectural decision, scan this log.
> If a relevant past decision exists, follow it — do not relitigate it.
> If you make a new decision during a session, append it here immediately.
> Every ADR must declare session/agent attribution (\`Decided by\` and \`Proposed in\`).
> Never edit or delete past entries. Mark superseded decisions as [SUPERSEDED by ADR-NNN].

---

## ADR-001: Modular Monolith over Microservices for v1
**Date:** ${dateStr}  
**Status:** accepted  
**Decided by:** Human Architect  
**Proposed in:** Project Scaffolding  
**Reviewers:** Human Team  

**Context:** Team is small (1–3 engineers or parallel AI sessions). Splitting into distributed microservices would add deployment, network, and operational complexity before domain boundaries stabilize.

**Options considered:**
- A. Microservices — independent deployment, but high operational overhead and network latency.
- B. Modular monolith — single deployable artifact, strict module boundaries enforced by directory layout.
- C. Fully flat monolith — simple to start, but difficult to refactor or untangle later.

**Decision:** Option B (Modular Monolith). Clean module boundaries enforced via folder structure (\`src/modules/[resource]\`) make future service splits tractable while keeping CI/CD, local testing, and Docker setup simple.

**Consequences:** Simplifies CI/CD and local development. Agents must strictly enforce module boundaries — no cross-module imports except through defined public interfaces and shared types.

**Affects:** \`architecture/system_design.md\` · \`implementation/backend_guide.md\`

---

## ADR-002: Cross-Platform Multi-Agent Collaboration Protocol (System 2 Architecture)
**Date:** ${dateStr}  
**Status:** accepted  
**Decided by:** Antigravity Architect  
**Proposed in:** Specification Reengineering Master Initiative  
**Reviewers:** Lead Project Architect  

**Context:** The project requires coordination among multiple independent AI coding platforms (Codex, Claude Code, Cursor, Windsurf, Copilot, Gemini CLI) without relying on a proprietary central AI orchestrator.

**Options considered:**
- A. Pure shared markdown files — zero isolation, high write collisions and merge conflicts.
- B. Central custom orchestration server — high operational complexity and non-baseline requirement.
- C. Hybrid Specification + Git Worktrees + Append-Only Message Streams — repository-native, zero custom infrastructure, strict filesystem isolation via Git worktrees, atomic claiming, and independent peer review.

**Decision:** Option C (Hybrid Specification + Git Worktrees + Append-Only Message Streams). Leverages the \`AGENTS.md\` open standard as universal entry point, Git worktrees for filesystem safety, and lock-free append-only message logs for communication.

**Consequences:** Enables vendor-neutral parallel development. Requires agents to follow the 6-phase lifecycle, respect scope boundaries, and provide reproducible test evidence before marking tasks complete.

**Affects:** \`AGENTS.md\` · \`.specs/_index.md\` · \`.specs/coordination/**\` · \`.specs/agents/**\` · \`.specs/execution/tasks.md\` · \`.specs/state/current_state.md\`

---

## ADR-003: Multi-Tenant Row-Level Security
**Date:** ${dateStr}  
**Status:** accepted  
**Decided by:** Lead Security Architect  
**Proposed in:** Database Security Baseline  
**Reviewers:** Backend Engineering Team  

**Context:** Ensuring zero-bleed data isolation in multi-tenant environments.
**Decision:** Implement PostgreSQL Row-Level Security (RLS) linked to session \`tenant_id\`.
**Consequences:** Database enforces tenant separation even if application queries omit where clauses.
**Affects:** \`architecture/security_model.md\` · \`contracts/database_schema.md\`

---

## ADR-004: Stateless Authentication with Refresh Token Rotation
**Date:** ${dateStr}  
**Status:** accepted  
**Decided by:** Backend Engineering Lead  
**Proposed in:** Authentication Design Review  
**Reviewers:** Security Review Board  

**Context:** Balancing security and horizontal scalability.
**Decision:** Use short-lived JWTs (15 mins) with rotating refresh tokens stored in HttpOnly cookies.
**Consequences:** Eliminates central session bottleneck while enabling immediate session revocation.
**Affects:** \`architecture/security_model.md\` · \`contracts/api_contracts.md\`

---

## ADR-005: Model Context Protocol (MCP) Live Agent Gateway
**Date:** ${dateStr}  
**Status:** accepted  
**Decided by:** Principal AI Systems Engineer  
**Proposed in:** Agent Tooling Initiative  
**Reviewers:** Developer Experience Team  

**Context:** Allowing Cursor, Windsurf, and Claude Code to autonomously query live specs.
**Decision:** Expose a standardized MCP server endpoint delivering file contents and task checklists.
**Consequences:** Autonomous agents can code continuously with live context sync.
**Affects:** \`public/api/mcp.php\` · \`mcp/**\`
${(() => {
  const gates = Object.values(domainOverrides?.resolvedGates || {}).filter(Boolean);
  if (gates.length === 0) return '';
  return '\n---\n\n## Human & AI Gate Decisions (G1–G3)\n\n' + gates.map(g => {
    const rows = Object.values(g!.answers)
      .map(a => `- **${a.question}:** ${a.selectedLabels.join(', ')}${a.usedAgentChoice ? ' *(Agent Choice)*' : ' *(Human Choice)*'}`)
      .join('\n');
    return `### Gate ${g!.gateId} (Resolved ${g!.resolvedAt})\n${rows}`;
  }).join('\n\n') + '\n';
})()}
`);

  // 32. state/known_issues.md
  recordFile('state/known_issues.md', 'State', 'Known Issues & Tech Debt', `---
tier: state
role: tech-debt-and-bugs
updated: ${dateStr}
---

# Known Issues & Technical Debt Registry: ${projectName}

1. **Local Storage Capacity Limits:** When managing very large project suites (>5MB), local browser storage must synchronize with persistent PostgreSQL/SQLite storage.
2. **Third-Party Payment Gateway Webhook Latency:** Payment webhooks may experience network jitter; idempotency keys and retry workers must process webhooks asynchronously.
3. **Multi-Region Latency Optimization:** In v1, database traffic routes to a single primary region; multi-region read replicas are slated for v2.0.
`);

  // 33. P1 Discovery: foundation/assumptions.md, foundation/research.md, foundation/risks.md
  const planAssumptions = extractSectionFromDraft(plans['project_plan.md'] || prdPlan, ['assumptions', 'dependencies', 'constraints']);
  recordFile('foundation/assumptions.md', 'Tier 0', 'Assumptions & Open Questions', `---
tier: 0
role: assumptions-ledger
depends-on: foundation/brief.md
updated: ${dateStr}
---

# Assumptions & Open Questions: ${projectName}

| ID | Assumption | Confidence | Impact if Wrong | Re-Check Phase |
|:---|:---|:---|:---|:---|
| A-001 | Target stack (${backend} · ${database}) satisfies expected concurrency and SLA targets | High | Requires horizontal read-replica or worker split | P5 (Spikes) |
| A-002 | ${hasUi ? `Primary UI delivered via ${frontend} with responsive layout` : 'Headless API / service delivery with no end-user browser UI required'} | High | Affects frontend/UI contract scope | P2 / G1 |
| A-003 | Compliance controls (${security}) can be enforced via standard RBAC, TLS 1.3, and audit logging | Medium | May require dedicated KMS or HSM isolation | P4 / G2 |
| A-004 | Initial deployment targets ${hosting} within ${timeline} timeline and ${budget} budget | Medium | Requires phased MVP scope cut | P6 / G3 |
${planAssumptions ? `\n---\n\n## Derived Plan Assumptions\n\n${planAssumptions}\n` : ''}`);

  const planResearch = extractSectionFromDraft(archPlan || techPlan, ['stack', 'technology', 'build-vs-adopt', 'integrations', 'overview']);
  recordFile('foundation/research.md', 'Tier 0', 'Discovery & Technical Research', `---
tier: 0
role: discovery-research
depends-on: foundation/brief.md
updated: ${dateStr}
---

# Discovery & Technical Research: ${projectName}

- **Industry / Domain:** ${industry}
- **Project Type:** ${projectType}
- **Profile:** ${profile} (UI Surface: ${hasUi ? 'Enabled' : 'Headless / No UI'})
- **Candidate Stack:** ${backend} · ${database}${hasUi ? ` · ${frontend}` : ''} · ${hosting}
- **Architecture Pattern:** ${archPattern} (${apiStyle})
${planResearch ? `\n---\n\n## Stack & Feasibility Findings\n\n${planResearch}\n` : ''}`);

  const planRisks = extractSectionFromDraft(riskPlan, ['risk', 'threat', 'owasp', 'mitigation', 'failure']);
  recordFile('foundation/risks.md', 'Tier 0', 'Risk Register', `---
tier: 0
role: risk-register
depends-on: foundation/brief.md
updated: ${dateStr}
---

# Risk Register: ${projectName}

| ID | Risk | Likelihood | Impact | Mitigation | Owner Phase |
|:---|:---|:---|:---|:---|:---|
| R-001 | Tenant data leakage across shared database tables | Low | Critical | Enforce PostgreSQL Row-Level Security (RLS) and tenant middleware | P4 / Security |
| R-002 | Third-party API / payment webhook delivery failures | Medium | High | Idempotency keys + exponential backoff DLQ workers | P5 / Spikes |
| R-003 | Scope creep exceeding ${timeline} timeline | Medium | High | Enforce MoSCoW MVP boundaries and G1/G3 gates | P2 / P6 |
${planRisks ? `\n---\n\n## Strategic Risk & Threat Synthesis\n\n${planRisks}\n` : ''}`);

  // 34. P2 Product: domain/capabilities.md
  const planCapabilities = extractSectionFromDraft(prdPlan, ['vision', 'scope', 'objectives', 'capabilities', 'features', 'functional']);
  recordFile('domain/capabilities.md', 'Tier 1', 'Product Capabilities & Scope', `---
tier: 1
role: product-capabilities
depends-on: foundation/brief.md
triggers-regen: domain/user_stories.md · execution/milestones.md
updated: ${dateStr}
---

# Product Capabilities & Scope: ${projectName}

## 1. Objectives & MoSCoW Scope

| ID | Capability | Priority | Target Users |
|:---|:---|:---|:---|
| CAP-001 | Identity, Authentication & Access Control (${userMgmt}) | Must | ${targetUsers} |
| CAP-002 | Core ${industry} Domain Workflows & Persistence | Must | ${targetUsers} |
| CAP-003 | Automated Billing & Settlement (${ecom}) | Should | Tenant Admin |
| CAP-004 | Event Notifications & Audit Telemetry (${comms}) | Should | All Roles |
${planCapabilities ? `\n---\n\n## PRD Capability Synthesis\n\n${planCapabilities}\n` : ''}`);

  // 35. P3 Requirements: domain/workflows.md, domain/nfr.md
  const planWorkflows = extractSectionFromDraft(prdPlan || techPlan, ['workflow', 'flow', 'state', 'journey', 'gherkin']);
  recordFile('domain/workflows.md', 'Tier 1', 'Business Workflows & State Machines', `---
tier: 1
role: business-workflows
depends-on: domain/capabilities.md · domain/user_stories.md
updated: ${dateStr}
---

# Business Workflows & State Machines: ${projectName}

\`\`\`mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Active : Validate & Submit
  Active --> Completed : Execute Workflow
  Active --> Failed : Validation / Integration Error
  Failed --> Active : Retry with Idempotency Key
  Completed --> [*]
\`\`\`
${planWorkflows ? `\n---\n\n## Domain Workflow Specifications\n\n${planWorkflows}\n` : ''}`);

  const planNfr = extractSectionFromDraft(archPlan, ['non-functional', 'nfr', 'performance', 'scalability', 'availability', 'sla']);
  recordFile('domain/nfr.md', 'Tier 1', 'Non-Functional Requirements', `---
tier: 1
role: non-functional-requirements
depends-on: foundation/brief.md
updated: ${dateStr}
---

# Non-Functional Requirements: ${projectName}

| Category | Target Metric | Verification Method |
|:---|:---|:---|
| **API Latency** | P95 < 200ms, P99 < 500ms | Supertest / k6 load checks |
| **Availability** | 99.9% uptime SLA | Container healthchecks + readiness probes |
| **Security & Compliance** | ${security} | OWASP ZAP + RBAC integration tests |
| **Recovery** | RPO < 5 min, RTO < 15 min | Automated DB backup & restore drill |
| **Caching** | ${cachingStrategy} | Redis hit-ratio telemetry |
${planNfr ? `\n---\n\n## Architecture NFR Synthesis\n\n${planNfr}\n` : ''}`);

  // 36. P4 Architecture: architecture/module_map.md
  recordFile('architecture/module_map.md', 'Tier 2', 'Module Map & Ownership Boundaries', `---
tier: 2
role: module-map
depends-on: architecture/system_design.md
updated: ${dateStr}
---

# Module Map & Dependency Boundaries: ${projectName}

| Module | Owned Paths | Allowed Dependencies | Responsibility |
|:---|:---|:---|:---|
| \`auth\` | \`src/modules/auth/**\` | \`shared/database\`, \`shared/utils\` | Registration, JWT, refresh rotation, RBAC |
| \`tenants\` | \`src/modules/tenants/**\` | \`shared/database\`, \`auth\` | Tenant isolation, RLS context |
| \`core\` | \`src/modules/resources/**\` | \`shared/database\`, \`tenants\`, \`auth\` | Core ${industry} domain logic |
| \`billing\` | \`src/modules/billing/**\` | \`core\`, \`tenants\` | Payments, invoices, webhooks |
${hasUi ? `| \`frontend\` | \`src/pages/**\`, \`src/components/**\` | \`contracts/api_contracts.md\` | ${frontend} UI components & state |\n` : ''}`);

  // 37. P5 De-risk: execution/spikes.md
  recordFile('execution/spikes.md', 'Tier 5', 'Technical Spikes & De-risking', `---
tier: 5
role: technical-spikes
depends-on: foundation/risks.md · architecture/system_design.md
updated: ${dateStr}
---

# Technical Spikes & Walking Skeleton De-risking: ${projectName}

| Spike ID | Unknown / Risk | Pass Criteria (Written Before Experiment) | Time-Box |
|:---|:---|:---|:---|
| SPK-001 | ${database} RLS + ${cachingStrategy} | Zero cross-tenant leakage under concurrent queries; P95 < 50ms | 4 hours |
| SPK-002 | Walking Skeleton (${hasUi ? 'UI → API → DB' : 'API → DB → Worker'}) | Health endpoint returns 200 OK in CI container with passing smoke test | 4 hours |
`);

  // 38. P5b UI Contracts (only if hasUi)
  if (hasUi) {
    const planDesignSystem = extractSectionFromDraft(designsPlan, ['token', 'color', 'typography', 'design system', 'theme']);
    recordFile('contracts/design_system.md', 'Tier 3', 'Design System Tokens & Accessibility', `---
tier: 3
role: design-system
depends-on: architecture/system_design.md
updated: ${dateStr}
---

# Design System: ${projectName}

- **Stack:** ${frontend}
- **Accessibility:** WCAG 2.1 AA contrast, keyboard navigation, ARIA labels
${planDesignSystem ? `\n---\n\n## Design Tokens & Guidelines\n\n${planDesignSystem}\n` : ''}`);

    const planUserFlows = extractSectionFromDraft(designsPlan || prdPlan, ['flow', 'journey', 'navigation', 'route', 'screen']);
    recordFile('contracts/user_flows.md', 'Tier 3', 'User Flows & Screen Journeys', `---
tier: 3
role: user-flows
depends-on: domain/user_stories.md · contracts/ui_contracts.md
updated: ${dateStr}
---

# User Flows & Screen Journeys: ${projectName}

1. **Onboarding & Authentication:** Landing → Sign Up / Login → Dashboard
2. **Core Domain Workflow:** Dashboard → Create / Manage Resource → Validation & Persistence → Confirmation
${planUserFlows ? `\n---\n\n## Detailed Screen Journeys\n\n${planUserFlows}\n` : ''}`);
  } else {
    delete files['contracts/ui_contracts.md'];
    delete files['contracts/design_system.md'];
    delete files['contracts/user_flows.md'];
    delete files['implementation/frontend_guide.md'];
  }

  // 39. P6 Slice & Sequence: execution/milestones.md
  const planMilestones = extractSectionFromDraft(roadmapPlan, ['milestone', 'sprint', 'phase', 'roadmap']);
  recordFile('execution/milestones.md', 'Tier 5', 'Milestones & Vertical Slices', `---
tier: 5
role: milestones
depends-on: domain/capabilities.md · execution/spikes.md
updated: ${dateStr}
---

# Milestones & Vertical Slices: ${projectName}

| Milestone | Scope | Task Count | Exit Criteria |
|:---|:---|:---|:---|
| **M0 — Walking Skeleton** | Repo setup, CI, DB schema, health check | ${dynamicTasks.filter(t => t.type === 'setup' || t.type === 'database').length} | End-to-end healthcheck green |
| **M1 — Core Domain MVP** | Auth, RBAC, primary ${industry} workflows | ${dynamicTasks.filter(t => t.type === 'backend' || t.type === 'frontend').length} | Must-have stories pass acceptance tests |
| **M2 — Hardening & Release** | QA automation, security, Docker/CI deploy | ${dynamicTasks.filter(t => t.type === 'testing' || t.type === 'deployment').length} | Zero critical defects; release gate G4 ready |
${planMilestones ? `\n---\n\n## Roadmap Breakdown\n\n${planMilestones}\n` : ''}`);

  // 40. P7 Validate: state/traceability.md (derived)
  const traceRows = dynamicTasks.slice(0, 40).map(t =>
    `| ${t.governs || 'CAP-001'} | ${t.id} (${t.title}) | ${(t.specRefs || []).join(', ') || 'architecture/system_design.md'} | ${t.verificationTarget || 'Tests pass'} |`
  ).join('\n');
  recordFile('state/traceability.md', 'State', 'Requirement-to-Task Traceability Matrix', `---
tier: state
role: traceability-matrix
derived-from: domain/capabilities.md · domain/user_stories.md · execution/tasks.md
updated: ${dateStr}
---

# Traceability Matrix (Derived): ${projectName}

| Governed Requirement | Task | Spec Refs | Verification Target |
|:---|:---|:---|:---|
${traceRows || '| CAP-001 | TASK-001 | foundation/brief.md | Build & tests pass |'}
`);

  // 41. Release Mode operations files (populated from deployment_releaseplan.md)
  const planRelease = extractSectionFromDraft(deployPlan, ['release', 'deploy', 'ci/cd', 'docker', 'rollback']);
  recordFile('operations/release_plan.md', 'Operations', 'Release Readiness Plan', `---
tier: operations
role: release-plan
updated: ${dateStr}
---

# Release Plan: ${projectName}

- **Target Hosting:** ${hosting}
- **Release Gate (G4):** All P7 checks green, CI/CD pipeline passing, rollback verified.
${planRelease ? `\n---\n\n## Deployment & Release Strategy\n\n${planRelease}\n` : ''}`);

  recordFile('operations/runbook.md', 'Operations', 'Operations & Incident Runbook', `---
tier: operations
role: runbook
updated: ${dateStr}
---

# Operations Runbook: ${projectName}

- **Health Check:** \`GET /api/health\` must return HTTP 200.
- **Database:** ${database} automated backups prior to every schema migration.
- **Rollback:** Revert container image tag and run down-migration only if schema-compatible.
`);

  recordFile('operations/handoff.md', 'Operations', 'Team & Agent Handoff', `---
tier: operations
role: handoff
updated: ${dateStr}
---

# Handoff Guide: ${projectName}

- **Profile:** ${profile} | **UI Surface:** ${hasUi ? 'Yes' : 'No'} | **Tasks:** ${dynamicTasks.length}
- **Start Building:** Read \`AGENTS.md\`, \`_index.md\`, and run \`bash .specs/tools/specs.sh next\`.
`);

  recordFile('state/learning_log.md', 'State', 'Retrospective & Learning Log', `---
tier: state
role: learning-log
updated: ${dateStr}
---

# Learning Log: ${projectName}

- **Baseline Created:** ${dateStr} via sequential \`G0 → P0..P7\` pipeline.
`);

  // Emit callbacks for all remaining system2specs v2.0.0 template files not explicitly overridden above
  if (recordFileCallback) {
    for (const [tplPath, tplContent] of Object.entries(baseTemplates)) {
      if (!recordedPaths.has(tplPath)) {
        const tierLabel = tplPath.includes('/') ? tplPath.split('/')[0] : 'Entry';
        recordFileCallback(tplPath, tierLabel, tplPath, tplContent);
      }
    }
  }

  return files;
}
