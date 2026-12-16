# Usability epic, part 2 — fixes — front — Implementation Plan

> **For the executor (Sonnet):** one task = one fresh session (`/clear` between tasks). Work inline,
> no subagents. Read only the files the task names, this repo's AGENTS.md and the skills a task names.
> If the task turns out bigger than described, stop and say so — it gets split, not pushed through.
> Tick the task's box when its check passes, commit, don't push.

**Status:** planned 2026-12-15 (U8 of the walkthrough).

**Epic:** [`2026-12-01-usability-epic.md`](2026-12-01-usability-epic.md). **Findings:** `docs/usability/*.md`
(ids below are `<file>:<NN.N>`, e.g. `book:03.1`). **Kit side:** `~/work/ted-ui/docs/plans/2026-12-15-usability-fixes-kit.md`
(K1–K3); task X1 here bumps the kit after them.

## Triage decisions

- **Order = severity × audience.** Part A (client: book, move, cancel) goes first and alone — the hallway
  test U9 starts when A is merged. Then B (a new owner or master gets to «clients can book»), C (daily work),
  D (sign-in and small things). Inside a part, blockers first.
- **Already fixed, not repeated here:** `book:00.1` (F0, merged); `onboarding:03.1`, `team:06.1`, `daily:06.1` —
  the cabinet in English after a Russian sign-up (F1, branch `fix/signup-locale`, merge it before part B).
- **Touch targets under 44 px** (seen in every flow: the eye of a password, sheet crosses, switches, 32 px
  buttons, chips, tabs, «…») are **one kit change** (K1): an invisible hit area of 44 on touch screens, the look
  unchanged. No app task enlarges a kit control by a class.
- **Feedback after an action** (`manage:02.3, 06.2`, `onboarding:06.3, 07.4`, `first-booking:07.4, 10.2`,
  `daily:07.2`): the app has no `ToastProvider`. A1 adds it once (`src/app/App.tsx`, see usage.md); every task
  below that says «toast» uses `toast()` from `ted-ui/Toast/Toast` with a text key of its own.
- **«Cancel» words.** A `ConfirmDialog` whose action cancels something never keeps the kit's default
  «Отмена» for the other button: it is «Не отменять» / «Keep it» (the calendar already says «Оставить»).
- **Ways on from every end screen.** A client screen that ends a path (cancelled, dead link, no time, booking
  off) shows the business's contacts (`ContactLinks`, they exist since `2026-12-14-business-contacts-front.md`)
  and/or a link to `/book/$businessSlug`.
- **«Is the business ready» (B1)** is read from what a client sees: the public slots of the business's own
  page over the booking window (the query `/book` already makes) — no back change. Masters from the staff list.
- **Reclassified from the walkthrough's guess:** `team:04.3/04.6` (copy / share the link) and
  `first-booking:02.1/05.2` (a sheet over a sheet) are **app** — the app stacks the modals and builds the field.
- **Checked by a person before any change (V1):** `first-booking:01.1/04.3` (AM/PM in `TimePicker` — native
  `<input type="time">` follows the browser's UI language, a headless English Chromium would show AM/PM
  whatever the page) and `daily:02.2` (the «День / Неделя» tab may be a shot mid-animation).
- **Not planned** (needs the back, or a product decision, or minor with no cheap fix): see «Backlog» at the end.

## Global constraints

- Every text through `useTranslation()`, both `en.json` and `ru.json`. Plain words: no «слот», «токен»,
  «статус», «без входа».
- Test first for every behaviour change (`fakeApi`, `renderApp`); a pure text change needs no new test, but the
  existing tests that match the old text are updated in the same commit.
- Kit components only (`usage.md`); layout classes only. A missing look is a kit task, not an override.
- Branches: part A `usability/fixes-client`, B `usability/fixes-setup`, C `usability/fixes-daily`,
  D `usability/fixes-small` — each from `main`, one PR each, reviewed by Opus on its own diff.
- Commit messages via `git commit -F - <<'EOF'`.

---

## Part A — client (before U9)

### - [ ] V1: two findings that may be the tool (owner, manual, 10 min)

On a real phone with Russian as the phone's language: `/schedule` — is a time field `09:00` or `09:00 AM`?
On a desk Chrome: `/calendar` → «Неделя» — does the chip move to «Неделя»? Write the answer under this task.
AM/PM real → kit task K4 (a 24-hour `TimePicker`, planned then); tab real → a kit bug for `TabsRounded`.
**Check:** both answers written here.

