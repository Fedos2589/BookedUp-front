import { useQueryClient } from '@tanstack/react-query'
import { useId, useRef, useState } from 'react'

import type { GroupsControllerList200Item } from '@/api/generated.schemas'
import {
  getGroupsControllerListQueryKey,
  useGroupsControllerCancel,
} from '@/api/schedule/schedule'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { focusFirstInvalid } from '@/forms/focusFirstInvalid'
import { bookingsInTheWay } from '@/pages/schedule/hasBookings'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import { cancelProblem } from './groupDays'

// The state of «cancel one session of a group»: the day, what is wrong with it,
// the request. The dialog of the group's dates owns it, so the question is a step
// of that dialog and not a second one; `onDone` is called after a cancel.
export function useCancelDate({
  staffId,
  group,
  onDone,
}: {
  staffId: string
  group: GroupsControllerList200Item
  onDone: () => void
}) {
  const { id: businessId } = useCurrentBusiness()
  const queryClient = useQueryClient()
  const formId = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [date, setDate] = useState('')
  const [problem, setProblem] = useState<'notMeeting' | 'cancelled'>()
  const cancel = useGroupsControllerCancel({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({
          queryKey: getGroupsControllerListQueryKey(businessId, staffId),
        }),
    },
  })

  useUnsavedInput(date !== '')

  return {
    formId,
    formRef,
    date,
    problem,
    cancel,
    inTheWay: bookingsInTheWay(cancel.error),
    pick: (value: string) => {
      setDate(value)
      setProblem(undefined)
    },
    // A new question starts empty: nothing is left from the last one.
    reset: () => {
      setDate('')
      setProblem(undefined)
      cancel.reset()
    },
    submit: () => {
      if (!date) return
      const found = cancelProblem(group, date)
      setProblem(found)
      if (found) {
        focusFirstInvalid(formRef.current)
        return
      }
      cancel.mutate(
        { businessId, staffId, groupId: group.id, date },
        { onSuccess: onDone },
      )
    },
  }
}
