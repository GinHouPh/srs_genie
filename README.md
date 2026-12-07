<div align="center">

<img src="public/assets/features/core-platform-landscape.jpg" alt="SRS Genie — Autonomous Specification Engineering Platform" width="100%" />

# SRS Genie™ — Autonomous Specification Engineering Platform

**Transform product ideas into IEEE 830–compliant SRS documents, 61-file `.specs/` multi-agent suites (`system2specs v2.0.0`), 9 strategic planning blueprints, and AI-ready Vibe Tasks—complete with Multi-AI routing (including Anthropic Claude thinking blocks), Cashfree SaaS billing, and a live MCP Gateway.**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![MCP Ready](https://img.shields.io/badge/MCP_Protocol-SSE_%7C_npx_%7C_stdio-d90429?style=for-the-badge)](https://modelcontextprotocol.io/)
[![Open Source Core](https://img.shields.io/badge/OSS_Edition-Available-2c2c2c?style=for-the-badge)](https://github.com/GinHouPh/srs_genie_oss)

[Live Cloud](https://srsgenie.agapeinfosys.com) · [Setup Guide](SETUP_GUIDE.html) · [Open Source Edition](https://github.com/GinHouPh/srs_genie_oss)

</div>

---

## Core Engineering Capabilities

| Capability | Description | Preview |
| :--- | :--- | :---: |
| **15-Section Structured Intake Wizard** | Guided requirement capture with split Markdown editor/preview, file attachments, auto-saved drafts, session deduplication, and resumable generation checkpoints. | <img src="public/assets/features/01-intake-wizard-landscape.jpg" width="260" alt="15-Section Intake Wizard" /> |
| **Consolidated IEEE 830 Formal SRS** | Compiles project architecture, functional/non-functional requirements, and data models into a formal, print/PDF-ready IEEE 830 SRS with automated spec validation. | <img src="public/assets/features/02-ieee830-srs-landscape.jpg" width="260" alt="IEEE 830 Formal SRS" /> |
| **9 Strategic Planning Documents** | Generates `project_plan.md`, `PRD.md`, `designs.md`, `architecture.md`, `tech_spec.md`, `roadmap.md`, `risk.md`, `qa.md`, and `deployment.md`. | <img src="public/assets/features/03-strategic-plans-landscape.jpg" width="260" alt="9 Strategic Planning Documents" /> |
| **Vibe Task Decomposition** | Breaks specs into executable AI coding tasks with prompt chains, complexity tags (`XS`–`XL`), scope boundaries, and status/type filters. | <img src="public/assets/features/04-vibe-tasks-landscape.jpg" width="260" alt="Vibe Task Decomposition" /> |
| **IDE Rules & Manifest Generator** | One-click export of tailored rules for **Cursor** (`.cursorrules`), **Claude Code** (`CLAUDE.md`), **Windsurf** (`.windsurfrules`), **Antigravity**, and `AGENTS.md`. | <img src="public/assets/features/05-ide-rules-landscape.jpg" width="260" alt="IDE Rules Generator" /> |
| **Multi-Provider AI & ZIP Workspace** | Route explicitly across Gemini, OpenAI, Anthropic (native Messages API + Claude extended thinking support), Groq, OpenRouter, or custom endpoints without silent cross-provider failover; edit Markdown inline and export a self-contained `.specs` ZIP. | <img src="public/assets/features/06-multi-ai-zip-landscape.jpg" width="260" alt="Multi-Provider AI & ZIP Workspace" /> |

---

## System 2 Architecture & Live MCP Gateway

<div align="center">
  <img src="public/assets/features/07-specs-hierarchy-landscape.jpg" alt="6-Tier .specs Specification Hierarchy" width="49%" />
  <img src="public/assets/features/mcp-gateway-landscape.jpg" alt="Model Context Protocol Live Sync Gateway" width="49%" />
</div>

- **`system2specs v2.0.0` (61-File `.specs/` Suite + `AGENTS.md` & `CLAUDE.md`):** Modular, token-budgeted hierarchy (`foundation/`, `domain/`, `architecture/`, `contracts/`, `implementation/`, `execution/`, `operations/`, `coordination/`, `agents/`, `state/`) with `Light` / `Standard` / `Deep` profiles, human gates (`G1`–`G4`), atomic task claims, and `tools/specs.sh` to eliminate context drift across concurrent AI coding sessions.
- **Model Context Protocol (MCP) Live Sync:** Connect Cursor, Windsurf, Claude Desktop, or Antigravity over **Cloud SSE**, **Portable `npx`**, or **Local `stdio`** transports. Exposes `get_spec_index`, `get_spec_file`, `get_strategic_plan`, and `append_decision_log` with an in-browser **Live MCP Tool Tester**.

---

## Enterprise Admin Console (13 Views)

<div align="center">
  <img src="public/assets/features/admin-console-panoramic.jpg" alt="SRS Genie Enterprise Admin Console" width="100%" />
</div>

- **Executive Analytics & Quotas:** Real-time MRR, growth rate, specs generated, AI token consumption, model share, and tier distribution (`7d` / `30d` / `90d` / `all`).
- **Multi-AI Provider Hub:** Add, prioritize, pin favorites, and probe live connectivity across multiple AI providers and models.
- **Trial & Pricing Plan Builder + Cashfree PG:** Configure cardless/card trials, spec & MCP key quotas, Cashfree Payment Gateway webhooks, transaction logs, and SaaS invoicing.
- **Fraud Blacklist & Security Audit Logs:** Manage domain/email/IP blacklist rules with cascade suspension, test rules in a fraud simulator, and export audit trails to **JSON / CSV**.
- **Customer, Staff RBAC & MCP Telemetry:** Role-based staff access (`admin`, `staff`, `tech_architect`), customer management, and live MCP agent session logs.
- **Business Settings & Domain Licensing:** Legal entity, GSTIN/tax configuration, maintenance mode, global announcement banners, and Envato/Agape domain license activation.

---

## Client Setup & Onboarding Guide

> **Important for Clients:** Open the interactive setup guide in your browser:
> 🚀 **[SETUP_GUIDE.html](SETUP_GUIDE.html)** (or access `/setup-guide.html` after deployment).
>
> Includes 5-minute cPanel/shared hosting deployment, Ubuntu 22.04/24.04 LTS Nginx + PHP 8.2-FPM setup, local Sandbox Mode, and interactive Database & VirtualHost generators.

---

## Quick Start (Local Development)

**Prerequisites:** Node.js 18+ LTS, PHP 8.1+ / MySQL 8.0+ (for production backend)

```bash
# 1. Install frontend dependencies
npm install

# 2. Configure API key in .env.local (or in Admin Console)
# GEMINI_API_KEY=your_key_here

# 3. Start development server (permissive localhost sandbox mode + /api/ai/proxy)
npm run dev

# 4. Typecheck & compile production bundle
npm run build

# 5. Preview production build locally (includes /api/ai/proxy)
npm run preview

# 6. Run smoke & MCP server tests
npm test
npm run test:mcp
```

## Production Deployment Checklist

1. Upload contents of `dist/` and `public/api/` to your server's `public_html/`.
2. Configure MySQL credentials in `api/config.php`.
3. Visit `https://yourdomain.com/api/health.php` to verify MySQL connectivity and trigger auto-migration.
4. Log into the Admin Console (`admin@srsgenie.ai` / `Admin123!`) and change the default password immediately.
5. Activate your Envato Purchase Code or Agape License Key in **Admin Console > License & Updates**.

---

<div align="center">
  &copy; 2026 Agape Infosys. All rights reserved.
</div>
