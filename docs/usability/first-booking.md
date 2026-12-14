# Schedule and the first booking — walkthrough findings

Run: 2026-12-14, phone + desk. Spec: `walkthrough/firstBooking.spec.ts` (two tests: `schedule`, `calendar`).
Shots: `walkthrough/shots/{phone,desk}/first-booking/` (not committed).

How it was run: the QA owner (`owner.qa`, «Студия Йога Плюс Центр»), real back. Test 1: `/schedule` of the first
master (Маша) → «Добавить отпуск» → master Пётр (groups) → «Добавить группу» → «Добавить разовое занятие» → the
group's menu → «Даты» → «Отменить день». Test 2: `/calendar` on the next working day → «Новая запись» with a new
client → open it → «Перенести» → «Подтвердить» → «Отменить запись». Findings are the same on phone and desk unless
said. Not shot: the «bookings in the way» answers (a time off or a cancelled day over an existing booking) and the
editing of a group, a session or a time off.

Shot numbers below are the `NN-` prefix of the files. The same-looking rows of «Отпуск и выходные» are the leftovers
of earlier runs of this spec, not a finding.

**Order a person would guess vs the order the app needs.** A new owner who wants «a booking by phone» looks for the
calendar and finds it (`Новая запись` is the big blue button). A person who wants «a day off» looks for it in the
calendar too, but it lives on `/schedule`, under «Отпуск и выходные» at the very bottom of the page.

## 01 Schedule, hours — `/schedule`

