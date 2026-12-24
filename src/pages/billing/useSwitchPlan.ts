import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  getBillingControllerDescribeQueryOptions,
  useBillingControllerChangePlan,
} from '@/api/billing/billing'
import type { BillingControllerChangePlanBody } from '@/api/generated.schemas'

const EVERY_MS = 3000
const GIVE_UP_MS = 60_000

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// «Switch»: the back asks Paddle to change the subscription, and the new plan
// reaches the back by webhook, which may lag. So after the request, ask for the
// billing state every 3 s until it shows the plan, for at most a minute:
// 'done', or 'late' when it still has not. The mutation is pending all that
// while, so the dialog's button keeps spinning.
export function useSwitchPlan(businessId: string) {
  const change = useBillingControllerChangePlan()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (
      target: BillingControllerChangePlanBody,
    ): Promise<'done' | 'late'> => {
      await change.mutateAsync({ businessId, data: target })
      for (let waited = 0; waited < GIVE_UP_MS; waited += EVERY_MS) {
        await wait(EVERY_MS)
        const { subscription } = await queryClient.fetchQuery({
          ...getBillingControllerDescribeQueryOptions(businessId),
          staleTime: 0,
        })
        if (
          subscription?.plan === target.plan &&
          subscription.interval === target.interval
        )
          return 'done'
      }
      return 'late'
    },
  })
}
