export type UserRole = 'admin' | 'staff' | 'client';
export type StaffRole = 'super_admin' | 'billing_manager' | 'support_lead' | 'tech_architect';
export type SubscriptionTier = 'free' | 'pro' | 'team' | 'enterprise' | string;
export type PaymentStatus = 'paid' | 'pending' | 'failed' | 'refunded';
export type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled';

// AI Model Provider Configurations
export type AIProviderType = 'google' | 'openai' | 'anthropic' | 'deepseek' | 'ollama' | 'groq' | 'custom';
export type ModelSelectionMode = 'locked' | 'restricted' | 'all';
export type CreditBillingMode = 'flat' | 'weighted';
export type ModelCostTier = 'economy' | 'standard' | 'premium' | 'frontier';

export interface HybridRoutingConfig {
  enabled: boolean;
  primaryModelId?: string;
  economyModelId?: string;
  primaryDocIds?: string[]; // e.g. ['prd', 'architecture', 'tech_spec']
}

export interface ModelCommitmentPolicy {
  modelSelectionMode: ModelSelectionMode;
  defaultModelId: string;
  allowedModelIds: string[];
  creditBillingMode: CreditBillingMode;
  hybridRouting?: HybridRoutingConfig;
}

export interface CustomerModelPolicyOverride extends Partial<ModelCommitmentPolicy> {
  isOverrideActive: boolean;
  updatedAt?: string;
  notes?: string;
}

export interface AIModelDefinition {
  id: string; // e.g. "gemini-2.5-flash", "claude-3-7-sonnet"
  name: string; // e.g. "Gemini 2.5 Flash"
  providerId: string;
  providerName: string;
  contextWindow: string; // e.g. "1M Tokens"
  speed: 'Ultra Fast' | 'Fast' | 'Balanced' | 'Reasoning Deep';
  recommendedFor: string;
  isEnabled: boolean;
  isDefault?: boolean;
  isFavourite?: boolean;
  costTier?: ModelCostTier;
  creditWeight?: number; // Number of spec credits consumed per generation when creditBillingMode === 'weighted'
  estimatedCostPerSpecUsd?: number; // Estimated API COGS per full spec generation in USD
}

export interface AIModelProvider {
  id: string;
  name: string;
  type: AIProviderType;
  apiKey: string;
  baseUrl?: string;
  isActive: boolean;
  isDefault: boolean;
  isFavourite?: boolean;
  models: AIModelDefinition[];
  createdAt: string;
  updatedAt: string;
}

// Analytics Metrics
export interface AnalyticsDataPoint {
  date: string;
  specsCount: number;
  tokens: number;
  revenue: number;
  activeAgents: number;
}

export interface ModelShareMetric {
  modelName: string;
  provider: string;
  percentage: number;
  tokenCount: number;
  requestCount: number;
}


export interface BillingAddress {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  gstin?: string;
}

export interface CustomerBillingData {
  name: string;
  email: string;
  phone: string;
  company?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  gstin?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  staffRole?: StaffRole;
  tenantId?: string;
  avatarUrl?: string;
  company?: string;
  phone?: string;
  billingAddress?: BillingAddress;
  gstin?: string;
  plan?: SubscriptionTier;
  createdAt?: string;
  specsCount?: number;
  isEmailVerified?: boolean;
  verificationCode?: string;
  trialEndsAt?: string;
  isTrialActive?: boolean;
  modelPolicyOverride?: CustomerModelPolicyOverride;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}

// SaaS Customer record for Admin Console
export interface SaaSCustomer {
  id: string;
  tenantId?: string;
  name: string;
  email: string;
  phone?: string;
  company: string;
  billingAddress?: BillingAddress;
  gstin?: string;
  plan: SubscriptionTier;
  status: 'active' | 'suspended' | 'trialing';
  joinedDate: string;
  projectsCount: number;
  monthlySpend: number;
  paymentStatus: PaymentStatus;
  avatarUrl?: string;
  mcpApiKeyCount: number;
  trialEndsAt?: string;
  modelPolicyOverride?: CustomerModelPolicyOverride;
}

