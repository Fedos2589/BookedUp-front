import { Trans } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { SUPPORT_EMAIL } from '@/support'

// «Can't be changed yet — write to support@…»: what a read-only setting says.
export function CannotChange() {
  return (
    <Typography variant="t3" color="grey-500">
      <Trans
        i18nKey="settings.cannotChange"
        values={{ email: SUPPORT_EMAIL }}
        components={{
          support: (
            <Button
              variant="ghost"
              colorScheme="blue"
              size="small"
              href={`mailto:${SUPPORT_EMAIL}`}
            >
              {null}
            </Button>
          ),
        }}
      />
    </Typography>
  )
}
