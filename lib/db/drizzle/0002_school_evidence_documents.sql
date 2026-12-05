CREATE TABLE IF NOT EXISTS school_evidence_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id integer NOT NULL REFERENCES schools(id),
  entity_type text NOT NULL CHECK (entity_type IN ('school_profile', 'school_campus', 'school_unit', 'school_contact')),
  entity_id text,
  file_name text NOT NULL,
  object_path text NOT NULL UNIQUE,
  content_type text NOT NULL CHECK (content_type IN ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes integer NOT NULL CHECK (size_bytes BETWEEN 1 AND 20971520),
  uploaded_by_user_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS school_evidence_documents_tenant_entity
  ON school_evidence_documents (school_id, entity_type, entity_id);
