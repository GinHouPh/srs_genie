import {
  ProjectInput,
  GeneratedContent,
  VibeTask,
  AgentLogEntry,
  SRSFormData,
  AIModelDefinition,
  GenerationCheckpoint,
  GenerationPauseReason,
  DomainSpecsOverrides,
  HumanGateId,
  HumanGateRequest,
  GateDecisionRecord,
  GateQuestion,
  HybridRoutingConfig
} from '../types';
import { GoogleGenAI } from '@google/genai';
import { saasStore } from './saasStore';
import { cryptoService } from './cryptoService';
import { fetchAiProxy } from './aiProxyClient';
import {
  buildCanonicalSpecsSuite,
  detectHasUi,
  detectProjectProfile,
  extractSectionFromDraft
} from './specTemplates';
import { validateSpecSuite } from './specValidator';
import { SPEC_TIERS, formatFormDataForPrompt, generateDynamicProjectTasks } from './specGeneratorService';
import { cloneSpecsTemplateForProject, getMasterSpecsTemplates } from './specsTemplateRepository';
import { decomposeProjectTasksAgentic } from './specTaskDecomposer';
import {
  STRATEGIC_PLAN_DEFINITIONS,
  buildStrategicPlanPrompt,
  StrategicPlanDocumentId,
  SPEC_AGENT_SYSTEM_DIRECTIVE
} from './specAgentPrompts';
import {
  generateDeterministicProjectPlan,
  generateDeterministicPRD,
  generateDeterministicDesigns,
  generateDeterministicArchitecture,
  generateDeterministicTechSpec,
  generateDeterministicRoadmap,
  generateDeterministicRisk,
  generateDeterministicQA,
  generateDeterministicDeployment
} from './planningTemplates';
import { compileConsolidatedIeee830SRS } from './srsDocumentCompiler';

/**
 * Architecture rules specification describing the 61-file system2specs v2.0.0 Multi-Agent hierarchy,
 * roles, dependency DAG, and regeneration cascade triggers.
 */
export interface SpecArchitectureRule {
  path: string;
  tier: string;
  role: string;
  dependsOn?: string[];
  triggersRegen?: string[];
  description: string;
}

