# Design system: "Friendly school"

Chosen by Osama on 2026-12-25 from three researched directions (calm / friendly school / editorial).
The app is a working tool for one teacher, used every day, in Arabic first and English second.
It should feel warm and inviting like a good classroom, while staying clear about what needs doing.

Source of truth for values: `src/app/globals.css`.

## Principles

1. **Content first.** Tables and forms are the product. No gradients, no glass, no cards inside cards.
2. **One action colour.** Violet `#5b3df5` marks what you can do: buttons, links, focus, active
   filters, the active nav item. Secondary actions are neutral.
3. **The sidebar stays in the background.** White, muted text; the active item is a soft violet pill.
4. **Soft and round.** Cream workspace `#fbf7f0`, white cards (18px radius, soft shadow, faint border),
   controls 12px, buttons are pills.
5. **One typeface.** Rubik for Arabic and Latin, titles and body (400/500/600/700). No letter spacing on Arabic.
6. **Colour means something.** Status colours are only for status. The CEFR ramp (violet, light to deep) is data.
7. **Real data only.** No sample numbers outside the development-only `/design-preview` page.
8. **Arabic is not a translation.** Logical properties (start/end), tested right to left, Western digits.

Research used: Linear's 2024 refresh notes (dim navigation, fewer borders), "why shadcn looks generic"
(change neutrals, radius, font and add one signature token: here the soft card shadow), Arabic RTL
guides (screen-ready Arabic face, extra line height, no tracking), SaaSFrame 2026 dashboard patterns
(one primary question, actions beside data, 3-5 headline numbers).

The token table below is from the previous "Study" system; values now live in globals.css.

## Colour tokens

| Token | Value | Use |
|---|---|---|
| `--background` | `#f6f5f1` | Workspace ground |
| `--card` | `#ffffff` | Panels, tables, forms, dialogs |
| `--surface-sunken` | `#f1efe9` | Table headers, quiet wells |
| `--foreground` | `#1a1d29` | Text and headings |
| `--muted-foreground` | `#5f6372` | Secondary text (meets 4.5:1 on white and workspace) |
| `--border` / `--input` | `#e3e1da` / `#d6d3ca` | Dividers / control borders |
| `--primary` / `--primary-hover` | `#2f43d8` / `#2536b8` | Actions, links, focus ring |
| `--accent` / `--accent-foreground` | `#eceefc` / `#2536b8` | Hover rows, active filters, selection |
| `--marker` | `#e0533d` | Brand dot, required asterisks, "new student" activity dot |
| `--success` `--warning` `--danger` `--info` (+ `-soft`) | | Status only |
| `--cefr-a1` … `--cefr-c2` | `#e9ecfd` → `#18237a` | The CEFR ladder |
| `--sidebar*` | `#141826` ground | Navy-charcoal sidebar |

States: hover darkens (`primary-hover`) or tints (`accent`); focus is a 3px ring in `--ring`
at 50%; disabled is 50% opacity with a not-allowed cursor; active filters use the accent tint
with a primary border.

## Type

| Role | Face | Size / line height |
|---|---|---|
| Page title (h1) | Markazi Text 600 | 36/41, 30 on phones |
| Section heading (h2) | Markazi Text 600 | 22/28 |
| Panel title (`.panel-title`, h3) | Body face 600 | 15/22 |
| Body, tables, forms | Public Sans (Latin), Vazirmatn (Arabic) | 14/22; Arabic line height 1.65 |
| Meta, hints, captions | Body face | 13/20 |
| Figures | Markazi Text 600, tabular | 40/40 |

## Spacing and layout

- 4px base. Page padding 24px (16px on phones). Sections 32px apart. Panels padded 20px.
- Controls 36px tall (40px on touch). Table rows about 52px. Top bar 56px.
- Radii: 4px chips and level badges, 6px controls, 10px panels, 14px dialogs.
- Content is start-aligned, up to 1440px wide, beside a collapsible sidebar.

## Components

| Component | File |
|---|---|
| Page header | `components/layout/page-header.tsx` |
| Section, Panel, PanelHeader | `components/layout/panel.tsx` |
| StatGrid, StatCard | `components/data/stat-card.tsx` |
| TableFrame (+ sunken header in `ui/table.tsx`) | `components/data/table-frame.tsx` |
| ListToolbar: search, filters, date range, result count | `components/data/list-toolbar.tsx` |
| Pagination, SortHeader | `components/data/` |
| StatusBadge (dot + word), LevelBadge | `components/data/status-badge.tsx` |
| LevelTrack (current to target on the ladder) | `components/data/level-track.tsx` |
| LevelDistribution | `components/data/level-distribution.tsx` |
| EmptyState (full and compact) | `components/data/empty-state.tsx` |
| PlannedSection (honest "arrives in Phase N") | `components/layout/planned-section.tsx` |
| ConfirmButton (confirm dialog + toast) | `components/data/confirm-button.tsx` |
| Form fields incl. localized date picker | `components/forms/fields.tsx` |
| Sidebar with account footer, top bar with breadcrumb | `components/layout/` |
| Page loading skeleton, page error | `app/(app)/loading.tsx`, `error.tsx` |
| Quick search (Ctrl+K) | `features/search/quick-search.tsx` |

Primitives (button, input, select, dialog, sheet, dropdown, tooltip, tabs, popover, calendar,
skeleton, avatar, breadcrumb) are shadcn/ui, converted to logical properties.

## Motion

150–200ms colour and opacity transitions only. No entrance animations. Everything respects
`prefers-reduced-motion`.
