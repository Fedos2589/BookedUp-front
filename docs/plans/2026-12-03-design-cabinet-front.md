# Design epic, part 2 — the cabinet and sign-in — front — Implementation Plan

> **For the executor (Sonnet):** one task = one fresh session (`/clear` between tasks). Work inline,
> no subagents. Read only the files the task names, this repo's AGENTS.md and the skill
> `.claude/skills/front-design/SKILL.md` (plus the skills a task names). If the task turns out bigger
> than described, stop and say so — it gets split, not pushed through. Tick the task's box when its
> check passes, commit, don't push.

**Status:** planned 2026-12-03.

**Spec:** [`2026-12-03-design-cabinet.md`](2026-12-03-design-cabinet.md) — items 1–14 (numbers below
are its). Kit side: `~/work/ted-ui/.claude/plans/2026-12-03-cabinet-kit.md` (K1–K5). Back side:
`~/work/BookedUp-back/docs/superpowers/plans/2026-12-03-client-telegram.md` (one task).

**Branches, each one PR reviewed by Opus on its own diff:**

- `design/cabinet-1` from `main` — **C1–C5**: links, blue buttons, shared pieces, the frame. Start now.
- `design/cabinet-2` from `main` after `cabinet-1` merged — **C6–C11**: home, calendar, schedule.
- `design/cabinet-3` from `main` after `cabinet-2` merged — **C12–C17**: clients, team, settings,
  notifications.
- `design/cabinet-4` after kit **K5** (release) is tagged — **C18–C21**: bump, nav, `Switch`.
- `design/cabinet-5` after the back's Telegram task is deployed locally — **C22**.

`cabinet-2` and `cabinet-3` don't depend on each other's code; they are sequential only to keep one
open PR at a time. The kit and the back run in parallel with `cabinet-1..3`.

## Global constraints

- Every new string: a key in **both** `src/locales/ru.json` and `en.json`; ru copy as in the spec.
- Kit components only, `className` for layout only; colours only `var(--color-*)` (kit `usage.md`).
- Links are `Button` with `render={<Link … />}` (router) or `href`; no `styles.link` classes left.
- The main action is `Button variant="solid" colorScheme="blue"` (item 2).
- One component per file; page parts next to the page; shared pieces outside `src/pages/` imported
  via `@/`.
- `/book` stays lazy: after any task that moves code out of `src/pages/book/`, `npm run build &&
npm run check:chunks` passes.
- Each task's check also runs `npm run typecheck && npm run lint && npm test` — all green.
- Commit messages via `git commit -F - <<'EOF'`.

## Review focus

1. **Roles** (C6, C14, C15): a master sees «Сегодня» with only their bookings and no link card; an
   admin can't invite/remove what `roleManages` forbids — the merged team list keeps today's rules
   (`roles.test.tsx`, `team.test.tsx` pass with only name/role query changes).
2. **Phone calendar with a URL from desktop** (C9): `/calendar?view=day&date=…` without `staffId`
   on a phone picks the default master; a `staffId` of a master no longer in the team falls back,
   never an empty grid.
3. **Unsaved input** (C10, C11): the compact week still reports unsaved changes (`useUnsavedInput`)
   and «Сохранить» stays disabled until something changes.
4. **Switch pending state** (C21): Telegram turn-on that is never confirmed, push permission denied,
   email form closed — the switch returns to off and says nothing is on.
5. **Clipboard missing** (C4) on «Сегодня»/«Настройки»: the link still shows in a read-only field
   (as `ShareLink` on `/book` does today).

---

## Branch `design/cabinet-1`

### - [x] C1: sign-in links are kit button-links (item 1)

**Files:** `src/pages/auth/SignInPage.tsx`, `ForgotPasswordSent.tsx`, `ResetLinkGone.tsx`,
`AuthLayout.module.scss` (drop `.link`, add layout classes), `src/pages/signUp/SignUpPage.tsx`;
tests `signIn.test.tsx`, `resetPassword.test.tsx`, `forgotPassword.test.tsx`.

