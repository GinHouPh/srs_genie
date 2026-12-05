import JSZip from 'jszip';
import {
  ProjectInput,
  GeneratedContent,
  VibeTask,
  SpecFileItem,
  AgentLogEntry,
  SRSFormData
} from '../types';
import { GoogleGenAI } from '@google/genai';
import { saasStore } from './saasStore';
import { cryptoService } from './cryptoService';
import { fetchAiProxy } from './aiProxyClient';
import { buildCanonicalSpecsSuite } from './specTemplates';
import { enrichTaskWithMultiAgentScope } from './specTaskDecomposer';

/**
 * Metadata table of all canonical spec files in the system2specs v2.0.0 multi-agent hierarchy
 */
export const SPEC_TIERS: {
  tier: string;
  name: string;
  category: string;
  description: string;
  files: { path: string; title: string; desc: string }[];
}[] = [
  {
    tier: 'Root',
    name: 'Universal Agent Directives & CI',
    category: 'root',
    description: 'Universal root manifests and CI validation parsed by AI agents before touching any file',
    files: [
      { path: 'AGENTS.md', title: 'Universal Agent Directives & Manifest', desc: 'Mode detection, golden rules, and navigation index' },
      { path: 'CLAUDE.md', title: 'Claude Code Adapter', desc: 'Claude Code worktree and session prefix instructions' },
      { path: '.github/workflows/specs-check.yml', title: 'Specs CI Check Workflow', desc: 'Automated PR validation using specs.sh check & scope' }
    ]
  },
  {
    tier: 'Entry',
    name: 'Navigation & Changelog',
    category: 'entry',
    description: 'Master navigation manifest, profile rules, regeneration cascades, and changelog',
    files: [
      { path: '_index.md', title: 'Project Index & Multi-Agent Runbook', desc: 'Spec file map, profiles, regeneration rules, and session protocol' },
      { path: 'CHANGELOG.md', title: 'Specification Methodology Changelog', desc: 'Version history and migration notes for system2specs v2.0.0' }
    ]
  },
  {
    tier: 'Tier 0',
    name: 'Foundation & Discovery',
    category: 'foundation',
    description: 'Root source of truth: vision, vocabulary, assumptions, risks, research, and component catalog',
    files: [
      { path: 'foundation/brief.md', title: 'Product Brief', desc: 'Scope, user roles, profile, autonomy, budgets, and non-negotiables' },
      { path: 'foundation/glossary.md', title: 'Domain Glossary', desc: 'Canonical vocabulary, forbidden synonyms, and entity mappings' },
      { path: 'foundation/assumptions.md', title: 'Assumptions Ledger', desc: 'Tracked assumptions with confidence scores and validation phases' },
      { path: 'foundation/risks.md', title: 'Risk Register', desc: 'Technical, delivery, and security risks with mitigations' },
      { path: 'foundation/research.md', title: 'Discovery & Technical Research', desc: 'Stack shortlist, build-vs-adopt analysis, and domain findings' },
      { path: 'foundation/component_catalog.md', title: 'Planning Component Catalog', desc: 'Profile-mapped planning components for Light/Standard/Deep' }
    ]
  },
  {
    tier: 'Tier 1',
    name: 'Domain & Business Logic',
    category: 'domain',
    description: 'Capabilities, user stories, domain rules, NFRs, and workflows',
    files: [
      { path: 'domain/capabilities.md', title: 'Product Capabilities & MoSCoW', desc: 'Vision, measurable objectives, capability map, and non-goals' },
      { path: 'domain/user_stories.md', title: 'User Stories & Acceptance Criteria', desc: 'Given/When/Then scenarios, negative cases, and capability links' },
      { path: 'domain/domain_rules.md', title: 'Business Rules & Invariants', desc: 'HARD/SOFT validation constraints and calculation rules' },
      { path: 'domain/nfr.md', title: 'Non-Functional Requirements', desc: 'Measurable latency, availability, scalability, and compliance targets' },
      { path: 'domain/workflows.md', title: 'Domain Workflows & State Machines', desc: 'Entity state transitions, lifecycle flows, and error catalog' }
    ]
  },
  {
    tier: 'Tier 2',
    name: 'Architecture & System Design',
    category: 'architecture',
    description: 'High-level component diagrams, module ownership map, data models, and RBAC security matrices',
    files: [
      { path: 'architecture/system_design.md', title: 'System Design & Components', desc: 'Layered architecture, cross-cutting concerns, and external integrations' },
      { path: 'architecture/module_map.md', title: 'Module Map & Owned Paths', desc: 'Module boundaries, allowed dependencies, and file ownership' },
      { path: 'architecture/data_model.md', title: 'Canonical Data Model', desc: 'Entities, attributes, lifecycle, classification, and relationships' },
      { path: 'architecture/security_model.md', title: 'Security & Auth Model', desc: 'Auth flow, RBAC matrix, threat model, secrets, and privacy' }
    ]
  },
  {
    tier: 'Tier 3',
    name: 'Contracts & Interfaces',
    category: 'contracts',
    description: 'Machine-verifiable API endpoints, SQL schema, UI contracts, design system, and user flows',
    files: [
      { path: 'contracts/api_contracts.md', title: 'API & Integration Contracts', desc: 'REST/GraphQL/CLI payloads, webhooks, and error schemas' },
      { path: 'contracts/database_schema.md', title: 'Database Schema & Migrations', desc: 'PostgreSQL/MySQL DDL, indexes, and triggers' },
      { path: 'contracts/ui_contracts.md', title: 'UI Component & State Contracts', desc: 'Routes, props, state machines, and UX states' },
      { path: 'contracts/design_system.md', title: 'Design System Tokens', desc: 'Typography, color palette, spacing, and component primitives' },
      { path: 'contracts/user_flows.md', title: 'End-to-End User Flows', desc: 'Step-by-step navigation and interaction journeys' }
    ]
  },
  {
    tier: 'Tier 4',
    name: 'Implementation Guides',
    category: 'implementation',
    description: 'Backend, frontend, infrastructure, testing, and coding standards',
    files: [
      { path: 'implementation/backend_guide.md', title: 'Backend Engineering Guide', desc: 'Folder structure, service patterns, and error handling' },
      { path: 'implementation/frontend_guide.md', title: 'Frontend Engineering Guide', desc: 'Component hierarchy, state stores, and styling' },
      { path: 'implementation/infrastructure.md', title: 'Infrastructure & Project Commands', desc: 'Project commands, Docker, CI/CD, observability, and env vars' },
      { path: 'implementation/testing_strategy.md', title: 'QA & Testing Strategy', desc: 'Test pyramid, test data, non-functional tests, and coverage gates' },
      { path: 'implementation/coding_standards.md', title: 'Coding Standards & Style', desc: 'TypeScript rules, linting, and git conventions' }
    ]
  },
  {
    tier: 'Tier 5',
    name: 'Execution & Tasks',
    category: 'execution',
    description: 'Vertical-slice tasks, dependency graph, milestones, spikes, and sprint roadmaps',
    files: [
      { path: 'execution/tasks.md', title: 'Master Canonical Task Backlog', desc: 'TASK-001..NNN with slice, lane, execution mode, tests first, and scope' },
      { path: 'execution/dependency_graph.md', title: 'Task Dependency Graph', desc: 'Mermaid DAG, parallel lanes, and critical path' },
      { path: 'execution/milestones.md', title: 'Milestones & Exit Criteria', desc: 'Delivery milestones, target dates, and verification gates' },
      { path: 'execution/spikes.md', title: 'Technical Spikes', desc: 'Time-boxed experiments for high-risk architectural unknowns' },
      { path: 'execution/sprint_plan.md', title: 'Sprint Roadmap (Multi-Agent)', desc: 'Multi-agent sprint allocations, lanes, and DoD' }
    ]
  },
  {
    tier: 'Operations',
    name: 'Release, Runbook & Handoff',
    category: 'operations',
    description: 'Release procedures, operational runbooks, and maintenance handoff guides',
    files: [
      { path: 'operations/release_plan.md', title: 'Release & Rollback Plan', desc: 'Pre-release checklist, rollout strategy, and rollback triggers' },
      { path: 'operations/runbook.md', title: 'Operations Runbook', desc: 'Monitoring, incident response, backup, and recovery procedures' },
      { path: 'operations/handoff.md', title: 'Project Handoff Guide', desc: 'Ownership transfer, credentials checklist, and maintenance cadence' }
    ]
  },
  {
    tier: 'Coordination',
    name: 'Multi-Agent Collaboration',
    category: 'coordination',
    description: 'Git-native atomic claims (claim/TASK-NNN), derived task board, and per-session state',
    files: [
      { path: 'coordination/protocol.md', title: 'Multi-Agent Coordination Protocol', desc: 'Worktree isolation, atomic claim branches, leases, and merge authority' },
      { path: 'coordination/task_board.md', title: 'Live Task Board Snapshot', desc: 'Generated view of task claims, leases, and completion state' },
      { path: 'coordination/agent_registry.md', title: 'Agent Session Registry Index', desc: 'Index of per-session files in coordination/sessions/' }
    ]
  },
  {
    tier: 'Agents',
    name: 'Planning & Execution Runbooks',
    category: 'agents',
    description: 'Plan mode pipeline (P0–P7), human gates (G1–G4), and Build mode execution runbooks',
    files: [
      { path: 'agents/planning_pipeline.md', title: 'Planning Pipeline (P0–P7)', desc: 'End-to-end Plan mode workflow from triage to baseline/v1' },
      { path: 'agents/plan_validation.md', title: 'Plan Validation & Ambiguity Linter', desc: 'Phase critic checklists and requirement ambiguity checks' },
      { path: 'agents/human_gates.md', title: 'Human Gates (G1–G4) & Autonomy', desc: 'Gate approval protocol, A1–A3 autonomy levels, and question format' },
      { path: 'agents/roles.md', title: 'Agent Roles & Authority', desc: 'Orchestrator, builder, reviewer, and integrator responsibilities' },
      { path: 'agents/onboarding.md', title: 'Agent Onboarding Runbook', desc: '5-step bootstrap checklist, worktree setup, and session file creation' },
      { path: 'agents/lifecycle.md', title: '6-Phase Agent Session Lifecycle', desc: 'Bootstrap, claiming, bounded coding, verification, and completion' },
      { path: 'agents/task_execution.md', title: 'Bounded Task Execution Guide', desc: 'Scope boundary rules (INCLUDED/EXCLUDED) and tests-first coding' },
      { path: 'agents/communication.md', title: 'Cross-Agent Communication Standard', desc: 'Standardized event schemas and per-session message streams' },
      { path: 'agents/verification.md', title: 'Evidence-Based Verification Standard', desc: 'Completion evidence files in state/completed/ and peer review gates' },
      { path: 'agents/conflict_resolution.md', title: 'Conflict Resolution & Recovery Guide', desc: 'Handling claim collisions, stale lease reclaims, and merge conflicts' }
    ]
  },
  {
    tier: 'State',
    name: 'Dynamic Agent State & Governance',
    category: 'state',
    description: 'Project phase ledger, ADRs, change requests, traceability, learning log, and known issues',
    files: [
      { path: 'state/current_state.md', title: 'Project State & Phase Ledger', desc: 'Current mode (planning/building/releasing), active milestone, and gates' },
      { path: 'state/decisions_log.md', title: 'Architecture Decision Records (ADR)', desc: 'Historical architectural rationale, reversibility, and revisit triggers' },
      { path: 'state/change_requests.md', title: 'Spec & Contract Change Requests', desc: 'Formal change proposals before modifying approved contracts' },
      { path: 'state/traceability.md', title: 'Requirements Traceability Matrix', desc: 'End-to-end mapping from goals to capabilities, stories, and tasks' },
      { path: 'state/learning_log.md', title: 'Engineering Learning Log', desc: 'Retrospectives, gotchas, and recurring pattern improvements' },
      { path: 'state/known_issues.md', title: 'Known Issues & Tech Debt', desc: 'Workarounds, deferred items, and bug backlog' }
    ]
  },
  {
    tier: 'Tools',
    name: 'Repository Coordination CLI',
    category: 'tools',
    description: 'Zero-dependency bash helper for checking specs, claiming tasks, and verifying scope',
    files: [
      { path: 'tools/specs.sh', title: 'specs.sh Coordination Helper', desc: 'CLI for check, status, next, claim, renew, release, scope, and messages' }
    ]
  }
];

