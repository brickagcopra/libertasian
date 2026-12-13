import type { PleadingTemplateSeed } from '../pleading-templates';
import {
  caption,
  contractParties,
  date,
  executionFields,
  factsField,
  parties,
  reliefField,
  select,
  text,
  textarea,
} from './fields';

const NOTARIAL =
  'Notarize under the 2004 Rules on Notarial Practice with competent evidence of identity of each signatory';
const JUST_CAUSES = [
  'Serious misconduct',
  'Willful disobedience of lawful orders',
  'Gross and habitual neglect of duties',
  'Fraud or willful breach of trust',
  'Commission of a crime against the employer, its family or representatives',
  'Analogous cause under the company code of conduct',
];

const employeeFields = () => [
  text('employee_name', 'Employee', 'Full name, position and department'),
  text('employer_name', 'Employer', 'Company name, address and authorized signatory'),
];

export const laborSkills: PleadingTemplateSeed[] = [
  {
    name: 'Employment Contract (Probationary / Regular)',
    slug: 'employment-contract-probationary-regular',
    category: 'contract',
    practiceArea: 'labor',
    description:
      'Employment contract for a probationary or regular employee, with the reasonable standards for regularization made known at engagement.',
    templateJson: {
      sections: [
        ...employeeFields(),
        select('status', 'Employment Status', 'Status at hiring', ['Probationary (up to six months)', 'Regular']),
        date('start_date', 'Start Date', 'First day of work'),
        textarea('duties', 'Position and Duties', 'Job title, reporting line and principal duties'),
        textarea('regularization_standards', 'Regularization Standards', 'Specific, measurable performance standards and how they will be evaluated (required for probationary hires)', false),
        textarea('compensation', 'Compensation and Benefits', 'Basic pay, allowances, 13th month pay, leaves, HMO, other benefits'),
        text('work_schedule', 'Hours and Place of Work', 'Normal hours, rest day, workplace or telecommuting arrangement'),
        textarea('special_clauses', 'Special Clauses', 'Confidentiality, data privacy, IP assignment, non-compete, training bond', false),
        ...executionFields(),
      ],
      outputFormat: 'employment_contract',
      authorities: [
        'Labor Code, Art. 295 (Regular and casual employment) and Art. 296 (Probationary employment), as renumbered',
        'Presidential Decree No. 851 (13th Month Pay Law)',
        'Abbott Laboratories, Philippines v. Alcaraz, G.R. No. 192571, July 23, 2013',
        'Telecommuting Act (R.A. No. 11165), for work-from-home arrangements',
      ],
      verifyChecklist: [
        'Communicate regularization standards in writing at the time of engagement; otherwise the employee is deemed regular from day one',
        'Confirm pay is not below the current regional wage order for the workplace',
        'Keep non-compete and training-bond clauses reasonable as to time, place and amount to remain enforceable',
        'Include a data privacy notice consistent with R.A. No. 10173',
        'Have the employee acknowledge receipt of the contract and company policies',
      ],
    },
  },
  {
    name: 'Fixed-Term / Project Employment Contract',
    slug: 'fixed-term-project-employment-contract',
    category: 'contract',
    practiceArea: 'labor',
    description:
      'Contract for employment tied to a specific project or a fixed period knowingly agreed upon, drafted to withstand a claim of regularization.',
    templateJson: {
      sections: [
        ...employeeFields(),
        select('engagement_type', 'Engagement Type', 'Type of non-regular engagement', [
          'Project employment',
          'Fixed-term employment',
          'Seasonal employment',
          'Construction project employment',
        ]),
        textarea('project_scope', 'Project / Term', 'Specific project or undertaking with its scope, or the fixed period and the reason for it'),
        date('start_date', 'Start Date', 'Start of engagement'),
        text('end_date_or_completion', 'End Date / Completion Event', 'Fixed end date, or the phase or event marking completion'),
        textarea('compensation', 'Compensation and Benefits', 'Pay, statutory benefits, completion bonus if any'),
        textarea('bargaining_equality', 'Circumstances of Agreement', 'Facts showing the term was knowingly and voluntarily agreed with no vitiated consent', false),
        ...executionFields(),
      ],
      outputFormat: 'employment_contract',
      authorities: [
        'Labor Code, Art. 295 (Regular and casual employment), as renumbered',
        'Brent School, Inc. v. Zamora, G.R. No. L-48494, February 5, 1990',
        'DOLE Department Order No. 19, Series of 1993 (construction industry), for construction projects',
      ],
      verifyChecklist: [
        'Inform the employee of the project duration and scope at the time of hiring',
        'Repeated rehiring for activities necessary and desirable to the business can ripen into regular employment — review the engagement history',
        'Submit the termination/completion report to the DOLE regional office as required for project employees',
        'Confirm whether any later DOLE issuance on construction or project employment applies',
        'Avoid fixed terms used to circumvent security of tenure (e.g. repeated five-month contracts)',
      ],
    },
  },
  {
    name: 'Notice to Explain (First Notice)',
    slug: 'notice-to-explain',
    category: 'letter',
    practiceArea: 'labor',
    description:
      'First written notice in just-cause dismissal informing the employee of the specific charges and giving a reasonable opportunity to explain.',
    templateJson: {
      sections: [
        ...employeeFields(),
        select('grounds', 'Ground Charged', 'Just cause under Labor Code Art. 297', JUST_CAUSES),
        textarea('specific_acts', 'Specific Acts and Circumstances', 'Detailed narration of the acts, dates, places and persons involved'),
        textarea('rules_violated', 'Company Rules Violated', 'Code of conduct provisions and penalty prescribed'),
        text('reply_period', 'Period to Reply', 'At least five calendar days from receipt'),
        select('preventive_suspension', 'Preventive Suspension', 'Whether the employee is placed under preventive suspension', ['None', 'Preventive suspension (not exceeding 30 days)']),
        textarea('hearing', 'Hearing / Conference', 'Option to request a hearing or conference and the right to counsel or representative', false),
      ],
      outputFormat: 'notice_to_explain',
      authorities: [
        'Labor Code, Art. 292(b) and Art. 297 (Termination by employer), as renumbered',
        'King of Kings Transport, Inc. v. Mamac, G.R. No. 166208, June 29, 2007',
        'DOLE Department Order No. 147, Series of 2015',
      ],
      verifyChecklist: [
        'Give at least five calendar days to submit a written explanation, and attach or make available the evidence relied on',
        'State specific facts, not a mere recital of the ground; mention the penalty, including dismissal, being considered',
        'Preventive suspension may not exceed 30 days and is allowed only if the employee poses a serious and imminent threat to life or property',
        'Serve personally with written acknowledgment, or by registered mail to the last known address',
        'Check the CBA for additional grievance or disciplinary procedures',
      ],
    },
  },
  {
    name: 'Notice of Decision / Termination (Second Notice)',
    slug: 'notice-of-decision-termination',
    category: 'letter',
    practiceArea: 'labor',
    description:
      'Second written notice stating the employer\'s decision after evaluating the employee\'s explanation, with the grounds that justify the penalty.',
    templateJson: {
      sections: [
        ...employeeFields(),
        date('first_notice_date', 'Date of First Notice', 'Date the notice to explain was served'),
        textarea('employee_explanation', 'Employee\'s Explanation', 'Summary of the written explanation and hearing, or note that none was submitted'),
        textarea('findings', 'Findings', 'Evaluation of the evidence and why the explanation is unmeritorious'),
        select('penalty', 'Penalty Imposed', 'Decision', ['Dismissal', 'Suspension without pay', 'Written warning', 'Charges dismissed / exonerated']),
        select('grounds', 'Ground Established', 'Just cause found', JUST_CAUSES),
        date('effective_date', 'Effective Date', 'Effectivity of the penalty'),
        textarea('clearance', 'Clearance and Final Pay', 'Clearance process and release of final pay and certificate of employment', false),
      ],
      outputFormat: 'notice_of_decision',
      authorities: [
        'Labor Code, Art. 292(b) and Art. 297, as renumbered',
        'King of Kings Transport, Inc. v. Mamac, G.R. No. 166208, June 29, 2007',
        'DOLE Department Order No. 147, Series of 2015',
      ],
      verifyChecklist: [
        'Address every defense raised in the explanation; the decision must show that all circumstances were considered',
        'Release final pay and issue a certificate of employment within the periods set by current DOLE labor advisories',
        'Apply the penalty consistent with the code of conduct and past practice (proportionality)',
        'Serve personally with acknowledgment or by registered mail and keep proof',
      ],
    },
  },
  {
    name: 'Authorized-Cause Termination Notice and DOLE Report',
    slug: 'authorized-cause-termination-notice',
    category: 'letter',
    practiceArea: 'labor',
    description:
      'Thirty-day written notices to the employee and the DOLE regional office for termination due to redundancy, retrenchment, closure, labor-saving devices or disease.',
    templateJson: {
      sections: [
        ...employeeFields(),
        select('authorized_cause', 'Authorized Cause', 'Ground under Labor Code Arts. 298–299', [
          'Installation of labor-saving devices',
          'Redundancy',
          'Retrenchment to prevent losses',
          'Closure or cessation of operations (not due to serious losses)',
          'Closure due to serious business losses',
          'Disease (with competent public health authority certification)',
        ]),
        textarea('factual_basis', 'Factual Basis', 'Business reasons, financial data, or medical certification supporting the cause'),
        textarea('selection_criteria', 'Selection Criteria', 'Fair and reasonable criteria used (efficiency, seniority, status) for redundancy or retrenchment', false),
        date('effective_date', 'Effective Date', 'At least 30 days after service of notice on both employee and DOLE'),
        text('separation_pay', 'Separation Pay', 'Computation: one month or one-half month pay per year of service, whichever applies'),
        text('dole_office', 'DOLE Regional / Field Office', 'Office with jurisdiction over the workplace for the establishment termination report'),
      ],
      outputFormat: 'termination_notice',
      authorities: [
        'Labor Code, Arts. 298–299 (Closure and disease), as renumbered',
        'DOLE Department Order No. 147, Series of 2015',
      ],
      verifyChecklist: [
        'Serve written notice on the employee and the DOLE at least 30 days before the intended date of termination',
        'File the Establishment Termination Report (RKS Form 5) through the DOLE system or regional office; confirm the current filing channel',
        'Retrenchment requires proof of substantial, imminent losses (typically audited financial statements); redundancy requires good faith and fair criteria',
        'Compute separation pay correctly — a fraction of at least six months counts as one whole year',
        'Closure due to serious losses carries no separation pay but must be proven by audited financial statements',
      ],
    },
  },
  {
    name: 'SEnA Request for Assistance',
    slug: 'sena-request-for-assistance',
    category: 'regulatory_filing',
    practiceArea: 'labor',
    court: 'DOLE / NLRC Single Entry Assistance Desk',
    description:
      'Request for Assistance initiating the mandatory 30-day conciliation-mediation under the Single Entry Approach before a labor case is filed.',
    templateJson: {
      sections: [
        parties('requesting_party', 'Requesting Party', 'Worker or employer filing, with contact details'),
        parties('responding_party', 'Responding Party', 'Employer or worker, with complete address'),
        text('sead_office', 'SEAD Office', 'DOLE regional/field office or NLRC branch where the request is filed'),
        select('issues', 'Issues', 'Principal labor issue', [
          'Illegal dismissal',
          'Unpaid wages / wage differentials',
          'Non-payment of 13th month pay',
          'Non-payment of separation pay or final pay',
          'Non-remittance of SSS, PhilHealth or Pag-IBIG contributions',
          'Overtime, holiday, night-shift or service incentive leave pay',
          'Other labor standards issue',
        ]),
        factsField('Brief statement of the facts and dates of employment'),
        text('amount_claimed', 'Estimated Claims', 'Approximate total of monetary claims', false),
        reliefField('Settlement terms the requesting party seeks'),
      ],
      outputFormat: 'request_for_assistance',
      authorities: [
        'R.A. No. 10396 (Strengthening Conciliation-Mediation as a Voluntary Mode of Dispute Settlement)',
        'Labor Code, Art. 234 (formerly Art. 228), as amended by R.A. No. 10396',
      ],
      verifyChecklist: [
        'Confirm the current DOLE issuance implementing SEnA (Department Order No. 107-10, as amended or superseded) and the online filing option',
        'Conciliation-mediation is limited to 30 days; if unsettled, obtain the referral to the proper office (NLRC, DOLE, NCMB)',
        'File SEnA before prescription — money claims prescribe in three years; illegal dismissal in four years',
        'Any settlement must be in writing, explained to the worker, and approved by the SEADO to be final and binding',
      ],
    },
  },
  {
    name: 'Position Paper (NLRC Labor Arbiter)',
    slug: 'position-paper-nlrc',
    category: 'memorandum',
    practiceArea: 'labor',
    court: 'National Labor Relations Commission — Labor Arbiter',
    description:
      'Verified position paper before the Labor Arbiter stating the party\'s facts, causes of action or defenses, and evidence, the principal pleading in compulsory arbitration.',
    templateJson: {
      sections: [
        ...caption('NLRC Regional Arbitration Branch'),
        select('party_role', 'Filed For', 'Party submitting the position paper', ['Complainant (employee)', 'Respondent (employer)']),
        parties('complainants', 'Complainant(s)', 'Employee(s) with position, date hired and salary'),
        parties('respondents', 'Respondent(s)', 'Employer and impleaded officers'),
        factsField('Employment history, the dispute, and the dismissal or claim events'),
        textarea('causes_or_defenses', 'Causes of Action / Defenses', 'Illegal dismissal, money claims, damages, or the employer\'s just/authorized cause and payment defenses'),
        textarea('computation', 'Computation of Claims', 'Backwages, separation pay, salary differentials, 13th month, attorney\'s fees', false),
        textarea('evidence', 'Supporting Evidence', 'Affidavits, payslips, notices, company records to be annexed'),
        reliefField(),
      ],
      outputFormat: 'position_paper',
      authorities: [
        '2011 NLRC Rules of Procedure, as amended',
        'Labor Code, Art. 224 (formerly Art. 217) (Jurisdiction of Labor Arbiters)',
        'Labor Code, Art. 306 (formerly Art. 291) (Money claims prescription)',
      ],
      verifyChecklist: [
        'Observe the filing deadline set by the Labor Arbiter after mandatory conciliation; no new causes of action may be raised beyond the complaint',
        'Verify the position paper and attach all affidavits and documentary evidence — there is ordinarily no trial',
        'In dismissal cases, the employer bears the burden of proving a valid cause and due process',
        'Confirm whether a certification of non-forum shopping is required under the current NLRC Rules',
        'Complete counsel\'s signature block: Roll of Attorneys No., IBP O.R. No., PTR No., MCLE Compliance No.',
      ],
    },
  },
  {
    name: 'Memorandum of Appeal (NLRC)',
    slug: 'memorandum-of-appeal-nlrc',
    category: 'appeal',
    practiceArea: 'labor',
    court: 'National Labor Relations Commission',
    description:
      'Verified memorandum of appeal to the Commission from a Labor Arbiter decision, stating the grounds relied on and the supporting arguments.',
    templateJson: {
      sections: [
        ...caption('NLRC Division'),
        parties('appellant', 'Appellant', 'Party appealing'),
        parties('appellee', 'Appellee', 'Adverse party'),
        date('decision_received', 'Date of Receipt of Decision', 'Date the appellant received the Labor Arbiter\'s decision'),
        textarea('decision_summary', 'Labor Arbiter\'s Decision', 'Dispositive portion and monetary award, if any'),
        select('appeal_ground', 'Ground for Appeal', 'Ground under the NLRC Rules', [
          'Prima facie evidence of abuse of discretion by the Labor Arbiter',
          'Decision secured through fraud, coercion or graft and corruption',
          'Appeal made purely on questions of law',
          'Serious errors in findings of fact which would cause grave or irreparable damage',
        ]),
        textarea('errors_and_arguments', 'Assignment of Errors and Arguments', 'Each error with supporting argument and record references'),
        text('appeal_bond', 'Appeal Bond (Employer)', 'Cash or surety bond equivalent to the monetary award, excluding damages and attorney\'s fees', false),
        reliefField(),
      ],
      outputFormat: 'memorandum_of_appeal',
      authorities: [
        'Labor Code, Art. 229 (formerly Art. 223) (Appeal)',
        '2011 NLRC Rules of Procedure, as amended, Rule VI',
      ],
      verifyChecklist: [
        'File within 10 calendar days from receipt of the decision; the period is not extendible',
        'An employer\'s appeal involving a monetary award is perfected only upon posting a cash or surety bond in an equivalent amount; a motion to reduce bond must still be accompanied by a reasonable partial bond',
        'Pay the appeal fee and attach proof of service on the adverse party',
        'Include the verification and a certificate of non-forum shopping; a reinstatement order is immediately executory despite appeal',
        'Confirm the surety company is accredited by the NLRC and attach the required joint declaration',
      ],
    },
  },
  {
    name: 'Quitclaim and Release',
    slug: 'quitclaim-and-release',
    category: 'contract',
    practiceArea: 'labor',
    description:
      'Release and quitclaim executed by a separated employee upon receipt of a reasonable settlement, drafted to meet the jurisprudential test of validity.',
    templateJson: {
      sections: [
        ...employeeFields(),
        date('separation_date', 'Date of Separation', 'Last day of employment'),
        select('separation_cause', 'Cause of Separation', 'How employment ended', ['Resignation', 'Authorized cause', 'Just cause', 'End of contract / project', 'Settlement of a pending case']),
        text('consideration', 'Consideration', 'Total amount received, with breakdown'),
        textarea('claims_released', 'Claims Released', 'Claims covered by the release and any claims expressly excluded'),
        text('case_reference', 'Pending Case (if any)', 'NLRC/SEnA case number to be dismissed', false),
        ...executionFields(),
      ],
      outputFormat: 'quitclaim',
      authorities: [
        'Periquet v. National Labor Relations Commission, G.R. No. 91298, June 22, 1990',
        'Labor Code, Art. 233 (formerly Art. 227) (Compromise agreements)',
        'Civil Code, Art. 6 (waiver of rights)',
      ],
      verifyChecklist: [
        'Consideration must be credible and reasonable compared with what the employee is entitled to; unconscionable quitclaims are void',
        'Explain the document in a language the employee understands and record that the waiver is voluntary',
        'If a case is pending, have the settlement approved by the Labor Arbiter or SEADO to make it final and binding',
        NOTARIAL,
      ],
    },
  },
  {
    name: 'Company Code of Conduct / HR Policy',
    slug: 'company-code-of-conduct',
    category: 'policy',
    practiceArea: 'labor',
    description:
      'Company code of discipline and HR policy defining offenses, graduated penalties and due process, with statutorily mandated workplace policies.',
    templateJson: {
      sections: [
        text('company', 'Company', 'Company name and covered establishments'),
        text('workforce', 'Workforce Profile', 'Headcount, industry, unionized or not, remote/onsite mix'),
        select('policy_scope', 'Policy Scope', 'Document to draft', [
          'Full code of conduct and discipline',
          'Anti-sexual harassment and Safe Spaces policy',
          'Drug-free workplace policy',
          'Telecommuting / work-from-home policy',
          'Occupational safety and health policy',
          'Employee data privacy policy',
        ]),
        textarea('offenses', 'Offenses and Penalties', 'Categories of offenses and the graduated penalties for first, second and third offenses'),
        textarea('procedure', 'Disciplinary Procedure', 'Investigation, notices, hearing, decision and appeal steps'),
        textarea('existing_policies', 'Existing Policies / CBA', 'Current policies or CBA provisions to harmonize', false),
        date('effectivity', 'Effectivity Date', 'Date the policy takes effect', false),
      ],
      outputFormat: 'company_policy',
      authorities: [
        'Labor Code, Art. 297 (Termination by employer), as renumbered',
        'DOLE Department Order No. 147, Series of 2015',
        'Anti-Sexual Harassment Act of 1995 (R.A. No. 7877)',
        'Safe Spaces Act (R.A. No. 11313)',
        'Occupational Safety and Health Standards Law (R.A. No. 11058)',
        'Data Privacy Act of 2012 (R.A. No. 10173)',
      ],
      verifyChecklist: [
        'Disseminate the policy and obtain written acknowledgment from each employee; unpublished rules cannot justify discipline',
        'Confirm the current DOLE issuances on drug-free workplace, mental health, and other mandated programs for the policy chosen',
        'Constitute a Committee on Decorum and Investigation as required under the anti-sexual harassment and Safe Spaces laws',
        'Consult the union where the CBA requires, and ensure penalties are proportionate',
      ],
    },
  },
  {
    name: 'Service Agreement (Legitimate Contracting / Independent Contractor)',
    slug: 'service-agreement-contracting',
    category: 'contract',
    practiceArea: 'labor',
    description:
      'Service agreement between a principal and a contractor or individual independent contractor, structured to avoid labor-only contracting and employer-employee relationship.',
    templateJson: {
      sections: [
        ...contractParties(),
        select('arrangement', 'Arrangement', 'Type of engagement', [
          'Job contracting with a registered contractor',
          'Individual independent contractor / consultant',
          'Service agreement for specific deliverables',
        ]),
        textarea('scope_of_work', 'Scope of Work and Deliverables', 'Specific job, work or service, and deliverables'),
        text('term', 'Term', 'Contract duration and renewal terms'),
        textarea('fees', 'Fees and Payment', 'Contract price, billing, and withholding tax'),
        textarea('control_safeguards', 'Independence Safeguards', 'Contractor\'s own methods, tools, capital, and supervision of its personnel'),
        textarea('labor_compliance', 'Labor Compliance Undertakings', 'Contractor\'s undertakings on wages, benefits, SSS/PhilHealth/Pag-IBIG remittances, and principal\'s solidary-liability protections', false),
        ...executionFields(),
      ],
      outputFormat: 'service_agreement',
      authorities: [
        'Labor Code, Arts. 106–109 (Contractors and subcontractors)',
      ],
      verifyChecklist: [
        'Confirm the current DOLE rules on contracting and subcontracting (Department Order No. 174, Series of 2017, unless amended or superseded), including contractor registration and capitalization requirements',
        'Confirm the activity is not on the DOLE list of prohibited labor-only contracting arrangements',
        'For individual contractors, test the arrangement against the four-fold test and economic dependence test — avoid employer-style control over means and methods',
        'Require the contractor\'s DOLE registration certificate, and periodic proof of wage and contribution remittances',
        'The principal is solidarily liable with the contractor for labor standards violations — include indemnity and retention provisions',
      ],
    },
  },
];