export const SPEC_ARCHITECTURE_RULES: SpecArchitectureRule[] = [
  // Root
  {
    path: 'AGENTS.md',
    tier: 'Root',
    role: 'universal-agent-manifest',
    triggersRegen: ['_index.md', 'coordination/*', 'agents/*'],
    description: 'Universal root manifest parsed by AI agents before touching any repository file.'
  },
  {
    path: 'CLAUDE.md',
    tier: 'Root',
    role: 'claude-adapter',
    dependsOn: ['AGENTS.md'],
    description: 'Claude Code adapter importing AGENTS.md and setting worktree/session conventions.'
  },
  {
    path: '.github/workflows/specs-check.yml',
    tier: 'Root',
    role: 'ci-specs-check',
    dependsOn: ['tools/specs.sh'],
    description: 'GitHub Actions PR workflow running specs.sh check and scope verification.'
  },
  // Entry
  {
    path: '_index.md',
    tier: 'Entry',
    role: 'multi-agent-navigation-manifest',
    dependsOn: ['AGENTS.md'],
    description: 'Root navigation manifest, profiles, and regeneration cascade rules read first by AI agents.'
  },
  {
    path: 'CHANGELOG.md',
    tier: 'Entry',
    role: 'methodology-changelog',
    description: 'Version history and migration guide for system2specs v2.0.0.'
  },
  // Tier 0
  {
    path: 'foundation/brief.md',
    tier: 'Tier 0',
    role: 'source-of-truth',
    triggersRegen: ['domain/*', 'architecture/*', 'contracts/*', 'implementation/*', 'execution/*'],
    description: 'Authoritative product brief: scope, user roles, profile, autonomy, budgets, non-negotiables.'
  },
  {
    path: 'foundation/glossary.md',
    tier: 'Tier 0',
    role: 'canonical-vocabulary',
    triggersRegen: ['all files (for term consistency)'],
    description: 'Canonical domain terms and forbidden synonyms to prevent terminology drift.'
  },
  {
    path: 'foundation/assumptions.md',
    tier: 'Tier 0',
    role: 'assumptions-ledger',
    dependsOn: ['foundation/brief.md'],
    description: 'Tracked assumptions with confidence scores and validation phases.'
  },
  {
    path: 'foundation/risks.md',
    tier: 'Tier 0',
    role: 'risk-register',
    dependsOn: ['foundation/brief.md'],
    description: 'Technical, delivery, and security risks with mitigations and triggers.'
  },
  {
    path: 'foundation/research.md',
    tier: 'Tier 0',
    role: 'discovery-research',
    description: 'Stack shortlist, build-vs-adopt analysis, and domain findings.'
  },
  {
    path: 'foundation/component_catalog.md',
    tier: 'Tier 0',
    role: 'component-catalog',
    description: 'Profile-mapped planning components for Light, Standard, and Deep projects.'
  },
  // Tier 1
  {
    path: 'domain/capabilities.md',
    tier: 'Tier 1',
    role: 'product-capabilities',
    dependsOn: ['foundation/brief.md'],
    triggersRegen: ['domain/user_stories.md'],
    description: 'Vision, measurable objectives, capability map, MoSCoW, and non-goals.'
  },
  {
    path: 'domain/user_stories.md',
    tier: 'Tier 1',
    role: 'user-stories',
    dependsOn: ['foundation/brief.md', 'domain/capabilities.md'],
    triggersRegen: ['execution/tasks.md', 'implementation/testing_strategy.md'],
    description: 'Given/When/Then acceptance criteria, negative cases, and capability links.'
  },
  {
    path: 'domain/domain_rules.md',
    tier: 'Tier 1',
    role: 'business-invariants',
    dependsOn: ['foundation/brief.md'],
    triggersRegen: ['architecture/*', 'contracts/*'],
    description: 'Non-negotiable business rules and database invariants (DR-001..DR-NNN).'
  },
  {
    path: 'domain/nfr.md',
    tier: 'Tier 1',
    role: 'non-functional-requirements',
    dependsOn: ['foundation/brief.md'],
    triggersRegen: ['architecture/system_design.md', 'implementation/testing_strategy.md'],
    description: 'Measurable latency, availability, scalability, and compliance targets.'
  },
  {
    path: 'domain/workflows.md',
    tier: 'Tier 1',
    role: 'domain-workflows',
    dependsOn: ['domain/user_stories.md', 'domain/domain_rules.md'],
    description: 'Entity state machines, lifecycle transitions, and error catalog.'
  },
  // Tier 2
  {
    path: 'architecture/system_design.md',
    tier: 'Tier 2',
    role: 'system-architecture',
    dependsOn: ['foundation/brief.md', 'domain/domain_rules.md', 'domain/nfr.md'],
    triggersRegen: ['contracts/*', 'implementation/*'],
    description: 'Component architecture, cross-cutting design, integrations, and inter-service flow.'
  },
  {
    path: 'architecture/module_map.md',
    tier: 'Tier 2',
    role: 'module-ownership-map',
    dependsOn: ['architecture/system_design.md'],
    triggersRegen: ['execution/tasks.md'],
    description: 'Module boundaries, allowed dependencies, and owned filesystem paths.'
  },
  {
    path: 'architecture/data_model.md',
    tier: 'Tier 2',
    role: 'canonical-data-model',
    dependsOn: ['domain/domain_rules.md', 'domain/user_stories.md'],
    triggersRegen: ['contracts/database_schema.md', 'contracts/api_contracts.md', 'contracts/ui_contracts.md'],
    description: 'Canonical entities, lifecycle, classification, relationships, and keys.'
  },
  {
    path: 'architecture/security_model.md',
    tier: 'Tier 2',
    role: 'security-and-auth',
    dependsOn: ['domain/user_stories.md', 'domain/domain_rules.md'],
    triggersRegen: ['contracts/api_contracts.md'],
    description: 'Authentication strategy, RBAC matrix, threat model, secrets, and privacy.'
  },
  // Tier 3
  {
    path: 'contracts/api_contracts.md',
    tier: 'Tier 3',
    role: 'api-contracts',
    dependsOn: ['architecture/data_model.md', 'architecture/security_model.md'],
    triggersRegen: ['contracts/ui_contracts.md', 'implementation/testing_strategy.md'],
    description: 'OpenAPI/CLI/webhook contracts, JSON request/response payloads, and error schemas.'
  },
  {
    path: 'contracts/database_schema.md',
    tier: 'Tier 3',
    role: 'database-schema',
    dependsOn: ['architecture/data_model.md'],
    triggersRegen: ['implementation/backend_guide.md'],
    description: 'Production PostgreSQL/MySQL DDL migrations, indexes, constraints, and triggers.'
  },
  {
    path: 'contracts/ui_contracts.md',
    tier: 'Tier 3',
    role: 'ui-contracts',
    dependsOn: ['architecture/system_design.md', 'contracts/api_contracts.md'],
    triggersRegen: ['implementation/frontend_guide.md'],
    description: 'Route tables, component state contracts, and UX states.'
  },
  {
    path: 'contracts/design_system.md',
    tier: 'Tier 3',
    role: 'design-system-tokens',
    dependsOn: ['foundation/brief.md'],
    triggersRegen: ['contracts/ui_contracts.md', 'implementation/frontend_guide.md'],
    description: 'Design tokens, typography, color palette, and component primitives.'
  },
  {
    path: 'contracts/user_flows.md',
    tier: 'Tier 3',
    role: 'user-flows',
    dependsOn: ['domain/user_stories.md', 'contracts/ui_contracts.md'],
    description: 'End-to-end navigation and interactive user journeys.'
  },
  // Tier 4
  {
    path: 'implementation/backend_guide.md',
    tier: 'Tier 4',
    role: 'backend-guide',
    dependsOn: ['architecture/system_design.md', 'contracts/api_contracts.md'],
    description: 'Directory layouts, service-repository patterns, and error handlers.'
  },
  {
    path: 'implementation/frontend_guide.md',
    tier: 'Tier 4',
    role: 'frontend-guide',
    dependsOn: ['contracts/ui_contracts.md', 'contracts/design_system.md'],
    description: 'Component patterns, custom hooks, and state management.'
  },
  {
    path: 'implementation/infrastructure.md',
    tier: 'Tier 4',
    role: 'infrastructure',
    dependsOn: ['architecture/system_design.md'],
    description: 'Project commands, Dockerfiles, CI/CD, observability, backup, and environment variables.'
  },
  {
    path: 'implementation/testing_strategy.md',
    tier: 'Tier 4',
    role: 'testing-strategy',
    dependsOn: ['domain/user_stories.md', 'contracts/api_contracts.md', 'domain/nfr.md'],
    description: 'Unit, integration, E2E, and non-functional test coverage targets and mocking rules.'
  },
  {
    path: 'implementation/coding_standards.md',
    tier: 'Tier 4',
    role: 'coding-standards',
    description: 'TypeScript strict mode, ESLint, Prettier, and conventional commit standards.'
  },
  // Tier 5
  {
    path: 'execution/tasks.md',
    tier: 'Tier 5',
    role: 'canonical-task-list',
    dependsOn: ['domain/user_stories.md', 'architecture/module_map.md', 'contracts/*'],
    description: 'Vertical-slice task contracts with execution mode, tests first, done when, and scope boundaries.'
  },
  {
    path: 'execution/dependency_graph.md',
    tier: 'Tier 5',
    role: 'dependency-graph',
    dependsOn: ['execution/tasks.md'],
    description: 'Mermaid Directed Acyclic Graph (DAG) visualizing execution sequence and parallel lanes.'
  },
  {
    path: 'execution/milestones.md',
    tier: 'Tier 5',
    role: 'milestones',
    dependsOn: ['execution/tasks.md'],
    description: 'Delivery milestones, exit criteria, and verification gates.'
  },
  {
    path: 'execution/spikes.md',
    tier: 'Tier 5',
    role: 'technical-spikes',
    dependsOn: ['foundation/assumptions.md', 'foundation/risks.md'],
    description: 'Time-boxed experiments resolving high-risk architectural unknowns.'
  },
  {
    path: 'execution/sprint_plan.md',
    tier: 'Tier 5',
    role: 'sprint-plan',
    dependsOn: ['execution/tasks.md'],
    description: 'Multi-agent sprint scope, lane allocations, and Definition of Done.'
  },
  // Operations
  {
    path: 'operations/release_plan.md',
    tier: 'Operations',
    role: 'release-plan',
    dependsOn: ['implementation/infrastructure.md', 'execution/milestones.md'],
    description: 'Pre-release checklist, rollout strategy, and rollback triggers.'
  },
  {
    path: 'operations/runbook.md',
    tier: 'Operations',
    role: 'ops-runbook',
    dependsOn: ['implementation/infrastructure.md'],
    description: 'Monitoring, incident response, backup, and recovery procedures.'
  },
  {
    path: 'operations/handoff.md',
    tier: 'Operations',
    role: 'project-handoff',
    description: 'Ownership transfer, credentials checklist, and maintenance cadence.'
  },
  // Coordination
  {
    path: 'coordination/protocol.md',
    tier: 'Coordination',
    role: 'multi-agent-protocol',
    dependsOn: ['AGENTS.md', '_index.md'],
    description: 'Git worktree isolation, atomic claim/TASK-NNN branches, leases, and integrator merge authority.'
  },
  {
    path: 'coordination/task_board.md',
    tier: 'Coordination',
    role: 'task-board-snapshot',
    dependsOn: ['execution/tasks.md', 'coordination/protocol.md'],
    description: 'Derived task board snapshot generated from git refs and state/completed/.'
  },
  {
    path: 'coordination/agent_registry.md',
    tier: 'Coordination',
    role: 'agent-registry',
    dependsOn: ['coordination/protocol.md'],
    description: 'Index pointing to per-session files in coordination/sessions/.'
  },
  // Agents Runbooks
  {
    path: 'agents/planning_pipeline.md',
    tier: 'Agents',
    role: 'planning-pipeline-runbook',
    dependsOn: ['AGENTS.md'],
    description: 'Plan mode pipeline (P0–P7) from triage and discovery to baseline/v1.'
  },
  {
    path: 'agents/plan_validation.md',
    tier: 'Agents',
    role: 'plan-validation-runbook',
    dependsOn: ['agents/planning_pipeline.md'],
    description: 'Phase critic checklists and requirement ambiguity linter rules.'
  },
  {
    path: 'agents/human_gates.md',
    tier: 'Agents',
    role: 'human-gates-runbook',
    dependsOn: ['agents/planning_pipeline.md'],
    description: 'Human gates (G1–G4), autonomy levels (A1–A3), and structured question format.'
  },
  {
    path: 'agents/roles.md',
    tier: 'Agents',
    role: 'agent-roles',
    dependsOn: ['coordination/protocol.md'],
    description: 'Orchestrator, builder, reviewer, and integrator role authorities.'
  },
  {
    path: 'agents/onboarding.md',
    tier: 'Agents',
    role: 'agent-onboarding-runbook',
    dependsOn: ['coordination/protocol.md'],
    description: '5-step bootstrap checklist, worktree setup, per-session file, and message stream init.'
  },
  {
    path: 'agents/lifecycle.md',
    tier: 'Agents',
    role: 'agent-lifecycle-runbook',
    dependsOn: ['agents/onboarding.md', 'coordination/protocol.md'],
    description: '6-phase agent lifecycle from bootstrap, atomic claim, bounded coding to peer verification.'
  },
  {
    path: 'agents/task_execution.md',
    tier: 'Agents',
    role: 'task-execution-guide',
    dependsOn: ['implementation/coding_standards.md'],
    description: 'Scope boundary invariants (INCLUDED/EXCLUDED allowlists) and tests-first coding.'
  },
  {
    path: 'agents/communication.md',
    tier: 'Agents',
    role: 'communication-standard',
    dependsOn: ['coordination/protocol.md'],
    description: 'Standardized markdown event schemas and append-only message stream specifications.'
  },
  {
    path: 'agents/verification.md',
    tier: 'Agents',
    role: 'verification-standard',
    dependsOn: ['implementation/testing_strategy.md'],
    description: 'Mandatory completion evidence files in state/completed/ and peer review gates.'
  },
  {
    path: 'agents/conflict_resolution.md',
    tier: 'Agents',
    role: 'conflict-resolution-guide',
    dependsOn: ['coordination/protocol.md'],
    description: 'Deterministic recovery algorithms for claim collisions, crashed agent reclaims, and merge conflicts.'
  },
  // State & Tools
  {
    path: 'state/current_state.md',
    tier: 'State',
    role: 'live-state',
    description: 'Project phase ledger (planning/building/releasing), active milestone, and open gates.'
  },
  {
    path: 'state/decisions_log.md',
    tier: 'State',
    role: 'decisions-log',
    description: 'Architecture Decision Records (ADRs) with reversibility, driving requirements, and revisit triggers.'
  },
  {
    path: 'state/change_requests.md',
    tier: 'State',
    role: 'change-requests',
    description: 'Formal change request log required before modifying approved contracts.'
  },
  {
    path: 'state/traceability.md',
    tier: 'State',
    role: 'traceability-matrix',
    dependsOn: ['domain/capabilities.md', 'domain/user_stories.md', 'execution/tasks.md'],
    description: 'End-to-end traceability from goals to capabilities, stories, rules, and tasks.'
  },
  {
    path: 'state/learning_log.md',
    tier: 'State',
    role: 'learning-log',
    description: 'Retrospectives, gotchas, and recurring pattern improvements.'
  },
  {
    path: 'state/known_issues.md',
    tier: 'State',
    role: 'known-issues',
    description: 'Known limitations, tech debt watchpoints, and deferred items.'
  },
  {
    path: 'tools/specs.sh',
    tier: 'Tools',
    role: 'coordination-cli',
    description: 'Zero-dependency bash helper for check, status, next, claim, renew, release, scope, and messages.'
  }
];

