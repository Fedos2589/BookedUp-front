# Design epic, part 2 — the cabinet and sign-in

> **Status:** agreed with the owner on 2026-12-03 in a screenshot walk-through (phone 390×844 and
> desktop 1440, ru, QA seed). Split into three plans:
>
> - here: [`2026-12-03-design-cabinet-front.md`](2026-12-03-design-cabinet-front.md) — the app (C1–C22);
> - TedUI: `.claude/plans/2026-12-03-cabinet-kit.md` in the kit repo — K1–K4, release K5;
> - BookedUp-back: `docs/superpowers/plans/2026-12-03-client-telegram.md` — one task (item 9). Part of
>   [the design epic](2026-11-19-design-epic.md); part 1 is [`/book`](2026-12-01-design-book.md).

## Decisions

1. **Links on the sign-in screens are kit button-links**, no browser-blue underlined text
   (`front-design` skill, «Ссылки»). `authStyles.link` goes.
   - «Забыли пароль?» — `Button` link, `variant="ghost"`, small, right under the password field,
     aligned right.
   - «Впервые в BookedUp? Создать аккаунт» — the question in `t2 grey-500`, «Создать аккаунт» a
     ghost button-link next to it; the row centred under «Войти». Same for «Уже есть аккаунт?
     Войти» on sign-up.
   - «Запросить новую ссылку» (`ResetLinkGone.tsx`, «Ссылка недействительна») is the screen's only
     action, so it is the **main** button-link (solid, `fullWidth`, in `ActionBar`), not a ghost.
   - The other links (`SignInPage.tsx` ×2 more, `ForgotPasswordSent.tsx`) — ghost button-links.
   - Not here: the desktop cabinet nav (`CabinetNav.tsx`) — its own item, with the current section
     marked.
2. **The main button is blue everywhere**, as on `/book` (part 1, item 6/9: one accent — the main
   button and the selected day/time). Today the cabinet and sign-in use `variant="solid"
colorScheme="black"` («Войти», «Продолжить», «Новая запись», «Сохранить»…): `colorScheme="black"`
   appears 52 times in 35 files, including a few left on `/book` (`LoadFailed`, `MoveBooking`,
   `notify/EmailForm`). Only **solid** buttons turn blue; ghost ones (`+ Интервал`, `+ Дата`) keep
   their scheme — they are decided per screen. Recorded in the `front-design` skill as a rule.
   - Kept as is (owner, 2026-12-03): «Шаг 1 из 2» on sign-up; the vertical centring of the
     sign-in screens on a phone.
3. **The home page (`/`) becomes «Сегодня»** — today it is the business name and «Кабинет бизнеса»,
   nothing to do. Two jobs have no home elsewhere: the booking link (only in «Настройки», as a raw
   address) and «what do I have today» (the calendar grid on a phone doesn't fit the masters'
   columns). No back changes: the day's bookings are what the calendar already loads; the slug is
   on the business.
   - **«Ваша страница записи»** card on top — owner and admin only: the address, «Скопировать
     ссылку» and «Поделиться» — the same copy/share as `/book`'s done screen (part 1, item 7),
     reused, not copied.
   - **«Сегодня, ср 3 декабря»** — today's bookings as cards (time large, client, master); a card
     opens the calendar on that booking. A master sees only their own.
   - **Nothing today** → `EmptyState` «Сегодня записей нет» with «Поделиться ссылкой».
   - The nav item «Кабинет» is renamed «Сегодня».
