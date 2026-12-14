# Client booking — walkthrough findings

Run: 2026-12-14, phone only (390×844, ru-RU). Spec: `walkthrough/book.spec.ts`. Shots:
`walkthrough/shots/phone/book/` (not committed).

How it was run: QA seed, `yoga-plus-qa` (hours masters + one group master) and `fitness-b-qa`
(group classes only). The phone is confirmed with `npm run qa -- confirm <phone>` of the back — what
the Telegram bot does; a real person leaves the page, opens the bot and shares their contact.
**Not in the plan's path:** there is no «service» step — a business sells the time of a master, the
services exist only in the cabinet. «Online booking off» and «no free time» are the real page with the
back's answer edited (the seed has no such business): flagged where it matters.

**Before everything else — the page does not open at all (00).** The spec had to edit a request to
get past it, so this is written first.

## 00 Every booking page — `/book/<slug>`

Clear: nothing — a visitor sees «Не удалось загрузить страницу записи.» and a retry button that
cannot help.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 00.1 | 4   | `useBookingData` asks for the times `from = today` … `to = today + maxDaysAhead (31)`; the back accepts at most 31 days with both ends, so `to ≤ today + 30` (`400 to: More than 31 days after from`). On every business, every client gets the error screen. | blocks   | app   |

Not a usability question, a bug — to fix before U8, outside this PR (no `src/` here).

## 01 Time and master — `/book/yoga-plus-qa`

Clear: one heading, one master field, days in a row, the time in big buttons, the disabled «Продолжить»
sits at the bottom; the zone note is plain («Москва, стандартное время (UTC+3)»).

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                          | Severity | Guess |
| ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 01.1 | 1   | Scrambled: it is a field, a row of days, a grid of times and a button — but with no words nothing says «pick a time», and nothing is selected yet apart from the first time (13:30), which looks already chosen.        | slows    | app   |
| 01.2 | 3   | «Любой свободный мастер» lists the same time twice or three times (14:00 ×2, 15:00 ×2, 17:00 ×3) — one per master, with no name. A person sees duplicates and does not know what the difference is.                     | slows    | app   |
| 01.3 | 3   | Among those times sits a group class («17:00 Футбол дети · Пётр · свободно 12 из 12»), a different kind of thing in the same grid, in a larger button; «free 12 of 12» for a kids' football reads as a count of places. | slows    | app   |
| 01.4 | 2   | The first time is preselected and the day 14 is today: a person who wants «tomorrow evening» has to find that the days scroll sideways (the 7th day is cut at the edge, no arrow or hint).                              | minor    | kit   |
| 01.5 | 8   | The day row shows only weekday and number — no month; on a 31-day window the same numbers come twice, nothing says when the month changes.                                                                              | minor    | kit   |

## 02 Master list — sheet from «Мастер»

Clear: a bottom sheet with a search field, a close button, the option that cannot be chosen is greyed
with the reason («Нет свободного времени на 2 недели»).

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                            | Severity | Guess |
| ---- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 02.1 | 7   | The search field opens with «Любой свободный мастер» typed in; a person who types a name has to erase it first. The list is five names — search is noise. | slows    | kit   |
| 02.2 | 7   | The close button is 24×24 and not visible as a button; the sheet is closed more naturally by swiping, which nothing says.                                 | minor    | kit   |

## 03 Contacts, phone not confirmed — `…&contacts=true`

Clear: the chosen time and master are in a card above the form — a person sees what they are booking.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                            | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 03.1 | 2   | The only big button is «Подтвердить телефон в Telegram», yet the screen is a form with «Имя» and «Комментарий»: a person fills the name, looks for «Записаться» and does not find it. Nothing says that a phone is needed and that confirming it is the way to book.      | blocks   | app   |
| 03.2 | 3   | «Подтвердить телефон в Telegram»: a person with no Telegram (or who has it and does not know why they need to open another app to book a haircut) stops here. No reason is given, no alternative («позвонить в бизнес») is offered on this screen — only after a failure. | blocks   | app   |
| 03.3 | 4   | The back button of the browser/phone goes to the time step with the time kept — fine; but the screen has no visible «Назад», the only way back is the system gesture.                                                                                                     | minor    | app   |
| 03.4 | 8   | The name is asked on a form a person has just left to confirm the phone in Telegram — the bot already knows the name of the account. One field less is possible.                                                                                                          | minor    | app   |

## 04 Waiting for Telegram — same url

Clear: a code in big type and the blue «Открыть Telegram» button; a spinner with «Ждём подтверждения…».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                    | Severity | Guess |
| ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 04.1 | 1   | Scrambled: a number, a spinner, a big button — what the code is for is not clear without words; it sits between the comment field and the spinner like part of the form.                                                                                          | slows    | app   |
| 04.2 | 3   | «Бот попросит сверить этот код» — a person does not know what «сверить» means (type? compare?), and the order (tap the button → in Telegram press Start → share the contact → come back) is never written; the page does not say that it will continue by itself. | blocks   | app   |
| 04.3 | 4   | The form fields stay on screen and editable under the code; the name typed here is kept, but the page moves down by 25px when the code appears — the button jumps under the finger.                                                                               | slows    | app   |
| 04.4 | 4   | If the person comes back from Telegram without finishing, nothing says «no answer yet» or how to cancel; the button stays «Открыть Telegram» and there is no way to go back to the form (no «Отмена»).                                                            | slows    | app   |
| 04.5 | 6   | While waiting, the spinner is the only sign of life; the code is the same for 10 minutes and the page does not say it will expire (the expiry arrives as «Ссылка устарела» with no warning).                                                                      | minor    | app   |