/**
 * Converts nested form data into structured prompt text for AI ingestion
 */
export const formatFormDataForPrompt = (formData: SRSFormData): string => {
  let output = '';
  for (const [sectionId, fields] of Object.entries(formData || {})) {
    if (!fields || typeof fields !== 'object') continue;
    const sectionTitle = sectionId.replace(/_/g, ' ').toUpperCase();
    output += `\n## SECTION: ${sectionTitle}\n`;

    // Highlight user project summary and attached file if present in project_overview
    if (sectionId === 'project_overview') {
      const summary = fields['project_summary'];
      const fileName = fields['project_summary_file_name'];
      if (summary && typeof summary === 'string' && summary.trim().length > 0) {
        output += `### USER PROJECT SUMMARY & BUILD SPECIFICATION${fileName ? ` (Attached: ${fileName})` : ''}:\n${summary.trim()}\n\n`;
      }
    }

    for (const [fieldId, value] of Object.entries(fields)) {
      if (fieldId === 'project_summary' || fieldId === 'project_summary_file_name') continue;
      if (!value || (Array.isArray(value) && value.length === 0)) continue;
      const fieldLabel = fieldId.replace(/_/g, ' ');
      if (Array.isArray(value)) {
        output += `- **${fieldLabel}**: ${value.join(', ')}\n`;
      } else {
        output += `- **${fieldLabel}**: ${value}\n`;
      }
    }
  }
  return output;
};

/**
 * Dynamically synthesizes 15 to 25+ bespoke atomic tasks from project inputs
 */
