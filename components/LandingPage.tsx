import React, { useState, useEffect } from 'react';
import {
  FolderTree,
  Network,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Layers,
  Sparkles,
  Zap,
  Terminal,
  FileCode,
  FileArchive,
  Lock,
  Globe,
  FileText,
  Sliders,
  BarChart3,
  CreditCard,
  ShieldBan,
  BookOpen,
  CheckSquare,
  Key
} from 'lucide-react';
import { saasStore } from '../services/saasStore';
import { SubscriptionTier } from '../types';

interface LandingPageProps {
  onStartFree: () => void;
  onSignIn: () => void;
  onSelectPlan: (planId: SubscriptionTier) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartFree,
  onSignIn,
  onSelectPlan
}) => {
  const [plans, setPlans] = useState(() => saasStore.getPlans());

  useEffect(() => {
    return saasStore.subscribe(() => {
      setPlans(saasStore.getPlans());
    });
  }, []);

  return (
    <div className="w-full space-y-24 py-8 animate-in fade-in duration-500">
      {/* 1. HERO SECTION */}
      <section className="shell relative">
        <div className="agape-card p-8 sm:p-14 lg:p-16 relative overflow-hidden">
          {/* Corner decorative accent badge */}
          <div className="absolute top-0 right-0 w-24 h-24 overflow-hidden pointer-events-none">
            <div className="w-32 h-32 bg-accent rotate-45 transform origin-bottom-left translate-x-5 -translate-y-16 opacity-80" />
          </div>

          <div className="max-w-4xl relative z-10">
            <div className="eyebrow mb-4">
              Autonomous Specification Engineering // Multi-Agent SaaS Platform
            </div>

            <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-semibold text-white tracking-[0.03em] uppercase leading-[1.08] mb-6">
              Build Agent-Ready <br />
              <span className="text-accent">Software Specifications</span>
            </h1>

            <p className="font-body text-base sm:text-lg text-muted max-w-2xl leading-relaxed mb-8">
              Transform product ideas through a 15-section intake wizard into a 61-file <code className="text-white bg-box px-2 py-0.5 font-mono text-sm">.specs</code> suite, <code className="text-accent bg-box px-2 py-0.5 font-mono text-sm">AGENTS.md</code> manifest, IEEE 830 formal SRS, 9 strategic planning docs, and AI-ready Vibe Tasks—powered by Multi-Provider AI and a live MCP Gateway.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={onStartFree}
                className="btn btn--accent"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>

              <a
                href="#features"
                className="btn btn--ghost"
              >
                Explore All Features
              </a>

              <a
                href="#pricing"
                className="btn btn--ghost text-muted hover:text-white"
              >
                View Plans & Pricing
              </a>

              <a
                href="https://github.com/GinHouPh/srs_genie_oss"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--ghost text-muted hover:text-accent"
              >
                Open Source (GitHub)
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. LIVE METRICS & STATS BAR */}
      <section className="shell">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="stat">
            <span className="stat__value text-white">61</span>
            <span className="stat__label">Atomic .Specs Files + AGENTS.md</span>
          </div>
          <div className="stat">
            <span className="stat__value text-accent">9</span>
            <span className="stat__label">Strategic Planning Documents</span>
          </div>
          <div className="stat">
            <span className="stat__value text-white">15</span>
            <span className="stat__label">Structured Intake Sections</span>
          </div>
          <div className="stat">
            <span className="stat__value text-accent">IEEE 830</span>
            <span className="stat__label">Formal SRS + Live MCP Sync</span>
          </div>
        </div>
      </section>

      {/* 2.5 COMPLETE CORE PRODUCT CAPABILITIES */}
      <section id="features" className="shell scroll-mt-24 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-line">
          <div>
            <div className="eyebrow mb-2">End-to-End Engineering Workflow</div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-[0.04em] uppercase">
              Complete Core Product Features
            </h2>
          </div>
          <p className="font-body text-xs text-muted max-w-md">
            Everything from structured requirement capture and multi-provider AI synthesis to formal IEEE 830 exports, IDE rules, and resumable checkpoints.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="agape-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-10 h-10 bg-box border border-line flex items-center justify-center text-accent mb-4 group-hover:border-accent transition-colors">
                <Sliders className="w-5 h-5" />
              </div>
              <div className="font-display text-xs uppercase tracking-[0.2em] text-accent font-semibold mb-1">
                Guided Intake
              </div>
              <h3 className="font-display text-lg font-semibold text-white tracking-[0.06em] uppercase mb-2">
                15-Section Structured Wizard
              </h3>
              <p className="font-body text-xs text-muted leading-relaxed">
                Capture overview, portals, core features, user roles, UI/UX, tech stack, integrations, security, scalability, deployment, QA, migration, constraints, and risks—with Markdown preview, file attachments, auto-saved drafts, and resumable generation checkpoints.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-line text-xs font-mono text-muted">
              Auto-Save Drafts · Checkpoint Resume
            </div>
          </div>

          <div className="agape-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-10 h-10 bg-box border border-line flex items-center justify-center text-accent mb-4 group-hover:border-accent transition-colors">
                <FileText className="w-5 h-5" />
              </div>
              <div className="font-display text-xs uppercase tracking-[0.2em] text-accent font-semibold mb-1">
                Standards Compliant
              </div>
              <h3 className="font-display text-lg font-semibold text-white tracking-[0.06em] uppercase mb-2">
                Consolidated IEEE 830 Formal SRS
              </h3>
              <p className="font-body text-xs text-muted leading-relaxed">
                Automatically compiles your project architecture, functional requirements, non-functional constraints, and data models into a formal, print-ready IEEE 830 Software Requirement Specification.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-line text-xs font-mono text-muted">
              Print / PDF Ready · Full Traceability
            </div>
          </div>

          <div className="agape-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-10 h-10 bg-box border border-line flex items-center justify-center text-accent mb-4 group-hover:border-accent transition-colors">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="font-display text-xs uppercase tracking-[0.2em] text-accent font-semibold mb-1">
                Executive Blueprints
              </div>
              <h3 className="font-display text-lg font-semibold text-white tracking-[0.06em] uppercase mb-2">
                9 Strategic Planning Documents
              </h3>
              <p className="font-body text-xs text-muted leading-relaxed">
                Generates <code className="text-white font-mono">project_plan.md</code>, <code className="text-white font-mono">PRD.md</code>, <code className="text-white font-mono">designs.md</code>, <code className="text-white font-mono">architecture.md</code>, <code className="text-white font-mono">tech_spec.md</code>, <code className="text-white font-mono">roadmap.md</code>, <code className="text-white font-mono">risk.md</code>, <code className="text-white font-mono">qa.md</code>, and <code className="text-white font-mono">deployment.md</code>.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-line text-xs font-mono text-muted">
              26-Part Master Plan · Downstream Sync
            </div>
          </div>

          <div className="agape-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-10 h-10 bg-box border border-line flex items-center justify-center text-accent mb-4 group-hover:border-accent transition-colors">
                <CheckSquare className="w-5 h-5" />
              </div>
              <div className="font-display text-xs uppercase tracking-[0.2em] text-accent font-semibold mb-1">
                Execution Ready
              </div>
              <h3 className="font-display text-lg font-semibold text-white tracking-[0.06em] uppercase mb-2">
                Vibe Task Decomposition
              </h3>
              <p className="font-body text-xs text-muted leading-relaxed">
                Breaks specifications into actionable AI-ready coding tasks with prompt chains, complexity sizing, scope boundaries, and interactive filtering by status, task type, and keyword search.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-line text-xs font-mono text-muted">
              Prompt Chains · Status & Type Filters
            </div>
          </div>

          <div className="agape-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-10 h-10 bg-box border border-line flex items-center justify-center text-accent mb-4 group-hover:border-accent transition-colors">
                <Terminal className="w-5 h-5" />
              </div>
              <div className="font-display text-xs uppercase tracking-[0.2em] text-accent font-semibold mb-1">
                Agent Rules
              </div>
              <h3 className="font-display text-lg font-semibold text-white tracking-[0.06em] uppercase mb-2">
                IDE Rules & Manifest Generator
              </h3>
              <p className="font-body text-xs text-muted leading-relaxed">
                One-click generation and copy/export of tailored rule files for Cursor (<code className="text-white font-mono">.cursorrules</code>), Claude Code (<code className="text-white font-mono">CLAUDE.md</code>), Windsurf (<code className="text-white font-mono">.windsurfrules</code>), Antigravity, and universal <code className="text-white font-mono">AGENTS.md</code>.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-line text-xs font-mono text-muted">
              Cursor · Claude · Windsurf · Antigravity
            </div>
          </div>

          <div className="agape-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-10 h-10 bg-box border border-line flex items-center justify-center text-accent mb-4 group-hover:border-accent transition-colors">
                <FileArchive className="w-5 h-5" />
              </div>
              <div className="font-display text-xs uppercase tracking-[0.2em] text-accent font-semibold mb-1">
                Multi-AI & Export
              </div>
              <h3 className="font-display text-lg font-semibold text-white tracking-[0.06em] uppercase mb-2">
                Multi-Provider AI & ZIP Workspace
              </h3>
              <p className="font-body text-xs text-muted leading-relaxed">
                Supports Gemini, OpenAI, Anthropic, Groq, OpenRouter, and custom endpoints. Inspect specs in an interactive Markdown/source preview with inline editing, and download the complete <code className="text-white font-mono">.specs</code> ZIP archive.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-line text-xs font-mono text-muted">
              Inline Editor · One-Click .specs ZIP
            </div>
          </div>
        </div>
      </section>

      {/* 3. MULTI-AGENT .SPECS ARCHITECTURE SHOWCASE */}
      <section id="specs-architecture" className="shell scroll-mt-24 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-line">
          <div>
            <div className="eyebrow mb-2">Autonomous Multi-Agent Architecture</div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-[0.04em] uppercase">
              The System 2 Specification Hierarchy
            </h2>
          </div>
          <p className="font-body text-xs text-muted max-w-md">
            Rather than a single bloated document, SRS Genie synthesizes 61 compartmentalized markdown, coordination, and tooling files + AGENTS.md designed specifically for token-budgeted, concurrent AI coding sessions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="agape-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-10 h-10 bg-box border border-line flex items-center justify-center text-accent mb-4 group-hover:border-accent transition-colors">
                <FolderTree className="w-5 h-5" />
              </div>
              <div className="font-display text-xs uppercase tracking-[0.2em] text-accent font-semibold mb-1">
                Root & Entry
              </div>
              <h3 className="font-display text-lg font-semibold text-white tracking-[0.06em] uppercase mb-2">
                Universal Manifests & CI
              </h3>
              <p className="font-body text-xs text-muted leading-relaxed">
                Contains <code className="text-white font-mono">AGENTS.md</code>, <code className="text-white font-mono">CLAUDE.md</code>, <code className="text-white font-mono">_index.md</code>, and <code className="text-white font-mono">specs-check.yml</code>. Mode detection, golden rules, profile selection, and cascade regeneration.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-line text-xs font-mono text-muted">
              AGENTS.md · CLAUDE.md · .specs/_index.md
            </div>
          </div>

          <div className="agape-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-10 h-10 bg-box border border-line flex items-center justify-center text-accent mb-4 group-hover:border-accent transition-colors">
                <Layers className="w-5 h-5" />
              </div>
              <div className="font-display text-xs uppercase tracking-[0.2em] text-accent font-semibold mb-1">
                Tiers 0 & 1
              </div>
              <h3 className="font-display text-lg font-semibold text-white tracking-[0.06em] uppercase mb-2">
                Foundation, Discovery & Domain
              </h3>
              <p className="font-body text-xs text-muted leading-relaxed">
                Contains <code className="text-white font-mono">brief.md</code>, <code className="text-white font-mono">assumptions.md</code>, <code className="text-white font-mono">risks.md</code>, <code className="text-white font-mono">capabilities.md</code>, <code className="text-white font-mono">user_stories.md</code>, <code className="text-white font-mono">domain_rules.md</code>, and <code className="text-white font-mono">nfr.md</code>.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-line text-xs font-mono text-muted">
              foundation/ · domain/
            </div>
          </div>

          <div className="agape-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-10 h-10 bg-box border border-line flex items-center justify-center text-accent mb-4 group-hover:border-accent transition-colors">
                <FileCode className="w-5 h-5" />
              </div>
              <div className="font-display text-xs uppercase tracking-[0.2em] text-accent font-semibold mb-1">
                Tiers 2 & 3
              </div>
              <h3 className="font-display text-lg font-semibold text-white tracking-[0.06em] uppercase mb-2">
                Architecture & Contracts
              </h3>
              <p className="font-body text-xs text-muted leading-relaxed">
                Contains <code className="text-white font-mono">system_design.md</code>, <code className="text-white font-mono">module_map.md</code>, <code className="text-white font-mono">data_model.md</code>, <code className="text-white font-mono">security_model.md</code>, and REST/SQL/UI/Design System contracts in <code className="text-white font-mono">contracts/</code>.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-line text-xs font-mono text-muted">
              architecture/ · contracts/
            </div>
          </div>

          <div className="agape-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-10 h-10 bg-box border border-line flex items-center justify-center text-accent mb-4 group-hover:border-accent transition-colors">
                <Terminal className="w-5 h-5" />
              </div>
              <div className="font-display text-xs uppercase tracking-[0.2em] text-accent font-semibold mb-1">
                Tier 4 & Operations
              </div>
              <h3 className="font-display text-lg font-semibold text-white tracking-[0.06em] uppercase mb-2">
                Implementation & Operations
              </h3>
              <p className="font-body text-xs text-muted leading-relaxed">
                Contains <code className="text-white font-mono">backend</code>, <code className="text-white font-mono">frontend</code>, <code className="text-white font-mono">infrastructure</code>, testing & coding standards, plus <code className="text-white font-mono">release_plan.md</code>, <code className="text-white font-mono">runbook.md</code>, and <code className="text-white font-mono">handoff.md</code>.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-line text-xs font-mono text-muted">
              implementation/ · operations/
            </div>
          </div>

          <div className="agape-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-10 h-10 bg-box border border-line flex items-center justify-center text-accent mb-4 group-hover:border-accent transition-colors">
                <Cpu className="w-5 h-5" />
              </div>
              <div className="font-display text-xs uppercase tracking-[0.2em] text-accent font-semibold mb-1">
                Coordination & Tools
              </div>
              <h3 className="font-display text-lg font-semibold text-white tracking-[0.06em] uppercase mb-2">
                Atomic Claims & specs.sh CLI
              </h3>
              <p className="font-body text-xs text-muted leading-relaxed">
                Git-native <code className="text-white font-mono">claim/TASK-NNN</code> branches, per-session files in <code className="text-white font-mono">sessions/</code>, derived <code className="text-white font-mono">task_board.md</code>, and zero-dependency <code className="text-white font-mono">tools/specs.sh</code>.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-line text-xs font-mono text-muted">
              coordination/ · tools/specs.sh
            </div>
          </div>

          <div className="agape-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-10 h-10 bg-box border border-line flex items-center justify-center text-accent mb-4 group-hover:border-accent transition-colors">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="font-display text-xs uppercase tracking-[0.2em] text-accent font-semibold mb-1">
                Pipeline, Runbooks & State
              </div>
              <h3 className="font-display text-lg font-semibold text-white tracking-[0.06em] uppercase mb-2">
                Planning Gates, SOPs & Evidence
              </h3>
              <p className="font-body text-xs text-muted leading-relaxed">
                10 runbooks (<code className="text-white font-mono">planning_pipeline.md</code> P0–P7, <code className="text-white font-mono">human_gates.md</code> G1–G4, <code className="text-white font-mono">verification.md</code>) plus <code className="text-white font-mono">decisions_log.md</code>, <code className="text-white font-mono">change_requests.md</code>, and <code className="text-white font-mono">completed/</code>.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-line text-xs font-mono text-muted">
              agents/ · state/
            </div>
          </div>
        </div>
      </section>

      {/* 4. MCP AGENT GATEWAY FEATURE SECTION */}
      <section id="mcp" className="shell scroll-mt-24">
        <div className="agape-card p-8 sm:p-12 relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="eyebrow">Realtime Agent Protocol</div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-[0.04em] uppercase">
                Model Context Protocol (MCP) Live Sync
              </h2>
              <p className="font-body text-sm text-muted leading-relaxed">
                Never copy-paste documentation again. External coding agents connect directly to your specifications via standard MCP JSON-RPC across <strong>Cloud SSE</strong>, <strong>Portable npx</strong>, or <strong>Local stdio</strong> transports.
                Call <code className="text-white bg-box px-1.5 py-0.5 font-mono text-xs">get_spec_index</code>, <code className="text-white bg-box px-1.5 py-0.5 font-mono text-xs">get_spec_file</code>, <code className="text-white bg-box px-1.5 py-0.5 font-mono text-xs">get_strategic_plan</code>, or <code className="text-white bg-box px-1.5 py-0.5 font-mono text-xs">append_decision_log</code>—and verify calls in the built-in Live MCP Tool Tester.
              </p>

              <div className="pt-2 flex flex-wrap gap-2 text-xs">
                <span className="badge--on">Cursor IDE</span>
                <span className="badge--on">Windsurf</span>
                <span className="badge--on">Claude Desktop</span>
                <span className="badge--on">Antigravity</span>
                <span className="badge--off">Cloud SSE · npx · stdio</span>
              </div>
            </div>

            <div className="lg:col-span-5 bg-ink p-5 border border-line font-mono text-xs text-body space-y-2">
              <div className="text-muted text-[11px] uppercase tracking-wider font-display">
                Agent MCP Configuration:
              </div>
              <pre className="text-accent text-[11px] leading-relaxed overflow-x-auto">
{`{
  "mcpServers": {
    "srs-genie": {
      "url": "https://api.srsgenie.ai/api/mcp/sse",
      "headers": {
        "Authorization": "Bearer srs_live_..."
      }
    }
  }
}`}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* 4.5 SAAS OPERATIONS & ENTERPRISE ADMIN CONSOLE */}
      <section id="admin-suite" className="shell scroll-mt-24 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-line">
          <div>
            <div className="eyebrow mb-2">Turnkey SaaS Control Plane</div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-[0.04em] uppercase">
              Enterprise Admin Console
            </h2>
          </div>
          <p className="font-body text-xs text-muted max-w-md">
            Built-in 13-view administrative suite covering multi-AI routing, Cashfree billing, trial management, MCP telemetry, fraud prevention, and licensing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="agape-card p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-box border border-line flex items-center justify-center text-accent">
                <BarChart3 className="w-4 h-4" />
              </div>
              <h3 className="font-display text-sm font-semibold uppercase tracking-[0.1em] text-white">
                Executive Analytics & Quotas
              </h3>
            </div>
            <p className="font-body text-xs text-muted leading-relaxed">
              Track MRR, growth rate, specs generated, AI token consumption, model usage share, and tier distribution across 7d / 30d / 90d / all-time windows.
            </p>
          </div>

          <div className="agape-card p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-box border border-line flex items-center justify-center text-accent">
                <Cpu className="w-4 h-4" />
              </div>
              <h3 className="font-display text-sm font-semibold uppercase tracking-[0.1em] text-white">
                Multi-AI Provider Hub
              </h3>
            </div>
            <p className="font-body text-xs text-muted leading-relaxed">
              Configure, prioritize, and probe live connectivity across multiple AI providers and models with encrypted API key storage and favorite model pinning.
            </p>
          </div>

          <div className="agape-card p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-box border border-line flex items-center justify-center text-accent">
                <CreditCard className="w-4 h-4" />
              </div>
              <h3 className="font-display text-sm font-semibold uppercase tracking-[0.1em] text-white">
                Cashfree PG, Trials & Invoicing
              </h3>
            </div>
            <p className="font-body text-xs text-muted leading-relaxed">
              Build custom pricing &amp; cardless/card trial plans, manage Cashfree Payment Gateway credentials and webhooks, and issue or filter SaaS invoices.
            </p>
          </div>

          <div className="agape-card p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-box border border-line flex items-center justify-center text-accent">
                <ShieldBan className="w-4 h-4" />
              </div>
              <h3 className="font-display text-sm font-semibold uppercase tracking-[0.1em] text-white">
                Fraud Blacklist & Audit Logs
              </h3>
            </div>
            <p className="font-body text-xs text-muted leading-relaxed">
              Enforce domain/email/IP blacklist rules with cascade suspension, test rules in a fraud simulator, and export real-time security audit logs to JSON or CSV.
            </p>
          </div>

          <div className="agape-card p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-box border border-line flex items-center justify-center text-accent">
                <Network className="w-4 h-4" />
              </div>
              <h3 className="font-display text-sm font-semibold uppercase tracking-[0.1em] text-white">
                Customer, Staff RBAC & MCP Logs
              </h3>
            </div>
            <p className="font-body text-xs text-muted leading-relaxed">
              Manage customer accounts, invite staff with role-based permissions, and monitor live MCP agent keys and JSON-RPC session telemetry.
            </p>
          </div>

          <div className="agape-card p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-box border border-line flex items-center justify-center text-accent">
                <Key className="w-4 h-4" />
              </div>
              <h3 className="font-display text-sm font-semibold uppercase tracking-[0.1em] text-white">
                Business Settings & Licensing
              </h3>
            </div>
            <p className="font-body text-xs text-muted leading-relaxed">
              Configure legal entity, GSTIN/tax rates, maintenance mode, and global banners—plus domain-bound license activation and one-click update checks.
            </p>
          </div>
        </div>
      </section>

      {/* 5. PRICING & SUBSCRIPTION TIERS SECTION */}
      <section id="pricing" className="shell scroll-mt-24 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-line">
          <div>
            <div className="eyebrow mb-2">Transparent SaaS Model</div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-[0.04em] uppercase">
              Subscription Plans & Quotas
            </h2>
          </div>
          <p className="font-body text-xs text-muted max-w-md">
            Choose the tier tailored to your team size and velocity. All plans include 33-file .specs packages, AGENTS.md open manifest, and live MCP agent credentials.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map(p => (
            <div
              key={p.id}
              className={`agape-card p-6 flex flex-col justify-between transition-all relative ${
                p.isPopular ? 'border-accent shadow-xl shadow-accent/5' : ''
              }`}
            >
              {p.isTrial ? (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-ink font-display uppercase tracking-wider text-[10px] font-bold px-2 py-0.5 shadow-md">
                  {p.badge || `⚡ ${p.trialDays || 14}-Day Free Trial`}
                </span>
              ) : p.isPopular ? (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 badge--on text-[10px]">
                  Most Popular
                </span>
              ) : null}

              <div>
                <h3 className="font-display font-semibold text-white text-base uppercase tracking-[0.08em] mb-1">
                  {p.name}
                </h3>
                <p className="font-body text-xs text-muted mb-4 min-h-[32px]">{p.description}</p>

                <div className="mb-4 pb-3 border-b border-line">
                  {p.isTrial ? (
                    <div>
                      <span className="font-display text-3xl font-semibold text-amber-400 font-mono">
                        ${p.priceMonthly}
                      </span>
                      <span className="font-display uppercase tracking-[0.1em] text-xs text-muted"> / {p.trialDays || 14} days</span>
                      <div className="text-[10px] text-muted font-mono mt-1">
                        {p.trialRequiresCard ? 'Card verification' : 'No credit card needed'} · Renews at ${p.postTrialMonthlyPrice || 29}/mo
                      </div>
                    </div>
                  ) : (
                    <div>
                      <span className="font-display text-3xl font-semibold text-white font-mono">${p.priceMonthly}</span>
                      <span className="font-display uppercase tracking-[0.1em] text-xs text-muted"> / month</span>
                      {p.priceMonthly > 0 && (
                        <div className="text-[10px] text-muted font-mono mt-1">${p.priceYearly}/year</div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2 text-xs text-body mb-6">
                  {p.features.map((feat, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${p.isTrial ? 'text-amber-400' : 'text-accent'}`} />
                      <span className="font-body">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-line space-y-4">
                <div className="font-body text-[11px] text-muted space-y-0.5">
                  <div>Specs Quota: <strong className="text-white">{p.quotaSpecsPerMonth} {p.isTrial ? 'in trial' : '/ mo'}</strong></div>
                  <div>MCP Keys: <strong className="text-accent">{p.quotaMcpKeys} active</strong></div>
                  <div>Seats: <strong className="text-white">{p.maxTeamSeats} seat(s)</strong></div>
                </div>

                <button
                  onClick={() => onSelectPlan(p.id)}
                  className={`btn btn-sm w-full justify-center ${
                    p.isTrial
                      ? 'bg-amber-500 text-ink hover:bg-amber-400 font-bold border-none'
                      : p.isPopular
                      ? 'btn--accent'
                      : 'btn--solid'
                  }`}
                >
                  {p.isTrial ? '⚡ Start Free Trial' : p.priceMonthly === 0 ? 'Start Free' : `Select ${p.name}`}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. ENTERPRISE & SECURITY GUARANTEES */}
      <section className="shell">
        <div className="agape-card p-8 sm:p-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="w-8 h-8 bg-box border border-line flex items-center justify-center text-accent mb-2">
                <Lock className="w-4 h-4" />
              </div>
              <h4 className="font-display text-sm font-semibold uppercase tracking-[0.1em] text-white">
                Workspace Isolation
              </h4>
              <p className="font-body text-xs text-muted leading-relaxed">
                Client specifications and proprietary intellectual property are strictly isolated with role-based access control.
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-8 h-8 bg-box border border-line flex items-center justify-center text-accent mb-2">
                <Globe className="w-4 h-4" />
              </div>
              <h4 className="font-display text-sm font-semibold uppercase tracking-[0.1em] text-white">
                Zero Cloud Lock-in
              </h4>
              <p className="font-body text-xs text-muted leading-relaxed">
                Download your full `.specs` suite as a clean, self-contained ZIP archive ready to commit into Git.
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-8 h-8 bg-box border border-line flex items-center justify-center text-accent mb-2">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h4 className="font-display text-sm font-semibold uppercase tracking-[0.1em] text-white">
                Audit Logging & Telemetry
              </h4>
              <p className="font-body text-xs text-muted leading-relaxed">
                Real-time tracking of connected MCP agents, tool execution durations, and API key revocations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. BOTTOM CALL TO ACTION */}
      <section className="shell text-center">
        <div className="agape-card p-12 sm:p-16 max-w-3xl mx-auto space-y-6">
          <div className="eyebrow mx-auto justify-center">Start Today</div>
          <h2 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-[0.04em] uppercase">
            Ready to Supercharge Your AI Coding Workflow?
          </h2>
          <p className="font-body text-sm text-muted max-w-lg mx-auto">
            Create your account in 30 seconds and generate comprehensive, hallucination-free specification suites.
          </p>
          <div className="pt-2">
            <button
              onClick={onStartFree}
              className="btn btn--accent text-base px-8 py-4"
            >
              <span>Launch Free Project</span>
              <ArrowRight className="w-4 h-4 ml-2" />
            </button>
          </div>
        </div>
      </section>

      {/* 8. EDITORIAL FOOTER */}
      <footer className="shell border-t border-line pt-8 pb-12 text-xs font-body text-muted flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-display text-sm font-semibold text-white uppercase tracking-[0.12em]">
            SRS <span className="text-accent">GENIE</span>
          </span>
          <span className="text-line">|</span>
          <span>© {new Date().getFullYear()} SRS Genie AI Inc. All rights reserved.</span>
        </div>

        <div className="flex flex-wrap items-center gap-6 font-display uppercase tracking-[0.14em] text-[11px]">
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#specs-architecture" className="hover:text-white transition-colors">Architecture</a>
          <a href="#mcp" className="hover:text-white transition-colors">MCP Protocol</a>
          <a href="#admin-suite" className="hover:text-white transition-colors">Admin Console</a>
          <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          <a
            href="https://github.com/GinHouPh/srs_genie_oss"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-accent transition-colors"
          >
            GitHub (OSS)
          </a>
          <button onClick={onSignIn} className="hover:text-accent transition-colors">Sign In</button>
        </div>
      </footer>
    </div>
  );
};
