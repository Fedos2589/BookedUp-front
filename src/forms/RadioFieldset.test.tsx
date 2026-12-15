import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { Radio } from 'ted-ui/Radio/Radio'

import { RadioFieldset } from './RadioFieldset'

test('radio fieldset: the group is named by its legend and reports the choice', () => {
  const onValueChange = vi.fn()
  render(
    <RadioFieldset legend="Who is it" value="own" onValueChange={onValueChange}>
      <Radio value="own" label="Own phone" />
      <Radio value="dependent" label="Comes with someone" />
    </RadioFieldset>,
  )

  const group = screen.getByRole('radiogroup', { name: 'Who is it' })
  expect(group).toBeTruthy()
  fireEvent.click(screen.getByRole('radio', { name: 'Comes with someone' }))
  expect(onValueChange).toHaveBeenCalledWith('dependent')
})
