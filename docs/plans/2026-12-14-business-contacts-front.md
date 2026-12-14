# The business's contacts for clients (phone, Telegram) — front — Implementation Plan

> **For the executor (Sonnet):** one task = one fresh session (`/clear` between tasks). Work inline,
> no subagents. Read only the files the task names, this repo's AGENTS.md and the skills it names.
> If the task turns out bigger than described, stop and say so — it gets split, not pushed through.
> Tick the task's box when its check passes, commit, don't push.

**Status:** done 2026-12-14 — P1 and P2 implemented on `feat/business-contacts` (back's B1–B2 merged, PR #91).

**Spec:** the [design epic](2026-11-19-design-epic.md)'s last item — [part 1](2026-12-01-design-book.md),
item 13: «Онлайн-запись недоступна. Позвоните в бизнес» has no phone to call. The owner asked (2026-12-14)
for a phone **and** a Telegram, so a client can call or write. Back side:
`~/work/BookedUp-back/docs/superpowers/plans/2026-12-14-business-contacts-back.md` — `Business.phone` (E.164 or
`null`) and `Business.telegram` (username without `@` or `null`), `PUT /businesses/:businessId/contacts`
`{ phone, telegram }`, both in `GET /me`'s businesses and in the public business answer.

**Branch:** `feat/business-contacts` from `main` after the back's PR is merged, one PR, reviewed by Opus on
its own diff. P1 starts with `npm run api:generate` (the back running locally).

## Decisions

1. **Settings** (owner and admin): under the facts, a section «Контакты для клиентов» / «Contacts for
   clients» with the hint «Клиенты увидят их, если онлайн-запись недоступна» / «Clients see them when online
   booking isn't available», two fields and «Сохранить»:
   - «Телефон» — kit `PhoneNumberField` (`colorScheme="white"` if it sits on a grey card, as elsewhere);
   - «Telegram» — kit `Input` with `@` as the hint of the format. The form accepts what an owner pastes —
     `@name`, `name`, `t.me/name`, `https://t.me/name` — and sends the bare username; the field shows it
     back with `@`. Validation (`validation.*` key) matches the back's pattern.
   - An empty field saves `null`. One form, one `PUT …/contacts`: react-hook-form + zod, `useUnsavedInput`,
     the main action as skill `front-pwa` says.
2. **`/book`**, when online booking is off: a `BusinessContacts` block with what the business gave —
   «Позвонить» / «Call» (`tel:<phone>`, `RiPhoneLine`, the number formatted with `formatPhone` in the label
   or under it) and «Написать в Telegram» / «Message on Telegram» (`https://t.me/<telegram>`,
   `RiTelegramLine`, `target="_blank" rel="noopener"`), as the client card's buttons
   (`src/pages/clients/ClientCard.tsx`). Nothing given → no block, the text as today. Two places use it:
   `OnlineBookingOff` (the whole screen — the block is the `EmptyState`'s child) and `ConfirmPhone`'s
   `channelOff` alert. With contacts, the «off» text says «Позвоните или напишите в организацию» instead
   of «позвоните»; without, it stays.

## Tasks

### - [x] P1: the contacts in settings

**Files:** `src/api/` (regenerated, not edited), `src/pages/settings/SettingsPage.tsx`, new
`src/pages/settings/BusinessContacts.tsx`, `src/pages/settings/businessContactsForm.ts` (schema +
username normalising), `src/pages/settings/businessContacts.test.tsx`; `src/locales/en.json`, `ru.json`.
Read as patterns: `ReminderTimes.tsx` (the mutation and how it refreshes `GET /me`),
`src/pages/clients/ClientDialog.tsx` (`PhoneNumberField` in a form). Skills `front-pwa`, `front-design`.

- Decision 1. Saving refreshes `GET /me` as `ReminderTimes` does; a 400 shows under the field.
- Tests (`fakeApi`): the saved phone and `@telegram` show in the fields; saving sends `PUT …/contacts` with
  E.164 and the bare username (`https://t.me/name` → `name`); clearing sends `null`; an invalid username shows
  the error and sends nothing. Unit test of the normalising in `businessContactsForm`.

**Check:** `npm run typecheck && npm run lint && npm test -- settings businessContacts`; screenshots at
390×844 and 1440. Commit `feat(settings): contacts for clients`.

### - [x] P2: call or write on `/book`

**Files:** new `src/pages/book/BusinessContacts.tsx`, `src/pages/book/OnlineBookingOff.tsx`,
`src/pages/book/BookingPage.tsx`, `src/pages/book/MyBookingPage.tsx`, `src/pages/book/ConfirmPhone.tsx`
(and whoever renders it, to pass the contacts), `src/locales/en.json`, `ru.json`, the `/book` tests next to
them. Skill `front-design`.

- Decision 2: `OnlineBookingOff` and `ConfirmPhone` take `{ phone, telegramUsername }` (the public answer's field name) as props from the public
  business answer the page already has.
- Tests: phone only — a `tel:+7…` link and the formatted number, no Telegram; Telegram only —
  `https://t.me/name`, no call; both — both; none — no links, the text as today.

**Check:** `npm run typecheck && npm run lint && npm test -- book && npm run build && npm run check:chunks`;
screenshot of the «off» screen at 390×844 with both contacts. Commit
`feat(book): call or message the business when online booking is off`. **After P2:** push, open the PR. (The
[design epic](2026-11-19-design-epic.md) is marked done without the leftover.)
