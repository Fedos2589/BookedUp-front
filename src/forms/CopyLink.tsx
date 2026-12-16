import { RiCheckLine, RiFileCopyLine, RiShareLine } from '@remixicon/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Input } from 'ted-ui/Input'
import { Typography } from 'ted-ui/Typography'

import styles from './CopyLink.module.scss'

// A link in a read-only field with «Send» (where the Web Share API exists) and
// «Copy link» under it. Without the Clipboard API (plain HTTP, e.g. a phone on
// the LAN) or when it refuses, the field is there to select and copy by hand,
// and the message says so. `onSent` is called once the link has left the page.
export function CopyLink({
  url,
  label,
  onSent,
}: {
  url: string
  label: string
  onSent?: () => void
}) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState<boolean>()

  const copy = async () => {
    try {
      if (!navigator.clipboard) throw new Error('no Clipboard API')
      await navigator.clipboard.writeText(url)
      setCopied(true)
      onSent?.()
    } catch {
      setCopied(false)
    }
  }
  // A closed share sheet rejects with an AbortError: nothing was sent, nothing
  // to say. Any other refusal says so, as a failed copy does.
  const share = async () => {
    try {
      await navigator.share({ url })
      onSent?.()
    } catch (error) {
      if ((error as { name?: string }).name !== 'AbortError') setCopied(false)
    }
  }

  return (
    <div className={styles.form}>
      <Input
        label={label}
        value={url}
        readOnly
        fullWidth
        onFocus={(event) => event.currentTarget.select()}
      />
      <div className={styles.actions}>
        {typeof navigator.share === 'function' && (
          <Button
            variant="ghost"
            colorScheme="black"
            size="small"
            onClick={() => void share()}
          >
            <RiShareLine size={16} aria-hidden />
            {t('common.send')}
          </Button>
        )}
        <Button
          variant="ghost"
          colorScheme="black"
          size="small"
          onClick={() => void copy()}
        >
          {copied ? (
            <RiCheckLine size={16} aria-hidden />
          ) : (
            <RiFileCopyLine size={16} aria-hidden />
          )}
          {t('common.copyLink')}
        </Button>
      </div>
      {/* Not the field's error: the link is fine, only copying it failed. */}
      {copied === true && (
        <Typography variant="t4" color="grey-400" role="status">
          {t('common.copied')}
        </Typography>
      )}
      {copied === false && (
        <Typography variant="t4" color="red-300" role="alert">
          {t('common.copyFailed')}
        </Typography>
      )}
    </div>
  )
}
