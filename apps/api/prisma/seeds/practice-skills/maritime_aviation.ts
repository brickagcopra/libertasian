/**
 * Admiralty, Maritime & Aviation drafting skills (practiceArea 'maritime_aviation').
 */
import type { PleadingTemplateSeed } from '../pleading-templates';
import {
  affiantFields,
  caption,
  contractParties,
  date,
  executionFields,
  factsField,
  legalBasisField,
  parties,
  reliefField,
  select,
  text,
  textarea,
} from './fields';

const POEA_SEC =
  '2010 POEA Standard Terms and Conditions Governing the Overseas Employment of Filipino Seafarers On-Board Ocean-Going Ships (POEA MC No. 10, s. 2010)';
const COGSA = 'Carriage of Goods by Sea Act (CA 65)';
const COMMON_CARRIERS = 'Civil Code, Arts. 1733–1753 (common carriers; vigilance over goods)';

export const maritimeAviationSkills: PleadingTemplateSeed[] = [
  {
    name: 'Seafarer’s Complaint for Disability Benefits',
    slug: 'maritime-seafarer-disability-benefits-complaint',
    category: 'complaint',
    practiceArea: 'maritime_aviation',
    court: 'NLRC Labor Arbiter / NCMB Voluntary Arbitrator',
    description:
      'Complaint by a Filipino seafarer for permanent disability benefits, sickness allowance, medical reimbursement and damages against the manning agency and foreign principal.',
    templateJson: {
      sections: [
        ...caption('NLRC Regional Arbitration Branch or NCMB Panel of Voluntary Arbitrators'),
        parties('complainant', 'Complainant Seafarer', 'Name, rank, address'),
        parties('respondents', 'Respondents', 'Local manning agency, foreign principal, and responsible officers'),
        textarea('contract', 'Employment Contract', 'Vessel, contract period, CBA coverage, date of embarkation'),
        factsField('Illness or injury on board, repatriation date, company-designated physician findings and dates, own doctor’s assessment'),
        select('disability_grade', 'Disability Assessment', 'Grade claimed', ['Total and permanent (Grade 1)', 'Partial — Grade 2 to 14', 'No final assessment within 120/240 days']),
        textarea('third_doctor', 'Third-Doctor Referral', 'Whether the seafarer requested referral to a third doctor and the response', false),
        textarea('claims', 'Money Claims', 'Disability benefits under POEA-SEC or CBA, sickness allowance, reimbursement, damages, attorney’s fees'),
        reliefField(),
      ],
      outputFormat: 'complaint',
      authorities: [
        `${POEA_SEC}, Sec. 20(A) (compensation and benefits for injury or illness)`,
        'Migrant Workers and Overseas Filipinos Act (RA 8042), Sec. 10, as amended by RA 10022',
        'Department of Migrant Workers Act (RA 11641)',
      ],
      verifyChecklist: [
        'Confirm the current DMW standard employment contract for seafarers and whether the 2010 terms or a later version governs the contract.',
        'Check whether a CBA gives jurisdiction to the NCMB voluntary arbitrators rather than the Labor Arbiter.',
        'Compute the 120/240-day periods from repatriation and confirm compliance with the post-employment medical examination within three working days.',
        'Document the third-doctor request in writing; current jurisprudence treats non-referral as fatal to some claims.',
        'Check the three-year prescriptive period and whether the newer Magna Carta of Filipino Seafarers affects procedure.',
        'Complete SEnA / mandatory conciliation if required before filing.',
      ],
    },
  },
  {
    name: 'Position Paper for Manning Agency (Seafarer Claim)',
    slug: 'maritime-manning-agency-position-paper',
    category: 'memorandum',
    practiceArea: 'maritime_aviation',
    court: 'NLRC Labor Arbiter / NCMB Voluntary Arbitrator',
    description:
      'Position paper defending a manning agency and principal against a seafarer’s disability or death benefit claim.',
    templateJson: {
      sections: [
        ...caption('NLRC Regional Arbitration Branch or NCMB Panel of Voluntary Arbitrators'),
        parties('respondents', 'Respondents', 'Manning agency, principal, officers'),
        parties('complainant', 'Complainant', 'Seafarer or heirs'),
        textarea('medical_timeline', 'Medical Timeline', 'Repatriation, company-designated physician visits, final assessment date and grade'),
        select('main_defense', 'Main Defense', 'Primary defense', ['Timely final assessment by company physician', 'Pre-existing illness concealed (PEME misrepresentation)', 'Illness not work-related', 'No third-doctor referral by seafarer', 'Prescription', 'Death outside employment term']),
        textarea('arguments', 'Arguments', 'Discussion with evidence references'),
        textarea('evidence', 'Evidence', 'Medical reports, PEME, contract, CBA, payment records'),
        reliefField('Dismissal of the complaint or limitation of liability to the assessed grade'),
      ],
      outputFormat: 'position_paper',
      authorities: [
        `${POEA_SEC}, Sec. 20(A)`,
        'Migrant Workers and Overseas Filipinos Act (RA 8042), Sec. 10, as amended by RA 10022 (solidary liability of agency and principal)',
      ],
      verifyChecklist: [
        'Confirm the final assessment was issued and communicated within 120/240 days and was complete and definite.',
        'Confirm the governing standard contract version and CBA terms.',
        'Attach a verification and the secretary’s certificate authorizing the signatory.',
        'Observe the arbitrator’s deadline for position papers; no extensions are typically allowed.',
      ],
    },
  },
  {
    name: 'Notice of Claim for Cargo Loss or Damage',
    slug: 'maritime-cargo-loss-notice-of-claim',
    category: 'letter',
    practiceArea: 'maritime_aviation',
    description:
      'Formal notice to the carrier, arrastre operator or their agents of loss of or damage to cargo, preserving the consignee’s or insurer’s claim.',
    templateJson: {
      sections: [
        parties('claimant', 'Claimant', 'Consignee, shipper or subrogated insurer'),
        parties('addressees', 'Addressees', 'Carrier, ship agent, arrastre / customs broker'),
        textarea('shipment', 'Shipment Details', 'Vessel and voyage, bill of lading number, ports, cargo description'),
        date('delivery_date', 'Date of Discharge / Delivery', 'Date cargo was discharged or delivered to the consignee'),
        textarea('loss_damage', 'Nature of Loss or Damage', 'Shortage, wetting, breakage; survey reports'),
        text('amount_claimed', 'Amount Claimed', 'Provisional or final amount with currency'),
      ],
      outputFormat: 'notice_of_claim',
      authorities: [
        `${COGSA}, Sec. 3(6) (notice of loss or damage; one-year suit period)`,
        COMMON_CARRIERS,
        'Code of Commerce, Art. 366 (claims for damage to goods transported)',
      ],
      verifyChecklist: [
        'Serve notice at removal of the goods or within three days if damage is not apparent (COGSA); for domestic carriage check the 24-hour Code of Commerce period.',
        'Calendar the one-year period to sue under COGSA from delivery or the date goods should have been delivered.',
        'Arrange a joint survey and preserve the cargo for inspection.',
        'Check B/L clauses on notice, limitation and forum.',
      ],
    },
  },
  {
    name: 'Complaint for Damages against Carrier (Cargo Claim)',
    slug: 'maritime-cargo-damages-complaint',
    category: 'complaint',
    practiceArea: 'maritime_aviation',
    court: 'Regional Trial Court / Metropolitan Trial Court',
    description:
      'Civil complaint by a consignee or subrogated insurer for the value of lost or damaged cargo against the carrier and cargo handlers.',
    templateJson: {
      sections: [
        ...caption(),
        parties('plaintiff', 'Plaintiff', 'Consignee or subrogated insurer'),
        parties('defendants', 'Defendants', 'Carrier, ship agent, arrastre operator, customs broker'),
        textarea('subrogation', 'Subrogation', 'Insurance policy, payment to assured, subrogation receipt', false),
        factsField('Shipment, discharge, condition on delivery, survey findings, notice of claim and demand'),
        textarea('damages', 'Damages', 'Value of cargo, survey costs, interest, attorney’s fees'),
        reliefField(),
        legalBasisField(),
      ],
      outputFormat: 'complaint',
      authorities: [
        COMMON_CARRIERS,
        `${COGSA}, Sec. 3(6)`,
        'Civil Code, Art. 2207 (subrogation of insurer)',
        'Judiciary Reorganization Act (BP 129), Sec. 19(3) (admiralty and maritime jurisdiction), as amended',
      ],
      verifyChecklist: [
        'Check jurisdictional amount thresholds for RTC vs. first-level courts under BP 129 as amended by RA 11576.',
        'File within one year from delivery (COGSA) or the applicable period for domestic carriage.',
        'Include verification, certification against forum shopping and judicial affidavits.',
        'Plead package limitation exposure and any declared value in the B/L.',
      ],
    },
  },
  {
    name: 'Charter Party Review Memo',
    slug: 'maritime-charter-party-review-memo',
    category: 'opinion',
    practiceArea: 'maritime_aviation',
    description:
      'Advisory memo reviewing a time or voyage charter party, flagging commercial and legal risks and proposing riders.',
    templateJson: {
      sections: [
        parties('client', 'Client', 'Owner, charterer or broker'),
        select('charter_type', 'Charter Type', 'Form of charter', ['Time charter', 'Voyage charter', 'Bareboat / demise charter', 'Contract of affreightment']),
        text('form', 'Base Form', 'E.g., NYPE, GENCON, BIMCO form and edition'),
        textarea('key_terms', 'Key Commercial Terms', 'Vessel, hire/freight, laycan, laytime and demurrage, trading limits'),
        textarea('riders', 'Rider Clauses', 'Additional clauses proposed by the other side'),
        textarea('concerns', 'Client Concerns', 'Specific risks to address'),
      ],
      outputFormat: 'review_memo',
      authorities: [
        'Code of Commerce, Book III (maritime commerce)',
        'Civil Code, Art. 1306 (freedom to stipulate)',
        COMMON_CARRIERS,
      ],
      verifyChecklist: [
        'Under Philippine jurisprudence a bareboat charter may convert the charterer into the carrier; check the carrier status implications.',
        'Confirm the governing law and arbitration seat clause and enforceability of foreign awards (New York Convention).',
        'Check MARINA rules if a foreign vessel will be chartered for domestic trade.',
        'Confirm sanctions and trading-limit clauses against current lists.',
      ],
    },
  },
  {
    name: 'Letter of Indemnity (Bill of Lading)',
    slug: 'maritime-bill-of-lading-letter-of-indemnity',
    category: 'contract',
    practiceArea: 'maritime_aviation',
    description:
      'Letter of indemnity for delivery of cargo without production of the original bill of lading or for discharge at a different port.',
    templateJson: {
      sections: [
        parties('indemnitor', 'Indemnitor', 'Charterer, consignee or receiver requesting delivery'),
        parties('indemnitee', 'Indemnitee', 'Owner or carrier'),
        textarea('shipment', 'Shipment Details', 'Vessel, B/L numbers, cargo, ports'),
        select('loi_purpose', 'Purpose', 'Reason for the LOI', ['Delivery without original B/L', 'Delivery at a port other than stated in B/L', 'Delivery without original B/L at a different port']),
        textarea('bank_countersignature', 'Bank Countersignature / Security', 'Whether a bank joins the LOI and the amount', false),
        ...executionFields(),
      ],
      outputFormat: 'letter_of_indemnity',
      authorities: [`${COGSA}, Sec. 3(3) to 3(4) (bill of lading as evidence of receipt)`, 'Civil Code, Art. 2047 (guaranty and suretyship)'],
      verifyChecklist: [
        'An LOI given to induce a clean B/L for damaged cargo can be unenforceable as fraud on third parties; limit use to delivery LOIs.',
        'Confirm P&I club wording requirements and whether the club will cover the risk.',
        'Confirm authority of signatories and add bank countersignature where required.',
      ],
    },
  },
  {
    name: 'Marine Note of Protest',
    slug: 'maritime-marine-note-of-protest',
    category: 'affidavit',
    practiceArea: 'maritime_aviation',
    description:
      'Sworn declaration by the master recording heavy weather, collision or other casualty to protect owners against later claims.',
    templateJson: {
      sections: [
        ...affiantFields(),
        text('vessel', 'Vessel', 'Name, flag, official number'),
        text('voyage', 'Voyage', 'Ports of departure and arrival, dates'),
        select('casualty', 'Event', 'Event protested', ['Heavy weather', 'Collision', 'Grounding', 'Fire', 'Jettison / general average', 'Cargo shifting']),
        factsField('Log-book entries, positions, times, weather and damage observed'),
        text('authority', 'Authority Before Whom Noted', 'Port authority, consul or notary'),
      ],
      outputFormat: 'note_of_protest',
      authorities: ['Code of Commerce, Book III (maritime commerce)'],
      verifyChecklist: [
        'For collisions, confirm the Code of Commerce requirement that the master’s protest be presented within 24 hours (Art. 835 — verify) as a condition for later claims.',
        'Attach extracts of the deck and engine logs.',
        'Extend the protest later once full damage is known.',
        'Notify P&I and hull underwriters promptly.',
      ],
    },
  },
  {
    name: 'Ship Sale Memorandum of Agreement',
    slug: 'maritime-ship-sale-memorandum-of-agreement',
    category: 'contract',
    practiceArea: 'maritime_aviation',
    description:
      'Agreement for the sale and purchase of a vessel, with deposit, inspection, delivery and title-transfer terms and Philippine registration notes.',
    templateJson: {
      sections: [
        ...contractParties(),
        textarea('vessel', 'Vessel Particulars', 'Name, IMO number, flag, GT/NT, class'),
        textarea('price_deposit', 'Price and Deposit', 'Purchase price, deposit amount and holder, payment mechanics'),
        textarea('inspection', 'Inspection and Condition', 'Class records, drydock, as-is basis'),
        textarea('delivery', 'Delivery', 'Place, cancelling date, documents to be delivered'),
        select('registry', 'Post-Sale Registry', 'Intended registration', ['Philippine registry (domestic trade)', 'Philippine registry (overseas trade)', 'Foreign flag']),
        ...executionFields(),
      ],
      outputFormat: 'ship_sale_moa',
      authorities: [
        'Domestic Shipping Development Act of 2004 (RA 9295)',
        'Ship Mortgage Decree of 1978 (PD 1521)',
        'MARINA Charter (PD 474)',
      ],
      verifyChecklist: [
        'Confirm current MARINA rules on registration, importation of vessels and age limits for domestic trade.',
        'Obtain a certificate of ownership and encumbrances to confirm the vessel is free of recorded mortgages.',
        'Check nationality requirements for owners of Philippine-registered vessels.',
        'Notarize and, for foreign execution, apostille the bill of sale.',
      ],
    },
  },
  {
    name: 'Maritime Lien and Ship Mortgage Memo',
    slug: 'maritime-lien-ship-mortgage-memo',
    category: 'opinion',
    practiceArea: 'maritime_aviation',
    description:
      'Advisory memo on enforcing a maritime lien or preferred ship mortgage, including ranking of claims and arrest of the vessel.',
    templateJson: {
      sections: [
        parties('client', 'Client', 'Lender, supplier or claimant'),
        text('vessel', 'Vessel', 'Name, flag, registry'),
        select('claim_type', 'Claim Type', 'Nature of the claim', ['Preferred ship mortgage', 'Necessaries / supplies', 'Crew wages', 'Collision / tort', 'Salvage', 'Repairs']),
        textarea('claim_facts', 'Claim Facts', 'Contracts, amounts, dates'),
        textarea('questions', 'Questions to Address', 'Lien existence, ranking, arrest procedure, foreign mortgage recognition'),
      ],
      outputFormat: 'advisory_memo',
      authorities: [
        'Ship Mortgage Decree of 1978 (PD 1521)',
        'Code of Commerce, Book III (maritime commerce)',
      ],
      verifyChecklist: [
        'Confirm the specific PD 1521 sections on preferred liens and necessaries and their ranking against the preferred mortgage.',
        'Confirm the mortgage is recorded with MARINA (or the foreign registry) to be preferred.',
        'Consider preliminary attachment under Rule 57 as the arrest mechanism; prepare bond.',
      ],
    },
  },
  {
    name: 'Air Passenger Claim against Carrier',
    slug: 'aviation-air-passenger-claim',
    category: 'letter',
    practiceArea: 'maritime_aviation',
    description:
      'Demand letter or complaint for flight delay, cancellation, denied boarding or baggage loss, with claims under passenger-rights rules and the Montreal Convention.',
    templateJson: {
      sections: [
        parties('passenger', 'Passenger(s)', 'Names and booking reference'),
        text('carrier', 'Air Carrier', 'Airline name'),
        textarea('flight', 'Flight Details', 'Flight number, route, scheduled and actual times'),
        select('incident', 'Incident', 'Type of incident', ['Delay', 'Cancellation', 'Denied boarding / overbooking', 'Lost baggage', 'Damaged or delayed baggage', 'Injury on board']),
        select('route_type', 'Route', 'Domestic or international', ['Domestic', 'International']),
        textarea('losses', 'Losses and Expenses', 'Amounts, receipts, moral damages grounds'),
        reliefField('Refund, compensation, damages'),
      ],
      outputFormat: 'passenger_claim',
      authorities: [
        'DOTC-DTI Joint Administrative Order No. 1, s. 2012 (Air Passenger Bill of Rights)',
        'Convention for the Unification of Certain Rules for International Carriage by Air (Montreal Convention, 1999)',
        COMMON_CARRIERS,
        'Civil Code, Art. 2220 (moral damages for breach of contract in bad faith)',
      ],
      verifyChecklist: [
        'For baggage on international carriage, file written complaint within 7 days (damage) or 21 days (delay) of receipt (Montreal Convention, Art. 31).',
        'Suit under the Montreal Convention must be filed within two years (Art. 35).',
        'Confirm the current CAB / DOTr passenger-rights issuances and any amendments to the 2012 JAO.',
        'Consider filing with the CAB or DTI before litigation.',
      ],
    },
  },
  {
    name: 'CAAP Regulatory Response / AOC Memo',
    slug: 'aviation-caap-regulatory-aoc-memo',
    category: 'opinion',
    practiceArea: 'maritime_aviation',
    court: 'Civil Aviation Authority of the Philippines',
    description:
      'Memo or response on air operator certification, enforcement findings or compliance with CAAP regulations for an operator or MRO.',
    templateJson: {
      sections: [
        parties('operator', 'Operator / Organization', 'Name, certificate type and number'),
        select('matter', 'Matter', 'Regulatory matter', ['AOC application / renewal', 'Response to CAAP finding / show-cause', 'MRO approval', 'Flying school / ATO certification', 'Drone (UAS) operations']),
        textarea('findings', 'CAAP Findings or Requirements', 'Notices, audit findings, deficiencies'),
        textarea('response', 'Proposed Response / Corrective Actions', 'Root cause, corrective action plan, timelines'),
        textarea('franchise', 'Economic Authority', 'CAB permit or legislative franchise status', false),
      ],
      outputFormat: 'regulatory_memo',
      authorities: [
        'Civil Aviation Authority Act of 2008 (RA 9497)',
        'Civil Aeronautics Act (RA 776)',
      ],
      verifyChecklist: [
        'Cite the current Philippine Civil Air Regulations (PCAR) parts and amendments by part number after checking the latest CAAP revision.',
        'Confirm deadlines in the CAAP notice and whether an appeal lies to the Director General.',
        'Confirm foreign ownership limits for air transport under the Constitution and current law.',
      ],
    },
  },
  {
    name: 'Aircraft Lease Agreement Memo',
    slug: 'aviation-aircraft-lease-agreement-memo',
    category: 'opinion',
    practiceArea: 'maritime_aviation',
    description:
      'Memo reviewing a dry or wet lease of aircraft for a Philippine operator, covering registration, repossession and tax issues.',
    templateJson: {
      sections: [
        parties('lessee', 'Lessee', 'Philippine operator'),
        parties('lessor', 'Lessor', 'Lessor and financier'),
        select('lease_type', 'Lease Type', 'Form of lease', ['Dry operating lease', 'Wet lease (ACMI)', 'Finance lease']),
        textarea('aircraft', 'Aircraft', 'Type, MSN, engines'),
        textarea('key_terms', 'Key Terms', 'Rent, maintenance reserves, return conditions, events of default'),
        textarea('concerns', 'Issues to Address', 'Registration, deregistration power (IDERA), repossession, taxes'),
      ],
      outputFormat: 'review_memo',
      authorities: ['Civil Aviation Authority Act of 2008 (RA 9497)', 'Civil Code, Arts. 1642–1688 (lease of things)'],
      verifyChecklist: [
        'Verify whether the Philippines has acceded to the Cape Town Convention and Aircraft Protocol and any declarations before relying on IDERA or Cape Town remedies.',
        'Confirm CAAP registration and lease-approval requirements for foreign-registered aircraft.',
        'Confirm withholding tax and VAT on lease rentals to non-residents and treaty relief.',
      ],
    },
  },
  {
    name: 'Port / PPA Regulatory Letter',
    slug: 'maritime-ppa-regulatory-letter',
    category: 'letter',
    practiceArea: 'maritime_aviation',
    court: 'Philippine Ports Authority',
    description:
      'Letter to the PPA on cargo-handling contracts, port permits, tariffs or billing disputes, or requesting regulatory action.',
    templateJson: {
      sections: [
        parties('client', 'Client', 'Port user, operator or cargo owner'),
        text('port', 'Port', 'Port management office concerned'),
        select('subject', 'Subject', 'Topic of the letter', ['Permit to operate / cargo-handling contract', 'Tariff or billing dispute', 'Storage and demurrage charges', 'Port access / accreditation', 'Complaint against port operator']),
        factsField(),
        reliefField('Specific action requested of the PPA'),
      ],
      outputFormat: 'regulatory_letter',
      authorities: ['Revised Charter of the Philippine Ports Authority (PD 857)'],
      verifyChecklist: [
        'Confirm the current PPA administrative orders and memorandum circulars on the subject and the approved tariff.',
        'Address the correct Port Management Office and copy the General Manager if policy-level.',
        'Attach billing statements, permits and correspondence.',
      ],
    },
  },
];
