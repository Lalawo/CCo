-- 0037: kết quả sau tốt nghiệp, đến dự sự kiện, đơn hàng dịch vụ, khách hàng tiềm năng, khảo sát hài lòng, yêu cầu hỗ trợ (specs/10-thong-ke-tuyen-dung.md, phần G).
-- Only new tables and one new column. Nothing existing is changed or removed; safe to run again.
BEGIN;

-- ── Trường ──────────────────────────────────────────────────────────────────
ALTER TABLE org_event_registrations ADD COLUMN IF NOT EXISTS attended_at timestamptz;

-- What a graduate does now, as the school knows it. No row: not known yet.
CREATE TABLE IF NOT EXISTS graduate_outcomes (
  student_id integer PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  school_id integer NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  status text NOT NULL,
  same_field boolean,
  source text NOT NULL DEFAULT 'survey',
  note text,
  recorded_by bigint REFERENCES users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT graduate_outcomes_status_check CHECK (status IN ('employed', 'service', 'military', 'further_study', 'seeking', 'not_seeking')),
  CONSTRAINT graduate_outcomes_source_check CHECK (source IN ('survey', 'school', 'platform'))
);
CREATE INDEX IF NOT EXISTS graduate_outcomes_school ON graduate_outcomes (school_id);
CREATE INDEX IF NOT EXISTS students_school_year ON students (school_id, graduation_year);

-- ── Doanh thu và khách hàng ─────────────────────────────────────────────────
-- What a company bought, entered by platform admins. Every order covers a span of days, one-off services included.
-- The name is kept, so revenue does not change when a company is removed from the directory.
CREATE TABLE IF NOT EXISTS service_orders (
  id bigserial PRIMARY KEY,
  company_id integer REFERENCES companies(id) ON DELETE SET NULL,
  company_name text NOT NULL,
  product text NOT NULL,
  plan_name text NOT NULL,
  amount_vnd bigint NOT NULL,
  refunded_vnd bigint NOT NULL DEFAULT 0,
  refunded_on date,
  status text NOT NULL DEFAULT 'pending',
  ordered_on date NOT NULL,
  paid_on date,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  note text,
  created_by bigint REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT service_orders_product_check CHECK (product IN ('posting', 'vip', 'subscription', 'advertising', 'other')),
  CONSTRAINT service_orders_status_check CHECK (status IN ('pending', 'paid', 'cancelled')),
  CONSTRAINT service_orders_paid_check CHECK ((status = 'paid') = (paid_on IS NOT NULL)),
  CONSTRAINT service_orders_amount_check CHECK (amount_vnd > 0 AND refunded_vnd BETWEEN 0 AND amount_vnd),
  CONSTRAINT service_orders_refund_check CHECK ((refunded_vnd > 0) = (refunded_on IS NOT NULL) AND (refunded_vnd = 0 OR status = 'paid')),
  CONSTRAINT service_orders_span_check CHECK (ends_on >= starts_on)
);
CREATE INDEX IF NOT EXISTS service_orders_company ON service_orders (company_id, starts_on);
CREATE INDEX IF NOT EXISTS service_orders_paid ON service_orders (paid_on) WHERE status = 'paid';

CREATE TABLE IF NOT EXISTS sales_leads (
  id bigserial PRIMARY KEY,
  company_id integer REFERENCES companies(id) ON DELETE SET NULL,
  company_name text NOT NULL,
  contact text,
  source text NOT NULL DEFAULT 'other',
  status text NOT NULL DEFAULT 'new',
  opened_on date NOT NULL,
  note text,
  created_by bigint REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sales_leads_status_check CHECK (status IN ('new', 'contacted', 'proposal', 'won', 'lost'))
);
CREATE INDEX IF NOT EXISTS sales_leads_opened ON sales_leads (opened_on);

-- Assumptions a person has to enter: the platform's gross margin (%), what one hire is worth to a company (đồng).
CREATE TABLE IF NOT EXISTS analytics_settings (
  key text NOT NULL,
  company_id integer REFERENCES companies(id) ON DELETE CASCADE,
  value numeric(16, 2) NOT NULL,
  updated_by bigint REFERENCES users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT analytics_settings_key_check CHECK ((key = 'gross_margin' AND company_id IS NULL AND value > 0 AND value <= 100) OR (key = 'hire_value' AND company_id IS NOT NULL AND value > 0))
);
CREATE UNIQUE INDEX IF NOT EXISTS analytics_settings_once ON analytics_settings (key, coalesce(company_id, 0));

-- ── Khảo sát một câu ────────────────────────────────────────────────────────
-- The candidate once the application has a result, the employer once somebody was hired. One answer each per application.
CREATE TABLE IF NOT EXISTS satisfaction_responses (
  id bigserial PRIMARY KEY,
  audience text NOT NULL,
  application_id bigint NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
  user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  score smallint NOT NULL,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT satisfaction_responses_audience_check CHECK (audience IN ('candidate', 'employer')),
  CONSTRAINT satisfaction_responses_score_check CHECK (score BETWEEN 1 AND 5)
);
CREATE UNIQUE INDEX IF NOT EXISTS satisfaction_responses_once ON satisfaction_responses (audience, application_id);
CREATE INDEX IF NOT EXISTS satisfaction_responses_time ON satisfaction_responses (audience, created_at);

-- ── Yêu cầu hỗ trợ ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS support_tickets (
  id bigserial PRIMARY KEY,
  company_id integer NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_by bigint REFERENCES users(id) ON DELETE SET NULL,
  topic text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  due_at timestamptz NOT NULL,
  reply text,
  closed_at timestamptz,
  closed_by bigint REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT support_tickets_topic_check CHECK (topic IN ('posting', 'candidates', 'account', 'billing', 'other')),
  CONSTRAINT support_tickets_status_check CHECK (status IN ('open', 'closed')),
  CONSTRAINT support_tickets_closed_check CHECK ((status = 'closed') = (closed_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS support_tickets_company ON support_tickets (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS support_tickets_open ON support_tickets (due_at) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS support_tickets_closed ON support_tickets (closed_at) WHERE status = 'closed';

COMMIT;
