import { PRACTICE_AREA_KEYS } from './practice-areas';

// Typed require, not import: prisma/ sits outside the API's rootDir (src), so a
// static import would pull the seeds into `tsc -p tsconfig.json`.
interface SkillSeed {
  name: string;
  slug: string;
  category: string;
  practiceArea?: string;
  description: string;
  templateJson: {
    outputFormat: string;
    sections: {
      key: string;
      label: string;
      description: string;
      required: boolean;
      inputType: string;
      options?: string[];
    }[];
    authorities?: string[];
    verifyChecklist?: string[];
  };
}
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { allDraftingSkills, validateDraftingSkills } = require('../../../prisma/seeds/practice-skills') as {
  allDraftingSkills: SkillSeed[];
  validateDraftingSkills: (skills: SkillSeed[]) => string[];
};

/**
 * The seeded drafting-skill catalog is data the generator and both clients
 * trust blindly (category drives the prompt, practiceArea drives the library),
 * so its structure is checked here rather than discovered at seed time.
 */
describe('drafting-skills catalog', () => {
  it('is structurally valid', () => {
    expect(validateDraftingSkills(allDraftingSkills)).toEqual([]);
  });

  it('covers every practice area with at least eight skills', () => {
    const counts = new Map<string, number>();
    for (const s of allDraftingSkills) {
      const area = s.practiceArea ?? 'litigation';
      counts.set(area, (counts.get(area) ?? 0) + 1);
    }
    const thin = PRACTICE_AREA_KEYS.filter((key) => (counts.get(key) ?? 0) < 8);
    expect(thin).toEqual([]);
  });

  it('gives every new skill a verify-before-filing checklist', () => {
    const missing = allDraftingSkills
      .filter((s) => s.practiceArea && s.practiceArea !== 'litigation')
      .filter((s) => (s.templateJson.verifyChecklist ?? []).length === 0)
      .map((s) => s.slug);
    expect(missing).toEqual([]);
  });

  it('reports duplicate slugs, unknown areas and option-less selects', () => {
    const problems = validateDraftingSkills([
      {
        name: 'A',
        slug: 'dup',
        category: 'contract',
        practiceArea: 'astrology',
        description: '',
        templateJson: {
          outputFormat: 'x',
          sections: [{ key: 'k', label: 'K', description: '', required: true, inputType: 'select' }],
        },
      },
      {
        name: 'B',
        slug: 'dup',
        category: 'poem',
        description: '',
        templateJson: { outputFormat: 'x', sections: [] },
      },
    ]);
    expect(problems).toEqual(
      expect.arrayContaining([
        expect.stringContaining('unknown practiceArea "astrology"'),
        expect.stringContaining('select "k" has no options'),
        expect.stringContaining('duplicate slug'),
        expect.stringContaining('unknown category "poem"'),
        expect.stringContaining('no sections'),
      ]),
    );
  });
});
