# Design system

One page, applied to every screen. If a screen needs something this does not
cover, the system is wrong, not the screen.

## Spacing: one scale, 8pt
`8 16 24 32 40`. Every margin, gap and padding is one of those. Screen side
padding is 24 (the existing `px-5` is 20; it moves to 24 in the pass). Card
internal padding 16. Gap between cards 8. Gap between sections 32. Nothing in
between: no 6, 10, 14, 18, 22.

## Frame
Every screen is a vertical frame between the top safe area and the bottom nav:
header block, then content, then nothing. Content never floats in the middle of
a band and never leaves a gap larger than 40 at either end. If content is
shorter than the frame, it sits at the top and the remainder is ordinary
breathing room; it is never centred and never stretched to fill.

## Header
One rule: a screen has at most one heading, it is the first thing in the frame,
and it is never repeated by a control that already exists (no back link when the
Telegram header carries a back arrow, no app name, no date strip, no eyebrow
above a heading that says the same thing).

## Cards
One family. Radius 18 for content cards, 26 for the reading sheet, 999 for
pills. Surface `--surface`, border `--border`, one shadow. Internal layout:
disc or mark on top, label, one short line, one control. Never two controls on
one card. Card size is set by the frame: it takes the leftover height up to a
cap, so it never becomes a slab and never leaves a band.

## Type
Five steps only: 28 screen heading, 21 section heading, 17 body, 15 secondary,
12 label/meta. Serif for headings, sans for everything else. Sentence case
everywhere. No all-caps eyebrows.

## What a screen may contain
1. His own data.
2. The name of something he can tap.
3. One control per decision.

Everything else is out: intro paragraphs, helper sentences, counts that are not
data, build notes, "read from" blocks, "what this cannot answer" blocks, dates
that repeat what the header already says, decorative strips, and any disclaimer
block (he removed it in as many words; it does not come back in a shorter form).

## Methods
All sixteen are always listed. A method that needs his name asks for the name
inside itself; it is never hidden, because a method that exists one day and
vanishes the next reads as a bug.
