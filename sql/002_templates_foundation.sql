-- =============================================================================
-- Migration 002: Greetty Template Foundation
-- Safe & idempotent: preserves all existing tables and rows.
-- Run via DATABASE_URL_UNPOOLED (direct connection) or Neon SQL Editor.
-- =============================================================================

ALTER TABLE templates
  ADD COLUMN IF NOT EXISTS slug         TEXT,
  ADD COLUMN IF NOT EXISTS description  TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tags         TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS orientation  TEXT NOT NULL DEFAULT 'portrait',
  ADD COLUMN IF NOT EXISTS author_name  TEXT NOT NULL DEFAULT 'Greetty Studio',
  ADD COLUMN IF NOT EXISTS is_featured  BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_premium   BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS version      INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS usage_count  INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS created_by   TEXT REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at   TIMESTAMPTZ NOT NULL DEFAULT now();

UPDATE templates
SET slug = trim(both '-' from lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'))) || '-' || left(id::text, 8)
WHERE slug IS NULL;

ALTER TABLE templates
  ALTER COLUMN slug SET NOT NULL;

DO $$ BEGIN
  ALTER TABLE templates ADD CONSTRAINT templates_slug_key UNIQUE (slug);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE templates ADD CONSTRAINT templates_orientation_check CHECK (orientation IN ('portrait', 'landscape', 'square'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE templates ADD CONSTRAINT templates_usage_count_check CHECK (usage_count >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE templates ADD CONSTRAINT templates_version_check CHECK (version >= 1);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE templates ADD CONSTRAINT templates_dimensions_check CHECK (width_mm > 0 AND height_mm > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS templates_published_category_idx
  ON templates (is_published, category, updated_at DESC);

CREATE INDEX IF NOT EXISTS templates_popular_idx
  ON templates (is_published, usage_count DESC);

CREATE INDEX IF NOT EXISTS templates_featured_idx
  ON templates (is_published, is_featured)
  WHERE is_published = true AND is_featured = true;

CREATE INDEX IF NOT EXISTS templates_tags_gin_idx
  ON templates USING gin (tags);

CREATE INDEX IF NOT EXISTS templates_name_trgm_idx
  ON templates USING gin (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS templates_description_trgm_idx
  ON templates USING gin (description gin_trgm_ops);

DROP TRIGGER IF EXISTS templates_updated ON templates;
CREATE TRIGGER templates_updated BEFORE UPDATE ON templates
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS template_favorites (
  template_id UUID NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (template_id, user_id)
);

CREATE INDEX IF NOT EXISTS template_favorites_user_idx
  ON template_favorites (user_id, created_at DESC);
