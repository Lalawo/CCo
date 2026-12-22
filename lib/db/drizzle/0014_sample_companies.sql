-- Đánh dấu doanh nghiệp mẫu để ẩn khỏi số liệu, chặn ứng tuyển và gỡ được một lần. Chỉ thêm mới.
alter table companies add column if not exists is_sample boolean not null default false;
update companies set is_sample = true where name like '[Mẫu] %' and not is_sample;

-- Gỡ toàn bộ dữ liệu mẫu. Tin mẫu cũ lỡ có hồ sơ ứng tuyển thật thì đóng lại, không xóa, để ứng viên còn xem được đơn.
create or replace function cc_remove_sample_data() returns table (removed_companies integer, removed_postings integer) language plpgsql as $$
begin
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
