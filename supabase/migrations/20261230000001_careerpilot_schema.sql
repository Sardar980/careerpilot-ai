-- CAREERPILOT AI — Complete Production Database Schema, RLS, Indexes & Private Storage
-- Created by Sardar Mobeen • Mobeen Digital Solutions

-- Ensure pgcrypto is available for gen_random_uuid()
create extension if not exists pgcrypto;

-- Private schema for internal trigger helpers (never exposed via PostgREST)
create schema if not exists cp_private;

-- Generic updated_at trigger function
create or replace function cp_private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. User Profiles
create table if not exists public.cp_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  headline text not null default '',
  summary text not null default '',
  phone text not null default '',
  location text not null default '',
  country text not null default '',
  city text not null default '',
  linkedin_url text not null default '',
  github_url text not null default '',
  portfolio_url text not null default '',
  years_experience integer not null default 0 check (years_experience >= 0 and years_experience <= 70),
  education_level text not null default '',
  skills text[] not null default '{}',
  education jsonb not null default '[]'::jsonb,
  experience jsonb not null default '[]'::jsonb,
  certifications jsonb not null default '[]'::jsonb,
  projects jsonb not null default '[]'::jsonb,
  preferred_roles text[] not null default '{}',
  preferred_countries text[] not null default '{}',
  preferred_locations text[] not null default '{}',
  employment_preferences text[] not null default '{}',
  salary_min integer,
  salary_max integer,
  salary_currency text not null default 'USD',
  search_preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists cp_profiles_updated_at on public.cp_profiles;
create trigger cp_profiles_updated_at
  before update on public.cp_profiles
  for each row execute function cp_private.set_updated_at();

-- 2. Resumes (Multi-version CV management)
create table if not exists public.cp_resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  version_label text not null default 'v1.0',
  file_name text not null,
  file_type text not null check (file_type in ('pdf', 'docx')),
  file_size integer not null default 0 check (file_size >= 0),
  storage_path text,
  is_primary boolean not null default false,
  raw_text text not null default '',
  parsed_data jsonb not null default '{}'::jsonb,
  quality_score integer not null default 0 check (quality_score >= 0 and quality_score <= 100),
  ats_score integer not null default 0 check (ats_score >= 0 and ats_score <= 100),
  missing_skills text[] not null default '{}',
  recommendations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cp_resumes_user_id_idx on public.cp_resumes (user_id, created_at desc);

drop trigger if exists cp_resumes_updated_at on public.cp_resumes;
create trigger cp_resumes_updated_at
  before update on public.cp_resumes
  for each row execute function cp_private.set_updated_at();

-- 3. Jobs (Cached real external listings catalog)
create table if not exists public.cp_jobs (
  id uuid primary key default gen_random_uuid(),
  external_id text not null,
  provider text not null,
  title text not null,
  company text not null,
  company_logo text,
  location text not null default 'Remote',
  country text not null default '',
  city text not null default '',
  work_mode text not null default 'remote' check (work_mode in ('remote', 'hybrid', 'onsite')),
  employment_type text not null default 'full-time' check (employment_type in ('full-time', 'part-time', 'contract', 'internship')),
  experience_level text not null default 'mid' check (experience_level in ('entry', 'mid', 'senior', 'lead')),
  salary_min integer,
  salary_max integer,
  salary_currency text not null default 'USD',
  description text not null default '',
  required_skills text[] not null default '{}',
  apply_url text not null,
  company_url text,
  recruiter_email text,
  posted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (provider, external_id)
);

create index if not exists cp_jobs_posted_at_idx on public.cp_jobs (posted_at desc);
create index if not exists cp_jobs_provider_idx on public.cp_jobs (provider);

-- 4. Saved Jobs
create table if not exists public.cp_saved_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_external_id text not null,
  provider text not null,
  job_snapshot jsonb not null default '{}'::jsonb,
  match_score integer not null default 0 check (match_score >= 0 and match_score <= 100),
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, provider, job_external_id)
);

