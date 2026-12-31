-- =============================================================================
-- Greetty — Neon Postgres Schema (DDL Source of Truth)
-- Run this script once in the Neon SQL Editor before starting the app.
-- Note: Do NOT overwrite this with `drizzle-kit push`, because Drizzle does not
-- emit `DEFERRABLE INITIALLY DEFERRED` on `pages(card_id, position)`.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TYPE fold_type AS ENUM ('single','bifold','trifold','gatefold','accordion');
CREATE TYPE page_role AS ENUM ('flat','front_cover','inside','back_cover');

CREATE TABLE users (
  id           TEXT PRIMARY KEY,          -- Clerk user ID
  username     TEXT NOT NULL UNIQUE,
  display_name TEXT,
  avatar_url   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX users_username_search ON users USING gin (username gin_trgm_ops);
CREATE INDEX users_name_search ON users USING gin (display_name gin_trgm_ops);

CREATE TABLE cards (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL DEFAULT 'Untitled card',
  fold          fold_type NOT NULL DEFAULT 'single',
  width_mm      INT NOT NULL DEFAULT 127 CHECK (width_mm > 0),
  height_mm     INT NOT NULL DEFAULT 178 CHECK (height_mm > 0),
  is_public     BOOLEAN NOT NULL DEFAULT false,
  share_slug    TEXT NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
  thumbnail_url TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX cards_owner_idx ON cards (owner_id, updated_at DESC);

CREATE TABLE pages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id    UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  position   INT NOT NULL,
  role       page_role NOT NULL DEFAULT 'flat',
  content    JSONB NOT NULL DEFAULT '{"background":"#ffffff","elements":[]}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (card_id, position) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE assets (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id   TEXT REFERENCES users(id) ON DELETE CASCADE,  -- NULL = built-in
  kind       TEXT NOT NULL CHECK (kind IN ('image','sticker','font','audio')),
  url        TEXT NOT NULL,
  bytes      INT NOT NULL DEFAULT 0 CHECK (bytes >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX assets_owner_idx ON assets (owner_id);

CREATE TABLE notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id    UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  read_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE templates (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  category      TEXT NOT NULL,
  tags          TEXT[] NOT NULL DEFAULT '{}',
  fold          fold_type NOT NULL,
  width_mm      INT NOT NULL CHECK (width_mm > 0),
  height_mm     INT NOT NULL CHECK (height_mm > 0),
  orientation   TEXT NOT NULL DEFAULT 'portrait' CHECK (orientation IN ('portrait', 'landscape', 'square')),
  author_name   TEXT NOT NULL DEFAULT 'Greetty Studio',
  pages         JSONB NOT NULL,
  thumbnail_url TEXT,
  is_featured   BOOLEAN NOT NULL DEFAULT false,
  is_published  BOOLEAN NOT NULL DEFAULT false,
  is_premium    BOOLEAN NOT NULL DEFAULT false,
  version       INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  usage_count   INT NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  created_by    TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX templates_published_category_idx ON templates (is_published, category, updated_at DESC);
CREATE INDEX templates_popular_idx ON templates (is_published, usage_count DESC);
CREATE INDEX templates_featured_idx ON templates (is_published, is_featured) WHERE is_published = true AND is_featured = true;
CREATE INDEX templates_tags_gin_idx ON templates USING gin (tags);
CREATE INDEX templates_name_trgm_idx ON templates USING gin (name gin_trgm_ops);
CREATE INDEX templates_description_trgm_idx ON templates USING gin (description gin_trgm_ops);

CREATE TABLE template_favorites (
  template_id UUID NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (template_id, user_id)
);
CREATE INDEX template_favorites_user_idx ON template_favorites (user_id, created_at DESC);

CREATE TABLE card_shares (
  card_id   UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shared_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (card_id, user_id)
);
CREATE INDEX card_shares_user_idx ON card_shares (user_id, shared_at DESC);

CREATE TABLE likes (
  card_id    UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (card_id, user_id)
);

CREATE TABLE comments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id    UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body       TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX comments_card_idx ON comments (card_id, created_at);

CREATE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER cards_updated BEFORE UPDATE ON cards
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER pages_updated BEFORE UPDATE ON pages
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER templates_updated BEFORE UPDATE ON templates
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
