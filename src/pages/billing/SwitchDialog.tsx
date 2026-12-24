import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from 'ted-ui/ConfirmDialog'
import { Typography } from 'ted-ui/Typography'

import type { Tier } from './tiers'

export interface SwitchTarget {
  tier: Tier
  interval: 'MONTH' | 'YEAR'
  // The subscription's own plan, only the period changes.
  samePlan: boolean
  // Paddle's text for the price, when it was loaded.
  price: string | undefined
  // The new plan's masters; null — any number.
  staffLimit: number | null
}

// «Switch to Pro?»: what it will cost, that the charge is recalculated now, and,
// when the plan has fewer masters than the business already has, that they stay
// but no new ones can be added.
export function SwitchDialog({
  target,
  staffCount,
  loading,
  failure,
  finalFocus,
  onConfirm,
  onClose,
}: {
  target: SwitchTarget | undefined
  staffCount: number
  loading: boolean
  // The back refused (409: the payment or a cancel stands in the way) or failed.
  failure: 'conflict' | 'failed' | undefined
  finalFocus: RefObject<HTMLElement | null>
  onConfirm: () => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const tooMany = target?.staffLimit != null && staffCount > target.staffLimit
  return (
    <ConfirmDialog
      isVisible={!!target}
      title={t(
        target?.samePlan
          ? target.interval === 'YEAR'
            ? 'billing.switch.titleYear'
            : 'billing.switch.titleMonth'
          : 'billing.switch.title',
        { plan: target ? t(target.tier.nameKey) : '' },
      )}
      confirmLabel={t('billing.switch.confirm')}
      loading={loading}
      finalFocus={finalFocus}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      {target && (
        <>
          {target.price && (
            <Typography variant="t2" component="p">
              {target.price}{' '}
              {t(
                target.interval === 'YEAR'
                  ? 'billing.perYear'
                  : 'billing.perMonth',
              )}
            </Typography>
          )}
          <Typography variant="t2" component="p">
            {t('billing.switch.prorata')}
          </Typography>
          {tooMany && (
            <Typography variant="t2" component="p" color="red-300">
              {t('billing.switch.downgrade', {
                count: staffCount,
                limit: target.staffLimit,
              })}
            </Typography>
          )}
          {failure && (
            <Typography variant="t4" component="p" color="red-300" role="alert">
              {t(
                failure === 'conflict'
                  ? 'billing.switch.conflict'
                  : 'billing.switch.failed',
              )}
            </Typography>
          )}
        </>
      )}
    </ConfirmDialog>
  )
}
