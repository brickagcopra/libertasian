/**
 * Banking, Finance & Capital Markets drafting skills.
 */
import type { PleadingTemplateSeed } from '../pleading-templates';
import {
  caption,
  factsField,
  reliefField,
  text,
  textarea,
  select,
  parties,
  executionFields,
} from './fields';

const lenderBorrower = () => [
  parties('lender', 'Lender / Creditor', 'Name, nature (bank, financing or lending company, individual), address, signatory'),
  parties('borrower', 'Borrower / Debtor', 'Name, citizenship or state of incorporation, address, signatory'),
];

const NOTARIAL = 'Have the instrument notarized in compliance with the 2004 Rules on Notarial Practice';

export const bankingFinanceSkills: PleadingTemplateSeed[] = [
  {
    name: 'Term Loan Agreement',
    slug: 'banking-term-loan-agreement',
    category: 'contract',
    practiceArea: 'banking_finance',
    description:
      'Term loan agreement covering the facility, drawdown, interest, repayment, covenants, events of default and security.',
    templateJson: {
      sections: [
        ...lenderBorrower(),
        text('facility_amount', 'Facility Amount and Currency', 'Principal amount and currency'),
        textarea('interest', 'Interest', 'Fixed or floating rate, benchmark, repricing, default interest, computation basis'),
        textarea('repayment', 'Repayment Schedule', 'Amortization, grace period, maturity, prepayment terms'),
        textarea('conditions_precedent', 'Conditions Precedent', 'Documents and approvals required before drawdown'),
        textarea('covenants', 'Covenants', 'Financial covenants, negative pledge, information undertakings'),
        textarea('events_of_default', 'Events of Default and Remedies', 'Default triggers, cross-default, acceleration'),
        textarea('security', 'Security', 'Mortgages, pledges, suretyships or assignments securing the loan', false),
      ],
      outputFormat: 'loan_agreement',
      authorities: [
        'Civil Code, Arts. 1933–1961 (loan), including Art. 1956 (interest must be stipulated in writing)',
        'Truth in Lending Act (RA 3765)',
        'Financial Products and Services Consumer Protection Act (RA 11765)',
        'National Internal Revenue Code, Sec. 179 (documentary stamp tax on debt instruments)',
      ],
      verifyChecklist: [
        'Pay documentary stamp tax on the loan through the BIR within the prescribed deadline',
        'Confirm interest and penalty rates are not unconscionable under prevailing jurisprudence',
        'Confirm borrower board approvals and secretary\'s certificate are delivered',
        'For bank lenders, check single borrower limit, DOSRI and related-party rules under BSP regulations',
      ],
    },
  },
  {
    name: 'Real Estate Mortgage',
    slug: 'banking-real-estate-mortgage',
    category: 'contract',
    practiceArea: 'banking_finance',
    description:
      'Real estate mortgage over registered land and improvements, with a special power to sell extrajudicially under Act 3135.',
    templateJson: {
      sections: [
        parties('mortgagee', 'Mortgagee', 'Creditor name, address, signatory'),
        parties('mortgagor', 'Mortgagor', 'Owner of the property; include spouse consent where conjugal or community property'),
        textarea('secured_obligation', 'Secured Obligation', 'Loan agreement, amount, and whether future advances are covered'),
        textarea('property', 'Mortgaged Property', 'TCT/CCT number, technical description, location, improvements, tax declaration'),
        textarea('foreclosure', 'Foreclosure Terms', 'Special power to sell, venue of sale, waiver of notices allowed by law'),
        textarea('insurance', 'Insurance and Covenants', 'Insurance with loss payee clause, taxes, no further encumbrance', false),
        ...executionFields(),
      ],
      outputFormat: 'real_estate_mortgage',
      authorities: [
        'Civil Code, Arts. 2085 and 2124–2131 (mortgage)',
        'Act 3135, as amended by Act 4118 (extrajudicial foreclosure)',
        'Property Registration Decree (PD 1529), Sec. 60',
        'General Banking Law of 2000 (RA 8791), Sec. 47 (redemption by juridical mortgagors)',
        'National Internal Revenue Code, Sec. 195 (documentary stamp tax on mortgages)',
      ],
      verifyChecklist: [
        'Verify title by obtaining a certified true copy from the Registry of Deeds and checking existing annotations',
        'Confirm marital consent for conjugal or community property',
        'Pay documentary stamp tax and register the mortgage with the Registry of Deeds for annotation on the title',
        NOTARIAL,
        'Confirm the property is not subject to agrarian reform or other restrictions on encumbrance',
      ],
    },
  },
  {
    name: 'Security Agreement over Personal Property (PPSA)',
    slug: 'banking-ppsa-security-agreement',
    category: 'contract',
    practiceArea: 'banking_finance',
    description:
      'Security agreement creating a security interest over movable property (formerly a chattel mortgage) with the related registry notice.',
    templateJson: {
      sections: [
        parties('secured_creditor', 'Secured Creditor', 'Name, address, signatory'),
        parties('grantor', 'Grantor', 'Owner of the collateral'),
        textarea('secured_obligation', 'Secured Obligation', 'Obligation secured and maximum amount'),
        select('collateral_type', 'Collateral Type', 'Nature of collateral', [
          'Motor vehicles',
          'Equipment and machinery',
          'Inventory',
          'Receivables',
          'Deposit accounts',
          'Investment property / shares',
          'Other movables',
        ]),
        textarea('collateral_description', 'Collateral Description', 'Specific or generic description of the collateral'),
        select('perfection', 'Perfection Method', 'How the security interest will be perfected', [
          'Registration of notice in the PPSA registry',
          'Possession',
          'Control (deposit accounts / investment property)',
        ]),
        textarea('enforcement', 'Enforcement', 'Default events, disposition and notice mechanics', false),
      ],
      outputFormat: 'security_agreement',
      authorities: [
        'Personal Property Security Act (RA 11057)',
        'Civil Code, Art. 2085 (requisites of security)',
      ],
      verifyChecklist: [
        'Register the initial notice in the electronic PPSA registry maintained by the LRA and keep the registration record',
        'Search the registry for prior registered security interests to determine priority',
        'Confirm the current PPSA IRR and registry fees',
        'For motor vehicles, also check LTO annotation practice',
      ],
    },
  },
  {
    name: 'Promissory Note with Acceleration Clause',
    slug: 'banking-promissory-note',
    category: 'contract',
    practiceArea: 'banking_finance',
    description:
      'Negotiable promissory note with installment schedule, interest, penalty and acceleration on default.',
    templateJson: {
      sections: [
        ...lenderBorrower(),
        text('principal', 'Principal Amount', 'Sum certain in money'),
        textarea('interest_penalty', 'Interest and Penalty', 'Interest rate, default interest and penalty charges'),
        textarea('payment_terms', 'Payment Terms', 'Installments, due dates, place of payment'),
        textarea('acceleration', 'Acceleration and Waivers', 'Acceleration upon default, waiver of presentment and notice'),
        select('negotiability', 'Negotiability', 'Whether the note is payable to order/bearer', ['Negotiable (to order)', 'Non-negotiable']),
        ...executionFields(),
      ],
      outputFormat: 'promissory_note',
      authorities: [
        'Negotiable Instruments Law (Act 2031), Sec. 1 (requisites of negotiability)',
        'Civil Code, Arts. 1956 and 2209',
        'National Internal Revenue Code, Sec. 179',
      ],
      verifyChecklist: [
        'Pay documentary stamp tax on the note',
        'Confirm the note satisfies the requisites of negotiability if it is intended to be negotiable',
        'Disclose finance charges as required by the Truth in Lending Act where applicable',
      ],
    },
  },
  {
    name: 'Continuing Suretyship Agreement',
    slug: 'banking-continuing-suretyship',
    category: 'contract',
    practiceArea: 'banking_finance',
    description:
      'Continuing suretyship or guaranty covering present and future obligations of a principal debtor up to a stated cap.',
    templateJson: {
      sections: [
        parties('creditor', 'Creditor', 'Name and address'),
        parties('principal_debtor', 'Principal Debtor', 'Name and address'),
        parties('surety', 'Surety / Guarantor', 'Name, citizenship, address; spouse consent if needed'),
        select('nature', 'Nature of Undertaking', 'Solidary surety or subsidiary guarantor', [
          'Surety (solidary)',
          'Guaranty (with benefit of excussion)',
          'Guaranty (excussion waived)',
        ]),
        text('cap', 'Maximum Liability', 'Cap on liability, or unlimited'),
        textarea('covered_obligations', 'Covered Obligations', 'Present and future obligations covered, term and revocation'),
        ...executionFields(),
      ],
      outputFormat: 'suretyship_agreement',
      authorities: [
        'Civil Code, Arts. 2047, 2053 and 2055 (guaranty and suretyship; future debts; guaranty must be express)',
        'Civil Code, Arts. 2058–2059 (benefit of excussion)',
      ],
      verifyChecklist: [
        'Confirm the surety\'s capacity and, for corporate sureties, board authority to guarantee third-party debts',
        'Confirm spouse consent where the surety\'s conjugal or community assets may be bound',
        NOTARIAL,
        'Check documentary stamp tax on the instrument',
      ],
    },
  },
  {
    name: 'Petition for Court-Supervised Rehabilitation (FRIA)',
    slug: 'banking-fria-rehabilitation-petition',
    category: 'petition',
    practiceArea: 'banking_finance',
    description:
      'Voluntary or involuntary petition for court-supervised rehabilitation of an insolvent juridical debtor under FRIA.',
    templateJson: {
      sections: [
        ...caption('Regional Trial Court (designated commercial court)'),
        select('petition_type', 'Petition Type', 'Who initiates', ['Voluntary (by debtor)', 'Involuntary (by creditors)']),
        parties('debtor', 'Debtor', 'Name, SEC registration, principal office'),
        parties('petitioners', 'Petitioning Creditors', 'For involuntary petitions: creditors and claim amounts', false),
        factsField('Business history, causes of insolvency and current financial condition'),
        textarea('rehabilitation_plan', 'Proposed Rehabilitation Plan', 'Plan summary, viability, liquidation analysis'),
        textarea('creditors_list', 'Schedule of Creditors and Assets', 'Creditors, secured status, amounts; inventory of assets'),
        text('nominee_rehabilitation_receiver', 'Nominee Rehabilitation Receiver', 'Qualified nominees'),
        reliefField('Commencement Order, stay or suspension order, appointment of rehabilitation receiver, approval of plan'),
      ],
      outputFormat: 'rehabilitation_petition',
      authorities: [
        'Financial Rehabilitation and Insolvency Act of 2010 (RA 10142)',
        'Financial Rehabilitation Rules of Procedure (A.M. No. 12-12-11-SC)',
      ],
      verifyChecklist: [
        'Confirm venue in the RTC with jurisdiction over the debtor\'s principal office and the court\'s designation as a commercial court',
        'For voluntary petitions, attach the required board and stockholder approvals',
        'For involuntary petitions, confirm the minimum aggregate claim threshold and creditor count requirements',
        'Attach all documentary annexes required by the Rules (audited FS, schedule of debts, plan)',
        'Pay docket fees',
      ],
    },
  },
  {
    name: 'Petition for Approval of Pre-Negotiated Rehabilitation Plan',
    slug: 'banking-fria-pre-negotiated-rehabilitation',
    category: 'petition',
    practiceArea: 'banking_finance',
    description:
      'Petition by an insolvent debtor seeking court approval of a rehabilitation plan already endorsed by the required majority of creditors.',
    templateJson: {
      sections: [
        ...caption('Regional Trial Court (designated commercial court)'),
        parties('debtor', 'Debtor', 'Name, SEC registration, principal office'),
        textarea('creditor_approvals', 'Creditor Approvals', 'Creditors approving the plan and their share of secured, unsecured and total liabilities'),
        textarea('plan_summary', 'Rehabilitation Plan Summary', 'Restructuring terms, debt-to-equity, asset sales, timetable'),
        factsField('Financial condition and negotiations with creditors'),
        reliefField('Order approving the pre-negotiated plan and stay of enforcement'),
      ],
      outputFormat: 'rehabilitation_petition',
      authorities: [
        'Financial Rehabilitation and Insolvency Act of 2010 (RA 10142), provisions on pre-negotiated rehabilitation',
        'Financial Rehabilitation Rules of Procedure (A.M. No. 12-12-11-SC)',
      ],
      verifyChecklist: [
        'Confirm the creditor-approval percentages required by FRIA for pre-negotiated plans are met and documented',
        'Attach the plan, creditor endorsements and required financial statements',
        'Calendar publication and notice requirements set by the court order',
      ],
    },
  },
  {
    name: 'Petition for Liquidation (FRIA)',
    slug: 'banking-fria-liquidation-petition',
    category: 'petition',
    practiceArea: 'banking_finance',
    description:
      'Voluntary or involuntary petition for liquidation of an insolvent juridical debtor under FRIA.',
    templateJson: {
      sections: [
        ...caption('Regional Trial Court (designated commercial court)'),
        select('petition_type', 'Petition Type', 'Who initiates', ['Voluntary (by debtor)', 'Involuntary (by creditors)']),
        parties('debtor', 'Debtor', 'Name, SEC registration, principal office'),
        parties('petitioners', 'Petitioning Creditors', 'For involuntary liquidation', false),
        factsField('Insolvency facts and why rehabilitation is not feasible'),
        textarea('assets_liabilities', 'Assets and Liabilities', 'Inventory of assets and schedule of creditors'),
        text('nominee_liquidator', 'Nominee Liquidator', 'Proposed liquidator', false),
        reliefField('Liquidation order, appointment of liquidator'),
      ],
      outputFormat: 'liquidation_petition',
      authorities: [
        'Financial Rehabilitation and Insolvency Act of 2010 (RA 10142), provisions on liquidation of insolvent juridical debtors',
        'Financial Rehabilitation Rules of Procedure (A.M. No. 12-12-11-SC)',
      ],
      verifyChecklist: [
        'Confirm the grounds and claimant thresholds for involuntary liquidation under FRIA',
        'Confirm board/stockholder approvals for voluntary petitions',
        'Check whether a pending rehabilitation proceeding must first be converted',
        'Pay docket fees',
      ],
    },
  },
  {
    name: 'Securities Registration / Exempt Transaction Memo',
    slug: 'banking-securities-registration-memo',
    category: 'opinion',
    practiceArea: 'banking_finance',
    description:
      'Memo on whether an offer of securities must be registered with the SEC or qualifies as an exempt security or exempt transaction.',
    templateJson: {
      sections: [
        text('issuer', 'Issuer', 'Name and SEC registration'),
        select('instrument', 'Instrument', 'Type of security offered', [
          'Shares',
          'Bonds / notes',
          'Commercial paper',
          'Investment contract',
          'Tokens / digital assets',
          'Other',
        ]),
        textarea('offer_structure', 'Offer Structure', 'Offerees (number, qualified buyers), offer size, manner of offering'),
        select('exemption', 'Exemption Considered', 'Possible exemption', [
          'None (registration required)',
          'Exempt security (Sec. 9)',
          'Private placement to not more than 19 non-qualified buyers (Sec. 10.1(k))',
          'Sale to qualified buyers (Sec. 10.1(l))',
          'Other exempt transaction (Sec. 10)',
        ]),
        textarea('questions', 'Questions Presented', 'Specific issues for the memo'),
      ],
      outputFormat: 'legal_memorandum',
      authorities: [
        'Securities Regulation Code (RA 8799), Secs. 8–10',
        'Securities Regulation Code (RA 8799), Sec. 3.1 (definition of securities)',
      ],
      verifyChecklist: [
        'Confirm the notice of exempt transaction form, filing deadline and fee under the current SRC IRR',
        'Confirm qualified buyer status and the 12-month offeree count',
        'Check current SEC rules on digital assets and crowdfunding where applicable',
        'Confirm the issuer is not offering to the public through advertising that defeats the exemption',
      ],
    },
  },
  {
    name: 'Demand and Foreclosure Notice Letter',
    slug: 'banking-demand-foreclosure-letter',
    category: 'letter',
    practiceArea: 'banking_finance',
    description:
      'Final demand to a defaulting borrower declaring default and accelerating the loan, with notice of intended foreclosure.',
    templateJson: {
      sections: [
        ...lenderBorrower(),
        textarea('obligation', 'Obligation in Default', 'Loan documents, amounts past due, default date'),
        text('amount_demanded', 'Amount Demanded', 'Principal, interest, penalties as of a cut-off date'),
        text('grace_period', 'Period to Pay', 'Days from receipt to pay before enforcement'),
        select('intended_remedy', 'Intended Remedy', 'Action to follow if unpaid', [
          'Extrajudicial foreclosure of real estate mortgage',
          'Judicial foreclosure',
          'Enforcement of PPSA security interest',
          'Collection suit',
        ]),
        textarea('security', 'Security Documents', 'Mortgages or security agreements involved', false),
      ],
      outputFormat: 'demand_letter',
      authorities: [
        'Civil Code, Art. 1169 (delay upon demand)',
        'Act 3135, as amended by Act 4118',
        'Financial Products and Services Consumer Protection Act (RA 11765)',
      ],
      verifyChecklist: [
        'Confirm the demand is sent to the address stipulated in the loan documents and keep proof of receipt',
        'Confirm the computation of interest and penalties matches the contract',
        'Comply with fair debt collection rules applicable to the lender (BSP or SEC)',
        'Check whether the borrower has filed for rehabilitation (stay order bars enforcement)',
      ],
    },
  },
  {
    name: 'Fintech / E-Money Regulatory Memo',
    slug: 'banking-fintech-emoney-memo',
    category: 'opinion',
    practiceArea: 'banking_finance',
    description:
      'Memo on BSP licensing and compliance for payment, e-money, remittance or other fintech business models.',
    templateJson: {
      sections: [
        textarea('business_model', 'Business Model', 'Product, flow of funds, customers and partners'),
        select('activity', 'Primary Activity', 'Activity to be analysed', [
          'Electronic money issuance',
          'Operator of payment system',
          'Remittance and transfer',
          'Virtual asset service',
          'Digital lending',
          'Other',
        ]),
        textarea('current_licenses', 'Current Licenses and Registrations', 'Existing BSP, SEC or other licenses', false),
        textarea('questions', 'Questions Presented', 'Specific licensing or compliance issues'),
        select('aml_coverage', 'AML Coverage', 'Whether the entity is a covered person', ['Covered person', 'Not covered', 'Unsure']),
      ],
      outputFormat: 'legal_memorandum',
      authorities: [
        'National Payment Systems Act (RA 11127)',
        'New Central Bank Act (RA 7653), as amended by RA 11211',
        'Anti-Money Laundering Act of 2001 (RA 9160), as amended',
        'Financial Products and Services Consumer Protection Act (RA 11765)',
        'Data Privacy Act of 2012 (RA 10173)',
      ],
      verifyChecklist: [
        'Confirm the current BSP circulars on e-money issuers, operators of payment systems and virtual asset service providers',
        'Confirm minimum capital requirements and any moratorium on new licenses in force',
        'Confirm registration as a covered person with the AMLC where applicable',
        'Check NPC registration requirements for personal data processing systems',
      ],
    },
  },
  {
    name: 'Truth in Lending Disclosure Statement',
    slug: 'banking-truth-in-lending-disclosure',
    category: 'regulatory_filing',
    practiceArea: 'banking_finance',
    description:
      'Disclosure statement furnished to a borrower before consummation of a credit transaction, showing finance charges and effective interest.',
    templateJson: {
      sections: [
        ...lenderBorrower(),
        text('amount_financed', 'Amount to be Financed', 'Cash price or principal less down payment'),
        textarea('finance_charges', 'Finance Charges', 'Interest, fees, service charges, discounts and other charges'),
        text('effective_rate', 'Effective Interest Rate', 'Rate computed per applicable regulator methodology'),
        textarea('payment_schedule', 'Payment Schedule', 'Number, amount and due dates of payments'),
        textarea('non_finance_charges', 'Non-Finance Charges', 'Taxes, insurance, registration fees', false),
      ],
      outputFormat: 'disclosure_statement',
      authorities: [
        'Truth in Lending Act (RA 3765)',
        'Financial Products and Services Consumer Protection Act (RA 11765)',
      ],
      verifyChecklist: [
        'Use the disclosure format and effective-interest-rate computation prescribed by the applicable regulator (BSP or SEC)',
        'Deliver the statement before the transaction is consummated and obtain borrower acknowledgment',
        'Check any interest rate or fee ceilings applicable to the product (e.g., caps on small-value short-term loans)',
      ],
    },
  },
  {
    name: 'Lending / Financing Company Compliance Memo',
    slug: 'banking-lending-financing-company-memo',
    category: 'opinion',
    practiceArea: 'banking_finance',
    description:
      'Memo on SEC licensing, capitalization, online-lending and collection rules for lending and financing companies.',
    templateJson: {
      sections: [
        text('company', 'Company', 'Name and SEC registration'),
        select('entity_type', 'Entity Type', 'Regulatory classification', ['Lending company', 'Financing company', 'Unsure']),
        textarea('operations', 'Operations', 'Products, branches, online lending platforms, collection agents'),
        textarea('ownership', 'Ownership', 'Shareholders and foreign equity', false),
        textarea('questions', 'Questions Presented', 'Specific issues (licensing, capital, OLP registration, collection practices)'),
      ],
      outputFormat: 'legal_memorandum',
      authorities: [
        'Lending Company Regulation Act of 2007 (RA 9474)',
        'Financing Company Act of 1998 (RA 8556)',
        'Truth in Lending Act (RA 3765)',
        'Financial Products and Services Consumer Protection Act (RA 11765)',
      ],
      verifyChecklist: [
        'Confirm current SEC memorandum circulars on online lending platforms, unfair debt collection and interest caps',
        'Confirm minimum paid-up capital and foreign-ownership rules in force',
        'Confirm the Certificate of Authority and branch registrations are current',
        'Check data privacy compliance for collection and contact-list practices',
      ],
    },
  },
];
