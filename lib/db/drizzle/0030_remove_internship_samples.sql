-- 0030: nút "Gỡ dữ liệu mẫu" tắt luôn nội dung minh họa của sàn thực tập (INT-26). Thân hàm giữ nguyên như 0014, chỉ thêm dòng tắt cờ.
create or replace function cc_remove_sample_data() returns table (removed_companies integer, removed_postings integer) language plpgsql as $$
begin
  update site_feature_flags set enabled = false, updated_at = now() where key = 'internship_samples';
  update job_postings p set status = 'closed', deleted_at = coalesce(deleted_at, now())
    where company_id in (select id from companies where is_sample)
      and (exists (select 1 from job_applications a where a.job_posting_id = p.id)
        or exists (select 1 from company_internship_offers o where o.job_posting_id = p.id));
  delete from job_postings p using companies c
    where c.id = p.company_id and c.is_sample and p.deleted_at is null;
  get diagnostics removed_postings = row_count;
  delete from jobs where company_id in (select id from companies where is_sample);
  delete from internships where company_id in (select id from companies where is_sample);
  update salary_reports set company_id = null where company_id in (select id from companies where is_sample);
  delete from career_fairs where name like '[Mẫu] %';
  delete from schools s where name like '[Mẫu] %' and not exists (select 1 from job_postings p where p.school_id = s.id);
  delete from companies c where is_sample
    and not exists (select 1 from job_postings p where p.company_id = c.id)
    and not exists (select 1 from company_users u where u.company_id = c.id)
    and not exists (select 1 from internship_placements i where i.company_id = c.id)
    and not exists (select 1 from company_internship_offers o where o.company_id = c.id);
  get diagnostics removed_companies = row_count;
  update companies set status = 'inactive' where is_sample;
  return next;
end $$;
