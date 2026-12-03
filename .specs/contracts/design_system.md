---
tier: 3
role: design-system-and-tokens
depends-on: foundation/brief.md · domain/nfr.md · domain/capabilities.md
feeds-into: contracts/ui_contracts.md · implementation/frontend_guide.md
owner: AI-generated in P4 · human-approved
sync-rule: If a token or rule changes, regenerate ui_contracts.md component styles and the frontend theme file.
updated: YYYY-MM-DD
---

# Design system

> AI instruction: Frontend code uses only the tokens and components defined here. Do not hardcode colors, spacing, fonts or breakpoints. A new component needs an entry here and in `ui_contracts.md` before it is implemented.

---

## Brand and tone
[Voice, personality, 3 adjectives, what the product never sounds like.]

## Design tokens

| Group | Token | Value | Use |
|---|---|---|---|
| Color | `color.primary` | | Primary actions |
| Color | `color.surface` | | Page background |
| Color | `color.text` | | Body text |
| Color | `color.danger` / `warning` / `success` | | States |
| Type | `font.family`, `font.size.*`, `font.weight.*` | | |
| Space | `space.1..8` | | 4-pt scale |
| Radius | `radius.sm/md/lg` | | |
| Shadow / elevation | `elevation.1..3` | | |
| Motion | `motion.fast/normal` | | |

## Components

| Component | Variants | States | Notes |
|---|---|---|---|
| Button | primary, secondary, ghost, danger | default, hover, focus, disabled, loading | |
| Input | text, password, select | default, focus, error, disabled | Inline validation message |
| Table | | empty, loading, error | |

## Responsive rules

| Breakpoint | Min width | Layout rule |
|---|---|---|
| mobile | 0 | Single column, bottom navigation |
| tablet | | |
| desktop | | |

## Accessibility

Target: see `domain/nfr.md` §Accessibility. Minimum: color contrast ratio, visible focus ring, full keyboard operation, labels on every control, no information conveyed by color alone, reduced-motion support.

## Theming and localization

Dark mode, white-labeling, text expansion allowance, right-to-left support, locale formats (if required by `domain/nfr.md`).

## Content and microcopy rules

Capitalization, button wording ("Save changes", not "Submit"), error message pattern (what happened, why, what to do), empty-state pattern.