- «Забыли пароль?» → `Button variant="ghost" colorScheme="blue" size="small"
render={<Link to="/forgot-password" search=… />}`, right under the password field, aligned right
  (a wrapper with `justify-content: flex-end`).
- «Впервые в BookedUp?» (`t2 grey-500`) + «Создать аккаунт» ghost button-link, one row centred under
  «Войти». Sign-up: «Уже есть аккаунт?» + «Войти» the same way.
- The other two links in `SignInPage.tsx` and the one in `ForgotPasswordSent.tsx` → ghost
  button-links.
- `ResetLinkGone.tsx`: «Запросить новую ссылку» → the screen's main button-link: `solid blue
fullWidth size="large"` inside `<ActionBar flush>`.
- Tests: each link is still `getByRole('link', { name })` with the same `href`; add one: on
  `/reset-password?token=nope` the link «Запросить новую ссылку» exists.

**Check:** `npm test -- auth signUp` passes; `grep -rn "authStyles.link" src` → nothing. Commit
`style(auth): links are kit buttons`.

### - [x] C2: the main button is blue (item 2)

**Files:** every `src/**/*.tsx` with `variant="solid"` + `colorScheme="black"` (35 files today —
`grep -rln 'colorScheme="black"' src`); `.claude/skills/front-design/SKILL.md`.

- The kit's defaults are `variant='solid'`, `colorScheme='black'` (`node_modules/ted-ui/Button/
Button.tsx:47-48`). So the black solid buttons are: `colorScheme="black"` with `variant="solid"`
  or no `variant`, **and** `<Button>` with no `colorScheme` and no/solid `variant`. All of them get
  `colorScheme="blue"` (written explicitly). Ghost buttons keep their scheme.
- `front-design` skill, section «Ссылки» or a new «Кнопки»: «Главная кнопка — `solid blue` во всём
  приложении (кабинет, вход, `/book`); чёрной заливной кнопки нет.»
- Tests: none should depend on the colour; if one does, update it.

**Check:** `grep -rn -B3 -A3 'colorScheme="black"' src | grep 'variant="solid"'` → nothing; `npm
test`. Commit `style: the main button is blue everywhere`.

### - [x] C3: shared phone format (item 8)

**Files:** move `src/pages/book/formatPhone.ts` → `src/phone/formatPhone.ts` (+ a test
`formatPhone.test.ts` if there is none); update its importers in `src/pages/book/`.

- `formatPhone(phone: string): string` unchanged. Test: `'+79990000002'` → `'+7 999 000-00-02'`.

**Check:** `npm test -- formatPhone book`; `npm run build && npm run check:chunks`. Commit
`refactor: formatPhone is shared`.

### - [x] C4: the booking-link card (items 3, 11)

**Files:** move `src/pages/book/ShareLink.tsx` → `src/share/ShareLink.tsx` (update `DoneStep.tsx`);
create `src/business/BookingLinkCard.tsx` + `.module.scss` + `bookingLinkCard.test.tsx`; locales
(`bookingLink.title` «Ваша страница записи» / «Your booking page»).

**Produces:** `BookingLinkCard({ slug }: { slug: string })` — `grey-100` card (as `BookingCard`):
heading `h5` «Ваша страница записи», the address `${location.host}/book/${slug}` in `t2`, then
`<ShareLink url={`${location.origin}/book/${slug}`} />`.

- Test: renders the address text and a button «Скопировать ссылку»; clipboard rejecting → a
  read-only field with the URL (as `ShareLink` does).

**Check:** `npm test -- bookingLinkCard booking`; `npm run build && npm run check:chunks`. Commit
`feat(cabinet): the booking-link card`.

### - [x] C5: the cabinet frame is a centred column (item 4, without the nav look)

**Files:** `src/pages/cabinet/Cabinet.module.scss`, `src/app/AppHeader.module.scss`,
`src/app/RootLayout.module.scss` if needed; the pages' own `max-width`s
(`SettingsPage.module.scss`, `Clients.module.scss`, `Schedule.module.scss`, `Team.module.scss`,
`Notifications.module.scss`); `src/pages/calendar/Calendar.module.scss`; the `front-cabinet` skill.

- `.shell > main`: `max-width: 720px` by default (pages drop their own 640/720 unless they need
  narrower — keep 640 on settings/notifications if it reads better; builder's call on a screenshot).
- The calendar page opts out: full width (a class on its `main`, e.g. `.wide`).
- `AppHeader` is **not** in the column (decided in the review of #82: the owner's seven links need
  ~880px): full width everywhere, the navigation fills the space between the logo and the language,
  and below 1280px (tablet, phone) the cabinet's navigation is the burger.
- `front-cabinet` skill: one line on the column and the calendar's exception.

**Check:** screenshots (desktop 1440) of `/`, `/clients`, `/calendar`: the content column is centred;
the header is one row. `npm run test:e2e`. Commit
`style(cabinet): one centred column, the header lines up`.

**After C5:** push `design/cabinet-1`, open the PR.

---

## Branch `design/cabinet-2`

### - [x] C6: the home page is «Сегодня» (item 3)

**Files:** `src/pages/DashboardPage.tsx` → `src/pages/today/TodayPage.tsx` (+ `TodayBookings.tsx`,
`todayBookings.ts`, `today.test.tsx`); `src/app/router.tsx`; `src/business/cabinetLinks.ts` (label
`cabinet.today`); locales (`today.title` «Сегодня, {{day}}», `today.empty` «Сегодня записей нет»,
`today.share` «Поделиться ссылкой», `cabinet.today` «Сегодня»).

**Consumes:** `BookingLinkCard` (C4); `BookingCard` (`src/pages/book/BookingCard.tsx` — move it to
`src/booking/BookingCard.tsx` in this task, `/book` lazy check); `useCalendarData` (calendar).

- `todayBookings(appointments, timeZone): Appointment[]` — today's, not cancelled, by start. Test.
- Page: the business name `t2 grey-500` as context, then the `h1` «Сегодня, ср 3 декабря»
  (`today.title` with `weekdayDateIn`). `BookingLinkCard` only when `roleCan(role, 'viewSettings')`.
  Then a `BookingCard` per booking: title `HH:mm–HH:mm` (`timeIn`), subtitle `client · master`,
  `href` `/calendar?view=day&date=<today>`. A master's data is already only theirs
  (`viewAllCalendars`) — check and test.
- Nothing today → `EmptyState` (`headingLevel={2}`, `RiCalendarLine`, `today.empty`) with
  «Поделиться ссылкой» (owner/admin) — it scrolls/focuses the card's share, or calls `navigator.share`;
  builder's call.
- Tests: owner sees the card and two bookings of the QA-like fixture; master sees no card; empty day
  → «Сегодня записей нет».

**Check:** `npm test -- today roles`. Commit `feat(cabinet): the home page is «Сегодня»`.

### - [x] C7: calendar toolbar (item 5, without the sticky header)

**Files:** `src/pages/calendar/CalendarHeader.tsx`, `CalendarGrid.tsx` (the «Новая запись» button
moves to the toolbar — pass it in or lift it to `CalendarPage.tsx`), `Calendar.module.scss`;
`calendar.test.tsx`.

- Arrows: `IconButton size="small"` with the kit's transparent look (as the password field's eye —
  find its props in `node_modules/ted-ui/Input`), side by side.
- «Сегодня»: `Button size="small" variant="solid" colorScheme="outline"`, never disabled.
- Order: date (`Typography variant="h4" component="p"`), `‹ ›`, «Сегодня»; «День / Неделя» and
  «Новая запись» (blue, `size="medium"`) on the right. Phone: «Новая запись» full width under the
  toolbar as now.
- Keep the new-booking dialog's `finalFocus` on the button (it moved).
- Tests: «Сегодня» is enabled on today; clicking it keeps the date; «Новая запись» opens the dialog.

**Check:** `npm test -- calendar`; desktop screenshot: one toolbar row. Commit `style(calendar): a
compact toolbar`.

### - [x] C8: the phone calendar shows one master (item 6)

**Files:** `CalendarPage.tsx`, `CalendarHeader.tsx`, `CalendarGrid.tsx`, `calendarSearch.ts` (+ test);
`calendar.test.tsx`; `e2e/mobile.spec.ts` or `calendar.spec.ts`.

- On the phone (`useBreakpoints().isMobile`) the day view passes **one** master to the grid and
  shows `StaffPicker` (as the week view); `staffId` in the search is the choice.
- `defaultMaster(masters, me): master` in `calendarSearch.ts` — the signed-in user's own staff if
  they are one, else the first. Unknown `staffId` → the default. Tests for both.
- Desktop unchanged (all masters' columns).

**Check:** `npm test -- calendar`; `npm run test:e2e` (390px: one column, the picker). Commit
`feat(calendar): one master at a time on the phone`.

### - [x] C9: the week in rows (item 7, rows)

**Files:** `src/pages/schedule/hours/DayRow.tsx`, `WeekForm.tsx`, `WeeklyHours.tsx`, their scss;
schedule tests.

- One row per day: day name (short on the phone, `t2` bold), the «Работаю» checkbox **in the row**
  (the `Switch` comes in C20), `TimePicker` from, `–`, `TimePicker` to, `IconButton` bin, `IconButton`
  `RiAddLine` «Добавить интервал». Extra intervals — rows under it without the day name. Day off —
  the row says «Выходной» (`t3 grey-500`), no fields.
- Field labels: no visible label; `aria-label` stays «Понедельник: с / до».
- Phone 390px: the times may wrap under the day name; no horizontal overflow.
- Tests: queries by the same accessible names pass; adding/removing an interval works.

**Check:** `npm test -- schedule`; screenshot 390 and 1440: a week fits one desktop screen. Commit
`style(schedule): a day is one row`.

### - [x] C10: «Шаг записи» on top, dates and time off apart (item 7, rest)

**Files:** `WeeklyHours.tsx` / `WeekForm.tsx` (the step's place), `DayOverrides.tsx`,
`timeOff/TimeOff.tsx`, `Schedule.module.scss`; locales (`schedule.addDate` «Добавить дату»,
`schedule.addTimeOff` «Добавить отпуск»).

- «Шаг записи» under the tabs, above the days; its chips aligned left with the label.
- «Отдельные даты» and «Отпуск и выходные»: each its own block (a `grey-200` top divider and
  `spacing-32` gap), empty text then the add button (`ghost`, left aligned, right under the text).
- Tests: the add buttons by their new names.

**Check:** `npm test -- schedule`. Commit `style(schedule): the step on top, dates and time off apart`.

### - [x] C11: «Группы» tab check

**Files:** `src/pages/schedule/groups/*` — read only, screenshot.

- Screenshot the «Группы» tab (390, 1440) and compare with C9–C10's look. If it needs the same
  treatment, **stop and add a task** with what you saw; if small (spacing, a button), fix it here.

**Check:** screenshot attached to the PR. Commit only if something changed.

**After C11:** push `design/cabinet-2`, open the PR.

---

## Branch `design/cabinet-3`

### - [x] C12: clients list (item 8)

**Files:** `src/pages/clients/ClientsPage.tsx`, `ClientsList.tsx`, create `ClientCard.tsx` +
`.module.scss`; `Clients.module.scss`; locales (`clients.searchHint` «Имя или телефон»); tests.

- `ClientCard({ name, phone, href })` — whole-card link as `BookingCard` (`grey-100`, name `t1`
  bold, phone `formatPhone` `t3 grey-500`, chevron). A dependent (no phone) — the guardian's name as
  today's list shows it.
- Search: `Input startIcon={<RiSearchLine />}` `placeholder` «Имя или телефон», no visible label,
  `aria-label` «Поиск клиентов».
- «Добавить клиента»: `size="medium"` blue in the title row.
- Tests: a client is a `link` named with the name; search by `getByRole('textbox', { name: 'Поиск
клиентов' })`.

**Check:** `npm test -- clients`. Commit `style(clients): client cards and a search field`.

### - [x] C13: client card (item 9, without Telegram)

**Files:** `ClientPage.tsx`, `ClientHistory.tsx`, create `ClientStats.tsx`; scss; tests.

- Phone: `Button variant="ghost" href="tel:+7…"` with `RiPhoneLine`, label `formatPhone(phone)`.
- «Изменить» → `variant="ghost"`.
- `ClientStats({ visits, noShows })` — two `grey-100` tiles: number `h3`, label `t3 grey-500`.
- History: each row a `BookingCard`-like card (no link): title date+time, subtitle master, status
  `Tag` (the `/book` manage page's status mapping — reuse its keys).
- Tests: `link` with `href="tel:+79990000002"`; «Визитов» tile shows `0`.

**Check:** `npm test -- clients`. Commit `style(clients): the client card`.

### - [x] C14: «Команда» — one list (item 10, the list)

**Files:** `src/pages/team/Loaded.tsx`, `Members.tsx`, `Invitations.tsx`, `StaffWithoutAccount.tsx`
→ create `TeamList.tsx`, `TeamRow.tsx`, `teamRows.ts` (+ test); `Team.module.scss`; locales
(`team.state.invited` «Приглашение отправлено, ждём ответа», `team.state.noAccount` «Без входа в
приложение», `team.revoke` «Отозвать»); `team.test.tsx`.

- `teamRows(members, invitations, staffWithoutAccount): TeamRow[]` — one list, owner first, then by
  name; each `{ id, name, role, state: 'member' | 'invited' | 'noAccount', email? }`. Test.
- `TeamRow`: kit `Avatar` (initials), name `t1`, role `Tag`, state line `t3 grey-500` (email / the
  two texts), action on the right: invited → «Отозвать», noAccount → «Пригласить» — both
  `Button size="small" variant="solid" colorScheme="outline"`. Today's member actions (role change,
  remove) stay, same permissions.
- The three section headings and the long «Мастера без аккаунта» text go.
- Tests: every person is in one list; actions by names as before.

**Check:** `npm test -- team roles`. Commit `feat(team): one list`.

### - [x] C15: «Добавить в команду» and «Я тоже мастер» (item 10, actions)

**Files:** `src/pages/team/` — `TeamPage.tsx`/`Loaded.tsx`, `InviteDialog.tsx`, create
`AddToTeamDialog.tsx`; the owner's «Добавить расписание» component; locales (`team.add` «Добавить в
команду», `team.add.invite` «Пригласить по email — человек будет сам входить»,
`team.add.noAccount` «Добавить мастера без входа — записывать к нему клиентов», `team.selfMaster`
«Я тоже мастер», `team.selfMasterHint` «Клиенты смогут записываться к вам»); tests.

- One blue «Добавить в команду» in the title row → `Modal` with two choices (`RadioGroup` or two
  big buttons; builder's call) → today's invite form / today's name form (moved from the page
  bottom into the dialog). `finalFocus` on the opening button.
- The owner's row: role `Tag` «Владелец»; «Я тоже мастер» button + hint, doing what «Добавить
  расписание» does today.
- Tests: adding a master without account through the dialog; inviting through the dialog.

**Check:** `npm test -- team`. Commit `feat(team): one «add» and «I'm a master too»`.

### - [x] C16: settings (item 11, without the kit)

**Files:** `src/pages/settings/SettingsPage.tsx`, `ReminderTimes.tsx`, `SettingsPage.module.scss`;
locales (`settings.reminders.hint` «Можно выбрать до трёх»); tests.

**Consumes:** `BookingLinkCard` (C4); `zoneNameIn` (`src/dates.ts`).

- The booking page → `<BookingLinkCard slug={business.slug} />`.
- Time zone → `zoneNameIn(business.timeZone, i18n.language, now) ?? business.timeZone`.
- Reminders → `TagSelect multiple` (max 3 enforced as today), hint under the heading.
- «Сохранить» in `<ActionBar flush>`, blue.
- Tests: zone shows «Москва» for `Europe/Moscow`; choosing a 4th time is refused as today.

**Check:** `npm test -- settings`. Commit `style(settings): link card, zone in words, chips`.

### - [x] C17: notifications — the address instead of «Включено», «О чём сообщать» (item 12)

**Files:** `src/notify/ChannelRow.tsx` (+ scss), `src/pages/notifications/MyChannels.tsx`,
`TelegramRow.tsx`, `AllOnline.tsx`, `src/pages/book/notify/EmailRow.tsx` (and other `ChannelRow`
users); locales (`notifications.about` «О чём сообщать», `notifications.allOnline` «Обо всех
онлайн-записях бизнеса», `notifications.allOnlineHint` «Иначе — только о записях к вам»); tests on
both sides.

- `ChannelRow` on: the `address?: string` prop shown under the name (`t3 grey-500`) instead of
  «Включено»; «Выключить» stays. Email passes the email; Telegram the `@username` if the data has
  it, otherwise nothing.
- `AllOnline`: its own block with an `h2` «О чём сообщать», the checkbox labelled
  `notifications.allOnline`, the hint under it.
- Tests: an on email row shows the address and «Выключить»; no «Включено» text anywhere.

**Check:** `npm test -- notify notifications book`. Commit `style(notify): the address instead of
«on»`.

**After C17:** push `design/cabinet-3`, open the PR.

---

## Branch `design/cabinet-4` — after kit K5

### - [x] C18: bump the kit

**Files:** `package.json`, `package-lock.json`. Skill `front-vite-ted-ui`.

- `npm install github:Fedos2589/TedUI#v<K5's tag>`. Checkbox borders (K1) and the sticky grid header
  (K3) come by themselves — check `/settings`, `/schedule` and `/calendar` on a screenshot; drop
  anything the app did around the header.

**Check:** `npm run typecheck && npm test && npm run build && npm run check:chunks && npm run
test:e2e`. Commit `chore(deps): ted-ui v<tag>`.

### - [x] C19: navigation and the burger (items 4, 13)

**Files:** `src/app/CabinetNav.tsx` (+ scss), `BurgerMenu.tsx` (+ scss), `SignOut.tsx`,
`src/business/cabinetLinks.ts`; `AppHeader.test.tsx`, `roles.test.tsx`.

**Consumes:** kit's current-item look (K4).

- `cabinetLinks`: order «Сегодня», «Календарь», «Клиенты» | «График», «Команда», «Уведомления»,
  «Настройки»; each with `icon` (`RiHomeLine`, `RiCalendarLine`, `RiUserLine`, `RiTimeLine`,
  `RiTeamLine`, `RiNotification3Line`, `RiSettings3Line`) and `group: 'daily' | 'setup'`.
- Desktop: kit nav items (K4) with `aria-current="page"` on the current route.
- Burger: full-width rows with the icon, the current one marked, a divider between groups;
  «Выйти» a grey ghost button at the bottom.
- Tests: the current link has `aria-current="page"`; role filtering unchanged.

**Check:** `npm test -- AppHeader roles`; screenshots 390 (burger open) and 1440. Commit
`style(nav): kit nav items, icons and groups`.

### - [x] C20: `Switch` for «Работаю» and «Обо всех онлайн-записях» (items 7, 12, 14)

**Files:** `src/pages/schedule/hours/DayRow.tsx`, `src/pages/notifications/AllOnline.tsx`; tests.

- Replace the checkboxes with the kit `Switch` (same label, same behaviour). Queries move from
  `checkbox` to `switch` role.

**Check:** `npm test -- schedule notifications`. Commit `feat: switches for working days and
all-online`.

### C21 — split in four (it touched 8 `ChannelRow` users, 5 test files and e2e: too big for one session)

Common rule for all four: `ChannelRow` shows a `Switch` named by the channel. `checked` = the channel
is really on; `pending` while its follow-up runs; giving up → back to off. Flipping on **starts the
follow-up** (what «Включить» did); flipping off = today's «Выключить». Children (links, forms, hints)
show while the row is off or pending. Check for each: `npm test -- <its files>`; commit as named.

### - [ ] C21a: `ChannelRow` is a switch; the one-step channels

**Files:** `src/notify/ChannelRow.tsx` (+ scss) — prop `loading` → `pending`, `Switch` instead of the
two buttons; the users that just call the back: `src/pages/notifications/MyChannels.tsx` (email),
`src/pages/book/notify/NotifyMe.tsx` (WhatsApp row; the other rows keep compiling, behaviour moves in
b–d); `.claude/skills/front-design/SKILL.md` — rule «Включение с продолжением — строка с кнопкой,
не чекбокс» rewritten: «… — строка со `Switch`: включение запускает продолжение, `Switch` показывает
„вкл" только когда канал действительно включён, пока ждём — `pending`, отказ — снова „выкл"»;
locales (drop `notify.turnOn/turnOff*` if unused); tests: `notifications.test.tsx` (email),
`notifyMe.test.tsx` (WhatsApp). Role `switch`, named by the channel.
Commit `feat(notify): ChannelRow is a switch`.

### - [ ] C21b: email on `/book`

**Files:** `src/pages/book/notify/EmailRow.tsx`, `EmailForm.tsx`; `notifyMe.test.tsx`,
`manage.test.tsx`, `booking.test.tsx` as they query «Turn on email».

- Flip on → the address form opens, `pending`; saved → on; form closed without saving → off.
  Commit `feat(notify): email switch on /book`.

### - [ ] C21c: push (both places)

**Files:** `src/pages/notifications/PushRow.tsx`, `src/pages/book/notify/PushRow.tsx`; their tests.

- Flip on → permission prompt, `pending` (`asking`); granted + saved → on; denied or failed → off
  with `notify.pushDenied` / `notify.failed` under the row.
  Commit `feat(notify): push switch`.

### - [ ] C21d: Telegram (both places) and e2e

**Files:** `src/pages/notifications/TelegramRow.tsx`, `NotifyMe.tsx` (Telegram row);
`e2e/notifications.spec.ts`; tests.

- Flip on → ask for the link, `pending` while the link is offered and the bot has not confirmed;
  confirmed (`connected`) → on. **Open question for the planner (Opus):** how the wait ends without
  a confirmation — today nothing ends it. Decide before starting (e.g. flipping the pending switch
  again cancels and hides the link; a timeout is not needed).
  Commit `feat(notify): Telegram switch`; then `npm run test:e2e`.

**After C21:** push `design/cabinet-4`, open the PR.

---

## Branch `design/cabinet-5` — after the back's Telegram task

### - [ ] C22: «Написать в Telegram» on the client card (item 9)

**Files:** `src/api/` (regenerate: `npm run api:generate` with the back running),
`src/pages/clients/ClientPage.tsx`, create `telegramLink.ts` (+ test); locales
(`clients.writeTelegram` «Написать в Telegram»); `clients` tests.

**Consumes:** `ClientsControllerCard200.telegram: { username: string | null } | null` (back T1).

- `telegramLink(card: { phone: string | null; telegram: { username: string | null } | null }):
string | undefined` — username → `https://t.me/<username>`; on Telegram without one →
  `https://t.me/+<digits of phone>`; `telegram: null` → `undefined`. Tests: three cases.
- A ghost button-link with `RiTelegramLine` next to the phone, only when defined;
  `target="_blank" rel="noopener"`.

**Check:** `npm test -- clients telegramLink`. Commit `feat(clients): write in Telegram`.

---

## Left from the review of #86

### - [x] C23: `align` on the kit's `TagSelect`, then drop `.chips.chips`

**Files:** kit `TagSelect` (`~/work/ted-ui`, a kit task + tag); here after the bump:
`src/pages/schedule/hours/SlotStep.tsx`, `groups/GroupDialog.tsx`, `Schedule.module.scss`.

- Kit: `align?: 'center' | 'start'` (default `center`). Here: `<TagSelect align="start" />` in both
  places, delete `.chips` from `Schedule.module.scss`.

**Check:** `npm test -- schedule groups`; screenshots 390 of the week and the group dialog: chips start
left. Commit `chore: TagSelect align from the kit`.
