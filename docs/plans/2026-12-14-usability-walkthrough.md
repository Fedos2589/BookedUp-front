# Usability epic, part 1 — walkthrough — Implementation Plan

> **For the executor (Sonnet):** one task = one fresh session (`/clear` between tasks). Work inline,
> no subagents. Read only the files the task names, this repo's AGENTS.md and the skills a task names.
> If the task turns out bigger than described, stop and say so — it gets split, not pushed through.
> Tick the task's box when its check passes, commit, don't push.

**Status:** planned 2026-12-14.

**Epic:** [`2026-12-01-usability-epic.md`](2026-12-01-usability-epic.md). This part only **finds**
what is unclear; fixes are split from its findings on Opus into a plan of their own (U8).

**Answers to the epic's open questions (owner may override):**

- **Who tests:** first a walkthrough by us — Sonnet drives the real app, shoots every screen and
  answers the epic's questions per screen; Opus triages. A hallway test with real people comes after
  the fixes of the client flow (U9), not before: no point showing them what we already know is broken.
- **Which flow first:** the client's booking on a phone (U2, U3) — widest, least prepared audience.
- **Kit or app:** decided per finding at triage (U8), not during the walkthrough. A walkthrough task
  only marks its guess (`kit` / `app`).
- **Design epic:** that one was about the look; here only «does a person understand what to do». A
  finding that is purely visual taste is not written down.

**Branch:** `usability/walkthrough` from `main` — U0–U7, one PR (tool + findings, no product code).

## Global constraints

- No change to `src/`. The walkthrough is a tool next to the app, not part of it.
- Real backend, not mocks: BookedUp-back running locally, QA seed (`npm run qa -- seed` in
  BookedUp-back; owner `owner.qa@example.com` / `qa-pass-1234`; groups `owner2.qa@example.com`).
  Dev proxy as in skill `front-api`.
- Phone first: 390×844, touch, `ru-RU`. Cabinet flows also at 1440×900 (owners work at a desk too).
- Screenshots are **not** committed (`walkthrough/shots/` in `.gitignore`); findings are.
- Each findings file follows the template in U0 exactly — U8 merges them, and different shapes cost
  Opus tokens.
- A walkthrough spec only reads and clicks; if a step needs data the seed lacks, create it through
  the UI in the same spec, never by editing the seed or the back.
- Commit messages via `git commit -F - <<'EOF'`.

## The questions (from the epic; every screen answers all of them)

1. **Without words:** look at the scrambled shot. Is it clear what this screen is and what to do?
2. **One next step:** exactly one obvious main action? Big, at the bottom, within thumb reach?
3. **Plain words:** any jargon or technical values (slug, token, UTC, IDs, raw enum names)?
4. **Lost / stuck:** can one get lost, stuck, go back by mistake? Does every error say how to fix it?
5. **Undo / danger:** is a mistake easy to undo; is a dangerous action asked about first?
6. **Feedback:** after each tap — worked / loading / failed?
7. **Eyes and fingers:** small targets (the tool lists them), low contrast, anything on hover only?
8. **Fewer steps:** can a step or field be removed or filled in by default?

---

### - [x] U0: the walkthrough tool

**Files:** new `playwright.walkthrough.config.ts`, `walkthrough/shoot.ts`, `walkthrough/smoke.spec.ts`,
`walkthrough/TEMPLATE.md`; `package.json` (script `walkthrough`); `.gitignore`. Read first:
`playwright.config.ts`, `e2e/mobile.spec.ts`, skill `front-api`.

- Config: `testDir: 'walkthrough'`, dev server on its own port, projects `phone` (390×844, `isMobile`,
  `hasTouch`, `locale: 'ru-RU'`) and `desk` (1440×900, `ru-RU`); `workers: 1`; not run by CI (CI only
  runs the default config — check `.github/workflows/ci.yml` stays untouched).
- `shoot(page, flow, name)` writes, into `walkthrough/shots/<project>/<flow>/`:
  - `NN-name.png` — full page as is;
  - `NN-name.scrambled.png` — the same after replacing every letter in visible text nodes, `placeholder`
    and `value` of fields with a letter of an unreadable script (e.g. Georgian), keeping length,
    spaces, digits and punctuation; then restoring the page (the flow continues on the real text);
  - `NN-name.json` — `{ url, small: [...], overflowX }`: every visible `button`, `a`, `[role=button]`,
    `input`, `[role=option|tab|checkbox|radio|switch]` whose box is under 44×44 (role, accessible name
    or text, size), and whether `scrollWidth > innerWidth`.
  - `NN` counts up per flow within a run.
