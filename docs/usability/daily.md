# Daily work and notifications — walkthrough findings

Run: 2026-12-14, phone + desk (the master part: phone only). Spec: `walkthrough/daily.spec.ts` (two tests).
Shots: `walkthrough/shots/{phone,desk}/daily/` (not committed). Desk shots were not looked at one by one: the
screens are the same in a wider column; the calendar there shows every master's column and has no master picker.

How it was run: the QA owner (`owner.qa`) on `/` → `/calendar` (next day, another master, the week) → `/clients`
(the list, a part of a name, a phone, nobody found) → a client's card → «Редактировать» → `/notifications`.
Then a master: made in the same run (a master without a login on `/team`, then an invitation for their schedule,
accepted by a guest context), looking at `/`, `/calendar`, `/schedule`, `/clients`, `/notifications` and, by
typing the address, `/team`. Nothing was subscribed on `/notifications`. Not walked: sign-in of an already
existing master (the seed has none), the menu of the master's cabinet, a client created from `/clients`.

**The seed's clients are many** (every earlier walkthrough run left «Клиент NNNNNN»): the list findings below were
read with that in mind — 20 rows and «Показать ещё» are what a real busy business has too.

## 01 Today — `/` (shot 01)

Clear: the business name, «Сегодня, пн, 14 декабря», one card per booking with the time first and large, a badge
«Следующая», a blue «Новая запись», a block «Ваша страница записи» with «Скопировать ссылку».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 01.1 | 2   | The day's list is in time order and the finished ones come **first** («Прошла» ×3), so the one that matters — «Следующая» — is the last card and, on a busy day, below the fold together with «Новая запись». | slows    | app   |
| 01.2 | 3   | A card reads «Клиент Проход · Мастер: Маша Мастер · Прошла»: the client's name, the master and the state in one grey line that wraps; no phone, no status of the booking itself («Записан» / «Подтверждена»). | minor    | app   |
| 01.3 | 8   | «Ваша страница записи» shows `localhost:5190/book/yoga-plus-qa` as plain text (not a link): to see how it looks to a client a person must copy it and paste it into the address bar; there is no «Открыть».   | minor    | app   |
| 01.4 | 1   | For an empty day (the master's, shot 14) the screen is an icon, «No bookings today» and «New booking»; nothing for a **new** person says that without hours nobody can book (see 06.2).                       | slows    | app   |

## 02 Calendar — another day, another master, the week (shots 02–05)

Clear: arrows and «Сегодня», a master picker, «День / Неделя», one big «Новая запись» (same screen as in
`first-booking.md`).

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                | Severity | Guess |
| ---- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 02.1 | 1   | The week view on the phone shows about two and a half days (`пн`, `вт`, half of `ср`); the rest is a sideways scroll with no hint (no arrow, no cut-off text that says «more»).                                                               | slows    | app   |
| 02.2 | 6   | After «Неделя» the switch still looks as if «День» were chosen (the pale-blue chip is on «День» in shot 05) while the title and the columns changed. If it is not only the screenshot taken in the middle of the animation, the tab is wrong. | slows    | kit   |
| 02.3 | 3   | A master with no hours (Катя at weekends, a new master) is an empty grid with no words: «no hours — set them on the Schedule page», or at least «выходной», is missing, so an empty column reads as «free all day».                           | slows    | app   |
| 02.4 | 7   | The arrows are 32×32, «Сегодня» 88×32, «День / Неделя» 32 high.                                                                                                                                                                               | minor    | kit   |

## 03 Clients — the list and the search (shots 06–09)

Clear: «Клиенты», «Добавить клиента», a search field with the hint «Имя или телефон», one row per client with
a name and a phone, a chevron.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                   | Severity | Guess |
| ---- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 03.1 | 2   | The list is alphabetical, 20 rows, then a plain «Показать ещё» at the end. For daily work («who was here yesterday», «who is new») there is no other order and no row says when the client last came.                                                            | slows    | app   |
| 03.2 | 4   | The search finds by a part of a name and by a part of a phone (both worked) and says «Никого не нашли — Попробуйте другое имя или номер телефона» for nothing: a good, plain answer. But it does not offer «Добавить клиента с этим именем/номером» right there. | minor    | app   |
| 03.3 | 8   | No count («Клиентов: 41»), no filter «неявки / новые».                                                                                                                                                                                                           | minor    | app   |

## 04 A client's card (shot 10, 12)

Clear: the name as the title, a phone button, «Написать в Telegram», «Редактировать», two numbers «Визиты /
Неявки», «История» with date, master and a status chip.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                                            | Severity | Guess |
| ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 04.1 | 2   | Three outlined buttons of the same weight stack on top of the numbers: the phone number (a call, not shown as a call), Telegram, «Редактировать». The most natural next step — **«Записать этого клиента»** — is not on the card; a person goes to the calendar and types the name again. | blocks   | app   |
| 04.2 | 3   | «Визиты 0» next to a history of two bookings: both are «Записан» (never marked «Состоялась»), so «0» is right for the app and wrong for the owner. The card does not say that visits count only the marked ones.                                                                          | slows    | app   |
| 04.3 | 3   | The note appears as a bare line under the numbers, with no label; a note and a name are the same in the same black text.                                                                                                                                                                  | minor    | app   |
| 04.4 | 8   | A booking in the history does not look like a link: the row has no chevron, unlike the rows of the client list (not tapped in this run); the way to the booking (calendar → day → booking) is long.                                                                                       | slows    | app   |
| 04.5 | 7   | The three buttons are 32 high on the phone.                                                                                                                                                                                                                                               | minor    | kit   |

## 05 «Изменить клиента» (shot 11)

Clear: three fields, «Сохранить» as the main button; after saving the card shows the new note at once.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                              | Severity | Guess |
| ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 05.1 | 3   | The phone is `+7 9990000001` in the field and `+7 999 000 00 01` on the card: the same number written two ways, the field's flag and country chip is 40×22. | minor    | kit   |
| 05.2 | 5   | Changing a phone is as easy as a note; nothing says that bookings and reminders go to the new number.                                                       | minor    | app   |

## 06 A new master's own cabinet (shots 14–19, phone)

Clear: «Today», the business's name in grey, a big «New booking» — the first screen is the same as the owner's,
without the owner's parts.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                                              | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 06.1 | 3   | **All in English** after a Russian invitation and sign-up (see `team.md` 06.1, fix F1): «No bookings today», «Schedule», «Day off», «Add time off»; the business name is the only Russian word.                                                                                             | blocks   | app   |
| 06.2 | 1   | The master's first screens say nothing about the first step: «No bookings today» and a button «New booking»; the schedule page (shot 16) has **all seven days off** and nothing tells them that clients cannot book until they turn the days on. Same gap as `onboarding.md` for the owner. | blocks   | app   |
| 06.3 | 4   | The master types `/team` and lands on Today with no word about why (shot 19): the page just is not there. For the menu this is right (there is no link), for a link sent by someone it is a silent redirect.                                                                                | minor    | app   |

## 07 Notifications — `/notifications` (shot 13)

Clear: «Как со мной связаться» with Email (and the address) and Telegram, each a switch; «О чём сообщать» with one
switch and the line «Иначе — только о записях к вам».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                                                                                             | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- |
| 07.1 | 3   | «Telegram» is a bare switch, off, with no line like Email's address: what happens when it is turned on (a bot opens? a code is asked?) is not said, so a person is afraid to try it. The «push» row of the plan was not on the page in the headless browser (probably hidden when push is unsupported) and the page says nothing about it. | slows    | app   |
| 07.2 | 8   | The switches are on or off at once: no «Сохранить», and no word after a tap that it was saved (not tapped in this run: the spec only looks). A person cannot tell «saved» from «waiting».                                                                                                                                                  | minor    | app   |
| 07.3 | 7   | The switches are 44×26.                                                                                                                                                                                                                                                                                                                    | minor    | kit   |
| 07.4 | 3   | «Обо всех онлайн-записях бизнеса / Иначе — только о записях к вам»: the hint is a negation of the title, and «онлайн-записи» are those made by clients themselves — a master who reads «о записях к вам» may think of bookings by hand.                                                                                                    | minor    | app   |

## Summary

1. **06.1 / 06.2** — a new master lands in an English cabinet whose schedule has every day off, and nothing says
   what to do first (06.1 needs F1 for the sign-up by invitation; 06.2 is the same missing «first step» as for the
   owner in `onboarding.md`).
2. **04.1** — a client's card has no «Записать»: the natural next step is not there (and 04.4: nothing in the
   history is tappable).
3. **01.1 / 02.1 / 02.3** — the daily screens hide what matters: finished bookings come first on Today, the week
   view hides most of its days, and an empty column does not say it has no hours.
