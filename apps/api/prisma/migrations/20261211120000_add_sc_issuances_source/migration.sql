-- Data migration: register the Supreme Court issuances source.
--
-- sc.judiciary.gov.ph publishes the Court's issuances (A.M. rules,
-- administrative circulars and orders, memorandum orders, OCA circulars, bar
-- matters, administrative-case resolutions) as WordPress posts, each with the
-- issuance as a PDF. The worker fetcher `sc_issuances`
-- (services/worker-service/src/fetchers/sc_issuances.py) reads the REST API
-- below; the category ids in the URL are the parent categories it maps to
-- document types (57 A.M., 56 administrative circulars, 58 administrative
-- orders, 55 memorandum orders, 59 OCA circulars, 1319 bar matters,
-- 53 resolutions).
--
-- Every statement is idempotent, so a re-run or a database that already holds
-- the rows (seed-sources.ts) is left as it is. The schedule entry is appended
-- only when no `sc_issuances` entry exists, which preserves any admin edits to
-- the other entries.

INSERT INTO "sources" ("id", "name", "type", "domain", "trust_level", "enabled",
                       "fetch_strategy", "created_at", "updated_at")
SELECT gen_random_uuid(), 'Supreme Court Issuances', 'official', 'sc.judiciary.gov.ph',
       'high', true, 'crawler', NOW(), NOW()
 WHERE NOT EXISTS (SELECT 1 FROM "sources" WHERE "domain" = 'sc.judiciary.gov.ph');

INSERT INTO "source_endpoints" ("id", "source_id", "endpoint_url", "content_type_hint",
                                "schedule_cron", "parser_type", "status")
SELECT gen_random_uuid(), s."id",
       'https://sc.judiciary.gov.ph/wp-json/wp/v2/posts?categories=57,56,58,55,59,1319,53',
       'application/pdf', '0 6 * * *', 'sc_issuances', 'active'
  FROM "sources" s
 WHERE s."domain" = 'sc.judiciary.gov.ph'
   AND NOT EXISTS (SELECT 1 FROM "source_endpoints" WHERE "parser_type" = 'sc_issuances')
 ORDER BY s."created_at"
 LIMIT 1;

UPDATE "ai_settings"
   SET "value" = jsonb_set(
         "value"::jsonb,
         '{schedules}',
         COALESCE("value"::jsonb -> 'schedules', '[]'::jsonb)
           || '[{"sourceKey": "sc_issuances", "cron": "0 6 * * *", "enabled": true}]'::jsonb
       ),
       "updated_at" = NOW()
 WHERE "key" = 'ingestion_schedule'
   AND NOT COALESCE("value"::jsonb -> 'schedules', '[]'::jsonb)
           @> '[{"sourceKey": "sc_issuances"}]'::jsonb;
