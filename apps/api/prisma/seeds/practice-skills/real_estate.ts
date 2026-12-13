/**
 * Real Estate, Land & Construction drafting skills.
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
  contractParties,
  executionFields,
} from './fields';

const propertyField = (label = 'Property') =>
  textarea('property', label, 'TCT/CCT/OCT number, lot and plan numbers, technical description, area, location, tax declaration');

const NOTARIAL = 'Have the instrument notarized in compliance with the 2004 Rules on Notarial Practice';

export const realEstateSkills: PleadingTemplateSeed[] = [
  {
    name: 'Deed of Absolute Sale (Real Property)',
    slug: 'real-estate-deed-of-absolute-sale',
    category: 'contract',
    practiceArea: 'real_estate',
    description:
      'Deed conveying registered land or a condominium unit for a fixed price, with warranties and allocation of taxes and fees.',
    templateJson: {
      sections: [
        parties('vendor', 'Vendor(s)', 'Name, citizenship, civil status, spouse (for marital consent), address'),
        parties('vendee', 'Vendee(s)', 'Name, citizenship, civil status, address'),
        propertyField(),
        text('price', 'Purchase Price', 'Amount in pesos and acknowledgment of receipt'),
        select('tax_allocation', 'Allocation of Taxes and Fees', 'Who bears CGT, DST, transfer tax and registration fees', [
          'Vendor: CGT; Vendee: DST, transfer tax, registration',
          'Vendor bears all',
          'Vendee bears all',
          'Other (specify in warranties)',
        ]),
        textarea('warranties', 'Warranties and Special Terms', 'Title free from liens, delivery of possession, real property tax status', false),
        ...executionFields(),
      ],
      outputFormat: 'deed_of_absolute_sale',
      authorities: [
        'Civil Code, Arts. 1458, 1475 and 1358 (sale; perfection; public instrument)',
        'Civil Code, Arts. 1547–1548 (implied warranties; warranty against eviction)',
        'National Internal Revenue Code, Sec. 24(D) (capital gains tax on real property) and Sec. 196 (DST on conveyances)',
        'Local Government Code (RA 7160), Sec. 135 (transfer tax)',
        'Property Registration Decree (PD 1529)',
      ],
      verifyChecklist: [
        'Obtain a certified true copy of the title from the Registry of Deeds and check annotations before signing',
        'File and pay CGT and DST within the BIR deadlines from notarization; obtain the eCAR',
        'Pay local transfer tax, then register the deed with the Registry of Deeds and transfer the tax declaration with the Assessor',
        'Confirm the vendee is qualified to own land (constitutional restriction on foreign ownership of land)',
        NOTARIAL,
      ],
    },
  },
  {
    name: 'Contract to Sell (Installment Sale)',
    slug: 'real-estate-contract-to-sell',
    category: 'contract',
    practiceArea: 'real_estate',
    description:
      'Contract to sell residential or commercial property on installment, reserving title until full payment and reflecting Maceda Law buyer protections.',
    templateJson: {
      sections: [
        ...contractParties(),
        propertyField(),
        text('total_price', 'Total Contract Price', 'Price in pesos'),
        textarea('payment_schedule', 'Payment Schedule', 'Down payment, monthly installments, balloon payment, due dates'),
        select('property_use', 'Property Type', 'Determines Maceda Law and PD 957 coverage', [
          'Residential (subdivision/condominium)',
          'Residential (other)',
          'Commercial / industrial',
        ]),
        textarea('cancellation', 'Default and Cancellation', 'Grace periods, refund of cash surrender value, notarial notice of cancellation'),
        textarea('possession', 'Possession and Transfer of Title', 'Turnover date and conditions for executing the deed of absolute sale', false),
        ...executionFields(),
      ],
      outputFormat: 'contract_to_sell',
      authorities: [
        'Realty Installment Buyer Protection Act (Maceda Law, RA 6552), Secs. 3–4',
        'Subdivision and Condominium Buyers\' Protective Decree (PD 957)',
        'Civil Code, Art. 1458 and Arts. 1191 and 1592',
      ],
      verifyChecklist: [
        'For residential installment sales, ensure grace periods and refund rights are not below Maceda Law minimums (stipulations to the contrary are void)',
        'Cancellation requires notarial notice of cancellation or demand for rescission and refund of any cash surrender value due',
        'For developers, confirm DHSUD license to sell and registration of the project',
        NOTARIAL,
      ],
    },
  },
  {
    name: 'Lease Contract (Residential or Commercial)',
    slug: 'real-estate-lease-contract',
    category: 'contract',
    practiceArea: 'real_estate',
    description:
      'Lease of residential or commercial premises covering rent, deposits, escalation, use, repairs and termination.',
    templateJson: {
      sections: [
        parties('lessor', 'Lessor', 'Owner or authorized lessor'),
        parties('lessee', 'Lessee', 'Name, citizenship, address'),
        textarea('premises', 'Leased Premises', 'Address, unit, area, title or tax declaration reference'),
        select('lease_type', 'Lease Type', 'Determines rent control coverage', ['Residential', 'Commercial', 'Industrial']),
        text('term', 'Term', 'Start date, duration and renewal option'),
        textarea('rent', 'Rent and Deposits', 'Monthly rent, advance rent, security deposit, escalation'),
        textarea('use_and_repairs', 'Use, Repairs and Alterations', 'Permitted use, maintenance responsibilities, improvements'),
        textarea('termination', 'Termination and Surrender', 'Pre-termination, default, return of deposit', false),
      ],
      outputFormat: 'lease_contract',
      authorities: [
        'Civil Code, Arts. 1642–1688 (lease of things)',
        'Rent Control Act of 2009 (RA 9653)',
        'National Internal Revenue Code, Sec. 194 (DST on leases)',
      ],
      verifyChecklist: [
        'For residential units, confirm whether the rent falls within the current rent-control coverage and allowable increase, which are extended and set by the housing regulator periodically',
        'Confirm limits on advance rent and deposit for covered residential units',
        'Pay documentary stamp tax on the lease',
        'For leases longer than one year affecting third parties, consider registration with the Registry of Deeds',
        'Confirm withholding tax and VAT treatment of rent for corporate lessees',
      ],
    },
  },
  {
    name: 'Deed of Donation (Real Property)',
    slug: 'real-estate-deed-of-donation',
    category: 'contract',
    practiceArea: 'real_estate',
    description:
      'Deed donating immovable property, with the donee\'s acceptance in a public instrument.',
    templateJson: {
      sections: [
        parties('donor', 'Donor', 'Name, citizenship, civil status, spouse consent, address'),
        parties('donee', 'Donee', 'Name, relationship to donor, address'),
        propertyField(),
        select('donation_type', 'Type of Donation', 'Nature of the donation', ['Simple / pure', 'Onerous (with conditions)', 'Mortis causa (must follow formalities of wills)']),
        textarea('conditions', 'Conditions or Charges', 'Conditions imposed on the donee', false),
        select('acceptance', 'Acceptance', 'Where acceptance is made', ['In the same deed', 'In a separate public instrument (notify donor)']),
        ...executionFields(),
      ],
      outputFormat: 'deed_of_donation',
      authorities: [
        'Civil Code, Arts. 725, 748–749 (donation; form for immovables and acceptance)',
        'Civil Code, Arts. 752 and 771 (inofficious donations)',
        'National Internal Revenue Code, Secs. 98–99 (donor\'s tax)',
      ],
      verifyChecklist: [
        'File the donor\'s tax return and pay within the BIR deadline; obtain the eCAR',
        'Check that the donation does not impair legitimes of compulsory heirs',
        'Confirm the property and value fall within the donor\'s disposable portion',
        'Confirm restrictions on donations between spouses during marriage (Family Code, Art. 87)',
        NOTARIAL,
      ],
    },
  },
  {
    name: 'Special Power of Attorney (Real Property)',
    slug: 'real-estate-special-power-of-attorney',
    category: 'contract',
    practiceArea: 'real_estate',
    description:
      'Special power of attorney authorizing an agent to sell, mortgage, lease or manage a specific property.',
    templateJson: {
      sections: [
        parties('principal', 'Principal', 'Name, citizenship, civil status, address'),
        parties('attorney_in_fact', 'Attorney-in-Fact', 'Name, citizenship, address'),
        propertyField(),
        select('powers', 'Primary Power Granted', 'Main act authorized', [
          'Sell the property',
          'Mortgage the property',
          'Lease and manage the property',
          'Process title transfer and pay taxes',
        ]),
        textarea('limits', 'Specific Authority and Limits', 'Minimum price, sign deeds, receive payment, deal with BIR/RD/LGU'),
        select('execution_location', 'Execution Location', 'Where the principal signs', ['Philippines (notarized)', 'Abroad (apostille or consular acknowledgment)']),
        ...executionFields(),
      ],
      outputFormat: 'special_power_of_attorney',
      authorities: [
        'Civil Code, Arts. 1874 and 1878 (special power required to sell or encumber immovables)',
        '2004 Rules on Notarial Practice (A.M. No. 02-8-13-SC)',
      ],
      verifyChecklist: [
        'Confirm the SPA identifies the specific property and act; a general power does not authorize sale',
        'If executed abroad, confirm apostille (for Apostille Convention states) or consular acknowledgment',
        'Check whether the Registry of Deeds or bank requires a recently dated SPA',
      ],
    },
  },
  {
    name: 'Application for Original Registration of Title',
    slug: 'real-estate-original-registration-petition',
    category: 'petition',
    practiceArea: 'real_estate',
    description:
      'Application for judicial confirmation and original registration of title to unregistered land.',
    templateJson: {
      sections: [
        ...caption('Regional Trial Court (land registration court)'),
        parties('applicant', 'Applicant(s)', 'Name, citizenship, civil status, address'),
        propertyField('Land Applied For'),
        select('basis', 'Basis of Registration', 'Ground under PD 1529', [
          'Open, continuous, exclusive and notorious possession of alienable and disposable land (Sec. 14(1))',
          'Acquisition by prescription (Sec. 14(2))',
          'Ownership by accession or other mode (Sec. 14(3)–(4))',
        ]),
        factsField('Chain of possession, tacking, improvements and tax payments'),
        textarea('adjoining_owners', 'Adjoining Owners and Occupants', 'Names and addresses of adjoining owners and occupants'),
        textarea('encumbrances', 'Encumbrances', 'Mortgages or adverse interests, if any', false),
        reliefField('Confirmation of title and issuance of decree of registration'),
      ],
      outputFormat: 'land_registration_application',
      authorities: [
        'Property Registration Decree (PD 1529), Secs. 14–15',
        'Public Land Act (CA 141), Sec. 48(b), as amended by RA 11573',
        'RA 11573 (improving the confirmation process for imperfect land titles)',
      ],
      verifyChecklist: [
        'Obtain DENR certification that the land is alienable and disposable and an approved survey plan with technical description',
        'Confirm the required period of possession under the law as amended by RA 11573',
        'Calendar publication in the Official Gazette and a newspaper, mailing and posting under the notice of initial hearing',
        'Serve copies on the OSG, LRA and DENR as required',
      ],
    },
  },
  {
    name: 'Petition for Reconstitution of Lost or Destroyed Title',
    slug: 'real-estate-reconstitution-of-title',
    category: 'petition',
    practiceArea: 'real_estate',
    description:
      'Judicial petition to reconstitute an original or transfer certificate of title lost or destroyed in the Registry of Deeds.',
    templateJson: {
      sections: [
        ...caption('Regional Trial Court'),
        parties('petitioner', 'Petitioner', 'Registered owner or person with interest'),
        propertyField(),
        select('source', 'Source of Reconstitution', 'Source document relied on', [
          'Owner\'s duplicate certificate',
          'Co-owner\'s, mortgagee\'s or lessee\'s duplicate',
          'Certified copy previously issued by the Registry of Deeds',
          'Authenticated copy of the decree of registration',
          'Deed or document on file with the Registry of Deeds',
          'Other document (with court approval)',
        ]),
        factsField('Circumstances of loss or destruction of the original title'),
        textarea('interested_persons', 'Occupants and Interested Persons', 'Occupants, adjoining owners and persons with interest to be notified'),
        reliefField('Order directing the Registry of Deeds to reconstitute the title'),
      ],
      outputFormat: 'reconstitution_petition',
      authorities: [
        'RA 26 (reconstitution of Torrens certificates of title), Secs. 2–3 and 12–13',
      ],
      verifyChecklist: [
        'Comply strictly with notice requirements (publication in the Official Gazette, posting, mailing); these are jurisdictional',
        'Obtain Registry of Deeds certification of loss and LRA report on the title',
        'Check whether administrative reconstitution is available instead of judicial',
        'Pay docket fees',
      ],
    },
  },
  {
    name: 'Petition for Issuance of New Owner\'s Duplicate Certificate',
    slug: 'real-estate-new-owners-duplicate-petition',
    category: 'petition',
    practiceArea: 'real_estate',
    description:
      'Petition to declare a lost owner\'s duplicate certificate of title void and to issue a new one.',
    templateJson: {
      sections: [
        ...caption('Regional Trial Court'),
        parties('petitioner', 'Petitioner', 'Registered owner or person in interest'),
        propertyField(),
        factsField('How and when the owner\'s duplicate was lost, and search efforts'),
        date('notice_of_loss_date', 'Date of Notice of Loss / Affidavit of Loss', 'Date affidavit of loss was annotated with the Registry of Deeds'),
        reliefField('Declare lost duplicate void; issue new owner\'s duplicate'),
      ],
      outputFormat: 'petition',
      authorities: [
        'Property Registration Decree (PD 1529), Sec. 109',
      ],
      verifyChecklist: [
        'Execute an affidavit of loss and annotate it with the Registry of Deeds',
        'Confirm the duplicate is truly lost; if it is in another person\'s possession, the remedy differs and the court lacks jurisdiction under Sec. 109',
        'Comply with notice and hearing requirements set by the court',
        'Pay docket fees',
      ],
    },
  },
  {
    name: 'Adverse Claim or Notice of Lis Pendens',
    slug: 'real-estate-adverse-claim-lis-pendens',
    category: 'affidavit',
    practiceArea: 'real_estate',
    description:
      'Sworn adverse claim, or notice of lis pendens, for annotation on a certificate of title to protect an interest in registered land.',
    templateJson: {
      sections: [
        select('instrument', 'Instrument', 'Type of annotation', ['Affidavit of adverse claim', 'Notice of lis pendens']),
        parties('claimant', 'Claimant', 'Name, citizenship, address'),
        text('registered_owner', 'Registered Owner', 'Name appearing on the title'),
        propertyField(),
        textarea('interest_claimed', 'Interest Claimed / Pending Action', 'Nature of right claimed and how acquired, or case title, number and court for lis pendens'),
        ...executionFields(),
      ],
      outputFormat: 'adverse_claim',
      authorities: [
        'Property Registration Decree (PD 1529), Sec. 70 (adverse claim) and Sec. 76 (notice of lis pendens)',
        'Rules of Court, Rule 13 (notice of lis pendens)',
      ],
      verifyChecklist: [
        'Adverse claim must state the claimant\'s residence and place for service of notices and be sworn',
        'Note the 30-day effectivity of adverse claims and the procedure for cancellation',
        'Lis pendens is available only in actions affecting title to or possession of real property',
        'Pay Registry of Deeds entry fees',
      ],
    },
  },
  {
    name: 'Complaint for Unlawful Detainer / Forcible Entry',
    slug: 'real-estate-ejectment-complaint',
    category: 'complaint',
    practiceArea: 'real_estate',
    description:
      'Ejectment complaint before the first-level court under Rule 70, governed by summary procedure.',
    templateJson: {
      sections: [
        ...caption('Municipal / Metropolitan Trial Court'),
        select('action', 'Action', 'Type of ejectment', ['Unlawful detainer', 'Forcible entry']),
        parties('plaintiffs', 'Plaintiff(s)', 'Name and address'),
        parties('defendants', 'Defendant(s)', 'Name and address; include "all persons claiming rights under them"'),
        textarea('premises', 'Premises', 'Address and description of the property'),
        factsField('Basis of possession, demand to pay and/or vacate (dates), or force/intimidation/stealth and date of entry'),
        date('demand_date', 'Date of Last Demand / Dispossession', 'Reckoning date for the one-year period'),
        textarea('damages', 'Rentals and Damages', 'Reasonable compensation for use, attorney\'s fees', false),
        reliefField('Ejectment, payment of rentals/compensation, attorney\'s fees and costs'),
      ],
      outputFormat: 'complaint',
      authorities: [
        'Rules of Court, Rule 70 (forcible entry and unlawful detainer)',
        'Revised Rules on Summary Procedure',
        'Local Government Code (RA 7160), Secs. 399–422 (Katarungang Pambarangay)',
      ],
      verifyChecklist: [
        'File within one year from last demand (unlawful detainer) or from entry/discovery (forcible entry)',
        'Attach the written demand to pay and vacate with proof of receipt',
        'Attach a certificate to file action from the barangay if the parties reside in the same city/municipality and no exception applies',
        'Attach affidavits of witnesses and documentary evidence as summary procedure requires',
        'Verify and certify against forum shopping; pay docket fees',
      ],
    },
  },
  {
    name: 'Answer to Expropriation Complaint / Just Compensation Memo',
    slug: 'real-estate-expropriation-answer',
    category: 'answer',
    practiceArea: 'real_estate',
    description:
      'Answer to a complaint for expropriation with objections and defenses, and a memo on just compensation for infrastructure takings.',
    templateJson: {
      sections: [
        ...caption('Regional Trial Court'),
        select('plaintiff_type', 'Expropriating Entity', 'Who is expropriating', [
          'National government (infrastructure project)',
          'Local government unit',
          'Government-owned corporation / authorized entity',
        ]),
        parties('defendant', 'Defendant Owner(s)', 'Owners and claimants of the property'),
        propertyField('Property Sought to be Expropriated'),
        textarea('objections', 'Objections and Defenses', 'Challenge to public use or necessity, authority, compliance with prior offer'),
        textarea('valuation', 'Valuation Evidence', 'Zonal value, market comparables, improvements, consequential damages'),
        legalBasisField(),
        reliefField('Dismissal, or just compensation at fair market value with interest'),
      ],
      outputFormat: 'answer',
      authorities: [
        '1987 Constitution, Art. III, Sec. 9',
        'Rules of Court, Rule 67 (expropriation)',
        'Right-of-Way Act (RA 10752)',
        'Local Government Code (RA 7160), Sec. 19 (eminent domain by LGUs)',
      ],
      verifyChecklist: [
        'File within the period stated in the summons; objections not raised in the answer are generally waived',
        'Check whether the government made the required provisional deposit or payment before taking possession',
        'Determine the date of taking for valuation and interest computation',
        'Confirm capital gains tax and transfer costs allocation in right-of-way acquisitions',
      ],
    },
  },
  {
    name: 'Construction Contract',
    slug: 'real-estate-construction-contract',
    category: 'contract',
    practiceArea: 'real_estate',
    description:
      'Private construction contract covering scope, price, schedule, variations, warranties, retention and CIAC arbitration.',
    templateJson: {
      sections: [
        parties('owner', 'Owner / Employer', 'Name, address, signatory'),
        parties('contractor', 'Contractor', 'Name, PCAB license number and category, address, signatory'),
        textarea('scope', 'Scope of Works', 'Project, plans and specifications, contract documents'),
        select('pricing', 'Pricing Basis', 'Contract price structure', ['Lump sum', 'Unit price', 'Cost plus fee', 'Design and build']),
        textarea('price_payment', 'Price and Payment', 'Contract price, downpayment, progress billings, retention'),
        textarea('schedule', 'Schedule and Delay', 'Completion date, extensions, liquidated damages'),
        textarea('variations', 'Variations and Claims', 'Change orders and claims procedure', false),
        textarea('warranties_bonds', 'Warranties, Bonds and Insurance', 'Performance bond, defects liability period, contractor\'s all-risk insurance'),
      ],
      outputFormat: 'construction_contract',
      authorities: [
        'Civil Code, Arts. 1713–1731 (contracts for a piece of work), including Art. 1723 (15-year liability for collapse)',
        'Construction Industry Arbitration Law (EO 1008)',
        'Alternative Dispute Resolution Act of 2004 (RA 9285), Sec. 35',
      ],
      verifyChecklist: [
        'Confirm the contractor holds a valid PCAB license of the category required for the project',
        'Confirm building permit and other LGU permits before commencement',
        'Note that an arbitration clause in a construction contract vests CIAC with jurisdiction; confirm the clause wording',
        'Check documentary stamp tax and withholding tax on contractor payments',
      ],
    },
  },
  {
    name: 'Request for Arbitration before CIAC',
    slug: 'real-estate-ciac-request-for-arbitration',
    category: 'complaint',
    practiceArea: 'real_estate',
    description:
      'Request for arbitration (complaint) filed with the Construction Industry Arbitration Commission for a construction dispute.',
    templateJson: {
      sections: [
        ...caption('Construction Industry Arbitration Commission'),
        parties('claimant', 'Claimant', 'Name, address, counsel'),
        parties('respondent', 'Respondent', 'Name, address'),
        textarea('arbitration_agreement', 'Arbitration Agreement', 'Contract and clause submitting disputes to arbitration'),
        factsField('Project background, contract, and events giving rise to the dispute'),
        textarea('claims', 'Claims and Amounts', 'Each claim (unpaid billings, variations, delay damages) with amount'),
        select('tribunal', 'Arbitral Tribunal', 'Preferred composition', ['Sole arbitrator', 'Three-member tribunal']),
        reliefField(),
      ],
      outputFormat: 'request_for_arbitration',
      authorities: [
        'Construction Industry Arbitration Law (EO 1008)',
        'Alternative Dispute Resolution Act of 2004 (RA 9285)',
      ],
      verifyChecklist: [
        'Confirm the current CIAC Rules of Procedure on filing contents, nominations and fees',
        'Compute and pay the arbitration filing fees and deposits based on the sum in dispute',
        'Check any contractual pre-arbitration steps (engineer\'s decision, negotiation periods)',
        'Check prescription of claims',
      ],
    },
  },
];
