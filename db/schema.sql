-- =========================================================
-- حارس — المخطط الأول
-- Postgres 14+ · يُطبق بـnpm run db:migrate
-- =========================================================

-- مفيش extensions: كل حاجة مبنية على Postgres القياسي،
-- عشان تشتغل على Neon وPGlite بنفس النص.

-- ---------- الأنواع ----------

do $$ begin
    create type user_role as enum ('owner', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
    create type verify_method as enum ('dns_txt', 'html_file', 'meta_tag');
exception when duplicate_object then null; end $$;

do $$ begin
    create type site_status as enum ('pending_verification', 'verified', 'unreachable', 'blocked', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
    create type scan_status as enum ('queued', 'running', 'succeeded', 'partial', 'failed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
    create type scan_trigger as enum ('manual', 'scheduled', 'api');
exception when duplicate_object then null; end $$;

do $$ begin
    create type check_status as enum ('pass', 'warn', 'fail', 'error', 'skipped');
exception when duplicate_object then null; end $$;

do $$ begin
    create type severity as enum ('critical', 'high', 'medium', 'low', 'info');
exception when duplicate_object then null; end $$;

do $$ begin
    create type finding_state as enum ('open', 'fixed', 'ignored');
exception when duplicate_object then null; end $$;

do $$ begin
    create type plan_code as enum ('free', 'monthly', 'yearly');
exception when duplicate_object then null; end $$;

-- ---------- الحساب ----------

create table if not exists users (
    id                uuid primary key default gen_random_uuid(),
    email             text not null,
    password_hash     text not null,
    name              text,
    locale            text not null default 'ar',
    role              user_role not null default 'owner',
    email_verified_at timestamptz,
    totp_secret       text,
    created_at        timestamptz not null default now(),
    deleted_at        timestamptz
);

create table if not exists sessions (
    id         uuid primary key default gen_random_uuid(),
    user_id    uuid not null references users(id) on delete cascade,
    token_hash text not null unique,
    expires_at timestamptz not null,
    ip         inet,
    user_agent text,
    created_at timestamptz not null default now()
);

create table if not exists email_tokens (
    id         uuid primary key default gen_random_uuid(),
    user_id    uuid not null references users(id) on delete cascade,
    kind       text not null check (kind in ('verify_email', 'reset_password')),
    token_hash text not null unique,
    expires_at timestamptz not null,
    used_at    timestamptz,
    created_at timestamptz not null default now()
);

-- ---------- المواقع ----------

create table if not exists sites (
    id                  uuid primary key default gen_random_uuid(),
    user_id             uuid not null references users(id) on delete cascade,
    hostname            text not null,
    display_name        text,
    status              site_status not null default 'pending_verification',
    verified_at         timestamptz,
    verification_method verify_method,
    verify_token_hash   text not null,
    verify_expires_at   timestamptz not null,
    next_scan_at        timestamptz,
    scan_interval_days  int not null default 7,
    notify_score_drop   boolean not null default true,
    created_at          timestamptz not null default now(),
    deleted_at          timestamptz,
    unique (user_id, hostname)
);

create table if not exists site_verifications (
    id         uuid primary key default gen_random_uuid(),
    site_id    uuid not null references sites(id) on delete cascade,
    method     verify_method not null,
    status     check_status not null,
    evidence   jsonb not null default '{}'::jsonb,
    ip         inet,
    checked_at timestamptz not null default now()
);

-- ---------- الفحوصات ----------

create table if not exists scans (
    id             uuid primary key default gen_random_uuid(),
    site_id        uuid not null references sites(id) on delete cascade,
    status         scan_status not null default 'queued',
    trigger        scan_trigger not null,
    score          smallint check (score is null or (score >= 0 and score <= 100)),
    grade          char(1) check (grade is null or grade in ('A', 'B', 'C', 'D', 'F')),
    capped_by      text,
    engine_version text not null,
    started_at     timestamptz,
    finished_at    timestamptz,
    duration_ms    int,
    request_count  int,
    error_code     text,
    error_message  text,
    created_at     timestamptz not null default now()
);

create table if not exists scan_checks (
    id            uuid primary key default gen_random_uuid(),
    scan_id       uuid not null references scans(id) on delete cascade,
    category      text not null,
    status        check_status not null,
    score_awarded smallint not null default 0,
    score_max     smallint not null,
    evidence      jsonb not null default '{}'::jsonb,
    unique (scan_id, category)
);

create table if not exists findings (
    id              uuid primary key default gen_random_uuid(),
    scan_id         uuid not null references scans(id) on delete cascade,
    site_id         uuid not null references sites(id) on delete cascade,
    code            text not null,
    category        text not null,
    severity        severity not null,
    title_ar        text not null,
    detail          jsonb not null default '{}'::jsonb,
    evidence        jsonb not null default '{}'::jsonb,
    state           finding_state not null default 'open',
    first_seen_scan uuid references scans(id),
    last_seen_scan  uuid references scans(id),
    created_at      timestamptz not null default now()
);

create table if not exists ai_explanations (
    id             uuid primary key default gen_random_uuid(),
    finding_code   text not null,
    evidence_hash  text not null,
    prompt_version text not null,
    model          text not null,
    body           jsonb not null,
    tokens_in      int not null default 0,
    tokens_out     int not null default 0,
    created_at     timestamptz not null default now(),
    unique (finding_code, evidence_hash, prompt_version)
);

-- ---------- المفاتيح والباقات ----------

create table if not exists api_keys (
    id           uuid primary key default gen_random_uuid(),
    user_id      uuid not null references users(id) on delete cascade,
    name         text not null,
    prefix       text not null,
    key_hash     text not null unique,
    scopes       text[] not null default '{read}',
    last_used_at timestamptz,
    revoked_at   timestamptz,
    created_at   timestamptz not null default now()
);

create table if not exists plans (
    code                plan_code primary key,
    name_ar             text not null,
    price_egp           int not null default 0,
    max_sites           int not null,
    scan_interval_days  int not null,
    scans_per_month     int not null,
    api_calls_per_month int not null,
    features            jsonb not null default '{}'::jsonb
);

insert into plans (code, name_ar, price_egp, max_sites, scan_interval_days, scans_per_month, api_calls_per_month)
values
    ('free',    'مجاني', 0,    1, 7,  8,    100),
    ('monthly', 'شهري',  199,  5, 1,  150,  5000),
    ('yearly',  'سنوي',  1990, 5, 1,  1800, 60000)
on conflict (code) do nothing;

create table if not exists subscriptions (
    id                 uuid primary key default gen_random_uuid(),
    user_id            uuid not null references users(id) on delete cascade,
    plan_code          plan_code not null references plans(code),
    status             text not null check (status in ('active', 'past_due', 'canceled')),
    provider           text,
    provider_ref       text,
    current_period_end timestamptz,
    created_at         timestamptz not null default now()
);

create table if not exists usage_counters (
    user_id uuid not null references users(id) on delete cascade,
    kind    text not null check (kind in ('scan', 'ai_call', 'api_call')),
    period  date not null,
    used    int not null default 0,
    primary key (user_id, kind, period)
);

-- ---------- التنبيهات والسجل ----------

create table if not exists notifications (
    id         uuid primary key default gen_random_uuid(),
    user_id    uuid not null references users(id) on delete cascade,
    site_id    uuid references sites(id) on delete cascade,
    kind       text not null check (kind in ('score_drop', 'new_critical', 'scan_failed', 'verify_ok')),
    payload    jsonb not null default '{}'::jsonb,
    read_at    timestamptz,
    emailed_at timestamptz,
    created_at timestamptz not null default now()
);

create table if not exists domain_blocklist (
    domain     text primary key,
    reason     text not null,
    source     text not null check (source in ('owner_request', 'platform', 'legal', 'abuse')),
    created_at timestamptz not null default now()
);

create table if not exists audit_log (
    id         bigserial primary key,
    actor_id   uuid references users(id),
    action     text not null,
    target     text,
    meta       jsonb not null default '{}'::jsonb,
    ip         inet,
    created_at timestamptz not null default now()
);

-- ---------- الفهارس ----------

-- الإيميل والنطاق بيتخزنوا lowercase من التطبيق، والفهرس بيضمن ده على مستوى الداتا
create unique index if not exists users_email_lower_idx on users (lower(email));
create index if not exists sites_user_idx on sites (user_id) where deleted_at is null;
create index if not exists scans_site_idx on scans (site_id, created_at desc);
create index if not exists scans_queue_idx on scans (created_at) where status = 'queued';
create unique index if not exists scans_one_active_idx on scans (site_id) where status in ('queued', 'running');
create index if not exists findings_scan_idx on findings (scan_id);
create index if not exists findings_site_code_idx on findings (site_id, code, last_seen_scan);
create index if not exists notifications_unread_idx on notifications (user_id, created_at desc) where read_at is null;
create index if not exists api_keys_user_idx on api_keys (user_id) where revoked_at is null;
create index if not exists sessions_user_idx on sessions (user_id, expires_at);
create index if not exists site_verifications_site_idx on site_verifications (site_id, checked_at desc);