create index if not exists cp_saved_jobs_user_id_idx on public.cp_saved_jobs (user_id, created_at desc);

-- 5. Applications Tracker
create table if not exists public.cp_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid references public.cp_resumes(id) on delete set null,
  job_title text not null,
  company text not null,
  company_url text not null default '',
  location text not null default '',
  work_mode text not null default 'remote',
  salary_range text not null default '',
  apply_url text not null default '',
  provider text not null default 'manual',
  status text not null default 'saved' check (status in ('saved', 'preparing', 'applied', 'interview', 'offer', 'rejected', 'withdrawn')),
  applied_at timestamptz,
  follow_up_date date,
  reminder_note text not null default '',
  recruiter_name text not null default '',
  recruiter_email text not null default '',
  recruiter_role text not null default '',
  notes text not null default '',
  match_score integer not null default 0 check (match_score >= 0 and match_score <= 100),
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cp_applications_user_id_idx on public.cp_applications (user_id, updated_at desc);
create index if not exists cp_applications_resume_id_idx on public.cp_applications (resume_id);
create index if not exists cp_applications_status_idx on public.cp_applications (user_id, status);

drop trigger if exists cp_applications_updated_at on public.cp_applications;
create trigger cp_applications_updated_at
  before update on public.cp_applications
  for each row execute function cp_private.set_updated_at();

-- 6. Cover Letters
create table if not exists public.cp_cover_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  application_id uuid references public.cp_applications(id) on delete set null,
  resume_id uuid references public.cp_resumes(id) on delete set null,
  title text not null,
  company text not null default '',
  job_title text not null default '',
  tone text not null default 'professional',
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cp_cover_letters_user_id_idx on public.cp_cover_letters (user_id, updated_at desc);
create index if not exists cp_cover_letters_application_id_idx on public.cp_cover_letters (application_id);
create index if not exists cp_cover_letters_resume_id_idx on public.cp_cover_letters (resume_id);

drop trigger if exists cp_cover_letters_updated_at on public.cp_cover_letters;
create trigger cp_cover_letters_updated_at
  before update on public.cp_cover_letters
  for each row execute function cp_private.set_updated_at();

-- 7. Notifications
create table if not exists public.cp_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null default 'info' check (type in ('info', 'reminder', 'job_alert', 'resume', 'application')),
  title text not null,
  message text not null,
  action_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists cp_notifications_user_id_idx on public.cp_notifications (user_id, is_read, created_at desc);

-- 8. Saved Searches & Job Alerts
create table if not exists public.cp_saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  filters jsonb not null default '{}'::jsonb,
  alert_enabled boolean not null default true,
  alert_frequency text not null default 'daily' check (alert_frequency in ('instant', 'daily', 'weekly')),
  last_run_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists cp_saved_searches_user_id_idx on public.cp_saved_searches (user_id, created_at desc);

-- 9. User Preferences
create table if not exists public.cp_user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  email_alerts boolean not null default true,
  follow_up_reminders boolean not null default true,
  weekly_digest boolean not null default true,
  profile_discoverable boolean not null default false,
  ai_tone text not null default 'executive',
  default_currency text not null default 'USD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists cp_user_preferences_updated_at on public.cp_user_preferences;
create trigger cp_user_preferences_updated_at
  before update on public.cp_user_preferences
  for each row execute function cp_private.set_updated_at();

-- 10. Activity Logs (Dashboard Recent Activity & Weekly Analytics)
create table if not exists public.cp_activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('resume', 'job', 'application', 'ai', 'profile', 'interview')),
  title text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists cp_activity_logs_user_id_idx on public.cp_activity_logs (user_id, created_at desc);

-- =============================================================================
-- ROW LEVEL SECURITY (Strict per-user ownership, optimized with (select auth.uid()))
-- =============================================================================

