/**
 * Energy, Mining & Natural Resources drafting skills (practiceArea 'energy_resources').
 */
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

const EPIRA = 'Electric Power Industry Reform Act of 2001 (EPIRA, RA 9136)';
const RE_ACT = 'Renewable Energy Act of 2008 (RA 9513)';
const MINING_ACT = 'Philippine Mining Act of 1995 (RA 7942)';

export const energyResourcesSkills: PleadingTemplateSeed[] = [
  {
    name: 'Power Supply Agreement',
    slug: 'energy-power-supply-agreement',
    category: 'contract',
    practiceArea: 'energy_resources',
    description:
      'Bilateral contract between a generation company and a distribution utility or electric cooperative for supply of capacity and energy, structured for ERC approval.',
    templateJson: {
      sections: [
        parties('seller', 'Seller (Generation Company)', 'Name, plant, and authorized signatory'),
        parties('buyer', 'Buyer (Distribution Utility / Electric Cooperative)', 'Name, franchise area, signatory'),
        textarea('contracted_capacity', 'Contracted Capacity and Energy', 'MW, minimum energy offtake, delivery point'),
        select('source', 'Source / Technology', 'Generation technology', ['Coal', 'Natural gas', 'Hydro', 'Solar', 'Wind', 'Geothermal', 'Biomass', 'Diesel / bunker', 'Portfolio']),
        textarea('tariff', 'Tariff Structure', 'Capacity fee, fixed and variable O&M, fuel pass-through, indexation, forex'),
        text('term', 'Term and Commercial Operation Date', 'Contract period and target COD'),
        textarea('csp_details', 'Competitive Selection Process', 'Terms of reference, bid dates, third-party bids and award'),
        textarea('outage_penalties', 'Outages, Replacement Power and Penalties', 'Allowed outages, replacement power obligation, liquidated damages'),
        ...executionFields(),
      ],
      outputFormat: 'power_supply_agreement',
      authorities: [
        `${EPIRA}, Sec. 23 (functions of distribution utilities)`,
        `${EPIRA}, Sec. 43 (functions of the ERC)`,
        `${EPIRA}, Sec. 45(b) (limits on supply from affiliates)`,
      ],
      verifyChecklist: [
        'Confirm the current DOE circular on the Competitive Selection Process and any ERC rules on CSP compliance; the PSA should be traceable to a compliant CSP.',
        'Ensure the tariff structure follows the current ERC PSA rules and approved rate-component templates.',
        'Check affiliate relationships against the EPIRA cross-ownership caps.',
        'Calendar filing of the joint application with the ERC promptly after signing.',
      ],
    },
  },
  {
    name: 'ERC Joint Application for Approval of Power Supply Agreement',
    slug: 'energy-erc-application-psa-approval',
    category: 'regulatory_filing',
    practiceArea: 'energy_resources',
    court: 'Energy Regulatory Commission',
    description:
      'Joint application by the parties to a PSA asking the ERC to approve the contract and its rates, with provisional authority if needed.',
    templateJson: {
      sections: [
        ...caption('Energy Regulatory Commission'),
        parties('applicants', 'Joint Applicants', 'Generation company and distribution utility'),
        textarea('psa_summary', 'Summary of the PSA', 'Capacity, term, tariff, and key terms'),
        textarea('rate_impact', 'Rate Impact on Consumers', 'Estimated generation rate and impact per kWh'),
        textarea('csp_compliance', 'Compliance with Competitive Selection', 'How the PSA was procured'),
        select('provisional_authority', 'Provisional Authority', 'Whether interim approval is sought', ['Prayed for', 'Not prayed for']),
        textarea('confidential_docs', 'Documents for Confidential Treatment', 'Financial models or fuel contracts for which confidentiality is requested', false),
        reliefField('Approval of the PSA and the rates therein'),
      ],
      outputFormat: 'erc_application',
      authorities: [
        `${EPIRA}, Sec. 43 (functions of the ERC)`,
        `${EPIRA}, Sec. 45(b)`,
      ],
      verifyChecklist: [
        'Confirm the current ERC Rules of Practice and Procedure and the ERC’s current documentary checklist for PSA applications.',
        'Comply with jurisdictional requirements: publication in a newspaper of general circulation and furnishing copies to the LGU legislative bodies in the franchise area, with proof.',
        'Verify the application and attach the certification against forum shopping and board authorizations.',
        'Pay filing fees and file through the ERC’s current e-filing channel.',
      ],
    },
  },
  {
    name: 'Renewable Energy Service Contract Application Memo',
    slug: 'energy-re-service-contract-application-memo',
    category: 'opinion',
    practiceArea: 'energy_resources',
    description:
      'Advisory memo on securing a DOE renewable energy service contract, covering qualification, process, incentives and land issues.',
    templateJson: {
      sections: [
        parties('developer', 'Developer', 'Company, ownership structure, nationality'),
        select('resource', 'RE Resource', 'Technology', ['Solar', 'Wind (onshore)', 'Offshore wind', 'Hydro', 'Geothermal', 'Biomass', 'Ocean / tidal']),
        text('project_area', 'Project Area', 'Location and approximate hectarage'),
        text('capacity', 'Proposed Capacity', 'MW'),
        textarea('land_status', 'Land and Permits Status', 'Land classification, ownership, ancestral domain overlap, LGU endorsements'),
        textarea('questions', 'Questions to Address', 'Foreign ownership, incentives, timelines, offtake options'),
      ],
      outputFormat: 'advisory_memo',
      authorities: [
        RE_ACT,
        `${RE_ACT}, Sec. 15 (incentives for RE projects and activities)`,
        'Energy Virtual One-Stop Shop Act (RA 11234)',
      ],
      verifyChecklist: [
        'Confirm current DOE guidelines on RE service contract award (open and competitive selection vs. direct application) for the resource.',
        'Check the current DOJ / DOE position on foreign ownership in RE projects and the specific resource.',
        'Check whether an NCIP certification precondition and FPIC are needed for the area.',
        'Register incentives with the BOI and confirm current fiscal incentive rules.',
      ],
    },
  },
  {
    name: 'Net-Metering Agreement Memo',
    slug: 'energy-net-metering-agreement-memo',
    category: 'opinion',
    practiceArea: 'energy_resources',
    description:
      'Memo advising a customer or developer on connecting a rooftop or behind-the-meter RE system under the net-metering program.',
    templateJson: {
      sections: [
        parties('customer', 'Qualified End-User', 'Customer name and account'),
        text('distribution_utility', 'Distribution Utility', 'DU or electric cooperative'),
        text('system_size', 'RE System Size', 'kWp and technology'),
        select('ownership', 'System Ownership', 'Ownership model', ['Customer-owned', 'Third-party owned / leased', 'Solar PPA with developer']),
        textarea('issues', 'Issues to Address', 'Interconnection, credits, billing, third-party ownership'),
      ],
      outputFormat: 'advisory_memo',
      authorities: [`${RE_ACT}, Sec. 10 (net-metering for renewable energy)`],
      verifyChecklist: [
        'Confirm the current ERC net-metering rules, including the capacity ceiling and the interconnection standards.',
        'Check whether a third-party ownership arrangement is allowed under current ERC / DOE rules.',
        'Confirm the DU’s current net-metering application forms, fees and inspection process.',
      ],
    },
  },
  {
    name: 'MPSA Application Memo',
    slug: 'energy-mpsa-application-memo',
    category: 'opinion',
    practiceArea: 'energy_resources',
    description:
      'Advisory memo on applying for a Mineral Production Sharing Agreement, covering qualification, area limits, government share and social requirements.',
    templateJson: {
      sections: [
        parties('applicant', 'Applicant', 'Company, Filipino equity percentage'),
        text('mineral', 'Mineral and Location', 'Commodity and province/municipality'),
        text('area', 'Applied Area', 'Hectares and tenement status'),
        textarea('prior_rights', 'Prior Rights and Conflicts', 'Existing tenements, ancestral domains, protected areas'),
        textarea('exploration_status', 'Exploration Status', 'Results, feasibility study status'),
        textarea('questions', 'Questions to Address', 'Mode of agreement, fiscal terms, SDMP, permits'),
      ],
      outputFormat: 'advisory_memo',
      authorities: [
        `${MINING_ACT}, Sec. 26 (modes of mineral agreement)`,
        `${MINING_ACT}, Sec. 16 (opening of ancestral lands for mining operations)`,
        '1987 Constitution, Art. XII, Sec. 2',
      ],
      verifyChecklist: [
        'Confirm the current consolidated DENR administrative order implementing RA 7942 and any new mining fiscal regime law.',
        'Check MGB records for conflicting applications and closed/protected areas.',
        'Confirm NCIP certification precondition and FPIC requirements for ancestral domain overlaps.',
        'Confirm LGU endorsement requirements and any provincial ordinances restricting mining.',
      ],
    },
  },
  {
    name: 'Exploration Permit Application Letter',
    slug: 'energy-exploration-permit-application-letter',
    category: 'letter',
    practiceArea: 'energy_resources',
    court: 'Mines and Geosciences Bureau',
    description:
      'Cover letter to the MGB transmitting an exploration permit application with the required technical and financial documents.',
    templateJson: {
      sections: [
        parties('applicant', 'Applicant', 'Company name and representative'),
        text('mgb_office', 'MGB Office', 'Regional office with jurisdiction'),
        text('area', 'Area Applied For', 'Location, hectarage, technical description reference'),
        text('minerals', 'Target Minerals', 'Commodities to be explored'),
        textarea('work_program', 'Exploration Work Program Summary', 'Activities, budget, timeline'),
        textarea('attachments', 'Attachments', 'Corporate documents, financial capability, EWP, maps, ECC/EPEP as applicable'),
      ],
      outputFormat: 'cover_letter',
      authorities: [`${MINING_ACT}, Sec. 20 (exploration permit)`, `${MINING_ACT}, Sec. 21 (terms and conditions of the exploration permit)`],
      verifyChecklist: [
        'Confirm the current MGB checklist of requirements and filing fees.',
        'Confirm area limits per province and per company under current rules.',
        'Secure area clearances from DENR offices and NCIP as required.',
      ],
    },
  },
  {
    name: 'ECC Application Cover Letter and EIS Checklist',
    slug: 'energy-ecc-application-cover-letter',
    category: 'regulatory_filing',
    practiceArea: 'energy_resources',
    court: 'DENR Environmental Management Bureau',
    description:
      'Cover letter to the EMB applying for an Environmental Compliance Certificate, with a checklist of the EIS or IEE documents submitted.',
    templateJson: {
      sections: [
        parties('proponent', 'Project Proponent', 'Company and representative'),
        text('project', 'Project', 'Name, type, capacity and location'),
        select('document_type', 'EIA Document Type', 'Level of assessment', ['Environmental Impact Statement (EIS)', 'Programmatic EIS', 'Initial Environmental Examination (IEE) Report', 'IEE Checklist', 'Project Description for CNC']),
        select('ecp_eca', 'Project Category', 'Classification', ['Environmentally Critical Project (ECP)', 'Located in Environmentally Critical Area (ECA)', 'Both', 'Neither (CNC)']),
        textarea('public_participation', 'Public Participation', 'Scoping, public consultations or hearings held'),
        textarea('attachments', 'Documents Submitted', 'EIS chapters, EMP, EMoP, LGU and stakeholder documents'),
      ],
      outputFormat: 'cover_letter',
      authorities: [
        'Philippine Environmental Impact Statement System (PD 1586), Sec. 4',
        'Proclamation No. 2146 (1981) (environmentally critical projects and areas)',
        'DAO 2003-30 (IRR of the EIS System)',
      ],
      verifyChecklist: [
        'Confirm the current EMB project-thresholds memorandum circular for the project type and the correct processing office (central vs regional).',
        'File through the EMB online ECC application system and keep the reference number.',
        'Ensure the sworn accountability statements of the proponent and preparers are notarized.',
        'Check whether newer DENR issuances have amended the EIA procedural manual.',
      ],
    },
  },
  {
    name: 'Response to DENR-EMB Notice of Violation',
    slug: 'energy-response-emb-notice-of-violation',
    category: 'answer',
    practiceArea: 'energy_resources',
    court: 'DENR-EMB / Pollution Adjudication Board',
    description:
      'Written explanation and position in response to an EMB notice of violation or technical conference notice for air, water or solid-waste violations.',
    templateJson: {
      sections: [
        ...caption('DENR-EMB Regional Office / Pollution Adjudication Board'),
        parties('respondent', 'Respondent Establishment', 'Name, facility address, PCO'),
        date('nov_received', 'Date NOV Received', 'For computing the response period'),
        select('law_violated', 'Law Cited', 'Statute in the NOV', ['Clean Air Act (RA 8749)', 'Clean Water Act (RA 9275)', 'Ecological Solid Waste Management Act (RA 9003)', 'Toxic Substances and Hazardous Wastes Act (RA 6969)', 'PD 1586 (ECC conditions)']),
        textarea('alleged_violations', 'Alleged Violations', 'Findings stated in the NOV'),
        textarea('explanation', 'Explanation and Defenses', 'Sampling issues, permits held, compliance status'),
        textarea('corrective_actions', 'Corrective Actions', 'Measures taken or committed, with timelines'),
        reliefField('E.g., dismissal, reduction of fines, approval of a compliance schedule'),
      ],
      outputFormat: 'nov_response',
      authorities: [
        'Philippine Clean Air Act of 1999 (RA 8749)',
        'Philippine Clean Water Act of 2004 (RA 9275)',
        'Ecological Solid Waste Management Act of 2000 (RA 9003)',
      ],
      verifyChecklist: [
        'Respond within the period in the NOV and attend the technical conference.',
        'Attach current permits (PTO, discharge permit, hazardous waste ID) and self-monitoring reports.',
        'Check the current fine schedule and PAB rules on settlement and compliance schedules.',
        'Have the Pollution Control Officer verify factual statements.',
      ],
    },
  },
  {
    name: 'Petition for Writ of Kalikasan',
    slug: 'energy-petition-writ-of-kalikasan',
    category: 'petition',
    practiceArea: 'energy_resources',
    court: 'Supreme Court / Court of Appeals',
    description:
      'Verified petition for the writ of kalikasan against an unlawful act or omission causing environmental damage affecting two or more cities or provinces.',
    templateJson: {
      sections: [
        ...caption('Supreme Court or any station of the Court of Appeals'),
        parties('petitioners', 'Petitioners', 'Persons, NGOs or POs and their interest'),
        parties('respondents', 'Respondents', 'Public officials or private persons responsible'),
        textarea('environmental_law', 'Environmental Law Violated', 'Statutes, rules or regulations violated'),
        factsField('The act or omission, and the environmental damage of such magnitude as to prejudice life, health or property of inhabitants in two or more cities or provinces'),
        textarea('evidence', 'Evidence', 'Affidavits, technical reports, photographs'),
        select('tepo', 'TEPO', 'Whether a temporary environmental protection order is prayed for', ['Prayed for', 'Not prayed for']),
        reliefField('E.g., permanent cessation, rehabilitation, monitoring'),
      ],
      outputFormat: 'petition',
      authorities: [
        'Rules of Procedure for Environmental Cases (A.M. No. 09-6-8-SC), Part III, Rule 7 (writ of kalikasan)',
        '1987 Constitution, Art. II, Sec. 16 (right to a balanced and healthful ecology)',
      ],
      verifyChecklist: [
        'Verify the petition and include the certification against forum shopping.',
        'Confirm the two-or-more cities/provinces magnitude requirement is supported by evidence.',
        'Confirm docket fee exemption under the environmental rules.',
        'Disclose any pending related cases.',
      ],
    },
  },
  {
    name: 'FPIC and Memorandum of Agreement with Indigenous Peoples Memo',
    slug: 'energy-fpic-moa-indigenous-peoples-memo',
    category: 'opinion',
    practiceArea: 'energy_resources',
    description:
      'Memo guiding a project proponent through the FPIC process and the MOA with affected ICCs/IPs, including benefit sharing.',
    templateJson: {
      sections: [
        parties('proponent', 'Project Proponent', 'Company and project'),
        text('ancestral_domain', 'Ancestral Domain', 'CADT/CALT number or area under claim, and ICC/IP community'),
        textarea('project_activities', 'Project Activities in the Domain', 'Nature and footprint'),
        textarea('benefit_sharing', 'Proposed Benefits', 'Royalties, community development, employment'),
        textarea('issues', 'Issues to Address', 'Timeline, NCIP process, consensus-building, MOA terms'),
      ],
      outputFormat: 'advisory_memo',
      authorities: [
        'Indigenous Peoples’ Rights Act of 1997 (IPRA, RA 8371), Sec. 3(g) (free and prior informed consent)',
        'IPRA (RA 8371), Sec. 59 (certification precondition)',
        `${MINING_ACT}, Sec. 16`,
      ],
      verifyChecklist: [
        'Confirm the current NCIP administrative order on FPIC guidelines and its process timelines.',
        'Respect customary decision-making; avoid any arrangement that could be read as undue influence.',
        'MOA must be validated by the NCIP; budget for the FPIC fund requirements.',
      ],
    },
  },
  {
    name: 'Transmission Line Right-of-Way Easement Agreement',
    slug: 'energy-transmission-row-easement-agreement',
    category: 'contract',
    practiceArea: 'energy_resources',
    description:
      'Agreement granting a utility or developer an easement over private land for transmission or distribution lines, with compensation and restrictions.',
    templateJson: {
      sections: [
        ...contractParties(),
        text('property', 'Property', 'TCT/OCT number, location, area'),
        textarea('easement_area', 'Easement Area and Width', 'Corridor dimensions, tower locations, sketch plan reference'),
        textarea('compensation', 'Compensation', 'Easement fee, damage to crops and improvements, payment terms'),
        textarea('restrictions', 'Restrictions on Owner', 'Height limits, no-build zones, access for maintenance'),
        text('term', 'Term', 'Perpetual, project life, or fixed term'),
        ...executionFields(),
      ],
      outputFormat: 'easement_agreement',
      authorities: [
        'Civil Code, Arts. 613–693 (easements or servitudes)',
        'Right-of-Way Act (RA 10752)',
        EPIRA,
      ],
      verifyChecklist: [
        'Notarize and annotate the easement on the title with the Registry of Deeds.',
        'Confirm the owner’s capacity and spousal consent; check for existing mortgages.',
        'Check the current RA 10752 IRR valuation standards if the alternative is expropriation.',
        'Confirm tax treatment (DST, withholding) of easement payments.',
      ],
    },
  },
  {
    name: 'Extended Producer Responsibility Compliance Plan',
    slug: 'energy-epr-compliance-plan',
    category: 'policy',
    practiceArea: 'energy_resources',
    description:
      'Compliance program for an obligated enterprise to recover plastic packaging footprint under the EPR law, including targets and registration.',
    templateJson: {
      sections: [
        parties('enterprise', 'Obligated Enterprise', 'Company name and total asset size'),
        textarea('plastic_footprint', 'Plastic Packaging Footprint', 'Types and volumes by packaging category'),
        select('compliance_mode', 'Compliance Mode', 'How targets will be met', ['Individual EPR program', 'Through a Producer Responsibility Organization', 'Combination']),
        textarea('recovery_partners', 'Recovery Partners', 'Collectors, recyclers, co-processors'),
        textarea('reduction_measures', 'Reduction and Redesign Measures', 'Product redesign, refill, reuse'),
        textarea('reporting', 'Monitoring and Reporting', 'Audit, documentation, data systems'),
      ],
      outputFormat: 'compliance_plan',
      authorities: [
        'Extended Producer Responsibility Act of 2022 (RA 11898)',
        'Ecological Solid Waste Management Act of 2000 (RA 9003), as amended by RA 11898',
      ],
      verifyChecklist: [
        'Confirm the current recovery target percentage for the compliance year and the asset-size threshold for obligated enterprises.',
        'Register the EPR program with the National Solid Waste Management Commission per current DENR rules.',
        'Confirm third-party audit and annual report deadlines.',
      ],
    },
  },
];