// SaaS Staff Member
export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  status: 'active' | 'invited' | 'offline';
  joinedDate: string;
  lastActive: string;
  avatarUrl: string;
  permissions: string[];
}

// SaaS Pricing Plan
export interface PricingPlan {
  id: SubscriptionTier;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  description: string;
  badge?: string;
  isPopular?: boolean;
  isActive: boolean;
  features: string[];
  quotaSpecsPerMonth: number;
  quotaMcpKeys: number;
  maxTeamSeats: number;
  prioritySupport: boolean;
  // Trial Plan Parameters
  isTrial?: boolean;
  trialDays?: number;
  trialRequiresCard?: boolean;
  trialAutoConvertsTo?: string;
  postTrialMonthlyPrice?: number;
  maxTrialsPerUser?: number;
  // Margin Optimization & Model Commitment Policy
  modelPolicy?: ModelCommitmentPolicy;
}

// SaaS Invoice
export interface SaaSInvoice {
  id: string;
  tenantId?: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  company?: string;
  billingAddress?: BillingAddress;
  gstin?: string;
  amount: number;
  status: PaymentStatus;
  date: string;
  plan: SubscriptionTier;
  invoiceNumber: string;
  paymentGateway?: 'cashfree' | 'stripe' | 'manual';
  transactionId?: string;
  currency?: string;
}

// Cashfree PG Configuration for SaaS Owner
export interface CashfreeGatewayConfig {
  appId: string;
  secretKey: string;
  environment: 'sandbox' | 'production';
  currency: 'INR' | 'USD';
  apiVersion: string;
  isActive: boolean;
  webhookUrl?: string;
}

// Payment Transaction Record
export interface PaymentTransactionRecord {
  id: string;
  tenantId?: string;
  orderId: string;
  cfOrderId?: string;
  customerId: string;
  customerEmail: string;
  customerName?: string;
  customerPhone?: string;
  company?: string;
  billingAddress?: BillingAddress;
  gstin?: string;
  amount: number;
  currency: string;
  planId: SubscriptionTier;
  status: 'SUCCESS' | 'FAILED' | 'PENDING' | 'CANCELLED';
  paymentSessionId?: string;
  paymentMethod?: string;
  gateway: 'cashfree';
  createdAt: string;
}

// SaaS Business & Enterprise Settings
export interface BusinessSettings {
  companyName: string;
  brandName: string;
  legalEntityName: string;
  taxRegistrationNumber: string;
  supportEmail: string;
  billingEmail: string;
  websiteUrl: string;
  headquartersAddress: string;
  defaultCurrency: 'INR' | 'USD' | 'EUR' | 'GBP';
  timezone: string;
  // SaaS & Trial Parameters
  defaultTrialDays: number;
  defaultTrialQuotaSpecs: number;
  maxTrialsPerCustomer: number;
  requireCardForTrials: boolean;
  enforceEmailVerification: boolean;
  allowSelfRegistration: boolean;
  // Invoicing & Branding
  invoicePrefix: string;
  taxRatePercent: number;
  invoiceFooterNote: string;
  invoiceDueDays: number;
  // System Notice & Operational Status
  maintenanceMode: boolean;
  announcementBannerText: string;
  showAnnouncementBanner: boolean;
  updatedAt?: string;
}

// SaaS Business KPI Metrics
export interface SaasMetrics {
  mrr: number;
  arr: number;
  mrrGrowthPct: number;
  totalCustomers: number;
  activeSubscriptions: number;
  churnRatePct: number;
  specsGeneratedTotal: number;
  specsGeneratedThisMonth: number;
  activeMcpAgents: number;
  geminiTokensConsumed: number;
}

// MCP Server Key & Session
export interface McpApiKey {
  id: string;
  tenantId?: string;
  name: string;
  key: string;
  projectId: string;
  projectName: string;
  createdAt: string;
  lastUsedAt?: string;
  agentType: 'cursor' | 'claude_desktop' | 'windsurf' | 'antigravity' | 'custom_agent';
  status: 'active' | 'revoked';
}

