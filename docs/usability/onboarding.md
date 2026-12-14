# Owner onboarding — walkthrough findings

Run: 2026-12-14, phone + desk. Spec: `walkthrough/onboarding.spec.ts`. Shots:
`walkthrough/shots/{phone,desk}/onboarding/` (not committed).

How it was run: a fresh email and a fresh business name each run, nothing from the seed. Path: `/sign-up`
(both steps) → the first screen of the cabinet → `/settings` → `/schedule` → `/team` → `/schedule` again →
Monday on → save → the business's own booking page. Findings below are the same on phone and desk
unless said. **The plan names «services» in `/settings`; the app has none** — a business sells the time of
a master, so the setup is: the master (the owner themself), their hours, the contacts and the reminders.
The sign-up limit of the back (10 an hour from one address) allows 5 runs of this spec an hour.

**The order a person would guess vs the order the app needs.**
Guess: sign up → fill in the business (`/settings`) → set the hours → send the link.
Needed: sign up → **Team: «Я тоже мастер»** → Schedule: hours → send the link. Without the second step
`/schedule` is empty and says «go to the Team page»; without the third the booking page has no times.
Nothing on the first screen of the cabinet says any of this.

## 01 Sign-up, step 1 — `/sign-up`

Clear: three fields, one blue «Продолжить» at the bottom, «Шаг 1 из 2», «Уже есть аккаунт? Войти».

| #    | Q   | What is unclear (what a person would do wrong)                                                | Severity | Guess |
| ---- | --- | --------------------------------------------------------------------------------------------- | -------- | ----- |
| 01.1 | 3   | The password field shows no rule (length): a person finds it out from an error after the tap. | minor    | app   |
| 01.2 | 7   | «Показать пароль» is 20×20, «Войти» 46×32.                                                    | minor    | kit   |

## 02 Sign-up, step 2 — «Ваш бизнес»

Clear: the name, the address of the page with a line «Клиенты будут записываться на localhost:…/book/…»,
the time zone; «Назад» under the button.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                          | Severity | Guess |
| ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 02.1 | 3   | «Адрес страницы записи» with `studiya-krasoty-…` made from the name in Latin letters: a person does not know that it is their link, that it is shown to clients, or that it can be changed later (it cannot, see 04.1). | slows    | app   |
| 02.2 | 3   | The time zone is picked from the browser and written as «Индокитай (UTC+7) · Bangkok»: Russian, a number and an English city in one line. A person in Moscow would see their own zone, but must still check it.         | minor    | app   |
| 02.3 | 4   | The button is «Создать аккаунт» but the page is «Ваш бизнес»; an address already taken is said under the field («Этот адрес занят») and the error does not suggest another one.                                         | minor    | app   |

## 03 The first screen of the cabinet — `/`

Clear: the business name, today's date, «No bookings today», one big blue button, «Your booking page».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                                             | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- |
| 03.1 | 3   | **The whole cabinet is in English right after a sign-up made in Russian**: the account is created with the back's default language, the page follows the account. A person who reads only Russian loses every word; the globe in the header is the only way back and nothing points to it. | blocks   | app   |
| 03.2 | 2   | The main action is «Share the link» — for a business with no master and no hours. The person shares a page that cannot take a booking. Nothing says «first, add yourself as a master» (the order above).                                                                                   | blocks   | app   |
| 03.3 | 8   | A new business starts with an empty «Today»: no checklist («1. master, 2. hours, 3. contacts, 4. send the link») and no progress; every step is found by trying the menu.                                                                                                                  | slows    | app   |
| 03.4 | 7   | On the phone the menu is a button with three lines, 40×40, no word; «Share the link», «Copy link» 40px high. On the desk the nav items are 32px high.                                                                                                                                      | minor    | kit   |

## 04 `/settings`

Clear: the booking link at the top with «Copy link»; contacts and reminders are forms with a disabled «Save».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                           | Severity | Guess |
| ---- | --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 04.1 | 4   | «Name» and «Time zone» look like text and are text: a typo in the name, or a wrong zone chosen at sign-up, cannot be fixed here, and nothing says so or where to go.                                                                                     | slows    | app   |
| 04.2 | 3   | «Business settings» holds nothing a new owner must do first, but opens as the obvious next step (it is last in the menu). The two «Save» buttons belong to different forms; a person who changes a phone and a reminder presses one and loses the other. | slows    | app   |
| 04.3 | 3   | The phone field opens with «🇺🇸 +1» for a business in a zone with +7: a person types the number as they know it, without a code, and gets an error or a wrong country.                                                                                    | slows    | app   |
| 04.4 | 3   | «Contacts for clients — Clients see them when online booking isn't available»: the owner does not know when it «isn't available» (Telegram of the bot off) and treats the form as optional.                                                              | minor    | app   |
| 04.5 | 7   | The reminder chips are 32px high (112–131 wide); «24 hours before» is selected already, and nothing says that 24 hours is a default that is being used.                                                                                                  | minor    | kit   |

