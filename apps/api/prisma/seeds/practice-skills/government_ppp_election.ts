/**
 * Government, PPP & Election Law drafting skills (practiceArea 'government_ppp_election').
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

const NGPA = 'New Government Procurement Act (RA 12009)';
const PPP_CODE = 'Public-Private Partnership Code of the Philippines (RA 11966)';
const OEC = 'Omnibus Election Code (BP 881)';

const PROCUREMENT_MODES = [
  'Competitive bidding',
  'Limited source bidding',
  'Direct contracting',
  'Negotiated procurement',
  'Shopping / small value',
  'Other alternative mode',
];

export const governmentPppElectionSkills: PleadingTemplateSeed[] = [
  {
    name: 'Request for Reconsideration / Protest in Public Procurement',
    slug: 'gov-procurement-reconsideration-protest',
    category: 'petition',
    practiceArea: 'government_ppp_election',
    court: 'Bids and Awards Committee / Head of the Procuring Entity',
    description:
      'Bidder’s request for reconsideration before the BAC or protest before the head of the procuring entity against disqualification, post-qualification or award.',
    templateJson: {
      sections: [
        parties('bidder', 'Bidder / Protestant', 'Company name and authorized representative'),
        text('procuring_entity', 'Procuring Entity', 'Agency, LGU or GOCC and its BAC'),
        text('project', 'Project', 'Project name, reference number, ABC'),
        select('stage', 'Stage', 'Filing being made', ['Request for reconsideration with the BAC', 'Protest with the Head of the Procuring Entity']),
        date('notice_date', 'Date of Notice of Decision', 'Receipt of the BAC notice or resolution being challenged'),
        select('decision_challenged', 'Decision Challenged', 'BAC action being contested', ['Ineligibility', 'Failure in preliminary examination', 'Post-disqualification', 'Award to another bidder', 'Declaration of failure of bidding']),
        factsField('BAC findings and why they are wrong, with document references'),
        reliefField('E.g., reversal of disqualification, reinstatement, award'),
      ],
      outputFormat: 'procurement_protest',
      authorities: [
        NGPA,
        'Government Procurement Reform Act (RA 9184), Sec. 55 (protests on decisions of the BAC) — for contracts procured under the old law',
      ],
      verifyChecklist: [
        'Confirm whether RA 12009 or RA 9184 governs, based on when the procurement was started, and the transitional provisions of the RA 12009 IRR.',
        'Compute the reconsideration and protest periods from receipt of notice under the applicable IRR; they are short and non-extendible.',
        'Pay the non-refundable protest fee or bond required by the current IRR; protests without it are not acted on.',
        'Verify the protest and attach the bidder’s authority to file.',
        'Courts may not issue injunctions against procurement in most cases; plan remedies accordingly.',
      ],
    },
  },
  {
    name: 'Bid Eligibility and Technical Proposal Compliance Memo',
    slug: 'gov-bid-eligibility-compliance-memo',
    category: 'opinion',
    practiceArea: 'government_ppp_election',
    description:
      'Internal memo checking a bidder’s eligibility documents and technical proposal against the bidding documents before submission.',
    templateJson: {
      sections: [
        parties('bidder', 'Bidder', 'Company and any JV partners'),
        text('project', 'Project', 'Name, procuring entity, ABC, bid submission deadline'),
        select('procurement_type', 'Procurement Type', 'Category', ['Goods', 'Infrastructure', 'Consulting services']),
        select('mode', 'Mode of Procurement', 'Procurement method', PROCUREMENT_MODES),
        textarea('documents_on_hand', 'Documents on Hand', 'PhilGEPS registration, SLCC, NFCC computation, PCAB license, tax clearance'),
        textarea('requirements', 'Key Bid Requirements', 'Eligibility and technical requirements from the bidding documents and bid bulletins'),
        textarea('risks', 'Gaps and Risks', 'Missing or expiring documents, JV issues', false),
      ],
      outputFormat: 'compliance_memo',
      authorities: [NGPA],
      verifyChecklist: [
        'Confirm PhilGEPS registration status (e.g., Platinum membership) and the current list of documents it may replace.',
        'Check all bid bulletins issued up to the deadline.',
        'Recompute the NFCC and single largest completed contract against the ABC using the current formula.',
        'Confirm notarization of the omnibus sworn statement and bid securing declaration or bid security form.',
      ],
    },
  },
  {
    name: 'Government Contract for Goods or Infrastructure',
    slug: 'gov-contract-goods-infrastructure',
    category: 'contract',
    practiceArea: 'government_ppp_election',
    description:
      'Contract between a procuring entity and a winning bidder for goods or civil works, aligned with the bidding documents and procurement law.',
    templateJson: {
      sections: [
        ...contractParties(),
        select('contract_type', 'Contract Type', 'Category', ['Goods', 'Infrastructure (civil works)', 'Consulting services']),
        text('project', 'Project and Reference', 'Project name, reference number, notice of award date'),
        textarea('scope', 'Scope of Work / Technical Specifications', 'Deliverables, schedule, delivery or completion period'),
        text('contract_price', 'Contract Price', 'Amount in words and figures, inclusive of taxes'),
        textarea('security_warranty', 'Performance Security and Warranty', 'Form and amount of security, warranty period'),
        textarea('liquidated_damages', 'Liquidated Damages and Termination', 'Rate, cap, grounds for termination'),
        ...executionFields(),
      ],
      outputFormat: 'government_contract',
      authorities: [NGPA, 'Civil Code, Art. 1306 (freedom to stipulate)', 'Government Auditing Code (PD 1445)'],
      verifyChecklist: [
        'Use the current GPPB-prescribed Philippine Bidding Documents and contract forms; do not deviate from the General Conditions of Contract.',
        'Confirm certification of funds availability by the chief accountant before signing.',
        'Confirm performance security was posted within the period required after notice of award.',
        'Post the notice to proceed and contract in PhilGEPS and the agency website as required.',
      ],
    },
  },
  {
    name: 'Unsolicited PPP Proposal Cover Letter and Memo',
    slug: 'gov-unsolicited-ppp-proposal-memo',
    category: 'regulatory_filing',
    practiceArea: 'government_ppp_election',
    description:
      'Cover letter submitting an unsolicited PPP proposal to an implementing agency, with a memo on the evaluation and Swiss-challenge process.',
    templateJson: {
      sections: [
        parties('proponent', 'Original Proponent', 'Company or consortium and ownership'),
        text('implementing_agency', 'Implementing Agency', 'Agency, LGU or GOCC'),
        textarea('project', 'Project Description', 'Infrastructure or development project, location, scope'),
        select('contractual_arrangement', 'Contractual Arrangement', 'PPP structure', ['Build-Operate-Transfer', 'Build-Transfer-Operate', 'Build-Own-Operate', 'Rehabilitate-Operate-Transfer', 'Joint venture', 'Other PPP arrangement']),
        textarea('government_support', 'Government Undertakings', 'Whether the proposal requires direct government guarantee, subsidy or equity'),
        textarea('feasibility', 'Feasibility Study Summary', 'Technical, financial, economic and environmental highlights'),
      ],
      outputFormat: 'ppp_submission',
      authorities: [PPP_CODE],
      verifyChecklist: [
        'Confirm the PPP Code IRR rules on unsolicited proposals, including restrictions on government undertakings and the comparative challenge periods.',
        'Check whether the project is in an approved list or a priority program that limits unsolicited proposals.',
        'Confirm the proposal security amount and form.',
        'For LGU projects, check the local PPP code or ordinance and sanggunian approvals.',
      ],
    },
  },
  {
    name: 'PPP Project Agreement Term Sheet Memo',
    slug: 'gov-ppp-project-agreement-term-sheet',
    category: 'opinion',
    practiceArea: 'government_ppp_election',
    description:
      'Memo setting out the key commercial and risk-allocation terms of a PPP project agreement for negotiation.',
    templateJson: {
      sections: [
        ...contractParties(),
        textarea('project', 'Project', 'Scope, location, cooperation period'),
        textarea('revenue', 'Revenue Model', 'User fees, availability payments, tariff-setting and adjustment'),
        textarea('risk_allocation', 'Risk Allocation', 'Construction, demand, regulatory, force majeure, change in law'),
        textarea('termination', 'Termination and Compensation', 'Events of default, buy-out, step-in rights'),
        text('dispute_resolution', 'Dispute Resolution', 'Arbitration rules and seat'),
      ],
      outputFormat: 'term_sheet_memo',
      authorities: [PPP_CODE, 'Alternative Dispute Resolution Act of 2004 (RA 9285)'],
      verifyChecklist: [
        'Check required approvals (PPP Governing Board, NEDA ICC, sanggunian) for the project cost and structure under the PPP Code IRR.',
        'Confirm constitutional nationality limits if the project involves a public utility or natural resources.',
        'Ensure tariff-setting provisions respect the regulator’s jurisdiction.',
      ],
    },
  },
  {
    name: 'Legislative Position Paper to Congressional Committee',
    slug: 'gov-legislative-position-paper',
    category: 'letter',
    practiceArea: 'government_ppp_election',
    court: 'Senate / House of Representatives',
    description:
      'Position paper or letter to a committee of Congress supporting, opposing or proposing amendments to a pending bill.',
    templateJson: {
      sections: [
        parties('submitter', 'Submitting Organization', 'Name and interest'),
        text('committee', 'Committee', 'Senate or House committee and chair'),
        text('bill', 'Bill', 'Bill number(s) and short title'),
        select('position', 'Position', 'Stance on the bill', ['Support', 'Support with amendments', 'Oppose', 'Neutral / comments only']),
        textarea('arguments', 'Key Arguments', 'Policy, legal and economic points'),
        textarea('proposed_amendments', 'Proposed Amendments', 'Specific text changes by section', false),
      ],
      outputFormat: 'position_paper',
      authorities: ['1987 Constitution, Art. VI, Sec. 26 (one subject, three readings)'],
      verifyChecklist: [
        'Confirm the bill number and latest version (substitute bill or committee report) before submission.',
        'Check the committee’s submission deadline and format, and register if testifying.',
        'Ensure any lobbying disclosures or company approvals are in place.',
      ],
    },
  },
  {
    name: 'Draft Bill or Local Ordinance',
    slug: 'gov-draft-bill-or-ordinance',
    category: 'other',
    practiceArea: 'government_ppp_election',
    description:
      'Draft legislation in the standard Philippine format for Congress or a sanggunian, with title, explanatory note and operative sections.',
    templateJson: {
      sections: [
        select('legislature', 'Legislative Body', 'Where it will be filed', ['House of Representatives', 'Senate', 'Sangguniang Panlalawigan', 'Sangguniang Panlungsod', 'Sangguniang Bayan', 'Sangguniang Barangay']),
        text('title', 'Proposed Title', 'Short and long title'),
        textarea('problem', 'Problem and Policy Objective', 'What the measure addresses (for the explanatory note)'),
        textarea('key_provisions', 'Key Provisions', 'Definitions, prohibitions, programs, penalties, appropriations'),
        textarea('implementing_agency', 'Implementing Body and Funding', 'Who implements and from what funds'),
        legalBasisField(),
      ],
      outputFormat: 'draft_legislation',
      authorities: [
        '1987 Constitution, Art. VI, Sec. 26 (one subject expressed in the title)',
        'Local Government Code of 1991 (RA 7160), Sec. 54 (approval of ordinances)',
        'Local Government Code of 1991 (RA 7160), Sec. 59 (effectivity of ordinances)',
      ],
      verifyChecklist: [
        'For ordinances, confirm the sanggunian has authority under the Local Government Code and that penalties are within statutory caps.',
        'Check for conflict with national law and existing ordinances.',
        'Confirm publication or posting requirements and review by the higher sanggunian.',
        'Include separability, repealing and effectivity clauses.',
      ],
    },
  },
  {
    name: 'Election Protest',
    slug: 'election-protest',
    category: 'petition',
    practiceArea: 'government_ppp_election',
    description:
      'Verified election protest contesting the results of an election for fraud, irregularities or miscounting, filed in the tribunal with jurisdiction over the office.',
    templateJson: {
      sections: [
        ...caption('COMELEC, electoral tribunal, RTC or MTC (depending on the office)'),
        select('forum', 'Forum', 'Tribunal with jurisdiction', [
          'COMELEC (regional, provincial and city officials)',
          'Regional Trial Court (municipal officials)',
          'Municipal / Metropolitan Trial Court (barangay and SK officials)',
          'HRET / SET (members of Congress)',
          'Presidential Electoral Tribunal',
        ]),
        parties('protestant', 'Protestant', 'Losing candidate and position'),
        parties('protestee', 'Protestee', 'Proclaimed winner'),
        date('proclamation_date', 'Date of Proclamation', 'For computing the filing period'),
        textarea('contested_precincts', 'Contested Clustered Precincts', 'Precincts, barangays, and pilot precincts designated'),
        factsField('Specific irregularities per precinct and how they affected the results'),
        reliefField('Revision or recount of ballots, annulment of proclamation, declaration of protestant as winner'),
      ],
      outputFormat: 'election_protest',
      authorities: [
        OEC,
        `${OEC}, Sec. 251 (election contests for municipal offices)`,
        `${OEC}, Sec. 252 (election contests for barangay offices)`,
        '1987 Constitution, Art. IX-C, Sec. 2(2)',
      ],
      verifyChecklist: [
        'File within the period from proclamation under the applicable rules (generally ten days); confirm the rules of the specific tribunal.',
        'Confirm the current COMELEC rules or Supreme Court rules on election contests before courts, including the automated-election provisions.',
        'Pay the filing fee and cash deposit for revision of ballots within the required period.',
        'Verify the protest and attach the certification against forum shopping.',
        'Specify the contested precincts and pilot precincts; generic allegations risk summary dismissal.',
      ],
    },
  },
  {
    name: 'Petition to Deny Due Course or Cancel Certificate of Candidacy',
    slug: 'election-petition-deny-due-course-coc',
    category: 'petition',
    practiceArea: 'government_ppp_election',
    court: 'Commission on Elections',
    description:
      'Petition under Sec. 78 of the Omnibus Election Code against a candidate whose COC contains a false material representation.',
    templateJson: {
      sections: [
        ...caption('Commission on Elections'),
        parties('petitioner', 'Petitioner', 'Name and capacity (voter, rival candidate)'),
        parties('respondent', 'Respondent Candidate', 'Name and office sought'),
        date('coc_filing_date', 'Date Respondent Filed COC', 'For computing the 25-day period'),
        select('misrepresentation', 'False Material Representation', 'Item misrepresented', ['Residency', 'Citizenship', 'Age', 'Registration as voter', 'Eligibility (e.g., not perpetually disqualified)', 'Other material item']),
        factsField('The false representation, why it is material, and facts showing deliberate intent to deceive'),
        textarea('evidence', 'Evidence', 'Documents and affidavits'),
        reliefField('Denial of due course or cancellation of the COC'),
      ],
      outputFormat: 'petition',
      authorities: [`${OEC}, Sec. 74 (contents of certificate of candidacy)`, `${OEC}, Sec. 78 (petition to deny due course or cancel COC)`],
      verifyChecklist: [
        'File within 25 days from the filing of the COC (Sec. 78); confirm the current COMELEC procedural resolution for the election period.',
        'Verify the petition and attach the certification against forum shopping; pay fees.',
        'Distinguish from a disqualification petition (Sec. 68) and nuisance-candidate petition (Sec. 69); the remedies and effects differ.',
        'Serve the respondent personally or as required by the COMELEC rules.',
      ],
    },
  },
  {
    name: 'Petition for Disqualification',
    slug: 'election-petition-for-disqualification',
    category: 'petition',
    practiceArea: 'government_ppp_election',
    court: 'Commission on Elections',
    description:
      'Petition to disqualify a candidate for election offenses such as vote-buying, overspending or prohibited campaign acts, or for other statutory grounds.',
    templateJson: {
      sections: [
        ...caption('Commission on Elections'),
        parties('petitioner', 'Petitioner', 'Name and capacity'),
        parties('respondent', 'Respondent Candidate', 'Name and office sought'),
        select('ground', 'Ground', 'Basis for disqualification', [
          'Vote-buying / giving money to influence voters (Sec. 68(a))',
          'Terrorism or coercion of voters (Sec. 68(b))',
          'Spending in excess of the allowed amount (Sec. 68(c))',
          'Prohibited contributions (Sec. 68(d))',
          'Prohibited campaign acts (Sec. 68(e))',
          'Permanent resident or immigrant of a foreign country (Sec. 68)',
          'Grounds under Sec. 12 OEC or Sec. 40 Local Government Code',
        ]),
        factsField(),
        textarea('evidence', 'Evidence', 'Affidavits, photos, videos, documents'),
        reliefField('Disqualification and, if applicable, suspension of proclamation'),
      ],
      outputFormat: 'petition',
      authorities: [
        `${OEC}, Sec. 68 (disqualifications)`,
        `${OEC}, Sec. 12 (disqualifications)`,
        'Local Government Code of 1991 (RA 7160), Sec. 40 (disqualifications)',
        'Electoral Reforms Law of 1987 (RA 6646), Sec. 6 (effect of disqualification case)',
      ],
      verifyChecklist: [
        'Confirm the filing period in the current COMELEC rules (commonly any time before proclamation for Sec. 68 grounds).',
        'Verify the petition and attach the certification against forum shopping.',
        'Consider a separate criminal complaint for the election offense with the COMELEC Law Department.',
        'Request suspension of proclamation if the evidence of guilt is strong.',
      ],
    },
  },
  {
    name: 'Statement of Contributions and Expenditures Memo',
    slug: 'election-soce-compliance-memo',
    category: 'opinion',
    practiceArea: 'government_ppp_election',
    description:
      'Memo guiding a candidate or party through preparation and filing of the SOCE and the consequences of non-filing.',
    templateJson: {
      sections: [
        parties('candidate', 'Candidate / Party', 'Name, position sought, party affiliation'),
        date('election_date', 'Election Date', 'For computing the filing deadline'),
        select('result', 'Election Result', 'Outcome', ['Won', 'Lost', 'Withdrew']),
        textarea('contributions', 'Contributions Received', 'Sources and amounts, in-kind contributions'),
        textarea('expenditures', 'Expenditures', 'Categories and amounts; party-paid expenses'),
        textarea('issues', 'Issues', 'Late filing, excess spending, prohibited donors', false),
      ],
      outputFormat: 'compliance_memo',
      authorities: [
        'Synchronized Elections Law (RA 7166), Sec. 13 (authorized expenses)',
        'Synchronized Elections Law (RA 7166), Sec. 14 (statement of contributions and expenditures)',
        `${OEC}, Sec. 95 (prohibited contributions)`,
      ],
      verifyChecklist: [
        'File within 30 days after election day; confirm the current COMELEC resolution on SOCE forms and filing venues.',
        'A winning candidate cannot assume office until the SOCE is filed; repeated non-filing carries perpetual disqualification.',
        'Confirm current spending limits per voter for the position.',
        'Ensure the SOCE is signed by the candidate and treasurer and notarized as required.',
      ],
    },
  },
  {
    name: 'Freedom of Information Request Letter',
    slug: 'gov-freedom-of-information-request',
    category: 'letter',
    practiceArea: 'government_ppp_election',
    description:
      'Request to an executive-branch agency for public records under the Constitution and the FOI executive order.',
    templateJson: {
      sections: [
        parties('requester', 'Requester', 'Name, address and contact; valid ID will be required'),
        text('agency', 'Agency', 'Executive agency and FOI receiving officer'),
        textarea('records_requested', 'Records Requested', 'Specific documents, period covered'),
        textarea('purpose', 'Purpose', 'Purpose of the request'),
        select('format', 'Preferred Format', 'How records should be delivered', ['Electronic copy', 'Certified true copy', 'Inspection only']),
      ],
      outputFormat: 'foi_request',
      authorities: [
        '1987 Constitution, Art. III, Sec. 7 (right to information)',
        'Executive Order No. 2, s. 2016 (Freedom of Information in the Executive Branch)',
      ],
      verifyChecklist: [
        'Check the agency’s People’s FOI Manual for its exceptions, fees and appeal procedure.',
        'The agency must respond within 15 working days, extendible; calendar the deadline.',
        'Consider filing through the eFOI portal for agencies onboarded there.',
        'EO 2 covers only the executive branch; LGUs may have their own FOI ordinances.',
      ],
    },
  },
  {
    name: 'Administrative Complaint against a Public Officer (Ombudsman)',
    slug: 'gov-ombudsman-administrative-complaint',
    category: 'affidavit',
    practiceArea: 'government_ppp_election',
    court: 'Office of the Ombudsman',
    description:
      'Complaint-affidavit before the Ombudsman for administrative and/or criminal liability of a public officer for graft, misconduct or ethical violations.',
    templateJson: {
      sections: [
        ...affiantFields(),
        parties('respondents', 'Respondent Public Officer(s)', 'Name, position, office, salary grade if known'),
        select('charges', 'Charges', 'Principal charge', ['Grave misconduct', 'Dishonesty', 'Conduct prejudicial to the best interest of the service', 'Violation of RA 3019 (anti-graft)', 'Violation of RA 6713 (code of conduct)', 'Neglect of duty', 'Multiple']),
        factsField('Specific acts, dates, transactions and amounts'),
        textarea('evidence', 'Evidence', 'Documents, witnesses, COA findings'),
        reliefField('E.g., preventive suspension, dismissal from service, filing of criminal information'),
      ],
      outputFormat: 'complaint_affidavit',
      authorities: [
        'Ombudsman Act of 1989 (RA 6770)',
        'Anti-Graft and Corrupt Practices Act (RA 3019), Sec. 3',
        'Code of Conduct and Ethical Standards for Public Officials and Employees (RA 6713)',
        '1987 Constitution, Art. XI, Sec. 13',
      ],
      verifyChecklist: [
        'Confirm the current Rules of Procedure of the Office of the Ombudsman (as amended) on form and filing.',
        'Swear to the complaint before an authorized officer and attach certified copies of documents.',
        'Check whether the Ombudsman or another disciplining authority (CSC, the agency, sanggunian) has jurisdiction for the respondent’s rank.',
        'Check prescription of the offenses under RA 3019.',
      ],
    },
  },
  {
    name: 'Ease of Doing Business Request / ARTA Complaint',
    slug: 'gov-arta-ease-of-doing-business-complaint',
    category: 'complaint',
    practiceArea: 'government_ppp_election',
    court: 'Anti-Red Tape Authority',
    description:
      'Follow-up request to an agency that missed processing times, and complaint to ARTA for red-tape violations and automatic approval.',
    templateJson: {
      sections: [
        parties('applicant', 'Applicant / Complainant', 'Person or business'),
        text('agency', 'Agency / Office', 'Office and officer handling the application'),
        textarea('application', 'Application', 'Permit or license applied for, date of complete submission, acknowledgment receipt'),
        select('transaction_type', 'Transaction Classification', 'Per the agency Citizen’s Charter', ['Simple (3 working days)', 'Complex (7 working days)', 'Highly technical (20 working days)']),
        factsField('Delays, additional requirements imposed, fixers or other irregularities'),
        reliefField('Action on the application, automatic approval, sanctions on erring officers'),
      ],
      outputFormat: 'arta_complaint',
      authorities: ['Ease of Doing Business and Efficient Government Service Delivery Act of 2018 (RA 11032)'],
      verifyChecklist: [
        'Confirm the processing time in the agency’s Citizen’s Charter and that the application was complete when filed.',
        'Confirm the RA 11032 provisions and current ARTA rules on automatic approval and complaint procedure.',
        'File via the ARTA complaint channels (hotline, email, online form) and keep the reference number.',
        'Attach acknowledgment receipts, follow-up letters and the Citizen’s Charter page.',
      ],
    },
  },
];
