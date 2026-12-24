import { useEffect } from 'react'

// Forms holding typed input right now: a new app version waits for them
// (updatePolicy.ts), since switching versions reloads the page.
const dirtyForms = new Set<symbol>()

export const hasUnsavedInput = () => dirtyForms.size > 0

// An action that must not be cut by the reload (a tab opened for a payment page
// hides this one at once): hold at the click, call the result when it is done.
// Synchronous on purpose: an effect would come after the page is hidden.
export function holdUpdate() {
  const hold = Symbol('action in progress')
  dirtyForms.add(hold)
  return () => void dirtyForms.delete(hold)
}

// In a form: `useUnsavedInput(form.formState.isDirty)`.
export function useUnsavedInput(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return
    const form = Symbol('dirty form')
    dirtyForms.add(form)
    return () => {
      dirtyForms.delete(form)
    }
  }, [isDirty])
}
