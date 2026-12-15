import { type ReactNode, useId } from 'react'
import { RadioGroup } from 'ted-ui/RadioGroup/RadioGroup'
import { Typography } from 'ted-ui/Typography'

import styles from './RadioFieldset.module.scss'

// A question with radio answers: the legend above, the group named by it. One
// place for the gap between them — a `legend` takes no part in its fieldset's
// flex gap, so it carries the space itself.
export function RadioFieldset({
  legend,
  value,
  onValueChange,
  children,
}: {
  legend: string
  value: string
  onValueChange: (value: string) => void
  children: ReactNode
}) {
  const legendId = useId()
  return (
    <fieldset className={styles.fieldset}>
      <Typography
        variant="t3"
        component="legend"
        id={legendId}
        className={styles.legend}
      >
        {legend}
      </Typography>
      <RadioGroup
        aria-labelledby={legendId}
        value={value}
        onValueChange={(next) => onValueChange(String(next))}
      >
        {children}
      </RadioGroup>
    </fieldset>
  )
}
