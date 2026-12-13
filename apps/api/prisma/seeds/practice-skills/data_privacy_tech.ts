/**
 * Data Privacy, Cybersecurity & TMT drafting skills (practiceArea 'data_privacy_tech').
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

const DPA = 'Data Privacy Act of 2012 (RA 10173)';

export const dataPrivacyTechSkills: PleadingTemplateSeed[] = [
  {
    name: 'Privacy Notice (Website / Mobile App)',
    slug: 'privacy-notice-website-app',
    category: 'policy',
    practiceArea: 'data_privacy_tech',
    description:
      'Public-facing notice telling users what personal data is collected, why, on what lawful basis, with whom it is shared and how to exercise their rights.',
    templateJson: {
      sections: [
        parties('controller', 'Personal Information Controller', 'Company name, address, and DPO contact details'),
        text('service_name', 'Website / App', 'Name and URL or app store listing'),
        textarea('data_collected', 'Personal Data Collected', 'Categories, including any sensitive personal information and data from cookies or SDKs'),
        textarea('purposes', 'Purposes and Lawful Basis', 'Each purpose paired with its basis (consent, contract, legal obligation, legitimate interest)'),
        textarea('sharing', 'Recipients and Transfers', 'Processors, affiliates, government, cross-border transfers'),
        text('retention', 'Retention Period', 'How long each category is kept and why'),
        select('audience', 'Audience', 'Primary users', ['General adult users', 'Includes minors', 'Business users (B2B)']),
        textarea('cookies', 'Cookies and Tracking', 'Analytics, advertising, opt-out mechanism', false),
      ],
      outputFormat: 'privacy_notice',
      authorities: [
        `${DPA}, Sec. 11 (general data privacy principles)`,
        `${DPA}, Sec. 12 (criteria for lawful processing of personal information)`,
        `${DPA}, Sec. 13 (sensitive personal information)`,
        `${DPA}, Sec. 16 (rights of the data subject)`,
        'Implementing Rules and Regulations of RA 10173 (2016)',
      ],
      verifyChecklist: [
        'Check the notice matches actual data flows (SDKs, analytics, payment processors) as confirmed by the product team.',
        'Use plain language; if minors use the service, address parental consent.',
        'Confirm the DPO contact details are current and monitored.',
        'Review current NPC advisories on consent, cookies and privacy notices.',
      ],
    },
  },
  {
    name: 'Privacy Manual',
    slug: 'privacy-manual',
    category: 'policy',
    practiceArea: 'data_privacy_tech',
    description:
      'Internal manual setting out the organization’s privacy governance, security measures, data subject request handling and breach response.',
    templateJson: {
      sections: [
        parties('organization', 'Organization', 'Name, industry, size, and whether a PIC or PIP'),
        textarea('processing_systems', 'Processing Systems', 'Inventory of systems and data categories (HR, customers, CCTV, etc.)'),
        textarea('governance', 'Governance Structure', 'DPO, compliance officers for privacy, privacy committee'),
        textarea('security_measures', 'Security Measures', 'Organizational, physical and technical controls in place'),
        textarea('dsr_process', 'Data Subject Request Process', 'Intake channel, verification, response times'),
        textarea('breach_process', 'Breach Response Team and Process', 'Team members, escalation, notification steps'),
        textarea('third_parties', 'Third-Party Processors', 'Outsourcing arrangements and controls', false),
      ],
      outputFormat: 'privacy_manual',
      authorities: [
        `${DPA}, Sec. 20 (security of personal information)`,
        `${DPA}, Sec. 21 (principle of accountability)`,
        'Implementing Rules and Regulations of RA 10173 (2016)',
        'NPC Circular No. 16-03 (Personal Data Breach Management)',
      ],
      verifyChecklist: [
        'Confirm the current NPC circulars on breach management and security measures have not been superseded.',
        'Align retention schedules with tax, labor and industry-specific record-keeping rules.',
        'Have the manual approved by management and disseminated with training records kept.',
        'Schedule periodic review (at least annually) and after any major system change.',
      ],
    },
  },
  {
    name: 'Data Sharing Agreement',
    slug: 'privacy-data-sharing-agreement',
    category: 'contract',
    practiceArea: 'data_privacy_tech',
    description:
      'Agreement between two personal information controllers governing the sharing of personal data, its purpose, safeguards and data subject rights.',
    templateJson: {
      sections: [
        ...contractParties(),
        textarea('purpose', 'Purpose of Sharing', 'Specific, lawful purpose and how it benefits data subjects or is otherwise justified'),
        textarea('data_shared', 'Personal Data Shared', 'Categories, data subjects, and sensitive information if any'),
        textarea('lawful_basis', 'Lawful Basis', 'Consent, contract, legal obligation or other Sec. 12/13 basis'),
        text('term', 'Term', 'Duration of the sharing arrangement'),
        textarea('security', 'Security and Transfer Method', 'Encryption, access controls, transfer channels'),
        textarea('onward_transfer', 'Onward Transfer and Retention', 'Restrictions on further sharing; return or deletion at end of term'),
        ...executionFields(),
      ],
      outputFormat: 'data_sharing_agreement',
      authorities: [
        `${DPA}, Sec. 12 and Sec. 13 (lawful processing)`,
        `${DPA}, Sec. 21 (accountability)`,
        'NPC Circular No. 2020-03 (Data Sharing Agreements)',
      ],
      verifyChecklist: [
        'Confirm NPC Circular 2020-03 is still current and its required DSA contents are all covered.',
        'Identify which party handles data subject requests and breach notifications.',
        'For government parties, check additional NPC rules for government agencies.',
        'Keep the DSA available for NPC inspection and notify data subjects as required.',
      ],
    },
  },
  {
    name: 'Data Processing / Outsourcing Agreement',
    slug: 'privacy-data-processing-outsourcing-agreement',
    category: 'contract',
    practiceArea: 'data_privacy_tech',
    description:
      'Contract between a controller and a processor (e.g., BPO, cloud or payroll provider) setting processing instructions and safeguards.',
    templateJson: {
      sections: [
        parties('controller', 'Personal Information Controller', 'Client entity'),
        parties('processor', 'Personal Information Processor', 'Service provider'),
        textarea('services', 'Services and Processing Activities', 'What the processor does with the data'),
        textarea('data_categories', 'Data and Data Subjects', 'Categories processed'),
        textarea('sub_processing', 'Sub-Processing', 'Whether sub-processors are allowed and on what conditions'),
        textarea('security_obligations', 'Security Obligations', 'Controls, audit rights, certifications'),
        text('breach_notice_period', 'Processor Breach Notice Period', 'Time within which the processor must alert the controller'),
        ...executionFields(),
      ],
      outputFormat: 'data_processing_agreement',
      authorities: [
        `${DPA}, Sec. 14 (subcontract of personal information)`,
        `${DPA}, Sec. 20 (security of personal information)`,
        'Implementing Rules and Regulations of RA 10173 (2016), provisions on outsourcing and subcontracting',
      ],
      verifyChecklist: [
        'Check the IRR’s required contents for outsourcing agreements are all present.',
        'Set a processor breach notice period short enough for the controller to meet the NPC 72-hour notification window.',
        'If the processor is abroad, address cross-border transfer and accountability.',
        'Confirm return or deletion of data at termination with a certificate of destruction.',
      ],
    },
  },
  {
    name: 'Personal Data Breach Notification (NPC and Data Subjects)',
    slug: 'privacy-breach-notification-npc',
    category: 'regulatory_filing',
    practiceArea: 'data_privacy_tech',
    court: 'National Privacy Commission',
    description:
      'Notification of a personal data breach to the NPC with a companion notice to affected data subjects describing the incident and mitigation.',
    templateJson: {
      sections: [
        parties('controller', 'Personal Information Controller', 'Name, DPO and contact details'),
        date('discovery_date', 'Date of Discovery', 'When the PIC learned of or reasonably believed a breach occurred'),
        select('breach_type', 'Nature of Breach', 'Type of breach', ['Confidentiality breach (unauthorized disclosure / access)', 'Integrity breach (alteration)', 'Availability breach (loss / destruction / ransomware)', 'Combination']),
        textarea('incident', 'Description of Incident', 'How it happened, systems affected, timeline'),
        textarea('data_affected', 'Personal Data and Data Subjects Affected', 'Categories, sensitive data involved, approximate number of individuals'),
        textarea('measures', 'Measures Taken', 'Containment, remediation, steps to reduce harm'),
        textarea('assistance', 'Assistance to Data Subjects', 'Hotline, credit monitoring, password resets'),
        textarea('delay_reason', 'Reason for Any Delay', 'If notification is beyond 72 hours, explain', false),
      ],
      outputFormat: 'breach_notification',
      authorities: [
        `${DPA}, Sec. 20(f) (notification of security breach)`,
        'NPC Circular No. 16-03 (Personal Data Breach Management)',
      ],
      verifyChecklist: [
        'Notify the NPC within 72 hours from knowledge or reasonable belief of the breach; confirm current NPC breach-management circular has not changed the period or content requirements.',
        'File through the NPC’s current breach notification channel (online portal) and keep the reference number.',
        'Assess whether notification is mandatory (sensitive data / data enabling identity fraud and real risk of serious harm).',
        'Notify affected data subjects within the period required; prepare a public notice if individual notice is impracticable.',
        'Keep a breach report for the annual security incident report.',
      ],
    },
  },
  {
    name: 'Privacy Impact Assessment Report',
    slug: 'privacy-impact-assessment-report',
    category: 'policy',
    practiceArea: 'data_privacy_tech',
    description:
      'Structured assessment of a processing system or project identifying privacy risks and the controls needed to bring them to an acceptable level.',
    templateJson: {
      sections: [
        text('project_name', 'Project / System', 'Name of the processing system or initiative'),
        textarea('description', 'Description of Processing', 'Data flow from collection to disposal'),
        textarea('stakeholders', 'Stakeholders Consulted', 'Business owners, IT, DPO, vendors'),
        textarea('risks', 'Identified Risks', 'Threats and vulnerabilities, with likelihood and impact'),
        textarea('controls', 'Existing and Recommended Controls', 'Mitigations for each risk'),
        select('residual_risk', 'Residual Risk Rating', 'After controls', ['Low', 'Medium', 'High', 'Very high — consult NPC / reconsider']),
      ],
      outputFormat: 'privacy_impact_assessment',
      authorities: [
        `${DPA}, Sec. 11 (general data privacy principles)`,
        `${DPA}, Sec. 20 (security of personal information)`,
        'Implementing Rules and Regulations of RA 10173 (2016)',
      ],
      verifyChecklist: [
        'Confirm the current NPC issuance or advisory on PIA methodology and use its risk matrix if prescribed.',
        'Have the DPO sign off and record management acceptance of residual risk.',
        'Revisit the PIA when the system or vendors change.',
      ],
    },
  },
  {
    name: 'DPO Appointment and NPC Registration Memo',
    slug: 'privacy-dpo-appointment-npc-registration-memo',
    category: 'opinion',
    practiceArea: 'data_privacy_tech',
    description:
      'Advisory memo on whether the organization must register with the NPC, how to designate a DPO, and the documents to prepare.',
    templateJson: {
      sections: [
        parties('organization', 'Organization', 'Name, industry, number of employees'),
        text('records_volume', 'Number of Data Subjects / Records', 'Approximate count of individuals whose data is processed'),
        select('sensitive_processing', 'Processes Sensitive Personal Information?', 'Whether sensitive data is involved', ['Yes, regularly', 'Occasionally', 'No']),
        textarea('processing_systems', 'Processing Systems', 'Systems to be registered'),
        text('proposed_dpo', 'Proposed DPO', 'Name, position, independence considerations'),
        textarea('questions', 'Specific Questions', 'Issues management wants answered', false),
      ],
      outputFormat: 'advisory_memo',
      authorities: [
        `${DPA}, Sec. 21 (accountability; designation of responsible individuals)`,
        'Implementing Rules and Regulations of RA 10173 (2016)',
      ],
      verifyChecklist: [
        'Confirm the current NPC circular on registration (thresholds, deadlines, and renewal) — earlier circulars have been replaced.',
        'Confirm the current NPC advisory on DPO designation, qualifications and conflict of interest.',
        'Register and update through the NPC’s current online registration system.',
        'Issue a board resolution or written designation of the DPO.',
      ],
    },
  },
  {
    name: 'Response to Data Subject Access / Erasure Request',
    slug: 'privacy-data-subject-request-response',
    category: 'letter',
    practiceArea: 'data_privacy_tech',
    description:
      'Reply to a data subject exercising rights of access, correction, erasure, objection or portability, granting or explaining the limits of the request.',
    templateJson: {
      sections: [
        parties('data_subject', 'Data Subject', 'Requester name and contact'),
        date('request_date', 'Date of Request', 'When the request was received'),
        select('right_invoked', 'Right Invoked', 'Right exercised', ['Access', 'Rectification', 'Erasure or blocking', 'Objection', 'Data portability', 'Multiple']),
        textarea('verification', 'Identity Verification', 'How identity was confirmed'),
        select('decision', 'Decision', 'Outcome of the request', ['Granted in full', 'Granted in part', 'Denied']),
        textarea('reasons', 'Reasons and Exceptions', 'Legal obligations, retention requirements or other grounds for any denial'),
        textarea('enclosures', 'Information Provided', 'Data copies or summaries enclosed', false),
      ],
      outputFormat: 'dsr_response',
      authorities: [
        `${DPA}, Sec. 16 (rights of the data subject)`,
        `${DPA}, Sec. 18 (right to data portability)`,
        `${DPA}, Sec. 19 (non-applicability)`,
      ],
      verifyChecklist: [
        'Respond within the period set in the privacy manual and any current NPC guidance.',
        'Do not disclose other individuals’ personal data in the response.',
        'Log the request and response for accountability records.',
        'Inform the data subject of the right to complain to the NPC if the request is denied.',
      ],
    },
  },
  {
    name: 'Complaint before the National Privacy Commission',
    slug: 'privacy-npc-complaint',
    category: 'complaint',
    practiceArea: 'data_privacy_tech',
    court: 'National Privacy Commission',
    description:
      'Verified complaint by a data subject against a controller or processor for privacy violations, seeking orders and damages from the NPC.',
    templateJson: {
      sections: [
        ...caption('National Privacy Commission'),
        parties('complainant', 'Complainant', 'Data subject'),
        parties('respondent', 'Respondent', 'Controller or processor'),
        textarea('prior_request', 'Prior Request to Respondent', 'Proof that the complainant first raised the matter with the respondent and the result'),
        factsField(),
        select('violation', 'Violation Alleged', 'Principal violation', ['Unauthorized processing', 'Processing for unauthorized purposes', 'Unauthorized disclosure', 'Denial of data subject rights', 'Failure to secure personal data', 'Concealment of breach']),
        reliefField('E.g., order to cease processing, damages, recommendation for prosecution'),
        legalBasisField(),
      ],
      outputFormat: 'complaint',
      authorities: [
        `${DPA}, Sec. 7 (functions of the NPC)`,
        `${DPA}, Sec. 16 (rights of the data subject)`,
        `${DPA}, Chapter VIII (penalties)`,
      ],
      verifyChecklist: [
        'Confirm the current NPC Rules of Procedure, including exhaustion (prior written notice to respondent) and the filing period.',
        'Complaint must be verified and include the certification against forum shopping if required by the current rules.',
        'File via the NPC’s current complaint channel and attach supporting evidence.',
        'Evaluate parallel criminal complaint before the prosecutor and avoid inconsistent positions.',
      ],
    },
  },
  {
    name: 'Answer / Comment to NPC Complaint',
    slug: 'privacy-npc-complaint-answer',
    category: 'answer',
    practiceArea: 'data_privacy_tech',
    court: 'National Privacy Commission',
    description:
      'Respondent controller’s answer to a privacy complaint, presenting lawful basis, security measures and defenses.',
    templateJson: {
      sections: [
        ...caption('National Privacy Commission'),
        parties('respondent', 'Respondent', 'Organization answering'),
        parties('complainant', 'Complainant', 'Data subject'),
        date('order_received', 'Date Order to Answer Received', 'For computing the reglementary period'),
        textarea('admissions_denials', 'Admissions and Denials', 'Allegations admitted and specifically denied'),
        textarea('defenses', 'Defenses', 'Lawful basis, consent records, security measures, lack of prior request, prescription'),
        textarea('evidence', 'Evidence', 'Policies, logs, consent forms, affidavits'),
        reliefField('E.g., dismissal of the complaint'),
      ],
      outputFormat: 'answer',
      authorities: [
        `${DPA}, Sec. 12 and Sec. 13 (lawful processing)`,
        `${DPA}, Sec. 20 (security measures)`,
      ],
      verifyChecklist: [
        'Compute the answer deadline under the current NPC Rules of Procedure.',
        'Verify the answer and attach secretary’s certificate authorizing the signatory.',
        'Avoid disclosing more personal data than necessary in the pleading.',
        'Consider whether mediation is available or required under current NPC rules.',
      ],
    },
  },
  {
    name: 'Cross-Border Data Transfer Memo',
    slug: 'privacy-cross-border-transfer-memo',
    category: 'opinion',
    practiceArea: 'data_privacy_tech',
    description:
      'Advisory memo on transferring personal data outside the Philippines, covering accountability, contractual safeguards and foreign-law interplay.',
    templateJson: {
      sections: [
        parties('transferor', 'Transferor', 'Philippine controller'),
        text('recipient_jurisdiction', 'Recipient and Jurisdiction', 'Recipient entity and destination country'),
        textarea('data_flows', 'Data Flows', 'What data, how often, for what purpose'),
        select('mechanism', 'Proposed Safeguard', 'Mechanism under consideration', ['Contractual clauses', 'Intra-group binding rules', 'Consent', 'ASEAN / regional model clauses', 'Undecided']),
        textarea('foreign_law', 'Foreign-Law Considerations', 'Data localization or GDPR obligations at destination', false),
      ],
      outputFormat: 'advisory_memo',
      authorities: [
        `${DPA}, Sec. 21 (principle of accountability)`,
        `${DPA}, Sec. 6 (extraterritorial application)`,
      ],
      verifyChecklist: [
        'Check current NPC issuances on cross-border transfers and model contractual clauses.',
        'Check sector rules (BSP, Insurance Commission, health) that may restrict offshoring.',
        'Ensure the privacy notice discloses the transfer.',
      ],
    },
  },
  {
    name: 'Terms of Use / SaaS Subscription Agreement',
    slug: 'tech-terms-of-use-saas-agreement',
    category: 'contract',
    practiceArea: 'data_privacy_tech',
    description:
      'Online terms or B2B SaaS agreement covering subscription, acceptable use, IP, data, liability limits and dispute resolution.',
    templateJson: {
      sections: [
        parties('provider', 'Provider', 'Company offering the service'),
        text('service', 'Service', 'Name and short description'),
        select('model', 'Contract Model', 'Who the customer is', ['Consumer click-wrap terms', 'B2B SaaS master agreement', 'Freemium with paid tiers']),
        textarea('fees', 'Fees and Billing', 'Plans, renewals, refunds, taxes'),
        textarea('acceptable_use', 'Acceptable Use', 'Prohibited conduct'),
        textarea('data_terms', 'Customer Data and Privacy', 'Ownership, processing role, link to DPA'),
        textarea('liability', 'Warranties and Limitation of Liability', 'Disclaimers, caps, exclusions'),
        text('disputes', 'Governing Law and Disputes', 'Philippine law; courts or arbitration'),
      ],
      outputFormat: 'terms_of_service',
      authorities: [
        'Electronic Commerce Act (RA 8792)',
        'Internet Transactions Act of 2023 (RA 11967)',
        'Consumer Act of the Philippines (RA 7394)',
        'Civil Code, Art. 1306 (freedom to stipulate)',
      ],
      verifyChecklist: [
        'Consumer terms are contracts of adhesion and construed against the drafter; keep limitation clauses conspicuous and reasonable.',
        'Check the RA 11967 IRR for disclosures required of online merchants and platforms.',
        'Confirm VAT and withholding treatment of digital services under current tax rules.',
        'Use an acceptance mechanism that records assent (click-wrap with timestamp).',
      ],
    },
  },
  {
    name: 'Cybercrime Complaint-Affidavit',
    slug: 'tech-cybercrime-complaint-affidavit',
    category: 'affidavit',
    practiceArea: 'data_privacy_tech',
    description:
      'Sworn complaint for cybercrime offenses such as illegal access, computer-related fraud, identity theft or cyber libel, for filing with the prosecutor.',
    templateJson: {
      sections: [
        ...affiantFields(),
        parties('respondents', 'Respondent(s)', 'Known names, usernames, accounts, phone numbers, or "John Doe"'),
        select('offense', 'Offense', 'Principal offense under RA 10175', ['Illegal access', 'Illegal interception', 'Data interference / system interference', 'Computer-related fraud', 'Computer-related identity theft', 'Cyber libel', 'Other content-related offense']),
        factsField('Chronological narration with dates, platforms, URLs and amounts lost'),
        textarea('electronic_evidence', 'Electronic Evidence', 'Screenshots, logs, transaction records, with how they were obtained and preserved'),
        text('filing_office', 'Filing Office', 'E.g., Office of the City Prosecutor, DOJ Office of Cybercrime, after NBI-CCD / PNP-ACG referral'),
      ],
      outputFormat: 'complaint_affidavit',
      authorities: [
        'Cybercrime Prevention Act of 2012 (RA 10175), Sec. 4 (cybercrime offenses)',
        'Cybercrime Prevention Act of 2012 (RA 10175), Sec. 6 (crimes under the RPC committed through ICT)',
        'Rules on Electronic Evidence (A.M. No. 01-7-01-SC)',
        'Rule on Cybercrime Warrants (A.M. No. 17-11-03-SC)',
      ],
      verifyChecklist: [
        'Subscribe and swear before a prosecutor or notary; attach certification of non-forum shopping if required.',
        'Authenticate electronic evidence per the Rules on Electronic Evidence (affidavit of the person who captured it).',
        'Request preservation of traffic and subscriber data from service providers promptly.',
        'Check the prescriptive period for the offense, especially cyber libel.',
        'Comply with the current DOJ rules on preliminary investigation and case build-up.',
      ],
    },
  },
  {
    name: 'SIM Registration Act Compliance Memo',
    slug: 'tech-sim-registration-compliance-memo',
    category: 'opinion',
    practiceArea: 'data_privacy_tech',
    description:
      'Advisory memo on SIM registration obligations for telcos, resellers or businesses issuing SIMs, including data protection and disclosure rules.',
    templateJson: {
      sections: [
        parties('client', 'Client', 'Entity and its role (PTE, reseller, enterprise SIM holder)'),
        select('client_role', 'Client Role', 'Role in the SIM ecosystem', ['Public telecommunications entity', 'Authorized SIM seller / reseller', 'Corporate end-user with employee SIMs', 'Law enforcement request recipient']),
        textarea('current_practice', 'Current Practice', 'How SIMs are sold, registered and stored'),
        textarea('issues', 'Questions to Address', 'E.g., disclosure requests, retention, deactivation'),
        legalBasisField(),
      ],
      outputFormat: 'compliance_memo',
      authorities: [
        'SIM Registration Act (RA 11934)',
        DPA,
      ],
      verifyChecklist: [
        'Confirm the current NTC IRR and memorandum circulars implementing RA 11934.',
        'Check rules on confidentiality of registration data and the court-order / subpoena threshold for disclosure.',
        'Confirm deadlines and penalties applicable to the client’s role.',
      ],
    },
  },
  {
    name: 'Telecom / Media Regulatory Memo',
    slug: 'tech-telecom-media-regulatory-memo',
    category: 'opinion',
    practiceArea: 'data_privacy_tech',
    description:
      'Advisory memo on licensing, foreign ownership and NTC regulatory requirements for a telecom, ISP, broadcast or digital media venture.',
    templateJson: {
      sections: [
        parties('client', 'Client', 'Entity and ownership structure'),
        select('business', 'Business Line', 'Activity under review', ['Telecommunications / network operator', 'Internet service / value-added service', 'Broadcast (radio / TV)', 'Cable / satellite', 'Digital media / streaming', 'Data center / cloud']),
        textarea('foreign_ownership', 'Ownership and Foreign Equity', 'Shareholdings and nationalities'),
        textarea('proposed_activity', 'Proposed Activity', 'Services, spectrum use, infrastructure'),
        textarea('questions', 'Questions to Address', 'Licensing, franchise, ownership caps, approvals'),
      ],
      outputFormat: 'regulatory_memo',
      authorities: [
        'Public Service Act (CA 146), as amended by RA 11659',
        'Public Telecommunications Policy Act (RA 7925)',
        '1987 Constitution, Art. XVI, Sec. 11 (mass media ownership)',
        'Foreign Investments Act (RA 7042), as amended',
      ],
      verifyChecklist: [
        'Check the current Foreign Investment Negative List and the RA 11659 IRR on critical infrastructure and reciprocity.',
        'Confirm whether a congressional franchise is required for the activity.',
        'Confirm current NTC memorandum circulars on registration of VAS / ISPs and spectrum.',
        'Mass media remains reserved to Filipinos; check where digital media activities fall.',
      ],
    },
  },
];
