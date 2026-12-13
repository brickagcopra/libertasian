/**
 * Practice-area catalog for drafting skills (pleading templates).
 *
 * This is the single source of truth: the API serves it from
 * GET /pleadings/practice-areas and both web and mobile render whatever it
 * returns, so adding an area needs no client release.
 */

export type PracticeAreaGroup = 'core' | 'business' | 'specialized';

export interface PracticeAreaDefinition {
  key: string;
  label: string;
  group: PracticeAreaGroup;
  description: string;
}

export const PRACTICE_AREA_GROUP_LABELS: Record<PracticeAreaGroup, string> = {
  core: 'Core & Personal Practice',
  business: 'Business, Finance & Regulatory',
  specialized: 'Specialized & Emerging',
};

export const PRACTICE_AREAS: readonly PracticeAreaDefinition[] = [
  // ── Core & Personal Practice ─────────────────────────────
  {
    key: 'litigation',
    label: 'Litigation & Dispute Resolution',
    group: 'core',
    description:
      'Civil, commercial and administrative cases, appeals, arbitration and mediation.',
  },
  {
    key: 'criminal',
    label: 'Criminal Law',
    group: 'core',
    description:
      'Complaint-affidavits, counter-affidavits, bail, plea bargaining and white-collar matters.',
  },
  {
    key: 'family',
    label: 'Family & Estate Law',
    group: 'core',
    description:
      'Nullity, annulment, legal separation, custody, support, adoption, wills and estate settlement.',
  },
  {
    key: 'labor',
    label: 'Labor & Employment',
    group: 'core',
    description:
      'Employment contracts, due-process notices, NLRC and SEnA filings, HR compliance.',
  },
  {
    key: 'immigration',
    label: 'Immigration & Citizenship',
    group: 'core',
    description:
      'Visas, AEP and work permits, naturalization, recognition of citizenship and deportation.',
  },
  // ── Business, Finance & Regulatory ───────────────────────
  {
    key: 'corporate',
    label: 'Corporate & Commercial (M&A)',
    group: 'business',
    description:
      'SEC incorporation, by-laws, board resolutions, M&A, joint ventures and foreign investment.',
  },
  {
    key: 'tax',
    label: 'Taxation',
    group: 'business',
    description:
      'BIR protests, CTA petitions, rulings, customs and tariff, transfer pricing and compliance.',
  },
  {
    key: 'banking_finance',
    label: 'Banking, Finance & Capital Markets',
    group: 'business',
    description:
      'Loans and security, securities registration, FRIA rehabilitation, fintech and digital banking.',
  },
  {
    key: 'real_estate',
    label: 'Real Estate, Land & Construction',
    group: 'business',
    description:
      'Conveyances, land registration, leases, expropriation and construction contracts.',
  },
  {
    key: 'competition',
    label: 'Competition & Antitrust',
    group: 'business',
    description:
      'PCC merger notifications, abuse of dominance, anti-competitive agreements and trade regulation.',
  },
  // ── Specialized & Emerging ───────────────────────────────
  {
    key: 'ip',
    label: 'Intellectual Property',
    group: 'specialized',
    description:
      'Trademarks, copyright, patents, industrial designs, licensing and unfair competition.',
  },
  {
    key: 'data_privacy_tech',
    label: 'Data Privacy, Cybersecurity & TMT',
    group: 'specialized',
    description:
      'Data Privacy Act compliance, breach notification, cybercrime, telecoms, media and tech deals.',
  },
  {
    key: 'energy_resources',
    label: 'Energy, Mining & Natural Resources',
    group: 'specialized',
    description:
      'Power projects, ERC filings, mining rights, environmental compliance and resource regulation.',
  },
  {
    key: 'maritime_aviation',
    label: 'Admiralty, Maritime & Aviation',
    group: 'specialized',
    description:
      'Shipping, cargo claims, seafarer disputes, port and transport matters, aviation regulation.',
  },
  {
    key: 'government_ppp_election',
    label: 'Government, PPP & Election Law',
    group: 'specialized',
    description:
      'Public procurement, infrastructure PPPs, legislative advocacy and election contests.',
  },
] as const;

export const PRACTICE_AREA_KEYS: readonly string[] = PRACTICE_AREAS.map(
  (a) => a.key,
);

/**
 * Template categories (document kinds). Each maps to drafting instructions in
 * services/rag-service/src/pleadings/prompts.py CATEGORY_INSTRUCTIONS — keep
 * the two lists in step.
 */
export const TEMPLATE_CATEGORIES = [
  'motion',
  'complaint',
  'petition',
  'answer',
  'memorandum',
  'appeal',
  'contract',
  'affidavit',
  'letter',
  'opinion',
  'corporate_document',
  'regulatory_filing',
  'policy',
  'other',
] as const;

export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];
