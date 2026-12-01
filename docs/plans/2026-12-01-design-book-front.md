# Design epic, part 1 — `/book` — front — Implementation Plan

> **For the executor (Sonnet):** one task = one fresh session (`/clear` between tasks). Work inline,
> no subagents. Read only the files the task names, this repo's AGENTS.md and the skill
> `.claude/skills/front-design/SKILL.md`. If the task turns out bigger than described, stop and say
> so — it gets split, not pushed through. Tick the task's box when its check passes, commit, don't push.

**Status:** planned 2026-12-01; F7 (kit `v0.9.0`) done early on `design/book-1`, at the owner's request (PR #74).

**Spec:** [`2026-12-01-design-book.md`](2026-12-01-design-book.md) — decisions 1–13 (numbers below
are its items). Kit side: `~/work/ted-ui/.claude/plans/2026-12-01-book-kit.md` (K1–K5).

**Two branches, two PRs, each reviewed by Opus on its own diff:**

- `design/book-1` from `main` — **F1–F6**, no new kit. Can start now.
- `design/book-2` from `main` after `design/book-1` merged **and** the kit's K5 (release `v0.9.0`)
  is tagged — **F7–F10**.

## Global constraints

- Every new string: a key in **both** `src/locales/ru.json` and `en.json`.
- Everything on `/book` stays lazy (`npm run check:chunks` after `npm run build` passes).
- Domain pieces (cards, rows) are app components built from kit parts and tokens; colours only
  `var(--color-*)`; `className` on kit components for layout only (kit `usage.md`).
- One component per file; page parts next to the page in `src/pages/book/`.
- Commit messages via `git commit -F - <<'EOF'`.
- Each task's check also runs `npm run typecheck && npm run lint && npm test` — all green.

## Review focus

1. A client with a **pending/expired Telegram session** on the contacts step still reaches «Book»
   (F3/F9 restyle `ContactsStep`/`ConfirmPhone`; the existing `confirmPhone.test.tsx` must pass
   unchanged in behaviour).
2. **Clipboard API missing** (plain HTTP on a LAN phone) on the done screen: the link must still be
   reachable — F4 shows it in a read-only field when copying fails (as `CopyLink` does today).
3. **Business with one master / with only group masters / with «any» not offered**: the merged step
   (F8) picks a sensible default and never shows an empty `Combobox`.
4. **Old addresses**: `/book/$slug?staff=<id>&day=…` and `/book/$slug` (no `staff`) both open the
   merged step with the right master (F8).
5. **Centred screen and the keyboard** (F10): on the contacts step with the keyboard open the form
   is not pushed off-screen; `ActionBar` still sits above the keyboard (`npm run test:pwa`).

---

## Branch `design/book-1` — no new kit

### - [x] F1: headings and the step focus (item 8)

**Files:** `src/pages/book/BookingPage.tsx`, `ManagePage.tsx`, `MyBookingPage.tsx`, the step
components that render the step heading (`MastersStep.tsx`, `TimeStep.tsx`, `ContactsStep.tsx`,
`DoneStep.tsx`), `src/styles/global.scss`, tests in `src/pages/book/booking.test.tsx`.

- Business name: still the `<h1>`, now `variant="t2" color="grey-500"`. Step heading: still `<h2>`,
  now `variant="h3"`. Same on `ManagePage`/`MyBookingPage` (their name `h1` → `t2 grey-500`).
- `global.scss`: a heading focused by code draws no ring —
  `:is(h1, h2, h3)[tabindex='-1']:focus { outline: none; }` with a comment (focus is for screen
  readers, `useStepHeading`).
- Test (`booking.test.tsx`): after opening `/book/<slug>` the step heading `<h2>` has focus
  (`toHaveFocus()`) — semantics unchanged, keep any existing assertion.

**Check:** `npm test -- booking` passes; on `npm run dev`, `/book/<slug>` shows no blue box around
the step heading. Commit `style(book): the step is the heading, the business is context`.

### - [x] F2: the time zone line (item 10)

**Files:** create `src/pages/book/zoneLabel.ts` + `zoneLabel.test.ts`; `TimeStep.tsx`; locales
(`booking.zoneNote`).

