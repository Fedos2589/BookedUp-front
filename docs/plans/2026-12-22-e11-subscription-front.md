# E11 BookedUp subscription — front — Implementation Plan

> **For the executor (Sonnet):** one task = one fresh session (`/clear` between tasks). Work inline,
> no subagents. Read only the files the task names, this repo's AGENTS.md and the skills it names.
> If the task turns out bigger than described, stop and say so — it gets split, not pushed through.
> Tick the task's box when its check passes, commit, don't push.

**Goal:** the owner sees the trial / plan, subscribes through a Paddle overlay checkout, changes plan or
opens Paddle's portal; everyone sees when the subscription has lapsed; `/book` says online booking is off.

**Back:** `~/work/BookedUp-back/docs/superpowers/plans/2026-12-22-e11-subscription-back.md` — read its
«Decisions» and «Planning decisions»; this plan doesn't repeat them. Endpoints used here:
`GET /businesses/:businessId/billing` (state, plans with `priceId`, `paddle: { environment, clientToken } | null`),
`POST …/billing/checkout` `{ plan, interval }` → `{ transactionId }`, `PUT …/billing/plan`, `POST …/billing/portal`
→ `{ url }`, 402 `subscriptionRequired` / `staffLimit`, public business `bookingOpen`.

**Branch:** `feat/e11-billing` from `main` after the back's PR is merged (B1–B7 at least). F1 starts with
`npm run api:generate` (the back running locally with the sandbox `PADDLE_*` block in its `.env`).

## Decisions

1. **No Paddle config in the front build.** Environment and client token come from `GET …/billing`
   (`paddle`); `paddle: null` → billing UI hidden, nothing initialised. `Paddle.Initialize` gets the
   environment as given — never a default.
2. **Prices are Paddle's strings.** `Paddle.PricePreview({ items: [{ priceId, quantity: 1 }] })` for the six
   price IDs from `plans`, no `address` (Paddle detects the country by IP). Show `formattedTotals.total` as is —
   no math, no `Intl.NumberFormat`.
