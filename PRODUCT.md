# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A small private circle: the creator, the creator's girlfriend, and their friends and family.

- **Readers** (most visits) open a link shared in Telegram, almost always on a phone, look at one event and its cover, then maybe browse a few more. They know the people involved and are there to laugh.
- **Writers** (the creator and a few trusted people) log an event right after it happened, from a phone, in a few taps. Every write needs the shared Secret.

Reading and writing matter equally: the app is both a diary to write in and an archive to browse.

## Product Purpose

Purranormal Activity is a mock-paranormal diary of real everyday mishaps. The "magical kitten" is the creator's girlfriend; the "frightened chick" who witnesses the mischief is the creator. A writer describes what happened in plain words; AI turns it into a titled, categorized "sighting" with an illustrated cover, and the circle gets notified on Telegram.

Success: logging takes a minute and is fun, and an event page is worth opening from a Telegram link and sharing.

## Positioning

An in-joke turned into a product: real moments from one couple, retold as supernatural phenomena caused by a kitten. The value is the shared story, not the tooling.

## Operating Context

- Arrival is mostly from Telegram notifications on mobile (deep link to `/$id`).
- Writing flow on `/new`: describe the event, answer a few AI follow-up questions, enter the Secret, submit. The cover is generated in the background and the event page polls until it is ready (up to a few minutes).
- Editing, deleting, regenerating or replacing a cover, and resending the notification happen on `/$id/edit`, also behind the Secret.
- `/explore` searches and filters the archive by text, category and time range.

## Capabilities and Constraints

- Runs on Cloudflare Workers (TanStack Start, React 19, Tailwind CSS v4). Covers live in R2.
- Writes are gated by one shared Secret; there are no user accounts.
- Event text and covers are AI-generated from the writer's description, so length and tone vary.
- Fonts and other assets are self-hosted; no third-party font or script CDNs.
- UI copy is English.
- Undecided: navigation destinations beyond Home, New and Explore (see `backlog.md`).

## Brand Commitments

- Name: Purranormal Activity.
- Voice: whimsical, fairy-tale, tongue-in-cheek; spooky but never scary ("No Mystical Mischief Found").
- Characters: the magical kitten (mischief-maker) and the frightened chick (witness) recur across the UI and covers.
- Night-sky mood with glowing accents; the current look is the identity to refine, not replace.

## Evidence on Hand

- Illustrations: `images/hero.webp`, `images/loading.webp`, `images/bug.jpg`, and the sets in `images/insert`, `images/loading`, `images/noResults`, `images/notFound`.
- Sound: `public/sounds/magic.mp3` (plays when a log is created).
- Real content: the live event archive. No testimonials, stats or press exist; do not invent any.

## Product Principles

1. The story comes first: an event page is read on a phone from a chat link, so the title, cover and text must land immediately.
2. Logging stays quick and forgiving: few steps, clear errors, nothing lost on a mistake, and the Secret requirement stated up front.
3. Magic in the details, not in the way: motion and sparkle decorate, never block reading or input.
4. Honest status: when AI or image generation is working or has failed, say so plainly.

## Accessibility & Inclusion

- WCAG 2.2 AA for contrast, focus visibility, keyboard operation and form labelling.
- Respect `prefers-reduced-motion`: decorative motion stops.
- Pinch zoom stays enabled; layouts hold at 200% zoom and 320px width.