export function generateDynamicProjectTasks(input: ProjectInput): VibeTask[] {
  const fd = input.formData || {};
  const projectName = input.name || 'Application';

  // Feature detectors
  const ecomList = (fd['core_features']?.['ecommerce_features'] as string[]) || [];
  const commsList = (fd['core_features']?.['communication_features'] as string[]) || [];
  const contentList = (fd['core_features']?.['content_management'] as string[]) || [];
  const userMgmtList = (fd['core_features']?.['user_management'] as string[]) || [];
  const searchList = (fd['core_features']?.['search_filter'] as string[]) || [];
  const bookingList = (fd['core_features']?.['booking_scheduling'] as string[]) || [];
  const automationList = (fd['core_features']?.['automation_workflow'] as string[]) || [];
  
  const hasEcommerce = ecomList.some(item => !item.toLowerCase().includes('not applicable') && !item.toLowerCase().includes('not needed'));
  const hasComms = commsList.some(item => !item.toLowerCase().includes('not needed'));
  const hasContent = contentList.some(item => !item.toLowerCase().includes('not needed'));
  const hasSearch = searchList.some(item => !item.toLowerCase().includes('not needed'));
  const hasBooking = bookingList.some(item => !item.toLowerCase().includes('not applicable'));
  const hasAutomation = automationList.some(item => !item.toLowerCase().includes('not needed'));
  const has2FA = userMgmtList.some(item => item.includes('Two-Factor') || item.includes('2FA') || item.includes('SSO'));

  const database = (fd['technical_requirements']?.['database_preference'] as string) || 'PostgreSQL';
  const backend = (fd['technical_requirements']?.['backend_stack'] as string) || 'Node.js / Express TypeScript';
  const frontend = (fd['technical_requirements']?.['frontend_stack'] as string) || 'React / TypeScript';

  // Architecture & Portal Detectors
  const projectArchetype = (fd['project_overview']?.['project_archetype'] as string) || '';
  const adminArchitecture = (fd['system_type']?.['admin_panel_architecture'] as string) || '';
  const subsystemPortals = (fd['system_type']?.['subsystem_portals'] as string[]) || [];

  const isNoAdmin = adminArchitecture.includes('No Admin Panel') || projectArchetype.includes('Client-Side Web Tool');
  const isDedicatedAdmin = adminArchitecture.includes('Decoupled Dedicated Admin App');
  const isMultiTenantSaas = projectArchetype.includes('Multi-Tenant B2B SaaS') || adminArchitecture.includes('Multi-Tier Admin Hierarchy');
  const isMarketplace = projectArchetype.includes('Multi-Sided Marketplace');

  const tasks: VibeTask[] = [];
  let taskCounter = 1;

  const nextId = () => {
    const id = `TASK-${taskCounter.toString().padStart(3, '0')}`;
    taskCounter++;
    return id;
  };

  // 1. Setup & Environment
  const t1 = nextId();
  tasks.push({
    id: t1,
    title: `Initialize Repository, Tooling & Strict TypeScript Conventions`,
    description: `Configure repository with ${frontend} and ${backend}, ESLint, Prettier, and strict TypeScript rules.`,
    prompt: `Initialize the repository structure per .specs/implementation/coding_standards.md. Configure tsconfig.json with strict type checking and setup husky pre-commit hooks.`,
    fileContext: `package.json, tsconfig.json, .eslintrc.json`,
    type: 'setup',
    status: 'done',
    complexity: 'XS'
  });

  // Custom User Specification Task from Project Summary (if present)
  const projectSummary = (fd['project_overview']?.['project_summary'] as string) || '';
  const attachedFile = (fd['project_overview']?.['project_summary_file_name'] as string) || '';
  if (projectSummary.trim()) {
    const tSummary = nextId();
    tasks.push({
      id: tSummary,
      title: `Implement Custom Capabilities from Project Build Summary`,
      description: `Engineer specialized domain services, custom workflows, and data transformations specified in the user's project summary${attachedFile ? ` (${attachedFile})` : ''}.`,
      prompt: `Review .specs/foundation/brief.md ('User-Provided Build Specification & Project Summary'). Implement domain handlers, validation constraints, and business logic specifically requested in the user's summary.`,
      fileContext: `.specs/foundation/brief.md, .specs/domain/domain_rules.md`,
      type: 'backend',
      status: 'todo',
      complexity: 'M',
      dependsOn: t1
    });
  }

  const t2 = nextId();
  tasks.push({
    id: t2,
    title: `Multi-Stage Containerization & Cloud Deployment Config`,
    description: `Author multi-stage Dockerfiles and Docker Compose orchestrating ${backend}, ${database}, and Redis cache.`,
    prompt: `Create Dockerfile and docker-compose.yml per .specs/implementation/infrastructure.md. Ensure non-root container users and health check endpoints.`,
    fileContext: `Dockerfile, docker-compose.yml, .env.example`,
    type: 'setup',
    status: 'todo',
    complexity: 'S',
    dependsOn: t1
  });

  // 2. Database & Data Models
  const t3 = nextId();
  tasks.push({
    id: t3,
    title: `Design Relational Database Schema & Executable DDL Migrations`,
    description: `Create relational tables, foreign key constraints, indexes, and triggers matching canonical entities in ${database}.`,
    prompt: `Execute the SQL migrations defined in .specs/contracts/database_schema.md. Verify tenant_id foreign keys, indexes, and UUID primary keys.`,
    fileContext: `src/database/migrations/, src/database/schema.ts`,
    type: 'database',
    status: 'todo',
    complexity: 'M',
    dependsOn: t2
  });

  const t4 = nextId();
  tasks.push({
    id: t4,
    title: `Multi-Tenant Isolation Middleware & Database Connection Pool`,
    description: `Implement database connection pool with automatic tenant isolation filtering to enforce DR-001.`,
    prompt: `Implement tenant-scoped query middleware following .specs/domain/domain_rules.md. Prevent cross-tenant data leakage on all queries.`,
    fileContext: `src/shared/database/tenantContext.ts`,
    type: 'database',
    status: 'todo',
    complexity: 'M',
    dependsOn: t3
  });

  // 3. Security, Auth & RBAC
  const t5 = nextId();
  tasks.push({
    id: t5,
    title: `Authentication Service with JWT & Sliding Session Refresh`,
    description: `Build user registration, Argon2 password hashing, JWT issue, and sliding refresh token rotation.`,
    prompt: `Implement authentication endpoints per .specs/contracts/api_contracts.md using security standards from .specs/architecture/security_model.md.`,
    fileContext: `src/modules/auth/auth.service.ts, src/modules/auth/auth.controller.ts`,
    type: 'backend',
    status: 'todo',
    complexity: 'M',
    dependsOn: t4
  });

  if (has2FA) {
    const t2fa = nextId();
    tasks.push({
      id: t2fa,
      title: `Two-Factor Authentication (TOTP / SMS) & Single Sign-On (SSO)`,
      description: `Implement authenticator app TOTP QR code generation, backup codes, and OAuth SSO integration.`,
      prompt: `Build 2FA verification guards per .specs/architecture/security_model.md. Require TOTP challenge on sensitive operations.`,
      fileContext: `src/modules/auth/totp.service.ts`,
      type: 'backend',
      status: 'todo',
      complexity: 'M',
      dependsOn: t5
    });
  }

  const t6 = nextId();
  tasks.push({
    id: t6,
    title: `Role-Based Access Control (RBAC) Permission Interceptor`,
    description: `Construct middleware verifying user roles against RBAC permission matrix before route handler execution.`,
    prompt: `Implement RBAC guards according to the permission matrix defined in .specs/architecture/security_model.md.`,
    fileContext: `src/shared/middleware/rbacGuard.ts`,
    type: 'backend',
    status: 'todo',
    complexity: 'S',
    dependsOn: t5
  });

  const t7 = nextId();
  tasks.push({
    id: t7,
    title: `Immutable Audit Logging & Security Telemetry Service`,
    description: `Create append-only audit trail logging user access, security modifications, and administrative actions.`,
    prompt: `Build audit logger satisfying DR-003 from .specs/domain/domain_rules.md. Ensure logs cannot be deleted or mutated.`,
    fileContext: `src/modules/audit/auditLogger.ts`,
    type: 'backend',
    status: 'todo',
    complexity: 'S',
    dependsOn: t6
  });

  // 4. Feature Services (Tailored to Form)
  let lastFeatureId = t7;

  if (hasEcommerce) {
    const tec1 = nextId();
    tasks.push({
      id: tec1,
      title: `Product Catalog, Pricing Tiers & Inventory Tracking Engine`,
      description: `Build product management repository with real-time stock deductions and category hierarchy.`,
      prompt: `Implement catalog APIs per .specs/contracts/api_contracts.md and enforce stock invariants in .specs/domain/domain_rules.md.`,
      fileContext: `src/modules/catalog/catalog.service.ts`,
      type: 'backend',
      status: 'todo',
      complexity: 'M',
      dependsOn: lastFeatureId
    });

    const tec2 = nextId();
    tasks.push({
      id: tec2,
      title: `Shopping Cart State Machine & Idempotent Checkout Processor`,
      description: `Implement checkout orchestration supporting idempotent payment requests and cart lockouts.`,
      prompt: `Build checkout handler per .specs/contracts/api_contracts.md. Ensure DR-002 idempotency key validation is enforced.`,
      fileContext: `src/modules/checkout/checkout.service.ts`,
      type: 'backend',
      status: 'todo',
      complexity: 'L',
      dependsOn: tec1
    });

    const tec3 = nextId();
    tasks.push({
      id: tec3,
      title: `Payment Gateway Integration, Webhooks & Automated Invoicing`,
      description: `Connect payment provider webhooks, handle transaction reconciliations, and generate VAT invoice PDFs.`,
      prompt: `Implement webhook verification and invoice delivery per .specs/contracts/api_contracts.md.`,
      fileContext: `src/modules/billing/webhookHandler.ts`,
      type: 'backend',
      status: 'todo',
      complexity: 'M',
      dependsOn: tec2
    });

    lastFeatureId = tec3;
  }

  if (hasContent) {
    const tc1 = nextId();
    tasks.push({
      id: tc1,
      title: `Media Asset Upload Pipeline & Cloud Storage Integration`,
      description: `Create presigned URL generator for secure direct-to-S3 uploads with MIME type validation.`,
      prompt: `Build asset upload controller per .specs/contracts/api_contracts.md and enforce file size caps.`,
      fileContext: `src/modules/media/mediaUpload.service.ts`,
      type: 'backend',
      status: 'todo',
      complexity: 'M',
      dependsOn: lastFeatureId
    });
    lastFeatureId = tc1;
  }

  if (hasComms) {
    const tcm1 = nextId();
    tasks.push({
      id: tcm1,
      title: `WebSocket Gateway for Real-Time Presence & Live Messaging`,
      description: `Construct WebSocket server handling client heartbeats, channel subscriptions, and low-latency message fanout.`,
      prompt: `Build WebSocket gateway per .specs/architecture/system_design.md with JWT token handshake validation.`,
      fileContext: `src/modules/realtime/websocketGateway.ts`,
      type: 'backend',
      status: 'todo',
      complexity: 'M',
      dependsOn: lastFeatureId
    });

    const tcm2 = nextId();
    tasks.push({
      id: tcm2,
      title: `Multi-Channel Notification Dispatcher (Email, In-App & Push)`,
      description: `Implement notification dispatcher with template compilation and user preference opt-outs.`,
      prompt: `Implement notification queues per .specs/implementation/backend_guide.md.`,
      fileContext: `src/modules/notifications/notificationDispatcher.ts`,
      type: 'backend',
      status: 'todo',
      complexity: 'S',
      dependsOn: tcm1
    });
    lastFeatureId = tcm2;
  }

  if (hasSearch) {
    const ts1 = nextId();
    tasks.push({
      id: ts1,
      title: `Full-Text Search Indexing & Faceted Query Engine`,
      description: `Build indexing pipeline and search endpoints with fuzzy matching and category filters.`,
      prompt: `Implement search endpoints per .specs/contracts/api_contracts.md.`,
      fileContext: `src/modules/search/search.service.ts`,
      type: 'backend',
      status: 'todo',
      complexity: 'M',
      dependsOn: lastFeatureId
    });
    lastFeatureId = ts1;
  }

  if (hasBooking) {
    const tb1 = nextId();
    tasks.push({
      id: tb1,
      title: `Booking Calendar & Conflict-Free Slot Reservation Engine`,
      description: `Implement appointment scheduling with timezone conversion and atomic double-booking prevention.`,
      prompt: `Build reservation service per .specs/domain/domain_rules.md ensuring lock-safe transactions.`,
      fileContext: `src/modules/booking/booking.service.ts`,
      type: 'backend',
      status: 'todo',
      complexity: 'M',
      dependsOn: lastFeatureId
    });
    lastFeatureId = tb1;
  }

  if (hasAutomation) {
    const tau = nextId();
    tasks.push({
      id: tau,
      title: `Background Worker Queue & Scheduled Cron Job Runner`,
      description: `Configure Redis-backed BullMQ workers for asynchronous batch processing and cron triggers.`,
      prompt: `Configure worker queues per .specs/architecture/system_design.md with exponential backoff retries.`,
      fileContext: `src/modules/workers/queueManager.ts`,
      type: 'backend',
      status: 'todo',
      complexity: 'M',
      dependsOn: lastFeatureId
    });
    lastFeatureId = tau;
  }

  // 5. Frontend Interfaces & User Experience
  const tf1 = nextId();
  tasks.push({
    id: tf1,
    title: `Frontend Application Shell, Responsive Layout & Navigation Tree`,
    description: `Construct responsive layout with collapsible navigation, theme tokens, and breadcrumbs in ${frontend}.`,
    prompt: `Build app shell per .specs/contracts/ui_contracts.md following styling rules in .specs/implementation/frontend_guide.md.`,
    fileContext: `src/components/layout/AppShell.tsx`,
    type: 'frontend',
    status: 'todo',
    complexity: 'M',
    dependsOn: t1
  });

  const tf2 = nextId();
  tasks.push({
    id: tf2,
    title: `Authentication, Registration & User Onboarding Views`,
    description: `Create login, signup, password reset, and organization onboarding forms with client-side validation.`,
    prompt: `Implement auth screens matching .specs/contracts/ui_contracts.md with accessible form inputs.`,
    fileContext: `src/views/auth/AuthPage.tsx`,
    type: 'frontend',
    status: 'todo',
    complexity: 'M',
    dependsOn: tf1
  });

  const tf3 = nextId();
  tasks.push({
    id: tf3,
    title: `Main Operational Dashboard & Visual Analytics Charts`,
    description: `Build KPI dashboard displaying live statistics, activity feeds, and data charts.`,
    prompt: `Construct dashboard components per .specs/contracts/ui_contracts.md using typed service clients.`,
    fileContext: `src/views/dashboard/DashboardView.tsx`,
    type: 'frontend',
    status: 'todo',
    complexity: 'L',
    dependsOn: tf2
  });

  const tf4 = nextId();
  tasks.push({
    id: tf4,
    title: `Feature Workspace Views & Reactive Store Management`,
    description: `Develop main domain resource tables, creation modals, filters, and optimistic UI updates.`,
    prompt: `Implement feature modules matching contracts in .specs/contracts/ui_contracts.md.`,
    fileContext: `src/views/workspace/WorkspaceView.tsx`,
    type: 'frontend',
    status: 'todo',
    complexity: 'L',
    dependsOn: tf3
  });

  // Dedicated Portal & Admin Surface Implementation Tasks
  let lastPortalTaskId = tf4;

  if (isDedicatedAdmin) {
    const tAdmin = nextId();
    tasks.push({
      id: tAdmin,
      title: `Decoupled Admin Backoffice Application & Staff Operations Console`,
      description: `Build separate dedicated admin single-page application with staff authentication, system health dashboard, and audit management.`,
      prompt: `Develop the decoupled admin application per .specs/contracts/ui_contracts.md. Ensure distinct auth credentials and session isolation from the primary client app.`,
      fileContext: `apps/admin/src/views/AdminOverview.tsx, apps/admin/src/App.tsx`,
      type: 'frontend',
      status: 'todo',
      complexity: 'XL',
      dependsOn: tf4
    });
    lastPortalTaskId = tAdmin;
  } else if (isMultiTenantSaas) {
    const tSaas = nextId();
    tasks.push({
      id: tSaas,
      title: `Tenant Organization Console, Team Seats & Subscription Management UI`,
      description: `Implement tenant workspace management, member invitations, role delegation, and self-serve billing portal.`,
      prompt: `Construct the tenant organization settings view per .specs/contracts/ui_contracts.md and enforce tenant boundaries from .specs/domain/domain_rules.md.`,
      fileContext: `src/views/tenant/TenantConsole.tsx, src/views/tenant/BillingSettings.tsx`,
      type: 'frontend',
      status: 'todo',
      complexity: 'L',
      dependsOn: tf4
    });
    lastPortalTaskId = tSaas;
  } else if (isMarketplace) {
    const tMarketplace = nextId();
    tasks.push({
      id: tMarketplace,
      title: `Vendor Merchant Hub, Payout Management & Platform Operator Console`,
      description: `Create dedicated merchant portal for catalog listing, sales order fulfillment, payout balance tracking, and dispute resolution.`,
      prompt: `Implement vendor management interfaces per .specs/contracts/ui_contracts.md and marketplace commission rules in .specs/domain/domain_rules.md.`,
      fileContext: `src/views/vendor/VendorPortal.tsx, src/views/admin/DisputeConsole.tsx`,
      type: 'frontend',
      status: 'todo',
      complexity: 'XL',
      dependsOn: tf4
    });
    lastPortalTaskId = tMarketplace;
  } else if (isNoAdmin) {
    const tLocal = nextId();
    tasks.push({
      id: tLocal,
      title: `Client-Side Offline Persistence, LocalStorage Sync & Data Export Handlers`,
      description: `Implement client-side data persistence, JSON/CSV export routines, and offline recovery mechanisms with zero backend dependency.`,
      prompt: `Build reactive client-side storage handlers per .specs/implementation/frontend_guide.md ensuring robust offline data persistence.`,
      fileContext: `src/services/localPersistence.ts, src/services/exportService.ts`,
      type: 'frontend',
      status: 'todo',
      complexity: 'M',
      dependsOn: tf4
    });
    lastPortalTaskId = tLocal;
  }

  // 6. Agent Protocol & Tools
  const tmcp = nextId();
  tasks.push({
    id: tmcp,
    title: `Model Context Protocol (MCP) Server for Autonomous Coding Agents`,
    description: `Expose an MCP JSON-RPC protocol endpoint enabling Cursor, Claude Code, and Windsurf to query specs directly.`,
    prompt: `Implement MCP protocol handler exposing get_spec_file, get_spec_index, and list_spec_tasks per .specs/contracts/api_contracts.md.`,
    fileContext: `src/modules/mcp/mcpServer.ts`,
    type: 'backend',
    status: 'todo',
    complexity: 'M',
    dependsOn: lastFeatureId
  });

  // 7. Quality Assurance, E2E & CI/CD
  const tqa1 = nextId();
  tasks.push({
    id: tqa1,
    title: `Unit & Integration Test Suite with 85% Code Coverage Gate`,
    description: `Author unit tests for services, domain invariant guards, and API endpoint integration tests.`,
    prompt: `Implement test suites per .specs/implementation/testing_strategy.md using Vitest and Supertest.`,
    fileContext: `tests/unit/, tests/integration/`,
    type: 'testing',
    status: 'todo',
    complexity: 'M',
    dependsOn: tf4
  });

  const tqa2 = nextId();
  tasks.push({
    id: tqa2,
    title: `End-to-End Playwright Automation & GitHub Actions CI/CD Pipeline`,
    description: `Build automated browser tests for registration, checkout, and core flows, integrated into GitHub Actions.`,
    prompt: `Create Playwright E2E suites and .github/workflows/deploy.yml per .specs/implementation/infrastructure.md.`,
    fileContext: `e2e/flows.spec.ts, .github/workflows/main.yml`,
    type: 'deployment',
    status: 'todo',
    complexity: 'M',
    dependsOn: tqa1
  });

  return tasks.map((t, idx) => enrichTaskWithMultiAgentScope(t, idx));
}