export interface McpSessionLog {
  id: string;
  timestamp: string;
  agentName: string;
  method: string;
  resourceOrTool: string;
  status: '200 OK' | '404 NOT_FOUND' | '500 ERROR';
  durationMs: number;
}

// Flexible structure for the dynamic form data
export interface SRSFormData {
  [sectionId: string]: {
    [fieldId: string]: string | string[];
  };
}

// Project Architecture Archetypes
export type ProjectArchetype =
  | 'client_tool' // Client-Side Web Tool / Utility (Frontend Only, No Admin Panel)
  | 'marketing_content' // Public Marketing, Content or Documentation Site (Static / Jamstack / Headless CMS)
  | 'monolith_web_app' // Integrated Monolith Web App (Client/Frontend & Admin in Single App / Route)
  | 'decoupled_dual_portal' // Decoupled Dual-Portal Web System (Separate Client App & Dedicated Admin Backoffice)
  | 'multi_tenant_saas' // Multi-Tenant B2B SaaS Platform (Customer App + Tenant Admin Console + Platform SuperAdmin)
  | 'multi_sided_marketplace' // Multi-Sided Marketplace & Platform (Buyer Portal + Vendor/Merchant Hub + SuperAdmin Console)
  | 'mobile_first_ecosystem' // Mobile-First / Omnichannel Ecosystem (iOS/Android Apps + Web Admin Backoffice)
  | 'api_headless_platform' // API-First, Headless or Developer Platform (API Services + Developer Docs + Admin Hub)
  | 'enterprise_internal_tool' // Enterprise Internal Tool / Intranet / Operations Hub (Authenticated Employees Only)
  | 'ai_data_platform' // AI-Agent & Data Analytics Platform (AI Canvas/Chat + RAG/Worker Pipeline + Cost/Usage Admin)
  | 'desktop_edge_extension' // Desktop Application or Browser Extension (Local Bundle + Cloud Sync/Telemetry)
  | 'other';

// Admin Panel & Backoffice Architecture Models
export type AdminPanelArchitecture =
  | 'no_admin' // No Admin Panel needed / Zero admin surfaces
  | 'integrated_routes' // Integrated Admin Routes (/admin in same client app)
  | 'decoupled_dedicated' // Decoupled Dedicated Admin App (admin.domain.com)
  | 'multi_tier_hierarchy' // Multi-Tier Admin Hierarchy (Tenant Business Admin + Central Platform SuperAdmin)
  | 'third_party_tool' // Third-Party Admin / Direct DB Tool (Retool, Supabase Studio, Forest Admin)
  | 'other';

// Subsystem Portals & Application Surfaces
export type SubsystemPortalType =
  | 'public_landing'
  | 'client_web_app'
  | 'mobile_app'
  | 'tenant_business_console'
  | 'superadmin_backoffice'
  | 'vendor_seller_portal'
  | 'developer_docs_portal'
  | 'public_api'
  | 'background_workers'
  | 'desktop_or_extension';

// Deployment & Subdomain Topologies
export type DeploymentTopology =
  | 'single_domain_monolith'
  | 'subdomain_monorepo'
  | 'independent_polyrepo'
  | 'serverless_micro_frontends'
  | 'static_cdn'
  | 'other';

export interface ProjectInput {
  id: string;
  name: string;
  version: string;
  lastModified: Date;
  status: 'draft' | 'generated';
  formData: SRSFormData;
  tenantId?: string;
  userId?: string;
  creditsUsed?: number;
  modelId?: string;
}

// Hierarchical .specs File item
export interface SpecFileItem {
  path: string;
  tier: string;
  category: string;
  title: string;
  content: string;
  description: string;
}

// Comprehensive generated content containing the full .specs suite and strategic planning docs
export interface GeneratedContent {
  srsMarkdown: string;
  agentContext: string;
  implementationTasks: VibeTask[];
  // Complete .specs files hierarchy
  specsHierarchy: Record<string, string>;
  // The 9 Specialized Strategic Planning Documents
  strategicPlans?: Record<string, string>;
  projectMeta: {
    projectName: string;
    description: string;
    techStack: string[];
    timeline: string;
    budget: string;
  };
}

