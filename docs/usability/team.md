# Team: invite and accept — walkthrough findings

Run: 2026-12-14, phone + desk (desk: the owner's part only, then the invitation is revoked). Spec:
`walkthrough/team.spec.ts`. Shots: `walkthrough/shots/{phone,desk}/team/` (not committed). Desk shots were not
looked at one by one: the owner's screens are the same as on the phone in a wider column.

How it was run: the QA owner (`owner.qa`, «Студия Йога Плюс Центр»), real back. Path: `/team` → «Добавить в команду»
→ «Мастер без входа» → «Добавить в команду» → «Пригласить по ссылке» → role «Админ», a note → «Создать ссылку» →
copy → «Готово». Then a guest in a new browser context (phone, `ru-RU`) opens the link → signs up → lands in the
cabinet → opens the same link again → opens a made-up token.

Two things about the run itself, not about the app: the link the back makes starts with `http://localhost:5173`
(its own idea of the front's address), so the spec opens only its path on the dev server; and a headless browser has
no clipboard, so shot 08 shows «Не удалось скопировать…» — not a finding. The text of that message was read: it says
what to do («Выделите ссылку и скопируйте её»).

## 01 The team — `/team` (shots 01, 04, 09)

Clear: one big blue «Добавить в команду» at the top right; every person has a name, a role chip and one action.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                                                                        | Severity | Guess |
| ---- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 01.1 | 3   | «Без входа» (a chip on every master who has no account) is a technical word: a person reads it as «cannot enter» and does not link it with «this master does not use the app, you book their clients yourself».                                                                                                       | slows    | app   |
| 01.2 | 2   | Every master without an account has its own outlined «Пригласить» button: seven masters = seven identical buttons in a column; the page is a long wall of buttons, and which of them is the main action of the page is not clear against the blue «Добавить в команду».                                               | minor    | app   |
| 01.3 | 3   | An invitation is shown as a person: a name from the note («Админ 014899»), the chip «Админ», the chip «Приглашён», and «Пригласил(а) Олег Владелец · Действует до 21 дек., 18:26» that wraps at the edge. The word «Админ» is there twice, and nothing says the person has not joined yet except a small orange chip. | minor    | app   |
| 01.4 | 5   | An invitation row has only «Отозвать»: the link is shown once (shot 07), so if it was not copied the owner cannot see it again; the page does not say «lost the link — revoke and make a new one».                                                                                                                    | slows    | app   |
| 01.5 | 7   | «Добавить в команду» is 179×32, «Я тоже мастер», «Отозвать», «Пригласить» are 32 high on the phone.                                                                                                                                                                                                                   | minor    | kit   |

## 02 «Добавить в команду» — the choice (shot 02)

Clear: a sheet with two options.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                                                                             | Severity | Guess |
| ---- | --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 02.1 | 1   | Two same-looking outlined buttons with a long two-part sentence each: «Пригласить по ссылке — человек будет сам входить» and «Добавить мастера без входа — записывать к нему клиентов». The first words are the action, the part after the dash is the reason, set in the same weight; at a glance the buttons read alike. | slows    | app   |
| 02.2 | 3   | «Человек будет сам входить» / «без входа»: «входить» means «sign in» here, but the owner thinks of «вход» as «door/entrance». A plain version: «Человеку нужен свой аккаунт» / «Клиенты записываются к нему, аккаунт не нужен».                                                                                            | slows    | app   |

## 03 «Мастер без входа» (shot 03)

Clear: one field «Имя», «Добавить» as the main button.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                      | Severity | Guess |
| ---- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 03.1 | 4   | After «Добавить» the master has no hours, so no client can book them; the sheet and the new row say nothing about «next: set the hours on the Schedule page» (same gap as 03.1 of `onboarding.md`). | slows    | app   |

## 04 «Пригласить в команду» — the form and the link (shots 05–08)

Clear: «Роль» with two radios, a note, «Создать ссылку» as the main button; after it one paragraph «Отправьте эту
ссылку… сработает один раз, до …, и показывается только сейчас» and a field with the link and a copy icon.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                                                                | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 04.1 | 3   | «Админ» and «Мастер»: the sheet does not say what each can do (can an admin see money? change hours? remove people?). The owner decides blind; «Админ» is pre-selected, i.e. the one with more rights.                                                                                                        | slows    | app   |
| 04.2 | 3   | «Для кого (необязательно)» does not say why: it is only a label in the list afterwards. A person types a name, an email or leaves it empty; a few invitations in the list then differ only by it.                                                                                                             | minor    | app   |
| 04.3 | 6   | The link is the **only** feedback of «Создать ссылку»; the field shows the start of the URL, its end (the token) is cut off; the copy icon is small and a bare icon without a word. Whether it was copied is shown only after the tap (the shot has the headless error, the success state was not looked at). | slows    | kit   |
| 04.4 | 4   | «Готово» closes the sheet with no check that the link was copied or sent; the paragraph warns «показывается только сейчас» but «Готово» looks like a safe button (see 01.4).                                                                                                                                  | slows    | app   |
| 04.5 | 3   | «Сработает один раз, до 21 дек., 18:28»: a date without a year and a time of day in the same sentence; the time zone is the business's, not said.                                                                                                                                                             | minor    | app   |
| 04.6 | 8   | Sending the link is left to the owner: no «Поделиться» (the phone's share sheet), no «Скопировать» as a text button — on a phone, copying and then switching to a messenger is three steps that could be one.                                                                                                 | slows    | kit   |

## 05 The invitation page — `/invite/<token>` as a guest (shot 10)

Clear: «Вступить в «Студия Йога Плюс Центр»», one line «Олег Владелец приглашает вас в роли администратора», three
fields, one blue «Создать аккаунт и вступить» at the bottom, «Уже есть аккаунт? Войти». The best screen of the flow.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                         | Severity | Guess |
| ---- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 05.1 | 3   | «В роли администратора» does not say what the person will be able to do or see. Someone who got the link from a stranger cannot judge whether to join.                                                                 | minor    | app   |
| 05.2 | 3   | The password field has no rule («Минимум 8 символов» shows only after a failed tap: seen once, when the form was sent empty in an earlier run of the spec).                                                            | minor    | app   |
| 05.3 | 7   | «Показать пароль» is 20×20 (same as 01.2 of `onboarding.md`); the language button is 89×40.                                                                                                                            | minor    | kit   |
| 05.4 | 4   | A person who already has an account signs in through «Войти» in the small line under the button; the tap area is the word alone. After sign-in the invitation must be accepted — that path was not walked in this run. | minor    | app   |

## 06 The first screen of the invitee — `/` (shot 13)

Clear: the business name, today's bookings of the business, a blue «New booking» (shown here in English).

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                       | Severity | Guess |
| ---- | --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 06.1 | 3   | **The whole cabinet is in English** although the invitation page was in Russian and the person signed up in Russian (the sign-up by invitation sends no language: fix F1 of the plan). «Today, Mon, December 14», «Master: Маша Мастер · Ended» mixes two languages. | blocks   | app   |
| 06.2 | 1   | Nothing says «you joined as an admin of «Студия Йога Плюс Центр»»: no welcome, no first step; the page is the same as for the owner, with other people's bookings and a «Your booking page» block with a bare URL.                                                   | slows    | app   |
| 06.3 | 4   | The screen is the same as an everyday one, so the person cannot tell that the invitation worked except by the business's name in grey at the top.                                                                                                                    | slows    | app   |

## 07 A used or unknown link (shots 14–15)

Clear: «Приглашение больше не действует» and one paragraph: «Им уже воспользовались, его отменили или истёк срок.
Попросите у пригласившего новую ссылку.» (shown in English here for the same reason as 06.1).

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                   | Severity | Guess |
| ---- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 07.1 | 4   | A dead end: no button (to the cabinet or to sign-in); the invitee who opened the link a second time by mistake — it is a used one — sees «no longer works» and is left on a blank page, though they are in the team and signed in.                               | blocks   | app   |
| 07.2 | 4   | The same text for «used by me», «revoked» and «expired»: the person who joined cannot tell that it is **their** link that was used; the paragraph names three reasons and does not say which. Shot 15 (a made-up token) is the same screen; not compared by eye. | slows    | app   |

## Summary

1. **06.1** — the invitee's cabinet is in English after a Russian invitation and sign-up (needs fix F1 for the
   sign-up by invitation too; it is already in the plan).
2. **07.1** — a used link ends on a page with no next step, also for someone who is already in the team.
3. **04.1 / 04.4 / 01.4** — the owner picks a role without knowing what it allows, and the one-time link is lost with
   one tap on «Готово» (and then there is only «Отозвать»).
