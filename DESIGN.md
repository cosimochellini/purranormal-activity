---

name: Purranormal Activity
description: A witch's diary of everyday mischief, illustrated and glowing in the night.
colors:
midnight-plum: "#1a1025"
midnight-blue: "#0f0b24"
page: "#241433"
page-edge: "#3a2350"
fairy-glow: "#f0c4ff"
magical-accent: "#d8a8ff"
ghost-white: "#f8f8ff"
spell-start: "#9c4dcc"
spell-end: "#6a1b9a"
typography:
display:
fontFamily: "Grenze Variable, Georgia, serif"
fontSize: "3rem"
fontWeight: 400
lineHeight: 1.1
headline:
fontFamily: "Grenze Variable, Georgia, serif"
fontSize: "1.875rem"
fontWeight: 400
lineHeight: 1.2
body:
fontFamily: "Atkinson Hyperlegible Next Variable, ui-sans-serif, system-ui, sans-serif"
fontSize: "1rem"
fontWeight: 400
lineHeight: 1.625
label:
fontFamily: "Atkinson Hyperlegible Next Variable, ui-sans-serif, system-ui, sans-serif"
fontSize: "0.875rem"
fontWeight: 500
lineHeight: 1.4
rounded:
field: "6px"
card: "8px"
panel: "16px"
pill: "9999px"
spacing:
gutter: "16px"
card: "24px"
section: "48px"
components:
button-primary:
backgroundColor: "{colors.spell-start}"
textColor: "{colors.ghost-white}"
rounded: "{rounded.pill}"
padding: "16px 32px"
button-secondary:
backgroundColor: "#1f2937"
textColor: "{colors.ghost-white}"
rounded: "{rounded.pill}"
padding: "16px 32px"
page-panel:
backgroundColor: "{colors.page}"
textColor: "{colors.ghost-white}"
rounded: "{rounded.panel}"
padding: "{spacing.card}"
input:
backgroundColor: "#3b076433"
textColor: "#ffffff"
rounded: "{rounded.field}"
padding: "8px 16px"
category-chip:
backgroundColor: "#6b21a866"
textColor: "#f3e8ff"
rounded: "{rounded.pill}"
padding: "8px 16px"
---

# Design System: Purranormal Activity

## Overview

**Creative North Star: "The Witch's Diary"**

Every event is a page torn from a witch's night diary: an illustrated sighting, written up with a straight face about something absurd. The night sky is the desk, opaque plum pages sit on it, and the illustrations are the only things allowed to glow. The interface stays quiet so the story and its cover land at first glance on a phone.

Whimsy lives in the words, the illustrations and a few small touches (drifting fog, a pair of blinking eyes in the dark), never in effects layered over text. Pages are read more than they are operated, so type is tuned for reading and controls look like what they are.

Rejected: neon glows on every surface, translucent glass panels, text that pulses or blurs, generic dashboard chrome.

**Key Characteristics:**

- Night-sky background with opaque "page" surfaces and soft, offset shadows.
- A storybook serif (Grenze) for titles, a highly legible sans (Atkinson Hyperlegible Next) for everything read.
- One purple spell gradient, reserved for the primary action.
- Illustrations lead; decoration is sparse and stops with reduced motion.

## Colors

A plum night with one warm-pink glow: dark, calm surfaces so the illustrations carry the colour.

### Primary

