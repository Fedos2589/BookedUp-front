# Подтверждение email — фронт — план

Скоп прогона: F1–F4 (бэк B1–B3 делается в другом окне)
Ветка эпика: `epic/email-verification`

> **Исполнителю (Sonnet):** одна задача = одна свежая сессия (`/clear`), без субагентов. Сначала прочитай скиллы
> `front-api`, `front-cabinet`, `front-design`. Тесты сначала красные. Только TedUI, строки — en и ru. Задача
> оказалась больше — остановись и предложи разбиение. Проверка прошла — отметь галочку, закоммить, не пушь.

**Цель:** страница по ссылке из письма, плашка «Подтвердите email» в кабинете и исправление адреса.

**Спека и парный план:** BookedUp-back `docs/superpowers/plans/2026-12-25-email-verification-back.md`
(решения — там). Начинать, когда смержены B1–B3; выкладывать сразу за ними. B4 выходит позже фронта.

**API бэка:** `POST /auth/email-verification/confirm { token }` → 204 / 404 `verifyLinkInvalid`;
`GET /me` → `confirmEmail: boolean`; `POST /me/email/verification` → 204 / 429 / 5xx (письмо не ушло);
`PUT /me/email { email, password }` → 204 / 409 `field: 'email' | 'password'` / 429.

## Задачи

### - [x] F1. Клиент API и страница `/verify-email`

**Файлы:** сгенерированный клиент (`npm run api:generate`), `src/app/router.tsx`, новые
`src/pages/auth/VerifyEmailPage.tsx` и `verifyEmail.test.tsx`, локали; фикстуры с ответом `GET /me` —
`src/test/fakeApi.ts`, `e2e/support.ts` и e2e-спеки со своим `/me` (`confirmEmail: false`). Образец — `ResetPasswordPage`,
токен проверяет та же `resetTokenOf`.

1. Страница открыта и гостю, и вошедшему. Подтверждает по **кнопке** «Подтвердить email», не при открытии.
2. Успех: «Email подтверждён» и ссылка «Открыть кабинет» (`/today`); кэш `GET /me` инвалидируется.
3. Без токена или 404: «Ссылка не работает: она устарела или уже использована. Если адрес уже подтверждён, делать
   ничего не нужно; иначе запросите новую в кабинете» и та же ссылка.
4. Тесты на 2, 3 и на то, что до нажатия запрос не уходит.

**Проверка:** `npm test`, `npm run typecheck`, `npm run lint`, `npm run check:chunks`.
**Коммит:** `feat(auth): confirm the email from the letter`.

### - [x] F2. Плашка и «Отправить ещё раз»

**Файлы:** новые `src/account/EmailBanner.tsx`, `.module.scss`, `emailBanner.test.tsx`,
`src/pages/cabinet/CabinetLayout.tsx`, локали. Образец — `src/billing/BillingBanner.tsx`.

1. Показывается при `confirmEmail`, на всех страницах кабинета и без бизнеса тоже: «Подтвердите {{email}}, чтобы
   получать уведомления на почту» и кнопка «Отправить письмо ещё раз». Не писать «мы отправили письмо»: старым
   аккаунтам его никто не слал.
2. После 204 — «Отправили», кнопка выключена на минуту с отсчётом: `useResendCountdown`, компонент с отсчётом
   перемонтируется на каждую отправку (`key`), как `ForgotPasswordSent`. 429 — «Слишком часто, попробуйте позже», другая
   ошибка — общий текст сбоя, кнопка снова доступна.
3. В `CabinetLayout` у плашки `key={email}`: после смены адреса состояние «Отправили» не остаётся от старого.
4. `GET /me` уже перечитывается при возвращении на вкладку (`refetchOnWindowFocus` не отключён) — только тест: плашка
   пропадает после подтверждения в другой вкладке.
5. Тесты: есть / нет по `confirmEmail`, повторная отправка и отсчёт, 429, 500. На 390px плашка не даёт горизонтальной прокрутки.

**Проверка:** `npm test`, `typecheck`, `lint`, `npm run test:e2e`.
**Коммит:** `feat(cabinet): ask to confirm the email`.

### - [x] F3. «Изменить адрес»

**Файлы:** новый `src/account/ChangeEmail.tsx` и тест, `EmailBanner.tsx`, локали. Окно — тем же компонентом TedUI,
что диалоги в `src/pages/team/`.

1. Кнопка в плашке открывает окно: новый email и текущий пароль (`PasswordInput`); форма вызывает `useUnsavedInput`.
2. 409 показывает ошибку у своего поля: «Этот email уже занят» / «Неверный пароль».
3. Успех: окно закрывается, `GET /me` инвалидируется, в плашке новый адрес и доступная кнопка отправки.
4. Тесты на 2 и 3, в том числе: отправили ещё раз → сменили адрес → «Отправили» пропало.

**Проверка:** `npm test`, `typecheck`, `lint`, `format`.
**Коммит:** `feat(account): change the email`.

### - [ ] F4. Подсказка на странице уведомлений

**Файлы:** `src/pages/notifications/NotificationsPage.tsx` (передаёт `confirmEmail`), `MyChannels.tsx`,
`notifications.test.tsx`, локали.

1. При `confirmEmail` под переключателем email: «Подтвердите адрес, чтобы получать письма».

**Проверка:** `npm test`, `typecheck`, `lint`.
**Коммит:** `feat(notifications): email waits for a confirmed address`.
