# Design system: "ink and paper"

The app is a working tool for one teacher, used daily, in Arabic first and English second.
It should feel like a well-kept teacher's notebook: calm, dense where it needs to be, and clearly
not a generic template.

## Principles

1. **Content first.** Tables and forms are the product. No decorative icons above headings,
   no icon bubbles in empty states, no gradients, no glow, no cards inside cards.
2. **One action colour.** Ultramarine marks what you can do (buttons, links, focus, selection).
   Everything else is ink on paper.
3. **Colour means something.** Status colours are only for status. The CEFR ladder is the only
   decorative use of colour, and it still carries meaning (deeper = higher level).
4. **Arabic is not a translation.** Every layout is built with logical properties (start/end),
   tested right to left, with Western digits.
5. **State things once.** A page title is not repeated in the first section. Hints sit beside
   the field they explain.

## Colour

| Token | Use |
|---|---|
| `--foreground` ink `oklch(0.2 0.014 285)` | Text, headings, the sidebar ground |
| `--background` paper `oklch(0.974 0.004 85)` | Page ground (warm, not blue-grey) |
| `--card` white | Working surfaces: tables, form panels, dialogs |
| `--primary` ultramarine `oklch(0.47 0.21 268)` | Primary buttons, links, focus ring, active nav icon |
| `--marker` vermilion `oklch(0.63 0.2 33)` | Brand dot and required-field asterisks only |
| `--success` / `--warning` / `--danger` / `--info` | Status dots and messages only |
| `--cefr-a1` … `--cefr-c2` | The CEFR ladder, light to deep ultramarine |

Neutrals are tinted (warm paper, violet ink). Never pure grey, black or white text on colour.

## Type

| Role | Face | Size |
|---|---|---|
| Page title | Markazi Text 600 (Arabic and Latin in one family, naskh-inspired) | 36px desktop, 30px phone |
| Section heading | Markazi Text 600 | 20px |
| Body, tables, forms (Arabic) | Vazirmatn 400/500 | 14px tables, 16px inputs |
| Body (Latin) | Public Sans 400/500 | same |

Markazi has a small x-height, so it is only used at 20px and above. Small card labels stay in the body face.

Three weights at most per screen. No letter spacing on Arabic. Numbers use tabular figures.

## Components

- **Status:** a coloured dot plus a word (`StatusBadge`). No filled pills.
- **CEFR level:** a small square chip on the ladder scale (`LevelBadge`).
- **Tables:** white panel, small muted column headings, 48px+ rows, hover tint in ultramarine.
- **Forms:** sections with the heading beside the fields on wide screens (`FormSection`),
  fields in a white panel, required marked with a vermilion asterisk.
- **Empty states:** start-aligned text in a dashed panel: what is missing and what to do next.
- **Navigation:** ink sidebar, active item on a lighter ink tile with an ultramarine icon.
- **Sign-in:** split screen; the ink panel shows the A1 to C2 ladder, the app's one picture.

## Preview

In development, `/design-preview` renders the real components with sample data so the design
can be reviewed without signing in. It returns 404 in production.