3. **Billing page `/billing`** in the cabinet, owner only (role ability `manageBilling: ['OWNER']` in
   `src/business/roles.ts`, link in the cabinet nav / burger as the settings link). Tier texts live in
   `src/pages/billing/tiers.ts`:
   ```ts
   export interface Tier {
     plan: 'STARTER' | 'PRO' | 'ADVANCED'
     nameKey: string
     descriptionKey: string
     featureKeys: string[]
   }
   ```
   (locale keys; the master count comes from the answer's `staffLimit`, `null` → «без ограничений» / «unlimited»).
4. **Checkout:** «Оформить» / «Subscribe» → `POST …/checkout` → `Paddle.Checkout.open({ transactionId,
customer: { email }, settings: { displayMode: 'overlay', variant: 'one-page', successUrl: <origin>/billing?paid=1 } })`.
   `?paid=1` shows «Оплата прошла, тариф включится через минуту» and refetches `…/billing` every 3 s until
   `state === 'active'` (max 60 s) — the webhook may lag.
5. **Banner** for every member, on top of the cabinet: trial with ≤ 3 days left (`trialEndsAt`), `pastDue`,
   `expired`. Owner: link to `/billing`; others: «Обратитесь к владельцу» / «Ask the owner». Texts in the locale files.
6. **`/pay`** — the Paddle default payment link (emails send customers there with `?_ptxn=`): a bare page that
   initialises Paddle (it opens the checkout for `_ptxn` by itself). It takes `environment` and `clientToken`
   from the back's public `GET /public/paddle` (B4); 404 → «Оплата сейчас недоступна» / «Payment isn't available».

## Tasks

### - [ ] F1: Paddle.js and `/pay`

**Files:** `package.json` (`@paddle/paddle-js`), new `src/billing/paddle.ts`, `src/billing/paddle.test.ts`, new
route in `src/app/router.tsx`, new `src/pages/billing/PayPage.tsx`; `src/api/` regenerated. Skills `front-api`,
`front-vite-ted-ui`.

- `getPaddle(config: { environment: 'sandbox' | 'production'; clientToken: string }): Promise<Paddle>` —
  `initializePaddle` once per token, memoised; throws if `environment` is missing.
- Test: two calls → one `initializePaddle` (mocked); a missing environment throws.

**Check:** `npm run typecheck && npm run lint && npm test -- paddle && npm run build && npm run check:chunks`
(Paddle.js must not land in the `/book` chunk). Commit `feat(billing): Paddle.js loader and the pay page`.

### - [ ] F2: billing page — tiers, toggle, checkout

**Files:** new `src/pages/billing/BillingPage.tsx`, `tiers.ts`, `TierCard.tsx`, `usePricePreview.ts`,
`billing.test.tsx`; `src/app/router.tsx`, `src/business/roles.ts`, `src/app/useCabinetLinks.ts` (or
`src/business/cabinetLinks.ts`), `src/locales/en.json`, `ru.json`. Read as pattern `src/pages/settings/SettingsPage.tsx`.
Skills `front-cabinet`, `front-design`, `front-api`.

- Decisions 2–4. Month/Year toggle (kit's segmented control). State card on top: trial «до 5 января» /
  plan + next payment / `pastDue` warning. With a live subscription the tier buttons are F3's; here only
  «Subscribe» when there is none.
- Tests (`fakeApi`, Paddle mocked): the three tiers show Paddle's formatted strings for the chosen interval;
  toggling switches them; «Subscribe» on Pro-year posts `{ plan: 'PRO', interval: 'YEAR' }` and opens the
  checkout with the returned `transactionId`; an admin has no `/billing` link and the route shows no-access;
  `paddle: null` → no tiers.

**Check:** `npm run typecheck && npm run lint && npm test -- billing`; screenshots 390×844 and 1440; **sandbox
end-to-end** with card `4242 4242 4242 4242`: overlay opens, payment completes, back to `/billing?paid=1`, state
turns `active` (needs the back's webhook tunnel, B8). Commit `feat(billing): plans page and Paddle checkout`.

### - [ ] F3: change plan and manage payment

**Files:** `src/pages/billing/BillingPage.tsx`, `TierCard.tsx`, `billing.test.tsx`, locale files.

- Live subscription: the current tier is marked «Ваш тариф»; others say «Перейти» / «Switch» → confirm dialog
  (the new price as Paddle formats it, «списание пересчитается сразу» / «charged pro rata now») → `PUT …/plan`,
  then refetch until the plan changes (as F2's `?paid`). «Управлять оплатой» / «Manage payment» → `POST …/portal`
  → `window.location.assign(url)`. `cancelAt` set → «Подписка закончится 12 марта» with the portal link.
- A downgrade below the current number of masters: the dialog warns that existing masters stay but new ones
  can't be added.
- Tests: switch sends the plan; portal navigates to the returned url; `cancelAt` text shows.

**Check:** `npm run typecheck && npm run lint && npm test -- billing`. Commit `feat(billing): switch plan and Paddle portal`.

### - [ ] F4: banner and the 402s in the cabinet

**Files:** new `src/billing/BillingBanner.tsx`, `billingBanner.test.tsx`, `src/app/RootLayout.tsx` (or the
cabinet layout), the booking-create and staff-create mutations' error handling (find with
`grep -rn "appointmentsControllerCreate\|staffControllerCreate" src`), locale files. Skill `front-cabinet`.

- Decision 5. A 402 `subscriptionRequired` on creating a booking / walk-in → the form's error «Подписка
  закончилась — новые записи недоступны» (+ link for the owner); 402 `staffLimit` on adding / un-archiving a
  master → «На тарифе Starter — 1 мастер» with the limit from the answer's message or `…/billing`.
- Tests: each banner state for owner and master; trial with 5 days left → no banner; 402 texts.

**Check:** `npm run typecheck && npm run lint && npm test -- billingBanner calendar team`.
Commit `feat(billing): lapsed-subscription banner and plan-limit errors`.

### - [ ] F5: `/book` when the business doesn't take bookings

**Files:** `src/pages/book/BookingPage.tsx`, `src/pages/book/MyBookingPage.tsx` (if it offers booking again),
the `/book` tests next to them.

- `!business.data.clientSignIn || !business.data.bookingOpen` → `OnlineBookingOff` as today (no word about
  payment to clients). A 402 on `POST …/bookings` (the flag changed mid-way) → the same screen.
- Tests: `bookingOpen: false` → the off screen with the contacts; 402 on submit → the off screen.

**Check:** `npm run typecheck && npm run lint && npm test -- book && npm run build && npm run check:chunks`.
Commit `feat(book): online booking off when the business has no subscription`. **After F5:** push, open the PR.