- `smoke.spec.ts`: open `/sign-in`, `shoot` it. Nothing else.
- `TEMPLATE.md` — the findings file shape:

  ```md
  # <Flow> — walkthrough findings

  Run: <date>, phone + desk (or phone only). Spec: `walkthrough/<flow>.spec.ts`.

  ## NN <screen name> — `<url>`

  Clear: <one line — what works>

  | #    | Q   | What is unclear (what a person would do wrong) | Severity               | Guess     |
  | ---- | --- | ---------------------------------------------- | ---------------------- | --------- |
  | NN.1 | 2   | …                                              | blocks / slows / minor | kit / app |

  ## Summary

  Top 3 blockers of this flow, one line each, with their ids.
  ```

  Severity: **blocks** — a person can't finish without help; **slows** — finishes, but guesses or
  goes back; **minor** — the rest.

**Check:** `npm run walkthrough -- smoke.spec.ts` (back running) → two PNGs and a JSON per project in
`walkthrough/shots/…/smoke/`; the scrambled shot has no readable Russian or English;
`git status` shows no PNG. `npm run typecheck && npm run lint` green. Commit
`chore(walkthrough): a tool to shoot flows for the usability pass`.

### - [x] U1: the tool's first real use — sign-in, reset, language (flow 5, part)

Warm-up on a short flow, to shake out the tool before the long ones.

**Files:** `walkthrough/auth.spec.ts`, `docs/usability/auth.md`. Read: `walkthrough/TEMPLATE.md`,
`src/app/router.tsx` (routes only).

- Path: `/sign-in` → wrong password → right one → sign out → «Забыли пароль?» → sent screen → open the
  reset link (if the back's dev mail is not reachable from a spec, shoot `/reset-password` with a bad
  token and say so in the file) → switch the language in the header to English and back.
- Then answer the 8 questions per screen into `docs/usability/auth.md` from the shots and JSONs.

**Check:** the spec passes on both projects; every shot has a `##` section; Summary filled. Commit
`docs(usability): sign-in walkthrough`.

### - [x] U2: client — book (flow 4, part 1) — phone only

**Files:** `walkthrough/book.spec.ts`, `docs/usability/book.md`. Read: `walkthrough/TEMPLATE.md`,
`.claude/skills/front-design/SKILL.md`.

- Path: `/book/<seed slug>` as a guest → service → master (also «any master» if offered) → day →
  time → contacts → phone confirmation → done screen. Then the same for a group class (owner2's
  business). Also shoot: online booking off, a slug that does not exist, a day with no free time.
- Extra question for this flow: could a person who has never booked online finish it? Write down
  every place they would stop.

**Check:** the spec passes; findings file complete. Commit `docs(usability): client booking walkthrough`.

### - [x] U3: client — move and cancel (flow 4, part 2) — phone only

**Files:** `walkthrough/manage.spec.ts`, `docs/usability/manage.md`.

- Book one (reuse U2's steps — import a helper from `book.spec.ts` or copy the few lines, no shared
  abstraction), then: open the manage link from the done screen → move to another time → cancel →
  `…/my/$bookingId` as a signed-in client (`MyBookings`). Shoot a link that is gone/expired too.

**Check:** spec passes; findings complete. Commit `docs(usability): client move and cancel walkthrough`.

### - [x] U4: owner — sign up to a business with services and hours (flow 1, part 1)

**Files:** `walkthrough/onboarding.spec.ts`, `docs/usability/onboarding.md`. Read: skill `front-cabinet`.

- A fresh email each run (`owner+<timestamp>@example.com`). `/sign-up` → business step → first screen
  of the cabinet → `/settings` (services, reminders) → `/schedule` hours for one master.
- Extra question: after sign-up, does the owner know **what to do next** without a guide? Write down
  the order a person would guess vs the order the app needs.

**Check:** spec passes on both projects; findings complete. Commit
`docs(usability): owner onboarding walkthrough`.

### - [x] U5: owner — schedule and the first booking (flow 1, part 2)

**Files:** `walkthrough/firstBooking.spec.ts`, `docs/usability/first-booking.md`.

- As the QA owner: `/schedule` — time off, a group with dates, a one-off session → `/calendar` →
  «Новая запись» with a new client → open it → move it → change status → cancel.

