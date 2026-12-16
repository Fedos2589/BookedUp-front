export type ScheduleSearch = {
  // The master whose schedule opens (a link from «master added»).
  staffId?: string
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export const scheduleSearchOf = (
  search: Record<string, unknown>,
): ScheduleSearch => ({
  staffId:
    typeof search.staffId === 'string' && UUID.test(search.staffId)
      ? search.staffId
      : undefined,
})
