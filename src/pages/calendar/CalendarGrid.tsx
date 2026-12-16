import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import useBreakpoints from 'ted-ui/hooks/useBreakpoints'
import { ScheduleGrid, visibleRange } from 'ted-ui/ScheduleGrid'
import { Spinner } from 'ted-ui/Spinner/Spinner'
import { useNavigate } from '@tanstack/react-router'
import { Typography } from 'ted-ui/Typography'

import type {
  SlotsControllerSlots200Item as Slot,
  StaffControllerList200Item,
} from '@/api/generated.schemas'
import { dayLabel } from '@/dates'
import { useNow } from '@/useNow'
import { type CalendarView, weekDates } from './calendarSearch'
import { CalendarHeader } from './CalendarHeader'
import { BookingModal } from './BookingModal'
import { NewBookingModal } from './NewBookingModal'
import { joinMode, meetingOf, seatMeetingItemId } from './meetingOf'
import { freeSlotsOf, slotAt } from './newBooking'
import { GridBox } from './GridBox'
import { SessionModal } from './SessionModal'
import styles from './Calendar.module.scss'
import { toColumns } from './toColumns'
import { useCalendarData } from './useCalendarData'

// Where the grid opens when the day has nothing on it: the working day, more or
// less. The grid itself is always the whole day.
const emptyDay = { startMinute: 8 * 60, endMinute: 20 * 60 }
const wholeDay = { startMinute: 0, endMinute: 24 * 60 }

