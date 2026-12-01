# Design epic, part 1 — the public booking page (`/book`)

> Design, agreed with the owner on 2026-12-01 after a screenshot walk-through of every `/book`
> screen (phone 390×844 and desktop). Part of [the design epic](2026-11-19-design-epic.md); the
> cabinet comes later. Two plans implement it, independently and in parallel:
>
> - TedUI: `.claude/plans/2026-12-01-book-kit.md` in the kit repo — four tasks of kit changes (K1–K4), one release (K5);
> - here: `docs/plans/2026-12-01-design-book-front.md` — the app's tasks; those that need the new
>   kit wait for the release and the bump.

## Why

The booking page is what a business's clients see, on a phone. Today it reads as a draft:
fields and outline buttons that are barely visible on white, raw blue underlined links, every
line of text the same weight, a step that is only a list of names, a done screen of four grey
lines and a raw URL. The goal is a page that is easy to read and to tap, built from the kit.

## Constraints

- The kit (TedUI) changes **little**: colours or type sizes may be added; nothing is removed,
  nothing existing is reworked wholesale. A missing generic piece goes into the kit; a piece that
  knows about bookings is built in the app from kit parts (AGENTS.md, `usage.md`).
- No back changes in this part. What the page shows is limited to today's public API (business
  name, slug, time zone, masters with name and mode, slots).
- AGENTS.md rules stay (one component per file, `dvh`, `ActionBar`, i18n keys in both locales,
  `check:chunks`), except the one changed in item 1.

## Approaches (how the work is ordered)

- **A. Kit first, then the app** — one release, but nothing on `/book` changes until it is out.
- **B. Each kit change next to its screen** — four releases and four bumps.
- **C. Two tracks** — app-only tasks start at once; the kit changes go out as one release;
  the app tasks that need them follow the bump.

**Picked: C**, as two independent plans the owner runs in parallel (one per repo).

## Decisions

Numbers are the items as agreed; "kit" marks a TedUI change.

1. **Content centred vertically**, the header stays on top — the flex-centre of the full-screen
   pages (`AuthLayout.module.scss`): shorter than the screen → centred, longer → grows from the
   top. The **time area keeps a constant height** (that of the longest day shown), so changing the
   day never moves the day strip under the finger. AGENTS.md's centring rule is updated: the
   `/book` screens are full-screen screens. **kit — `SlotPicker` `keepHeight`**: the times area
   takes the height of the tallest day (all days' grids stacked in one grid cell, only the chosen
   one visible) — CSS only, nothing measured.
2. **kit — `Input` `white` scheme border `grey-400`** (was `grey-100`, ~1.1:1 on white; now
   ~2.8:1). Hover and focus get darker/blue so the states still differ. The app passes nothing.
3. **Steps "master" and "time" merge into one: «Когда и к кому».** A `Combobox` «Мастер» on top
   (default «Любой свободный» when that is offered, otherwise the first master with free time —
   designer's call; no field at all when the business has one master), the `SlotPicker` under it; changing the master re-filters the times in place. Masters
   with no free time are listed but **disabled**, with «Нет свободного времени на 2 недели» under
   the name (`renderItem`). Steps become: when-and-with-whom → details → done. The `?staff=`
   search param stays the source of truth for the master; the old step-1 URL (no `staff`) opens
   the merged step with the default. **kit — `Combobox` disabled items**: a prop
   (`isItemDisabled?: (item) => boolean` or the like) — shown, not selectable, announced as
   unavailable.
4. **«Мои записи» above the «Мастер» field** on the merged step (a returning client sees their
   bookings first; a new one sees nothing).
5. **`MyBookingCard`** (app, domain): a whole-card link on a `grey-100` fill, no border — «when»
   bold (`t1`), «with whom» (master or class title; the client's name too when the bookings are
   for different people) in `t3 grey-500`, a `RiArrowRightSLine` chevron. Replaces the raw links of
   «Мои записи». The same card without the chevron is the chosen-time summary on «Ваши данные».
6. **kit — `Button` can be a link** (`href`, plus a way to render the router's `<Link>`): looks
   like the button, is an `<a>` for the browser and screen readers. Uses:
   - «Открыть Telegram» on phone confirmation becomes the blue main button in `ActionBar`; the
     code is shown large (`h2`), «бот попросит сверить этот код» under it, «Ждём подтверждения…»
     with a `Spinner`, announced (`LiveRegion`/`role="status"`).
   - Secondary links on `/book` (back to booking from «my booking», the Telegram link in the
     reminders block) become `variant="ghost"` button-links. No `TextLink` in the kit.
7. **Done screen**: a `FeaturedIcon` check + «Вы записаны» heading; the **large variant of the
   booking card** — weekday and date in words (`h4`), time largest (`h2`), master (`t2 grey-500`), a
   divider, «на номер +7 …» (`t3`), «Открыть запись ›»; the whole card links to the manage page.
   The business name is not repeated (it is the page's title). The raw URL field goes; instead
   «Скопировать ссылку» (its label turns «Скопировано» for a moment — no toast, `/book` has no
   `ToastProvider`; the URL appears in a field only when copying fails) and, where `navigator.share` exists, «Поделиться».
   One line: «По ссылке можно перенести или отменить запись.»
8. **Headings**: the business name becomes context (`t2 grey-500`), the step is the heading
   (`h3`): «Когда и к кому», «Ваши данные», «Вы записаны». The programmatic focus on the step
   heading (for screen readers) **draws no focus ring** — fix the visible blue box.
9. **kit — `SlotPicker` colours**: the selected day/time is **blue** (the colour of the main
   button), not `grey-500`; unselected cells' border `grey-400`, as fields.
10. **Time zone line**: «Время московское (UTC+3)» — a readable name from `Intl` (generic long name
    plus offset), not the IANA id; shown only when the phone's zone differs from the business's
    (the condition exists already).
11. **Manage page** (`/book/$slug/manage/$token`, and «my booking» which shares its look): the
    large booking card with the status inside it (`Tag`); «Изменить время» the blue main button;
    «Отменить запись» secondary (`ghost`, red) with the confirmation as today; full-width buttons
    on the phone.
12. **Reminders («Напоминание о записи»)**: each channel a row — channel icon, name, and the state
    on the right: «Включить» (small outline button) when off, «Включено» + «Выключить» (ghost)
    when on; a channel's note under its own row, not between rows. Rows, not checkboxes: turning a
    channel on is an action with a follow-up (a Telegram link, a push permission, an email form).
    `ChannelRow` is shared with the cabinet's notifications page, which gets the same look.
13. **Not in this part — a question for the back**: «Онлайн-запись недоступна. Позвоните в бизнес»
    has no phone to call; the public business answer has none. Recorded for the epic, not planned.

Dropped: aligning the header's width with the 720px column on desktop.

## Left to the builder

- Exact names of the new kit props, and how `Button` renders the router's `<Link>` (a `render`
  prop as base-ui does, or `component`), following the kit's `add-component` skill.
- The blue token for the `SlotPicker` selection — whatever the kit's `Button colorScheme="blue"`
  uses, so both read as one accent.
- Copy in `en.json` alongside `ru.json` for every new string.
- Updating `e2e/book.spec.ts` and unit tests for the merged step (roles and names change).
