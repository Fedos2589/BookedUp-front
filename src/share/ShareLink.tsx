import {
  RiCheckLine,
  RiExternalLinkLine,
  RiFileCopyLine,
  RiShareLine,
} from '@remixicon/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Input } from 'ted-ui/Input'
import { LiveRegion } from 'ted-ui/LiveRegion/LiveRegion'
import { Typography } from 'ted-ui/Typography'

import styles from './ShareLink.module.scss'

// «Copy link» (and «Share» where the browser can). No toast: /book stays light,
// so the button's own label says it worked (and a live region says it aloud).
// If copying fails, the link shows in a read-only field to copy by hand.
// `label` names the read-only field: whose link this is depends on the place.
export function ShareLink({
  url,
  label,
  compact,
  openHref,
}: {
  url: string
  label: string
  // Quiet text buttons in a row, for a page where the link is not the point.
  compact?: boolean
  // With it: an «Open» link beside «Copy», to see the page as a client does.
  openHref?: string
}) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState<boolean>()

  useEffect(() => {
    if (copied !== true) return
    const timer = setTimeout(() => setCopied(undefined), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      if (!navigator.clipboard) throw new Error('no Clipboard API')
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  const share = () => {
    // A dismissed sheet rejects; nothing to do then.
    navigator.share({ url }).catch(() => {})
  }

  return (
    <>
      <div className={compact ? styles.row : styles.pair}>
        <Button
          type="button"
          variant={compact ? 'ghost' : 'solid'}
          colorScheme={compact ? 'blue' : 'outline'}
          fullWidth={!compact}
          onClick={() => void copy()}
        >
          {copied ? (
            <>
              <RiCheckLine size={16} aria-hidden />
              {t('common.copied')}
            </>
          ) : (
            <>
              <RiFileCopyLine size={16} aria-hidden />
              {t('booking.copyLink')}
            </>
          )}
        </Button>
        {openHref && (
          <Button
            variant={compact ? 'ghost' : 'solid'}
            colorScheme={compact ? 'blue' : 'outline'}
            fullWidth={!compact}
            href={openHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            <RiExternalLinkLine size={16} aria-hidden />
            {t('bookingLink.open')}
          </Button>
        )}
        {typeof navigator.share === 'function' && (
          <Button
            type="button"
            variant={compact ? 'ghost' : 'solid'}
            colorScheme={compact ? 'blue' : 'outline'}
            fullWidth={!compact}
            onClick={share}
          >
            <RiShareLine size={16} aria-hidden />
            {t('booking.share')}
          </Button>
        )}
      </div>
      <LiveRegion
        politeness="polite"
        message={copied ? t('common.copied') : undefined}
      />
      {copied === false && (
        <>
          <Typography variant="t4" color="red-300" role="alert">
            {t('common.copyFailed')}
          </Typography>
          <Input
            label={label}
            value={url}
            readOnly
            fullWidth
            onFocus={(event) => event.currentTarget.select()}
          />
        </>
      )}
    </>
  )
}