**Check:** spec passes on both projects; findings complete. Commit
`docs(usability): schedule and first booking walkthrough`.

### - [x] U6: team — invite and accept (flow 2)

**Files:** `walkthrough/team.spec.ts`, `docs/usability/team.md`.

- As the QA owner: `/team` → invite an admin, add a master → copy the invite link → in a **new browser
  context** (guest) open `/invite/$token` → sign up to join → land in the cabinet as that role. Also a
  used/gone invite link.

**Check:** spec passes (phone + desk for the owner part, phone for the invitee); findings complete.
Commit `docs(usability): team walkthrough`.

### - [x] U7: daily work and notifications (flow 3 + rest of flow 5)

**Files:** `walkthrough/daily.spec.ts`, `docs/usability/daily.md`.

- As the QA owner, then as a master: today page → `/calendar` another day and another master →
  `/clients` search by part of a name and by phone → a client's page and history → edit the client →
  `/notifications` (Telegram, push rows; don't actually subscribe).

**Check:** spec passes on both projects; findings complete. Commit
`docs(usability): daily work walkthrough`.

---

## After the PR (not Sonnet tasks)

- **F0 — slots window bug, first, own branch from `main` (Sonnet task, small).** Found in U2 (finding
  00.1): `useBookingData` asks for `to = today + maxDaysAhead` (31); the back allows `to ≤ from + 30`
  (31 days with both ends, `MAX_DAYS` in `BookedUp-back/src/schedule/schedule.schema.ts`), so every
  `/book/<slug>` shows «Не удалось загрузить». **Files:** `src/pages/book/useBookingData.ts`, its test in
  `src/pages/book/booking.test.tsx`. Ask for `maxDaysAhead - 1` days after today (the last day a visitor
  may book is `today + maxDaysAhead`, so check that the back's own limit on booking/moving a day fits,
  `public-booking.service.ts`: if it lets one book on `today + 31`, the window needs two requests or the
  back's `MAX_DAYS` must grow — stop and ask). Test first: fake API refuses a window over 31 days.
  **Check:** `npm test`; with the back, `/book/yoga-plus-qa` opens without the trim of
  `walkthrough/trimSlotsWindow.ts` (delete that file and its `beforeEach` call in `book`, `manage` and `onboarding` specs). Commit `fix(book): the times window fits the back's limit`.

- **F1 — the account is made in English whatever the page said (Sonnet task, small, own branch from
  `main`, independent of F0).** Found in U4 (`onboarding.md` 03.1): the sign-up page does not send
  `locale`, the back then sets `en` (`BookedUp-front` `SignUpPage.tsx` → `POST /auth/sign-up`; back
  `sign-up.schema.ts`: «English when the front doesn't say»), and the page follows the account, so the whole
  cabinet flips to English after a sign-up made in Russian. The generated body already has an optional
  `locale`. **Files:** `src/pages/signUp/SignUpPage.tsx` (send `currentLanguage(i18n.language)` from
  `@/language` in the body), `src/pages/signUp/signUp.test.tsx`; the same for joining by invitation —
  `src/pages/invite/SignUpToJoin.tsx` and its test (`invite.test.tsx`). Test first: with the
  page in Russian, the request body carries `locale: 'ru'`; in English, `'en'`. **Check:** `npm test`;
  with the back, a sign-up on `ru-RU` opens the cabinet in Russian (`walkthrough/onboarding.spec.ts` can then
  use the Russian names; change them in the same commit). Commit `fix(auth): sign-up sends the page's language`.

- **U8 — triage, Opus, own session.** _Done 2026-12-15:_
  [`2026-12-15-usability-fixes-front.md`](2026-12-15-usability-fixes-front.md) + the kit's
  `docs/plans/2026-12-15-usability-fixes-kit.md`. Read `docs/usability/*.md` only. Merge duplicates across flows
  (the same header/button issue seen in five flows is one finding), decide kit vs app for each, order
  by severity × audience (client flow first), and write the fix plan
  `docs/plans/<date>-usability-fixes-front.md` (+ a kit plan in TedUI if needed) in the format of
  this file.
- **U9 — hallway test, owner.** After the client-flow fixes are merged: 3–5 people outside the team
  (at least one older person who rarely uses a phone, one who doesn't read Russian or English) book
  and then cancel on their own phone, no hints. Script from the `manual-test-plan` skill; what they
  stumbled on goes into `docs/usability/hallway.md` and back to U8's plan.
