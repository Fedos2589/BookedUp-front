# Design epic, part 3 — the rest — front — Implementation Plan

> **For the executor (Sonnet):** one task = one fresh session (`/clear` between tasks). Work inline,
> no subagents. Read only the files the task names, this repo's AGENTS.md and the skill
> `.claude/skills/front-design/SKILL.md` (plus the skills a task names). If the task turns out bigger
> than described, stop and say so — it gets split, not pushed through. Tick the task's box when its
> check passes, commit, don't push.

**Status:** planned 2026-12-07.

**Spec:** [`2026-12-07-design-rest.md`](2026-12-07-design-rest.md) — items 1–7 (numbers below are
its). Kit side: `~/work/ted-ui/.claude/plans/2026-12-07-rest-kit.md` (K1–K3).

**Branches, each one PR reviewed by Opus on its own diff:**

- `design/rest-1` from `main` — **R1–R8**: calendar modals, groups, no-business, sign-up. Start now.
- `design/rest-2` from `main` after `rest-1` merged **and** kit K3 tagged — **R9–R10**.

The kit runs in parallel with `rest-1`.

## Global constraints

- Every new string: a key in **both** `src/locales/ru.json` and `en.json`.
- Kit components only, `className` for layout only; colours only `var(--color-*)`.
- Links are `Button` with `render={<Link … />}` or `href`; no raw `<a>` (except a whole-card link, as
  `src/booking/BookingCard.tsx` does).
- One component per file; shared pieces outside `src/pages/`, imported via `@/`.
- `/book` stays lazy: after a task that moves code out of `src/pages/book/`, `npm run build && npm run
check:chunks` passes.
- Each task's check also runs `npm run typecheck && npm run lint && npm test` — all green.
- Screenshots at 390×844 and 1440 for every visual task, attached to the PR (QA seed:
  `npm run qa -- seed` in BookedUp-back; `owner.qa@example.com` / `qa-pass-1234`; groups:
  `owner2.qa@example.com`, master «Олег Тренер»).
- Commit messages via `git commit -F - <<'EOF'`.

## Review focus

1. **Booking modal steps** (R2): «Перенести» and «Отменить запись» still lead to the move and cancel
   steps; a status change is still announced to a screen reader.
2. **`/book` chunks** (R1): `BookingCardLarge` moved out of `src/pages/book/` — the calendar must not
   drag `/book` code, nor `/book` cabinet code.
3. **Row menu focus** (R5, R6): after «Изменить» / «Даты» from the menu, closing the dialog returns
   focus to the «⋯» button (`returnFocus`, as in «Команда»).
4. **Time zone value** (R8): the form still sends the IANA id; the browser's zone is preselected.

---

## Branch `design/rest-1`

### - [x] R1: `BookingCardLarge` to a shared place (prep for item 1)

**Files:** move `src/pages/book/BookingCardLarge.tsx` + `.module.scss` → `src/booking/`; update its
users in `src/pages/book/` (`DoneStep.tsx`, `ManagedBooking.tsx`, others — grep).

- Pure move, no change of look or props.

**Check:** `npm test -- book`; `npm run build && npm run check:chunks`. Commit
`refactor(booking): BookingCardLarge is shared`.

### - [x] R2: the booking in the calendar (item 1)

**Files:** `src/pages/calendar/BookingModal.tsx`, `Calendar.module.scss`, a new
`src/booking/ClientLinkCard.tsx` (shared with the clients list), locales, `calendar.test.tsx`.

**Produces:** `ClientLinkCard({ clientId, name, phone })` — the whole-card link to the client (R4 uses it).

- Main view only (not the move / cancel steps). Top: `BookingCardLarge` (no `href`) with `day`/`time`
  as `/book`'s manage page builds them (business time zone), `who` = master, `status` = `Tag`
  (`STATUS_TONE`, `calendar.booking.status.*`). Drop the modal `subtitle` if the card says the same.
- `ClientLinkCard`: the clients list card's look (`src/pages/clients/ClientsList.tsx` — reuse its
  style, don't copy a second one if it can be shared), phone via `@/phone/formatPhone`.
- «Позвонить» (`calendar.booking.call`): `Button` small ghost, `href="tel:…"`, `RiPhoneLine`.
- «Перенести» ghost (scheme as the kit gives ghost), «Отменить запись» ghost red, as now.
- Keep a `role="status"` region that speaks when the status changes.
- Tests: the client card is a link to `/clients/<id>` with the name; «Позвонить» has `href` `tel:+7…`;
  the status `Tag` text shows; existing move/cancel tests pass.

**Check:** `npm test -- calendar`; screenshots of a booking. Commit
`feat(calendar): the booking as cards`.

### - [x] R3: «+ Новый клиент» under the field (item 2)