## 05 `/schedule` before there is a master

Clear: the page says why it is empty.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                   | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- |
| 05.1 | 2   | «There is no schedule to edit yet. Add one on the Team page.»: «Team page» is plain text, not a link; the owner thinks of themself as «the owner», not as «a schedule» — the word is not theirs. | blocks   | app   |

## 06 `/team`, alone — the owner's row

Clear: the owner is a row with a role tag; «Add to the team» is the blue button.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                                 | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- |
| 06.1 | 2   | The way to «take clients» is an outlined 32px button «I'm a master too» under a grey line that already says «Clients will be able to book with you» — the line reads as a fact, and the button as a footnote. «Add to the team» (blue) looks like the step to take; it is not. | blocks   | app   |
| 06.2 | 3   | «Master» means a person who works with clients (a hairdresser, a trainer), but also the word on the page when the owner is the only one; a person who runs a yoga studio does not call themself a master.                                                                      | slows    | app   |
| 06.3 | 6   | After the tap the button turns into «Takes clients» with no word that it worked and no way to undo it on the page (the row becomes plain text).                                                                                                                                | slows    | app   |

## 07 `/schedule` with a master

Clear: tabs «One-to-one / Groups», a step in minutes, seven days with a switch each, «Day off» under the off ones, «Save» and «Cancel» at the end of the week, then «Separate dates» and «Time off».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                              | Severity | Guess |
| ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 07.1 | 2   | Every day starts as «Day off»: a new owner must switch five or six days on one by one, each time opening an interval 09:00–18:00; no «Mon–Fri 9–18» in one tap, no «copy to the other days».                | slows    | app   |
| 07.2 | 3   | «One-to-one» / «Groups»: which one is mine is not said (a barber is one-to-one, a yoga class is groups); the choice changes the whole page and is made on a tab that looks like a filter, before the hours. | slows    | app   |
| 07.3 | 3   | «Booking step 30 min» next to «Weekly hours»: the step is the distance between start times a client sees, not the length of a service; a person guesses the opposite and sets 60 min to be «safe».          | slows    | app   |
| 07.4 | 6   | After «Save» the button shows a spinner and then goes pale: nothing says «Saved». (The desk keeps the button next to «Cancel» in one row, the phone pins it in a bar.)                                      | slows    | app   |
| 07.5 | 7   | The switches are 36×22; the interval's «remove» and «add» icons are 20×20 and carry no word; the time fields are 113×23. The step buttons and tabs are 32px high.                                           | slows    | kit   |
| 07.6 | 1   | Scrambled (phone): a column of seven identical rows with a switch each — it is not clear which row is a day and which is the hours; the order «Mon … Sun» is only in words.                                 | minor    | app   |

## 08 The business's own booking page — `/book/<slug>`

Clear: «When and with whom», the days in a row, the times, «Continue» — what the owner promised to a client.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                 | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- |
| 08.1 | 4   | Opened by the owner it is the client's page with no mark that it is theirs: no «this is how clients see you», no «back to the cabinet»; a person who came to check lands in a page with no way back except the system gesture. | slows    | app   |
| 08.2 | 3   | The language of the page is the owner's (English); the clients' will follow their own browser. The owner cannot see what the client sees without changing their own language.                                                  | minor    | app   |
| 08.3 | 4   | Not shot (the spec does the full path): what a client sees **before** the master exists — the code has a «no masters» screen; the owner sees it only if they send the link at step 03.                                         | slows    | app   |

## Summary

1. **03.1** — an account made in Russian speaks English in the cabinet at once; a Russian-only owner is lost on the first screen.
2. **03.2 / 05.1 / 06.1** — the setup order is hidden: «Share the link» is offered first, `/schedule` sends the
   owner to a page by plain text, and the one button that makes the owner a master is a small outlined one under a line that already says it is done.
3. **07.1 / 07.2 / 07.3** — hours: every day starts off, one by one; «One-to-one / Groups» and «Booking step» are not in the owner's words.
