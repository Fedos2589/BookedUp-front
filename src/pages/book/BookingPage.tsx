import { getRouteApi, useRouter } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import type {
  PublicBookingControllerBook201,
  PublicBookingControllerBusiness200,
  PublicBookingControllerSlots200Item,
} from '@/api/generated.schemas'
import {
  getPublicBookingControllerBusinessQueryKey,
  getPublicBookingControllerMyBookingsQueryKey,
} from '@/api/public-booking/public-booking'
import { ApiError } from '@/apiFetch'
import { PagePending } from '@/pages/PagePending'
import { anyMasterOffered, onlyClasses } from './anyMasterOffered'
import { ANY_MASTER } from './bookingSearch'
import { defaultStaff } from './defaultStaff'
import styles from './BookingPage.module.scss'
import { BookScreen } from './BookScreen'
import { DoneStep } from './DoneStep'
import { LoadFailed } from './LoadFailed'
import { ContactLinks } from './ContactLinks'
import { hasContacts } from './contacts'
import { ContactsStep } from './ContactsStep'
import { MasterField } from './MasterField'
import { MyBookings } from './MyBookings'
import { NoMasters } from './NoMasters'
import { NoSuchPage } from './NoSuchPage'
import { OnlineBookingOff } from './OnlineBookingOff'
import { ReturningClient } from './ReturningClient'
import { type PickerSlot, pickedSlot } from './slotsForPicker'
import { TimeStep } from './TimeStep'
import { useBookingData } from './useBookingData'
import { useBusinessManifest } from './useBusinessManifest'

// An address naming a master the business doesn't have names nobody: the step
// then starts with the default one.
const knownStaff = (
  staff: string | undefined,
  business: PublicBookingControllerBusiness200,
  slots: PublicBookingControllerSlots200Item[],
) => {
  if (staff === ANY_MASTER) {
    return anyMasterOffered(business.masters, slots) ? staff : undefined
  }
  return business.masters.some((master) => master.id === staff)
    ? staff
    : undefined
}

const route = getRouteApi('/book/$businessSlug')

