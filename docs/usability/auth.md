# Sign-in, reset, language — walkthrough findings

Run: 2026-12-14, phone + desk. Spec: `walkthrough/auth.spec.ts`. Phone shots were looked at one by one;
the desk ones only through their JSONs (same screens, same markup, wider column).

Limits of this run: the back's mail is not reachable from a spec, so the reset link is shot with made-up
tokens (a malformed one and a well-formed one the back doesn't know). **The «new password» form itself
(a valid link) was not seen** — it is the one auth screen left for a manual check.

## 01 Sign-in — `/sign-in`

Clear: a title, two fields, one big blue button at the bottom, «Создать аккаунт» / «Забыли пароль?» as links.

| #    | Q   | What is unclear (what a person would do wrong)                                                 | Severity | Guess |
| ---- | --- | ---------------------------------------------------------------------------------------------- | -------- | ----- |
| 01.1 | 7   | The «show password» eye is 20×20; «Забыли пароль?» and «Создать аккаунт» are links 32 px high. | minor    | kit   |

## 02 Sign-in, wrong password — `/sign-in`

Clear: the email stays, the password is hidden, the button is still there.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                                                                                                                                                                                         | Severity | Guess |
| ---- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 02.1 | 4,6 | The error is a small red line between «Забыли пароль?» and the button; neither field is marked. Someone who looks at the fields sees nothing wrong and taps again. The page draws the line itself and passes `error` to the fields only from zod, so the fix is in the app (`form.setError` on a 401), not in the kit. | slows    | app   |
| 02.2 | 4   | After a wrong password the next step is not offered: «Забыли пароль?» is right there but plain, not tied to the error.                                                                                                                                                                                                 | minor    | app   |

## 03 Cabinet after sign-in — `/`

Clear: today's date, «Сегодня записей нет» with an icon, the link to the booking page.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                             | Severity | Guess |
| ---- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 03.1 | 2   | Two solid blue buttons one above the other — «Поделиться ссылкой» (narrow) and «Новая запись» (wide). A new owner can't tell which one is the next step.   | slows    | app   |
| 03.2 | 3   | «localhost:5190/book/yoga-plus-qa» is shown raw (a slug in a URL) next to «Скопировать ссылку»; fine in prod with a real domain, still a technical string. | minor    | app   |

## 04 Menu (phone) — `/`

Clear: icons beside words, the current page is filled, groups are split by lines, the close is a cross.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                     | Severity | Guess |
| ---- | --- | ---------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 04.1 | 5,7 | «Выйти» is plain text at the bottom right, in the same row as the language, 49×40; next to it the language row is the same weight. | minor    | app   |
| 04.2 | 7   | The close cross is 24×24.                                                                                                          | minor    | kit   |

## 05 Forgot password — `/forgot-password`

Clear: one field, one big button; the scrambled shot reads as «title, text, field, button».

| #    | Q   | What is unclear (what a person would do wrong)                                                                                 | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- |
| 05.1 | 4   | No «back to sign-in» on this screen (it appears only after sending). Someone who came by mistake has the logo and the browser. | slows    | app   |

## 06 Sent — `/forgot-password`

Clear: says where the letter went and how long the link lives; «Назад ко входу» is there.

| #    | Q   | What is unclear (what a person would do wrong)                                                                                                        | Severity | Guess |
| ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----- |
| 06.1 | 2,7 | The only big button is the pale, disabled «Отправить ещё раз (60 с)»; it reads as broken. The real next step — open the mail — has no pointer.        | slows    | app   |
| 06.2 | 3   | «Если аккаунт с адресом … есть, мы отправили» — the hedge is for security, but a person reads it as «maybe it was sent». The address isn't set apart. | minor    | app   |

## 07 Reset link: malformed — `/reset-password`, 08 well-formed but unknown token

Clear: a title that says what happened, one sentence, one big button «Запросить новую ссылку». The unknown token gets its own title («устарела или уже использована») and says why.

| #    | Q   | What is unclear (what a person would do wrong)                                       | Severity | Guess |
| ---- | --- | ------------------------------------------------------------------------------------ | -------- | ----- |
| 07.1 | 3   | «Ссылка недействительна» is stiff; a person doesn't know if they did anything wrong. | minor    | app   |

## 09 Language — the globe in the header

Clear: a globe plus the current language's own name; the list shows each language in itself, so it can be found without reading Russian.

| #    | Q   | What is unclear (what a person would do wrong)                                     | Severity | Guess |
| ---- | --- | ---------------------------------------------------------------------------------- | -------- | ----- |
| 09.1 | 1,7 | The list doesn't mark the current language (only a darker weight); rows are 60×38. | minor    | kit   |

## Summary

1. **02.1** — a wrong password shows a small red line and nothing on the fields.
2. **06.1** — after «send» the only big button is disabled; nothing says «open your mail».
3. **03.1** — two blue buttons on the first screen of a new owner; unclear which is the next step.

Tool notes from this run (for later walkthroughs): the back allows 5 password checks per account and
15 minutes, right or wrong, so a spec that signs in must use an owner of its own per project; a run
with a wrong and a right password spends 2, so two runs fit in a window and the third fails; popups and sheets are shot on the screen, not full page.
