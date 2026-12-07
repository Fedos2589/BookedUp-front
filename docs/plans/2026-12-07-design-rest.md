# Design epic, part 3 — the screens parts 1 and 2 left

> **Status:** agreed with the owner on 2026-12-07 in a screenshot walk-through (phone 390×844 and
> desktop 1440, ru, QA seed). Part of [the design epic](2026-11-19-design-epic.md); part 1 is
> [`/book`](2026-12-01-design-book.md), part 2 [the cabinet](2026-12-03-design-cabinet.md). Two plans:
>
> - here: [`2026-12-07-design-rest-front.md`](2026-12-07-design-rest-front.md) — the app (R1–R10);
> - TedUI: `.claude/plans/2026-12-07-rest-kit.md` in the kit repo — K1–K2, release K3.

Looked at and **left as they are**: sign-up step 1, forgot / sent / reset-link-gone, the invitation
(guest, signed in, gone). The desktop header not lining up with the column is part 2's item 4, not
reopened. No back changes in this part.

## Decisions

1. **A booking in the calendar** (`src/pages/calendar/BookingModal.tsx`, its main view):
   - On top the large booking card (`BookingCardLarge`, part 1 item 7): weekday and date, time, the
     master; the status inside it as a `Tag` (the tone `STATUS_TONE` from `src/booking/statusTone.ts`,
     the label `calendar.booking.status.*`). It replaces the modal's subtitle line, the plain
     «Записан» text and its `role="status"` (the status change is still announced — keep a status
     region for the change, not for the static label).
   - The client: a whole-card link to `/clients/$clientId` — `grey-100` fill, name `t1` bold, phone
     formatted (`formatPhone`) in `t3 grey-500`, `RiArrowRightSLine` (as the clients list's cards,
     part 2 item 8). Under it «Позвонить» — a small ghost button-link `tel:` (as the client card,
     part 2 item 9). Telegram stays on the client card: the booking answer has no Telegram.
   - The note (if any) under the client, `t3 grey-500`, as now.
   - «Перенести» — ghost, «Отменить запись» — ghost red; the other status moves ghost as now. The
     footer is unchanged (Close ghost + the main move blue).
2. **«Новый клиент»** in a new booking and in a group session: a ghost button «+ Новый клиент»
   (`RiAddLine`) under the «Клиент» field, aligned left — not an outline button centred between fields.
3. **A group session** (`SessionModal.tsx`): «Свободно 6 из 6» and «Пока никто не записан» become one
   line («Свободно 6 из 6 · пока никто не записан» / «Свободно 4 из 6»); the booked clients are the
   same client cards as item 1 (no «Позвонить» per row — the card opens the client).
4. **The client dialog** (`ClientDialog.tsx`, `NewClientFields.tsx`) — kit:
   - **kit — `Radio` unchecked: a `grey-400` border on white**, as `Checkbox` (part 2 item 11). Today a
     pale `grey-blue-200` fill with no border — reads as disabled.
   - **kit — `PhoneNumberField` takes `colorScheme`** and passes it to its `Input` (today fixed to
     `grey`: a grey-filled field among white ones). The app passes `white` everywhere it uses it.
   - The «Кто это» label lines up with the field labels (it sits 4px to the right).
5. **«График» → «Группы»** (`src/pages/schedule/groups/`):
   - A group is a card on `grey-100`: the title `t1` bold, the schedule line `t3 grey-500`.
   - «Изменить», «Даты», «Удалить» go into the row's «⋯» menu — `RowMenu` from «Команда», moved to a
     shared place; «Удалить» is its `danger` item. Not three bold texts in three colours.
   - «Разовые занятия» the same card and menu.
6. **«Вы не состоите в бизнесе»** (`src/pages/cabinet/NoBusiness.tsx`): the kit's `EmptyState` (icon,
   `headingLevel={1}`, the text, a «Выйти» button), centred on the screen as the full-screen screens
   (AGENTS.md) — not a heading and grey text in the corner.
7. **Sign-up step 2, the time zone** (`src/pages/signUp/`): the options read as words —
   `zoneNameIn` from `src/dates.ts`, as «Настройки» (part 2 item 11) — not `Asia/Bangkok`. The value
   sent stays the IANA id; searching by a city still finds it.

## Left to the builder

- Where `RowMenu` moves (a folder under `src/`, imported via `@/`).
- The exact one-line wording of item 3, in both locales.
