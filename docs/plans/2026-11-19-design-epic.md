# Design epic — the whole interface, visually good and convenient

> **Status:** done 2026-12-07 — all three parts below are implemented and merged (the last, PRs
> #97–#99). One item is left outside the parts: the business phone on «Онлайн-запись недоступна»
> (part 1, item 13): a business has no phone or Telegram yet — planned in
> [`2026-12-14-business-contacts-front.md`](2026-12-14-business-contacts-front.md) and its back plan.

**Goal:** the whole interface — the business cabinet and the public booking page — looks good and
is convenient to use. Today's look (found while testing by hand on 2026-11-19) is not good enough.

**Scope (to be refined when split):**

- Both products: the cabinet (`/`, owner, admin, master) and the public booking page
  (`/book/$businessSlug`, a client on a phone).
- Visual design (look, density, hierarchy) and convenience (navigation, flows, mobile).
- Much of it likely lands in the kit (TedUI): a missing look or component is a kit change, not a
  local override (AGENTS.md), so the epic probably spans two repos.

**Open questions for the split:** what exactly is wrong first; whether there are mock-ups or a
reference product; which product goes first; what the kit has to gain.

**Already in this direction:** the header with the logo and the language dropdown, and the
centring rule for full-screen pages (PR #38).

**Parts:** 1 — [`/book`](2026-12-01-design-book.md) (done); 2 — [the cabinet](2026-12-03-design-cabinet.md)
(done); 3 — [the rest](2026-12-07-design-rest.md) (done).
