import type { MouseEvent } from 'react'

import { legalDocument, type LegalSlug } from '@/legal/documents'

// The legal document a plain left click on a link in the text leads to. Anything
// else — a new tab, mail, another site — stays with the browser.
export function linkedDocument(event: MouseEvent): LegalSlug | undefined {
  const modified =
    event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
  if (event.defaultPrevented || event.button !== 0 || modified) return
  const href = (event.target as Element).closest('a')?.getAttribute('href')
  const slug = href?.match(/^\/legal\/([^/?#]+)$/)?.[1]
  return slug ? legalDocument(slug)?.slug : undefined
}
