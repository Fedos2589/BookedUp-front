import {
  RiCalendarCloseLine,
  RiCalendarLine,
  RiDeleteBinLine,
  RiPencilLine,
} from '@remixicon/react'
import { type RefObject, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import type { GroupsControllerList200Item } from '@/api/generated.schemas'
import { RowMenu } from '@/menu/RowMenu'
import styles from '@/pages/schedule/Schedule.module.scss'
import { whenText } from './groupText'

export function GroupCard({
  group,
  onEdit,
  onCancel,
  onDates,
  onDelete,
  menuButton,
}: {
  group: GroupsControllerList200Item
  onEdit: () => void
  onCancel: () => void
  onDates: () => void
  onDelete: () => void
  // Set to this card's «⋯» when an item is chosen: where a dialog gives focus back.
  menuButton: RefObject<HTMLElement | null>
}) {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const text = useRef<HTMLElement>(null)
  // Whether the description is cut by the 3-line clamp, measured on screen: a
  // long paragraph without line breaks wraps too.
  const [cut, setCut] = useState(false)
  useLayoutEffect(() => {
    const el = text.current
    if (!el || open) return
    const measure = () => setCut(el.scrollHeight > el.clientHeight)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [group.description, open])

  return (
    <li className={styles.groupCard}>
      <div className={styles.groupBody}>
        <Typography variant="h5" component="span">
          {group.title}
        </Typography>
        <Typography variant="t3" color="grey-500" component="span">
          {whenText(group, i18n.language, t('schedule.groups.everyDay'))} ·{' '}
          {t('schedule.groups.seats', { count: group.capacity })}
        </Typography>
        {group.description && (
          <>
            <Typography
              ref={text}
              variant="t4"
              component="p"
              className={open ? styles.pre : `${styles.pre} ${styles.clamped}`}
            >
              {group.description}
            </Typography>
            {(cut || open) && (
              <Button
                type="button"
                variant="ghost"
                colorScheme="black"
                size="small"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
              >
                {t(open ? 'schedule.groups.less' : 'schedule.groups.more')}
              </Button>
            )}
          </>
        )}
      </div>
      <RowMenu
        returnFocus={menuButton}
        label={t('schedule.groups.actions', { title: group.title })}
        items={[
          {
            key: 'edit',
            label: t('schedule.groups.editShort'),
            icon: RiPencilLine,
            onSelect: onEdit,
          },
          {
            key: 'cancel',
            label: t('schedule.groups.cancelDay'),
            icon: RiCalendarCloseLine,
            onSelect: onCancel,
          },
          {
            key: 'dates',
            label: t('schedule.groups.datesShort'),
            icon: RiCalendarLine,
            onSelect: onDates,
          },
          {
            key: 'delete',
            label: t('schedule.groups.deleteShort'),
            icon: RiDeleteBinLine,
            danger: true,
            onSelect: onDelete,
          },
        ]}
      />
    </li>
  )
}