/**
 * Step 1: Generates the Master Project Plan Draft from 15-section form inputs
 */
export async function generateProjectPlanDraft(
  input: ProjectInput,
  modelDef: any,
  onProgress?: (log: AgentLogEntry) => void
): Promise<{ draft: string; dynamicTasks: VibeTask[] }> {
  const fd = input.formData || {};
  const projectName = input.name || (fd['project_overview']?.['project_name'] as string) || 'Modern Web Application';
  const industry = (fd['project_overview']?.['industry'] as string) || 'Technology & Software';
  const projectType = (fd['project_overview']?.['project_type'] as string) || 'Full-Scale Production System';
  const appTypes = Array.isArray(fd['system_type']?.['application_type'])
    ? (fd['system_type']?.['application_type'] as string[]).join(', ')
    : (fd['system_type']?.['application_type'] as string) || 'Web Application';

  const dateStr = new Date().toISOString().split('T')[0];

  // 1. Intake Log
  onProgress?.({
    id: crypto.randomUUID(),
    timestamp: new Date().toLocaleTimeString(),
    type: 'thought',
    title: 'Parsing 15-Section Intake Schema',
    content: `Ingested requirements for "${projectName}" (${projectType}) in ${industry}. Detected platforms: ${appTypes}. Preparing Master Project Plan Draft generation.`,
    meta: { tier: 'Intake' }
  });

  // Extract dynamic tasks in memory for prompt and fallback synthesis
  const dynamicTasks = generateDynamicProjectTasks(input);

  // Attempt live AI generation via active provider if configured
  const aiProviders = saasStore.getAiProviders();
  const targetProvider = (modelDef?.providerId
    ? aiProviders.find(p => p.id === modelDef.providerId)
    : null)
    || aiProviders.find(p => p.isActive && p.models?.some(m => m.id === modelDef?.id))
    || aiProviders.find(p => p.type === 'google' && p.isActive)
    || aiProviders.find(p => p.isActive);

  let activeKey = targetProvider?.apiKey || '';
  if (targetProvider?.type === 'google' && !activeKey) {
    activeKey = process.env.API_KEY || (import.meta as any).env?.VITE_GEMINI_API_KEY || '';
  }

  if (activeKey && (activeKey.startsWith('aes_gcm$') || activeKey.startsWith('enc_b64_'))) {
    try {
      activeKey = await cryptoService.decryptSecret(activeKey);
    } catch {}
  }

  let draft = '';
  const targetModel = modelDef?.id || 'gemini-2.5-flash';
  const providerType = targetProvider?.type || 'google';

  const formattedInput = formatFormDataForPrompt(fd);
  const prompt = `You are a World-Class Principal Enterprise Software Architect.
Synthesize an executive, high-density MASTER PROJECT SPECIFICATION DRAFT in 600 to 800 words for the project "${projectName}".

INPUT REQUIREMENTS:
${formattedInput}

DYNAMIC TASK BACKLOG (${dynamicTasks.length} Tasks identified):
${dynamicTasks.map(t => `- [${t.id}] ${t.title} (${t.complexity}) - ${t.description}`).join('\n')}

Generate a comprehensive document containing:
1. EXECUTIVE ARCHITECTURE & VISION (Scope, non-negotiable SLAs, target users, boundaries)
2. DOMAIN MODELING & BUSINESS INVARIANTS (Exact entities, multi-tenant boundaries, DR-001..DR-005)
3. SECURITY & ACCESS CONTROL SPECIFICATION (Argon2id, JWT sliding tokens, RBAC permission matrix)
4. SYSTEM ARCHITECTURE & INTERFACE CONTRACTS (Layered design, REST endpoints, PostgreSQL DDL migrations)
5. UI / UX CONTRACTS (Component hierarchy, route tables, optimistic state management)
6. TASK BREAKDOWN & SPRINT ROADMAP (Sequential execution plan for autonomous AI coding agents)

Format in clean, structured Markdown.`;

  if (targetProvider && (activeKey || targetProvider.baseUrl)) {
    try {
      onProgress?.({
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString(),
        type: 'action',
        title: `Invoking AI Engine (${modelDef?.name || targetModel}) via ${targetProvider.name}`,
        content: `Connecting to ${targetProvider.name} (${targetModel}) to synthesize an exhaustive Master Specification Draft...`
      });

      if (providerType === 'google') {
        const ai = new GoogleGenAI({ apiKey: activeKey });
        const res = await ai.models.generateContent({
          model: targetModel.startsWith('gemini') ? targetModel : 'gemini-2.5-flash',
          contents: prompt
        });

        if (res.text && res.text.length > 200) {
          draft = res.text;
        }
      } else {
        // Anthropic / OpenAI-compatible / AgentRouter / Ollama / Custom API
        const defaultBaseUrl = providerType === 'anthropic' ? 'https://api.anthropic.com/v1' : 'https://api.openai.com/v1';
        const rawBaseUrl = (targetProvider.baseUrl || defaultBaseUrl).replace(/\/+$/, '');
        const isAnthropic = rawBaseUrl.includes('api.anthropic.com') || (providerType === 'anthropic' && !targetProvider.baseUrl);
        const isAgentRouter = rawBaseUrl.includes('agentrouter') || targetProvider.name.toLowerCase().includes('agentrouter');

        const headers: Record<string, string> = {
          'Content-Type': 'application/json'
        };
        if (activeKey && activeKey !== 'ollama-local') {
          headers['Authorization'] = `Bearer ${activeKey}`;
        }
        if (isAgentRouter) {
          headers['Originator'] = 'codex_cli_rs';
        }

        if (isAnthropic) {
          const messagesEndpoint = rawBaseUrl.endsWith('/v1') ? `${rawBaseUrl}/messages` : `${rawBaseUrl}/v1/messages`;
          const res = await fetchAiProxy(messagesEndpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-api-key': activeKey,
              'anthropic-version': '2023-06-01',
              'anthropic-dangerous-direct-browser-access': 'true'
            },
            body: {
              model: targetModel,
              max_tokens: 8192,
              system: 'You are a World-Class Principal Enterprise Software Architect.',
              messages: [
                { role: 'user', content: prompt }
              ]
            },
            signal: AbortSignal.timeout(180000)
          });

          if (res.ok) {
            const data = await res.json();
            draft = Array.isArray(data.content)
              ? data.content
                  .filter((block: any) => block && block.type === 'text' && typeof block.text === 'string')
                  .map((block: any) => block.text)
                  .join('\n')
              : '';
          } else {
            const errJson = await res.json().catch(() => ({}));
            const errMsg = errJson.error?.message || errJson.message || `HTTP ${res.status}`;
            throw new Error(errMsg);
          }
        } else if (isAgentRouter) {
          // AgentRouter uses the OpenAI Responses API (/v1/responses)
          const requestBody: any = {
            model: targetModel,
            input: prompt
          };

          const timeoutMs = (targetModel.includes('6.1') || targetModel.includes('astra')) ? 300000 : 180000;
          const res = await fetchAiProxy(`${rawBaseUrl}/responses`, {
            method: 'POST',
            headers,
            body: requestBody,
            signal: AbortSignal.timeout(timeoutMs)
          });

          if (res.ok) {
            const data = await res.json();
            const msg = data.output?.find((o: any) => o.type === 'message');
            draft = msg?.content?.[0]?.text || '';
          } else {
            const errJson = await res.json().catch(() => ({}));
            throw new Error(errJson.error?.message || errJson.message || `HTTP ${res.status}`);
          }
        } else {
          // Standard /v1/chat/completions endpoint (proxied to bypass browser CORS)
          const res = await fetchAiProxy(`${rawBaseUrl}/chat/completions`, {
            method: 'POST',
            headers,
            body: {
              model: targetModel,
              messages: [
                { role: 'system', content: 'You are a World-Class Principal Enterprise Software Architect.' },
                { role: 'user', content: prompt }
              ],
              max_tokens: 8192,
              temperature: 0.2
            },
            signal: AbortSignal.timeout(180000)
          });

          if (res.ok) {
            const data = await res.json();
            draft = data.choices?.[0]?.message?.content || '';
          } else {
            const errJson = await res.json().catch(() => ({}));
            const errMsg = errJson.error?.message || errJson.message || '';
            if (errMsg.includes('/v1/responses')) {
              headers['Originator'] = 'codex_cli_rs';
              const retryBody: any = { 
                model: targetModel, 
                input: prompt
              };
              const retry = await fetch(`${rawBaseUrl}/responses`, {
                method: 'POST',
                headers,
                body: JSON.stringify(retryBody),
                signal: AbortSignal.timeout(180000)
              });
              if (retry.ok) {
                const retryData = await retry.json();
                const msg = retryData.output?.find((o: any) => o.type === 'message');
                draft = msg?.content?.[0]?.text || '';
              }
            }
            if (!draft) {
              throw new Error(errMsg || `HTTP ${res.status}`);
            }
          }
        }
      }

      if (draft && draft.length > 200) {
        onProgress?.({
          id: crypto.randomUUID(),
          timestamp: new Date().toLocaleTimeString(),
          type: 'thought',
          title: `Master Project Plan Draft Synthesized via ${targetProvider.name}`,
          content: `Successfully synthesized ${draft.length.toLocaleString()} characters of comprehensive architectural specification draft via ${modelDef?.name || targetModel}.`
        });
      }
    } catch (e: any) {
      console.warn(`AI Draft generation failed via ${targetProvider?.name}:`, e);
      onProgress?.({
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString(),
        type: 'thought',
        title: 'AI Provider Fallback Engaged',
        content: `Live synthesis call to ${targetProvider?.name || 'AI Engine'} encountered a notice: ${e?.message || 'Network/Timeout'}. Engaging deterministic enterprise synthesis engine to guarantee zero downtime.`
      });
    }
  }

  // If draft wasn't generated by AI (or offline/fallback), generate complete deterministic draft
  if (!draft) {
    const backend = (fd['technical_requirements']?.['backend_stack'] as string) || 'Node.js / Express TypeScript';
    const database = (fd['technical_requirements']?.['database_preference'] as string) || 'PostgreSQL 16 + Redis';
    const frontend = (fd['technical_requirements']?.['frontend_stack'] as string) || 'React 19 / TypeScript / Tailwind CSS';
    const hosting = (fd['deployment']?.['cloud_provider'] as string) || 'AWS (ECS / Aurora PostgreSQL)';
    const compliance = Array.isArray(fd['security']?.['compliance_standards'])
      ? (fd['security']?.['compliance_standards'] as string[]).join(', ')
      : 'SOC 2, GDPR, OWASP Top 10';

    draft = `# Master Project Specification Draft: ${projectName}
**Generated Date:** ${dateStr}  
**Architecture Classification:** Enterprise ${projectType} (${industry})  
**Core Stack:** ${backend} · ${database} · ${frontend} · Hosted on ${hosting}

---

## 1. Executive Vision & Scope
${projectName} is engineered to deliver a highly reliable, scalable, and secure operational platform for ${industry}.
It eliminates manual bottlenecks, enforces strict multi-tenant isolation, and integrates modern client interfaces with resilient cloud services.

### Non-Negotiable Engineering Constraints
- **Latency SLA:** P95 API response times under 200ms across all core transactional paths.
- **Security Compliance:** Enforce ${compliance} controls, AES-256 data-at-rest encryption, and TLS 1.3 in-transit.
- **Availability:** 99.9% uptime target with automated failover and container self-healing.
- **Tenancy Isolation:** Zero-tolerance data bleed across tenant partitions enforced via database middleware.

---

## 2. Domain Entities & Invariants
- **DR-001 (Multi-Tenant Partitioning):** All queries MUST contain an explicit \`tenant_id\` constraint.
- **DR-002 (Idempotency Key Verification):** Payment and mutating operations require an \`idempotency_key\` header.
- **DR-003 (Audit Trail Immutability):** Administrative and security events write to an append-only audit stream.
- **DR-004 (Graceful Degradation):** Background queue failures retry with exponential backoff without stalling client APIs.

---

## 3. Dynamic Execution Task Backlog
The project has been decomposed into ${dynamicTasks.length} sequential atomic tasks:
${dynamicTasks.map(t => `### ${t.id}: ${t.title}\n- **Complexity:** ${t.complexity}\n- **Type:** ${t.type}\n- **Depends On:** ${t.dependsOn || 'None (Genesis)'}\n- **Action:** ${t.prompt}\n`).join('\n')}

---

## 4. Architectural Verification Plan
- **Unit Testing:** Vitest coverage targeting 85%+ on all domain services and validation rules.
- **Integration Testing:** Supertest against PostgreSQL test containers.
- **Agent Interoperability:** Model Context Protocol (MCP) server endpoints enabled for Cursor, Claude Code, and Windsurf.
`;

    onProgress?.({
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString(),
      type: 'thought',
      title: 'Deterministic Specification Draft Generated',
      content: `Constructed comprehensive Master Project Plan Draft comprising executive vision, domain rules, ${dynamicTasks.length} atomic tasks, and verification gates.`
    });
  }

  // Phase 2 Completion: Emit full draft text for live rendering in Viewport Tab 2
  onProgress?.({
    id: crypto.randomUUID(),
    timestamp: new Date().toLocaleTimeString(),
    type: 'draft_chunk',
    title: 'Master Project Plan Draft Finalized',
    content: draft,
    meta: { tokens: Math.round(draft.length / 4) }
  });

  // Phase 3: Emit Formulated Dynamic Tasks
  onProgress?.({
    id: crypto.randomUUID(),
    timestamp: new Date().toLocaleTimeString(),
    type: 'task_extracted',
    title: 'Formulated Dynamic Execution Tasks',
    content: `Identified ${dynamicTasks.length} bespoke atomic tasks tailored to "${projectName}", spanning setup, relational schema, security guards, feature services, UI shell, MCP agent server, and testing.`,
    meta: { taskCount: dynamicTasks.length }
  });

  return { draft, dynamicTasks };
}

/**
 * Step 2: Compiles the full system2specs v2.0.0 .specs suite derived from the Master Plan Draft
 */
export function synthesizeSpecsSuite(
  input: ProjectInput,
  dynamicTasks?: VibeTask[],
  draftText?: string,
  onProgress?: (log: AgentLogEntry) => void
): Record<string, string> {
  const files: Record<string, string> = {};

  const recordFile = (path: string, tier: string, title: string, content: string) => {
    files[path] = content;
    onProgress?.({
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString(),
      type: 'file_created',
      title: `Compiled .specs/${path}`,
      content: `Forged ${title} (${tier}) according to canonical specification rules.`,
      meta: { file: path, tier, tokens: Math.round(content.length / 4) }
    });
  };

  const tasks = dynamicTasks && dynamicTasks.length > 0 ? dynamicTasks : generateDynamicProjectTasks(input);

  return buildCanonicalSpecsSuite(input, tasks, draftText, recordFile);
}

/**
 * Generates tailored AI coding agent configuration rules for popular IDEs (Cursor, Claude Code, Windsurf, Antigravity)
 */
export function generateIdeRules(projectName: string = 'Application'): {
  cursorRules: string;
  claudeMd: string;
  windsurfRules: string;
  agentRules: string;
} {
  const cursorRules = `# Cursor AI Rules for ${projectName}

You are an expert autonomous software engineer working on **${projectName}**.
This repository strictly operates under the **Cross-Platform Multi-Agent Specification Architecture (System 2)**.

## Mandatory Reading Protocol:
1. Parse \`AGENTS.md\` at repository root and \`.specs/_index.md\` first before inspecting or editing any file.
2. Read \`.specs/coordination/protocol.md\` for worktree isolation, atomic task claiming, and lease rules.
3. Check \`.specs/coordination/task_board.md\` and \`.specs/state/current_state.md\` to ascertain active sprint milestones, open tasks, and immediate blockers.
4. Consult \`.specs/foundation/brief.md\` for product scope and non-negotiable architectural boundaries.
5. Review \`.specs/domain/domain_rules.md\` to ensure business invariants (DR-001..DR-NNN) are strictly maintained.

## Execution Directives:
- Claim an unblocked task on \`.specs/coordination/task_board.md\` before making edits. Work on exactly one task at a time.
- Respect \`Scope boundary: INCLUDED\` and \`EXCLUDED\`. Modifying files outside your declared scope is a protocol violation.
- Read corresponding contracts in \`.specs/contracts/\` (api_contracts.md, database_schema.md, ui_contracts.md) before writing implementation code.
- Follow \`.specs/implementation/coding_standards.md\` for language idioms, linters, and strict TypeScript types (never use \`any\`).
- Enforce \`.specs/architecture/security_model.md\` for token validation, zero-trust RBAC, and input sanitization.
- When finishing a task, satisfy verification targets per \`.specs/agents/verification.md\` and update \`.specs/state/current_state.md\`.
`;

  const claudeMd = `# Claude Code Guidelines: ${projectName}

## System Overview
- **Project Name:** ${projectName}
- **Architecture Standard:** SRS Genie™ System 2 Multi-Agent Architecture (\`AGENTS.md\` + \`.specs/\`)
- **Coordination Protocol:** \`.specs/coordination/protocol.md\` & \`.specs/coordination/task_board.md\`
- **Strategic Blueprints:** \`strategic_plans/\` (PRD, Architecture SAD, Tech Spec TSD, Project Plan)

## Core Commands
- Build: \`npm run build\`
- Dev Server: \`npm run dev\`
- Tests: \`npm test\`
- Typecheck: \`npx tsc --noEmit\`

## Autonomous Agent Invariants
- **Universal Manifest:** Always follow directives in \`AGENTS.md\` and runbooks in \`.specs/agents/\`.
- **Worktree Isolation:** Always work in an isolated git worktree (\`agent/{session_id}\`). Never edit directly on \`main\`.
- **Contracts First:** Never invent schemas, DB columns, or API routes outside of \`.specs/contracts/\`.
- **Domain Rules:** Always verify logic against business invariants in \`.specs/domain/domain_rules.md\`.
- **Security:** Follow \`.specs/architecture/security_model.md\`. All endpoints must enforce tenant isolation and input sanitization.
- **Task Leases:** Claim tasks on \`.specs/coordination/task_board.md\`. Respect 4-hour lease boundaries.
- **Evidence-Based Completion:** Provide reproducible test logs and verification evidence before completing tasks.
`;

  const windsurfRules = `# Windsurf Cascade Rules: ${projectName}

- **Universal Entrypoint:** Parse \`AGENTS.md\` and \`.specs/_index.md\` before generating or modifying any code.
- **Coordination & Leases:** Check \`.specs/coordination/task_board.md\` and follow \`.specs/coordination/protocol.md\`.
- **Scope Boundary Invariants:** Modify only files declared under your claimed task's \`Scope boundary: INCLUDED\` list.
- **Contract Enforcement:** All API endpoints and database models must strictly adhere to \`.specs/contracts/api_contracts.md\` and \`.specs/contracts/database_schema.md\`.
- **Quality Gates:** Code must pass \`.specs/implementation/coding_standards.md\` and \`.specs/agents/verification.md\` with zero TypeScript errors or linter warnings.
- **Audit Logging:** Maintain architectural consistency and document design decisions in \`.specs/state/decisions_log.md\`.
`;

  const agentRules = `# Autonomous Agent Global Rules: ${projectName}

1. Consult \`AGENTS.md\` and \`.specs/_index.md\` before inspecting or modifying any repository source code.
2. Coordinate with peer agents via \`.specs/coordination/protocol.md\` and \`.specs/coordination/task_board.md\`.
3. Work in an isolated Git worktree (\`agent/{session_id}\`) and respect \`INCLUDED\` scope boundaries.
4. Maintain strict backward compatibility with contracts defined in \`.specs/contracts/\`.
5. Adhere to zero-trust RBAC and multi-tenant isolation outlined in \`.specs/architecture/security_model.md\`.
6. Compile verifiable test evidence per \`.specs/agents/verification.md\` and update \`.specs/state/current_state.md\` after task completion.
`;

  return { cursorRules, claudeMd, windsurfRules, agentRules };
}

