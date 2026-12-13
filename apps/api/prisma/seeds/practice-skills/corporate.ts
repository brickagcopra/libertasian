/**
 * Corporate & Commercial (M&A) drafting skills.
 */
import type { PleadingTemplateSeed } from '../pleading-templates';
import {
  text,
  textarea,
  select,
  date,
  parties,
  factsField,
  contractParties,
  executionFields,
} from './fields';

const corporationField = () =>
  text('corporation_name', 'Corporation', 'Registered corporate name and SEC registration number');

const NOTARIAL = 'Have the instrument notarized in compliance with the 2004 Rules on Notarial Practice (competent evidence of identity, notarial register entry)';

export const corporateSkills: PleadingTemplateSeed[] = [
  {
    name: 'Articles of Incorporation (Stock Corporation)',
    slug: 'corporate-articles-of-incorporation-stock',
    category: 'corporate_document',
    practiceArea: 'corporate',
    description:
      'Articles of Incorporation for a domestic stock corporation under the Revised Corporation Code, including the One Person Corporation variant.',
    templateJson: {
      sections: [
        select('corporation_type', 'Corporation Type', 'Ordinary stock corporation or One Person Corporation (OPC)', [
          'Ordinary stock corporation',
          'One Person Corporation',
        ]),
        text('corporate_name', 'Proposed Corporate Name', 'Name as verified/reserved with the SEC (OPC names must end with "OPC")'),
        textarea('primary_purpose', 'Primary and Secondary Purposes', 'Business purposes; state the primary purpose first'),
        text('principal_office', 'Principal Office', 'Specific address in the Philippines (city/municipality and province at minimum)'),
        textarea('capital_structure', 'Capital Structure', 'Authorized capital stock, number and par value of shares, classes and their preferences or restrictions'),
        parties('incorporators', 'Incorporators / Single Stockholder', 'Name, nationality, residence, and shares subscribed and paid for each; for an OPC include nominee and alternate nominee'),
        parties('directors', 'Directors', 'Names, nationalities and residences of the initial directors (OPC: the single stockholder is sole director)', false),
        textarea('treasurer', 'Treasurer-in-Trust', 'Name of the treasurer elected to act until the officers are elected (OPC: self-appointed treasurer or the appointed treasurer)', false),
        select('term', 'Corporate Term', 'The Revised Corporation Code grants perpetual existence unless the articles provide otherwise', [
          'Perpetual',
          'Fixed term (specify in purposes/notes)',
        ]),
        textarea('special_provisions', 'Special Provisions', 'Pre-emptive rights denial, transfer restrictions, foreign-equity caps, close-corporation features', false),
      ],
      outputFormat: 'articles_of_incorporation',
      authorities: [
        'Revised Corporation Code (RA 11232), Title II (incorporation and organization; contents and form of the articles)',
        'Revised Corporation Code (RA 11232), Secs. 115–132 (One Person Corporations)',
        'Foreign Investments Act (RA 7042), as amended by RA 11647',
      ],
      verifyChecklist: [
        'Verify and reserve the corporate name through the SEC online name verification and registration system before filing',
        'Confirm minimum capital and paid-up requirements for the specific industry (e.g., foreign-owned domestic market enterprises, regulated industries)',
        'File through the SEC electronic registration platform and pay filing fees computed on authorized capital stock',
        'For OPCs, confirm nominee and alternate nominee written consents are attached',
        'Check nationality limits for the stated purposes against the Constitution and the current Foreign Investment Negative List',
      ],
    },
  },
  {
    name: 'By-Laws (Stock Corporation)',
    slug: 'corporate-by-laws-stock',
    category: 'corporate_document',
    practiceArea: 'corporate',
    description:
      'By-laws governing meetings, directors, officers, shares and internal procedures of a stock corporation.',
    templateJson: {
      sections: [
        corporationField(),
        textarea('stockholder_meetings', 'Stockholders\' Meetings', 'Date of the annual meeting, notice mechanics, quorum, proxies, remote participation and voting in absentia'),
        textarea('board_provisions', 'Board of Directors', 'Number, qualifications, term, quorum, meetings, committees, compensation'),
        textarea('officers', 'Officers', 'Officers to be elected (president, treasurer, corporate secretary, compliance officer), duties and terms'),
        textarea('share_provisions', 'Shares and Transfers', 'Certificates, transfer procedure, lost certificates, rights of first refusal', false),
        select('fiscal_year', 'Fiscal Year', 'Accounting period of the corporation', ['Calendar year', 'Fiscal year (specify)']),
        textarea('other_provisions', 'Other Provisions', 'Dividend policy, seal, amendments, indemnification', false),
      ],
      outputFormat: 'by_laws',
      authorities: [
        'Revised Corporation Code (RA 11232), Secs. 45–47 (adoption, contents and amendment of by-laws)',
        'Revised Corporation Code (RA 11232), Sec. 57 (remote voting and voting in absentia)',
      ],
      verifyChecklist: [
        'Confirm the by-laws do not conflict with the articles or the Revised Corporation Code',
        'Check industry regulator certification requirements (e.g., banks, insurers, pre-need) before SEC filing',
        'Confirm compliance with current SEC rules on remote participation if remote meetings are authorized',
        'Ensure adoption is by the required stockholder vote and signed accordingly',
      ],
    },
  },
  {
    name: 'Board Resolution',
    slug: 'corporate-board-resolution',
    category: 'corporate_document',
    practiceArea: 'corporate',
    description:
      'Resolution of the board of directors approving a corporate act, with whereas clauses and operative resolutions.',
    templateJson: {
      sections: [
        corporationField(),
        date('meeting_date', 'Meeting Date', 'Date the board meeting was held'),
        select('meeting_mode', 'Meeting Mode', 'How the meeting was conducted', [
          'In person',
          'Remote communication (videoconference/teleconference)',
          'Hybrid',
        ]),
        textarea('background', 'Background / Whereas Clauses', 'Facts and reasons supporting the corporate act'),
        textarea('resolutions', 'Operative Resolutions', 'Specific acts approved, amounts, counterparties and limits'),
        parties('authorized_signatories', 'Authorized Signatories', 'Officers authorized to sign and implement, with positions'),
        text('quorum_vote', 'Quorum and Vote', 'Directors present and the vote obtained', false),
      ],
      outputFormat: 'board_resolution',
      authorities: [
        'Revised Corporation Code (RA 11232), Sec. 22 (board exercises corporate powers)',
        'Revised Corporation Code (RA 11232), Sec. 52 (meetings of directors; remote participation)',
      ],
      verifyChecklist: [
        'Confirm quorum and voting requirements under the by-laws and whether stockholder approval is also needed (e.g., sale of all or substantially all assets)',
        'Check for interested-director transactions and abstentions',
        'Confirm the board minutes reflect the resolution consistently',
        'Verify signatory authority limits for banks or counterparties requiring specific wording',
      ],
    },
  },
  {
    name: 'Secretary\'s Certificate',
    slug: 'corporate-secretarys-certificate',
    category: 'corporate_document',
    practiceArea: 'corporate',
    description:
      'Sworn certificate of the corporate secretary attesting to board or stockholder resolutions and incumbency of officers.',
    templateJson: {
      sections: [
        corporationField(),
        text('secretary_name', 'Corporate Secretary', 'Full name, citizenship and address of the corporate secretary'),
        date('meeting_date', 'Date of Meeting', 'Date the resolution was adopted'),
        textarea('resolution_text', 'Resolution Certified', 'Exact text of the resolution as recorded in the minutes'),
        textarea('incumbency', 'Incumbency of Officers', 'Names, positions and specimen signature references of signatories', false),
        text('purpose', 'Purpose of Certificate', 'Where the certificate will be presented (bank, BIR, court, counterparty)', false),
        ...executionFields(),
      ],
      outputFormat: 'secretarys_certificate',
      authorities: [
        'Revised Corporation Code (RA 11232), Sec. 24 (corporate secretary)',
        '2004 Rules on Notarial Practice (A.M. No. 02-8-13-SC)',
      ],
      verifyChecklist: [
        'Confirm the resolution text matches the approved minutes verbatim',
        'Confirm the secretary is a Filipino citizen and resident as required',
        NOTARIAL,
        'Check if the recipient requires apostille or consular formalities for use abroad',
      ],
    },
  },
  {
    name: 'Notice and Agenda of Stockholders\' Meeting',
    slug: 'corporate-notice-agenda-stockholders-meeting',
    category: 'corporate_document',
    practiceArea: 'corporate',
    description:
      'Notice of an annual or special stockholders\' meeting with agenda, record date, proxy and remote-participation instructions.',
    templateJson: {
      sections: [
        corporationField(),
        select('meeting_type', 'Meeting Type', 'Type of meeting', ['Annual meeting', 'Special meeting']),
        date('meeting_date', 'Meeting Date', 'Scheduled date of the meeting'),
        text('venue_and_time', 'Venue and Time', 'Physical venue and/or online platform, and time'),
        date('record_date', 'Record Date', 'Date for determining stockholders entitled to notice and vote', false),
        textarea('agenda', 'Agenda Items', 'Items for approval (e.g., minutes, annual report, election of directors, amendments, appointment of auditor)'),
        textarea('remote_participation', 'Remote Participation / Voting in Absentia', 'Registration, authentication, voting procedure and deadlines for remote attendees', false),
        textarea('proxy_instructions', 'Proxy Instructions', 'Deadline and validation of proxies', false),
      ],
      outputFormat: 'notice_of_meeting',
      authorities: [
        'Revised Corporation Code (RA 11232), Secs. 49–50 (regular and special meetings; notice)',
        'Revised Corporation Code (RA 11232), Sec. 57 (voting through remote communication or in absentia)',
      ],
      verifyChecklist: [
        'Confirm the statutory and by-law notice periods and the mode of sending notice (including electronic notice)',
        'Confirm compliance with current SEC rules on remote participation and voting in absentia',
        'For listed or public companies, check additional SRC/SEC information statement and PSE disclosure requirements',
        'Confirm agenda items requiring two-thirds vote are flagged (e.g., amendments, merger, sale of substantially all assets)',
      ],
    },
  },
  {
    name: 'Minutes of Meeting (Board or Stockholders)',
    slug: 'corporate-minutes-of-meeting',
    category: 'corporate_document',
    practiceArea: 'corporate',
    description:
      'Minutes recording attendance, quorum, deliberations and resolutions of a board or stockholders\' meeting.',
    templateJson: {
      sections: [
        corporationField(),
        select('body', 'Meeting Body', 'Which body met', ['Board of Directors', 'Stockholders', 'Board committee']),
        date('meeting_date', 'Meeting Date', 'Date of the meeting'),
        parties('attendees', 'Attendees', 'Directors/stockholders present (in person or remote), shares represented, and others present'),
        textarea('proceedings', 'Proceedings', 'Call to order, proof of notice, quorum, discussion on each agenda item, questions raised'),
        textarea('resolutions_adopted', 'Resolutions Adopted', 'Resolutions and votes for, against and abstaining'),
        text('presiding_officer', 'Presiding Officer and Secretary', 'Chair and recording secretary'),
      ],
      outputFormat: 'minutes_of_meeting',
      authorities: [
        'Revised Corporation Code (RA 11232), Sec. 49 (contents of minutes of stockholders\' meetings)',
        'Revised Corporation Code (RA 11232), Sec. 73 (books to be kept)',
      ],
      verifyChecklist: [
        'Confirm the minutes record the matters required by Sec. 49 for stockholders\' meetings',
        'For remote meetings, retain recordings and record the identity verification process',
        'Confirm results of elections and changes are reported to the SEC through the required report (e.g., GIS) within the deadline',
      ],
    },
  },
  {
    name: 'Shareholders\' Agreement',
    slug: 'corporate-shareholders-agreement',
    category: 'contract',
    practiceArea: 'corporate',
    description:
      'Agreement among shareholders on governance, board seats, transfer restrictions, deadlock and exit.',
    templateJson: {
      sections: [
        corporationField(),
        parties('shareholders', 'Shareholders', 'Each shareholder with nationality and shareholding percentage'),
        textarea('governance', 'Governance', 'Board composition and nomination rights, reserved matters, quorum and supermajority items'),
        textarea('transfer_restrictions', 'Transfer Restrictions', 'Lock-up, right of first refusal, tag-along, drag-along, permitted transfers'),
        textarea('funding', 'Funding and Dividends', 'Capital calls, pre-emptive rights, dividend policy', false),
        textarea('deadlock_exit', 'Deadlock and Exit', 'Deadlock resolution, buy-sell mechanics, put/call options, IPO'),
        select('dispute_resolution', 'Dispute Resolution', 'Forum for disputes', [
          'PDRCI arbitration (Manila)',
          'SIAC arbitration (Singapore)',
          'ICC arbitration',
          'Philippine courts',
        ]),
        textarea('nationality_controls', 'Nationality Controls', 'Foreign ownership limits that transfers must respect', false),
      ],
      outputFormat: 'shareholders_agreement',
      authorities: [
        'Revised Corporation Code (RA 11232), provisions on close corporations and restrictions on share transfers',
        'Civil Code, Art. 1306 (freedom to stipulate)',
        'Alternative Dispute Resolution Act (RA 9285)',
        'Anti-Dummy Law (CA 108), as amended',
      ],
      verifyChecklist: [
        'Confirm transfer restrictions that must bind the corporation and third parties are also reflected in the articles/by-laws and stock certificates',
        'Check that foreign shareholder board and management rights do not breach the Anti-Dummy Law in nationalized activities',
        'Confirm reserved-matter thresholds do not conflict with mandatory statutory votes',
        'Confirm documentary stamp tax implications of any share issuance or transfer contemplated',
      ],
    },
  },
  {
    name: 'Deed of Assignment of Shares',
    slug: 'corporate-deed-of-assignment-of-shares',
    category: 'contract',
    practiceArea: 'corporate',
    description:
      'Deed transferring shares of stock of a domestic corporation from assignor to assignee for a stated consideration.',
    templateJson: {
      sections: [
        ...contractParties(),
        corporationField(),
        textarea('shares', 'Shares Assigned', 'Number, class, par value, certificate numbers, and whether fully paid'),
        text('consideration', 'Consideration', 'Price in pesos and mode of payment'),
        select('shares_listed', 'Listing Status', 'Determines the applicable tax treatment', [
          'Not listed / not traded on the stock exchange',
          'Listed and traded through the stock exchange',
        ]),
        textarea('warranties', 'Warranties', 'Title, no liens, authority, corporate approvals', false),
        ...executionFields(),
      ],
      outputFormat: 'deed_of_assignment',
      authorities: [
        'Revised Corporation Code (RA 11232), Sec. 63 (certificate of stock and transfer of shares)',
        'National Internal Revenue Code, Sec. 24(C) and Sec. 27(D)(2) (capital gains tax on unlisted shares)',
        'National Internal Revenue Code, Sec. 175 (documentary stamp tax on transfers of shares)',
      ],
      verifyChecklist: [
        'File the capital gains tax and documentary stamp tax returns and pay within the BIR deadlines counted from the date of the deed',
        'Obtain the BIR Certificate Authorizing Registration (eCAR) before recording the transfer in the stock and transfer book',
        'Support the fair market value of unlisted shares with the latest audited financial statements as the BIR requires',
        'Check pre-emptive rights, rights of first refusal and foreign-equity limits before closing',
        NOTARIAL,
      ],
    },
  },
  {
    name: 'Share Purchase Agreement (M&A)',
    slug: 'corporate-share-purchase-agreement',
    category: 'contract',
    practiceArea: 'corporate',
    description:
      'Agreement for the acquisition of shares of a target company with conditions precedent, warranties, indemnities and closing mechanics.',
    templateJson: {
      sections: [
        parties('sellers', 'Sellers', 'Selling shareholders with shareholdings'),
        parties('buyer', 'Buyer', 'Acquirer name, nationality/state of incorporation, address'),
        text('target', 'Target Company', 'Target name, SEC number and business'),
        textarea('price_mechanism', 'Purchase Price and Adjustments', 'Price, locked-box or completion accounts, escrow, earn-out'),
        textarea('conditions_precedent', 'Conditions Precedent', 'PCC clearance, regulatory consents, third-party consents, no material adverse change'),
        textarea('warranties_indemnities', 'Warranties and Indemnities', 'Key warranties, disclosure letter, caps, baskets, survival periods, tax indemnity'),
        textarea('covenants', 'Pre-Closing Covenants', 'Conduct of business between signing and closing', false),
        select('governing_law', 'Governing Law', 'Governing law of the agreement', ['Philippine law', 'Singapore law', 'English law']),
        select('dispute_forum', 'Dispute Resolution', 'Forum', [
          'PDRCI arbitration (Manila)',
          'SIAC arbitration (Singapore)',
          'ICC arbitration',
          'Philippine courts',
        ]),
      ],
      outputFormat: 'share_purchase_agreement',
      authorities: [
        'Philippine Competition Act (RA 10667), Sec. 17 (compulsory notification)',
        'Revised Corporation Code (RA 11232), Sec. 63',
        'Foreign Investments Act (RA 7042), as amended by RA 11647',
        'National Internal Revenue Code, Secs. 24(C), 27(D)(2) and 175',
      ],
      verifyChecklist: [
        'Run the PCC compulsory notification threshold test using the thresholds currently in force (adjusted annually)',
        'Confirm foreign-equity limits for the target\'s activities under the current Foreign Investment Negative List',
        'Plan CGT/DST filing and eCAR issuance to fit the closing timetable',
        'Identify change-of-control consents in material contracts, permits and loan covenants',
        'For listed targets, check SEC tender offer rules and PSE disclosure obligations',
      ],
    },
  },
  {
    name: 'Plan and Articles of Merger or Consolidation',
    slug: 'corporate-plan-articles-of-merger',
    category: 'corporate_document',
    practiceArea: 'corporate',
    description:
      'Plan of merger or consolidation and the corresponding articles for SEC approval under Title IX of the Revised Corporation Code.',
    templateJson: {
      sections: [
        select('transaction_type', 'Transaction Type', 'Merger or consolidation', ['Merger', 'Consolidation']),
        parties('constituent_corporations', 'Constituent Corporations', 'Each corporation with SEC number; identify the surviving or consolidated corporation'),
        textarea('terms', 'Terms and Mode of Carrying Out', 'Share swap ratio, treatment of shares, assets and liabilities, employees'),
        textarea('amendments', 'Amendments to Surviving Corporation\'s Articles', 'Changes to the articles, or new articles of the consolidated corporation', false),
        textarea('approvals', 'Corporate Approvals', 'Board approvals and stockholder approval dates and votes'),
        date('effective_date', 'Intended Effective Date', 'Note: effectivity follows SEC approval', false),
        textarea('appraisal_rights', 'Appraisal Rights', 'Dissenting stockholders and treatment of their demand', false),
      ],
      outputFormat: 'plan_of_merger',
      authorities: [
        'Revised Corporation Code (RA 11232), Secs. 75–79 (merger and consolidation)',
        'Revised Corporation Code (RA 11232), Secs. 80–81 (appraisal right)',
        'National Internal Revenue Code, Sec. 40(C)(2) (tax-free exchange in mergers)',
        'Philippine Competition Act (RA 10667), Sec. 17',
      ],
      verifyChecklist: [
        'Confirm stockholder approval by at least two-thirds of outstanding capital stock of each constituent, after the required notice',
        'Obtain endorsements of industry regulators (e.g., BSP, IC) before SEC filing where applicable',
        'Assess PCC notification and whether the merger may not be consummated before clearance',
        'Consider applying for a BIR confirmatory ruling on tax-free treatment where needed',
      ],
    },
  },
  {
    name: 'Joint Venture Agreement',
    slug: 'corporate-joint-venture-agreement',
    category: 'contract',
    practiceArea: 'corporate',
    description:
      'Contractual or incorporated joint venture agreement setting out contributions, management, profit sharing and exit.',
    templateJson: {
      sections: [
        ...contractParties(),
        select('jv_structure', 'JV Structure', 'Vehicle for the joint venture', [
          'Incorporated JV company',
          'Unincorporated contractual JV',
        ]),
        textarea('project', 'Purpose / Project', 'Business or project of the joint venture'),
        textarea('contributions', 'Contributions', 'Cash, property, technology or services contributed and valuation'),
        textarea('management', 'Management and Control', 'Board/committee composition, reserved matters, operator role'),
        textarea('profit_sharing', 'Profit and Loss Sharing', 'Ratio and distribution policy'),
        textarea('exit', 'Term, Deadlock and Exit', 'Term, termination events, buy-out, dissolution'),
        textarea('nationality', 'Nationality Considerations', 'Foreign-equity limits applicable to the venture\'s activities', false),
      ],
      outputFormat: 'joint_venture_agreement',
      authorities: [
        'Civil Code, Arts. 1767–1867 (partnership, applied to unincorporated joint ventures)',
        'Foreign Investments Act (RA 7042), as amended by RA 11647',
        'Anti-Dummy Law (CA 108), as amended',
        'Philippine Competition Act (RA 10667), Secs. 14 and 17',
      ],
      verifyChecklist: [
        'Check BIR treatment of unincorporated JVs (taxable as a corporation unless within the construction-project exemption)',
        'Confirm nationality limits for the JV\'s activities under the current Foreign Investment Negative List',
        'Assess whether forming the JV is a notifiable transaction or raises Sec. 14 coordination concerns',
        'Confirm property contributions comply with registration and tax requirements (e.g., Sec. 40(C)(2) NIRC)',
      ],
    },
  },
  {
    name: 'Legal Due Diligence Request List and Report',
    slug: 'corporate-legal-due-diligence-report',
    category: 'opinion',
    practiceArea: 'corporate',
    description:
      'Document request list and a red-flag legal due diligence report on a Philippine target company.',
    templateJson: {
      sections: [
        select('deliverable', 'Deliverable', 'What to produce', [
          'Document request list',
          'Red-flag due diligence report',
          'Both',
        ]),
        text('target', 'Target Company', 'Target name, SEC number, industry'),
        textarea('transaction', 'Transaction Context', 'Share or asset deal, buyer profile, materiality thresholds'),
        textarea('scope', 'Scope Areas', 'Corporate, permits and licenses, material contracts, real property, labor, tax, litigation, IP, data privacy, environment'),
        textarea('findings', 'Findings', 'Issues identified from documents reviewed (for report)', false),
        date('cut_off_date', 'Cut-off Date', 'Date as of which documents were reviewed', false),
      ],
      outputFormat: 'due_diligence_report',
      authorities: [
        'Revised Corporation Code (RA 11232)',
        'Data Privacy Act of 2012 (RA 10173)',
        'Foreign Investments Act (RA 7042), as amended by RA 11647',
      ],
      verifyChecklist: [
        'Confirm searches of SEC records (GIS, AFS), Registry of Deeds titles and court dockets were actually run and dated',
        'Confirm data shared in the data room is handled consistently with the Data Privacy Act (sharing agreement or anonymization)',
        'State assumptions and documents not provided',
        'Confirm materiality threshold agreed with the client',
      ],
    },
  },
  {
    name: 'Foreign Equity and FINL Compliance Memo',
    slug: 'corporate-foreign-equity-finl-memo',
    category: 'opinion',
    practiceArea: 'corporate',
    description:
      'Memo analysing foreign ownership limits for a planned investment, including the Foreign Investment Negative List and public service rules.',
    templateJson: {
      sections: [
        textarea('investment', 'Proposed Investment', 'Investor nationality, structure, intended activities'),
        textarea('activities', 'Business Activities', 'Each activity to be analysed for nationality restrictions'),
        select('market', 'Market Orientation', 'Domestic or export market enterprise', [
          'Domestic market enterprise',
          'Export enterprise',
        ]),
        select('public_service', 'Public Utility / Public Service Question', 'Whether the activity may be a public utility or critical infrastructure', [
          'Not a public service',
          'Public service (not public utility)',
          'Public utility',
          'Critical infrastructure (to be analysed)',
          'Unsure',
        ]),
        textarea('ownership_structure', 'Ownership Structure', 'Layered holdings, voting and economic interests', false),
        textarea('questions', 'Questions Presented', 'Specific questions for the memo'),
      ],
      outputFormat: 'legal_memorandum',
      authorities: [
        '1987 Constitution, Art. XII',
        'Foreign Investments Act (RA 7042), as amended by RA 8179 and RA 11647',
        'Public Service Act (CA 146), as amended by RA 11659',
        'Anti-Dummy Law (CA 108), as amended',
      ],
      verifyChecklist: [
        'Confirm the current Regular Foreign Investment Negative List in force at the time of the memo',
        'Confirm the current minimum paid-in capital and any employment-based exceptions under the amended FIA',
        'Confirm whether the activity is classified as critical infrastructure under the amended Public Service Act and its IRR',
        'Check the control test and grandfather rule positions under current jurisprudence and SEC guidance',
        'Check reciprocity requirements for nationals of the investor\'s home country where relevant',
      ],
    },
  },
  {
    name: 'Non-Disclosure Agreement',
    slug: 'corporate-non-disclosure-agreement',
    category: 'contract',
    practiceArea: 'corporate',
    description:
      'Mutual or one-way confidentiality agreement for business discussions, with data privacy safeguards.',
    templateJson: {
      sections: [
        ...contractParties(),
        select('nda_type', 'NDA Type', 'Direction of disclosure', ['Mutual', 'One-way (Party A discloses)', 'One-way (Party B discloses)']),
        textarea('purpose', 'Purpose', 'Permitted purpose for using confidential information'),
        textarea('definition', 'Confidential Information', 'Scope, exclusions, and whether personal data will be shared'),
        text('term', 'Term and Survival', 'Duration of the agreement and of the confidentiality obligation'),
        textarea('remedies', 'Remedies', 'Injunctive relief, liquidated damages, return or destruction', false),
        select('governing_law', 'Governing Law', 'Governing law', ['Philippine law', 'Other (specify in remedies)']),
      ],
      outputFormat: 'non_disclosure_agreement',
      authorities: [
        'Civil Code, Arts. 1305–1306 and 1159',
        'Data Privacy Act of 2012 (RA 10173)',
      ],
      verifyChecklist: [
        'If personal data will be shared, confirm a data sharing or outsourcing arrangement consistent with the Data Privacy Act and current NPC issuances',
        'Confirm the term is reasonable for the information involved (trade secrets may need indefinite protection)',
        'Confirm signatories are authorized (board resolution or secretary\'s certificate)',
      ],
    },
  },
  {
    name: 'Contract Review and Redline Memo',
    slug: 'corporate-contract-review-memo',
    category: 'opinion',
    practiceArea: 'corporate',
    description:
      'Clause-by-clause review memo identifying risks, proposed redlines and negotiation positions for a commercial contract.',
    templateJson: {
      sections: [
        text('contract_title', 'Contract Under Review', 'Title, parties and date of the draft'),
        select('client_side', 'Client Position', 'Which side the client is on', ['Buyer / customer', 'Seller / supplier', 'Licensor', 'Licensee', 'Other']),
        textarea('contract_text', 'Key Clauses', 'Paste or summarize the clauses to review'),
        textarea('client_priorities', 'Client Priorities', 'Commercial goals and non-negotiables'),
        select('risk_appetite', 'Risk Appetite', 'Client tolerance for risk', ['Conservative', 'Balanced', 'Commercial / aggressive']),
        factsField('Relevant background of the deal and relationship'),
      ],
      outputFormat: 'contract_review_memo',
      authorities: [
        'Civil Code, Arts. 1305–1422 (contracts)',
        'Civil Code, Arts. 1229 and 2227 (reduction of iniquitous penalties and liquidated damages)',
      ],
      verifyChecklist: [
        'Confirm the version reviewed is the latest draft',
        'Check documentary stamp tax, notarization and registration requirements for the instrument type',
        'Check any regulatory approval or nationality limits implicated by the contract',
      ],
    },
  },
];