Clear: the master at the top, a mode switch, the week with a switch per day, «Выходной» under a day that is off.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                            | Severity | Guess |
| ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 01.1 | 3   | Times are `09:00 AM` / `09:00 PM` although the app and the browser are Russian (the field is the browser's, the kit says so): everywhere else the app writes 24-hour times, here a person sees `01:00 PM` and must count.                 | slows    | kit   |
| 01.2 | 8   | «Шаг записи» (10–60 мин) is above the days and has no explanation: a person does not know it is how often a client can pick a start («09:00, 09:30…»). Six chips ask for a decision a new owner cannot make, the default 30 is right.     | minor    | app   |
| 01.3 | 5   | «Сохранить» and «Отменить» stay greyed out until something changes, and «Отменить» does not say what it cancels (changes on this page, not a booking): next to the bookings screen the same word means something much heavier (see 05.3). | minor    | app   |
| 01.4 | 2   | On the phone the days (7 rows × 2 fields) are a long page; the save bar floats over the rows in the shot and the section «Отдельные даты» is far below. A person who wants «one day off» scrolls past a whole week form to reach it.      | slows    | app   |
| 01.5 | 7   | On the phone «Индивидуальные клиенты / Группы» (241×32, 96×32) and the step chips (70×32) are under 44 high; the trash and «+» icons of an interval are small.                                                                            | minor    | kit   |

## 02 Time off — «Добавить отпуск» (shots 02–04)

Clear: a sheet with two fields and «Сохранить» at the bottom; the list under the button shows the range, the note and
«Удалить».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                         | Severity | Guess |
| ---- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 02.1 | 1   | «Выберите даты» is a field, not a button: a person taps it and a second sheet opens over the first with «Применить» — two sheets and two confirmations («Применить», then «Сохранить») for one range.                  | slows    | kit   |
| 02.2 | 3   | The list shows `вс, 3 янв. – вт, 5 янв.` with no year, then the note in the same line, then a bold «Удалить» with no gap: where the date ends and the note begins is guessed; a vacation across New Year is ambiguous. | minor    | app   |
| 02.3 | 5   | «Удалить» is a bold black word next to the text, same weight as the note; it is easy to hit by mistake while scrolling. It does ask «Удалить этот отпуск?» first.                                                      | minor    | app   |
| 02.4 | 4   | The page does not say what a time off does to bookings already made in that range (it answers only after a failed save); a person cannot know before pressing «Сохранить».                                             | slows    | app   |

## 03 Groups of the group master — `/schedule`, master «Пётр» (shot 05)

Clear: the mode «Группы» is selected for this master, every group is a card: title, days · time · seats, a «…» menu.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                              | Severity | Guess |
| ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 03.1 | 3   | «пн, вт, ср, чт, пт, сб, вс» for a daily group, «до 1 человека»: reads like a list of bugs; «каждый день» and «1 место» would be plain.                                                                     | minor    | app   |
| 03.2 | 2   | Edit, Даты and Удалить hide behind «…» (24×24 on the phone). A person looking for «cancel one lesson» does not guess that it is under «Даты», nor that «Даты» are the _cancelled_ days (see 05.1).          | blocks   | app   |
| 03.3 | 3   | Switching a master between «Индивидуальные клиенты» and «Группы» is one tap on the page and changes what clients can book; nothing says so and nothing asks (not shot after the tap — a guess from the UI). | slows    | app   |
| 03.4 | 7   | The «…» button is 24×24, under the 44 minimum, and sits in the corner of a card whose other parts are not tappable.                                                                                         | slows    | kit   |

## 04 «Новая группа» and «Новое разовое занятие» (shots 06, 08)

Clear: a sheet of fields, «Сохранить» at the bottom, the conflicting group is named in the error («Пересекается с
другим занятием: …»).

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                   | Severity | Guess |
| ---- | --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 04.1 | 8   | Nothing is filled in: no days, no start/end, no seats. A usual group is one hour, the end could follow from the start; «Мест» could start at some number. Four required fields to type before the first group.                   | slows    | app   |
| 04.2 | 1   | The weekday chips «пн вт … вс» look like the other pale labels: not clear they are toggles, and what is selected is a slightly darker pale (in the shot «вт» looks chosen when none is). The error comes only after «Сохранить». | slows    | kit   |
| 04.3 | 3   | «Начало» / «Конец» are native `--:-- --` fields with AM/PM (see 01.1).                                                                                                                                                           | slows    | kit   |
| 04.4 | 4   | A save that conflicts with another group says which one, but the form keeps the whole text and does not point to the time field to change.                                                                                       | minor    | app   |
| 04.5 | 3   | The same sheet is used for «a group» and «a one-off session»: two names for nearly one thing; the one-off lies in a separate list under the groups, and a person who wants «one extra lesson» may add a whole group.             | slows    | app   |

## 05 «Даты» of a group — cancelling one day (shots 10–12)

Clear: the sheet names the group, says «Отменённых дней нет», «Закрыть» is the main button.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                     | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- |
| 05.1 | 1   | The way to cancel one lesson is a menu item called «Даты» and then a plain unframed text «Отменить день» in the middle of a sheet; the title says «отменённые дни», so the first thought is «a list to look at».   | blocks   | app   |
| 05.2 | 4   | «Отменить день» opens a second sheet on top of the first: the first one's title peeks out above the second («Растяжка …: отменённые» over «Отмена занятия»); on the phone two stacked sheets, two ways to go back. | slows    | kit   |
| 05.3 | 5   | Three «cancel» words in two sheets: «Отменить день», «Отменить занятие» (the action) and «Отменить» (just close). A person who wants to close hits the one that cancels.                                           | slows    | app   |
| 05.4 | 5   | The date is a bare `21.12.2026` in a field with no weekday, so a person cannot see it is a Monday on which the group meets; a wrong day answers «В этот день группа не занимается» only after the tap.             | minor    | app   |

## 06 Calendar, the day — `/calendar?date=…` (shot 13)

Clear: the day, arrows, «Сегодня», the master, «День / Неделя», one big blue «Новая запись»; the grid is scrolled to
the first booking.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                       | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- |
| 06.1 | 2   | On the phone the toolbar takes the top third (title, date, master, switch, button) and the grid starts at the middle: the screen's main content is below the toolbar.                                                                | minor    | app   |
| 06.2 | 3   | A booking is a pale blue bar with only the client's name: no time, no status; the status is a colour and the time is read off the axis. A booked, a confirmed and a came look alike in the shot.                                     | slows    | app   |
| 06.3 | 8   | «Новая запись» opens on the **first free time of the day**, not of the time a person tapped; a booking at 15:00 needs the dropdown, though the grid has the 15:00 line right there (tap on empty space is mouse-only, see usage.md). | slows    | app   |

## 07 «Новая запись» (shots 14–16)

Clear: «Время» filled by default with the master and day, «Записать» at the bottom, a disabled button until the client
is chosen.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                                                                        | Severity | Guess |
| ---- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 07.1 | 4   | «Записать» is greyed out and nothing says why (no client chosen). «Клиент» is an empty dropdown with no hint; the way to a new person is a plain «+ Новый клиент» under it.                                                                                                                                           | slows    | app   |
| 07.2 | 1   | After «Новый клиент» the fields are «Телефон», «Имя», and the link in place of the dropdown becomes «Найти клиента в базе» — a person who wanted to type a name first finds that the **phone is asked first** and the base is searched by it. Good for a repeat client, but it is not said why the phone comes first. | minor    | app   |
| 07.3 | 3   | «Время» reads `Маша Мастер · 15 дек., 09:00–09:30`: master, date and time in one line; a long list with the master repeated in each row.                                                                                                                                                                              | minor    | app   |
| 07.4 | 6   | After «Записать» the sheet closes and the booking appears in the grid; no word that it was saved (no message), the person looks for the bar to be sure.                                                                                                                                                               | minor    | app   |

## 08 A booking — the card (shot 18)

Clear: the day, the time (large), the status, the master, the client with a phone, «Позвонить», the main button.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                      | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 08.1 | 7   | «Перенести» (black) and «Отменить запись» (red) are two small words side by side, under 44 high, close to each other: one slip and a person starts a cancel instead of a move; the cancel does ask first (shot 23). | slows    | kit   |
| 08.2 | 2   | The big blue button is «Подтвердить» (a status step), while «Перенести» — what an owner does more often — looks like a label (it is black text, not a button). «Закрыть» next to it is quiet.                       | slows    | app   |
| 08.3 | 3   | «Записан» (the status, in the corner) and «Подтвердить» (the action) say nearly the same to a person: what is the difference? Who is confirmed — the client, the owner?                                             | slows    | app   |

## 09 «Перенос записи» (shots 19–21)

Clear: the client's name under the title, «День» and «Время», «Назад» and «Перенести».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                | Severity | Guess |
| ---- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 09.1 | 8   | The new time is chosen from a list of free times of one day, without the grid: a person does not see the day around (what stands before and after). The old time is not shown.                | minor    | app   |
| 09.2 | 5   | After «Перенести» the sheet closes and the card does too: to change the status the booking is opened again (the spec had to do it). Not obvious to a person who expected to land on the card. | minor    | app   |
| 09.3 | 3   | The client's name is 11 px grey under the title: the one fact that tells which booking is being moved is the least visible.                                                                   | minor    | kit   |

## 10 Cancel a booking (shots 23–24)

Clear: «Отменить эту запись?» with the client's name, «Оставить» and a red «Отменить запись»: the safest screen of
the flow.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                  | Severity | Guess |
| ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 10.1 | 5   | The cancelled booking vanishes from the day grid: no strike-through, no «Отменена» bar, no way seen to bring it back. If it was a slip, a person must book again; no «Отменить действие».       | slows    | app   |
| 10.2 | 6   | After the cancel there is no message in the shot: the bar just disappears. Whether the **client was told** (and how) is not said anywhere on the screen — an owner would ask «а клиент знает?». | slows    | app   |
| 10.3 | 4   | The dialog does not say what happens next to the client (a notice, a refund of nothing). Same as 10.2, asked before the tap.                                                                    | minor    | app   |

## Summary

1. **05.1** — cancelling one lesson of a group hides under «…» → «Даты» → an unframed «Отменить день» in a sheet titled
   «отменённые дни» (with 03.2: the menu is 24×24 and names nothing a person is looking for).
2. **10.1 / 10.2** — a cancelled booking disappears without a trace and without saying whether the client was told;
   no way back.
3. **08.1 / 08.2** — «Перенести» and «Отменить запись» are two small words side by side; the big button is a status
   («Подтвердить»), and the status itself is unclear (08.3).
   Also, for the kit: 01.1 / 04.3 — AM/PM times in a Russian app (one change in `TimePicker`, every screen with a time).
