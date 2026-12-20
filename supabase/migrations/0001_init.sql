-- ============================================================================
-- 0001_init.sql
-- סכמת בסיס: participants, events, responses
-- מבוסס על אפיון "אתר רישום פשוט לאירועים קבוצתיים", סעיף 7.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- participants
-- ----------------------------------------------------------------------------
create table if not exists participants (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(trim(display_name)) between 2 and 80),
  normalized_name text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists participants_display_name_idx on participants (display_name);
-- unique index כבר נוצר אוטומטית ע"י unique constraint על normalized_name

comment on table participants is 'משתתפים הנרשמים לאירועים. אין אימות - display_name הוא שם חופשי שנבחר/הוקלד.';
comment on column participants.normalized_name is 'שם מנורמל (trim + רווחים כפולים + lower-case) לצורך מניעת כפילויות.';

-- ----------------------------------------------------------------------------
-- events
-- ----------------------------------------------------------------------------
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 160),
  event_date date,
  start_time time,
  location text check (location is null or char_length(location) <= 160),
  description text check (description is null or char_length(description) <= 1000),
  is_open boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists events_display_order_idx on events (display_order);
create index if not exists events_open_date_idx on events (is_open, event_date);
create index if not exists events_deleted_at_idx on events (deleted_at);

comment on table events is 'אירועים חד-פעמיים המוגדרים ע"י מנהל. deleted_at != null => soft delete, מוסתר מהדף הציבורי.';

-- ----------------------------------------------------------------------------
-- responses
-- ----------------------------------------------------------------------------
create table if not exists responses (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references participants(id) on delete cascade,
  event_id uuid not null references events(id) on delete cascade,
  status text not null check (status in ('attending', 'not_attending', 'undecided')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (participant_id, event_id)
);

create index if not exists responses_event_status_idx on responses (event_id, status);
create index if not exists responses_participant_idx on responses (participant_id);

comment on table responses is 'תגובה יחידה לכל שילוב (participant_id, event_id). עדכון סטטוס = upsert על אותה שורה.';

-- ----------------------------------------------------------------------------
-- updated_at trigger
-- ----------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists participants_set_updated_at on participants;
create trigger participants_set_updated_at
  before update on participants
  for each row execute function set_updated_at();

drop trigger if exists events_set_updated_at on events;
create trigger events_set_updated_at
  before update on events
  for each row execute function set_updated_at();

drop trigger if exists responses_set_updated_at on responses;
create trigger responses_set_updated_at
  before update on responses
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- audit log בסיסי לפעולות מנהל (יצירה/מחיקת אירוע, עריכת תגובה, מיזוג משתתפים)
-- ----------------------------------------------------------------------------
create table if not exists admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_email text,
  action text not null,
  details jsonb,
  created_at timestamptz not null default now()
);

comment on table admin_audit_log is 'תיעוד בסיסי של פעולות מנהל, ראו אפיון סעיף 9.';

-- ============================================================================
-- Row Level Security
-- הכתיבה הציבורית (יצירת/עדכון משתתף ותגובה) מתבצעת אך ורק דרך ה-API server-side
-- שמשתמש במפתח service_role, אשר עוקף RLS. לכן אין כאן פוליסות INSERT/UPDATE/DELETE
-- עבור anon/authenticated - ברירת המחדל היא חסימה מוחלטת של כתיבה ישירה מהלקוח.
-- קריאה ציבורית מותרת כדי שהדף הציבורי יוכל לטעון נתונים ישירות אם יבחרו בכך,
-- אך ברירת המחדל במימוש היא קריאה דרך ה-API (bootstrap) גם היא.
-- ============================================================================

alter table participants enable row level security;
alter table events enable row level security;
alter table responses enable row level security;
alter table admin_audit_log enable row level security;

drop policy if exists participants_public_select on participants;
create policy participants_public_select
  on participants for select
  to anon, authenticated
  using (true);

drop policy if exists events_public_select on events;
create policy events_public_select
  on events for select
  to anon, authenticated
  using (deleted_at is null);

drop policy if exists responses_public_select on responses;
create policy responses_public_select
  on responses for select
  to anon, authenticated
  using (true);

-- admin_audit_log: ללא פוליסת select ציבורית - נקרא רק דרך service_role בממשק המנהל.

