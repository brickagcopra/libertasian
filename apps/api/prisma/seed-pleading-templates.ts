/**
 * Seed script for drafting-skill (pleading) templates across all practice
 * areas. Idempotent: upserts by slug.
 * Run: pnpm --filter api seed:pleading-templates
 */

import { PrismaClient, type Prisma } from '@prisma/client';
import { allDraftingSkills, validateDraftingSkills } from './seeds/practice-skills';

const prisma = new PrismaClient();

async function main() {
  const problems = validateDraftingSkills(allDraftingSkills);
  if (problems.length > 0) {
    throw new Error(`Template catalog is invalid:\n  ${problems.join('\n  ')}`);
  }

  console.log(`Seeding ${allDraftingSkills.length} drafting-skill templates...`);
  let created = 0;
  let updated = 0;

  for (const template of allDraftingSkills) {
    const data = {
      name: template.name,
      category: template.category,
      practiceArea: template.practiceArea ?? 'litigation',
      court: template.court ?? null,
      description: template.description,
      // Plain JSON data; the interface's optional fields only trip Prisma's
      // index-signature JSON type.
      templateJson: template.templateJson as unknown as Prisma.InputJsonObject,
      isActive: true,
    };
    const existing = await prisma.pleadingTemplate.findUnique({
      where: { slug: template.slug },
      select: { id: true },
    });
    await prisma.pleadingTemplate.upsert({
      where: { slug: template.slug },
      update: data,
      create: { slug: template.slug, ...data },
    });
    if (existing) updated += 1;
    else created += 1;
  }

  console.log(`Done. ${created} created, ${updated} updated.`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
