import { useInfiniteQuery } from '@tanstack/react-query'

import {
  clientsControllerAppointments,
  getClientsControllerAppointmentsQueryKey,
} from '@/api/clients/clients'
import { PAGE_SIZE } from './paging'

// The client's bookings, newest first, a page at a time: each page's
// `nextCursor` opens the next (no offset, so a booking added meanwhile
// can't repeat a row). The key starts with the plain list's, so
// invalidating the client's appointments reloads this too.
export function useClientHistory(businessId: string, clientId: string) {
  return useInfiniteQuery({
    queryKey: [
      ...getClientsControllerAppointmentsQueryKey(businessId, clientId),
      'pages',
    ],
    queryFn: ({ pageParam, signal }) =>
      clientsControllerAppointments(
        businessId,
        clientId,
        { limit: PAGE_SIZE, cursor: pageParam },
        { signal },
      ),
    initialPageParam: undefined as string | undefined,
    // An empty page ends the paging, as in nextOffset, even with a cursor.
    getNextPageParam: (last) =>
      last.items.length > 0 ? last.nextCursor : undefined,
  })
}