// The grid of a day (a column per master) or of a week (the master's days),
// loaded with the past meetings. Loading and a failed load are its own states.
export function CalendarGrid({
  businessId,
  timeZone,
  view,
  date,
  today,
  masters,
  master,
  openNewBooking,
  presetClientId,
  openBooking,
}: {
  businessId: string
  timeZone: string
  view: CalendarView
  date: string
  today: string
  masters: StaffControllerList200Item[]
  master: StaffControllerList200Item
  openNewBooking?: boolean
  presetClientId?: string
  openBooking?: string
}) {
  const { t, i18n } = useTranslation()
  const now = useNow()
  const newButton = useRef<HTMLButtonElement>(null)
  const { isMobile } = useBreakpoints()
  // Where focus returns after a meeting's dialog: the grid items cannot take it.
  const gridBox = useRef<HTMLDivElement>(null)
  // The new-booking dialog, for the slot that was clicked, if any.
  const [booking, setBooking] = useState<{ slot?: Slot }>()
  // Opened by the address's flag: waits for the grid to load, and only opens
  // if there is a free window (an empty dialog could not be saved).
  const [autoOpen, setAutoOpen] = useState(!!openNewBooking)
  // Kept from the address, which gives it up with the flag.
  const [presetId, setPresetId] = useState(presetClientId)
  // The day the address asked for: the dialog it opens belongs to that day only,
  // not to the next one the user pages to.
  const [askedDate] = useState(date)
  // The grid item whose dialog is open: a meeting's seats, or one booking.
  const [openItem, setOpenItem] = useState<string | undefined>(openBooking)
  // The flag only opens the dialog once: out of the address, so that a reload,
  // «Back» or a shared link do not open it again.
  const navigate = useNavigate({ from: '/calendar' })
  const dropFlag = useEffectEvent(() => {
    if (openNewBooking || presetClientId || openBooking)
      void navigate({
        search: ({ view, date, staffId }) => ({ view, date, staffId }),
        replace: true,
      })
  })
  useEffect(() => dropFlag(), [])
  // One master at a time where the screen is narrow (a column per master does
  // not fit a phone) and always in the week view.
  const oneMaster = view === 'week' || isMobile
  const dates = view === 'week' ? weekDates(date) : [date]
  const data = useCalendarData(businessId, {
    from: dates[0],
    to: dates[dates.length - 1],
    staffId: view === 'week' ? master.id : undefined,
  })

  // The toolbar stays while the grid loads or fails; «New booking» is off until
  // the data says what can be booked.
  const newBooking = (disabled: boolean) => (
    <Button
      ref={newButton}
      variant="solid"
      colorScheme="blue"
      fullWidth={isMobile}
      disabled={disabled}
      onClick={() => setBooking({})}
    >
      {t('calendar.new.button')}
    </Button>
  )
  const toolbar = (action: ReactNode) => (
    <CalendarHeader
      view={view}
      date={date}
      today={today}
      masters={masters}
      master={master}
      oneMaster={oneMaster}
      action={action}
    />
  )

  if (data.isError) {
    return (
      <>
        {toolbar(newBooking(true))}
        <div className={styles.failed}>
          <Typography variant="t4" color="red-300" role="alert">
            {t('calendar.loadFailed')}
          </Typography>
          <Button variant="ghost" colorScheme="black" onClick={data.refetch}>
            {t('common.tryAgain')}
          </Button>
        </div>
      </>
    )
  }
  if (!data.appointments || !data.slots) {
    return (
      <>
        {toolbar(newBooking(true))}
        <Spinner size="medium" aria-label={t('common.loading')} />
      </>
    )
  }

  const columns = toColumns({
    range:
      view === 'week'
        ? { view, dates, master }
        : { view, date, staff: oneMaster ? [master] : masters },
    appointments: data.appointments,
    slots: data.slots,
    timeZone,
    now,
    labels: {
      ended: (text) => t('calendar.ended', { text }),
      booking: (time, name) => (
        <>
          <span aria-hidden>{time}</span> {name}
        </>
      ),
      column: (label, off) =>
        off ? (
          <span className={styles.columnLabel}>
            {label}
            <Typography variant="t4" component="span" color="grey-400">
              {t('calendar.off')}
            </Typography>
          </span>
        ) : (
          label
        ),
      day: (d) => dayLabel(d, i18n.language),
      seats: (title, free, capacity) =>
        t('calendar.seats', {
          title: title ?? t('calendar.meeting'),
          free,
          capacity,
        }),
    },
  })
  const firstLook = visibleRange(
    columns.flatMap((c) => c.items),
    emptyDay,
  )

  // What can be booked: ahead of now, and of a master with a column on screen.
  const waiting = autoOpen && date === askedDate
  const free = freeSlotsOf(data.slots, oneMaster ? [master] : masters, now)
  const dialog: { slot?: Slot } | undefined =
    booking ?? (waiting && free.length > 0 ? {} : undefined)
  // A column is a master (day view) or a date (week view).
  const bookAt = (columnId: string, minute: number) => {
    const slot = slotAt(
      free,
      view === 'week' ? master.id : columnId,
      view === 'week' ? columnId : date,
      minute,
      timeZone,
    )
    if (slot) setBooking({ slot })
  }

  // Looked up in the loaded data, so a reload shows its seats as they are now.
  const asked = openItem
    ? data.appointments.find((a) => a.id === openItem)
    : undefined
  // A seat is not on the grid by itself: its link opens its meeting.
  const shown = asked ? (seatMeetingItemId(asked) ?? openItem) : openItem
  const meeting = shown && meetingOf(shown, data.slots, data.appointments)
  // Or, when the item is a booking of the hours, that booking as loaded now —
  // a cancelled one is gone from the list, and its dialog with it.
  const opened = shown && !meeting ? asked : undefined

  return (
    <>
      {toolbar(newBooking(free.length === 0))}
      {waiting && free.length === 0 && (
        <Typography variant="t3" color="grey-500" role="status">
          {t('calendar.new.noFreeDay')}
        </Typography>
      )}
      <GridBox
        key={
          view === 'week'
            ? `week|${dates[0]}|${master.id}`
            : `day|${date}${oneMaster ? `|${master.id}` : ''}`
        }
        ref={gridBox}
        openAt={firstLook.startMinute}
      >
        <ScheduleGrid
          aria-label={t('calendar.grid')}
          columns={columns}
          startMinute={wholeDay.startMinute}
          endMinute={wholeDay.endMinute}
          onEmptyClick={bookAt}
          onItemClick={(_, itemId) => setOpenItem(itemId)}
        />
      </GridBox>
      {meeting && (
        <SessionModal
          businessId={businessId}
          timeZone={timeZone}
          meeting={meeting}
          mode={joinMode(meeting.slot, now, timeZone)}
          ended={new Date(meeting.slot.endsAt) <= now}
          finalFocus={gridBox}
          onChanged={data.refetch}
          onClose={() => setOpenItem(undefined)}
        />
      )}
      {opened && (
        <BookingModal
          businessId={businessId}
          timeZone={timeZone}
          booking={opened}
          masters={masters}
          started={new Date(opened.startsAt) <= now}
          finalFocus={gridBox}
          onChanged={data.refetch}
          onClose={() => setOpenItem(undefined)}
        />
      )}
      {dialog && (
        <NewBookingModal
          businessId={businessId}
          timeZone={timeZone}
          slots={free}
          masters={masters}
          initial={dialog.slot}
          presetClientId={presetId}
          onBooked={() => setPresetId(undefined)}
          finalFocus={newButton}
          onChanged={data.refetch}
          onClose={() => {
            setBooking(undefined)
            setAutoOpen(false)
          }}
        />
      )}
    </>
  )
}
