import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { Href } from 'expo-router';
import type { BarSubjectCode } from '@libertasian/types';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export interface ConcernSubject {
  /** Shared bar-subject code — the value `POST /search` `barSubject` accepts. */
  code: BarSubjectCode;
  label: string;
  icon: IoniconName;
  /** Starter questions shown when the user enters Ask mode through this subject. */
  starters: readonly string[];
}

/**
 * Home-screen subject chips. Codes are the shared `BarSubjectCode` values the
 * search index tags (`bar_subjects`), NOT the derivatives taxonomy codes
 * (`mercantile_law`, `taxation`), which the search API would reject.
 * Public International Law is folded into Political Law, as on the bar.
 */
export const CONCERN_SUBJECTS: readonly ConcernSubject[] = [
  {
    code: 'criminal_law',
    label: 'Criminal Law',
    icon: 'hammer-outline',
    starters: [
      'What is the difference between estafa and theft?',
      'When is self-defense a valid justifying circumstance?',
      'What are the elements of cyber libel?',
    ],
  },
  {
    code: 'civil_law',
    label: 'Civil Law',
    icon: 'scale-outline',
    starters: [
      'What are the grounds to declare a marriage void for psychological incapacity?',
      'How is the legitime of compulsory heirs computed?',
      'Is a verbal contract to sell land enforceable?',
    ],
  },
  {
    code: 'labor_law',
    label: 'Labor Law',
    icon: 'briefcase-outline',
    starters: [
      'What are the just causes for dismissing an employee?',
      'How is separation pay computed in a retrenchment?',
      'When does a contractual worker become a regular employee?',
    ],
  },
  {
    code: 'taxation_law',
    label: 'Taxation',
    icon: 'cash-outline',
    starters: [
      'When does the BIR’s right to assess deficiency taxes prescribe?',
      'How do I protest a BIR deficiency tax assessment?',
      'What are the requisites for a valid tax exemption?',
    ],
  },
  {
    code: 'political_law',
    label: 'Political Law',
    icon: 'business-outline',
    starters: [
      'When is a warrantless search and seizure valid?',
      'What is the doctrine of qualified political agency?',
      'What are the grounds for impeachment?',
    ],
  },
  {
    code: 'commercial_law',
    label: 'Commercial Law',
    icon: 'storefront-outline',
    starters: [
      'When is a corporate officer personally liable for corporate debts?',
      'What are the requisites of a negotiable instrument?',
      'What is a common carrier’s liability for lost cargo?',
    ],
  },
  {
    code: 'remedial_law',
    label: 'Remedial Law',
    icon: 'document-text-outline',
    starters: [
      'What is the period to appeal a Regional Trial Court decision?',
      'When may a writ of preliminary injunction be issued?',
      'What is forum shopping and what are its consequences?',
    ],
  },
  {
    code: 'legal_ethics',
    label: 'Legal Ethics',
    icon: 'ribbon-outline',
    starters: [
      'When does a lawyer have a conflict of interest?',
      'Can a lawyer be disciplined for failing to pay a debt?',
      'What does the CPRA allow a lawyer to advertise?',
    ],
  },
];

/** Starter questions for Ask mode entered from the main CTA (no subject). */
export const GENERAL_STARTERS: readonly string[] = [
  'My employer dismissed me without notice. What are my rights?',
  'What can I do if someone refuses to pay back a loan?',
  'What are the grounds to declare a marriage void?',
];

export function concernSubjectFor(code: string | undefined | null): ConcernSubject | undefined {
  if (!code) return undefined;
  return CONCERN_SUBJECTS.find((subject) => subject.code === code);
}

/**
 * Route into the Search tab in Ask mode (AI answer). `n` is a per-tap nonce:
 * the tab screen stays mounted, so without it a second tap with the same
 * params would not re-run the route's param effect.
 */
export function askHref(subject?: BarSubjectCode, nonce: number = Date.now()): Href {
  return {
    pathname: '/(tabs)/search',
    params: { ask: '1', n: String(nonce), ...(subject ? { subject } : {}) },
  };
}