- **Spell Gradient** (#9c4dcc → #6a1b9a): the primary action only (`bg-magical-gradient`). The purple is a brand commitment, not a default.

### Neutral

- **Midnight Plum** (#1a1025): the night sky behind everything (`deep-purple-900`).
- **Midnight Blue** (#0f0b24): the far end of the sky gradient and the menu button.
- **Witch's Page** (#241433) with **Page Edge** (#3a2350): every card, panel and dialog.
- **Ghost White** (#f8f8ff): primary text.

### Tertiary

- **Fairy Glow** (#f0c4ff): the accent word in the hero title and soft highlights.
- **Magical Accent** (#d8a8ff): focus rings and the active edge of form fields.

### Named Rules

**The One Spell Rule.** The purple gradient marks the single primary action on a screen; secondary actions are grey, destructive ones red.

**The Ink on Paper Rule.** Text sits on the page or the sky, never on a translucent layer; muted text uses `purple-200` at 80% or more so it holds 4.5:1.

## Typography

**Display Font:** Grenze Variable, with Georgia as fallback: a storybook serif with a gothic edge, for titles only.
**Body Font:** Atkinson Hyperlegible Next Variable, with the system sans as fallback: built for legibility, for all reading text, labels and controls.

Both are self-hosted through `@fontsource-variable` packages imported in `start/globals.css`; no third-party font CDN.

### Hierarchy

- **Display** (400, 2.25–4.5rem, 1.1): the page title (`h1`), with the static-glow `animate-magical-glow` text shadow.
- **Headline** (400, 1.5–1.875rem, 1.2): event titles and section headings.
- **Body** (400, 1rem, 1.625, max 65ch): event descriptions and help text.
- **Label** (500, 0.875rem, 1.4): field labels, chips, metadata.

## Layout

Mobile-first single column at 375px, growing to a 2–3 column event grid at 640px and 1024px. Pages pad 16–32px on phones and up to 80px on desktop. The fixed menu button (56px, top-left) means every page reserves at least 80px at the top on small screens. Reading content is capped at `max-w-4xl`; lists at `max-w-5xl`/`max-w-7xl`.

## Elevation & Depth

Paper on a desk: surfaces are opaque and lift with soft, offset shadows. No zero-offset coloured glows on components.

**Shadow Vocabulary:**

- `shadow-page` (`0 10px 30px -12px rgb(0 0 0 / 0.7), 0 2px 6px -2px rgb(0 0 0 / 0.5)`): resting cards, panels, dialogs.
- `shadow-page-lift` (`0 18px 40px -14px rgb(0 0 0 / 0.8), 0 4px 10px -4px rgb(0 0 0 / 0.5)`): a card under the pointer.
- `shadow-action` (`0 10px 24px -10px rgb(106 27 154 / 0.9)`): the primary button under the pointer.

### Named Rules

**The Only Illustrations Glow Rule.** Glow and sparkle belong to illustrations and the night sky, not to buttons, cards or text blocks.

## Shapes

Gently rounded pages (8px cards, 16px panels and dialogs), pill-shaped buttons and chips, 6px fields. Borders are one-pixel page edges, never a coloured bar down one side.

## Components

### Buttons

Pills with a clear verb. Primary: spell gradient, lifts 2px with `shadow-action` on hover. Secondary: grey. Danger: dark red. Disabled: flat plum with readable lilac text, no lift. Loading: spinner plus "Loading...", `aria-busy`. A link that looks like a button is `SpookyButtonLink`, never a button inside a link.

### Inputs

Dark inset fields on the page with a visible label above. Focus: Magical Accent border and ring. Error: red edge, message below tied with `aria-describedby` and `aria-invalid`.

### Cards

`EventCard`: a page with the cover, a Headline title, a 4-line description and icon-only category labels; the whole card is one link and lifts on hover.

### Category chips

Labels (icon plus name) on cards and the event page; toggle buttons with `aria-pressed` inside a `fieldset` where they filter or edit. Icon-only chips keep the name for screen readers.

### Navigation

`FloatingMenu`: a round button top-left opening three pill links. Closed, the links are `inert`; Escape, an outside press or a navigation closes it; the current page is marked with `aria-current`.

### Dialogs

`SpookyModal`: a native `dialog` opened with `showModal()`, titled through `aria-labelledby`, on a page surface over a dimmed sky.

## Do's and Don'ts

### Do:

- **Do** use `bg-page`, `border-page-edge` and `shadow-page` for any new surface.
- **Do** keep looping motion off text; decoration must stop under `prefers-reduced-motion` (handled globally in `start/globals.css`).
- **Do** give every control a visible label or an accessible name, and every error a field to point to.
- **Do** reserve the spell gradient for one primary action per screen.

### Don't:

- **Don't** add zero-offset coloured glows (`shadow-[0_0_…]`) to components.
- **Don't** use translucent `backdrop-blur` panels for content.
- **Don't** nest interactive elements (a button inside a link, a button inside a card link).
- **Don't** build Tailwind class names dynamically (`animate-${name}`): Tailwind only generates classes it can read in the source.
