# The business's phone for clients — front — Implementation Plan

> **For the executor (Sonnet):** one task = one fresh session (`/clear` between tasks). Work inline,
> no subagents. Read only the files the task names, this repo's AGENTS.md and the skills it names.
> If the task turns out bigger than described, stop and say so — it gets split, not pushed through.
> Tick the task's box when its check passes, commit, don't push.

**Status:** planned 2026-12-14. Waits for the back's B1–B2.

**Spec:** the [design epic](2026-11-19-design-epic.md)'s last item — [part 1](2026-12-01-design-book.md),
item 13: «Онлайн-запись недоступна. Позвоните в бизнес» has no phone to call. Back side:
`~/work/BookedUp-back/docs/superpowers/plans/2026-12-14-business-phone-back.md` — `Business.phone`
(E.164 or `null`), `PUT /businesses/:businessId/phone` `{ phone: string | null }`, `phone` in `GET /me`'s
businesses and in the public business answer.

**Branch:** `feat/business-phone` from `main` after the back's PR is merged, one PR, reviewed by Opus on
its own diff. P1 starts with `npm run api:generate` (the back running locally).

## Decisions

1. **Settings** (owner and admin): under the facts, a «Телефон для клиентов» / «Phone for clients» field —
   kit `PhoneNumberField` (`colorScheme="white"` if it sits on a grey card, as elsewhere), hint «Его увидят
   клиенты, если онлайн-запись недоступна» / «Clients see it when online booking isn't available»; «Сохранить».
   An empty field saves `null`. A form of its own: react-hook-form + zod, `useUnsavedInput`, the main action
   as skill `front-pwa` says.
2. **`/book`**, when online booking is off and the business gave a phone: the number formatted
   (`formatPhone`) and a «Позвонить» / «Call» button-link `tel:<phone>` (`RiPhoneLine`), as the client card's
   «Позвонить» (`src/pages/clients/ClientCard.tsx`). Two places: `OnlineBookingOff` (the whole screen — the
   button is the `EmptyState`'s child) and `ConfirmPhone`'s `channelOff` alert. No phone → as today.

## Tasks

### - [ ] P1: the phone in settings

**Files:** `src/api/` (regenerated, not edited), `src/pages/settings/SettingsPage.tsx`, new
`src/pages/settings/BusinessPhone.tsx`, `src/pages/settings/businessPhoneForm.ts`,
`src/pages/settings/businessPhone.test.tsx`; `src/locales/en.json`, `ru.json`. Read as patterns:
`ReminderTimes.tsx` (the mutation and how it refreshes `GET /me`), `src/pages/clients/ClientDialog.tsx`
(`PhoneNumberField` in a form). Skills `front-pwa`, `front-design`.

- Decision 1. Saving refreshes `GET /me` as `ReminderTimes` does; a 400 shows under the field.
- Tests (`fakeApi`): the saved phone shows in the field; changing it sends `PUT …/phone` with E.164; clearing
  sends `null`; a 400 shows the error.

**Check:** `npm run typecheck && npm run lint && npm test -- settings businessPhone`; screenshots at 390×844
and 1440. Commit `feat(settings): a phone for clients`.

### - [ ] P2: «Позвонить» on `/book`

**Files:** `src/pages/book/OnlineBookingOff.tsx`, `src/pages/book/BookingPage.tsx`,
`src/pages/book/MyBookingPage.tsx`, `src/pages/book/ConfirmPhone.tsx` (and whoever renders it, to pass the
phone), `src/locales/en.json`, `ru.json`, the `/book` tests next to them. Skill `front-design`.

- Decision 2: `OnlineBookingOff` and `ConfirmPhone` take `phone: string | null` as a prop from the public
  business answer the page already has.
- Tests: with a phone — a link with `href="tel:+7…"` and the formatted number; without — no link, as today.

**Check:** `npm run typecheck && npm run lint && npm test -- book && npm run build && npm run check:chunks`;
screenshot of the «off» screen at 390×844. Commit `feat(book): call the business when online booking is off`.
**After P2:** push, open the PR; mark the [design epic](2026-11-19-design-epic.md) done without the leftover.
