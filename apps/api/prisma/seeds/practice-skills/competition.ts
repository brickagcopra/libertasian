/**
 * Competition & Antitrust drafting skills (PCC, DTI trade regulation).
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
  parties,
} from './fields';

const PCA = 'Philippine Competition Act (RA 10667)';
const PCA_IRR = 'Implementing Rules and Regulations of the Philippine Competition Act';

const marketFields = () => [
  textarea('relevant_market', 'Relevant Market', 'Product and geographic market definition, with substitutes considered'),
  textarea('market_shares', 'Market Shares and Competitors', 'Shares of the parties and main competitors, data sources', false),
];

export const competitionSkills: PleadingTemplateSeed[] = [
  {
    name: 'PCC Merger Notification Threshold Analysis Memo',
    slug: 'competition-merger-threshold-memo',
    category: 'opinion',
    practiceArea: 'competition',
    description:
      'Memo determining whether a merger, acquisition or joint venture must be notified to the Philippine Competition Commission and assessing substantive risk.',
    templateJson: {
      sections: [
        select('transaction_type', 'Transaction Type', 'Form of the transaction', [
          'Acquisition of shares',
          'Acquisition of assets',
          'Merger / consolidation',
          'Joint venture',
        ]),
        parties('parties', 'Parties', 'Acquirer and target groups with ultimate parent entities'),
        textarea('financials', 'Philippine Assets and Revenues', 'Gross assets in, and gross revenues from sales in, into or from the Philippines of each ultimate parent entity group and the target'),
        text('transaction_value', 'Transaction Value', 'Value of the transaction'),
        textarea('voting_interest', 'Voting Interest Acquired', 'Resulting shareholding or asset percentage'),
        ...marketFields(),
        textarea('questions', 'Questions Presented', 'Notifiability, timing, substantive concerns, gun-jumping risk'),
      ],
      outputFormat: 'legal_memorandum',
      authorities: [
        `${PCA}, Secs. 16–23 (merger review; compulsory notification under Sec. 17)`,
        PCA_IRR,
      ],
      verifyChecklist: [
        'Confirm the size-of-person and size-of-transaction thresholds currently in force; the PCC adjusts them annually',
        'Confirm the shareholding thresholds that trigger notification for share acquisitions and JVs',
        'Note that notifiable transactions may not be consummated before PCC clearance or expiry of the review period; void transactions and fines apply',
        'Check whether any temporary or sectoral exemption from compulsory notification is in force',
      ],
    },
  },
  {
    name: 'Merger Notification Form Cover Letter',
    slug: 'competition-merger-notification-cover-letter',
    category: 'letter',
    practiceArea: 'competition',
    description:
      'Cover letter transmitting a merger notification form to the PCC, summarizing the transaction and requested treatment of confidential information.',
    templateJson: {
      sections: [
        parties('notifying_parties', 'Notifying Parties', 'Parties filing and their counsel'),
        textarea('transaction_summary', 'Transaction Summary', 'Structure, rationale and expected closing'),
        textarea('overlaps', 'Horizontal and Vertical Overlaps', 'Overlapping markets, or statement of no overlap'),
        textarea('attachments', 'Attachments', 'Notification form, transaction documents, financial statements'),
        textarea('confidentiality', 'Confidentiality Request', 'Information for which confidential treatment is requested and reasons', false),
        text('contact_person', 'Contact Person', 'Counsel contact details'),
      ],
      outputFormat: 'cover_letter',
      authorities: [
        `${PCA}, Sec. 17`,
        PCA_IRR,
      ],
      verifyChecklist: [
        'Confirm the current notification form version and filing mode (electronic submission) with the PCC',
        'Compute and pay the current filing fee',
        'Have the form signed and verified by authorized officers as required',
        'Confirm whether a pre-notification consultation is advisable',
      ],
    },
  },
  {
    name: 'Request for Non-Binding Advisory Opinion (PCC)',
    slug: 'competition-advisory-opinion-request',
    category: 'regulatory_filing',
    practiceArea: 'competition',
    description:
      'Request to the PCC for guidance on whether a proposed conduct or arrangement may raise concerns under the Philippine Competition Act.',
    templateJson: {
      sections: [
        parties('requesting_party', 'Requesting Party', 'Name, business and counsel'),
        factsField('Description of the proposed conduct, agreement or practice'),
        ...marketFields(),
        textarea('questions', 'Questions for Guidance', 'Specific questions on which guidance is sought'),
        textarea('analysis', 'Requesting Party\'s Analysis', 'Pro-competitive justifications and efficiencies'),
      ],
      outputFormat: 'advisory_opinion_request',
      authorities: [
        PCA,
        PCA_IRR,
      ],
      verifyChecklist: [
        'Confirm the current PCC rules on requests for guidance or advisory opinions, including whether the matter is eligible',
        'Note that guidance is non-binding and depends on the completeness of facts disclosed',
        'Mark confidential business information and request confidential treatment',
      ],
    },
  },
  {
    name: 'Response to PCC Statement of Concerns / Show-Cause Order',
    slug: 'competition-response-statement-of-concerns',
    category: 'memorandum',
    practiceArea: 'competition',
    description:
      'Written response to a PCC Statement of Concerns in merger review, or to a show-cause order in an enforcement proceeding.',
    templateJson: {
      sections: [
        ...caption('Philippine Competition Commission'),
        select('proceeding', 'Proceeding', 'Type of proceeding', [
          'Phase 2 merger review (Statement of Concerns)',
          'Enforcement (show-cause / Statement of Objections)',
        ]),
        parties('respondent', 'Responding Party', 'Party and counsel'),
        textarea('concerns', 'Concerns Raised', 'Each concern or theory of harm identified by the PCC'),
        textarea('response', 'Response per Concern', 'Market definition, evidence, efficiencies, countervailing buyer power, entry'),
        textarea('remedies_offered', 'Remedies Offered', 'Proposed commitments, if any', false),
        legalBasisField(),
      ],
      outputFormat: 'memorandum',
      authorities: [
        `${PCA}, Secs. 14–15 and 20–22`,
        PCA_IRR,
      ],
      verifyChecklist: [
        'Calendar the response deadline in the PCC notice and any extension rules',
        'Confirm the applicable PCC procedural rules (merger procedure or rules of procedure) in force',
        'Support economic arguments with data and identify sources',
        'Request confidential treatment for sensitive data',
      ],
    },
  },
  {
    name: 'Complaint before the PCC',
    slug: 'competition-pcc-complaint',
    category: 'complaint',
    practiceArea: 'competition',
    description:
      'Verified complaint to the PCC alleging anti-competitive agreements or abuse of dominant position.',
    templateJson: {
      sections: [
        ...caption('Philippine Competition Commission'),
        parties('complainant', 'Complainant', 'Name, business, address'),
        parties('respondents', 'Respondent(s)', 'Entities alleged to have violated the Act'),
        select('violation', 'Violation Alleged', 'Prohibited conduct', [
          'Anti-competitive agreement — per se (price fixing, bid rigging) (Sec. 14(a))',
          'Anti-competitive agreement — with object or effect of restricting competition (Sec. 14(b)–(c))',
          'Abuse of dominant position (Sec. 15)',
        ]),
        ...marketFields(),
        factsField('Conduct complained of, dates, and evidence of effect on competition'),
        textarea('evidence', 'Evidence', 'Documents, witnesses and data available'),
        reliefField('Investigation, cessation of conduct, fines and other remedies'),
      ],
      outputFormat: 'complaint',
      authorities: [
        `${PCA}, Secs. 14 and 15`,
        `${PCA}, Sec. 27 (market dominant position)`,
        PCA_IRR,
      ],
      verifyChecklist: [
        'Confirm the PCC rules on the form, verification and contents of complaints',
        'Check prescription periods for administrative and criminal actions under the Act',
        'Consider whether a leniency application is more appropriate if the complainant participated',
        'Request confidentiality of the complainant\'s identity where needed',
      ],
    },
  },
  {
    name: 'Leniency Application Memo',
    slug: 'competition-leniency-application-memo',
    category: 'opinion',
    practiceArea: 'competition',
    description:
      'Internal memo assessing eligibility for and strategy in applying for leniency for participation in a cartel.',
    templateJson: {
      sections: [
        text('client', 'Client', 'Entity and relevant individuals'),
        factsField('Nature, duration and participants of the cartel conduct'),
        select('investigation_status', 'Investigation Status', 'Whether the PCC is already investigating', [
          'No known investigation',
          'Investigation suspected',
          'Investigation ongoing',
        ]),
        textarea('evidence_available', 'Evidence Available', 'Documents and witnesses the client can provide'),
        textarea('questions', 'Questions Presented', 'Eligibility, marker, immunity versus reduction, criminal exposure'),
      ],
      outputFormat: 'legal_memorandum',
      authorities: [
        `${PCA}, Sec. 35 (leniency program)`,
        `${PCA}, Sec. 14(a)`,
      ],
      verifyChecklist: [
        'Confirm the current PCC leniency rules on markers, conditions for immunity and reductions',
        'Preserve documents and stop participation in the conduct immediately',
        'Assess criminal exposure of officers and parallel exposure in other jurisdictions',
        'Keep communications privileged; limit written admissions until the strategy is settled',
      ],
    },
  },
  {
    name: 'Competition Compliance Program and Policy',
    slug: 'competition-compliance-program',
    category: 'policy',
    practiceArea: 'competition',
    description:
      'Company competition-law compliance policy covering dealings with competitors, distributors, dominance risk, trade associations and reporting.',
    templateJson: {
      sections: [
        text('company', 'Company', 'Name and business'),
        select('market_position', 'Market Position', 'Company\'s likely market position', [
          'Small player',
          'Significant player',
          'Possibly dominant',
        ]),
        textarea('risk_areas', 'Risk Areas', 'Competitor contacts, trade associations, pricing, tenders, distribution, information exchange'),
        textarea('controls', 'Controls', 'Approval workflows, training, document retention, merger screening'),
        textarea('reporting', 'Reporting and Discipline', 'Whistleblowing channel, investigation, sanctions'),
        text('compliance_officer', 'Compliance Officer', 'Designated officer or unit', false),
      ],
      outputFormat: 'compliance_policy',
      authorities: [
        `${PCA}, Secs. 14, 15 and 17`,
      ],
      verifyChecklist: [
        'Align with current PCC guidance on compliance programs and dawn raids',
        'Tailor to the company\'s actual markets and sales practices',
        'Schedule periodic training and refresh',
      ],
    },
  },
  {
    name: 'Distribution Agreement Antitrust Review Memo',
    slug: 'competition-distribution-agreement-review',
    category: 'opinion',
    practiceArea: 'competition',
    description:
      'Memo reviewing vertical restraints in a distribution or supply agreement for compliance with the Philippine Competition Act.',
    templateJson: {
      sections: [
        parties('supplier', 'Supplier', 'Name and business'),
        parties('distributor', 'Distributor', 'Name and business'),
        textarea('restraints', 'Restraints to Review', 'Exclusivity, territorial or customer restrictions, resale price provisions, non-compete, MFN'),
        ...marketFields(),
        textarea('justifications', 'Business Justifications', 'Efficiencies and pro-competitive reasons', false),
      ],
      outputFormat: 'legal_memorandum',
      authorities: [
        `${PCA}, Sec. 14(b)–(c) and Sec. 15`,
        PCA_IRR,
      ],
      verifyChecklist: [
        'Check whether either party may hold a dominant position in the relevant market',
        'Flag resale price maintenance and absolute territorial protection for heightened scrutiny',
        'Confirm the term of any non-compete is proportionate',
      ],
    },
  },
  {
    name: 'Consumer Act / Price Act Regulatory Response',
    slug: 'competition-consumer-price-act-response',
    category: 'letter',
    practiceArea: 'competition',
    description:
      'Response to a DTI or other implementing agency notice on alleged consumer-law or price-regulation violations.',
    templateJson: {
      sections: [
        text('agency', 'Agency and Office', 'DTI office, DA, DOH or other implementing agency'),
        text('notice_reference', 'Notice Reference', 'Notice number and date of receipt'),
        select('issue', 'Issue', 'Nature of the alleged violation', [
          'Price manipulation / profiteering (Price Act)',
          'Violation of price freeze or ceiling',
          'Deceptive or unfair sales practice (Consumer Act)',
          'Product labeling / standards',
          'Warranty / service complaint',
        ]),
        factsField('Facts and the company\'s account of events'),
        textarea('defenses', 'Defenses and Explanation', 'Cost justification, compliance measures, corrective actions'),
        reliefField('Dismissal, or closure upon corrective action'),
      ],
      outputFormat: 'regulatory_response',
      authorities: [
        'Consumer Act of the Philippines (RA 7394)',
        'Price Act (RA 7581), as amended by RA 10623',
      ],
      verifyChecklist: [
        'Calendar the response period stated in the notice',
        'Confirm whether a price freeze or ceiling was in effect for the area and goods on the relevant dates',
        'Confirm the implementing agency for the goods involved',
        'Preserve pricing and cost records supporting the explanation',
      ],
    },
  },
  {
    name: 'Request for Commitment Decision / Voluntary Undertaking',
    slug: 'competition-commitment-request',
    category: 'regulatory_filing',
    practiceArea: 'competition',
    description:
      'Proposal to the PCC offering commitments to address competition concerns in a merger review or enforcement case.',
    templateJson: {
      sections: [
        ...caption('Philippine Competition Commission'),
        parties('offering_party', 'Offering Party', 'Party and counsel'),
        textarea('concerns_addressed', 'Concerns Addressed', 'PCC concerns the commitments respond to'),
        select('remedy_type', 'Remedy Type', 'Nature of commitments', ['Structural (divestiture)', 'Behavioral', 'Mixed']),
        textarea('commitments', 'Proposed Commitments', 'Specific undertakings, duration, monitoring trustee and reporting'),
        textarea('without_admission', 'Reservation', 'Statement that the offer is without admission of liability', false),
      ],
      outputFormat: 'commitment_proposal',
      authorities: [
        `${PCA}, provisions on non-adversarial remedies and merger remedies`,
        PCA_IRR,
      ],
      verifyChecklist: [
        'Confirm the current PCC rules on commitments and the stage at which they may be offered',
        'Confirm whether market testing or public consultation will be required',
        'Ensure commitments are monitorable and specify a review or sunset mechanism',
      ],
    },
  },
];
