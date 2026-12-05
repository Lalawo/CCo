-- Removes the sample rows loaded by deploy/sample-data.sql (everything named "[Mẫu] ...").
-- Sample postings that already received real applications are closed instead of deleted.
BEGIN;
UPDATE job_postings p SET status = 'closed', deleted_at = coalesce(deleted_at, now())
  WHERE company_id IN (SELECT id FROM companies WHERE name LIKE '[Mẫu] %')
    AND EXISTS (SELECT 1 FROM job_applications a WHERE a.job_posting_id = p.id);
DELETE FROM job_postings p
  WHERE company_id IN (SELECT id FROM companies WHERE name LIKE '[Mẫu] %')
    AND NOT EXISTS (SELECT 1 FROM job_applications a WHERE a.job_posting_id = p.id);
DELETE FROM jobs WHERE company_id IN (SELECT id FROM companies WHERE name LIKE '[Mẫu] %');
DELETE FROM internships WHERE company_id IN (SELECT id FROM companies WHERE name LIKE '[Mẫu] %');
DELETE FROM career_fairs WHERE name LIKE '[Mẫu] %';
DELETE FROM schools s WHERE name LIKE '[Mẫu] %'
  AND NOT EXISTS (SELECT 1 FROM job_postings p WHERE p.school_id = s.id);
DELETE FROM companies c WHERE name LIKE '[Mẫu] %'
  AND NOT EXISTS (SELECT 1 FROM job_postings p WHERE p.company_id = c.id);
COMMIT;
