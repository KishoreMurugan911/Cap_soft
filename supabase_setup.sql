-- ====================================================================
-- SUPABASE SETUP — Submission Portal
-- Run this entire script in: Supabase Dashboard → SQL Editor → New Query
-- ====================================================================

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS public.users (
    id          VARCHAR(100)  PRIMARY KEY,
    first_name  VARCHAR(100)  NOT NULL,
    last_name   VARCHAR(100)  NOT NULL,
    organization VARCHAR(255) NOT NULL,
    email       VARCHAR(255)  NOT NULL UNIQUE,
    phone       VARCHAR(50)   NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role        VARCHAR(50)   NOT NULL DEFAULT 'user'
                  CHECK (role IN ('user', 'reviewer', 'admin')),
    status      VARCHAR(50)   NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active', 'inactive')),
    created_at  TIMESTAMPTZ   DEFAULT NOW(),
    updated_at  TIMESTAMPTZ   DEFAULT NOW()
);

-- 2. SESSIONS TABLE
CREATE TABLE IF NOT EXISTS public.sessions (
    id         VARCHAR(100) PRIMARY KEY,
    user_id    VARCHAR(100) REFERENCES public.users(id) ON DELETE CASCADE,
    token      TEXT         NOT NULL UNIQUE,
    login_time TIMESTAMPTZ  DEFAULT NOW()
);

-- 3. SUBMISSIONS TABLE
CREATE TABLE IF NOT EXISTS public.submissions (
    id                  VARCHAR(100) PRIMARY KEY,
    submission_number   VARCHAR(100) NOT NULL UNIQUE,
    user_id             VARCHAR(100) REFERENCES public.users(id) ON DELETE CASCADE,
    title               VARCHAR(255) NOT NULL,
    category            VARCHAR(100) NOT NULL,
    description         TEXT         NOT NULL,
    department          VARCHAR(100) NOT NULL,
    priority            VARCHAR(50)  NOT NULL
                          CHECK (priority IN ('low','medium','high','critical')),
    status              VARCHAR(60)  NOT NULL
                          CHECK (status IN ('Draft','Submitted','Under Review',
                                            'Returned for Correction','Approved',
                                            'Rejected','Archived')),
    remarks             TEXT,
    submitted_at        TIMESTAMPTZ,
    updated_at          TIMESTAMPTZ  DEFAULT NOW(),
    assigned_reviewer_id VARCHAR(100) REFERENCES public.users(id) ON DELETE SET NULL
);

