/**
 * Library (`/documents`) filter chips, built from the shared document-type
 * constants so they can never send a value the corpus does not hold.
 *
 * The chips used to send the abstract classes `case` / `statute` / `article` /
 * `outline`. No `legal_documents` row carries any of them, so every chip but
 * "All" returned an empty list. Each group below lists concrete
 * `document_type` values; the API takes them comma-separated.
 */
import {
  COURT_LABELS,
  COURT_VALUES,
  DOCUMENT_TYPE_GROUPS,
  DOCUMENT_TYPE_LABELS,
  type DocumentTypeValue,
} from '@libertasian/types';

export interface LibraryGroup {
  /** URL-safe key, used as the `/documents?group=` deep-link param. */
  slug: string;
  label: string;
  types: readonly DocumentTypeValue[];
  /**
   * Every type in the group is outside the API's FREE_DOCUMENT_TYPES
   * (apps/api/src/modules/documents/documents.service.ts), so a preview-only
   * account would get an empty list. Such groups are omitted, not disabled.
   */
  entitledOnly?: boolean;
}

/**
 * Supreme Court issuances: administrative matters, circulars, orders and bar
 * matters (the `sc_issuances` fetcher writes these from sc.judiciary.gov.ph).
 */
export const SC_ISSUANCE_TYPES: readonly DocumentTypeValue[] = [
  'administrative_matter',
  'administrative_circular',
  'sc_administrative_order',
  'memorandum_order',
  'oca_circular',
  'bar_matter',
];

function sharedGroup(label: string): readonly DocumentTypeValue[] {
  return DOCUMENT_TYPE_GROUPS.find((g) => g.label === label)?.types ?? [];
}

const SC_ISSUANCE_SET = new Set<string>(SC_ISSUANCE_TYPES);

export const LIBRARY_GROUPS: readonly LibraryGroup[] = [
  { slug: 'all', label: 'All', types: [] },
  { slug: 'jurisprudence', label: 'Jurisprudence', types: sharedGroup('Decisions'), entitledOnly: true },
  { slug: 'sc-issuances', label: 'SC Issuances', types: SC_ISSUANCE_TYPES },
  { slug: 'statutes', label: 'Statutes', types: sharedGroup('Statutes') },
  {
    // The shared "Rules" group minus the issuances, which have their own chip.
    slug: 'rules',
    label: 'Rules',
    types: sharedGroup('Rules').filter((t) => !SC_ISSUANCE_SET.has(t)),
  },
  { slug: 'bar-qa', label: 'Bar Q&A', types: sharedGroup('Bar Q&A'), entitledOnly: true },
];

/** The groups this account can get results from, in display order. */
export function libraryGroupsFor(entitled: boolean): readonly LibraryGroup[] {
  return entitled ? LIBRARY_GROUPS : LIBRARY_GROUPS.filter((g) => !g.entitledOnly);
}

export function libraryGroupBySlug(slug: string | undefined): LibraryGroup | undefined {
  return slug ? LIBRARY_GROUPS.find((g) => g.slug === slug) : undefined;
}

export function libraryGroupByLabel(label: string): LibraryGroup | undefined {
  return LIBRARY_GROUPS.find((g) => g.label === label);
}

/**
 * Court chips. The API matches `court` with a case-insensitive `contains` on
 * the stored display text ("Supreme Court"), so the chip must send that text:
 * the old `SUPREME_COURT` keys matched no row at all.
 */
export const LIBRARY_COURTS: readonly { value: string; label: string }[] = COURT_VALUES.map(
  (v) => ({ value: COURT_LABELS[v], label: COURT_LABELS[v] }),
);

/** Section heading for a concrete document type. */
export function documentTypeLabel(type: string): string {
  const known = (DOCUMENT_TYPE_LABELS as Record<string, string | undefined>)[type];
  return known ?? type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
