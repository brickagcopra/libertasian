import type { PleadingTemplateSeed } from '../pleading-templates';
import {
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

const FORUM_SHOPPING =
  'Attach a verification and certification against forum shopping signed by the party (Rule 7, Secs. 4–5, as amended by A.M. No. 19-10-20-SC); for a juridical entity, attach the board resolution or secretary\'s certificate authorizing the signatory';
const COUNSEL_DETAILS =
  'Complete counsel\'s signature block: Roll of Attorneys No., IBP O.R. No., PTR No., MCLE Compliance No. and date, and e-mail address';

export const litigationSkills: PleadingTemplateSeed[] = [
  {
    name: 'Statement of Claim (Small Claims)',
    slug: 'statement-of-claim-small-claims',
    category: 'complaint',
    practiceArea: 'litigation',
    court: 'First Level Court (MeTC/MTCC/MTC/MCTC)',
    description:
      'Verified statement of claim for the recovery of a sum of money under the small claims procedure, where parties appear without counsel at the hearing.',
    templateJson: {
      sections: [
        ...caption('First Level Court'),
        parties('plaintiffs', 'Plaintiff(s)', 'Name, address, contact details; for a juridical entity, the authorized representative'),
        parties('defendants', 'Defendant(s)', 'Name and address of each defendant'),
        select('claim_basis', 'Nature of Claim', 'Source of the money obligation', [
          'Contract of loan',
          'Contract of services',
          'Contract of sale',
          'Contract of lease',
          'Damages arising from fault or negligence (quasi-delict)',
          'Damages arising from a crime where the civil aspect was reserved',
          'Enforcement of a barangay amicable settlement or arbitration award',
        ]),
        text('amount_claimed', 'Amount Claimed', 'Principal amount, plus interest and any liquidated damages claimed, in pesos'),
        factsField('Narrate how the obligation arose, when it fell due, and the demands made for payment'),
        textarea('demand_details', 'Prior Demand', 'Date and manner of the last demand and the defendant\'s response'),
        select('barangay_conciliation', 'Barangay Conciliation', 'Status of Katarungang Pambarangay proceedings', [
          'Certificate to File Action obtained',
          'Not required (parties reside in different cities/municipalities)',
          'Not required (a party is a juridical entity)',
          'Not required (other exception)',
        ]),
        textarea('supporting_documents', 'Supporting Documents', 'List the documents to be annexed (promissory note, receipts, demand letter, etc.)'),
      ],
      outputFormat: 'statement_of_claim',
      authorities: [
        'Rules on Expedited Procedures in the First Level Courts (A.M. No. 08-8-7-SC, as revised)',
        'Local Government Code (R.A. No. 7160), Secs. 399–422 (Katarungang Pambarangay)',
        'Civil Code, Art. 1169 (demand and delay)',
      ],
      verifyChecklist: [
        'Confirm the claim (exclusive of interest and costs) is within the current small claims ceiling under the Rules on Expedited Procedures',
        'Use the Supreme Court prescribed Statement of Claim form and attach certified photocopies of actionable documents and witness affidavits',
        'Statement of Claim must be verified and carry a certification against forum shopping',
        'Confirm docket fees and whether the plaintiff has filed more than the allowed number of small claims in the calendar year (higher fees may apply)',
        'Remind the client that lawyers may not appear on behalf of a party at the small claims hearing unless the lawyer is the plaintiff or defendant',
      ],
    },
  },
  {
    name: 'Judicial Affidavit',
    slug: 'judicial-affidavit',
    category: 'affidavit',
    practiceArea: 'litigation',
    description:
      'Question-and-answer judicial affidavit that takes the place of a witness\'s direct testimony, with the required attestation of the examining lawyer.',
    templateJson: {
      sections: [
        ...caption(),
        text('witness_name', 'Witness', 'Full name, age, residence or business address'),
        text('examining_lawyer', 'Examining Lawyer', 'Name and address of the lawyer who conducted or supervised the examination'),
        select('offered_by', 'Witness Presented By', 'Party presenting the witness', ['Plaintiff/Petitioner', 'Defendant/Respondent', 'Prosecution', 'Accused', 'Intervenor']),
        text('place_of_examination', 'Place of Examination', 'Where the examination was taken'),
        textarea('purpose', 'Purpose of Testimony', 'Statement of the matters the witness will testify on and why'),
        textarea('testimony_points', 'Testimony Points', 'Facts within the witness\'s personal knowledge, in the order they should be elicited'),
        textarea('exhibits', 'Exhibits Identified', 'Documents or objects the witness will identify and authenticate, with markings (e.g. Exhibit "A")', false),
        text('language', 'Language Used', 'Language or dialect known to the witness in which the affidavit is written', false),
      ],
      outputFormat: 'judicial_affidavit',
      authorities: [
        'Judicial Affidavit Rule (A.M. No. 12-8-8-SC)',
        '2019 Amendments to the Revised Rules on Evidence (A.M. No. 19-08-15-SC)',
      ],
      verifyChecklist: [
        'File and serve the judicial affidavit not later than five days before pre-trial or preliminary conference, or the scheduled hearing for motions and incidents',
        'Include the sworn attestation of the examining lawyer that he or she faithfully recorded the questions and answers and did not coach the witness',
        'Ensure the witness swears to the affidavit before an officer authorized to administer oaths; if written in a language not known to the court, attach a translation',
        'Pre-mark documentary exhibits and attach them to the affidavit',
        'Confirm the witness will be available for cross-examination; late filing may be allowed only once, for a valid reason, with a fine',
      ],
    },
  },
  {
    name: 'Pre-Trial Brief',
    slug: 'pre-trial-brief',
    category: 'memorandum',
    practiceArea: 'litigation',
    description:
      'Pre-trial brief setting out proposed stipulations, issues, witnesses, documentary evidence and the willingness to settle or undergo ADR.',
    templateJson: {
      sections: [
        ...caption(),
        select('submitting_party', 'Submitting Party', 'Party filing the brief', ['Plaintiff', 'Defendant', 'Intervenor', 'Third-party defendant']),
        textarea('settlement_position', 'Settlement / ADR', 'Willingness to settle, terms the client can accept, and openness to mediation or other ADR'),
        textarea('admitted_facts', 'Proposed Stipulations of Fact', 'Facts the party is willing to admit or proposes the other side admit'),
        textarea('issues', 'Issues to Be Tried', 'Factual and legal issues still in dispute'),
        textarea('documents', 'Documentary and Object Evidence', 'Exhibits to be offered, pre-marked, with their purpose'),
        textarea('witnesses', 'Witnesses', 'Names of witnesses, summary of testimony, and whether judicial affidavits were filed'),
        textarea('discovery', 'Discovery and Special Matters', 'Pending discovery, need for commissioners or experts, and number of trial days required', false),
      ],
      outputFormat: 'pre_trial_brief',
      authorities: [
        'Rules of Court, Rule 18 (Pre-Trial), as amended by A.M. No. 19-10-20-SC',
        'Judicial Affidavit Rule (A.M. No. 12-8-8-SC)',
      ],
      verifyChecklist: [
        'File and serve so the adverse party receives the brief at least three calendar days before the pre-trial date',
        'Witnesses and evidence not listed in the brief may be barred at trial — list all of them',
        'Ensure the party (or a representative with a special power of attorney to compromise and enter stipulations) will attend pre-trial and court-annexed mediation',
        'Confirm judicial affidavits of all witnesses have been filed within the required period',
        COUNSEL_DETAILS,
      ],
    },
  },
  {
    name: 'Request for Admission / Written Interrogatories',
    slug: 'request-for-admission-interrogatories',
    category: 'other',
    practiceArea: 'litigation',
    description:
      'Discovery request asking the adverse party to admit the genuineness of documents and the truth of facts, or to answer written interrogatories under oath.',
    templateJson: {
      sections: [
        ...caption(),
        select('discovery_mode', 'Mode of Discovery', 'Type of request', [
          'Request for Admission (Rule 26)',
          'Written Interrogatories to a Party (Rule 25)',
          'Both, in separate parts',
        ]),
        parties('requesting_party', 'Requesting Party', 'Party serving the request'),
        parties('responding_party', 'Responding Party', 'Party required to respond'),
        textarea('facts_for_admission', 'Facts / Documents to Be Admitted', 'Each matter of fact, and each document whose genuineness is to be admitted (attach copies)', false),
        textarea('interrogatories', 'Interrogatories', 'Questions to be answered under oath, numbered', false),
        textarea('litigation_purpose', 'Purpose', 'How the admissions or answers narrow the issues for trial', false),
      ],
      outputFormat: 'discovery_request',
      authorities: [
        'Rules of Court, Rule 25 (Interrogatories to Parties)',
        'Rules of Court, Rule 26 (Admission by Adverse Party)',
        'Rules of Court, Rule 29 (Refusal to Comply with Modes of Discovery)',
      ],
      verifyChecklist: [
        'Confirm the response period (matters not specifically denied under oath within the period are deemed admitted) and state it in the request',
        'Do not request admission of matters already alleged and denied in the pleadings, which courts treat as improper',
        'Check timing under Rule 18 as amended — discovery should be completed before or within the period set at pre-trial',
        'Serve the request directly on the party (not only counsel) where the rule requires, and keep proof of service',
      ],
    },
  },
  {
    name: 'Motion for Summary Judgment',
    slug: 'motion-for-summary-judgment',
    category: 'motion',
    practiceArea: 'litigation',
    description:
      'Motion asking the court to render judgment without trial because, apart from the amount of damages, there is no genuine issue as to any material fact.',
    templateJson: {
      sections: [
        ...caption(),
        select('movant_role', 'Movant', 'Party moving for summary judgment', ['Claimant (plaintiff, counterclaimant, cross-claimant)', 'Defending party']),
        textarea('undisputed_facts', 'Undisputed Material Facts', 'Each material fact with the pleading, admission, deposition or affidavit that establishes it'),
        textarea('sham_issues', 'Why the Issues Are Not Genuine', 'Explain why the defenses or denials raise no genuine factual issue'),
        textarea('supporting_affidavits', 'Supporting Affidavits and Documents', 'Affidavits, depositions and admissions relied on'),
        legalBasisField(),
        reliefField('Judgment sought, and whether a hearing on the amount of damages is needed'),
      ],
      outputFormat: 'motion',
      authorities: [
        'Rules of Court, Rule 35 (Summary Judgments), as amended by A.M. No. 19-10-20-SC',
      ],
      verifyChecklist: [
        'Confirm the motion is filed after the answer has been served (claimant) or at any time (defending party) and before the period set at pre-trial lapses',
        'Attach all supporting affidavits, depositions and admissions; affidavits must be on personal knowledge and show the affiant is competent to testify',
        'Check the current rule on the comment period and that an order granting or denying summary judgment is not appealable',
        'Distinguish summary judgment (no genuine issue) from judgment on the pleadings (answer fails to tender an issue) and use the right vehicle',
        COUNSEL_DETAILS,
      ],
    },
  },
  {
    name: 'Petition for Review under Rule 43',
    slug: 'petition-review-rule-43',
    category: 'appeal',
    practiceArea: 'litigation',
    court: 'Court of Appeals',
    description:
      'Petition to the Court of Appeals for review of a judgment, final order or resolution of a quasi-judicial agency such as the CSC, SEC, or a voluntary arbitrator.',
    templateJson: {
      sections: [
        text('court', 'Court', 'Court of Appeals (station/division if known)'),
        text('case_number', 'CA-G.R. SP No.', 'Leave blank until docketed', false),
        text('agency', 'Agency / Tribunal Below', 'Name of the quasi-judicial agency and its case number'),
        parties('petitioners', 'Petitioner(s)', 'Party appealing'),
        parties('respondents', 'Respondent(s)', 'Adverse parties (do not implead the agency unless it is a real party in interest)'),
        date('notice_date', 'Date of Notice of Judgment', 'Date petitioner received the decision, or the denial of the motion for reconsideration'),
        textarea('assailed_ruling', 'Assailed Decision / Resolution', 'Summary of the dispositive portion and the date of each ruling'),
        factsField(),
        textarea('errors_assigned', 'Errors Assigned', 'Errors of fact, law, or mixed fact and law committed by the agency'),
        reliefField(),
      ],
      outputFormat: 'petition',
      authorities: [
        'Rules of Court, Rule 43 (Appeals from the Court of Tax Appeals and Quasi-Judicial Agencies to the Court of Appeals)',
      ],
      verifyChecklist: [
        'File within 15 days from notice of the award, judgment or final order, or of the denial of a timely motion for reconsideration; only one 15-day extension may be granted on motion and payment of fees',
        'Pay full docket and lawful fees and deposit for costs within the reglementary period',
        'Attach clearly legible duplicate originals or certified true copies of the assailed ruling and material portions of the record',
        FORUM_SHOPPING,
        'Confirm Rule 43 (not Rule 65 or a special statute) is the correct mode for this agency — e.g. NLRC decisions go by Rule 65, and some agencies have their own appeal route',
        'Serve copies on the adverse party and the agency and attach proof of service',
      ],
    },
  },
  {
    name: 'Pre-Suit Demand Letter',
    slug: 'demand-letter-pre-suit',
    category: 'letter',
    practiceArea: 'litigation',
    description:
      'Formal written demand that places the debtor in delay, interrupts prescription and sets a deadline before suit or barangay conciliation.',
    templateJson: {
      sections: [
        parties('client', 'Client (Creditor/Claimant)', 'Name and address of the client the letter is sent for'),
        parties('addressee', 'Addressee (Debtor/Respondent)', 'Name and complete address of the recipient'),
        select('obligation_type', 'Nature of Obligation', 'What is being demanded', [
          'Payment of a sum of money',
          'Delivery of a thing',
          'Performance of an obligation to do',
          'Cessation of an act (cease and desist)',
          'Vacating of premises',
          'Damages',
        ]),
        factsField('Source of the obligation (contract, loan, invoice), due date and breach'),
        text('amount_or_performance', 'Amount / Performance Demanded', 'Exact amount, item or act demanded, including interest if any'),
        text('deadline', 'Compliance Period', 'Number of days from receipt to comply, e.g. "five (5) days"'),
        textarea('consequences', 'Consequences of Non-Compliance', 'Actions the client will take (civil, criminal, barangay, arbitration)'),
        select('delivery_mode', 'Mode of Delivery', 'How the letter will be served', ['Personal service with acknowledgment', 'Registered mail with return card', 'Private courier', 'E-mail (if agreed in the contract)']),
      ],
      outputFormat: 'demand_letter',
      authorities: [
        'Civil Code, Art. 1169 (delay upon judicial or extrajudicial demand)',
        'Civil Code, Art. 1155 (interruption of prescription by written extrajudicial demand)',
        'Local Government Code (R.A. No. 7160), Secs. 399–422 (Katarungang Pambarangay)',
      ],
      verifyChecklist: [
        'Confirm the contract does not require a particular form, address or period for notices and demands',
        'Keep proof of receipt — demand must be proven if delay or prescription is put in issue',
        'For unlawful detainer, align the demand with Rule 70 (demand to pay or comply AND to vacate)',
        'For B.P. Blg. 22 or estafa exposure, use a separate written notice of dishonor where applicable',
        'Avoid threats that could amount to grave coercion or unjust vexation, and do not disclose the debt to third parties',
      ],
    },
  },
  {
    name: 'Request for Arbitration / Notice of Arbitration',
    slug: 'request-for-arbitration',
    category: 'petition',
    practiceArea: 'litigation',
    description:
      'Initiating notice or request that commences domestic or international commercial arbitration under the parties\' arbitration agreement.',
    templateJson: {
      sections: [
        ...contractParties(),
        select('arbitration_type', 'Type of Arbitration', 'Governing regime', [
          'Domestic arbitration',
          'International commercial arbitration (UNCITRAL Model Law)',
          'Construction arbitration (CIAC)',
          'Institutional arbitration (PDRCI)',
          'Institutional arbitration (foreign institution, e.g. SIAC/ICC)',
          'Ad hoc arbitration',
        ]),
        textarea('arbitration_clause', 'Arbitration Agreement', 'Quote or summarize the arbitration clause: seat, rules, number of arbitrators, language'),
        factsField('Contract, performance, and the dispute that arose'),
        textarea('claims', 'Claims and Amounts', 'Each claim with the amount or relief sought'),
        textarea('arbitrator_nomination', 'Nomination of Arbitrator', 'Claimant\'s nominee or proposal on the sole arbitrator / tribunal composition', false),
        reliefField(),
      ],
      outputFormat: 'request_for_arbitration',
      authorities: [
        'Alternative Dispute Resolution Act of 2004 (R.A. No. 9285)',
        'Arbitration Law (R.A. No. 876)',
        'Special Rules of Court on Alternative Dispute Resolution (A.M. No. 07-11-08-SC)',
        'Construction Industry Arbitration Law (E.O. No. 1008), for construction disputes',
      ],
      verifyChecklist: [
        'Confirm any pre-arbitration steps in the clause (negotiation, mediation, engineer\'s decision) have been completed or are excused',
        'Check the chosen institutional rules for the filing fee, required contents and number of copies of the request',
        'Confirm the claim is arbitrable and not barred by prescription or contractual time limits',
        'If interim relief is urgent before the tribunal is constituted, evaluate a petition for interim measures under the Special ADR Rules',
        'Verify the authority of the person signing for a corporate claimant',
      ],
    },
  },
  {
    name: 'Compromise Agreement (Judicial or Mediated)',
    slug: 'compromise-agreement',
    category: 'contract',
    practiceArea: 'litigation',
    description:
      'Settlement agreement ending a pending case or mediated dispute, drafted for submission to the court for approval and judgment on the compromise.',
    templateJson: {
      sections: [
        ...caption('Court, mediation unit or barangay'),
        ...contractParties(),
        textarea('dispute_summary', 'Dispute Being Settled', 'Brief description of the claims and counterclaims covered'),
        textarea('settlement_terms', 'Settlement Terms', 'Amount, payment schedule, deliverables, and other undertakings'),
        textarea('default_clause', 'Default and Enforcement', 'Consequences of default, e.g. immediate execution or acceleration'),
        select('claims_release', 'Scope of Release', 'Extent of waiver of claims', [
          'All claims in the case only',
          'All claims arising from the transaction',
          'All claims of whatever nature up to signing',
        ]),
        textarea('costs_and_fees', 'Costs and Attorney\'s Fees', 'How costs and fees are borne', false),
        ...executionFields(),
      ],
      outputFormat: 'compromise_agreement',
      authorities: [
        'Civil Code, Arts. 2028–2046 (Compromises)',
        'Civil Code, Art. 2037 (effect of res judicata of a compromise)',
      ],
      verifyChecklist: [
        'Confirm each signatory has authority to compromise — a lawyer needs a special power of attorney (Rule 138, Sec. 23) and a corporation needs a board resolution',
        'Do not compromise matters that cannot be compromised (civil status, validity of marriage, future support, criminal liability, jurisdiction of courts) — Civil Code Art. 2035',
        'Move for court approval and a judgment based on the compromise so it becomes immediately executory',
        'If concluded in court-annexed mediation or JDR, follow the court\'s current mediation guidelines on submission to the referring judge',
        'Notarize if the agreement will be enforced outside the case or involves real property',
      ],
    },
  },
  {
    name: 'Verified Application for TRO and Writ of Preliminary Injunction',
    slug: 'application-tro-preliminary-injunction',
    category: 'motion',
    practiceArea: 'litigation',
    description:
      'Verified application for a temporary restraining order and writ of preliminary injunction to preserve the status quo pending resolution of the main case.',
    templateJson: {
      sections: [
        ...caption(),
        parties('applicants', 'Applicant(s)', 'Party seeking injunctive relief'),
        parties('respondents', 'Respondent(s)', 'Party to be enjoined'),
        select('relief_type', 'Relief Type', 'Injunctive relief requested', [
          'Preliminary prohibitory injunction',
          'Preliminary mandatory injunction',
          '72-hour ex parte TRO plus TRO and preliminary injunction',
          'TRO (20 days) and preliminary injunction',
        ]),
        textarea('clear_right', 'Clear and Unmistakable Right', 'Right in esse sought to be protected and its source'),
        textarea('violation', 'Material and Substantial Invasion', 'Acts committed or threatened that violate the right'),
        textarea('irreparable_injury', 'Urgency and Irreparable Injury', 'Why the injury cannot be compensated in damages and why relief is urgent'),
        text('bond_amount', 'Proposed Bond', 'Proposed injunction bond amount', false),
        reliefField(),
      ],
      outputFormat: 'motion',
      authorities: [
        'Rules of Court, Rule 58 (Preliminary Injunction)',
      ],
      verifyChecklist: [
        'The application must be verified and supported by affidavits showing facts entitling the applicant to the relief',
        'For a 72-hour ex parte TRO, show extreme urgency and grave injustice and irreparable injury; ensure summons and the complaint are served with notice of the summary hearing',
        'Prepare the injunction bond; the writ will not issue until the bond is approved',
        'Check statutes that bar injunctions (e.g. against national government infrastructure projects under R.A. No. 8975, or tax collection) before filing',
        FORUM_SHOPPING,
      ],
    },
  },
];
