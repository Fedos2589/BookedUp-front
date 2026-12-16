# Ghost buttons and menu rows — which get an icon (audit for D3)

Made 2026-12-16 from `grep -rn 'variant="ghost"' src` (50 buttons) and the three popover menus
(`RowMenu` ×3 users, `LanguageSelect`). **Applied 2026-12-16** (all candidates except #10, which stays a word); after the owner's look: the edit icon is a pencil without an underline (`RiPencilLine`), delete is red, «Перенести» in the booking card became a ghost button with `RiCalendarEventLine`, and the booking card's three actions share one row.

**For the owner:** cross out a line (`~~…~~`) you don't want. What stays becomes one task per screen group.

## Rule applied

- **Word alone** — the position explains it: a «Back / Cancel / Close» next to a main button; «Try again»
  inside an error block; «Show more»; a link inside a sentence; a navigation switch («Sign in» ↔ «Sign up»).
- **Icon + word** — an action that stands alone in its place and does something to data («Cancel a lesson»,
  «Restore», «Delete», «Edit», «Add …», «Call»). The icon is `size={16}`, `aria-hidden`, before the word.
- Icon-only is never used: the word stays.

## One icon per meaning

| Meaning                 | Icon (`@remixicon/react`)                      | Already used               |
| ----------------------- | ---------------------------------------------- | -------------------------- |
| delete                  | `RiDeleteBinLine`                              | RowMenu (one-offs, groups) |
| edit / change           | `RiEditLine`                                   | RowMenu (groups)           |
| cancel a day / a lesson | `RiCalendarCloseLine`                          | GroupDates, RowMenu        |
| restore / undo          | `RiArrowGoBackLine`                            | GroupDates                 |
| add / new               | `RiAddLine`                                    | ClientPicker               |
| call                    | `RiPhoneLine`                                  | BookingModal               |
| copy / share / done     | `RiFileCopyLine`, `RiShareLine`, `RiCheckLine` | CopyLink                   |
| reset changes           | `RiRestartLine`                                | —                          |
| turn on / set up        | `RiSettings3Line`                              | —                          |
| language                | `RiGlobalLine`                                 | LanguageSelect             |
| remove a member         | `RiUserUnfollowLine`                           | RowMenu (team)             |

## Already have an icon — keep

| Where                                | Button                      | Icon                 |
| ------------------------------------ | --------------------------- | -------------------- |
| `forms/CopyLink.tsx:59, 69`          | Send / Copy link            | Share / Copy → Check |
| `app/LanguageSelect.tsx:63`          | the language trigger        | Global               |
| `schedule/groups/GroupDates.tsx:143` | Restore                     | ArrowGoBack          |
| `schedule/groups/GroupDates.tsx:169` | Cancel a lesson             | CalendarClose        |
| `calendar/BookingModal.tsx:234`      | Call                        | Phone                |
| `calendar/ClientPicker.tsx:105`      | New client (in search mode) | Add                  |

## Word alone — keep (no icon)

| Where                                                                                                                                                                                                                                                                               | Button                              | Why                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------- |
| `common.tryAgain` in `ClientHistory:36`, `ClientPage:51`, `ClientsList:30`, `SchedulePage:69`, `OneOffSessions:67`, `Groups:63`, `TimeOff:56`, `DayOverrides:59`, `WeeklyHours:27`, `NewClientFields:74`, `CalendarPage:52`, `CalendarGrid:137`, `TodayBookings:48`, `TeamList:109` | Try again                           | inside an error block, always next to its message |
| `ClientHistory:98`, `ClientsList:62`                                                                                                                                                                                                                                                | Show more                           | the end of a list                                 |
| `GroupCard:73`                                                                                                                                                                                                                                                                      | More / Less (description)           | a disclosure, `aria-expanded`                     |
| `today/EarlierBookings:24`                                                                                                                                                                                                                                                          | Earlier (N)                         | a disclosure                                      |
| `ClientPage:81`                                                                                                                                                                                                                                                                     | the guardian's name                 | a link inside a sentence                          |
| `auth/AuthSwitch:27`, `SignInPage:107`                                                                                                                                                                                                                                              | Sign in ↔ Sign up, Forgot password? | navigation under a form                           |
| `auth/ForgotPasswordSent:46`                                                                                                                                                                                                                                                        | Send again (N s)                    | one button on the screen, with a timer            |
| `signUp/SignUpPage:299`, `book/ContactsStep:232`, `book/MoveBooking:46`                                                                                                                                                                                                             | Back                                | pair with a main button                           |
| `book/ConfirmPhone:95`, `book/notify/EmailForm:88`, `book/notify/NotifyMe:157`, `notifications/TelegramRow:69`                                                                                                                                                                      | Cancel                              | pair with a main button                           |
| `book/ContactsPhone:39`                                                                                                                                                                                                                                                             | Not your number?                    | a question, a link-like word                      |
| `book/MyBookingPage:149`                                                                                                                                                                                                                                                            | All my bookings                     | a way back, one in its place                      |
| `today/SetupSteps:43`                                                                                                                                                                                                                                                               | the setup step (a link)             | each row has its own status mark                  |

## Candidates — add an icon

| #   | Where                                                                          | Button                                       | Verdict   | Icon                                          |
| --- | ------------------------------------------------------------------------------ | -------------------------------------------- | --------- | --------------------------------------------- |
| 1   | `schedule/hours/DayOverrides.tsx:86`                                           | Change (a day's hours)                       | add       | `RiEditLine`                                  |
| 2   | `schedule/hours/DayOverrides.tsx:96`                                           | Delete (a day's hours)                       | add       | `RiDeleteBinLine`                             |
| 3   | `schedule/timeOff/TimeOff.tsx:88`                                              | Delete (time off)                            | add       | `RiDeleteBinLine`                             |
| 4   | `schedule/hours/WeekForm.tsx:146`                                              | Reset changes                                | add       | `RiRestartLine`                               |
| 5   | `today/OwnHoursCard.tsx:15`                                                    | Turn on working days                         | add       | `RiSettings3Line`                             |
| 6   | `team/masterAddedToast.tsx:17`                                                 | Turn on working days (toast)                 | add       | `RiSettings3Line`                             |
| 7   | `book/CancelBooking.tsx:41`                                                    | Cancel booking (red)                         | add       | `RiCalendarCloseLine`                         |
| 8   | `calendar/BookingModal.tsx:234` neighbours: `statusButton('CANCELLED')`, `252` | Cancel booking (red ghost in the card)       | add       | `RiCalendarCloseLine`                         |
| 9   | `app/SignOut.tsx:28`                                                           | Sign out                                     | add       | `RiLogoutBoxRLine`                            |
| 10  | `invite/AcceptInvitation.tsx:73`                                               | Sign out (an invitation for another account) | keep word | — (a side way out, not an action of the page) |

Item 8 is the `manage:01.2` backlog note («red ghost «Cancel booking» reads as a label»): the icon fixes it
together with 7.

## Popovers and menu rows

| Where                                           | Rows                                                                               | Verdict                                                                                                                           |
| ----------------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `menu/RowMenu.tsx` (`icon` is required)         | groups: Edit, Cancel a lesson, Restore, Delete; one-offs: Delete; team: Remove / … | **already follows the rule**                                                                                                      |
| `app/LanguageSelect.tsx:83` (the language list) | one row per language, the current one marked                                       | keep — a choice list, not actions; the tick for the current one is `aria-current` + `RiCheckLine` (backlog `auth:03.2`, separate) |

## Proposed tasks after the owner's pass (one per screen group)

1. **D3a — schedule:** #1, #2, #3, #4 (`DayOverrides`, `TimeOff`, `WeekForm`).
2. **D3b — today and team:** #5, #6.
3. **D3c — cancel booking:** #7, #8 (client's page and the cabinet's card; the red one reads as an action).
4. **D3d — header:** #9.

Each: icon added, tests that match by accessible name still pass (`aria-hidden` icons don't change it),
`npm test`, a look at 390 px.