-- 4. SUBMISSION FILES TABLE (metadata; actual files live in Supabase Storage)
CREATE TABLE IF NOT EXISTS public.submission_files (
    id            VARCHAR(100) PRIMARY KEY,
    submission_id VARCHAR(100) REFERENCES public.submissions(id) ON DELETE CASCADE,
    file_name     VARCHAR(255) NOT NULL,
    file_path     VARCHAR(1000) NOT NULL,   -- public URL from Supabase Storage
    file_size     BIGINT       NOT NULL,
    file_type     VARCHAR(100) NOT NULL,
    created_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- 5. COMMENTS TABLE
CREATE TABLE IF NOT EXISTS public.comments (
    id            VARCHAR(100) PRIMARY KEY,
    submission_id VARCHAR(100) REFERENCES public.submissions(id) ON DELETE CASCADE,
    reviewer_id   VARCHAR(100) REFERENCES public.users(id)       ON DELETE CASCADE,
    reviewer_name VARCHAR(200) NOT NULL,
    comment       TEXT         NOT NULL,
    created_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- 6. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id         VARCHAR(100) PRIMARY KEY,
    user_id    VARCHAR(100),
    user_email VARCHAR(255),
    action     VARCHAR(500) NOT NULL,
    timestamp  TIMESTAMPTZ  DEFAULT NOW()
);

-- ────────────────────────────────────────────
-- INDEXES for performance
-- ────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_submissions_user_id         ON public.submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_reviewer        ON public.submissions(assigned_reviewer_id);
CREATE INDEX IF NOT EXISTS idx_sub_files_submission_id    ON public.submission_files(submission_id);
CREATE INDEX IF NOT EXISTS idx_comments_submission_id     ON public.comments(submission_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token             ON public.sessions(token);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp       ON public.audit_logs(timestamp DESC);

-- ────────────────────────────────────────────
-- ROW LEVEL SECURITY (RLS)
-- The Netlify Function uses the service_role key which bypasses RLS.
-- The Storage bucket uses the anon key directly from the browser,
-- so we apply RLS to the storage policies only.
-- ────────────────────────────────────────────
-- Disable RLS on all tables (service_role key handles auth):
ALTER TABLE public.users            DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions         DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions      DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_files DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments         DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs       DISABLE ROW LEVEL SECURITY;

-- ────────────────────────────────────────────
-- SEED DEMO DATA
-- Passwords:  admin123 | reviewer123 | user123
-- Hash algorithm matches the server: hash_{int32}_{first2chars}
-- ────────────────────────────────────────────
INSERT INTO public.users (id, first_name, last_name, organization, email, phone, password_hash, role, status, created_at, updated_at)
VALUES
  ('usr_admin',      'Marcus', 'Chen',      'Acme Enterprise',          'admin@copcorporate.com',    '+1 (555) 019-2834', 'hash_-969161597_ad', 'admin',    'active', '2026-01-10T08:00:00Z', '2026-01-10T08:00:00Z'),
  ('usr_reviewer_1', 'Sarah',  'Jenkins',   'Compliance Dept',           'sarah@copcorporate.com',    '+1 (555) 012-3456', 'hash_2021677322_re', 'reviewer', 'active', '2026-01-12T09:30:00Z', '2026-01-12T09:30:00Z'),
  ('usr_user_1',     'David',  'Miller',    'DevOps & Cloud Solutions',  'david@copcorporate.com',    '+1 (555) 015-6789', 'hash_-234858000_us', 'user',     'active', '2026-01-15T10:00:00Z', '2026-01-15T10:00:00Z'),
  ('usr_user_2',     'Elena',  'Rodriguez', 'Marketing Agency Inc.',      'elena@copcorporate.com',   '+1 (555) 017-4321', 'hash_-234858000_us', 'user',     'active', '2026-02-01T11:00:00Z', '2026-02-01T11:00:00Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.submissions (id, submission_number, user_id, title, category, description, department, priority, status, remarks, submitted_at, updated_at, assigned_reviewer_id)
VALUES
  ('sub_1','SUB-92041','usr_user_1','Cloud Migration Plan v2',    'Infrastructure','Comprehensive design strategy to shift legacy database clusters to modern containerized microservices with minimal downtime.','IT Infrastructure',  'high',    'Under Review',           'Awaiting feedback from Sarah on security group compliance.','2026-06-24T14:30:00Z','2026-06-25T09:15:00Z','usr_reviewer_1'),
  ('sub_2','SUB-92038','usr_user_1','Quarterly Security Audit',   'Compliance',    'Full automated and manual code audit results for our payment gateway integration including dependency vulnerability scans.','Security & Quality',  'critical','Approved',               'All high and medium issues resolved.',                      '2026-06-23T11:00:00Z','2026-06-23T16:45:00Z','usr_reviewer_1'),
  ('sub_3','SUB-92035','usr_user_2','Frontend Rebrand Assets',    'Marketing',     'Vector SVG logos, redesigned typography sheets, and dark/light color palette specifications for the company rebrand.','Creative & Design',   'medium',  'Submitted',              'Uploaded complete design zip file containing Figma export.', '2026-06-22T09:00:00Z','2026-06-22T09:00:00Z', NULL),
  ('sub_4','SUB-92029','usr_user_2','Partner API Documentation',  'Technical',     'Detailed OpenAPI / Swagger specification drafts detailing core B2B endpoint contracts, rate limits, and error schemas.','Product Integration', 'low',    'Rejected',               'Incomplete scope. Missing webhooks parameters documentation. Please re-submit.','2026-06-21T16:20:00Z','2026-06-22T10:30:00Z','usr_reviewer_1'),
  ('sub_5','SUB-92011','usr_user_1','User Authentication RFC',    'Security',      'Request for comments on implementing federated SSO protocols across internal dashboards using secure OAuth flows.','Security & Quality',  'critical','Approved',               'Approved by security team.',                                '2026-06-18T10:15:00Z','2026-06-19T14:00:00Z','usr_reviewer_1'),
  ('sub_6','SUB-91998','usr_user_1','Budget Proposal FY24',       'Finance',       'Proposed operational expenditures for developer tooling licenses, cloud server compute power, and test infrastructure.','Finance Planning',    'medium',  'Returned for Correction','Missing actual quotes from major cloud providers. Please attach.','2026-06-15T08:30:00Z','2026-06-16T12:00:00Z','usr_reviewer_1'),
  ('sub_7','SUB-91985','usr_user_1','Legacy DB Archive Plan',     'Infrastructure','Draft plan to archive database entries older than 5 years into cold S3 storage to speed up database queries.','IT Infrastructure',   'low',    'Draft',                  'Still editing the details of compression parameters.', NULL,'2026-06-28T10:00:00Z', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.submission_files (id, submission_id, file_name, file_path, file_size, file_type, created_at)
VALUES
  ('fil_1','sub_1','cloud-migration-spec-v2.pdf',  '/uploads/cloud-migration-spec-v2.pdf',  1420500,  'application/pdf',   '2026-06-24T14:30:00Z'),
  ('fil_2','sub_2','payment-audit-report.docx',    '/uploads/payment-audit-report.docx',    524000,   'application/vnd.openxmlformats-officedocument.wordprocessingml.document','2026-06-23T11:00:00Z'),
  ('fil_3','sub_3','rebrand-assets.zip',           '/uploads/rebrand-assets.zip',           12582900, 'application/zip',   '2026-06-22T09:00:00Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.comments (id, submission_id, reviewer_id, reviewer_name, comment, created_at)
VALUES
  ('com_1','sub_1','usr_reviewer_1','Sarah Jenkins','The containerized architecture looks excellent, but please elaborate on the replication strategy for the database.','2026-06-25T09:15:00Z'),
  ('com_2','sub_4','usr_reviewer_1','Sarah Jenkins','Rejected because we need a full breakdown of OAuth parameters. Standard credentials fields are not enough.','2026-06-22T10:30:00Z'),
  ('com_3','sub_6','usr_reviewer_1','Sarah Jenkins','Please upload actual quotes in XLSX format from cloud providers so we can reconcile with the general ledger.','2026-06-16T12:00:00Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.audit_logs (id, user_id, user_email, action, timestamp)
VALUES
  ('log_1','usr_admin',   'admin@copcorporate.com',  'System initialized with demo dataset','2026-06-29T08:00:00Z'),
  ('log_2','usr_user_1',  'david@copcorporate.com',  'LoggedIn to system',                  '2026-06-29T10:15:00Z'),
  ('log_3','usr_user_1',  'david@copcorporate.com',  'Created submission SUB-92041',         '2026-06-24T14:30:00Z')
ON CONFLICT (id) DO NOTHING;


-- ====================================================================
-- STORAGE BUCKET SETUP
-- Run this AFTER creating the bucket in the Supabase dashboard:
--   Storage → New bucket → Name: "submissions" → Public: ON
-- ====================================================================

-- Allow any authenticated request (using anon key) to upload to the bucket.
-- The Netlify function uses service_role which always has full access.

INSERT INTO storage.buckets (id, name, public)
VALUES ('submissions', 'submissions', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public read (GET) of all files in the bucket
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'submissions' );

-- Allow anyone with a valid anon key to upload
CREATE POLICY "Authenticated upload"
ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'submissions' );

-- Allow deletion by anyone with a valid anon key (fine-grained auth is in your API)
CREATE POLICY "Authenticated delete"
ON storage.objects FOR DELETE
USING ( bucket_id = 'submissions' );

-- ====================================================================
-- DONE. Your Supabase project is ready.
-- ====================================================================