### - [x] A1: the cancel question reads the right way round; toasts available

`manage:05.1` (blocks), `first-booking:05.3`.

**Files:** `src/app/App.tsx` (`ToastProvider` once), `src/pages/book/CancelBooking.tsx`,
`src/pages/schedule/groups/CancelDateDialog.tsx`, `src/pages/book/manage.test.tsx`, locales.

- `CancelBooking`: `cancelLabel` «Не отменять» / «Keep it»; the question repeats what is cancelled —
  «Отменить запись на пт, 19 декабря, 15:00?» (day and time through `dateTimeIn`, business zone).
- `CancelDateDialog`: its close button is «Не отменять» too; its action «Отменить занятие» stays.
- Test first: the dialog has «Не отменять» and «Да, отменить» and the booking's day and time.

**Check:** `npm test`. Commit `fix(book): the cancel question says what it cancels`.

### - [x] A2: after a move or a cancel the page says so and leads on

`manage:06.1` (blocks), `06.2`, `02.3`.

**Files:** `src/pages/book/ManagedBooking.tsx`, `src/pages/book/MoveBooking.tsx`, `manage.test.tsx`,
`myBooking.test.tsx`, locales. Read: skill `front-design`.

- Cancelled booking: under the card a line «Запись отменена. Мастер получит уведомление.» only if the back
  notifies the staff on a client's cancel (check `public-booking.service.ts` in BookedUp-back; if not, just
  «Запись отменена.») and a solid `Button render={<Link to="/book/$businessSlug" />}` «Записаться снова».
- After a successful move: `toast` «Запись перенесена на …» (new day and time), focus back on the heading.
- Test first: cancel → «Записаться снова» links to `/book/<slug>`; move → the toast text with the new time.

**Check:** `npm test`. Commit `fix(book): a cancel and a move say they worked`.

### - [x] A3: the booking's own page — plain status, a way back, the business's contacts

`manage:01.1, 01.4, 04.1, 03.2`.