- `zoneLabel(timeZone: string, language: string, at: Date): { zone: string; offset: string }` —
  `zone` = `Intl` `timeZoneName: 'longGeneric'`, `offset` = `timeZoneName: 'shortOffset'` with
  `GMT` replaced by `UTC` (`GMT` alone → `UTC`).
- Tests (at `2026-01-15T12:00:00Z`): `('Europe/Moscow','ru')` →
  `{ zone: 'Москва, стандартное время', offset: 'UTC+3' }`; `('Europe/Berlin','en')` →
  `{ zone: 'Central European Time', offset: 'UTC+1' }`; `('UTC','en').offset` → `'UTC'`.
- `booking.zoneNote`: ru «Время указано по поясу: {{zone}} ({{offset}})», en «Times are in
  {{zone}} ({{offset}})». The condition (shown only when the browser's zone differs) stays.

**Check:** `npx vitest run src/pages/book/zoneLabel.test.ts` passes. Commit
`fix(book): name the time zone in words`.

### - [x] F3: booking cards, «Мои записи», the contacts summary (item 5)

**Files:** create `src/pages/book/BookingCard.tsx` + `BookingCard.module.scss` +
`bookingCard.test.tsx`; `src/dates.ts` + `src/dates.test.ts`; `MyBookings.tsx`, `ContactsStep.tsx`,
`BookingPage.module.scss` (drop `.myBooking`).

**Produces:**

- `weekdayDateIn(moment: Date, timeZone: string, language: string, weekday: 'short' | 'long'): string`
  in `src/dates.ts` — `Intl` `{ weekday, day: 'numeric', month: 'long' }` in `timeZone`. Tests:
  `2026-12-03T11:00:00Z`, `Europe/Moscow`: ru short → `'чт, 3 декабря'`, ru long →
  `'четверг, 3 декабря'`, en short → `'Thu, December 3'`.
- `BookingCard({ title, subtitle, href }: { title: string; subtitle?: string; href?: string })` —
  `grey-100` fill, no border, `radius-md`, padding `spacing-16`; `title` `Typography variant="h5"` (16/22, bold), `subtitle` `t3 grey-500`. With `href` the whole card is an `<a>` (plain anchor with the
  card's own class — it is a card, not a text link) and ends in `RiArrowRightSLine` (`aria-hidden`);
  without `href` a `<div>`, no chevron. Visible focus ring `2px solid var(--color-blue-300)`.

- `MyBookings`: each booking a `BookingCard` — title `weekdayDateIn(start,'short') · HH:mm`
  (`timeIn`), subtitle `title ?? staffName` (+ `, clientName` when `several`), `href` as today.
- `ContactsStep`: the grey «when · title · who» line → `BookingCard` without `href`; title
  `weekdayDateIn(start,'short') · start–end`, subtitle `[slot.title, who]` joined by `, `.
- Test `bookingCard.test.tsx`: with `href` → `getByRole('link', { name: /чт, 3 декабря/ })` has the
  `href`; without → no link.

**Check:** `npm test -- book` passes (update `myBooking`/`booking` assertions that looked for the
old text). Commit `feat(book): booking cards for «my bookings» and the summary`.

### - [x] F4: the done screen (item 7)

**Files:** create `src/pages/book/BookingCardLarge.tsx` + `.module.scss`, `ShareLink.tsx`; modify
`DoneStep.tsx`, locales; test in `booking.test.tsx`.

**Produces:** `BookingCardLarge({ day, time, who, status, footer, href })` —
`day: string` (`h4`), `time: string` (`h2`), `who?: string` (`t2 grey-500`), `status?: ReactNode`
(a kit `Tag`, top right), `footer?: ReactNode` (under a `grey-200` 1px divider), `href?: string`
(whole card an `<a>`, footer ends in «Открыть запись ›»). Same fill/radius/focus as `BookingCard`.

- `DoneStep`: `FeaturedIcon` (kit, green, `RiCheckLine`, `aria-hidden`) + the `h2` «Вы записаны»;
  `BookingCardLarge` with `day = weekdayDateIn(start,'long')`, `time = start–end`,
  `who = title ?? staffName`, footer `booking.bookedOn` (`t3`), `href = manageLink`. The business
  name line goes. Text `booking.saveLink` → ru «По ссылке можно перенести или отменить запись.»,
  en «Use the link to move or cancel the booking.»
- `ShareLink({ url }: { url: string })`: «Скопировать ссылку» (`Button` outline) — on success its
  label is «Скопировано» with `RiCheckLine` for 2 s (no toast: `/book` has no `ToastProvider` and
  stays light — designer's call, replaces the spec's toast); on failure the URL appears in a
  read-only `Input` to copy by hand (as `CopyLink` today). «Поделиться» (`Button` outline,
  `navigator.share({ url })`) only when `navigator.share` exists. `CopyLink` stays for the cabinet.
- Tests: done screen has `link` with name containing «Открыть запись» and `href` = manage link; no
  `textbox` with the URL until copy fails; clipboard rejecting → the read-only field with the URL.

**Check:** `npm test -- booking` passes. Commit `feat(book): the done screen — a booking card and
copy/share`.

### - [x] F5: manage and «my booking» pages (item 11)

**Files:** `ManagePage.tsx`, `MyBookingPage.tsx`, `CancelBooking.tsx`; tests `manage.test.tsx`,
`myBooking.test.tsx`.

**Consumes:** `BookingCardLarge` (F4).

- The «when · who» line and the status line → `BookingCardLarge` (no `href`): `day` =
  `weekdayDateIn(start,'long')`, `time` = start–end, `who`, `status` = kit `Tag` with
  `booking.manageStatus.*`. «Изменить время» `Button` blue `fullWidth`; `CancelBooking`'s opening
  button → `variant="ghost" colorScheme="red" fullWidth`, its confirm step unchanged.
- The pages' main `h1` «Ваша запись» (`booking.manageTitle`) already exists (review of #74); the business name above it is `t2 grey-500`.
- Tests: the status is visible inside the card; «Отменить запись» still opens the confirmation.

**Check:** `npm test -- manage myBooking`. Commit `style(book): the manage page is a booking card`.

### - [ ] F6: reminder rows (item 12)

**Files:** `src/notify/ChannelRow.tsx` + `ChannelRow.module.scss`; `src/pages/book/notify/NotifyMe.tsx`,
`PushRow.tsx`, `EmailRow.tsx`; `src/pages/notifications/TelegramRow.tsx`, `PushRow.tsx`; locales
(`notify.turnOn`); tests `notifyMe.test.tsx` and the cabinet's notifications tests.

- `ChannelRow` gains `icon: ReactNode` (Remix, `aria-hidden`: `RiTelegramLine`, `RiWhatsappLine`,
  `RiNotification3Line`, `RiMailLine`). One row: icon, label (`t2`, grows), right side — off:
  `Button size="small" variant="solid" colorScheme="outline"` «Включить» / «Turn on» with
  `aria-label` «Включить <label>»; on: «Включено» (`t3 grey-500`) + ghost «Выключить». `note` and
  `children` under the row, full width. Rows separated by a `grey-200` 1px line. The cabinet's
  notifications page gets the same row.
- Tests: queries that looked for a button named by the channel → «Включить Telegram» etc.;
  behaviour unchanged.

**Check:** `npm test`. Commit `style(notify): channel rows with a turn-on button`.

**After F6:** push `design/book-1`, open the PR (Opus review on the branch diff).

---

## Branch `design/book-2` — after kit `v0.9.0`

### - [x] F7: bump the kit to v0.9.0

**Files:** `package.json`, `package-lock.json`. Follow the skill `front-vite-ted-ui` (and the kit's
release skill, part «BookedUp-front»).

- `npm install github:Fedos2589/TedUI#v0.9.0`. Input borders, outline buttons and `SlotPicker`
  colours change by themselves (K1) — nothing to do in the app.

**Check:** `npm run typecheck && npm test && npm run build && npm run check:chunks && npm run test:e2e`.
Commit `chore(deps): ted-ui v0.9.0`.

### - [ ] F8: one step «Когда и к кому» (items 3, 4)

**Files:** `BookingPage.tsx`, `TimeStep.tsx`, create `MasterField.tsx` and `defaultStaff.ts` +
`defaultStaff.test.ts`; delete `MastersStep.tsx`; `MyBookings.tsx` placement; locales
(`booking.chooseTime` → «Когда и к кому» / «When and with whom», new `booking.master` «Мастер» /
«Master», `booking.noFreeTime` → «Нет свободного времени на 2 недели» / «No free time in the next 2
weeks»); tests `booking.test.tsx`, `e2e/book.spec.ts`.

**Consumes:** kit `Combobox` `isItemDisabled` (K2).

- `defaultStaff(masters, slots): string | undefined` — `ANY_MASTER` if `anyMasterOffered`, else the
  first master with a non-full slot, else the first master. Tests: two hours masters with time →
  `ANY_MASTER`; only group masters, second has time → second's id; nobody has time → first's id.
- `BookingPage`: `staff = knownStaff(search.staff) ?? defaultStaff(...)`; there is no master step —
  the merged step renders whenever there is no `contacts`/`done`. Back from contacts returns to it.
- `TimeStep` top to bottom: heading, `MyBookings`, `MasterField` (only when
  `business.masters.length > 1`), `SlotPicker`, zone note, `ActionBar`.
- `MasterField({ business, slots, staff, onChange })`: `Combobox` labelled «Мастер», options
  `[ANY_MASTER if offered, ...masters]`, `itemToStringLabel` («Любой свободный мастер» / name),
  `isItemDisabled` = master with no free slot, `renderItem` adds `booking.noFreeTime` (`t4
grey-500`) under a disabled one. Changing it navigates `{ staff }` (`replace: true`), clearing
  `day`/`slot`.
- Tests: `/book/<slug>` opens with heading «Когда и к кому» and «Любой свободный мастер» chosen; a
  master without time is listed and `aria-disabled`; choosing Anna shows only her times;
  `/book/<slug>?staff=<boris>` opens with Boris chosen. `e2e/book.spec.ts`: drop the master-step
  click, pick the master via the field.

**Check:** `npm test && npm run test:e2e`. Commit `feat(book): master and time on one step`.

### - [ ] F9: links as kit buttons (item 6)

**Files:** `ConfirmPhone.tsx` + `ConfirmPhone.module.scss`, `MyBookingPage.tsx` («К записи»),
`src/pages/book/notify/NotifyMe.tsx` (Telegram link); test `confirmPhone.test.tsx`.

**Consumes:** kit `Button` `href` (K3).

- `ConfirmPhone`: the code as `Typography variant="h2"` with `booking.confirm.code` reworded to the
  hint under it — ru «бот попросит сверить этот код», en «the bot will ask you to check this code»;
  «Ждём подтверждения…» with a kit `Spinner` next to it, `role="status"`; «Открыть Telegram» →
  `Button href target="_blank" rel="noopener noreferrer" colorScheme="blue" size="large" fullWidth`
  inside the step's `ActionBar` (it replaces the «Confirm» button there).
- «К записи» and the reminders' Telegram link → `Button href variant="ghost" colorScheme="blue"`.
- `ConfirmPhone`'s screen (`MyBookingPage` with no session) has no `h3` heading yet: add one («Подтвердите телефон») and make the business name `t2 grey-500` `p` there, as on the manage page.
- Test: `getByRole('link', { name: 'Открыть Telegram' })` has the bot `href` (as today).

**Check:** `npm test -- confirmPhone notifyMe myBooking`; `grep -rn "<a " src/pages/book` lists only
the two cards. Commit `feat(book): links are kit buttons`.

### - [ ] F10: the steps centred vertically (item 1)

**Files:** `BookingPage.module.scss` (and `ManagePage`/`MyBookingPage` if they use `.page`),
`TimeStep.tsx`; e2e `e2e/mobile.spec.ts` or `book.spec.ts`.

**Consumes:** kit `SlotPicker` `keepHeight?: boolean` (K4).

- `.page`: `flex: 1; display: flex; flex-direction: column; justify-content: center` — the pattern
  of `src/pages/auth/AuthLayout.module.scss` (taller than the screen → grows from the top).
- `TimeStep` passes `keepHeight` to `SlotPicker`.
- e2e at 390×844: on the merged step, the day strip's `boundingBox().y` is the same before and after
  choosing a day with fewer times; the step heading is below the header and above the middle.

**Check:** `npm run test:e2e && npm run test:pwa`. Commit `style(book): steps centred on the screen`.

**After F10:** push `design/book-2`, open the PR.