export function BookingPage() {
  const { businessSlug } = route.useParams()
  const navigate = route.useNavigate()
  const router = useRouter()
  const queryClient = useQueryClient()
  const search = route.useSearch()
  const { t, i18n } = useTranslation()
  const { business, slots, today } = useBookingData(businessSlug)
  // The time the client had chosen was taken by someone else meanwhile.
  const [taken, setTaken] = useState(false)
  const [booked, setBooked] = useState<PublicBookingControllerBook201>()
  // The time of the contacts step, kept from the moment the client reached it:
  // a refetch of the times (the booking itself takes its seat) must not take
  // the form away from under them.
  const [chosen, setChosen] = useState<PickerSlot>()
  useBusinessManifest(business.data?.slug, business.data?.name)

  if (business.error instanceof ApiError && business.error.status === 404) {
    return <NoSuchPage />
  }
  // No Telegram, or no subscription: nobody can book, so the times are not even
  // asked for. The client is told nothing of payment: that is the owner's matter.
  // The confirmation of a booking just made stays, even when the fresh answer
  // says the booking has closed meanwhile.
  const done = booked && search.done ? booked : undefined
  if (
    business.data &&
    !done &&
    (!business.data.clientSignIn || !business.data.bookingOpen)
  ) {
    return (
      <BookScreen businessName={business.data.name}>
        <Typography variant="t2" color="grey-500" component="h1">
          {business.data.name}
        </Typography>
        <OnlineBookingOff contacts={business.data} />
        {/* Without a subscription the client can still sign in: their bookings
            are theirs to see, cancel and move. */}
        {business.data.clientSignIn && (
          <ReturningClient
            slug={businessSlug}
            timeZone={business.data.timeZone}
            contacts={business.data}
          />
        )}
      </BookScreen>
    )
  }
  // A failed refetch keeps what is already on screen (the old data stays).
  if ((business.isError && !business.data) || (slots.isError && !slots.data)) {
    return (
      <LoadFailed
        onRetry={() => {
          if (business.isError) void business.refetch()
          if (slots.isError) void slots.refetch()
        }}
      />
    )
  }
  if (!business.data || !slots.data) return <PagePending />

  const staff =
    knownStaff(search.staff, business.data, slots.data) ??
    defaultStaff(business.data.masters, slots.data)

  const wanted =
    staff && search.contacts && chosen?.id !== search.slot
      ? pickedSlot(search.slot, {
          slots: slots.data,
          staff,
          timeZone: business.data.timeZone,
          masters: business.data.masters,
          today,
          daysAhead: business.data.maxDaysAhead,
          language: i18n.language,
        })
      : undefined
  if (wanted) setChosen(wanted)
  const contacts =
    search.contacts && chosen?.id === search.slot ? chosen : undefined
  // Back to the time step the client came from. Opened by its address there is
  // nothing behind, so the step replaces this one: with the chosen time for
  // «Back», without it when the time is gone.
  const leaveContacts = (keepTime: boolean) => {
    if (router.history.canGoBack()) router.history.back()
    else
      void navigate({
        search: keepTime
          ? { staff: search.staff, day: search.day, slot: search.slot }
          : { staff: search.staff },
        replace: true,
      })
  }

  return (
    <BookScreen
      businessName={business.data.name}
      className={done ? styles.narrow : ''}
    >
      <Typography variant="t2" color="grey-500" component="h1">
        {business.data.name}
      </Typography>
      {done ? (
        <DoneStep booked={done} business={business.data} />
      ) : contacts ? (
        <ContactsStep
          slug={businessSlug}
          timeZone={business.data.timeZone}
          businessContacts={business.data}
          slot={contacts}
          master={
            business.data.masters.find((m) => m.id === contacts.staffId)?.name
          }
          onBack={() => leaveContacts(true)}
          // The fresh answer says `bookingOpen: false`, and the page then shows
          // the off screen by itself.
          onClosed={() =>
            void queryClient.invalidateQueries({
              queryKey:
                getPublicBookingControllerBusinessQueryKey(businessSlug),
            })
          }
          onTaken={() => {
            setTaken(true)
            void slots.refetch()
            leaveContacts(false)
          }}
          onBooked={(result) => {
            setBooked(result)
            void slots.refetch()
            void queryClient.invalidateQueries({
              queryKey:
                getPublicBookingControllerMyBookingsQueryKey(businessSlug),
            })
            void navigate({
              search: { staff: search.staff, done: true },
              replace: true,
            })
          }}
        />
      ) : staff ? (
        <TimeStep
          title={t(
            onlyClasses(business.data.masters)
              ? 'booking.chooseClass'
              : 'booking.whenAndWho',
          )}
          before={
            <>
              <MyBookings
                slug={businessSlug}
                timeZone={business.data.timeZone}
              />
              {business.data.masters.length > 1 && (
                <MasterField
                  business={business.data}
                  slots={slots.data}
                  staff={staff}
                  // Another master, other times: the day and the time go.
                  onChange={(next) => {
                    setTaken(false)
                    void navigate({
                      search: { staff: next },
                      replace: true,
                      resetScroll: false,
                    })
                  }}
                />
              )}
            </>
          }
          emptyNote={
            hasContacts(business.data) &&
            slots.data.every((s) => s.full) && (
              <>
                <Typography variant="t3" color="grey-500">
                  {t('booking.callToBook')}
                </Typography>
                <ContactLinks contacts={business.data} />
              </>
            )
          }
          taken={taken}
          business={business.data}
          slots={slots.data}
          today={today}
          staff={staff}
          day={search.day}
          slot={search.slot}
          // Day and time refine the step: Back leaves it, not each tap.
          onChange={(choice) => {
            setTaken(false)
            void navigate({
              search: { staff, ...choice },
              replace: true,
              // Refining the step on screen, not a new one: the page stays put.
              resetScroll: false,
            })
          }}
          onContinue={() =>
            void navigate({
              search: {
                staff,
                day: search.day,
                slot: search.slot,
                contacts: true,
              },
            })
          }
        />
      ) : (
        // A business with no masters has nothing to book, but the client's
        // own bookings (to move or cancel) are still theirs.
        <NoMasters slug={businessSlug} timeZone={business.data.timeZone} />
      )}
    </BookScreen>
  )
}