export interface VibeTask {
  id: string;
  title: string;
  description: string;
  prompt: string;
  fileContext?: string;
  type: 'setup' | 'backend' | 'frontend' | 'database' | 'testing' | 'deployment';
  status?: 'todo' | 'claimed' | 'in-progress' | 'review' | 'done' | 'blocked' | 'abandoned';
  complexity?: 'XS' | 'S' | 'M' | 'L' | 'XL';
  dependsOn?: string;
  // Multi-Agent System 2 Execution & Coordination properties
  governs?: string;
  specRefs?: string[];
  requiredCapabilities?: string[];
  claimedBy?: string;
  claimedAt?: string;
  leaseExpires?: string;
  scopeIncluded?: string[];
  scopeExcluded?: string[];
  verificationTarget?: string;
  reviewRequired?: boolean;
  reviewer?: string;
  completionEvidence?: string;
  notes?: string;
}

export enum AppState {
  LANDING = 'LANDING',
  AUTH = 'AUTH',
  DASHBOARD = 'DASHBOARD',
  WIZARD = 'WIZARD',
  GENERATING = 'GENERATING',
  RESULT = 'RESULT',
  ADMIN_CONSOLE = 'ADMIN_CONSOLE',
  MCP_HUB = 'MCP_HUB',
  BILLING = 'BILLING',
  PROFILE = 'PROFILE',
  HELPDESK = 'HELPDESK'
}

// Persistent Project Session Management
export type PreviewTabId = 'specs_suite' | 'strategic_plans' | 'formal_srs' | 'tasks' | 'ide_rules' | 'mcp_connect';
export type IdeRuleTarget = 'cursor' | 'claude' | 'windsurf' | 'agent' | 'agents_md';

export interface PreviewSessionState {
  activeTab: PreviewTabId;
  selectedFilePath: string;
  selectedPlanFilename: string;
  selectedIdeRule?: IdeRuleTarget;
  unsavedEdits?: Record<string, string>;
}

export type HumanGateId = 'G1' | 'G2' | 'G3';

export interface GateOption {
  id: string;
  label: string;
  description: string;
  impact?: string;
}

export interface GateQuestion {
  id: string;
  question: string;
  whyItMatters: string;
  selectionMode: 'single' | 'multiple';
  options: GateOption[];
  agentChoice: {
    optionId: string;
    rationale: string;
  };
}

export interface HumanGateRequest {
  gateId: HumanGateId;
  title: string;
  summary: string;
  topRisks: string[];
  questions: GateQuestion[];
}

export interface GateDecisionRecord {
  gateId: HumanGateId;
  resolvedAt: string;
  answers: Record<string, {
    question: string;
    selectedOptionIds: string[];
    selectedLabels: string[];
    usedAgentChoice: boolean;
  }>;
}

export type GenerationPauseReason =
  | 'quota_exceeded'
  | 'rate_limited'
  | 'auth_error'
  | 'network_error'
  | 'user_paused'
  | 'human_gate';

export interface DomainSpecsOverrides {
  dataModel?: string;
  databaseSchema?: string;
  apiContracts?: string;
  uiContracts?: string;
  hasUi?: boolean;
  profile?: 'Light' | 'Standard' | 'Deep';
  strategicPlans?: Record<string, string>;
  resolvedGates?: Partial<Record<HumanGateId, GateDecisionRecord>>;
}

export interface GenerationCheckpoint {
  currentPhaseId: GenerationPhaseId;
  completedPhases: GenerationPhaseId[];
  partialStrategicPlans?: Record<string, string>;
  completedStrategicPlans?: Record<string, string>;
  failedPlans?: string[];
  dynamicTasks?: VibeTask[];
  domainSpecsOverrides?: DomainSpecsOverrides;
  pendingGate?: HumanGateRequest;
  resolvedGates?: Partial<Record<HumanGateId, GateDecisionRecord>>;
  pauseReason?: GenerationPauseReason;
  errorMessage?: string;
  inputTokens?: number;
  outputTokens?: number;
  filesGeneratedCount: number;
  tasksExtractedCount: number;
  wasInterrupted: boolean;
  lastUpdatedAt: string;
}

