import { useTranslation } from 'react-i18next'
import { Combobox } from 'ted-ui/Combobox'
import { Typography } from 'ted-ui/Typography'

import type {
  PublicBookingControllerBusiness200,
  PublicBookingControllerSlots200Item,
} from '@/api/generated.schemas'
import { anyMasterOffered, onlyClasses } from './anyMasterOffered'
import { ANY_MASTER } from './bookingSearch'
import { hasFreeTime } from './hasFreeTime'

type Props = {
  business: PublicBookingControllerBusiness200
  slots: PublicBookingControllerSlots200Item[]
  staff: string
  onChange: (staff: string) => void
}

// Who to book with: «any» (hours masters only, a meeting has its own master)
// and each master. One with nothing free in the next 2 weeks stays in the
// list, greyed out, with the reason under the name.
export function MasterField({ business, slots, staff, onChange }: Props) {
  const { t } = useTranslation()
  const options = [
    ...(anyMasterOffered(business.masters, slots) ? [ANY_MASTER] : []),
    ...business.masters.map((master) => master.id),
  ]
  const nameOf = (id: string) =>
    id === ANY_MASTER
      ? t(
          onlyClasses(business.masters)
            ? 'booking.allClasses'
            : 'booking.anyMaster',
        )
      : (business.masters.find((m) => m.id === id)?.name ?? id)
  const noTime = (id: string) => id !== ANY_MASTER && !hasFreeTime(id, slots)

  return (
    <Combobox
      label={t('booking.master')}
      options={options}
      value={staff}
      onValueChange={(id) => id && id !== staff && onChange(id)}
      itemToStringLabel={nameOf}
      isItemDisabled={noTime}
      renderItem={(id) => (
        <>
          {nameOf(id)}
          {noTime(id) && (
            <Typography variant="t4" color="grey-500" component="div">
              {t('booking.noFreeTime')}
            </Typography>
          )}
        </>
      )}
    />
  )
}