## 05 Contacts, phone confirmed

Clear: the confirmed number is shown, «Записаться» is blue at the bottom; «Не ваш номер?» is there.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                       | Severity | Guess |
| ---- | --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 05.1 | 4   | The page changes under the person's finger (the form grows by the phone block, the button changes from «Подтвердить…» to «Записаться») and nothing says «phone confirmed» — no tick, no text, only a number appears. | slows    | app   |
| 05.2 | 7   | «Не ваш номер?» is a 115×40 text link in blue between the fields; it signs the client out of the booking with one tap and no question, then the phone must be confirmed again.                                       | slows    | app   |

## 06 Done — `…&done=true`

Clear: the green tick, «Вы записаны», the big card with the day, the time and the master; «Скопировать
ссылку»; the reminder switches below.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                  | Severity | Guess |
| ---- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 06.1 | 2   | Three things compete: «Открыть запись ›» (a small link in the card), «Скопировать ссылку» (an outlined button) and the switches. A person who wants to leave has no «Готово»; the only «what next» is the line «По ссылке можно перенести или отменить запись». | slows    | app   |
| 06.2 | 3   | «Любой мастер» turned into «Маша Мастер» here with no «вас запишут к…» before — a surprise, but a good one. No address or phone of the business, no way to find the place.                                                                                      | slows    | app   |
| 06.3 | 5   | The only link to move or cancel is the one in the card and the copy button; a person who does not copy it has no other trace of it on this screen, and nothing says where else the booking can be found.                                                        | slows    | app   |
| 06.4 | 7   | The switches «Telegram» and «Email» are 44×26 (below 44px high); what a switch does (a link to the bot, an address field) is not said before it is flipped.                                                                                                     | slows    | kit   |
| 06.5 | 6   | «Запись на номер +7 999 406 75 67» wraps in the middle of the number into two lines.                                                                                                                                                                            | minor    | app   |

## 07 Group class — `/book/fitness-b-qa`

Clear: only one master, so a field with one name; the day with the class shows it with «Пилатес ·
свободно 5 из 6».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                | Severity | Guess |
| ---- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 07.1 | 2   | The heading is «Когда и к кому» and the field is «Мастер», for a class: «к кому» on a fitness class page makes a person think it is a personal session. The master field is a dropdown with a name even when there is no choice that matters. | slows    | app   |
| 07.2 | 3   | The page opens on the first master (Олег Тренер) and shows only his one class; the other master's classes (Лена) are behind the field — a person who wants «пилатес завтра» does not know there is a second master to open.                   | blocks   | app   |
| 07.3 | 3   | «Пилатес · свободно 5 из 6» in a 9px caption under the time: the class name is the most important word and the smallest.                                                                                                                      | slows    | kit   |

The contacts, the phone confirmation and the done screen are the same as 03–06.

## 08 Online booking off — `/book/yoga-plus-qa` (the back's answer edited: `clientSignIn: false`)

Clear: a phone icon, «Онлайн-запись недоступна», «Позвоните в бизнес, чтобы записаться».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                              | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 08.1 | 2   | «Позвоните» — and no number, no button: the seed business has no phone in its public data, so the screen is a dead end. (With a phone it shows «Позвонить …»; not shot, the seed has none.) | blocks   | app   |

## 09 No such page — `/book/no-such-business`

Clear: the words say the page is not there.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                         | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- |
| 09.1 | 4   | «Такой страницы нет» and nothing else: no reason (a typo in the link? the business closed?), no action, no way to ask the business for the right link. | slows    | app   |

## 10 No free time — `/book/yoga-plus-qa` (slots answered empty)

Clear: the days are greyed out, «В этот день нет свободного времени» is under them.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                              | Severity | Guess |
| ---- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 10.1 | 4   | All days are grey and each says «no time»: a person taps through days one by one; there is no «ближайшее свободное время — 21 декабря» and no phone of the business to ask. | slows    | app   |
| 10.2 | 7   | The greyed days are pale grey on white (low contrast), the selected one is blue with a number: the row looks half-switched-off, not empty.                                  | minor    | kit   |

## Could a person who has never booked online finish it?

Only with luck, and not today: the page that fails to open (00.1) aside, they stop at **03.1/03.2**
(the form without a «book» button, and Telegram demanded without a reason), at **04.2** (what the
code is, what to do with it) and, on a group-only business, at **07.2** (the other master's classes
are hidden behind the field). A person with no Telegram stops for good (08/03.2 give no way out).

## Summary

1. **00.1** — the booking page does not load for any business (the request asks for 32 days, the back
   allows 31): a bug, fix first.
2. **03.1 / 03.2 / 04.2** — the phone confirmation: a form with no «Записаться», Telegram demanded
   without a reason, an unexplained code and no list of steps; a person without Telegram has no way out.
3. **08.1 / 07.2** — dead ends: «позвоните» with no number, and classes of the second master hidden
   behind the master field.
