CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS "knowledge_chunks" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "organizations"("id") ON DELETE restrict,
  "source_type" text NOT NULL,
  "source_id" uuid NOT NULL,
  "version_id" uuid NOT NULL,
  "version_number" integer DEFAULT 1 NOT NULL,
  "department_id" uuid REFERENCES "departments"("id") ON DELETE set null,
  "category" text DEFAULT 'other' NOT NULL,
  "title" text NOT NULL,
  "section_heading" text,
  "page_number" integer,
  "chunk_index" integer NOT NULL,
  "content" text NOT NULL,
  "content_hash" text NOT NULL,
  "embedding" vector(768),
  "is_active" boolean DEFAULT true NOT NULL,
  "metadata_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "knowledge_chunks_org_active_idx"
  ON "knowledge_chunks" ("organization_id", "is_active", "source_type");

CREATE INDEX IF NOT EXISTS "knowledge_chunks_org_source_idx"
  ON "knowledge_chunks" ("organization_id", "source_id");

CREATE INDEX IF NOT EXISTS "knowledge_chunks_embedding_hnsw_idx"
  ON "knowledge_chunks" USING hnsw ("embedding" vector_cosine_ops);

CREATE INDEX IF NOT EXISTS "knowledge_chunks_fts_idx"
  ON "knowledge_chunks" USING gin (
    to_tsvector('english', "title" || ' ' || coalesce("section_heading", '') || ' ' || "content")
  );