4. **Cabinet header and navigation.** On desktop the header sits against the left edge of a 1440
   window (16px in), and so do some pages (home, calendar), while others are already a centred
   column («График») — the header doesn't line up with them either. AGENTS.md: «every page is
   centred horizontally». The nav (`CabinetNav.tsx`, `styles.link`) is browser-blue underlined links, and the
   current section is only «not a link».
   - The cabinet's content is a centred column of limited width; the header lines up with the same
     column. **Exception — the calendar** takes the full width (masters' columns need it); its
     header follows the page.
   - Nav items are kit nav items: no underline, the current section marked (`aria-current="page"`
     plus a look). If the kit has no such look — **kit** change (a `Button` variant or a nav item),
     not an app style.
   - The phone's burger (`BurgerMenu`) gets the same items and the same current-section mark.
   - Column width and the exact look of the item: the builder's call, checked on a screenshot.
5. **Calendar toolbar** (`CalendarHeader.tsx`, `CalendarGrid.tsx`):
   - Prev/next: `IconButton` **small, transparent** (as the password field's eye), not `medium` with
     a grey fill; the two arrows side by side.
   - «Сегодня»: a small ordinary button, **always enabled** (on today it changes nothing). Today it
     is disabled on today's date and reads as greyed-out text between the arrows.
   - Order: the date as the toolbar's heading (`h4`), `‹ ›`, «Сегодня»; «День / Неделя» on the right.
   - «Новая запись»: on desktop a normal-size **blue** button at the right end of the toolbar, not a
     full-width black strip; on the phone full width as now.
   - **Masters' names over the columns disappear**: `ScheduleGrid` renders them in the grid's
     header, but `GridBox` scrolls the grid to the first item (08:00) and the header scrolls away.
     **kit — `ScheduleGrid` column header sticks to the top** of the scrolling box (and the time
     column to the left, if it scrolls sideways). Verify the cause first.
6. **Calendar on the phone: one master at a time.** The day view's three masters' columns don't fit
   390px (the third is cut: «Йога: своб…»). On the phone (`useBreakpoints().isMobile`, or the CSS
   mixin where enough) the day view shows **one column**, the master chosen with the same
   `StaffPicker` the week view has; the master's choice lives in the URL (`staffId`), as in the
   week view. Default: the signed-in master's own column if they are a master, otherwise the first
   master. Desktop unchanged. The overview «who is busy today» on the phone is the home page
   (item 3); the phone calendar is for finding a free time and booking.
7. **«График» — the week is compact** (`src/pages/schedule/hours/`: `WeeklyHours.tsx`, `WeekForm.tsx`,
   `DayRow.tsx`; `DayOverrides.tsx`, `timeOff/TimeOff.tsx`). Today a day takes ~170px (name, a
   «Работаю» checkbox under it, two fields labelled «Понедельник: с / до», a bin, a centred
   «+ Интервал»): the week is three phone screens.
   - **One row per day**: `Пн [switch] [09:00] – [21:00] 🗑 +`; more intervals of the day — more
     rows under it, without the day name. A day off folds to `Вс [switch off] Выходной`. The fields'
     visible labels go (the dash says «from – to»); their accessible names stay («Понедельник: с»).
     On the phone the row may wrap the times under the day name — the builder checks 390px.
   - **«Работаю» is a switch in the day's row** — the kit's `Switch` (item 14). Until the kit
     release the checkbox stands in the row.
   - **«Шаг записи» goes to the top** of the weekly hours, under the tabs — it is for the whole week;
     its chips aligned left with the label (now shifted right).
   - **«Отдельные даты» and «Отпуск и выходные»** are visibly separate blocks from the week (their
     own saving; today «Сохранить» looks like it covers them too). Empty — a short text and
     «Добавить дату» / «Добавить отпуск» right under it, aligned left (not a lone centred «+ Дата»
     after a gap); or `EmptyState` — the builder's call, the same for both.
   - «Сохранить» / «Отменить» — blue by item 2; disabled while nothing changed, as now.
   - Not an issue: AM/PM in the time fields is the system's choice (`usage.md`, TimePicker).
8. **Clients list** (`src/pages/clients/ClientsPage.tsx`, `ClientsList.tsx`):
   - **A client is a whole-row card-link**, like «Мои записи» on `/book` (`front-design`, «Карточки
     записей»): `grey-100` fill, no border, the name bold (`t1`), the phone under it (`t3
grey-500`), `RiArrowRightSLine` on the right. Today only the underlined name is tappable.
   - **Phones are shown formatted** — `+7 999 000-00-02`, not `+79990000002` — everywhere in the
     cabinet. `/book` already has `src/pages/book/formatPhone.ts`: it moves to a shared place (e.g.
     `src/phone/formatPhone.ts`) and both use it; `/book` stays lazy (`check:chunks`).
   - **«Добавить клиента»**: a medium-size blue button in the title row, not a large black one that
     crowds the title on the phone.
   - **Search**: a search icon in the field and the hint «Имя или телефон»; the visible label
     «Поиск клиентов» goes, the field keeps it as its accessible name. If the kit's `Input` can't
     take a leading icon or a hidden label — **kit** change.
9. **Client card** (`src/pages/clients/ClientPage.tsx`, `ClientHistory.tsx`):
   - **The phone is a `tel:` link** (call from the phone) — a button-link, formatted (item 8).
   - **«Написать в Telegram»** next to it — only for a client who confirmed their phone in Telegram,
     to `t.me/<username>`; confirmed but no username → `t.me/+<phone>`. Not shown otherwise.
     **Needs the back first** (BookedUp-back): the bot stores the Telegram `username` (optional in
     Telegram) when a client confirms, and the client card answer (`ClientsControllerCard200`) gets
     whether the client is on Telegram and the username. Decided in the back plan: «on Telegram» means a
     `TELEGRAM` reminder channel **in this business** (the username stored on it); not the phone
     sign-in, which is per phone across businesses and would leak to other businesses. The front task
     waits for the back's release and `npm run api:generate`.
   - «Изменить» — secondary (`ghost`), not the main black button.
   - «Визитов: 0 · Неявок: 0» — a summary of two tiles (the number large, the label under it).
   - History rows are booking cards: when, master, status as a `Tag` (as on `/book`'s manage page),
     not «3 дек., 08:00 Пётр Записан» in plain grey text.
10. **«Команда» is one list** (`src/pages/team/`). Today three sections split people by the state of
    their account — «Участники», «Приглашения», «Мастера без аккаунта» — a distinction the owner
    doesn't think in. Same data, no back changes; a restructure of the screen, not a restyle.
    - **One list «Команда»**, a row per person: `Avatar` with initials, the name, the role as a
      `Tag` («Владелец», «Админ», «Мастер»), and the state under the name / the action on the right:
      - has an account — the email in `t3 grey-500`, no action;
      - invited — «Приглашение отправлено, ждём ответа», «Отозвать»;
      - a master without an account — «Без входа в приложение», «Пригласить».
        The long explanation («к ним можно записывать клиентов, но сами они не входят…») goes; the
        short state line says it.
    - Row actions («Пригласить», «Отозвать») are **small outline buttons**, as «Включить» in the
      reminder rows (part 1, item 12) — not bold ghost text that reads as a label.
    - The owner's «Добавить расписание» (= «I take clients too») — the role is a `Tag`, the action a
      clear button «Я тоже мастер» with a one-line hint; not the same font in one line with the role.
    - **One main button «Добавить в команду»** in the title row (blue, item 2). It opens a `Modal`
      with the choice: «Пригласить по email — человек будет сам входить» or «Добавить мастера без
      входа — записывать к нему клиентов»; each goes to today's form (invite / name). The empty
      «Приглашения» block and the bottom «Имя [Добавить]» form go.
    - Order: the owner first, then by name; or by state — the builder's call.
11. **«Настройки бизнеса»** (`src/pages/settings/SettingsPage.tsx`, `ReminderTimes.tsx`):
    - **The booking link** — the same card as the home page (item 3): address, «Скопировать
      ссылку», «Поделиться». One component for both screens, not a raw blue URL.
    - **The time zone** in words: `zoneNameIn` from `src/dates.ts` (part 1, item 10) — «Москва,
      стандартное время (UTC+3)», not `Europe/Moscow`.
    - **kit — `Checkbox` unchecked: border `grey-400`**, as the fields (part 1, item 2). Today an
      unchecked box is a pale fill with no border — reads as disabled, nearly invisible on white
      (here and on «График»'s day off).
    - **Reminder times as chips**: `TagSelect multiple` in one row (as «Шаг записи»), «Можно выбрать
      до трёх» as a hint under the heading — not five checkboxes with «Не больше 3» at the bottom.
    - **«Сохранить»**: `ActionBar flush`, blue (item 2) — today it is shifted 48px right and not full
      width on the phone.
12. **«Уведомления»** (`src/pages/notifications/`, `src/notify/ChannelRow.tsx`):
    - **An on channel shows its address instead of «Включено»**: «Email · owner.qa@example.com ·
      [Выключить]»; Telegram — `@username` when known, otherwise nothing. The button says the state
      already («Выключить» = on, «Включить» = off). `ChannelRow` is shared, so `/book`'s reminder
      rows change the same way (the client sees where the reminder goes) — part 1's item 12 is
      amended by this; tests on both sides follow.
    - **«Все онлайн-записи этого бизнеса»** (`AllOnline.tsx`, owner and admin only; it means «every
      online booking of the business, not only those with me») becomes its own block «О чём
      сообщать» with a `Switch` (item 7) «Обо всех онлайн-записях бизнеса» and a hint «Иначе — только
      о записях к вам». Until the kit's `Switch` — the checkbox, in the block.
13. **Burger menu** (`src/app/BurgerMenu.tsx`, with item 4's nav):
    - Items are full-width rows with a Remix icon (`RiHomeLine`, `RiCalendarLine`, `RiGroupLine`…) —
      the whole row is tappable, the icon tells the section without reading; the current one has a
      `grey-100` fill (and `aria-current="page"`).
    - Two groups with a divider: daily — «Сегодня», «Календарь», «Клиенты»; setup — «График»,
      «Команда», «Уведомления», «Настройки». The desktop nav keeps the same order.
    - «Выйти» stays at the bottom, as a grey ghost button, not bare text.
14. **kit — `Switch`, like the iPhone's native switch**, and every notification on/off uses it.
    - **Kit** (`Fedos2589/TedUI`, its `add-component` skill): `Switch` — a labelled on/off control,
      `role="switch"` + `aria-checked`, a real focusable control (a native checkbox underneath or
      base-ui's `Switch`), keyboard Space toggles. **Looks like iOS's `UISwitch`**: a pill track
      ~51×31, a round white thumb with a soft shadow sliding left↔right, the track grey when off and
      filled when on. The «on» colour is **the kit's blue accent** (the main button's), not iOS
      green — one accent (item 2). The slide animates, and doesn't under `prefers-reduced-motion`.
      `disabled`; a `loading`/pending state for a change that waits for the server; label on the
      left or right. Storybook story; one kit release, bumped here.
    - **App — every notification on/off is a `Switch`**: the channel rows on «Уведомления» and on
      `/book`'s reminders (`src/notify/ChannelRow.tsx` and its users), «Обо всех онлайн-записях»
      (item 12). The row: icon, name, the address under it when on (item 12), the switch on the
      right — replacing «Включить» / «Выключить».
      - **This changes part 1's item 12 and the `front-design` rule** «включение с продолжением —
        строка с кнопкой, не чекбокс»: a channel's turn-on still has a follow-up (Telegram link, push
        permission, the email form). So flipping the switch on **starts that follow-up**; the switch
        shows «on» only once the channel is really on — while waiting (the Telegram confirmation, the
        permission prompt) it shows the pending state, and goes back to off if the user gives up.
        The rule in `.claude/skills/front-design/SKILL.md` is rewritten to say so.
      - Also «Работаю» on «График» (item 7).
    - Order: the kit task first; the app tasks after the release and the bump.