alter table public.cp_profiles enable row level security;
alter table public.cp_resumes enable row level security;
alter table public.cp_jobs enable row level security;
alter table public.cp_saved_jobs enable row level security;
alter table public.cp_applications enable row level security;
alter table public.cp_cover_letters enable row level security;
alter table public.cp_notifications enable row level security;
alter table public.cp_saved_searches enable row level security;
alter table public.cp_user_preferences enable row level security;
alter table public.cp_activity_logs enable row level security;

-- Grant table privileges to authenticated role (and select on cp_jobs to anon/authenticated)
grant select, insert, update, delete on public.cp_profiles to authenticated;
grant select, insert, update, delete on public.cp_resumes to authenticated;
grant select on public.cp_jobs to anon, authenticated;
grant select, insert, update, delete on public.cp_saved_jobs to authenticated;
grant select, insert, update, delete on public.cp_applications to authenticated;
grant select, insert, update, delete on public.cp_cover_letters to authenticated;
grant select, insert, update, delete on public.cp_notifications to authenticated;
grant select, insert, update, delete on public.cp_saved_searches to authenticated;
grant select, insert, update, delete on public.cp_user_preferences to authenticated;
grant select, insert, update, delete on public.cp_activity_logs to authenticated;

-- cp_profiles policies
drop policy if exists "cp_profiles_select_own" on public.cp_profiles;
create policy "cp_profiles_select_own" on public.cp_profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "cp_profiles_insert_own" on public.cp_profiles;
create policy "cp_profiles_insert_own" on public.cp_profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "cp_profiles_update_own" on public.cp_profiles;
create policy "cp_profiles_update_own" on public.cp_profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "cp_profiles_delete_own" on public.cp_profiles;
create policy "cp_profiles_delete_own" on public.cp_profiles
  for delete to authenticated
  using ((select auth.uid()) = id);

-- cp_resumes policies
drop policy if exists "cp_resumes_select_own" on public.cp_resumes;
create policy "cp_resumes_select_own" on public.cp_resumes
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "cp_resumes_insert_own" on public.cp_resumes;
create policy "cp_resumes_insert_own" on public.cp_resumes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_resumes_update_own" on public.cp_resumes;
create policy "cp_resumes_update_own" on public.cp_resumes
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_resumes_delete_own" on public.cp_resumes;
create policy "cp_resumes_delete_own" on public.cp_resumes
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- cp_jobs policies (public read of cached real external jobs; writes restricted to service_role)
drop policy if exists "cp_jobs_select_all" on public.cp_jobs;
create policy "cp_jobs_select_all" on public.cp_jobs
  for select to anon, authenticated
  using (true);

