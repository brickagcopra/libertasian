/**
 * All drafting-skill templates, by practice area. The seven original
 * litigation templates live in ../pleading-templates.ts and are merged here.
 */
import {
  PRACTICE_AREA_KEYS,
  TEMPLATE_CATEGORIES,
} from '../../../src/modules/pleadings/practice-areas';
import { pleadingTemplates, type PleadingTemplateSeed } from '../pleading-templates';
import { bankingFinanceSkills } from './banking_finance';
import { competitionSkills } from './competition';
import { corporateSkills } from './corporate';
import { criminalSkills } from './criminal';
import { dataPrivacyTechSkills } from './data_privacy_tech';
import { energyResourcesSkills } from './energy_resources';
import { familySkills } from './family';
import { governmentPppElectionSkills } from './government_ppp_election';
import { immigrationSkills } from './immigration';
import { ipSkills } from './ip';
import { laborSkills } from './labor';
import { litigationSkills } from './litigation';
import { maritimeAviationSkills } from './maritime_aviation';
import { realEstateSkills } from './real_estate';
import { taxSkills } from './tax';

export const allDraftingSkills: PleadingTemplateSeed[] = [
  ...pleadingTemplates,
  ...litigationSkills,
  ...criminalSkills,
  ...familySkills,
  ...laborSkills,
  ...immigrationSkills,
  ...corporateSkills,
  ...taxSkills,
  ...bankingFinanceSkills,
  ...realEstateSkills,
  ...competitionSkills,
  ...ipSkills,
  ...dataPrivacyTechSkills,
  ...energyResourcesSkills,
  ...maritimeAviationSkills,
  ...governmentPppElectionSkills,
];

/**
 * Structural checks the database cannot make: returns one message per
 * problem, empty when the catalog is consistent.
 */
export function validateDraftingSkills(skills: PleadingTemplateSeed[]): string[] {
  const problems: string[] = [];
  const categories: readonly string[] = TEMPLATE_CATEGORIES;
  const seen = new Set<string>();

  for (const s of skills) {
    const at = `template "${s.slug}"`;
    if (seen.has(s.slug)) problems.push(`${at}: duplicate slug`);
    seen.add(s.slug);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.slug) || s.slug.length > 100) {
      problems.push(`${at}: slug must be kebab-case, at most 100 chars`);
    }
    if (s.name.length > 255) problems.push(`${at}: name longer than 255`);
    if (!categories.includes(s.category)) {
      problems.push(`${at}: unknown category "${s.category}"`);
    }
    const area = s.practiceArea ?? 'litigation';
    if (!PRACTICE_AREA_KEYS.includes(area)) {
      problems.push(`${at}: unknown practiceArea "${area}"`);
    }
    if (s.court && s.court.length > 255) problems.push(`${at}: court longer than 255`);

    const keys = new Set<string>();
    for (const section of s.templateJson.sections) {
      if (keys.has(section.key)) problems.push(`${at}: duplicate section key "${section.key}"`);
      keys.add(section.key);
      if (section.inputType === 'select' && !section.options?.length) {
        problems.push(`${at}: select "${section.key}" has no options`);
      }
    }
    if (s.templateJson.sections.length === 0) problems.push(`${at}: no sections`);
  }
  return problems;
}
