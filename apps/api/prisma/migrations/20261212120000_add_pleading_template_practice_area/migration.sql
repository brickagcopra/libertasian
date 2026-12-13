-- Drafting skills: group pleading templates by practice area.
-- Existing templates are litigation pleadings, so the default backfills them.
ALTER TABLE "pleading_templates"
  ADD COLUMN "practice_area" VARCHAR(50) NOT NULL DEFAULT 'litigation';

CREATE INDEX "idx_pleading_templates_practice_area"
  ON "pleading_templates"("practice_area", "is_active");
