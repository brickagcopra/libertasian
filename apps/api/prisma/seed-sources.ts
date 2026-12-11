import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Seed ingestion sources and their endpoints.
 *
 * Source model has no unique constraint on `name`, so we use
 * findFirst + conditional create/update instead of upsert.
 */

interface SourceSeed {
  name: string;
  type: string;
  domain: string;
  trustLevel: string;
  fetchStrategy: string;
  endpoints: EndpointSeed[];
}

interface EndpointSeed {
  endpointUrl: string;
  contentTypeHint: string;
  parserType: string;
  scheduleCron: string;
}

const SOURCES: SourceSeed[] = [
  {
    name: 'Supreme Court E-Library',
    type: 'official',
    domain: 'elibrary.judiciary.gov.ph',
    trustLevel: 'high',
    fetchStrategy: 'crawler',
    endpoints: [
      {
        endpointUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/1',
        contentTypeHint: 'text/html',
        parserType: 'supreme_court_elibrary',
        scheduleCron: '0 2 * * *', // daily at 2 AM
      },
    ],
  },
  {
    name: 'Lawphil',
    type: 'semi_official',
    domain: 'lawphil.net',
    trustLevel: 'medium',
    fetchStrategy: 'crawler',
    endpoints: [
      {
        // {YEAR} is resolved at fetch time by LawphilFetcher to the current
        // calendar year and current_year-1 (see services/worker-service/
        // src/fetchers/lawphil.py::YEAR_PLACEHOLDER). Backfill jobs that
        // pin a specific year supply a fully-qualified URL and bypass the
        // template, so this only affects the daily cron path.
        endpointUrl: 'https://lawphil.net/judjuris/juri{YEAR}/juri{YEAR}.html',
        contentTypeHint: 'text/html',
        parserType: 'lawphil',
        scheduleCron: '0 3 * * *', // daily at 3 AM
      },
    ],
  },
  {
    name: 'Official Gazette',
    type: 'official',
    domain: 'officialgazette.gov.ph',
    trustLevel: 'high',
    fetchStrategy: 'crawler',
    endpoints: [
      {
        endpointUrl: 'https://www.officialgazette.gov.ph/section/laws/executive-issuances/',
        contentTypeHint: 'text/html',
        parserType: 'official_gazette',
        scheduleCron: '0 4 * * *', // daily at 4 AM
      },
    ],
  },
  {
    name: 'Congress of the Philippines',
    type: 'official',
    domain: 'congress.gov.ph',
    trustLevel: 'high',
    fetchStrategy: 'crawler',
    endpoints: [
      {
        endpointUrl: 'https://www.congress.gov.ph/legisdocs/?v=ra',
        contentTypeHint: 'text/html',
        parserType: 'congress',
        scheduleCron: '0 5 * * *', // daily at 5 AM
      },
    ],
  },
  {
    // The Court's own issuances (A.M. rules, circulars, orders, bar matters),
    // posted as WordPress posts with the issuance as a PDF. Category ids are
    // mapped to document types in services/worker-service/src/fetchers/
    // sc_issuances.py. Migration 20261211120000 creates the same rows.
    name: 'Supreme Court Issuances',
    type: 'official',
    domain: 'sc.judiciary.gov.ph',
    trustLevel: 'high',
    fetchStrategy: 'crawler',
    endpoints: [
      {
        endpointUrl:
          'https://sc.judiciary.gov.ph/wp-json/wp/v2/posts?categories=57,56,58,55,59,1319,53',
        contentTypeHint: 'application/pdf',
        parserType: 'sc_issuances',
        scheduleCron: '0 6 * * *', // daily at 6 AM
      },
    ],
  },
];

async function main() {
  console.log('Seeding ingestion sources...');

  for (const sourceSeed of SOURCES) {
    // Find existing by name + domain (closest to unique identity)
    const existing = await prisma.source.findFirst({
      where: { name: sourceSeed.name, domain: sourceSeed.domain },
    });

    let sourceId: string;

    if (existing) {
      // Update existing source
      await prisma.source.update({
        where: { id: existing.id },
        data: {
          type: sourceSeed.type,
          trustLevel: sourceSeed.trustLevel,
          fetchStrategy: sourceSeed.fetchStrategy,
          enabled: true,
        },
      });
      sourceId = existing.id;
      console.log(`  Updated source: ${sourceSeed.name} (${sourceId})`);
    } else {
      // Create new source
      const created = await prisma.source.create({
        data: {
          name: sourceSeed.name,
          type: sourceSeed.type,
          domain: sourceSeed.domain,
          trustLevel: sourceSeed.trustLevel,
          fetchStrategy: sourceSeed.fetchStrategy,
          enabled: true,
        },
      });
      sourceId = created.id;
      console.log(`  Created source: ${sourceSeed.name} (${sourceId})`);
    }

    // Seed endpoints for this source
    for (const epSeed of sourceSeed.endpoints) {
      const existingEp = await prisma.sourceEndpoint.findFirst({
        where: {
          sourceId,
          parserType: epSeed.parserType,
          endpointUrl: epSeed.endpointUrl,
        },
      });

      if (existingEp) {
        await prisma.sourceEndpoint.update({
          where: { id: existingEp.id },
          data: {
            contentTypeHint: epSeed.contentTypeHint,
            scheduleCron: epSeed.scheduleCron,
            status: 'active',
          },
        });
        console.log(`    Updated endpoint: ${epSeed.parserType} (${existingEp.id})`);
      } else {
        const createdEp = await prisma.sourceEndpoint.create({
          data: {
            sourceId,
            endpointUrl: epSeed.endpointUrl,
            contentTypeHint: epSeed.contentTypeHint,
            parserType: epSeed.parserType,
            scheduleCron: epSeed.scheduleCron,
            status: 'active',
          },
        });
        console.log(`    Created endpoint: ${epSeed.parserType} (${createdEp.id})`);
      }
    }
  }

  console.log(`Done. ${SOURCES.length} sources seeded.`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