**Files:** the component that renders `calendar.picker.new` (grep; likely
`src/pages/calendar/BookingClientFields.tsx` or `ClientPicker.tsx`) and its styles.

- `Button variant="ghost"` small, `RiAddLine` + «Новый клиент», left-aligned right under «Клиент».
  Shared by the new booking and the session dialog — one change for both.

**Check:** `npm test -- calendar ClientPicker`; screenshots of «Новая запись». Commit
`style(calendar): new client under the field`.

### - [x] R4: the group session (item 3)

**Files:** `src/pages/calendar/SessionModal.tsx`, `Calendar.module.scss`, locales, `calendar.test.tsx`.

- One line for seats: `calendar.session.seats` with and without «пока никто не записан» (both locales).
- Each booked client — `ClientLinkCard` (R2) in the list; keep the list's `aria-label`.
- Tests: one seats line; a booked client is a link to their page.

**Check:** `npm test -- calendar`; screenshot of a Пилатес session with one client booked. Commit
`feat(calendar): session seats as cards`.

### - [x] R5: `RowMenu` shared (prep for item 5)

**Files:** move `src/pages/team/RowMenu.tsx` + `RowMenu.module.scss` to a shared folder (e.g.
`src/menu/`); update `src/pages/team/TeamList.tsx` / `TeamRow.tsx`.

- Pure move; the comment no longer says «team row» only.

**Check:** `npm test -- team`. Commit `refactor: RowMenu is shared`.

### - [x] R6: groups as cards with a menu (item 5)

**Files:** `src/pages/schedule/groups/GroupCard.tsx`, `Groups.tsx`, `Schedule.module.scss`,
`groups.test.tsx`.

- Card on `grey-100` (as the hours tab's «Отдельные даты» rows — reuse that class if it fits): title
  `t1` bold, the schedule line `t3 grey-500`, `RowMenu` on the right with «Изменить», «Даты»,
  «Удалить» (`danger`); the delete confirmation stays as is.
- Tests: query actions through the «⋯» menu (button by its `aria-label`, then the item).

**Check:** `npm test -- groups`; screenshots of «Группы» (owner2, Олег Тренер). Commit
`feat(schedule): groups as cards`.

### - [x] R7: one-off sessions and group dates the same way (item 5)

**Files:** `src/pages/schedule/groups/OneOffSessions.tsx`, `GroupDates.tsx`, `groups.test.tsx`.

- Same card + `RowMenu` as R6 for each one-off session and each date row (their ghost black buttons
  go into the menu). If `GroupDates` turns out a different kind of list (inside a dialog, one action),
  keep its single button as a small ghost — say so in the PR.

**Check:** `npm test -- groups`; screenshot with a one-off session added. Commit
`feat(schedule): one-off sessions as cards`.

### - [x] R8: no business, and sign-up time zones (items 6, 7)

**Files:** `src/pages/cabinet/NoBusiness.tsx` (+ styles), `src/app/SignOut.tsx` (reuse, don't copy);
`src/pages/signUp/SignUpPage.tsx`, `timeZones.ts`, `timeZones.test.ts`, `signUp.test.tsx`.

- `NoBusiness`: kit `EmptyState` (`RiBuilding2Line` or similar, `headingLevel={1}`, title and text as
  now, a «Выйти» button as its child — the same sign-out as the header's), centred vertically and
  horizontally (AGENTS.md full-screen rule; `AuthLayout.module.scss` is the pattern).
- Sign-up: the time-zone `Combobox` items show `zoneNameIn(zone, language)`; the value stays the id;
  filtering by the shown text (a city) works.
- Tests: no-business screen has an `h1` and a «Выйти» button; sign-up sends `timeZone` as an IANA id
  and an option reads in words.

**Check:** `npm test -- signUp roles`; screenshots of both. Commit
`feat: no-business screen and readable time zones`. **After R8:** push `design/rest-1`, open the PR.

---

## Branch `design/rest-2` — after kit K3

### - [x] R9: bump the kit

**Files:** `package.json`, `package-lock.json`. Skill `front-vite-ted-ui`.

- `npm install github:Fedos2589/TedUI#v0.14.0`; read the kit's changelog / `usage.md` diff.

**Check:** `npm run build && npm run test:e2e`; screenshot of the client dialog — unchecked radio
has a border. Commit `chore: ted-ui 0.14.0`.

### - [ ] R10: the client dialog (item 4)

**Files:** `src/pages/clients/ClientDialog.tsx`, `src/pages/calendar/NewClientFields.tsx`, their
styles.

- `PhoneNumberField colorScheme="white"` in both; «Кто это» label lined up with the field labels
  (find the 4px: the `RadioGroup` label or a local margin).

**Check:** `npm test -- client calendar`; screenshots of «Новый клиент» (clients page and calendar).
Commit `style(clients): white phone field`. **After R10:** push `design/rest-2`, open the PR.
