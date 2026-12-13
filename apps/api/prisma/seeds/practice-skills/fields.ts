/**
 * Reusable input fields for drafting-skill templates. Keep area files terse:
 * compose these with skill-specific fields instead of repeating them.
 */
import type { PleadingTemplateSectionSeed } from '../pleading-templates';

type Field = PleadingTemplateSectionSeed;

export const text = (
  key: string,
  label: string,
  description: string,
  required = true,
): Field => ({ key, label, description, required, inputType: 'text' });

export const textarea = (
  key: string,
  label: string,
  description: string,
  required = true,
): Field => ({ key, label, description, required, inputType: 'textarea' });

export const date = (
  key: string,
  label: string,
  description: string,
  required = true,
): Field => ({ key, label, description, required, inputType: 'date' });

export const select = (
  key: string,
  label: string,
  description: string,
  options: string[],
  required = true,
): Field => ({ key, label, description, required, inputType: 'select', options });

export const parties = (
  key: string,
  label: string,
  description: string,
  required = true,
): Field => ({ key, label, description, required, inputType: 'party_list' });

// ── Common blocks ──────────────────────────────────────────

/** Court / tribunal / agency, docket number. */
export const caption = (forum = 'Court, tribunal or agency'): Field[] => [
  text('court', forum, 'Full name and branch/station, e.g. "RTC Branch 45, Manila"'),
  text('case_number', 'Case / Docket Number', 'Leave blank if not yet docketed', false),
];

export const factsField = (
  description = 'Narrate the material facts in chronological order, with dates',
): Field => textarea('facts', 'Material Facts', description);

export const reliefField = (
  description = 'State the specific relief or outcome sought',
): Field => textarea('relief_sought', 'Relief Sought', description);

export const legalBasisField = (): Field =>
  textarea(
    'legal_basis',
    'Legal Basis (optional)',
    'Statutes, rules or jurisprudence counsel wants relied on',
    false,
  );

/** Parties to an agreement (name, citizenship/nationality, address, signatory). */
export const contractParties = (): Field[] => [
  parties('party_a', 'First Party', 'Name, citizenship or state of incorporation, address, authorized signatory'),
  parties('party_b', 'Second Party', 'Name, citizenship or state of incorporation, address, authorized signatory'),
];

/** Execution details shared by notarized instruments. */
export const executionFields = (): Field[] => [
  text('place_of_execution', 'Place of Execution', 'City/municipality where signed and notarized'),
  date('execution_date', 'Date of Execution', 'Intended signing date', false),
];

/** Affiant block for sworn statements. */
export const affiantFields = (): Field[] => [
  text('affiant_name', 'Affiant', 'Full name of the person executing the affidavit'),
  text('affiant_details', 'Affiant Details', 'Age, civil status, citizenship, address'),
];