/**
 * Dedicated AI Specification Agent (SpecAgent)
 * 
 * Staged Planning Protocol:
 * 1. Consolidate SRS form answers into context
 * 2. Generate the 9 Specialized Strategic Planning Documents (Parent Project Plan, PRD, designs, architecture, tech_spec, roadmap, risk, qa, deployment)
 * 3. Read & understand .specs architecture rules (tiers, dependencies, regeneration cascades)
 * 4. Update the system2specs v2.0.0 .specs files & dynamic tasks based on the 9 Specialized Planning Documents
 * 5. Finalize and package for Viewport Previews, ZIP exports, and MCP
 */
export class SpecGenerationPausedError extends Error {
  readonly pauseReason: GenerationPauseReason;
  readonly failedStep?: string;
  readonly pendingGate?: HumanGateRequest;

  constructor(
    pauseReason: GenerationPauseReason,
    message: string,
    failedStep?: string,
    pendingGate?: HumanGateRequest
  ) {
    super(message);
    this.name = 'SpecGenerationPausedError';
    this.pauseReason = pauseReason;
    this.failedStep = failedStep;
    this.pendingGate = pendingGate;
  }
}

export interface SpecAgentOptions {
  resumeCheckpoint?: GenerationCheckpoint;
  onCheckpoint?: (patch: Partial<GenerationCheckpoint>) => void;
  abortSignal?: AbortSignal;
  forceDeterministicRemaining?: boolean;
  hybridRouting?: HybridRoutingConfig;
}

export class SpecAgent {
  private input: ProjectInput;
  private modelDef: AIModelDefinition;
  private onProgress?: (log: AgentLogEntry) => void;
  private options?: SpecAgentOptions;
  private strategicPlans: Record<string, string> = {};
  private majorProjectPlan: string = '';
  private dynamicTasks: VibeTask[] = [];
  private compiledSpecs: Record<string, string> = {};
  private domainSpecsOverrides: DomainSpecsOverrides = {};
  private resolvedGates: Partial<Record<HumanGateId, GateDecisionRecord>> = {};
  private totalInputTokens: number = 0;
  private totalOutputTokens: number = 0;

  constructor(
    input: ProjectInput,
    modelDef: AIModelDefinition,
    onProgress?: (log: AgentLogEntry) => void,
    options?: SpecAgentOptions
  ) {
    this.input = input;
    this.modelDef = modelDef;
    this.onProgress = onProgress;
    this.options = options;

    const cp = options?.resumeCheckpoint;
    if (cp) {
      const savedPlans = cp.completedStrategicPlans || cp.partialStrategicPlans;
      if (savedPlans && typeof savedPlans === 'object') {
        this.strategicPlans = { ...savedPlans };
      }
      if (Array.isArray(cp.dynamicTasks) && cp.dynamicTasks.length > 0) {
        this.dynamicTasks = [...cp.dynamicTasks];
      }
      if (cp.domainSpecsOverrides && typeof cp.domainSpecsOverrides === 'object') {
        this.domainSpecsOverrides = { ...cp.domainSpecsOverrides };
      }
      if (cp.resolvedGates && typeof cp.resolvedGates === 'object') {
        this.resolvedGates = { ...cp.resolvedGates };
      }
      this.totalInputTokens = cp.inputTokens || 0;
      this.totalOutputTokens = cp.outputTokens || 0;
    }
  }

  private emit(log: Omit<AgentLogEntry, 'id' | 'timestamp'>) {
    if (this.onProgress) {
      this.onProgress({
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString(),
        ...log,
        meta: {
          ...log.meta,
          inputTokens: this.totalInputTokens,
          outputTokens: this.totalOutputTokens,
          totalTokens: this.totalInputTokens + this.totalOutputTokens
        }
      });
    }
  }

  private emitCheckpoint(patch: Partial<GenerationCheckpoint>) {
    this.options?.onCheckpoint?.({
      ...patch,
      inputTokens: this.totalInputTokens,
      outputTokens: this.totalOutputTokens,
      lastUpdatedAt: new Date().toISOString()
    });
  }

  private checkAborted() {
    if (this.options?.abortSignal?.aborted) {
      throw new SpecGenerationPausedError('user_paused', 'Generation paused by user.');
    }
  }

  private classifyPauseError(err: any): GenerationPauseReason | null {
    if (err instanceof SpecGenerationPausedError) return err.pauseReason;
    const msg = String(err?.message || err || '').toLowerCase();
    if (
      msg.includes('402') ||
      msg.includes('insufficient') ||
      msg.includes('quota') ||
      msg.includes('billing') ||
      msg.includes('credit') ||
      msg.includes('balance') ||
      msg.includes('exceeded')
    ) {
      return 'quota_exceeded';
    }
    if (
      msg.includes('401') ||
      msg.includes('403') ||
      msg.includes('unauthorized') ||
      msg.includes('forbidden') ||
      msg.includes('invalid api key') ||
      msg.includes('api key not valid')
    ) {
      return 'auth_error';
    }
    if (
      msg.includes('429') ||
      msg.includes('529') ||
      msg.includes('overloaded') ||
      msg.includes('rate limit') ||
      msg.includes('too many requests')
    ) {
      return 'rate_limited';
    }
    if (msg.includes('empty text') || msg.includes('stop_reason: max_tokens')) {
      return 'network_error';
    }
    if (
      msg.includes('timeout') ||
      msg.includes('aborted') ||
      msg.includes('failed to fetch') ||
      msg.includes('econnreset') ||
      msg.includes('network')
    ) {
      return 'network_error';
    }
    return null;
  }

