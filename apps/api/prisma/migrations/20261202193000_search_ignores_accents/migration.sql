-- custom: search ignores accents, so "cafe" finds "café" (defect found in Phase 11 QA).
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE OR REPLACE FUNCTION "content_items_search_vector_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    NEW."search_vector" :=
        setweight(to_tsvector('simple', unaccent(coalesce(NEW."title", ''))), 'A') ||
        setweight(to_tsvector('simple', unaccent(coalesce(NEW."summary", ''))), 'B');
    RETURN NEW;
END;
$$;

-- Recompute the vector for existing rows.
UPDATE "content_items"
SET "search_vector" =
    setweight(to_tsvector('simple', unaccent(coalesce("title", ''))), 'A') ||
    setweight(to_tsvector('simple', unaccent(coalesce("summary", ''))), 'B');
