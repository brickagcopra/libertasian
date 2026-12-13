import type { PleadingTemplateSeed } from '../pleading-templates';
import {
  affiantFields,
  caption,
  date,
  executionFields,
  factsField,
  parties,
  reliefField,
  select,
  text,
  textarea,
} from './fields';

const BI_REQS =
  'Check the Bureau of Immigration\'s current checklist of requirements, forms and fees for this application, as these are set by BI issuances and change frequently';
const FOREIGN_DOCS =
  'Foreign public documents must be apostilled (or consularized for non-Apostille countries) and accompanied by English translations where needed';
const FORUM_SHOPPING =
  'Include a verification and certification against forum shopping signed personally by the petitioner (Rule 7, Secs. 4–5, as amended by A.M. No. 19-10-20-SC)';

const foreignNationalFields = () => [
  text('applicant_name', 'Foreign National', 'Full name as in passport, nationality, date of birth'),
  text('passport_details', 'Passport and Current Status', 'Passport number and validity, current visa status and expiry, ACR I-Card number if any'),
];

export const immigrationSkills: PleadingTemplateSeed[] = [
  {
    name: 'Petition for Judicial Naturalization (C.A. No. 473)',
    slug: 'petition-judicial-naturalization',
    category: 'petition',
    practiceArea: 'immigration',
    court: 'Regional Trial Court',
    description:
      'Petition for admission as a Filipino citizen under the Revised Naturalization Law, establishing the statutory qualifications and the absence of disqualifications.',
    templateJson: {
      sections: [
        ...caption('Regional Trial Court'),
        text('petitioner', 'Petitioner', 'Full name, other names used, nationality, date and place of birth, present and former residences'),
        date('declaration_of_intention', 'Declaration of Intention', 'Date the declaration of intention was filed with the OSG, or the exemption relied on', false),
        textarea('residence', 'Residence in the Philippines', 'Period of continuous residence and any basis for a shortened period'),
        textarea('qualifications', 'Qualifications', 'Age, character, property or lucrative occupation, language ability, schooling of minor children'),
        textarea('no_disqualifications', 'Absence of Disqualifications', 'Facts showing none of the statutory disqualifications apply'),
        textarea('family', 'Spouse and Children', 'Names, citizenship and residence of spouse and children'),
        parties('character_witnesses', 'Character Witnesses', 'At least two credible Filipino citizens who personally know the petitioner'),
        reliefField('Admission as a citizen of the Philippines and oath taking after the decision becomes executory'),
      ],
      outputFormat: 'petition',
      authorities: [
        'Revised Naturalization Law (Commonwealth Act No. 473), as amended',
        'Republic Act No. 530 (amending C.A. No. 473 on hearing and finality)',
        '1987 Constitution, Art. IV',
      ],
      verifyChecklist: [
        'Confirm the declaration of intention was filed at least one year before the petition, or that an exemption applies',
        'Publication of the petition and notice of hearing in the Official Gazette and a newspaper of general circulation, plus posting, as the law requires; serve the OSG',
        'The hearing cannot be held within the statutory period after the last publication; the decision becomes executory only after the statutory waiting period and compliance hearing',
        'Attach NBI, police and tax clearances, and character witness affidavits',
        FORUM_SHOPPING,
      ],
    },
  },
  {
    name: 'Petition for Administrative Naturalization (R.A. No. 9139)',
    slug: 'petition-administrative-naturalization',
    category: 'regulatory_filing',
    practiceArea: 'immigration',
    court: 'Special Committee on Naturalization',
    description:
      'Petition before the Special Committee on Naturalization for aliens born and residing in the Philippines since birth, as an administrative alternative to judicial naturalization.',
    templateJson: {
      sections: [
        text('petitioner', 'Petitioner', 'Full name, nationality, date and place of birth (must be the Philippines)'),
        textarea('residence_since_birth', 'Residence Since Birth', 'Addresses since birth showing continuous residence in the Philippines'),
        textarea('education', 'Education', 'Primary and secondary schools attended (Philippine schools teaching Philippine history, government and civics)'),
        textarea('livelihood', 'Known Trade, Business or Profession', 'Occupation and income sufficient to support self and family'),
        textarea('mingling', 'Mingling with Filipinos', 'Facts showing petitioner has mingled socially with Filipinos and embraced Filipino customs, traditions and ideals'),
        textarea('family', 'Spouse and Children', 'Names, citizenship and residence'),
        parties('character_witnesses', 'Character Witnesses', 'Filipino citizens of good repute who have known the petitioner for the required period'),
        ...executionFields(),
      ],
      outputFormat: 'administrative_petition',
      authorities: [
        'Administrative Naturalization Law of 2000 (R.A. No. 9139)',
        '1987 Constitution, Art. IV',
      ],
      verifyChecklist: [
        'Confirm petitioner meets the age, birth-and-residence, education and income qualifications and has none of the disqualifications under R.A. No. 9139',
        'Confirm the current implementing rules, filing fee, and that the petition is filed with the Special Committee through the OSG',
        'Publication of the petition in a newspaper of general circulation and posting as required by the law',
        'The petition must be sworn and supported by required clearances, birth certificate and school records',
        'After approval, the petitioner must take the oath and the BI cancels the alien registration',
      ],
    },
  },
  {
    name: 'Petition for Retention / Re-acquisition of Philippine Citizenship (R.A. No. 9225)',
    slug: 'petition-dual-citizenship-ra9225',
    category: 'regulatory_filing',
    practiceArea: 'immigration',
    court: 'Bureau of Immigration or Philippine Foreign Service Post',
    description:
      'Petition and oath of allegiance for a natural-born Filipino who lost citizenship through foreign naturalization, including derivative citizenship for minor children.',
    templateJson: {
      sections: [
        text('petitioner', 'Petitioner', 'Full name, date and place of birth, current foreign citizenship'),
        textarea('natural_born_basis', 'Natural-Born Status', 'Filipino parent(s) and PSA birth certificate details'),
        date('naturalization_date', 'Date of Foreign Naturalization', 'Date petitioner acquired foreign citizenship'),
        select('filing_venue', 'Filing Venue', 'Where the petition will be filed', ['Bureau of Immigration (Main Office)', 'BI field office', 'Philippine Embassy / Consulate abroad']),
        textarea('derivative_children', 'Derivative Children', 'Unmarried children below 18 to be included: name, birth date, citizenship', false),
        textarea('intended_rights', 'Rights to Be Exercised', 'E.g. land ownership, practice of profession, public office (needing renunciation of foreign citizenship)', false),
        ...executionFields(),
      ],
      outputFormat: 'petition_and_oath',
      authorities: [
        'Citizenship Retention and Re-acquisition Act of 2003 (R.A. No. 9225)',
        '1987 Constitution, Art. IV',
      ],
      verifyChecklist: [
        BI_REQS,
        'Confirm the current BI or DFA implementing rules (memorandum circulars) for documentary requirements and fees',
        'Candidates for elective office must make a personal and sworn renunciation of foreign citizenship; appointive officials and professionals have separate requirements under Sec. 5',
        'Practice of a profession requires a license or permit from the proper regulatory agency after re-acquisition',
        FOREIGN_DOCS,
      ],
    },
  },
  {
    name: 'Petition for Recognition as a Filipino Citizen (BI)',
    slug: 'recognition-filipino-citizen-bi',
    category: 'letter',
    practiceArea: 'immigration',
    court: 'Bureau of Immigration',
    description:
      'Cover letter and petition for recognition as a Filipino citizen, for persons born abroad or holding foreign documents but entitled to Philippine citizenship by blood or election.',
    templateJson: {
      sections: [
        text('petitioner', 'Petitioner', 'Full name, date and place of birth, documents currently held'),
        select('basis', 'Basis of Citizenship', 'Constitutional basis claimed', [
          'Father or mother is a Filipino citizen (1987 or 1973 Constitution)',
          'Born before 17 January 1973 of a Filipino mother and elected Philippine citizenship upon reaching majority',
          'Child of a Filipino father under the 1935 Constitution',
          'Derivative of a parent recognized or re-acquiring citizenship',
        ]),
        textarea('parent_citizenship', 'Proof of Parent\'s Citizenship', 'Parent\'s PSA birth certificate, Philippine passport, or recognition order'),
        textarea('filiation', 'Proof of Filiation', 'Petitioner\'s birth certificate (report of birth if abroad) and marriage certificate of parents'),
        textarea('election_details', 'Election of Citizenship (if applicable)', 'Sworn statement of election, oath of allegiance, and date of registration with the civil registry', false),
        reliefField('Recognition as a Filipino citizen and issuance of the Identification Certificate'),
      ],
      outputFormat: 'cover_letter',
      authorities: [
        '1987 Constitution, Art. IV, Secs. 1–2',
        '1935 Constitution, Art. IV, Sec. 1(4)',
        'Commonwealth Act No. 625 (manner of electing Philippine citizenship)',
      ],
      verifyChecklist: [
        BI_REQS,
        'Recognition orders issued by the BI require affirmation by the Department of Justice before an Identification Certificate is released — confirm current practice',
        'For election cases, confirm the election was made within a reasonable time after reaching majority and properly registered',
        FOREIGN_DOCS,
      ],
    },
  },
  {
    name: 'Pre-Arranged Employment Visa 9(g) Application Letter',
    slug: 'visa-9g-application-letter',
    category: 'letter',
    practiceArea: 'immigration',
    court: 'Bureau of Immigration',
    description:
      'Petitioning employer\'s letter requesting conversion of a foreign national\'s status to a pre-arranged employment (commercial) visa under Section 9(g).',
    templateJson: {
      sections: [
        text('employer', 'Petitioning Employer', 'Company name, SEC registration, address, authorized signatory'),
        ...foreignNationalFields(),
        text('position', 'Position', 'Job title and department'),
        textarea('duties_and_need', 'Duties and Business Need', 'Duties and why the foreign national is needed'),
        text('aep_details', 'AEP Details', 'Alien Employment Permit number and validity (or exemption basis)'),
        text('term', 'Requested Visa Validity', 'Period of employment covered (up to the employment contract and AEP)'),
        textarea('dependents', 'Accompanying Dependents', 'Spouse and unmarried minor children for 9(g) dependents', false),
      ],
      outputFormat: 'cover_letter',
      authorities: [
        'Philippine Immigration Act of 1940 (Commonwealth Act No. 613), Sec. 9(g)',
        'Labor Code, Arts. 40–42 (Employment of non-resident aliens)',
      ],
      verifyChecklist: [
        'Secure the DOLE Alien Employment Permit (or a certificate of exemption/exclusion) before filing',
        BI_REQS,
        'Attach the employer\'s SEC/DTI documents, latest GIS, audited financial statements and income tax return, and the notarized employment contract',
        'Confirm the foreign national\'s current visa is valid at filing to avoid overstaying penalties',
      ],
    },
  },
  {
    name: 'Alien Employment Permit (AEP) Application Letter',
    slug: 'aep-application-letter',
    category: 'letter',
    practiceArea: 'immigration',
    court: 'Department of Labor and Employment (Regional Office)',
    description:
      'Employer\'s application for a DOLE Alien Employment Permit, with notes for the labor market test showing no competent, able and willing Filipino is available.',
    templateJson: {
      sections: [
        text('employer', 'Employer', 'Company name, address, TIN, authorized signatory'),
        ...foreignNationalFields(),
        text('position', 'Position', 'Position title and classification'),
        textarea('qualifications', 'Qualifications of Foreign National', 'Education, licenses and experience relevant to the position'),
        textarea('labor_market_test', 'Labor Market Test', 'Publication details (newspaper/online, dates) and outcome — applicants received and why none qualified'),
        text('dole_office', 'DOLE Regional Office', 'Regional office with jurisdiction over the workplace'),
        textarea('understudy', 'Understudy / Skills Transfer Plan', 'Filipino understudy and training program, if required', false),
      ],
      outputFormat: 'cover_letter',
      authorities: [
        'Labor Code, Arts. 40–42 (Employment of non-resident aliens)',
        'Philippine Immigration Act of 1940 (Commonwealth Act No. 613)',
      ],
      verifyChecklist: [
        'Confirm the current DOLE department order on the issuance of employment permits to foreign nationals (requirements, publication period, validity, fees)',
        'Check whether the position is one reserved for Filipinos under the Constitution or special laws, or covered by nationality restrictions in the Foreign Investment Negative List',
        'Coordinate with the BI and DOJ/DOLE joint guidelines on work permits and visas for foreign nationals, and confirm whether a Special Work Permit or exemption is more appropriate',
        'Attach the notarized employment contract, passport copy, and company registration documents',
      ],
    },
  },
  {
    name: 'Non-Quota Immigrant Visa 13(a) (Spouse of Filipino) Cover Letter',
    slug: 'visa-13a-spouse-cover-letter',
    category: 'letter',
    practiceArea: 'immigration',
    court: 'Bureau of Immigration',
    description:
      'Joint letter-petition of a Filipino citizen and foreign spouse for conversion to a non-quota immigrant visa by reason of marriage.',
    templateJson: {
      sections: [
        text('filipino_spouse', 'Filipino Spouse (Petitioner)', 'Full name, citizenship proof, address'),
        ...foreignNationalFields(),
        date('marriage_date', 'Date of Marriage', 'Date and place of marriage'),
        textarea('marriage_registration', 'Marriage Registration', 'PSA-registered marriage certificate or Report of Marriage details'),
        select('visa_stage', 'Visa Stage', 'Type of application', ['Probationary 13(a) (first year)', 'Conversion to permanent 13(a)', 'Amendment of status of a derivative child']),
        textarea('reciprocity', 'Reciprocity', 'Basis that the foreign spouse\'s country grants similar privileges to Filipinos'),
        textarea('financial_capacity', 'Financial Capacity', 'Income or support arrangements of the couple', false),
      ],
      outputFormat: 'cover_letter',
      authorities: ['Philippine Immigration Act of 1940 (Commonwealth Act No. 613), Sec. 13(a)'],
      verifyChecklist: [
        'Confirm the foreign spouse\'s nationality enjoys reciprocity for 13(a) visas under current BI guidelines',
        BI_REQS,
        'Expect a probationary visa (typically one year) before conversion to permanent resident status, and interview of the spouses',
        'Attach NBI clearance and other clearances as required; ' + FOREIGN_DOCS.toLowerCase(),
      ],
    },
  },
  {
    name: 'Special Investor\'s Resident Visa (SIRV) Application Letter',
    slug: 'sirv-application-letter',
    category: 'letter',
    practiceArea: 'immigration',
    court: 'Board of Investments',
    description:
      'Application letter for a Special Investor\'s Resident Visa for a foreign national who invests the required amount in qualified Philippine enterprises.',
    templateJson: {
      sections: [
        ...foreignNationalFields(),
        textarea('investment_details', 'Investment Details', 'Amount, form (equity in a corporation, listed shares), investee companies and dates of inward remittance'),
        textarea('remittance_proof', 'Proof of Inward Remittance', 'Bank certificates of inward remittance and conversion'),
        textarea('investee_profile', 'Investee Enterprise', 'Business, SEC registration and any BOI registration of the investee'),
        textarea('dependents', 'Dependents', 'Spouse and unmarried minor children to be included', false),
        ...executionFields(),
      ],
      outputFormat: 'cover_letter',
      authorities: ['Omnibus Investments Code of 1987 (Executive Order No. 226)'],
      verifyChecklist: [
        'Confirm the current minimum investment amount and qualified investment types under the BOI\'s SIRV guidelines',
        'Confirm the specific Omnibus Investments Code provision and the current BOI/BI implementing rules governing the SIRV',
        'Investment must be maintained for the life of the visa; withdrawal or transfer to non-qualified forms may cause cancellation',
        'Attach police clearance, medical certificate and passport copies; ' + FOREIGN_DOCS.toLowerCase(),
      ],
    },
  },
  {
    name: 'Motion for Reconsideration / Appeal of BI Deportation Order',
    slug: 'mr-appeal-bi-deportation-order',
    category: 'motion',
    practiceArea: 'immigration',
    court: 'Bureau of Immigration — Board of Commissioners',
    description:
      'Motion for reconsideration before the Board of Commissioners, or appeal to the Secretary of Justice, assailing a summary deportation or deportation order.',
    templateJson: {
      sections: [
        ...caption('BI Board of Commissioners / Secretary of Justice'),
        ...foreignNationalFields(),
        select('remedy', 'Remedy', 'Remedy being pursued', [
          'Motion for reconsideration before the Board of Commissioners',
          'Appeal to the Secretary of Justice',
          'Appeal to the Office of the President',
          'Request for voluntary deportation / self-deportation in lieu',
        ]),
        date('order_received', 'Date Order Received', 'Date respondent or counsel received the order'),
        textarea('charge', 'Charge and Ground', 'Ground for deportation under C.A. No. 613 (e.g. overstaying, undesirability, working without permit)'),
        factsField('Respondent\'s version of facts and any due process defects in the proceedings'),
        textarea('equities', 'Equities', 'Filipino family, length of stay, investments, humanitarian considerations', false),
        reliefField('Reconsideration and lifting of the order, or alternative relief such as voluntary departure'),
      ],
      outputFormat: 'motion',
      authorities: [
        'Philippine Immigration Act of 1940 (Commonwealth Act No. 613), Secs. 29 and 37',
        '1987 Constitution, Art. III, Sec. 1 (due process)',
      ],
      verifyChecklist: [
        'Confirm the current BI rules of procedure for deportation cases, including the period for motion for reconsideration and appeal and whether bond or detention conditions apply',
        'Check whether the respondent is detained and whether a petition for bail or provisional release before the BI is needed',
        'If an immigration lookout or blacklist order was issued, include a request to lift it',
        'Attach the deportation order, charge sheet and proof of service',
      ],
    },
  },
  {
    name: 'Request to Lift Immigration Lookout / Hold Departure Order',
    slug: 'request-lift-ilbo-hdo',
    category: 'motion',
    practiceArea: 'immigration',
    description:
      'Request or motion to lift or allow travel despite an immigration lookout bulletin order, hold departure order, or precautionary hold departure order.',
    templateJson: {
      sections: [
        ...caption('Issuing court or Department of Justice'),
        text('movant', 'Movant', 'Name, nationality, date of birth, passport number'),
        select('order_type', 'Order Type', 'Order to be lifted or for which travel authority is sought', [
          'Immigration Lookout Bulletin Order (DOJ)',
          'Hold Departure Order (criminal case)',
          'Precautionary Hold Departure Order (A.M. No. 18-07-05-SC)',
          'BI watchlist / blacklist order',
        ]),
        text('order_reference', 'Order Reference', 'Order number, issuing authority and date'),
        textarea('grounds', 'Grounds for Lifting', 'E.g. dismissal of the case, acquittal, lapse of validity, mistaken identity, or the right to travel'),
        textarea('travel_details', 'Travel Details (if temporary authority sought)', 'Destination, purpose, dates, and undertaking to return', false),
        reliefField(),
      ],
      outputFormat: 'motion',
      authorities: [
        '1987 Constitution, Art. III, Sec. 6 (Liberty of abode and right to travel)',
        'Genuino v. De Lima, G.R. No. 197930, April 17, 2018',
        'Rule on Precautionary Hold Departure Order (A.M. No. 18-07-05-SC)',
        'Supreme Court Circular No. 39-97 (Hold departure orders in criminal cases)',
      ],
      verifyChecklist: [
        'Confirm the current DOJ issuance governing ILBOs, the issuing office, and whether the ILBO merely flags (and does not by itself bar) departure',
        'For court-issued HDOs/PHDOs, file with the issuing court; temporary travel may require a bond and undertaking',
        'Attach certified copies of the order dismissing the case or other basis for lifting',
        'After lifting, confirm the BI has updated its systems before the travel date',
      ],
    },
  },
  {
    name: 'Affidavit of Support and Guarantee',
    slug: 'affidavit-of-support-and-guarantee',
    category: 'affidavit',
    practiceArea: 'immigration',
    description:
      'Sworn undertaking by a sponsor to support a foreign or Filipino traveler or visa applicant during the stay and guarantee the beneficiary\'s compliance and departure.',
    templateJson: {
      sections: [
        ...affiantFields(),
        text('beneficiary', 'Beneficiary', 'Full name, nationality, passport number, relationship to affiant'),
        select('purpose', 'Purpose', 'Purpose of the affidavit', [
          'Visa application of a foreign national visiting the Philippines',
          'Extension of a foreign national\'s temporary visitor visa',
          'Departure of a Filipino traveler sponsored by a relative abroad',
          'Student or dependent visa support',
        ]),
        textarea('financial_capacity', 'Financial Capacity', 'Income, employment and bank details of the affiant'),
        text('period', 'Period of Support', 'Dates of stay or travel covered'),
        textarea('undertakings', 'Undertakings', 'Support, lodging, medical, return travel and compliance with immigration laws'),
        ...executionFields(),
      ],
      outputFormat: 'affidavit',
      authorities: [
        'Philippine Immigration Act of 1940 (Commonwealth Act No. 613)',
        '2004 Rules on Notarial Practice (A.M. No. 02-8-13-SC)',
      ],
      verifyChecklist: [
        'If executed abroad, have it notarized before a Philippine consular officer or apostilled as required by the receiving agency',
        'Confirm the current inter-agency departure formalities guidelines for outbound Filipino travelers if the affidavit supports departure clearance',
        'Attach proof of the affiant\'s income and relationship to the beneficiary',
        'Notarize with competent evidence of identity; avoid remote notarization unless the receiving agency accepts it',
      ],
    },
  },
];
