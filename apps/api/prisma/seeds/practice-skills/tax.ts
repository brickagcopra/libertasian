/**
 * Taxation drafting skills (BIR, CTA, customs, incentives).
 */
import type { PleadingTemplateSeed } from '../pleading-templates';
import {
  caption,
  factsField,
  reliefField,
  legalBasisField,
  text,
  textarea,
  select,
  date,
  parties,
} from './fields';

const TAX_TYPES = [
  'Income tax',
  'Value-added tax',
  'Withholding tax on compensation',
  'Expanded withholding tax',
  'Final withholding tax',
  'Documentary stamp tax',
  'Percentage tax',
  'Estate tax',
  'Donor\'s tax',
  'Excise tax',
];

const taxpayerFields = () => [
  text('taxpayer', 'Taxpayer', 'Registered name, TIN and Revenue District Office'),
  text('taxable_period', 'Taxable Period', 'Year or quarter covered, e.g. "CY 2023"'),
];

export const taxSkills: PleadingTemplateSeed[] = [
  {
    name: 'Reply to Preliminary Assessment Notice',
    slug: 'tax-reply-to-pan',
    category: 'letter',
    practiceArea: 'tax',
    description:
      'Written reply contesting the findings in a BIR Preliminary Assessment Notice before a formal assessment issues.',
    templateJson: {
      sections: [
        ...taxpayerFields(),
        text('pan_reference', 'PAN Reference', 'PAN number, issuing office and date of receipt'),
        select('tax_types', 'Tax Type(s) Assessed', 'Principal deficiency tax type', TAX_TYPES),
        textarea('findings', 'BIR Findings Contested', 'Each finding with the assessed amount'),
        textarea('defenses', 'Defenses per Finding', 'Factual and legal arguments, including prescription and lack of authority (LOA) issues'),
        textarea('documents', 'Supporting Documents', 'Documents attached or to follow', false),
      ],
      outputFormat: 'reply_to_pan',
      authorities: [
        'National Internal Revenue Code, Sec. 228 (protesting of assessment)',
        'National Internal Revenue Code, Secs. 203 and 222 (periods to assess)',
        'Revenue Regulations No. 12-99, as amended (due process in issuing assessments)',
      ],
      verifyChecklist: [
        'Count the reply period from receipt of the PAN under the current amendment to RR 12-99',
        'Verify the examiner was covered by a valid Letter of Authority for the period and tax types examined',
        'Check whether the assessment period has prescribed and whether any waiver is valid in form',
        'Serve on the office indicated in the PAN and keep proof of receipt',
      ],
    },
  },
  {
    name: 'Administrative Protest of Final Assessment Notice / FLD',
    slug: 'tax-protest-fan-fld',
    category: 'letter',
    practiceArea: 'tax',
    description:
      'Request for reconsideration or reinvestigation protesting a Formal Letter of Demand and Final Assessment Notice.',
    templateJson: {
      sections: [
        ...taxpayerFields(),
        text('fan_reference', 'FLD/FAN Reference', 'Numbers, issuing office, assessed amount and date of receipt'),
        select('protest_type', 'Type of Protest', 'Reconsideration is on existing records; reinvestigation allows new evidence', [
          'Request for reconsideration',
          'Request for reinvestigation',
        ]),
        select('tax_types', 'Tax Type(s) Assessed', 'Principal deficiency tax type', TAX_TYPES),
        textarea('grounds', 'Grounds of Protest', 'Nature of protest, facts, applicable law and jurisprudence per deficiency item'),
        textarea('procedural_defects', 'Procedural Defects', 'Lack of LOA, prescription, defective waiver, failure to state facts and law', false),
        textarea('documents', 'Documents to be Submitted', 'For reinvestigation, list documents to be submitted within the allowed period', false),
      ],
      outputFormat: 'administrative_protest',
      authorities: [
        'National Internal Revenue Code, Sec. 228',
        'Revenue Regulations No. 12-99, as amended (due process in issuing assessments)',
        'Court of Tax Appeals law (RA 1125, as amended by RA 9282), Sec. 7(a)(2) (inaction of the Commissioner)',
      ],
      verifyChecklist: [
        'File within 30 days from receipt of the FLD/FAN; late protests make the assessment final',
        'For reinvestigation, submit supporting documents within 60 days from filing the protest',
        'Confirm the current RR governing protests (RR 12-99 as amended by later regulations) and required protest contents',
        'Calendar the 180-day period for BIR action and the 30-day window to appeal to the CTA',
        'Pay any undisputed portion to avoid accrual of interest',
      ],
    },
  },
  {
    name: 'Petition for Review with the Court of Tax Appeals',
    slug: 'tax-cta-petition-for-review',
    category: 'petition',
    practiceArea: 'tax',
    court: 'Court of Tax Appeals',
    description:
      'Petition for review before a CTA Division from a decision or inaction of the Commissioner of Internal Revenue, Customs, or other agency within CTA jurisdiction.',
    templateJson: {
      sections: [
        ...caption('Court of Tax Appeals (Division)'),
        parties('petitioner', 'Petitioner', 'Taxpayer name, TIN and address'),
        select('respondent', 'Respondent', 'Agency head whose action is appealed', [
          'Commissioner of Internal Revenue',
          'Commissioner of Customs',
          'Secretary of Finance',
          'Local treasurer / Regional Trial Court (local tax)',
        ]),
        select('appealable_act', 'Appealable Act', 'Basis of CTA jurisdiction', [
          'Decision denying protest',
          'Inaction on protest for 180 days',
          'Decision/inaction on refund claim',
          'Decision of the Commissioner of Customs',
        ]),
        date('receipt_date', 'Date of Receipt', 'Date of receipt of the decision or lapse of the period for action'),
        factsField(),
        textarea('assignment_of_errors', 'Assignment of Errors / Issues', 'Errors committed by respondent'),
        legalBasisField(),
        reliefField('Cancellation of assessment, refund amount, or other relief'),
      ],
      outputFormat: 'petition_for_review',
      authorities: [
        'RA 1125, as amended by RA 9282 and RA 9503, Secs. 7 and 11',
        'Revised Rules of the Court of Tax Appeals (A.M. No. 05-11-07-CTA)',
        'National Internal Revenue Code, Secs. 228 and 229',
      ],
      verifyChecklist: [
        'File within 30 days from receipt of the decision or from lapse of the 180-day period; the period is jurisdictional',
        'Pay docket and legal fees and comply with the CTA rules on verification, certification against forum shopping and copies',
        'Consider whether a motion to suspend collection (with bond) is needed',
        'Attach certified true copies of the assailed decision and material portions of the record',
      ],
    },
  },
  {
    name: 'Request for BIR Ruling',
    slug: 'tax-request-for-bir-ruling',
    category: 'regulatory_filing',
    practiceArea: 'tax',
    description:
      'Request to the Commissioner of Internal Revenue for a ruling or confirmation on the tax treatment of a transaction.',
    templateJson: {
      sections: [
        text('taxpayer', 'Requesting Taxpayer', 'Name, TIN and RDO'),
        select('ruling_type', 'Ruling Type', 'Nature of the ruling requested', [
          'Interpretative ruling',
          'Confirmatory ruling (tax-free exchange)',
          'Exemption ruling',
          'Other',
        ]),
        factsField('Complete facts of the transaction, parties and documents'),
        textarea('issues', 'Issues', 'Specific tax questions presented'),
        textarea('position', 'Taxpayer\'s Position', 'Requested treatment and supporting law'),
        textarea('attachments', 'Attachments', 'Contracts, corporate documents, certificates', false),
      ],
      outputFormat: 'ruling_request',
      authorities: [
        'National Internal Revenue Code, Sec. 4 (power of the Commissioner to interpret tax laws)',
      ],
      verifyChecklist: [
        'Check current BIR issuances on which matters are rulable and which no longer need a ruling',
        'Confirm the filing fee and documentary requirements under the current BIR rules on rulings',
        'Confirm no pending audit or case covers the same issue, which may bar a ruling',
        'Disclose all material facts; a ruling is valid only for the facts stated',
      ],
    },
  },
  {
    name: 'Claim for Tax Refund or Tax Credit',
    slug: 'tax-claim-for-refund-or-credit',
    category: 'regulatory_filing',
    practiceArea: 'tax',
    description:
      'Administrative claim for refund or tax credit certificate of erroneously paid tax or unutilized input VAT.',
    templateJson: {
      sections: [
        ...taxpayerFields(),
        select('claim_type', 'Claim Type', 'Basis of the claim', [
          'Erroneously or illegally collected tax (Sec. 229)',
          'Excess creditable withholding tax (income tax)',
          'Unutilized input VAT on zero-rated sales (Sec. 112)',
          'Other',
        ]),
        select('remedy', 'Remedy', 'Refund or tax credit certificate', ['Cash refund', 'Tax credit certificate']),
        text('amount', 'Amount Claimed', 'Amount in pesos'),
        date('payment_date', 'Date of Payment / Close of Quarter', 'Reference date for the two-year period'),
        factsField(),
        textarea('documents', 'Supporting Documents', 'Returns, proof of payment, invoices, zero-rating evidence'),
      ],
      outputFormat: 'refund_claim',
      authorities: [
        'National Internal Revenue Code, Secs. 204(C) and 229',
        'National Internal Revenue Code, Sec. 112 (refund or credit of input VAT)',
        'National Internal Revenue Code, Sec. 76 (final adjustment return; irrevocability of carry-over)',
      ],
      verifyChecklist: [
        'Confirm the two-year period has not lapsed (from payment, or from close of the quarter for VAT)',
        'For VAT refunds, confirm the current BIR processing period and the CTA appeal window counted from the decision or inaction',
        'Confirm invoicing requirements for zero-rated sales were met (VAT invoice/receipt contents)',
        'For excess CWT, confirm the carry-over option was not previously chosen',
      ],
    },
  },
  {
    name: 'Application for Tax Treaty Relief',
    slug: 'tax-treaty-relief-application',
    category: 'regulatory_filing',
    practiceArea: 'tax',
    description:
      'Application or request for confirmation of preferential treaty rates on income paid to a non-resident.',
    templateJson: {
      sections: [
        parties('nonresident', 'Non-Resident Income Earner', 'Name, country of residence, foreign TIN'),
        text('withholding_agent', 'Withholding Agent', 'Philippine payor name, TIN and RDO'),
        select('income_type', 'Income Type', 'Category of income', [
          'Dividends',
          'Interest',
          'Royalties',
          'Business profits',
          'Capital gains',
          'Services / other',
        ]),
        text('treaty', 'Applicable Tax Treaty', 'Philippines–[country] tax treaty and article relied on'),
        text('treaty_rate', 'Treaty Rate Claimed', 'Rate under the treaty versus domestic rate'),
        factsField('Transaction facts, contracts and payment dates'),
        textarea('documents', 'Supporting Documents', 'Certificate of residence, beneficial ownership evidence, contracts', false),
      ],
      outputFormat: 'treaty_relief_application',
      authorities: [
        'National Internal Revenue Code, Secs. 28(B) and 25(B) (taxation of non-residents)',
      ],
      verifyChecklist: [
        'Confirm the current BIR issuance on treaty relief procedure (forms, timing of filing, whether pre-application or post-payment confirmation applies)',
        'Obtain a tax residency certificate from the foreign tax authority for the relevant period',
        'Check beneficial ownership and any anti-abuse/limitation of benefits clause in the treaty',
        'Confirm the treaty is in force and the article and rate cited',
      ],
    },
  },
  {
    name: 'Application for Compromise or Abatement',
    slug: 'tax-compromise-abatement-application',
    category: 'regulatory_filing',
    practiceArea: 'tax',
    description:
      'Application to compromise or abate a tax liability on the ground of doubtful validity, financial incapacity, or unjust or excessive assessment.',
    templateJson: {
      sections: [
        ...taxpayerFields(),
        select('remedy', 'Remedy', 'Remedy requested', ['Compromise settlement', 'Abatement / cancellation']),
        select('ground', 'Ground', 'Ground invoked', [
          'Reasonable doubt as to validity of the assessment',
          'Financial incapacity to pay',
          'Unjust or excessively assessed tax',
          'Administration and collection costs do not justify collection',
        ]),
        text('assessed_amount', 'Assessed Amount', 'Basic tax, surcharge, interest and compromise penalty'),
        text('offer', 'Amount Offered', 'Proposed compromise amount, if applicable', false),
        factsField(),
        textarea('documents', 'Supporting Documents', 'Financial statements, waiver of bank secrecy, assessment documents'),
      ],
      outputFormat: 'compromise_application',
      authorities: [
        'National Internal Revenue Code, Sec. 204(A) and (B)',
      ],
      verifyChecklist: [
        'Confirm minimum compromise rates and approval levels under current BIR regulations',
        'For financial incapacity, attach the waiver of bank secrecy required by Sec. 6(F) of the NIRC',
        'Confirm the case is not excluded from compromise (e.g., withholding tax cases, criminal fraud cases)',
        'Confirm the BIR forms and filing office for the application',
      ],
    },
  },
  {
    name: 'Transfer Pricing Documentation Memo',
    slug: 'tax-transfer-pricing-memo',
    category: 'opinion',
    practiceArea: 'tax',
    description:
      'Memo supporting the arm\'s-length nature of related-party transactions, organized along the transfer pricing documentation requirements.',
    templateJson: {
      sections: [
        text('taxpayer', 'Taxpayer', 'Name, TIN, group structure'),
        textarea('transactions', 'Controlled Transactions', 'Type, counterparties and amounts of related-party transactions'),
        textarea('functional_analysis', 'Functional Analysis', 'Functions performed, assets used and risks assumed by each party'),
        select('method', 'Pricing Method', 'Method selected', [
          'Comparable uncontrolled price',
          'Resale price',
          'Cost plus',
          'Profit split',
          'Transactional net margin',
        ]),
        textarea('comparables', 'Comparables and Results', 'Benchmarking data and arm\'s-length range', false),
        text('period', 'Period Covered', 'Taxable year'),
      ],
      outputFormat: 'transfer_pricing_memo',
      authorities: [
        'National Internal Revenue Code, Sec. 50 (allocation of income and deductions)',
        'Revenue Regulations No. 2-2013 (Transfer Pricing Guidelines)',
      ],
      verifyChecklist: [
        'Confirm current BIR related-party transaction reporting requirements (e.g., the related-party transaction form) and their thresholds and deadlines',
        'Update comparables to the period covered',
        'Confirm documentation is contemporaneous and available within the period the BIR allows upon request',
      ],
    },
  },
  {
    name: 'Customs Protest or Appeal under the CMTA',
    slug: 'tax-customs-protest-cmta',
    category: 'petition',
    practiceArea: 'tax',
    description:
      'Protest against a customs assessment or appeal of a customs decision (valuation, classification, seizure and forfeiture) under the Customs Modernization and Tariff Act.',
    templateJson: {
      sections: [
        text('importer', 'Importer / Claimant', 'Name, TIN, importer accreditation'),
        text('port', 'Port and Office', 'Port of entry and the District Collector or office concerned'),
        select('matter', 'Matter Protested', 'Subject of protest or appeal', [
          'Valuation',
          'Tariff classification',
          'Seizure and forfeiture',
          'Assessment of duties and taxes',
          'Other',
        ]),
        text('entry_reference', 'Entry Reference', 'Import entry number, bill of lading, assessment or decision reference'),
        date('receipt_date', 'Date of Receipt of Assessment/Decision', 'Reference date for the protest or appeal period'),
        factsField(),
        textarea('grounds', 'Grounds', 'Legal and factual grounds, including valuation method or tariff heading relied on'),
        reliefField(),
      ],
      outputFormat: 'customs_protest',
      authorities: [
        'Customs Modernization and Tariff Act (RA 10863), provisions on protest and review of decisions',
        'RA 1125, as amended by RA 9282 (CTA jurisdiction over customs decisions)',
      ],
      verifyChecklist: [
        'Confirm the protest or appeal period and filing office under the CMTA and current CAOs/CMOs',
        'Confirm whether payment of the assessed amount is required as a condition for protest',
        'Confirm the AHTN version and tariff rates in force on the date of importation',
        'Attach commercial invoice, packing list, bill of lading and valuation support',
      ],
    },
  },
  {
    name: 'Estate Tax Return Support Memo and Amnesty Check',
    slug: 'tax-estate-tax-memo',
    category: 'opinion',
    practiceArea: 'tax',
    description:
      'Memo computing estate tax, listing documentary requirements for the eCAR, and checking availability of estate tax amnesty.',
    templateJson: {
      sections: [
        text('decedent', 'Decedent', 'Name, TIN, date of death, residence, citizenship'),
        date('date_of_death', 'Date of Death', 'Determines the applicable law and rate'),
        parties('heirs', 'Heirs', 'Heirs and their relationship to the decedent'),
        textarea('gross_estate', 'Gross Estate', 'Real property (with zonal/assessed values), shares, bank deposits, vehicles, other assets'),
        textarea('deductions', 'Claimed Deductions', 'Standard deduction, family home, claims against the estate, share of surviving spouse'),
        select('settlement_mode', 'Mode of Settlement', 'How the estate will be settled', [
          'Extrajudicial settlement',
          'Judicial settlement',
          'Affidavit of self-adjudication',
        ]),
      ],
      outputFormat: 'estate_tax_memo',
      authorities: [
        'National Internal Revenue Code, Secs. 84–97 (estate tax), as amended by the TRAIN Law (RA 10963)',
        'Estate Tax Amnesty Act (RA 11213), as amended',
      ],
      verifyChecklist: [
        'Confirm whether the estate tax amnesty availment period is still open; it was extended by later laws and may have lapsed',
        'Apply the estate tax law in force at the date of death',
        'Confirm the filing deadline and any extension, and the RDO with jurisdiction over the decedent\'s residence',
        'Publish the extrajudicial settlement once a week for three consecutive weeks (Rule 74, Rules of Court)',
        'Obtain the eCAR per property before transfer at the Registry of Deeds',
      ],
    },
  },
  {
    name: 'CREATE / CREATE MORE Incentive Compliance Memo',
    slug: 'tax-create-incentives-memo',
    category: 'opinion',
    practiceArea: 'tax',
    description:
      'Memo on eligibility for and compliance with fiscal incentives for registered business enterprises under CREATE and CREATE MORE.',
    templateJson: {
      sections: [
        text('enterprise', 'Enterprise', 'Name, IPA registration (PEZA, BOI or other) and registered activity'),
        select('investment_promotion_agency', 'Investment Promotion Agency', 'Registering agency', [
          'PEZA',
          'BOI',
          'Other ecozone authority',
          'Not yet registered',
        ]),
        select('enterprise_type', 'Enterprise Type', 'Classification for incentive purposes', [
          'Export enterprise',
          'Domestic market enterprise',
          'Unsure',
        ]),
        textarea('current_incentives', 'Current Incentives', 'ITH, SCIT/enhanced deductions, VAT zero-rating, duty exemption, transitory period', false),
        textarea('questions', 'Questions Presented', 'Specific issues (e.g., transition to CREATE MORE regime, work-from-home arrangements, VAT on local purchases)'),
        factsField('Operations, investment amount and location'),
      ],
      outputFormat: 'incentives_memo',
      authorities: [
        'Corporate Recovery and Tax Incentives for Enterprises Act (RA 11534)',
        'CREATE MORE Act (RA 12066)',
        'National Internal Revenue Code, Title XIII (tax incentives), as amended',
      ],
      verifyChecklist: [
        'Confirm the current Strategic Investment Priority Plan covers the registered activity',
        'Confirm the IRR of CREATE MORE and FIRB/DOF issuances in force on the relevant dates',
        'Check incentive reporting and annual compliance filings required by the IPA and the BIR',
        'Confirm transitory-period rights for enterprises registered before CREATE',
      ],
    },
  },
];
