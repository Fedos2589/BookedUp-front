# Client move and cancel — walkthrough findings

Run: 2026-12-14, phone only (390×844, ru-RU). Spec: `walkthrough/manage.spec.ts`. Shots:
`walkthrough/shots/phone/manage/` (not committed).

How it was run: QA seed, `yoga-plus-qa`. A booking is made first (as in `book.md`), then the
done screen's card → the manage link → move → the business page as the signed-in client → «Мои записи»
→ cancel → the private link of the cancelled booking. The spec trims the times request by a day
(finding 00.1 of `book.md`, fix F0 of the plan); without it nothing here opens.
**Not shot:** a link that «expired» — the back has no expiry, a dead link is an unknown or
malformed token (09, 10).

## 01 The private link — `/book/<slug>/manage/<token>`

Clear: one heading, a big card with the day, the time and the master, a blue «Изменить время» and a
red text «Отменить запись» (not a second solid button).

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                   | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- |
| 01.1 | 3   | The tag says «Создана» — a person booked and sees «created»; it is not «подтверждена» and nothing says who confirms and whether they must do anything.                                           | slows    | app   |
| 01.2 | 7   | «Отменить запись» is a plain red text (358×40, no outline): it reads as a label, not a button, and is easy to miss — or, the other way, to hit by mistake right under «Изменить время».          | minor    | kit   |
| 01.3 | 3   | «Telegram» is already switched on, «Email» off, and the person never turned on anything; why a Telegram reminder is on (the phone was confirmed through it) is not said. The switches are 44×26. | slows    | app   |
| 01.4 | 8   | The page does not say how to reach the business (no phone, no address) — someone who cannot move online has nowhere to turn.                                                                     | slows    | app   |

## 02 Move: times — «Изменить время»

Clear: «Назад» is under the button; only this master's times are shown; the button is «Перенести».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                | Severity | Guess |
| ---- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 02.1 | 2   | The page keeps the old card under «Ваша запись» and a second heading «Выберите день и время» under it: it is not clear which time is the current one and that the picked one will replace it. | slows    | app   |
| 02.2 | 4   | «Перенести» is disabled until a time is picked, with no hint why (the button just looks pale); nothing is preselected, unlike on the booking page.                                            | slows    | app   |
| 02.3 | 4   | After «Перенести» the page goes back to the card with the new time, no word that it worked (no toast, no «Запись перенесена»): a person compares the numbers themselves.                      | slows    | app   |
| 02.4 | 5   | The move happens at once and cannot be taken back except by moving again (the old time may be gone); the person is not asked «перенести на 20:00?».                                           | minor    | app   |

## 03 «Мои записи» on the booking page — `/book/<slug>` as the signed-in client

Clear: a card with the day, the time and the master and an arrow — it is a link.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                            | Severity | Guess |
| ---- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 03.1 | 2   | The page is called «Когда и к кому» and under it comes «Мои записи» above the master field: a person who came to cancel sees a new booking form first, and the heading does not match what they look for. | slows    | app   |
| 03.2 | 1   | Scrambled: a card with an arrow, and then a form — the card does not say that this is already booked (it looks like a suggestion). The status tag is not on the card.                                     | slows    | app   |

## 04 «Мои записи» → one booking — `/book/<slug>/my/<id>`

Clear: the same as 01.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                               | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- |
| 04.1 | 4   | No way back to the business page from here (no «Назад», no logo link on the public page): a person who opened the wrong booking has only the system gesture. | slows    | app   |

## 05 Cancel: the question

Clear: the question, the red «Да, отменить», a close cross.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                         | Severity | Guess |
| ---- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 05.1 | 5   | «Отмена» (grey) next to «Да, отменить» (red): «отмена» means «don't cancel», but a person reads it as «cancel the booking»; the first word the eye catches is «Отмена». Which time is being cancelled is not repeated. | blocks   | app   |
| 05.2 | 7   | «Отмена» is 57×40 and «Закрыть» 24×24.                                                                                                                                                                                 | minor    | kit   |

## 06 Cancelled

Clear: the tag «Отменена» on the card.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                | Severity | Guess |
| ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 06.1 | 2   | The page has a card and nothing else: no «Записаться снова», no link to the business page — a dead end. A person who cancelled by mistake has to find the booking page alone. | blocks   | app   |
| 06.2 | 4   | The only sign of success is the changed tag in a card that looks the same (grey, the same time); no «Запись отменена» text, no word about whether the master was told.        | slows    | app   |

## 07 Link that leads nowhere — unknown token (10) and malformed (11)

Clear: «Эта ссылка не работает».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                     | Severity | Guess |
| ---- | --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 07.1 | 4   | A heading and nothing else: no business name (the token is unknown, so it cannot), no reason (was the booking cancelled? the link cut off by a messenger?), no action, no way to the booking page. | blocks   | app   |

## 08 «My booking» as a guest — `/book/<slug>/my/<id>`

Clear: «Подтвердите телефон», a code, the blue «Открыть Telegram».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                 | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- |
| 08.1 | 3   | The page does not say why the phone is needed («чтобы показать вашу запись»); it starts a login in the bot on opening, with no tap — a person who is only looking at a link already has a code waiting.                        | slows    | app   |
| 08.2 | 4   | The same code and bot steps as in `book.md` 04: «сверить» is unexplained, no «Отмена», no way back. If the phone is another one, the answer is «Эта запись не ваша или её уже нет» with no hint that the number is the reason. | slows    | app   |

## Summary

1. **05.1 / 06.1** — cancel: «Отмена» next to «Да, отменить» reads backwards, and after a cancel the page is
   a dead end with no «Записаться снова».
2. **07.1** — a dead link: a heading and nothing else, no business, no reason, no way on.
3. **02.1 / 02.3** — move: the old time and the choice share one page, and the result of «Перенести» is
   told by nothing but the changed numbers.
