import { queryOptions } from '@tanstack/react-query'

import { getPaddle, type PaddleConfig } from './paddle'

// What Paddle returned for one price: its text for the screen, the raw amount
// (a string of the currency's smallest units) and the currency it is in.
export interface PriceQuote {
  text: string
  total: string
  currency: string
}

// What Paddle shows for each of the plans' prices, as it formats them (the
// customer's currency, taxes, symbol): price ID → text and raw amount. A price Paddle does
// not return is missing, not guessed. The caller decides when it is `enabled`;
// without `paddle` it must not be.
export function pricePreviewOptions(
  paddle: PaddleConfig | undefined,
  priceIds: string[],
) {
  return queryOptions({
    queryKey: ['pricePreview', paddle?.clientToken, priceIds],
    // A price that can't be shown still leaves the plan buyable.
    retry: false,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Record<string, PriceQuote>> => {
      const client = await getPaddle(paddle!)
      const preview = await client.PricePreview({
        items: priceIds.map((priceId) => ({ priceId, quantity: 1 })),
      })
      // Each tier's own line item, not the preview's total of the whole basket.
      const prices: Record<string, PriceQuote> = {}
      const currency = preview.data.currencyCode
      for (const line of preview.data.details.lineItems) {
        prices[line.price.id] = {
          text: line.formattedTotals.total,
          total: line.unitTotals.total,
          currency,
        }
      }
      return prices
    },
  })
}
