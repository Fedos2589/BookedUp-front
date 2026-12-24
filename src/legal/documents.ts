// The legal documents, metadata only: the footer and the sign-up forms import
// this without pulling the texts (src/pages/legal/content.ts). A document's
// version is the date it took effect; a changed text gets a new date.
export const LEGAL_DOCUMENTS = [
  { slug: 'terms', titleKey: 'legal.docs.terms', version: '2026-12-22' },
  { slug: 'privacy', titleKey: 'legal.docs.privacy', version: '2026-12-22' },
  { slug: 'refunds', titleKey: 'legal.docs.refunds', version: '2026-12-22' },
  { slug: 'dpa', titleKey: 'legal.docs.dpa', version: '2026-12-22' },
  {
    slug: 'subprocessors',
    titleKey: 'legal.docs.subprocessors',
    version: '2026-12-22',
  },
] as const

export type LegalSlug = (typeof LEGAL_DOCUMENTS)[number]['slug']

export const legalDocument = (slug: string) =>
  LEGAL_DOCUMENTS.find((document) => document.slug === slug)

// What a sign-up form sends as `termsVersion`: the Terms' version the form showed.
export const TERMS_VERSION = LEGAL_DOCUMENTS[0].version