**Files:** `src/pages/book/ManagedBooking.tsx`, `src/pages/book/MyBookingPage.tsx`,
`src/pages/book/MyBookings.tsx`, `src/pages/book/ContactLinks.tsx` (reuse, don't change its look),
`manage.test.tsx`, `myBooking.test.tsx`, locales.

- The status tag for a fresh booking reads «Вы записаны» / «Booked», not «Создана»; other statuses keep theirs.
- `ContactLinks` of the business under the card (only when the business has a phone or a Telegram).
- `/my/$bookingId`: a ghost `Button` «Все мои записи» back to `/book/$businessSlug`.
- «Мои записи» on the booking page: each card carries the same status tag, so it reads «already booked».
- Test first: the three visible changes.

**Check:** `npm test`. Commit `fix(book): the booking page says it is booked and how to reach the business`.

### - [x] A4: dead links say why and where to go

`manage:07.1` (blocks), `book:09.1`.

**Files:** `src/pages/book/ManagePage.tsx` (the 400/404 branch), `src/pages/book/NoSuchPage.tsx`,
`manage.test.tsx`, `booking.test.tsx`, locales.

- Dead manage link: «Эта ссылка не работает» + «Возможно, ссылка обрезалась при пересылке — откройте её
  целиком из сообщения. Или запишитесь заново:» + a solid button «Открыть страницу записи» to
  `/book/$businessSlug` (the slug is in the URL; if that page is unknown, `NoSuchPage` handles it).
- `NoSuchPage`: one line of likely reasons («Проверьте адрес — в нём могла быть опечатка, — или попросите у
  бизнеса новую ссылку»). No button: there is no business to go to.

**Check:** `npm test`. Commit `fix(book): dead links say why and where to go`.

### - [x] A5: the contacts step says why the phone is needed and offers a way without Telegram

`book:03.1, 03.2` (blocks), `03.3`.

**Files:** `src/pages/book/ContactsStep.tsx`, `src/pages/book/ContactsPhone.tsx`, `booking.test.tsx`, locales.
Read: skill `front-pwa` (ActionBar).

- Above the main button, before the phone is confirmed: «Чтобы записать вас, нужен ваш телефон. Подтвердите
  его в Telegram — это один раз, затем нажмёте «Записаться».»
- Under it, when the business has a phone or Telegram: «Нет Telegram? Позвоните:» + `ContactLinks`.
- `ActionBar row flush`: ghost «Назад» to the time step (same as the system back, time kept) + the main button.
- Test first: the hint, the contacts line (business with a phone), «Назад» returns with the time selected.

**Check:** `npm test`; at 390 px no horizontal scroll (`npm run test:e2e` if the step's layout changed).
Commit `fix(book): the contacts step says why it asks for a phone`.

### - [x] A6: waiting for Telegram — steps, the code explained, a way back, nothing jumps

`book:04.1, 04.2` (blocks), `04.3, 04.4, 04.5`, `manage:08.1, 08.2`.

**Files:** `src/pages/book/ConfirmPhone.tsx`, `src/pages/book/ContactsStep.tsx` (where it is placed),
`src/pages/book/MyBookingPage.tsx` (the guest's reason line), `confirmPhone.test.tsx`, `myBooking.test.tsx`,
locales.

- Numbered steps above the button: «1. Откройте Telegram. 2. Нажмите «Старт». 3. Поделитесь контактом.
  Эта страница продолжит сама.»
- The code: «Бот покажет этот же код — проверьте, что они совпадают.» (no «сверить»); «Код действует 10 минут»
  (the back's real lifetime — read it from the response if present, else from the back's constant).
- A ghost «Отмена» that stops waiting and returns to the form with what was typed.
- The block replaces the form's lower part instead of being inserted between fields: the main button stays where
  the finger is (`book:04.3`).
- `MyBookingPage` as a guest: a line «Подтвердите телефон, чтобы увидеть свою запись» above the steps; the code
  is requested on the tap of «Открыть Telegram», not on opening (`manage:08.1`) — if the back's flow needs the
  code before the link, stop and say so.
- Test first: steps and code text visible; «Отмена» returns to the form, name kept.

**Check:** `npm test`. Commit `fix(book): waiting for Telegram says what to do and can be left`.

**Done, except** `manage:08.1` (code on the tap): the bot link comes in the same answer as the code, and the `href` must
be there before the tap (iOS blocks `window.open` after an answer), so the login still starts on opening. Needs a back
change (link without a login) — not done here.

### - [x] A7: the phone is confirmed — say it; «not my number» asks first

`book:05.1, 05.2`.

**Files:** `src/pages/book/ContactsPhone.tsx`, `booking.test.tsx`, locales.

- A confirmed phone shows `RiCheckLine` (aria-hidden) + «Телефон подтверждён» next to the number, and the change
  is announced (`LiveRegion`).
- «Не ваш номер?» opens a `ConfirmDialog` («Выйти из этого номера? Подтверждать придётся заново»), not an
  immediate sign-out.

**Check:** `npm test`. Commit `fix(book): a confirmed phone says so`.

### - [x] A8: the times of «any master» are not doubled; seats in plain words

`book:01.2, 01.3, 07.3` (text part).

**Files:** `src/pages/book/slotsForPicker.ts`, `slotsForPicker.test.ts`, the code that books with «any
master» (find from `BookingPage.tsx`), locales.

- With «Любой свободный мастер» one button per start time; the booking goes to the first master free then
  (the done screen names them, `book:06.2` says that is fine). Check what the back's book call needs for «any»
  before choosing; if the back picks the master itself, send what it expects.
- A class's hint: «Футбол дети · 12 мест» (free seats only, plural through i18next), not «свободно 12 из 12».
- Test first in `slotsForPicker.test.ts`: two masters free at 14:00 → one 14:00.

**Check:** `npm test`. Commit `fix(book): one time per start for any master`.

**Review of #112:** merging by start alone books only the shortest slot's master (the back needs the exact start and
end), so the front merges identical start+end again. If masters of one business have slots of different length, one
button per start needs a back change: «any» searched by start, the end taken from the chosen master's slot.

### - [x] A9: a business of classes opens on all its classes

`book:07.2` (blocks), `07.1`.

**Files:** `src/pages/book/defaultStaff.ts`, `src/pages/book/anyMasterOffered.ts`,
`src/pages/book/MasterField.tsx`, `src/pages/book/TimeStep.tsx` (title only), `defaultStaff.test.ts`,
`booking.test.tsx`, locales.

- When every master offered is a group master and there are two or more: the field offers «Все занятия» first
  and the page opens on it — every class of every master, the master's name in the hint.
- Heading: «Выберите занятие» / «Pick a class» when only group masters are offered, «Когда и к кому» otherwise;
  the field's label «Тренер» stays «Мастер» — no new word for staff.
- Test first: `fitness-b`-like fake (two group masters) opens with both masters' classes.

**Check:** `npm test`. Commit `fix(book): a business of classes shows all classes`.

### - [x] A10: the done screen — one clear way on, the business's contacts

`book:06.1, 06.3, 06.5, 06.2` (contacts part), `10.1` (contacts part).

**Files:** `src/pages/book/DoneStep.tsx`, `src/pages/book/TimeStep.tsx` (the no-free-time state),
`booking.test.tsx`, locales.

- «Открыть запись» becomes a full-width secondary `Button` with the hint «Здесь можно перенести или отменить»;
  «Скопировать ссылку» stays ghost under it.
- `ContactLinks` of the business at the end of the screen.
- «Запись на номер +7 999 406 75 67»: the number in a `white-space: nowrap` span.
- No free time in the whole window: the days' note + «Позвоните, чтобы записаться:» + `ContactLinks`.

**Check:** `npm test`. Commit `fix(book): the done screen leads on`.

### - [x] X1: bump TedUI after K1–K3

**Files:** `package.json`, `package-lock.json`, `.prettierrc` if the kit's changed. Read: skill
`front-vite-ted-ui`.

- Install the new tag; fix what typecheck finds. No new overrides.

**Check:** `npm run typecheck && npm test && npm run build && npm run check:chunks && npm run test:e2e`; on the
phone, a sheet's cross and a booking's reminder switch take a tap at their edge. Commit `chore: TedUI vX.Y.Z`.

---

## Part B — a new owner or master gets to «clients can book» (needs F1 merged)

### - [x] B1: Today shows what is left before clients can book

`onboarding:03.2, 03.3, 08.3` (blocks), `daily:01.4, 06.2`, `auth:03.1`, `team:06.2`.

**Files:** new `src/pages/today/SetupSteps.tsx`, new `src/pages/today/useSetupState.ts`,
`src/pages/today/TodayPage.tsx`, `today.test.tsx`, locales. Read: skills `front-cabinet`, `front-design`.

- Owner/admin, while the business has no free time in the booking window (the public slots query of its own
  slug): a numbered list instead of the «Поделиться ссылкой» button — 1. «Добавьте мастера (можно себя)» → `/team`; 2. «Включите рабочие дни» → `/schedule`; 3. «Укажите телефон для клиентов» → `/settings` (optional, marked so); 4. «Отправьте ссылку клиентам» — enabled when 1–2 are done. Each done step has a tick. The list goes when
  the business has free time; «Поделиться ссылкой» returns.
- Master (no admin rights) whose own hours are empty: one card «Клиенты не смогут записаться, пока вы не
  включите рабочие дни» → `/schedule`.
- Test first: new business (no staff) → step 1 open; staff but no slots → step 2; slots → no list.

**Check:** `npm test`. Commit `feat(today): the steps left before clients can book`.

### - [x] B2: «Я тоже мастер» is the step, not a footnote; adding a master leads to hours

`onboarding:05.1, 06.1` (blocks), `06.3`, `team:03.1`.

**Files:** `src/pages/team/TeamRow.tsx`, `src/pages/team/AddMasterDialog.tsx`,
`src/pages/schedule/SchedulePage.tsx` (the empty state), `team.test.tsx`, `schedule.test.tsx`, locales.

- Owner's row without a master: a solid `Button` «Принимать клиентов самому», the grey line becomes «Пока вы
  не мастер — клиенты не могут записаться к вам».
- After becoming a master or adding one: `toast` «Готово. Теперь включите рабочие дни» with a link-button to
  `/schedule?staff=<id>` (if the search param exists; else plain `/schedule`).
- `/schedule` empty: «Team page» becomes a `Button render={<Link to="/team" />}` «Добавить мастера».

**Check:** `npm test`. Commit `fix(team): becoming a master is a clear step`.

### - [x] B3: weekly hours — fill Mon–Fri in one tap, say what saving did

`onboarding:07.1, 07.4`, `first-booking:01.3`.

**Files:** `src/pages/schedule/hours/WeekForm.tsx`, `src/pages/schedule/hours/weekModel.ts`,
`weekModel.test.ts`, `schedule.test.tsx`, locales.

- When every day is off: a secondary button «Пн–Пт, 9:00–18:00» that fills the form (not saved; the person
  presses «Сохранить»). Pure helper in `weekModel.ts`, tested.
- After save: `toast` «Часы сохранены».
- The form's «Отменить» → «Сбросить изменения».

**Check:** `npm test`. Commit `feat(schedule): fill the working week in one tap`.

### - [x] B4: schedule words — the step and the mode explained

`onboarding:07.2, 07.3, 06.2`, `first-booking:01.2, 03.3`.

**Files:** `src/pages/schedule/hours/SlotStep.tsx`, `src/pages/schedule/ModeSwitch.tsx`, locales,
`schedule.test.tsx` (texts only).

- Step hint: «Как часто можно начать запись: 9:00, 9:30, 10:00…» (the example built from the chosen step).
- Mode: «Индивидуально — один клиент на время (стрижка, массаж)» / «Группы — занятия по расписанию с местами
  (йога, футбол)». Switching asks first (`ConfirmDialog`: «Клиенты будут записываться по-другому…»), only if
  the master has hours or groups.

**Check:** `npm test`. Commit `fix(schedule): the step and the mode in plain words`.

### - [x] B5: cancelling one lesson is found where one looks for it

`first-booking:03.2, 05.1` (blocks), `03.1`, `05.4`, `02.1, 05.2` (sheet over sheet).

**Files:** `src/pages/schedule/groups/GroupCard.tsx`, `src/pages/schedule/groups/GroupDates.tsx`,
`src/pages/schedule/groups/CancelDateDialog.tsx`, `src/pages/schedule/groups/groupText.ts`, `groups.test.tsx`,
locales.

- The group's menu: «Отменить занятие…» as its own item (opens the cancel form directly); «Даты» renamed
  «Отменённые занятия».
- The cancel form replaces the dates sheet's content instead of opening a second `Modal`.
- The date field shows the weekday next to the date; days the group does not meet are refused before the tap if
  the picker allows it (`DatePicker` disabled dates), else the answer names the group's days.
- `groupText`: all seven days → «каждый день»; seats with plural («1 место», «5 мест»).

**Check:** `npm test`. Commit `fix(groups): cancelling one lesson is one menu item`.

### - [x] B6: team words — no «без входа», what an admin can do, the one-time link

`team:01.1, 02.1, 02.2, 04.1, 04.4, 01.4` (slows), `04.3, 04.6`.

**Files:** `src/pages/team/TeamRow.tsx`, `src/pages/team/AddToTeamDialog.tsx`, `src/pages/team/InviteDialog.tsx`,
`team.test.tsx`, locales.

- «Без входа» → «Без аккаунта»; the two choices: title «Пригласить человека» + hint «Ему нужен свой аккаунт» /
  «Добавить мастера без аккаунта» + hint «Записываете к нему клиентов сами» (title and hint as two `Typography`).
- Roles: one line under each radio — admin «Всё, кроме удаления бизнеса и команды» (check the back's role
  guards and write what is true), master «Свои записи и своё расписание».
- After «Создать ссылку»: «Отправить» (Web Share API when `navigator.share` exists) and «Скопировать ссылку» as
  text buttons; «Готово» before a copy or share asks «Ссылка больше не покажется. Закрыть?».
- An invitation row: hint «Ссылку потеряли? Отзовите и создайте новую».

**Check:** `npm test`. Commit `fix(team): plain words for inviting`.

---

## Part C — daily work

### - [x] C1: a client's card books this client

> Split in two: the history links (`04.4`) went in a second commit — `/calendar?date=…&staffId=…&booking=…` opens
> the booking's dialog.

`daily:04.1` (blocks), `04.4, 04.2`.

**Files:** `src/pages/clients/ClientCard.tsx`, `src/pages/clients/ClientHistory.tsx`,
`src/pages/calendar/NewBookingModal.tsx` (accept a preset client), `client.test.tsx`, locales.

- A solid «Записать» on the card opens «Новая запись» with this client chosen (today, first free time).
- History rows link to the booking (`/calendar?date=…&booking=…` or what the calendar search supports; if
  nothing opens a booking by URL, stop and say so).
- Under «Визиты»: «Считаются записи, отмеченные «Состоялась»».

**Check:** `npm test`. Commit `feat(clients): book a client from their card`.

### - [x] C2: the booking card — move is a button, the status is clear, a cancel leaves a trace

`first-booking:08.1, 08.2, 08.3, 10.1, 10.2, 10.3, 07.4, 07.1`.

**Files:** `src/pages/calendar/BookingModal.tsx`, `src/pages/calendar/NewBookingModal.tsx`,
`src/pages/calendar/statusMoves.ts`, `calendar.test.tsx`, locales.

- «Перенести» a secondary `Button`, «Отменить запись» ghost red on its own row, apart from it.
- «Подтвердить» → «Клиент подтвердил» (what the owner is marking), the status tag «Записан» stays.
- Cancel dialog: one line on what the client gets — only what the back really sends (check its notifications
  on a staff cancel); after cancel `toast` «Запись отменена» with the same line.
- After «Записать»: `toast` «Запись создана». «Записать» disabled → hint «Выберите клиента».
- Not in this task: showing cancelled bookings in the grid (backlog).

**Check:** `npm test`. Commit `fix(calendar): the booking card's actions are clear`.

### - [x] C3: Today puts what is next first; the week shows it scrolls; an empty column says why

> **Split on execution:** C3a (Today: upcoming first, «Earlier (n)» folded, «Open» on the booking-link card) is
> done. **C3b** (calendar) done too: «Not working» under a
> master's column with no hours that day, the client's start time on a bar. **Not done:** the week on a phone cut
> at the edge — the column width (`flex: 1 0 120px`) is the kit's, an app class would override it; it is a kit
> task (K4: a narrower week column or a visible «more» edge).

`daily:01.1, 01.3, 02.1, 02.3`, `first-booking:06.2` (time on the bar).

**Files:** `src/pages/today/bookingsOfToday.ts`, `src/pages/today/TodayBookings.tsx`,
`src/business/BookingLinkCard.tsx`, `src/pages/calendar/CalendarGrid.tsx`, `src/pages/calendar/toColumns.ts`,
`bookingsOfToday.test.ts`, `today.test.tsx`, `calendar.test.tsx`, locales.

- Today: upcoming first; finished ones under a collapsed «Прошедшие (3)».
- `BookingLinkCard`: «Открыть» ghost button next to «Скопировать».
- A master with no hours that day: the column says «Не работает» instead of an empty grid.
- Week on the phone: the next day's column is cut at the edge so it reads «more» (layout only), if the grid's box
  allows; else stop and say so (kit).
- A bar's text: «15:00 Анна» — if the kit grid already names the time for screen readers, the visible time is
  still added (sighted users).

**Check:** `npm test`. Commit `fix(daily): what is next comes first`.

### - [x] C4: notifications page says what Telegram does and that a switch saved

`daily:07.1, 07.2, 07.4`.

**Files:** `src/pages/notifications/TelegramRow.tsx`, `src/pages/notifications/AllOnline.tsx`,
`src/pages/notifications/MyChannels.tsx`, `notifications.test.tsx`, locales.

- Telegram row hint: «Откроется бот — нажмите «Старт»».
- After a switch is saved: `toast` «Сохранено»; while saving the kit `Switch` `pending`.
- «Обо всех онлайн-записях бизнеса» hint: «Иначе — только о записях к вам, которые клиенты сделали сами».

**Check:** `npm test`. Commit `fix(notifications): switches say what they do`.

---

## Part D — sign-in and small things

### - [x] D1: sign-in, reset, invitation — fields marked, a way back, the next step named

`auth:02.1, 02.2, 05.1, 06.1, 06.2`, `onboarding:01.1`, `team:05.2, 07.1` (blocks), `07.2`.

**Files:** `src/pages/auth/SignInPage.tsx`, `src/pages/auth/ForgotPasswordPage.tsx`,
`src/pages/auth/ForgotPasswordSent.tsx`, `src/pages/signUp/SignUpPage.tsx`, `src/pages/invite/SignUpToJoin.tsx`,
`src/pages/invite/InvitationGone.tsx`, `signIn.test.tsx`, `forgotPassword.test.tsx`, `invite.test.tsx`, locales.

- Wrong password: `form.setError` on both fields (the message under the password) + «Забыли пароль?» as a ghost
  button right under the error.
- Forgot form: ghost «Назад ко входу».
- Sent: the main thing is the text «Откройте письмо от BookedUp на <адрес>» (address in bold); «Отправить ещё раз
  (60 с)» becomes ghost.
- Password fields: hint «Минимум 8 символов» (the schema's real minimum) under the field from the start.
- Used invitation: signed in → solid «Открыть кабинет»; guest → «Войти».

**Check:** `npm test`. Commit `fix(auth): errors and dead ends lead on`.

### - [x] D2: settings — what cannot be changed says so; the phone's country follows the zone

`onboarding:04.1, 04.3, 04.4, 02.1`.

**Files:** `src/pages/settings/SettingsPage.tsx`, `src/pages/settings/ContactsSettings.tsx`,
`src/pages/signUp/SignUpPage.tsx` (hint only), `settings.test.tsx`, `businessContacts.test.tsx`, locales.

- Name and zone: a hint «Изменить пока нельзя — напишите в поддержку» (or what is true).
- The phone field's starting country from the business's time zone (a small map of the zones of the kit's
  countries; unknown → the current default).
- Contacts hint: «Клиенты увидят их, если не смогут записаться онлайн или захотят позвонить».
- Sign-up step 2: the address line «Это адрес вашей страницы для клиентов. Потом его не изменить».

**Check:** `npm test`. Commit `fix(settings): say what can't be changed`.

### - [x] D3: ghost buttons and menu rows say what they do without the word (audit first)

Found at the walkthrough on a phone: a bare ghost word («Отменить день», «Вернуть») doesn't read as a
button. **Not «an icon on every button»** — first an audit, then icons only where it helps.

**Files:** none until the audit is written: the audit goes to `docs/usability/ghost-icons.md`.

- List every `variant="ghost"` button and every `RowMenu` / `Popover` row in `src/`
  (`grep -rn 'variant="ghost"' src`), with the screen it is on and what it does.
- For each: keep the word alone (a «Close», «Back», «Cancel» pair next to a main button — the position
  explains it), or add a Remix icon (an action that is the only thing in its place: «Отменить день»,
  «Вернуть», «Добавить …», «Позвонить»). Write the icon next to the verdict.
- `RowMenu` already has icons (`icon` is required in `RowMenuItem`): check the other popovers
  (`LanguageSelect`) against the same rule.
- One icon per meaning across the app (a trash for delete, a calendar for dates, …): put the choices in
  one table at the top of the audit.

**Check:** the audit exists and the owner has crossed out what they don't want. Then one task per screen group
goes here, each: icons added, `npm test`, a look at 390 px.

---

## Backlog — not planned now (with the reason)

- **Needs the back:** name taken from the Telegram contact (`book:03.4`); the business's address
  (`book:06.2`); cancelled bookings shown in the grid with «вернуть» (`first-booking:10.1`); editing the name and
  zone (`onboarding:04.1`); a «last visit» order and a count for clients (`daily:03.1, 03.3`); the master told
  why `/team` redirected (`daily:06.3`).
- **Product decision first:** confirm-before-move for the client (`manage:02.4`); preselect a time on move
  (`manage:02.2`); the grid around a move (`first-booking:09.1, 09.2`); new booking at a tapped time on touch
  (`first-booking:06.3`); defaults in the group form (`first-booking:04.1, 04.5`); the phone first in a new client
  (`first-booking:07.2`); a welcome for an invitee (`team:06.2, 06.3`); the owner's mark on their own booking
  page (`onboarding:08.1, 08.2`); the calendar's toolbar height on the phone (`first-booking:06.1`); the
  schedule page order on the phone (`first-booking:01.4`, `onboarding:07.6`); the time-off effect said before
  saving (`first-booking:02.4`).
- **Minor, folded into a later pass:** `book:01.1` (re-check after K2), `onboarding:02.2, 02.3, 04.2, 04.5`,
  `first-booking:02.2, 02.3, 04.4, 07.3`, `team:01.2, 01.3, 04.2, 04.5, 05.1, 05.4`, `daily:01.2, 03.2, 04.3, 05.2`,
  `auth:03.2, 04.1, 07.1, 09.1` (the language list is the app's `LanguageSelect`: `aria-current` + a tick),
  `manage:01.2` (red ghost «Отменить запись» reads as a label), `first-booking:09.3`, `daily:05.1` (the phone
  field's own formatting — a kit question for later).
- **Kit (in K1–K3):** every «under 44 px» row (incl. `book:02.2, 06.4`); `book:01.4, 01.5, 07.3, 10.2, 02.1`,
  `first-booking:04.2`.
- **U9** (hallway test) after part A is merged; what it finds goes to `docs/usability/hallway.md` and a plan
  of its own.
