# Usability epic — anyone can do it without help

> **Status:** part 1 — walkthrough — planned 2026-12-14:
> [`2026-12-14-usability-walkthrough.md`](2026-12-14-usability-walkthrough.md). Fixes get their own
> plan after its triage (U8). This file only keeps the epic's intent.

**Goal:** anyone can do what they came for without help or explanation, just by looking at the
screen. That includes a grandmother who rarely uses a phone, a child, and someone who doesn't know
the interface language at all. Each action is obvious: create a business, add a master, set up the
schedule, book a workout or a haircut, move or cancel a booking.

**How:** take every flow as a whole and go through it screen by screen, writing down what is clear
and what is not. The result is a list of «unclear» items per flow; fixes are split from that list.

**Flows to go through (both products):**

- Business owner: sign up → create the business → fill in settings (services, hours) → schedule →
  first booking in the calendar (`/sign-up`, `/`, `/settings`, `/schedule`, `/calendar`).
- Team: invite an admin or a master, accept the invitation from the link (`/team`, `/invite/$token`).
- Daily work: see the day, add / move / cancel a booking, find a client (`/calendar`, `/clients`).
- Client on a phone: open the link → pick a service, master, day and time → confirm → get the
  confirmation; then move or cancel it (`/book/$businessSlug`, `…/manage/$token`, `…/my/$bookingId`).
- Sign-in, password reset, notifications, language switch.

**Questions for every screen:**

- Is it clear what this screen is and what to do here — without reading the text? (Imagine the
  language is unknown: do icons, layout and the one obvious main button carry the meaning?)
- Is there exactly one obvious next step? Is the main action big, at the bottom, within thumb reach?
- Are words plain, with no jargon or technical values (slug, token, UTC, IDs)?
- Can one get lost, stuck or go back by mistake? Does every error say how to fix it?
- Is a mistake easy to undo; is a dangerous action asked about first?
- Is there feedback after each tap (it worked / it's loading / it failed)?
- Enough size and contrast for poor eyesight; nothing depends on hover or tiny targets.
- How many steps and fields — can any be removed or filled in by default?

**Open questions for the split:** who tests (real people outside the team — a hallway test — or a
walkthrough by us); which flow goes first (likely the client's booking: it has the widest and least
prepared audience); what goes into the kit (icons next to labels, larger targets) versus the app;
how it relates to the [design epic](2026-11-19-design-epic.md), which covers the look — this one
covers whether a person understands what to do.
