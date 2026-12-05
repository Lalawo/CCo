ALTER TABLE admission_score_source_hosts
  ADD COLUMN IF NOT EXISTS evidence_url text,
  ADD COLUMN IF NOT EXISTS evidence_title text,
  ADD COLUMN IF NOT EXISTS evidence_excerpt text;

ALTER TABLE admission_score_source_hosts
  DROP CONSTRAINT IF EXISTS admission_score_source_hosts_status_check,
  ADD CONSTRAINT admission_score_source_hosts_status_check
    CHECK (status IN ('pending', 'active', 'disabled')),
  DROP CONSTRAINT IF EXISTS admission_score_source_hosts_evidence_check,
  ADD CONSTRAINT admission_score_source_hosts_evidence_check
    CHECK (
      (evidence_url IS NULL AND evidence_title IS NULL AND evidence_excerpt IS NULL)
      OR (
        evidence_url IS NOT NULL
        AND btrim(evidence_url) <> ''
        AND lower(left(evidence_url, 8)) = 'https://'
        AND evidence_title IS NOT NULL AND btrim(evidence_title) <> ''
        AND evidence_excerpt IS NOT NULL AND btrim(evidence_excerpt) <> ''
      )
    ),
  DROP CONSTRAINT IF EXISTS admission_score_source_hosts_hostname_check,
  ADD CONSTRAINT admission_score_source_hosts_hostname_check
    CHECK (
      char_length(hostname) BETWEEN 4 AND 253
      AND hostname ~ '^[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?([.][A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$'
      AND (hostname ~ '[.][A-Za-z]{2,63}$' OR hostname ~ '[.]xn--[A-Za-z0-9-]{2,59}$')
      AND hostname !~ '^[0-9]{1,3}([.][0-9]{1,3}){3}$'
      AND hostname = lower(hostname)
      AND lower(hostname) NOT LIKE '%.local'
      AND lower(hostname) NOT LIKE '%.internal'
      AND lower(hostname) NOT LIKE '%.localhost'
      AND lower(hostname) NOT LIKE '%.lan'
      AND lower(hostname) NOT LIKE '%.home'
      AND lower(hostname) NOT LIKE '%.test'
      AND lower(hostname) NOT LIKE '%.invalid'
      AND lower(hostname) NOT LIKE '%.example'
      AND lower(hostname) NOT LIKE '%.onion'
    );

ALTER TABLE admission_scores ADD COLUMN IF NOT EXISTS source_excerpt text;

CREATE UNIQUE INDEX IF NOT EXISTS admission_score_source_hosts_id_school_id_unique
  ON admission_score_source_hosts (id, school_id);

ALTER TABLE admission_scores
  DROP CONSTRAINT IF EXISTS admission_scores_source_host_school_fk,
  ADD CONSTRAINT admission_scores_source_host_school_fk
    FOREIGN KEY (source_host_id, school_id)
    REFERENCES admission_score_source_hosts (id, school_id);