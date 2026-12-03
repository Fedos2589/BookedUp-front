import type { ReactElement, ReactNode } from 'react'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import styles from './AuthLayout.module.scss'

// «Question?» and the ghost button-link answering it, one centred row under a
// form. `link` is the router's <Link> the button renders as; nativeButton and
// role say it is an <a>, not a <button> (the kit only does that for `href`).
export function AuthSwitch({
  question,
  link,
  children,
}: {
  question?: string
  link: ReactElement
  children: ReactNode
}) {
  return (
    <div className={styles.switch}>
      {question && (
        <Typography variant="t2" color="grey-500">
          {question}
        </Typography>
      )}
      <Button
        variant="ghost"
        colorScheme="blue"
        size="small"
        render={link}
        nativeButton={false}
        role="link"
      >
        {children}
      </Button>
    </div>
  )
}
