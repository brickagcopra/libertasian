import type { BarSubjectCode } from '@libertasian/types';

/**
 * Subject chips on `/search`, the same eight the mobile Home screen offers
 * (apps/mobile/src/features/home/legal-concerns.ts). Codes are the shared
 * `BarSubjectCode` values `POST /search` accepts as `barSubject` (a term
 * filter on the index's `bar_subjects` tags). Public International Law is
 * folded into Political Law, as on the bar.
 */
export const SEARCH_SUBJECT_CHIPS: readonly { code: BarSubjectCode; label: string }[] = [
  { code: 'criminal_law', label: 'Criminal Law' },
  { code: 'civil_law', label: 'Civil Law' },
  { code: 'labor_law', label: 'Labor Law' },
  { code: 'taxation_law', label: 'Taxation' },
  { code: 'political_law', label: 'Political Law' },
  { code: 'commercial_law', label: 'Commercial Law' },
  { code: 'remedial_law', label: 'Remedial Law' },
  { code: 'legal_ethics', label: 'Legal Ethics' },
];