  /**
   * Helper to execute prompt against active AI Provider with intelligent auto-failover
   */
  private async executeModelPrompt(prompt: string, overrideModelDef?: AIModelDefinition): Promise<string> {
    this.checkAborted();
    if (this.options?.forceDeterministicRemaining) {
      return '';
    }
    const aiProviders = saasStore.getAiProviders();
    const activeModelDef = overrideModelDef || this.modelDef;

    // Priority candidates
    const candidates: { provider: any; modelId: string }[] = [];

    const explicitProvider = activeModelDef?.providerId
      ? aiProviders.find(p => p.id === activeModelDef.providerId)
      : null;

    if (explicitProvider && explicitProvider.isActive) {
      candidates.push({ provider: explicitProvider, modelId: activeModelDef?.id || 'gemini-2.5-flash' });
    }

    const matchingProvider = aiProviders.find(p => p.isActive && p.models?.some(m => m.id === activeModelDef?.id));
    if (matchingProvider && !candidates.some(c => c.provider.id === matchingProvider.id)) {
      candidates.push({ provider: matchingProvider, modelId: activeModelDef?.id || matchingProvider.models[0]?.id });
    }

    // Only auto-discover fallback providers when the user has not explicitly selected an active provider/model
    if (candidates.length === 0) {
      const agentRouter = aiProviders.find(p => (p.id === 'prov_agentrouter' || p.name.toLowerCase().includes('agentrouter')) && p.isActive);
      if (agentRouter && !candidates.some(c => c.provider.id === agentRouter.id)) {
        candidates.push({ provider: agentRouter, modelId: 'gpt-5.6-sol' });
      }

      for (const p of aiProviders) {
        if (p.isActive && !candidates.some(c => c.provider.id === p.id)) {
          candidates.push({ provider: p, modelId: p.models?.[0]?.id || 'gpt-4o' });
        }
      }
    }

    let lastError: any = null;
    const isTransientError = (err: any): boolean => {
      const msg = String(err?.message || err || '').toLowerCase();
      return (
        msg.includes('429') ||
        msg.includes('529') ||
        msg.includes('overloaded') ||
        msg.includes('rate limit') ||
        msg.includes('too many requests') ||
        msg.includes('timeout') ||
        msg.includes('aborted') ||
        msg.includes('502') ||
        msg.includes('503') ||
        msg.includes('504') ||
        msg.includes('econnreset')
      );
    };

    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    for (const { provider: targetProvider, modelId: targetModel } of candidates) {
      const maxAttempts = 3;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          let activeKey = targetProvider?.apiKey || '';
          if (targetProvider?.type === 'google' && !activeKey) {
            activeKey = process.env.API_KEY || (import.meta as any).env?.VITE_GEMINI_API_KEY || '';
          }

          if (activeKey && (activeKey.startsWith('aes_gcm$') || activeKey.startsWith('enc_b64_'))) {
            try {
              activeKey = await cryptoService.decryptSecret(activeKey);
            } catch {}
          }

          if (!activeKey && !targetProvider.baseUrl) break;

          // Route to Google Gemini
          if (targetProvider.type === 'google') {
            if (!activeKey || activeKey.includes('AIzaSyAMzGX1Ecar')) {
              // Skip invalid placeholder key to failover immediately
              break;
            }
            const ai = new GoogleGenAI({ apiKey: activeKey });
            const res = await ai.models.generateContent({
              model: targetModel.startsWith('gemini') ? targetModel : 'gemini-2.5-flash',
              contents: prompt
            });
            const text = res.text || '';
            if (text.trim().length > 50) {
              const usage: any = (res as any).usageMetadata;
              this.totalInputTokens += usage?.promptTokenCount || Math.round(prompt.length / 4);
              this.totalOutputTokens += usage?.candidatesTokenCount || Math.round(text.length / 4);
              return text;
            }
          }

          // Route to Anthropic, AgentRouter, or OpenAI-compatible
          const defaultBaseUrl = targetProvider.type === 'anthropic' ? 'https://api.anthropic.com/v1' : 'https://api.openai.com/v1';
          const rawBaseUrl = (targetProvider.baseUrl || defaultBaseUrl).replace(/\/+$/, '');
          const isAnthropic = rawBaseUrl.includes('api.anthropic.com') || (targetProvider.type === 'anthropic' && !targetProvider.baseUrl);
          const isAgentRouter = rawBaseUrl.includes('agentrouter') || targetProvider.name.toLowerCase().includes('agentrouter');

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
                max_tokens: 32768,
                system: SPEC_AGENT_SYSTEM_DIRECTIVE,
                messages: [
                  { role: 'user', content: prompt }
                ]
              },
              signal: AbortSignal.timeout(300000)
            });

            if (res.ok) {
              const data = await res.json();
              this.totalInputTokens += data.usage?.input_tokens || Math.round(prompt.length / 4);
              const text = Array.isArray(data.content)
                ? data.content
                    .filter((block: any) => block && block.type === 'text' && typeof block.text === 'string')
                    .map((block: any) => block.text)
                    .join('\n')
                : '';
              this.totalOutputTokens += data.usage?.output_tokens || Math.round(text.length / 4);
              if (text.trim().length > 50) {
                return text;
              }
              throw new Error(
                `${targetProvider.name} (${targetModel}) returned empty text (${text.trim().length} chars, stop_reason: ${data.stop_reason || 'unknown'}).`
              );
            } else {
              const errData = await res.json().catch(() => ({}));
              const errMsg = errData.error?.message || errData.message || res.statusText || `HTTP ${res.status}`;
              throw new Error(`${targetProvider.name} (${targetModel}) HTTP ${res.status}: ${errMsg}`);
            }
          } else {
            const headers: Record<string, string> = {
              'Content-Type': 'application/json'
            };
            if (activeKey && activeKey !== 'ollama-local') {
              headers['Authorization'] = `Bearer ${activeKey}`;
            }
            if (isAgentRouter) {
              headers['Originator'] = 'codex_cli_rs';
            }

            if (isAgentRouter) {
            const timeoutMs = (targetModel.includes('6.1') || targetModel.includes('astra')) ? 420000 : 360000;
            const res = await fetchAiProxy(`${rawBaseUrl}/responses`, {
              method: 'POST',
              headers,
              body: {
                model: targetModel,
                input: prompt,
                reasoning: { effort: 'low' },
                stream: true
              },
              signal: AbortSignal.timeout(timeoutMs)
            });

            if (!res.ok) {
              const err = await res.json().catch(() => ({}));
              throw new Error(`AgentRouter error (${res.status}): ${err.error?.message || err.message || res.status}`);
            }

            if (res.body) {
              const reader = res.body.getReader();
              const decoder = new TextDecoder();
              let buffer = '';
              let accumulatedText = '';

              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                  const trimmed = line.trim();
                  if (!trimmed || !trimmed.startsWith('data:')) continue;
                  const jsonStr = trimmed.replace(/^data:\s*/, '');
                  if (jsonStr === '[DONE]') continue;
                  try {
                    const payload = JSON.parse(jsonStr);
                    if (typeof payload.delta === 'string') {
                      accumulatedText += payload.delta;
                    } else if (payload.delta?.text) {
                      accumulatedText += payload.delta.text;
                    } else if (payload.text) {
                      accumulatedText += payload.text;
                    } else if (payload.response?.output && !accumulatedText) {
                      const msg = payload.response.output.find((o: any) => o.type === 'message');
                      const t = msg?.content?.[0]?.text;
                      if (t) accumulatedText = t;
                    }
                  } catch {}
                }
              }

              if (accumulatedText.trim().length > 50) {
                this.totalInputTokens += Math.round(prompt.length / 4);
                this.totalOutputTokens += Math.round(accumulatedText.length / 4);
                return accumulatedText.trim();
              }
            }
          } else {
            // Standard OpenAI-compatible / NVIDIA NIM endpoint (proxied to bypass CORS)
            const res = await fetchAiProxy(`${rawBaseUrl}/chat/completions`, {
              method: 'POST',
              headers,
              body: {
                model: targetModel,
                messages: [
                  { role: 'system', content: SPEC_AGENT_SYSTEM_DIRECTIVE },
                  { role: 'user', content: prompt }
                ],
                max_tokens: 8192,
                temperature: 0.2
              },
              signal: AbortSignal.timeout(300000)
            });

            if (res.ok) {
              const data = await res.json();
              const text = data.choices?.[0]?.message?.content || '';
              if (text.trim().length > 50) {
                this.totalInputTokens += data.usage?.prompt_tokens || Math.round(prompt.length / 4);
                this.totalOutputTokens += data.usage?.completion_tokens || Math.round(text.length / 4);
                return text;
              }
            } else {
              const errData = await res.json().catch(() => ({}));
              const errMsg = errData.error?.message || errData.message || res.statusText || `HTTP ${res.status}`;
              throw new Error(`${targetProvider.name} (${targetModel}) HTTP ${res.status}: ${errMsg}`);
            }
          }
          }
        } catch (err: any) {
          this.checkAborted();
          lastError = err;
          const errText = err?.message || String(err);
          console.warn(`[SpecAgent] Candidate ${targetProvider.name} attempt ${attempt}/${maxAttempts} failed:`, errText);
          if (attempt < maxAttempts && isTransientError(err)) {
            const isRateOrLoad = /429|529|overloaded|rate limit|too many requests/i.test(errText);
            const backoffMs = (isRateOrLoad ? attempt * 6000 : attempt * 3000) + Math.floor(Math.random() * 1500);
            this.emit({
              type: 'thought',
              title: `Retrying ${targetProvider.name} (${targetModel})`,
              content: `Attempt ${attempt}/${maxAttempts} hit a transient error (${errText}). Waiting ${Math.round(backoffMs / 1000)}s before retrying...`
            });
            await sleep(backoffMs);
            continue;
          }
          break;
        }
      }
    }

    this.checkAborted();
    if (lastError) {
      console.error('[SpecAgent] All AI candidates failed. Last error:', lastError);
      const pauseReason = this.classifyPauseError(lastError);
      if (pauseReason && !this.options?.forceDeterministicRemaining) {
        this.emit({
          type: 'thought',
          title: 'Generation Paused — Provider / Quota Interruption',
          content: `Live inference paused (${pauseReason}): ${lastError?.message || lastError}. Completed progress has been saved to your checkpoint so you can switch models or resume.`
        });
        throw new SpecGenerationPausedError(pauseReason, lastError?.message || String(lastError));
      }
      this.emit({
        type: 'thought',
        title: 'AI Synthesis Diagnostics',
        content: `Live inference was interrupted: ${lastError?.message || lastError}. Activating deterministic architectural engine so generation continues without data loss.`
      });
    }
    return '';
  }

  /**
   * Step 1 & 2: Consolidates questionnaire answers and synthesizes the 8 Specialized Planning Documents
   */
  async consolidateAndGenerateStrategicPlans(): Promise<Record<string, string>> {
    const fd = this.input.formData || {};
    const projectName = this.input.name || (fd['project_overview']?.['project_name'] as string) || 'Modern Application';
    const industry = (fd['project_overview']?.['industry'] as string) || 'Technology';
    const projectType = (fd['project_overview']?.['project_type'] as string) || 'Full-Scale Production System';
    const projectSummary = (fd['project_overview']?.['project_summary'] as string) || '';
    const attachedFileName = (fd['project_overview']?.['project_summary_file_name'] as string) || '';

    this.emit({
      type: 'thought',
      title: 'Consolidating SRS Questionnaire Inputs',
      content: `Consolidating 15 domain sections for "${projectName}" (${projectType}) in ${industry}.${
        projectSummary.trim()
          ? ` Ingesting user-defined Project Summary${attachedFileName ? ` (from attached file "${attachedFileName}")` : ''} (${projectSummary.trim().length} characters). Prioritizing custom vision, workflows, and build requirements.`
          : ' Formulating multi-disciplinary staging context for the 9 Specialized Planning Documents.'
      }`
    });

    const formattedInput = formatFormDataForPrompt(fd);
    const dateStr = new Date().toISOString().split('T')[0];

    // Emit restored plans from checkpoint first so UI reflects preserved progress
    const restoredCount = Object.keys(this.strategicPlans).length;
    if (restoredCount > 0) {
      this.emit({
        type: 'thought',
        title: `Restored ${restoredCount} / ${STRATEGIC_PLAN_DEFINITIONS.length} Strategic Plans from Checkpoint`,
        content: `Resuming synthesis from saved checkpoint. Skipping already-completed documents: ${Object.keys(this.strategicPlans).join(', ')}.`
      });
      for (const planDef of STRATEGIC_PLAN_DEFINITIONS) {
        const existing = this.strategicPlans[planDef.filename];
        if (existing) {
          this.emit({
            type: 'draft_chunk',
            title: `Restored ${planDef.filename}`,
            content: existing,
            meta: { file: planDef.filename, tokens: Math.round(existing.length / 4) }
          });
        }
      }
    }

    const pendingPlans = STRATEGIC_PLAN_DEFINITIONS.filter(p => !this.strategicPlans[p.filename]);

    // Generate remaining Specialized Planning Documents (sequential for Anthropic to avoid TPM rate limits, 2 concurrent otherwise)
    const activeProvider = this.modelDef?.providerId
      ? saasStore.getAiProviders().find(p => p.id === this.modelDef?.providerId)
      : null;
    const isAnthropicSelected =
      activeProvider?.type === 'anthropic' ||
      (activeProvider?.baseUrl || '').includes('api.anthropic.com') ||
      this.modelDef?.id?.toLowerCase().includes('claude');
    const BATCH_SIZE = isAnthropicSelected ? 1 : 2;
    for (let i = 0; i < pendingPlans.length; i += BATCH_SIZE) {
      this.checkAborted();
      const batch = pendingPlans.slice(i, i + BATCH_SIZE);

      const batchResults = await Promise.allSettled(
        batch.map(async (planDef) => {
          const hybrid = this.options?.hybridRouting;
          let targetModelForDoc: AIModelDefinition | undefined = undefined;
          if (hybrid?.enabled) {
            const available = saasStore.getAvailableModels();
            const primaryDocIds = hybrid.primaryDocIds?.length
              ? hybrid.primaryDocIds
              : ['prd', 'architecture', 'tech_spec'];
            if (primaryDocIds.includes(planDef.id)) {
              targetModelForDoc =
                (hybrid.primaryModelId ? available.find(m => m.id === hybrid.primaryModelId) : undefined) ||
                this.modelDef;
            } else {
              targetModelForDoc =
                available.find(m => m.id === (hybrid.economyModelId || 'gemini-2.5-flash')) ||
                this.modelDef;
            }
          }

          this.emit({
            type: 'action',
            title: `Synthesizing ${planDef.filename} (${planDef.title})`,
            content: `Agent assuming role of ${planDef.role}${targetModelForDoc ? ` [${targetModelForDoc.name}]` : ''}. Formulating ${planDef.description}`
          });

          let content = '';
          const prompt = buildStrategicPlanPrompt(planDef.id, projectName, formattedInput);
          content = await this.executeModelPrompt(prompt, targetModelForDoc);

          // If deterministic fallback was explicitly requested or AI returned empty without fatal error
          if (!content || content.length < 150) {
            content = this.generateDeterministicStrategicPlan(planDef.id, projectName, fd, dateStr);
          }

          this.strategicPlans[planDef.filename] = content;
          this.emitCheckpoint({
            currentPhaseId: 'strategic_planning',
            completedStrategicPlans: { ...this.strategicPlans }
          });

          this.emit({
            type: 'draft_chunk',
            title: `Forged ${planDef.filename}`,
            content: content,
            meta: { file: planDef.filename, tokens: Math.round(content.length / 4) }
          });
          return planDef.filename;
        })
      );

      const rejected = batchResults.find((r): r is PromiseRejectedResult => r.status === 'rejected');
      if (rejected) {
        const failedFiles = batch
          .filter(p => !this.strategicPlans[p.filename])
          .map(p => p.filename);
        const err = rejected.reason;
        const pauseReason = this.classifyPauseError(err) || 'network_error';
        this.emitCheckpoint({
          currentPhaseId: 'strategic_planning',
          completedStrategicPlans: { ...this.strategicPlans },
          failedPlans: failedFiles,
          pauseReason,
          errorMessage: err?.message || String(err),
          wasInterrupted: true
        });
        if (err instanceof SpecGenerationPausedError) {
          throw err;
        }
        throw new SpecGenerationPausedError(pauseReason, err?.message || String(err), failedFiles[0]);
      }
    }

    this.emitCheckpoint({
      currentPhaseId: 'reading_specs',
      completedPhases: ['intake', 'strategic_planning'],
      completedStrategicPlans: { ...this.strategicPlans },
      failedPlans: []
    });

    // Build the master combined project plan reference
    this.majorProjectPlan = `# Master Strategic Architecture Suite: ${projectName}
**Generated Date:** ${dateStr}

${Object.entries(this.strategicPlans).map(([filename, doc]) => `## Document: ${filename}\n\n${doc}\n\n---\n`).join('\n')}`;

    return this.strategicPlans;
  }

  /**
   * Deterministic generation fallback for each of the 8 Specialized Planning Documents
   */
  private generateDeterministicStrategicPlan(
    planId: StrategicPlanDocumentId,
    projectName: string,
    fd: SRSFormData,
    dateStr: string
  ): string {
    const industry = (fd['project_overview']?.['industry'] as string) || 'Technology & Software';
    const projectType = (fd['project_overview']?.['project_type'] as string) || 'Full-Scale Production System';
    const backend = (fd['technical_requirements']?.['backend_stack'] as string) || 'Node.js / Express TypeScript';
    const database = (fd['technical_requirements']?.['database_preference'] as string) || 'PostgreSQL 16 + Redis';
    const frontend = (fd['technical_requirements']?.['frontend_stack'] as string) || 'React 19 / TypeScript / Tailwind CSS';
    const hosting = (fd['deployment']?.['cloud_provider'] as string) || 'AWS (ECS / Aurora PostgreSQL)';
    const compliance = Array.isArray(fd['security']?.['compliance_standards'])
      ? (fd['security']?.['compliance_standards'] as string[]).join(', ')
      : 'SOC 2, GDPR, OWASP Top 10';

    switch (planId) {
      case 'project_plan':
        return generateDeterministicProjectPlan(projectName, fd, dateStr);

      case 'prd':
        return generateDeterministicPRD(projectName, fd, dateStr);

      case 'designs':
        return generateDeterministicDesigns(projectName, fd, dateStr);

      case 'architecture':
        return generateDeterministicArchitecture(projectName, fd, dateStr);

      case 'tech_spec':
        return generateDeterministicTechSpec(projectName, fd, dateStr);

      case 'roadmap':
        return generateDeterministicRoadmap(projectName, fd, dateStr);

      case 'risk':
        return generateDeterministicRisk(projectName, fd, dateStr);

      case 'qa':
        return generateDeterministicQA(projectName, fd, dateStr);

      case 'deployment':
        return generateDeterministicDeployment(projectName, fd, dateStr);
    }
  }

  /**
   * Step 3: Agent reads and inspects the .specs architecture blueprint
   */
  readSpecsArchitecture(): SpecArchitectureRule[] {
    this.emit({
      type: 'thought',
      title: 'Reading .specs Architecture Blueprint',
      content: `Inspecting canonical System 2 multi-agent .specs architecture. Loaded ${SPEC_ARCHITECTURE_RULES.length} specification targets across Root (AGENTS.md), Entry, Tier 0 (Foundation), Tier 1 (Domain), Tier 2 (Architecture), Tier 3 (Contracts), Tier 4 (Guides), Tier 5 (Execution), Coordination, Agents Runbooks, and State tiers.`
    });

    // Verify cascade rules
    const cascades = [
      'AGENTS.md / brief.md changed → Regenerate downstream tiers and coordination task board',
      'foundation/glossary.md changed → Review all files for terminology consistency',
      'architecture/data_model.md changed → Regenerate database_schema.md + api_contracts.md + ui_contracts.md',
      'contracts/api_contracts.md changed → Regenerate ui_contracts.md + update testing_strategy.md',
      'domain/user_stories.md changed → Regenerate execution/tasks.md + coordination/task_board.md'
    ];

    this.emit({
      type: 'action',
      title: 'Validating Tier Dependency DAG & Cascade Rules',
      content: `Agent parsed regeneration rules:\n${cascades.map(c => `• ${c}`).join('\n')}\nPlanning topological compilation of the ${SPEC_ARCHITECTURE_RULES.length} system2specs v2.0.0 spec, operations, coordination, and tooling files mapped from the 9 Strategic Planning Documents.`
    });

    return SPEC_ARCHITECTURE_RULES;
  }

  /**
   * Step 4 (P0 -> P7 Sequential Pipeline from G0):
   * P0 Triage -> P1 Discovery -> P2 Product -> [G1] -> P3 Requirements -> P4 Architecture -> [G2]
   * -> P5 De-risk & P5b Contracts -> P6 Slice & Sequence -> compile .specs suite
   */
  async updateSpecsFromPlan(): Promise<{ specs: Record<string, string>; tasks: VibeTask[] }> {
    this.checkAborted();
    const fd = this.input.formData || {};
    const projectName = this.input.name || (fd['project_overview']?.['project_name'] as string) || 'Application';
    const hasUi = detectHasUi(fd);
    const profile = detectProjectProfile(fd);

    // P0 Triage -> P1 Discovery -> P2 Product -> G1 Scope Gate
    this.emit({
      type: 'thought',
      title: `P0–P2: Triage (${profile} Profile, UI: ${hasUi ? 'Yes' : 'Headless'}), Discovery & Product Scope`,
      content: `Scored project profile as **${profile}** (${hasUi ? 'with UI contracts & frontend guide' : 'headless backend/API — omitting UI-only specs'}). Deriving P0 brief, P1 assumptions/research/glossary/risks, and P2 capabilities/user stories from G0 (Intake Form + 9 Strategic Plans).`
    });
    await this.enforceHumanGate(
      'G1',
      `Profile: ${profile}, UI Surface: ${hasUi ? 'Yes' : 'No'}. PRD & Project Plan synthesized in G0.`
    );

    // P3 Requirements & P4 Architecture -> G2 Architecture Gate (synthesize P4/P5b contracts BEFORE P6 task decomposition)
    this.emit({
      type: 'thought',
      title: 'P3–P4: Requirements, System Design & Domain Contracts',
      content: `Formulating P3 domain rules, workflows, and NFRs, followed by P4 architecture (${hasUi ? 'data model, SQL DDL, API & UI contracts' : 'data model, SQL DDL & API contracts'}) before task slicing.`
    });

    if (Object.values(this.domainSpecsOverrides).some(Boolean)) {
      this.emit({
        type: 'thought',
        title: 'Restored P4/P5b Domain Contracts from Checkpoint',
        content: `Loaded previously synthesized data model, SQL DDL, API contracts${hasUi ? ', and UI contracts' : ''} from checkpoint.`
      });
    } else {
      this.emit({
        type: 'action',
        title: 'P4/P5b: Synthesizing Domain Data Model, SQL DDL & API/UI Contracts',
        content: `Deriving bespoke relational entities, SQL DDL, REST endpoints${hasUi ? ', and UI routes' : ''} for "${projectName}" from G0 PRD & Architecture.`
      });

      await this.synthesizeDomainSpecsContracts(hasUi);
      this.emitCheckpoint({
        currentPhaseId: 'updating_specs',
        domainSpecsOverrides: { ...this.domainSpecsOverrides, hasUi, profile }
      });
    }

    if (profile !== 'Light') {
      await this.enforceHumanGate(
        'G2',
        `Architecture & Contracts frozen for ${projectName}. Data model, SQL DDL, API${hasUi ? ', and UI' : ''} contracts ready.`
      );
    } else {
      this.emit({
        type: 'thought',
        title: 'G2 Skipped for Light Profile',
        content: 'Light profile skips G2; architecture choices will be confirmed together at G3 Baseline Gate.'
      });
    }

    // P5 De-risk & P6 Slice & Sequence (consumes P4/P5b contracts)
    this.emit({
      type: 'thought',
      title: 'P5–P6: De-risking Spikes & Slicing Atomic WBS Tasks',
      content: `Defining P5 spikes and decomposing P6 vertical slices & atomic tasks from G0 plans + frozen P4/P5b contracts.`
    });

    if (this.dynamicTasks.length > 0) {
      this.emit({
        type: 'task_extracted',
        title: `Restored ${this.dynamicTasks.length} Dynamic Tasks from Checkpoint`,
        content: `Loaded ${this.dynamicTasks.length} previously decomposed atomic tasks from checkpoint.`,
        meta: { taskCount: this.dynamicTasks.length }
      });
    } else {
      this.dynamicTasks = await decomposeProjectTasksAgentic(
        this.input,
        this.strategicPlans,
        (prompt) => this.executeModelPrompt(prompt),
        (log) => this.emit(log),
        { ...this.domainSpecsOverrides, resolvedGates: this.resolvedGates }
      );
      this.emitCheckpoint({
        currentPhaseId: 'updating_specs',
        dynamicTasks: this.dynamicTasks,
        tasksExtractedCount: this.dynamicTasks.length
      });
    }

    // Clone the master .specs template repository to create an isolated project copy
    const projectTemplateCopy = cloneSpecsTemplateForProject(projectName);

    this.emit({
      type: 'action',
      title: 'Cloned Master .specs Template Repository',
      content: `Copied pristine System 2 .specs template suite (${Object.keys(projectTemplateCopy).length} files) to initialize isolated project workspace for "${projectName}".`
    });

    this.emit({
      type: 'action',
      title: 'Compiling P0–P6 & Release .specs Files from G0 Strategic Plans',
      content: `Populating all required system2specs v2.0.0 files (Tier 0–5, Operations, Coordination, State) in topological order.`
    });

    const recordFileCallback = (path: string, tier: string, title: string, content: string) => {
      this.emit({
        type: 'file_created',
        title: `Compiled ${path.startsWith('AGENTS') ? '' : '.specs/'}${path}`,
        content: `Updated ${title} (${tier}) in P0–P6 pipeline.`,
        meta: { file: path, tier, tokens: Math.round(content.length / 4) }
      });
    };

    this.compiledSpecs = buildCanonicalSpecsSuite(
      this.input,
      this.dynamicTasks,
      this.majorProjectPlan,
      recordFileCallback,
      {
        ...this.domainSpecsOverrides,
        hasUi,
        profile,
        strategicPlans: this.strategicPlans,
        resolvedGates: this.resolvedGates
      }
    );

    return {
      specs: this.compiledSpecs,
      tasks: this.dynamicTasks
    };
  }

  private formatResolvedGatesContext(): string {
    const entries = Object.values(this.resolvedGates).filter(Boolean) as GateDecisionRecord[];
    if (entries.length === 0) return '';
    return entries
      .map(g => {
        const lines = Object.values(g.answers)
          .map(a => `- ${a.question}: ${a.selectedLabels.join(', ')}${a.usedAgentChoice ? ' (Agent Choice)' : ''}`)
          .join('\n');
        return `### Gate ${g.gateId} Decisions\n${lines}`;
      })
      .join('\n\n');
  }

  private async enforceHumanGate(gateId: HumanGateId, contextSummary: string): Promise<void> {
    const existing = this.resolvedGates[gateId];
    if (existing) {
      this.emit({
        type: 'thought',
        title: `Gate ${gateId} Approved by Human`,
        content: `Applying ${Object.keys(existing.answers).length} recorded decision(s) for Gate ${gateId}.`
      });
      return;
    }

    this.emit({
      type: 'action',
      title: `Preparing Human & AI Gate ${gateId} Questions`,
      content: `Formulating choice-based decisions (each with an "Agent Choice" recommendation) for Gate ${gateId}.`
    });

    const gateRequest = await this.synthesizeGateQuestions(gateId, contextSummary);

    this.emitCheckpoint({
      currentPhaseId: gateId === 'G3' ? 'finalizing' : 'updating_specs',
      pendingGate: gateRequest,
      resolvedGates: { ...this.resolvedGates },
      pauseReason: 'human_gate',
      wasInterrupted: true
    });

    this.emit({
      type: 'system',
      title: `Human Gate ${gateId} Required — Awaiting User Choice`,
      content: `${gateRequest.title}: ${gateRequest.questions.length} decision(s) ready for user review.`
    });

    throw new SpecGenerationPausedError(
      'human_gate',
      `Awaiting human decision at Gate ${gateId} (${gateRequest.title}).`,
      gateId,
      gateRequest
    );
  }

  private async synthesizeGateQuestions(gateId: HumanGateId, contextSummary: string): Promise<HumanGateRequest> {
    const fd = this.input.formData || {};
    const projectName = this.input.name || (fd['project_overview']?.['project_name'] as string) || 'Application';
    const prdExcerpt = (this.strategicPlans['PRD.md'] || '').slice(0, 1800);
    const archExcerpt = (this.strategicPlans['architecture.md'] || '').slice(0, 1800);
    const riskExcerpt = (this.strategicPlans['risk_management.md'] || '').slice(0, 1200);

    const gateTitleMap: Record<HumanGateId, string> = {
      G1: 'G1 Scope Gate — MVP, Non-Goals & Success Metrics',
      G2: 'G2 Architecture Gate — Stack, Tenancy, Hosting & Security',
      G3: 'G3 Baseline Gate — Milestones, Risks & Plan Sign-Off'
    };

    if (!this.options?.forceDeterministicRemaining) {
      const prompt = `You are facilitating ${gateTitleMap[gateId]} for "${projectName}".
Context: ${contextSummary}
${prdExcerpt ? `\nPRD EXCERPT:\n${prdExcerpt}\n` : ''}
${archExcerpt ? `\nARCHITECTURE EXCERPT:\n${archExcerpt}\n` : ''}
${riskExcerpt ? `\nRISK EXCERPT:\n${riskExcerpt}\n` : ''}

Generate 3 concise, high-impact decision questions for the human user at ${gateId}.
Every question MUST have 2 to 4 concrete options AND an "agentChoice" pointing to the best optionId with a 1-line rationale (used when the user clicks "Agent Choice").
Use "selectionMode": "multiple" when multiple features/scopes can be selected together, otherwise "single".

Output ONLY valid JSON matching this schema:
{
  "summary": "1-2 sentence gate decision summary",
  "topRisks": ["Risk 1", "Risk 2"],
  "questions": [
    {
      "id": "q1",
      "question": "Clear question?",
      "whyItMatters": "Impact on scope, cost, or architecture",
      "selectionMode": "single",
      "options": [
        { "id": "opt_a", "label": "Option A", "description": "Short detail", "impact": "Fastest MVP" },
        { "id": "opt_b", "label": "Option B", "description": "Short detail", "impact": "Higher flexibility" }
      ],
      "agentChoice": { "optionId": "opt_a", "rationale": "Recommended default reason" }
    }
  ]
}`;

      try {
        const raw = await this.executeModelPrompt(prompt);
        const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (Array.isArray(parsed?.questions) && parsed.questions.length > 0) {
            const normalizedQuestions: GateQuestion[] = parsed.questions.slice(0, 5).map((q: any, idx: number) => {
              const opts = Array.isArray(q.options) && q.options.length >= 2
                ? q.options.map((o: any, oIdx: number) => ({
                    id: String(o.id || `opt_${oIdx + 1}`),
                    label: String(o.label || `Option ${oIdx + 1}`),
                    description: String(o.description || ''),
                    impact: o.impact ? String(o.impact) : undefined
                  }))
                : [
                    { id: 'opt_1', label: 'Proceed with Recommended Scope', description: 'Follow baseline plan' },
                    { id: 'opt_2', label: 'Defer Non-Core Items', description: 'Focus strictly on MVP' }
                  ];
              const recId = opts.some((o: any) => o.id === q.agentChoice?.optionId)
                ? String(q.agentChoice.optionId)
                : opts[0].id;
              return {
                id: String(q.id || `${gateId.toLowerCase()}_q${idx + 1}`),
                question: String(q.question || `Confirm ${gateId} decision #${idx + 1}`),
                whyItMatters: String(q.whyItMatters || 'Shapes downstream specification contracts.'),
                selectionMode: q.selectionMode === 'multiple' ? 'multiple' : 'single',
                options: opts,
                agentChoice: {
                  optionId: recId,
                  rationale: String(q.agentChoice?.rationale || 'Best balance of delivery speed, cost, and maintainability.')
                }
              };
            });

            return {
              gateId,
              title: gateTitleMap[gateId],
              summary: String(parsed.summary || contextSummary),
              topRisks: Array.isArray(parsed.topRisks) ? parsed.topRisks.slice(0, 3).map(String) : [],
              questions: normalizedQuestions
            };
          }
        }
      } catch (err: any) {
        if (err instanceof SpecGenerationPausedError) throw err;
        console.warn(`[SpecAgent] Gate ${gateId} AI question synthesis failed, using deterministic questions:`, err?.message || err);
      }
    }

    return this.buildDeterministicGateQuestions(gateId, projectName, contextSummary);
  }

  private buildDeterministicGateQuestions(gateId: HumanGateId, projectName: string, contextSummary: string): HumanGateRequest {
    const fd = this.input.formData || {};
    const database = (fd['technical_requirements']?.['database_preference'] as string) || 'PostgreSQL 16 + Redis 7';
    const hosting = (fd['deployment']?.['cloud_provider'] as string) || 'Docker / Cloud Containers';

    if (gateId === 'G1') {
      return {
        gateId: 'G1',
        title: 'G1 Scope Gate — MVP, Non-Goals & Success Metrics',
        summary: `Confirm MVP scope boundaries and priorities for ${projectName} before generating detailed requirements and architecture.`,
        topRisks: [
          'Scope creep extending initial delivery timeline',
          'Ambiguous MVP boundaries causing rework in P4/P6'
        ],
        questions: [
          {
            id: 'g1_mvp_focus',
            question: 'Which capability groups should be locked into the v1 MVP release?',
            whyItMatters: 'Determines which user stories become Must-have tasks in P6.',
            selectionMode: 'multiple',
            options: [
              { id: 'core_auth', label: 'Core Auth, RBAC & Domain Workflows', description: 'Essential user onboarding and primary workflows', impact: 'Required baseline' },
              { id: 'billing', label: 'Automated Billing & Invoicing', description: 'Subscription plans, webhooks, and tax invoices', impact: '+1 sprint' },
              { id: 'analytics', label: 'Real-Time Analytics & Audit Dashboards', description: 'Telemetry, reporting exports, and audit trails', impact: '+0.5 sprint' }
            ],
            agentChoice: {
              optionId: 'core_auth',
              rationale: 'Locking Core Auth & Domain Workflows first guarantees a working vertical slice fastest.'
            }
          },
          {
            id: 'g1_release_cadence',
            question: 'How strict should v1 non-goals be enforced?',
            whyItMatters: 'Controls whether secondary integrations are deferred to v2.0.',
            selectionMode: 'single',
            options: [
              { id: 'strict_mvp', label: 'Strict MVP (Defer non-core integrations to v2)', description: 'Ship core value fast with minimal surface area', impact: 'Lowest delivery risk' },
              { id: 'full_v1', label: 'Full Feature Parity in v1', description: 'Include all secondary integrations in initial launch', impact: 'Longer timeline' }
            ],
            agentChoice: {
              optionId: 'strict_mvp',
              rationale: 'Strict MVP reduces risk and keeps the walking skeleton lean.'
            }
          }
        ]
      };
    }

    if (gateId === 'G2') {
      return {
        gateId: 'G2',
        title: 'G2 Architecture Gate — Stack, Tenancy, Hosting & Security',
        summary: `Approve costly or irreversible architectural decisions (${database}, ${hosting}) before freezing contracts and slicing tasks.`,
        topRisks: [
          'Tenancy or database changes after P6 require costly migrations',
          'Hosting topology directly impacts monthly infrastructure cost'
        ],
        questions: [
          {
            id: 'g2_tenancy',
            question: 'Which data isolation & tenancy posture should the database schema enforce?',
            whyItMatters: 'Irreversible schema design choice affecting every table and query.',
            selectionMode: 'single',
            options: [
              { id: 'rls_shared', label: 'Shared DB with Row-Level Security (RLS)', description: 'Single PostgreSQL cluster with strict tenant_id RLS policies', impact: 'Best cost/performance' },
              { id: 'schema_per_tenant', label: 'Schema-per-Tenant Isolation', description: 'Dedicated PostgreSQL schema per organization', impact: 'Higher migration overhead' },
              { id: 'single_tenant', label: 'Single-Tenant / Self-Hosted', description: 'No multi-tenant partitioning required', impact: 'Simplest queries' }
            ],
            agentChoice: {
              optionId: 'rls_shared',
              rationale: 'Shared DB with PostgreSQL RLS provides strong isolation without operational sprawl.'
            }
          },
          {
            id: 'g2_hosting_cost',
            question: `Confirm deployment topology on ${hosting}:`,
            whyItMatters: 'Sets infrastructure baseline, CI/CD targets, and monthly run-rate.',
            selectionMode: 'single',
            options: [
              { id: 'modular_monolith', label: 'Modular Monolith Container + Managed DB', description: 'Single deployable API container + managed PostgreSQL/Redis', impact: 'Lowest ops cost' },
              { id: 'distributed_services', label: 'Split Microservices + Dedicated Workers', description: 'Independent service deployments with message broker', impact: 'Higher infra cost' }
            ],
            agentChoice: {
              optionId: 'modular_monolith',
              rationale: 'Modular monolith keeps CI/CD simple and cost low while preserving clean module boundaries.'
            }
          }
        ]
      };
    }

    return {
      gateId: 'G3',
      title: 'G3 Baseline Gate — Milestones, Risks & Plan Sign-Off',
      summary: `${contextSummary} Review the validated .specs suite and approve baseline/v1 to begin Build mode.`,
      topRisks: [
        'Unresolved assumptions may surface during Milestone 1',
        'Ensure team capacity matches M0/M1 task estimates'
      ],
      questions: [
        {
          id: 'g3_baseline_approval',
          question: 'Approve the validated .specs suite, milestones, and task backlog as baseline/v1?',
          whyItMatters: 'Freezes Tier 3 contracts and unlocks Build mode task execution.',
          selectionMode: 'single',
          options: [
            { id: 'approve_v1', label: 'Approve & Tag baseline/v1', description: 'Lock contracts and mark project ready for Build mode', impact: 'Ready to build' },
            { id: 'approve_with_caution', label: 'Approve with M0 Spike First', description: 'Run P5 spikes before starting M1 feature tasks', impact: 'De-risks unknowns first' }
          ],
          agentChoice: {
            optionId: 'approve_v1',
            rationale: 'All P7 checks passed; approving baseline/v1 lets implementation begin immediately.'
          }
        }
      ]
    };
  }

  /**
   * Generates domain-specific Data Model, SQL Schema, API Contracts, and UI Contracts
   * so .specs/ files never fall back to generic placeholder entities when AI is available.
   */
  private async synthesizeDomainSpecsContracts(hasUi = true): Promise<void> {
    const fd = this.input.formData || {};
    const projectName = this.input.name || (fd['project_overview']?.['project_name'] as string) || 'Application';
    const projectSummary = (fd['project_overview']?.['project_summary'] as string) || '';
    const backend = (fd['technical_requirements']?.['backend_stack'] as string) || 'Node.js / Express TypeScript';
    const database = (fd['technical_requirements']?.['database_preference'] as string) || 'PostgreSQL 16 + Redis';
    const frontend = (fd['technical_requirements']?.['frontend_stack'] as string) || 'React 19 / TypeScript / Tailwind CSS';

    const prdExcerpt = (this.strategicPlans['PRD.md'] || '').slice(0, 3000);
    const archExcerpt = (this.strategicPlans['architecture.md'] || '').slice(0, 2500);
    const gateContext = this.formatResolvedGatesContext();

    const prompt = `You are a Principal Database & API Architect.
Produce domain-specific technical specifications for "${projectName}" (${backend} · ${database} · ${frontend}).
${projectSummary.trim() ? `\nAUTHORITATIVE PROJECT SUMMARY:\n${projectSummary.slice(0, 2500)}\n` : ''}
${gateContext ? `\nHUMAN GATE DECISIONS:\n${gateContext}\n` : ''}
${prdExcerpt ? `\nPRD EXCERPT:\n${prdExcerpt}\n` : ''}
${archExcerpt ? `\nARCHITECTURE EXCERPT:\n${archExcerpt}\n` : ''}

Output EXACTLY the following four XML-tagged sections with concrete, domain-accurate content (NO generic "domain_resources" or "Acme Logistics" placeholders):

<DATA_MODEL>
Include a Mermaid erDiagram with the real domain entities and relationships for ${projectName}, followed by field definitions (PK, FK, types, constraints).
</DATA_MODEL>

<DATABASE_SCHEMA>
Include production PostgreSQL DDL (CREATE TABLE, indexes, foreign keys, RLS policies where multi-tenant) for the real domain entities of ${projectName}.
</DATABASE_SCHEMA>

<API_CONTRACTS>
Include concrete REST API endpoints (method, path, auth headers, request JSON, response JSON) for the core domain workflows of ${projectName}.
</API_CONTRACTS>${hasUi ? `

<UI_CONTRACTS>
Include the application route/screen table (route, component/screen, role, layout, key interactive states) for ${projectName} (including mobile screens if applicable).
</UI_CONTRACTS>` : ''}`;

    try {
      const raw = await this.executeModelPrompt(prompt);
      if (!raw || raw.length < 200) {
        this.emit({
          type: 'thought',
          title: 'Domain .specs Contract Synthesis Returned Insufficient Output',
          content: `Model returned ${raw ? raw.length : 0} characters for domain contracts; falling back to base templates for missing sections.`
        });
        return;
      }

      const extractTag = (tag: string): string | undefined => {
        const match = raw.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i'));
        const content = match?.[1]?.trim();
        return content && content.length > 80 ? content : undefined;
      };

      this.domainSpecsOverrides = {
        dataModel: extractTag('DATA_MODEL'),
        databaseSchema: extractTag('DATABASE_SCHEMA'),
        apiContracts: extractTag('API_CONTRACTS'),
        uiContracts: hasUi ? extractTag('UI_CONTRACTS') : undefined
      };

      const missingTags = (
        [
          ['DATA_MODEL', this.domainSpecsOverrides.dataModel],
          ['DATABASE_SCHEMA', this.domainSpecsOverrides.databaseSchema],
          ['API_CONTRACTS', this.domainSpecsOverrides.apiContracts],
          ...(hasUi ? [['UI_CONTRACTS', this.domainSpecsOverrides.uiContracts] as const] : [])
        ] as const
      )
        .filter(([, val]) => !val)
        .map(([name]) => name);

      if (missingTags.length > 0) {
        this.emit({
          type: 'thought',
          title: 'Partial Domain .specs Contracts Synthesized',
          content: `Missing or truncated XML sections (${missingTags.join(', ')}). Base template sections will be used for those files.`
        });
      }
    } catch (err: any) {
      if (err instanceof SpecGenerationPausedError) throw err;
      const errMsg = err?.message || String(err);
      console.warn('[SpecAgent] Domain .specs contract synthesis skipped:', errMsg);
      this.emit({
        type: 'thought',
        title: 'Domain .specs Contract Synthesis Failed',
        content: `Could not synthesize domain-specific SQL/API/UI contracts (${errMsg}). Falling back to base templates.`
      });
    }
  }

  /**
   * Step 5 (P7 Validate -> G3 Baseline Gate): Validates & packages specifications for preview, zip export, and MCP
   */
  finalizeAndPackage(): GeneratedContent {
    const measuredTokens = this.totalInputTokens + this.totalOutputTokens;
    saasStore.recordSpecGeneration(measuredTokens);

    // P7: Deterministic validation of .specs suite, Mermaid syntax, internal links, and task DAG
    const validation = validateSpecSuite(this.compiledSpecs, this.strategicPlans, this.dynamicTasks);
    this.emit({
      type: 'action',
      title: `P7 Validation: ${validation.valid ? 'PASSED' : 'COMPLETED WITH WARNINGS'} (${validation.checkedFiles} docs, ${validation.mermaidBlocksChecked} Mermaid diagrams)`,
      content: validation.errors.length === 0 && validation.warnings.length === 0
        ? `All required .specs files, Mermaid diagrams, internal links, and task DAG checks passed.`
        : `Errors: ${validation.errors.length}, Warnings: ${validation.warnings.length}.${validation.errors.slice(0, 3).map(e => ` [${e.file}] ${e.message}`).join('')}`
    });

    // Annotate _index.md with AI synthesis metadata
    if (this.compiledSpecs['_index.md']) {
      const aiHeader = `## AI Synthesis Engine\n\nOrchestrated by **SpecAgent** via **${this.modelDef?.name || 'Gemini 2.5 Flash'}** (${this.modelDef?.providerName || 'Google Gemini'}) · Context: ${this.modelDef?.contextWindow || '1M Tokens'} · Engine Speed: ${this.modelDef?.speed || 'Ultra Fast'}\n\n`;
      if (this.compiledSpecs['_index.md'].includes('## Project summary')) {
        this.compiledSpecs['_index.md'] = this.compiledSpecs['_index.md'].replace('## Project summary', `${aiHeader}## Project summary`);
      } else {
        this.compiledSpecs['_index.md'] = this.compiledSpecs['_index.md'].replace('## Executive Project Summary', `${aiHeader}## Executive Project Summary`);
      }
    }

    this.emit({
      type: 'thought',
      title: 'G3 Baseline Ready & Suite Packaged for Export',
      content: `G0 → P0..P7 pipeline complete: ${Object.keys(this.compiledSpecs).length} .specs files, 9 Strategic Planning Documents, and ${this.dynamicTasks.length} P6 tasks verified for preview, ZIP export, and MCP.`
    });

    const interimContent: GeneratedContent = {
      srsMarkdown: '',
      agentContext: this.compiledSpecs['AGENTS.md'] || this.compiledSpecs['_index.md'] || '',
      implementationTasks: this.dynamicTasks,
      specsHierarchy: this.compiledSpecs,
      strategicPlans: this.strategicPlans,
      projectMeta: {
        projectName: this.input.name,
        description: `Production specification suite for ${this.input.name}`,
        techStack: ['Node.js', 'PostgreSQL', 'React 19', 'Tailwind CSS', 'Docker'],
        timeline: (this.input.formData?.['project_overview']?.['expected_timeline'] as string) || '3-4 months',
        budget: (this.input.formData?.['project_overview']?.['budget_range'] as string) || '$25,000 - $50,000'
      }
    };

    // Compile formal IEEE 830 compliant SRS document
    interimContent.srsMarkdown = compileConsolidatedIeee830SRS(interimContent, this.input);

    return interimContent;
  }

  /**
   * Main entrypoint executing G0 + sequential P0..P7 pipeline with G1, G2, G3 Human Gates
   */
  async execute(): Promise<GeneratedContent> {
    // G0: Consolidate Intake Form & Synthesize the 9 Specialized Planning Documents
    await this.consolidateAndGenerateStrategicPlans();

    // Read & understand .specs architecture rules
    this.readSpecsArchitecture();

    // P0 -> P6: Triage, Discovery, Product (G1), Requirements, Architecture (G2), Spikes, Contracts & Tasks
    await this.updateSpecsFromPlan();

    // P7: Validate before G3 Baseline Gate
    const validation = validateSpecSuite(this.compiledSpecs, this.strategicPlans, this.dynamicTasks);
    await this.enforceHumanGate(
      'G3',
      `P7 Validation: ${validation.valid ? 'PASSED' : 'WARNINGS'} (${validation.checkedFiles} docs, ${validation.mermaidBlocksChecked} Mermaid diagrams, ${this.dynamicTasks.length} tasks).`
    );

    // Finalize package for preview & export
    return this.finalizeAndPackage();
  }
}
