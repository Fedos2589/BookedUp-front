import { RiCheckLine } from '@remixicon/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Input } from 'ted-ui/Input'

// «Copy link» (and «Share» where the browser can). No toast: /book stays light,
// so the button's own label says it worked. If copying fails, the link shows in
// a read-only field to copy by hand.
export function ShareLink({ url }: { url: string }) {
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
      <Button
        type="button"
        variant="solid"
        colorScheme="outline"
        fullWidth
        onClick={() => void copy()}
      >
        {copied ? (
          <>
            <RiCheckLine size={16} aria-hidden />
            {t('common.copied')}
          </>
        ) : (
          t('booking.copyLink')
        )}
      </Button>
      {typeof navigator.share === 'function' && (
        <Button
          type="button"
          variant="solid"
          colorScheme="outline"
          fullWidth
          onClick={share}
        >
          {t('booking.share')}
        </Button>
      )}
      {copied === false && (
        <Input
          label={t('booking.linkLabel')}
          value={url}
          readOnly
          fullWidth
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </>
  )
}