/**
 * Packages the entire .specs hierarchy and strategic planning documents into a downloadable .zip file
 */
export async function downloadSpecsZip(
  specs: Record<string, string>,
  projectName: string = 'project',
  strategicPlans?: Record<string, string>
) {
  const zip = new JSZip();
  const root = zip.folder('.specs');

  if (!root) throw new Error('Failed to create zip folder');

  for (const [filePath, content] of Object.entries(specs)) {
    if (filePath === 'AGENTS.md' || filePath === 'CLAUDE.md' || filePath.startsWith('.github/')) {
      zip.file(filePath, content);
    } else {
      root.file(filePath, content);
    }
  }

  // Ensure AGENTS.md exists at zip root
  if (specs['AGENTS.md'] && !zip.file('AGENTS.md')) {
    zip.file('AGENTS.md', specs['AGENTS.md']);
  }

  // Also include the 9 Strategic Planning Documents in a dedicated folder if available
  if (strategicPlans && Object.keys(strategicPlans).length > 0) {
    const plansFolder = zip.folder('strategic_plans');
    if (plansFolder) {
      for (const [filename, content] of Object.entries(strategicPlans)) {
        plansFolder.file(filename, content);
      }
    }
  }

  // Generate and include IDE agent rules (keep CLAUDE.md from specs if already present)
  const ideRules = generateIdeRules(projectName);
  zip.file('.cursorrules', ideRules.cursorRules);
  if (!specs['CLAUDE.md']) {
    zip.file('CLAUDE.md', ideRules.claudeMd);
  }
  zip.file('.windsurfrules', ideRules.windsurfRules);
  zip.file('.agentrules', ideRules.agentRules);

  // Also include a root README_FOR_AI_AGENTS.md for the developer
  zip.file('README_FOR_AI_AGENTS.md', `# ${projectName} - Autonomous Multi-Agent Specification Suite (system2specs v2.0.0)

This repository contains a full **AGENTS.md** manifest, **CLAUDE.md** adapter, **.github/workflows/specs-check.yml** CI check, **.specs/** multi-agent specification directory, and **strategic_plans/** suite generated by **SRS Genie™**.

## Repository Structure
- \`AGENTS.md\` & \`CLAUDE.md\`: Root universal manifests and operational directives for all AI coding agents.
- \`.github/workflows/specs-check.yml\`: Automated PR validation running \`bash .specs/tools/specs.sh check\` and \`scope\`.
- \`.specs/\`: Canonical specification, planning, operations, and coordination files:
  - **Entry:** \`_index.md\`, \`CHANGELOG.md\`
  - **Tier 0 (Foundation):** \`brief.md\`, \`glossary.md\`, \`assumptions.md\`, \`risks.md\`, \`research.md\`, \`component_catalog.md\`
  - **Tier 1 (Domain):** \`capabilities.md\`, \`user_stories.md\`, \`domain_rules.md\`, \`nfr.md\`, \`workflows.md\`
  - **Tier 2 (Architecture):** \`system_design.md\`, \`module_map.md\`, \`data_model.md\`, \`security_model.md\`
  - **Tier 3 (Contracts):** \`api_contracts.md\`, \`database_schema.md\`, \`ui_contracts.md\`, \`design_system.md\`, \`user_flows.md\`
  - **Tier 4 (Implementation):** \`backend_guide.md\`, \`frontend_guide.md\`, \`infrastructure.md\`, \`testing_strategy.md\`, \`coding_standards.md\`
  - **Tier 5 (Execution):** \`tasks.md\`, \`dependency_graph.md\`, \`milestones.md\`, \`spikes.md\`, \`sprint_plan.md\`
  - **Operations:** \`release_plan.md\`, \`runbook.md\`, \`handoff.md\`
  - **Coordination:** \`protocol.md\`, \`task_board.md\`, \`agent_registry.md\`, \`sessions/\`, \`messages/\`
  - **Agents Runbooks:** \`planning_pipeline.md\`, \`plan_validation.md\`, \`human_gates.md\`, \`roles.md\`, \`onboarding.md\`, \`lifecycle.md\`, \`task_execution.md\`, \`communication.md\`, \`verification.md\`, \`conflict_resolution.md\`
  - **State:** \`current_state.md\`, \`decisions_log.md\`, \`change_requests.md\`, \`traceability.md\`, \`learning_log.md\`, \`known_issues.md\`, \`completed/\`
  - **Tools:** \`tools/specs.sh\` (zero-dependency bash helper for \`check\`, \`status\`, \`next\`, \`claim\`, \`renew\`, \`release\`, \`scope\`, \`messages\`)
- \`strategic_plans/\`: 9 specialized strategic planning documents generated by micro-agents.

## How to use with your AI Agent:
1. **Cursor / Windsurf / Codex / Gemini CLI / Copilot:** Point the agent to \`AGENTS.md\` at the repository root.
2. **Claude Code:** Uses \`CLAUDE.md\` (which imports \`@AGENTS.md\`) and isolated git worktrees (\`.specs/agents/onboarding.md\`).
3. **CLI Validation:** Run \`bash .specs/tools/specs.sh check\` and \`bash .specs/tools/specs.sh status\`.
`);

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const sanitizedName = projectName.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  a.href = url;
  a.download = `${sanitizedName}-specs.zip`;
  a.click();
  URL.revokeObjectURL(url);
}

import { SpecAgent, SpecAgentOptions } from './specAgent';

/**
 * Master generator function called on form submission with live progress streaming,
 * powered by the dedicated SpecAgent micro-agent.
 */
export async function generateComprehensiveSpecPackage(
  input: ProjectInput,
  selectedModelId?: string,
  onProgress?: (log: AgentLogEntry) => void,
  options?: SpecAgentOptions
): Promise<GeneratedContent> {
  // Lookup model definition or fallback to system default
  const availableModels = saasStore.getAvailableModels();
  const defaultModelId = saasStore.getDefaultModel();
  const modelDef = (selectedModelId ? availableModels.find(m => m.id === selectedModelId) : null)
    || availableModels.find(m => m.id === defaultModelId)
    || saasStore.getDefaultModelDefinition()
    || availableModels[0];

  const agent = new SpecAgent(input, modelDef, onProgress, options);
  return agent.execute();
}
