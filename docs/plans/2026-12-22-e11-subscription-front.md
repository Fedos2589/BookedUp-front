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
   price IDs from `plans`, no `address` (Paddle detects the country by IP). Show Paddle's formatted total **of
   that tier's own line item** — `data.details.lineItems.find((li) => li.price.id === priceId).formattedTotals.total`,
   not the preview's overall `formattedTotals` (that is the whole basket) — as is, no math, no `Intl.NumberFormat`.
3. **Billing page `/billing`** in the cabinet, owner only (role ability in `src/business/roles.ts`, in its
   format — `abilities` are functions: `manageBilling: (role: Role) => role === 'OWNER'`; link in the cabinet
   nav / burger as the settings link). Tier texts live in `src/pages/billing/tiers.ts`; keys are typed
   (`i18next.d.ts` types resources by `en.json`, so a plain `string` won't compile and a cast loses typo
   protection):
   ```ts
   import type { ParseKeys } from 'i18next'
   export interface Tier {
     plan: 'STARTER' | 'PRO' | 'ADVANCED'
     nameKey: ParseKeys
     descriptionKey: ParseKeys
     featureKeys: ParseKeys[]
   }
   ```
   (the master count comes from the answer's `staffLimit`, `null` → «без ограничений» / «unlimited»).
4. **Checkout:** «Оформить» / «Subscribe» → `POST …/checkout` → `Paddle.Checkout.open({ transactionId,
settings: { displayMode: 'overlay', variant: 'one-page', successUrl: <origin>/billing?paid=1 } })`. No
   `customer.email` (the back already put it into the transaction) and no `settings.locale` — Paddle picks the
   browser language; revisit if it proves wrong.
   `?paid=1` shows «Оплата прошла, тариф включится через минуту» and refetches `…/billing` every 3 s until
   `state === 'active'` (max 60 s) — the webhook may lag. After 60 s: «Оплата ещё обрабатывается — обновите
   страницу позже» / «Payment is still being processed — check back later». Once the message is shown (or the
   state turns `active`) `?paid` is removed from the URL (`navigate({ replace: true })`), so a reload doesn't
   repeat it.
5. **Banner** for every member, on top of the cabinet (`CabinetLayout`, not `RootLayout`): trial with ≤ 3 days
   left (`trialEndsAt`), `pastDue`, `expired`. Owner: link to `/billing`; others: «Обратитесь к владельцу» /
   «Ask the owner». Texts in the locale files.
6. **`exempt`** (businesses that existed before billing, and every business while Paddle is off — back's decision 4):
   `/billing` shows one card «Бесплатно навсегда» / «Free forever», no tiers, no buttons; no `/billing` link in
   the nav, no banner, no checkout.
7. **Dates** with a month name («до 5 января», «12 марта») — `dateTimeIn(…, business.timeZone)` from
   `src/dates.ts`, not `dayjs` formatting in the component.
8. **`/pay`** — the Paddle default payment link (emails send customers there with `?_ptxn=`): a bare page that
   initialises Paddle (it opens the checkout for `_ptxn` by itself). It takes `environment` and `clientToken`
   from the back's public `GET /public/paddle` (B4); 404 → «Оплата сейчас недоступна» / «Payment isn't available».

## Tasks

### - [x] F1: Paddle.js and `/pay`

**Files:** `package.json` (`@paddle/paddle-js`), new `src/billing/paddle.ts`, `src/billing/paddle.test.ts`, new
route in `src/app/router.tsx`, new `src/pages/billing/PayPage.tsx`; `src/api/` regenerated. Skills `front-api`,
`front-vite-ted-ui`.

- `getPaddle(config: { environment: 'sandbox' | 'production'; clientToken: string }): Promise<Paddle>` —
  `initializePaddle` once per token, memoised; throws if `environment` is missing. A rejected load is dropped
  from the memo, so the next call tries again.
- Make `check:chunks` able to see Paddle: `foreignPages` in `scripts/bookChunk.ts` only takes modules under
  `src/pages/`; add `id.startsWith('src/billing/') || id.includes('@paddle/')` (+ a case in `scripts/bookChunk.test.ts`).
- Tests: two calls → one `initializePaddle` (mocked); a missing environment throws; after a reject the next
  call calls `initializePaddle` again; `/pay` with 404 from `/public/paddle` → «Payment isn't available».

**Check:** `npm run typecheck && npm run lint && npm test -- paddle bookChunk && npm run build && npm run check:chunks`
(Paddle.js must not land in the `/book` chunk — now the check can fail on it). Commit `feat(billing): Paddle.js loader and the pay page`.

### - [x] F2a: billing route, access and state card

**Files:** new `src/pages/billing/BillingPage.tsx`, `StateCard.tsx`, `billingSearch.ts` (pure parser of `?paid`;
imported statically in `router.tsx`, the page itself via `lazyRouteComponent`), `billing.test.tsx`;
`src/app/router.tsx`, `src/business/roles.ts`, `src/app/useCabinetLinks.ts` (or `src/business/cabinetLinks.ts`)

- `src/business/cabinetLinks.test.ts`, `src/locales/en.json`, `ru.json`. Pattern: `src/pages/settings/SettingsPage.tsx`;
  dates — `src/dates.ts`. Skills `front-cabinet`, `front-design`, `front-api`.

* Decisions 3, 6, 7. State card: trial «до 5 января» / plan + next payment / `pastDue` warning / `exempt`.
* Tests (`fakeApi`): an admin has no `/billing` link and the route shows no-access; `exempt` → «Free forever»,
  no link for anyone; `paddle: null` → no tiers; each state's card text.

**Check:** `npm run typecheck && npm run lint && npm test -- billing cabinetLinks && npm run build && npm run check:chunks`.
Commit `feat(billing): billing page and its state card`.

### - [x] F2b: tiers, toggle, checkout

**Files:** `src/pages/billing/BillingPage.tsx`, new `tiers.ts`, `TierCard.tsx`, `usePricePreview.ts`,
`usePaidPolling.ts`, `billing.test.tsx`, locale files. Skills `front-design`, `front-api`.

- Decisions 2, 4. Month/Year switch — `TabsRounded` with `aria-label="Billing period"` (the kit has no
  «segmented control»). With a live subscription the tier buttons are F3's; here only «Subscribe» when there
  is none (never for `exempt`).
- Tests (`fakeApi`, Paddle mocked): each tier shows its own line item's formatted total for the chosen interval
  (three different strings, not one); toggling switches them; «Subscribe» on Pro-year posts
  `{ plan: 'PRO', interval: 'YEAR' }` and opens the checkout with the returned `transactionId`; `?paid=1`
  polls until `active`, after 60 s shows the «still processing» text, and drops `?paid` from the URL.

**Check:** `npm run typecheck && npm run lint && npm test -- billing`; screenshots 390×844 and 1440.
Commit `feat(billing): tiers and Paddle checkout`.

### - [x] F2c: sandbox end-to-end (manual, no code)

With the back running locally (sandbox `PADDLE_*`, webhook tunnel — back's B8): card `4242 4242 4242 4242` —
overlay opens, payment completes, back to `/billing?paid=1`, state turns `active`. Write down what differs
from the plan; fix in a new task, not here.

Done 2026-12-24: the sandbox payment went through (see `2026-12-24-billing-redesign-front.md`). Not checked by hand: the
webhook arriving late, a second payment right after the first, the screens at 390×844 and 1440.

### - [x] F3: change plan and manage payment

**Files:** `src/pages/billing/BillingPage.tsx`, `TierCard.tsx`, `billing.test.tsx`, locale files.

- Live subscription: the current tier is marked «Ваш тариф»; others say «Перейти» / «Switch» → confirm dialog
  (the new price as Paddle formats it, «списание пересчитается сразу» / «charged pro rata now») → `PUT …/plan`,
  then refetch until the plan changes (as F2's `?paid`). «Управлять оплатой» / «Manage payment» → `POST …/portal`
  → `window.location.assign(url)`. `cancelAt` set → «Подписка закончится 12 марта» with the portal link.
- A downgrade below the current number of masters: the dialog warns that existing masters stay but new ones
  can't be added.
- Tests: switch sends the plan; portal navigates to the returned url; `cancelAt` text shows.

**Check:** `npm run typecheck && npm run lint && npm test -- billing`. Commit `feat(billing): switch plan and Paddle portal`.

### - [x] F4: banner and the 402s in the cabinet

**Files:** new `src/billing/BillingBanner.tsx`, `billingBanner.test.tsx`, `src/pages/cabinet/CabinetLayout.tsx`
(not `RootLayout`: that wraps `/book` and `/pay` and loads statically), `src/pages/calendar/NewBookingModal.tsx`,
`src/pages/calendar/SessionModal.tsx` (seat + walk-in), `src/pages/team/TeamList.tsx` (addSchedule); to see
them all: `grep -rni "ControllerCreate\|ControllerWalkIn" src/pages`. Locale files. Skill `front-cabinet`.

- Decision 5. A 402 `subscriptionRequired` on creating a booking / walk-in → the form's error «Подписка
  закончилась — новые записи недоступны» (+ link for the owner); 402 `staffLimit` on adding a master →
  «На тарифе Starter — 1 мастер» with the limit from `GET …/billing` (`staffLimit`), not parsed from the
  error's `message`. There is no un-archive of a master in the front (`useStaffControllerUpdate` is unused) —
  don't look for it.
- Tests: each banner state for owner and master; trial with 5 days left → no banner; `exempt` → no banner;
  402 texts in each of the three forms.

**Check:** `npm run typecheck && npm run lint && npm test -- billingBanner calendar team && npm run build && npm run check:chunks`.
Commit `feat(billing): lapsed-subscription banner and plan-limit errors`.

### - [x] F5: `/book` when the business doesn't take bookings

**Files:** `src/pages/book/BookingPage.tsx`, `ContactsStep.tsx` (`usePublicBookingControllerBook`),
`bookRefusal.ts` (+ `bookRefusal.test.ts`), `useBookingData.ts` (don't load slots when `bookingOpen` is false),
`MyBookingPage.tsx` (if it offers booking again), the `/book` tests next to them.

- `!business.data.clientSignIn || !business.data.bookingOpen` → `OnlineBookingOff` as today (no word about
  payment to clients). A 402 on `POST …/bookings` (the flag changed mid-way) → invalidate the public business
  query: the fresh answer has `bookingOpen: false` and `BookingPage` shows `OnlineBookingOff` itself — no state
  lifted from `ContactsStep`.
- Tests: `bookingOpen: false` → the off screen with the contacts and no slots request; 402 on submit → the
  off screen.

**Check:** `npm run typecheck && npm run lint && npm test -- book && npm run build && npm run check:chunks`.
Commit `feat(book): online booking off when the business has no subscription`. **After F5:** stop and ask before pushing and opening the PR.