-- cp_saved_jobs policies
drop policy if exists "cp_saved_jobs_select_own" on public.cp_saved_jobs;
create policy "cp_saved_jobs_select_own" on public.cp_saved_jobs
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "cp_saved_jobs_insert_own" on public.cp_saved_jobs;
create policy "cp_saved_jobs_insert_own" on public.cp_saved_jobs
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_saved_jobs_update_own" on public.cp_saved_jobs;
create policy "cp_saved_jobs_update_own" on public.cp_saved_jobs
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_saved_jobs_delete_own" on public.cp_saved_jobs;
create policy "cp_saved_jobs_delete_own" on public.cp_saved_jobs
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- cp_applications policies
drop policy if exists "cp_applications_select_own" on public.cp_applications;
create policy "cp_applications_select_own" on public.cp_applications
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "cp_applications_insert_own" on public.cp_applications;
create policy "cp_applications_insert_own" on public.cp_applications
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_applications_update_own" on public.cp_applications;
create policy "cp_applications_update_own" on public.cp_applications
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_applications_delete_own" on public.cp_applications;
create policy "cp_applications_delete_own" on public.cp_applications
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- cp_cover_letters policies
drop policy if exists "cp_cover_letters_select_own" on public.cp_cover_letters;
create policy "cp_cover_letters_select_own" on public.cp_cover_letters
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "cp_cover_letters_insert_own" on public.cp_cover_letters;
create policy "cp_cover_letters_insert_own" on public.cp_cover_letters
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_cover_letters_update_own" on public.cp_cover_letters;
create policy "cp_cover_letters_update_own" on public.cp_cover_letters
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_cover_letters_delete_own" on public.cp_cover_letters;
create policy "cp_cover_letters_delete_own" on public.cp_cover_letters
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- cp_notifications policies
drop policy if exists "cp_notifications_select_own" on public.cp_notifications;
create policy "cp_notifications_select_own" on public.cp_notifications
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "cp_notifications_insert_own" on public.cp_notifications;
create policy "cp_notifications_insert_own" on public.cp_notifications
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_notifications_update_own" on public.cp_notifications;
create policy "cp_notifications_update_own" on public.cp_notifications
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_notifications_delete_own" on public.cp_notifications;
create policy "cp_notifications_delete_own" on public.cp_notifications
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- cp_saved_searches policies
drop policy if exists "cp_saved_searches_select_own" on public.cp_saved_searches;
create policy "cp_saved_searches_select_own" on public.cp_saved_searches
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "cp_saved_searches_insert_own" on public.cp_saved_searches;
create policy "cp_saved_searches_insert_own" on public.cp_saved_searches
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_saved_searches_update_own" on public.cp_saved_searches;
create policy "cp_saved_searches_update_own" on public.cp_saved_searches
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_saved_searches_delete_own" on public.cp_saved_searches;
create policy "cp_saved_searches_delete_own" on public.cp_saved_searches
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- cp_user_preferences policies
drop policy if exists "cp_user_preferences_select_own" on public.cp_user_preferences;
create policy "cp_user_preferences_select_own" on public.cp_user_preferences
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "cp_user_preferences_insert_own" on public.cp_user_preferences;
create policy "cp_user_preferences_insert_own" on public.cp_user_preferences
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_user_preferences_update_own" on public.cp_user_preferences;
create policy "cp_user_preferences_update_own" on public.cp_user_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_user_preferences_delete_own" on public.cp_user_preferences;
create policy "cp_user_preferences_delete_own" on public.cp_user_preferences
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- cp_activity_logs policies
drop policy if exists "cp_activity_logs_select_own" on public.cp_activity_logs;
create policy "cp_activity_logs_select_own" on public.cp_activity_logs
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "cp_activity_logs_insert_own" on public.cp_activity_logs;
create policy "cp_activity_logs_insert_own" on public.cp_activity_logs
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "cp_activity_logs_delete_own" on public.cp_activity_logs;
create policy "cp_activity_logs_delete_own" on public.cp_activity_logs
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- =============================================================================
-- AUTO-BOOTSTRAP PROFILE & PREFERENCES ON NEW USER SIGNUP
-- =============================================================================

create or replace function cp_private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.cp_profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;

  insert into public.cp_user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.cp_notifications (user_id, type, title, message, action_url)
  values (
    new.id,
    'info',
    'Welcome to CareerPilot AI',
    'Upload your CV in the Resume Lab to unlock ATS scoring, personalized job matching, and AI career tools.',
    '/app/resumes'
  );

  return new;
end;
$$;

revoke execute on function cp_private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_careerpilot on auth.users;
create trigger on_auth_user_created_careerpilot
  after insert on auth.users
  for each row execute function cp_private.handle_new_user();

-- =============================================================================
-- PRIVATE RESUME STORAGE BUCKET & STRICT PER-USER RLS POLICIES
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cp-resumes',
  'cp-resumes',
  false,
  10485760,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword'
  ]
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "cp_resumes_storage_select_own" on storage.objects;
create policy "cp_resumes_storage_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'cp-resumes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "cp_resumes_storage_insert_own" on storage.objects;
create policy "cp_resumes_storage_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'cp-resumes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "cp_resumes_storage_update_own" on storage.objects;
create policy "cp_resumes_storage_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'cp-resumes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'cp-resumes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "cp_resumes_storage_delete_own" on storage.objects;
create policy "cp_resumes_storage_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'cp-resumes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
