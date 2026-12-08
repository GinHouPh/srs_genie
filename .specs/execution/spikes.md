---
tier: 5
role: spikes-and-derisking
depends-on: foundation/research.md · architecture/system_design.md
feeds-into: execution/milestones.md · execution/tasks.md
updated: 2026-12-08
---

# Spikes (De-Risking Unknowns)

| ID | Unknown | Time-box | Pass Criteria | Status |
|---|---|---|---|---|
| **SPK-001** | **PHP/MySQL `/api/*` Proxy & Deployment Layout:** Verify how `vite.config.ts` / `deploy.sh` handles `/api/*` routes in `srs_genie` so `/api/helpdesk/*` aligns cleanly. | 30 min | Inspect `vite.config.ts` and `deploy.sh`; confirm `/api/helpdesk/*` routing and `localStorage` fallback behavior. | Ready (M0) |
| **SPK-002** | **SLA Working-Hours, Break & Pause Math:** Verify `slaCalculator.ts` handles multi-day spans, weekend rollovers, lunch breaks, holiday lists, and `Paused` hold intervals. | 1 hr | Pure TS prototype passes 6 edge-case test vectors (Friday 17:30 + break + holiday + hold). | Ready (M2) |
| **SPK-003** | **AppState & Header Integration:** Verify adding `AppState.HELPDESK` in `types.ts`, `App.tsx`, and `Header.tsx` preserves existing session restoration and role guards. | 30 min | `npm run build` (`tsc && vite build`) passes with zero regressions on existing routes. | Ready (M0) |
