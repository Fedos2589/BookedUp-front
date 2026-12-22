import { marked } from 'marked'

import type { LegalSlug } from '@/legal/documents'

const texts = import.meta.glob<string>('./content/en/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

// The document's text as HTML. The Markdown is this repo's own, so the output
// is trusted.
export const legalHtml = (slug: LegalSlug): string =>
  marked.parse(texts[`./content/en/${slug}.md`], { async: false })