export interface ProjectSession {
  sessionId: string;
  userId: string;
  tenantId?: string;
  projectId?: string;
  projectName: string;
  appState: AppState;
  selectedModelId: string;
  wizardStep: number;
  formData?: SRSFormData;
  generationCheckpoint?: GenerationCheckpoint;
  previewState?: PreviewSessionState;
  isPinned?: boolean;
  createdAt: string;
  updatedAt: string;
}

// Agentic Generation Stream & Viewport Types
export type AgentStepType = 'thought' | 'action' | 'draft_chunk' | 'file_created' | 'task_extracted' | 'system';

export interface AgentLogEntry {
  id: string;
  timestamp: string;
  type: AgentStepType;
  title: string;
  content: string;
  meta?: {
    file?: string;
    tier?: string;
    taskCount?: number;
    tokens?: number;
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
    progressPct?: number;
  };
}

export type GenerationPhaseId = 'intake' | 'strategic_planning' | 'reading_specs' | 'updating_specs' | 'finalizing';

export interface GenerationPhase {
  id: GenerationPhaseId;
  name: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
}

export interface GenerationProgressState {
  phases: GenerationPhase[];
  currentPhaseId: GenerationPhaseId;
  logs: AgentLogEntry[];
  draftText: string;
  strategicPlans?: Record<string, string>;
  filesGeneratedCount: number;
  tasksExtractedCount: number;
  tokensStreamed: number;
  inputTokens?: number;
  outputTokens?: number;
  isComplete: boolean;
  isPaused?: boolean;
  pauseReason?: GenerationPauseReason;
  pendingGate?: HumanGateRequest;
  resolvedGates?: Partial<Record<HumanGateId, GateDecisionRecord>>;
  failedPlanFiles?: string[];
  error?: string;
}

// Fraud & Blacklist Types
export type BlacklistType = 'email' | 'domain' | 'ip';

export interface BlacklistEntry {
  id: string;
  type: BlacklistType;
  value: string;
  reason: string;
  addedAt: string;
  addedBy: string;
  isActive: boolean;
}

export interface FraudEvaluationResult {
  allowed: boolean;
  riskScore: number;
  reason?: string;
  violations: string[];
  isDisposable: boolean;
  isBlacklisted: boolean;
  isRateLimited: boolean;
  isDummyOrReserved?: boolean;
  mxActive?: boolean;
}

// ==========================================
// Central Licensing & Protection Types
// ==========================================
export type LicenseChannel = 'envato' | 'agape_direct' | 'offline_dev';
export type LicenseTier = 'regular' | 'extended' | 'developer' | 'agency' | 'enterprise';

export interface LicenseFeatures {
  mcpGateway: boolean;
  multiAiProvider: boolean;
  whiteLabel: boolean;
  priorityUpdates: boolean;
}

export interface LicenseInfo {
  isLicensed: boolean;
  isLocal: boolean;
  licenseKey: string;
  channel?: LicenseChannel;
  tier?: LicenseTier;
  buyerName?: string;
  buyerEmail?: string;
  boundDomain?: string;
  supportUntil?: string;
  activatedAt?: string;
  lastHeartbeat?: string;
  features: LicenseFeatures;
  status: 'active' | 'unlicensed' | 'expired' | 'suspended';
  statusMessage?: string;
}

export interface LicenseVerificationResponse {
  success: boolean;
  valid: boolean;
  message: string;
  buyer?: string;
  tier?: LicenseTier;
  channel?: LicenseChannel;
  activation_hash?: string;
  client_salt?: string;
  support_until?: string;
  features?: LicenseFeatures;
  error?: string;
}

export interface SoftwareUpdateInfo {
  updateAvailable: boolean;
  currentVersion: string;
  latestVersion?: string;
  minPhpVersion?: string;
  changelog?: string;
  downloadUrl?: string;
  sha256?: string;
  releaseDate?: string;
}
