# Design system: "Study"

The app is a working tool for one teacher, used every day, in Arabic first and English second.
It should feel like a calm, well-organised study: dense where it needs to be, clear about what
needs doing, and clearly not a generic template.

Source of truth for values: `src/app/globals.css`. Full audit and rationale: the
"English LMS redesign" doc linked from the redesign pull request.

## Principles

1. **Content first.** Tables and forms are the product. No decorative icons, no icon bubbles,
   no gradients, no glass, no cards inside cards. Shadows only on overlays (menus, dialogs).
2. **One action colour.** Ultramarine marks what you can do: buttons, links, focus, active
   filters, the active nav item. Everything else is ink on a warm workspace.
3. **Colour means something.** Status colours are only for status. The CEFR ladder is the one
   memorable visual element, and it still carries meaning (deeper = higher level).
4. **Real data only.** Figures come from stored records. No invented trends, no sample numbers
   outside the development-only `/design-preview` page. Modules that are not built yet say so
   and list what they will do; they never show fake controls.
5. **Arabic is not a translation.** Logical properties (start/end) everywhere, tested right to
   left, Western digits. The CEFR ladder always reads A1 to C2 left to right.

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
