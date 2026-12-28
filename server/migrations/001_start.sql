-- Times are timestamptz. Every rule that must never break is a constraint or a unique index, not only code.

create table users (
  id            uuid primary key default gen_random_uuid(),
  firebase_uid  text unique,                       -- null after the account is deleted
  email_hash    text not null unique,              -- keeps limits and bans when someone deletes and joins again
  name          text not null,
  area          text not null default 'মিরপুর ১০',
  phone         text check (phone ~ '^01[3-9][0-9]{8}$'),
  whatsapp      boolean not null default false,
  role          text not null default 'user' check (role in ('user', 'admin')),
  id_status     text not null default 'none' check (id_status in ('none', 'pending', 'approved', 'unreadable', 'rejected')),
  suspended     boolean not null default false,
  given         integer not null default 0 check (given >= 0),
  no_shows      integer not null default 0 check (no_shows >= 0),
  blocked_until timestamptz,
  agreed_at     timestamptz not null,              -- 18 or older, and the rules
  created_at    timestamptz not null default now(),
  deleted_at    timestamptz
);

create table id_checks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users (id),
  kind        text not null check (kind in ('student', 'nid')),
  photo_key   text,                                -- set to null as soon as a decision is made
  status      text not null default 'pending' check (status in ('pending', 'approved', 'unreadable', 'rejected')),
  number_hash text,                                -- HMAC of the card number, never the number
  decided_by  uuid references users (id),
  decided_at  timestamptz,
  created_at  timestamptz not null default now(),
  check (status = 'pending' or photo_key is null)
);
create unique index id_checks_one_pending on id_checks (user_id) where status = 'pending';
create unique index id_checks_one_person_per_card on id_checks (number_hash) where status = 'approved' and number_hash is not null;

create table posts (
  id                  uuid primary key default gen_random_uuid(),
  donor_id            uuid not null references users (id),
  title               text not null check (char_length(title) between 2 and 60),
  category            text not null check (category in ('laptop', 'book', 'furniture', 'clothes', 'other')),
  condition           text not null check (condition in ('new', 'good', 'fair', 'repair')),
  description         text not null check (char_length(description) between 5 and 800),
  included            text[] not null default '{}',
  photos              text[] not null check (cardinality(photos) between 1 and 5),
  area                text not null,
  times               text[] not null,
  pickup_days         integer not null check (pickup_days in (3, 5, 7, 14)),
  status              text not null check (status in ('held', 'needs_change', 'rejected', 'live', 'paused', 'expired', 'reserved', 'given', 'completed', 'deleted')),
  review_note         text,
  created_at          timestamptz not null default now(),
  select_opens_at     timestamptz not null,
  expires_at          timestamptz not null,
  views               integer not null default 0,
  shares              integer not null default 0,
  selected_request_id uuid,
  pickup_by           timestamptz,
  given_at            timestamptz,
  completed_by        text check (completed_by in ('receiver', 'timeout', 'team')),
  completed_at        timestamptz,
  thanks              text,
  check ((status in ('reserved', 'given', 'completed')) = (selected_request_id is not null))
);
create index posts_feed on posts (created_at desc) where status = 'live';
create index posts_by_donor on posts (donor_id, created_at desc);
create index posts_held on posts (created_at) where status = 'held';

create table requests (
  id              uuid primary key default gen_random_uuid(),
  post_id         uuid not null references posts (id),
  user_id         uuid not null references users (id),
  for_relative    boolean not null default false,
  relation        text,
  who             text not null,
  reasons         text[] not null default '{}',
  note            text not null default '' check (char_length(note) <= 300),
  area            text not null,
  received_before integer not null default 0,
  status          text not null default 'pending' check (status in ('pending', 'selected', 'given', 'received', 'not_received', 'no_show_check', 'no_show', 'not_selected', 'withdrawn', 'cancelled')),
  ai_flag         text,
  number_problem  text,
  selected_at     timestamptz,
  counts          boolean not null default false,  -- uses up this person's monthly limit
  check_at        timestamptz,
  reply           text,
  created_at      timestamptz not null default now()
);
create unique index requests_one_active on requests (post_id, user_id) where status not in ('withdrawn', 'cancelled');
create unique index requests_one_chosen on requests (post_id) where status in ('selected', 'given', 'received');
create index requests_by_user on requests (user_id, created_at desc);
create index requests_no_show on requests (check_at) where status = 'no_show_check';
alter table posts add foreign key (selected_request_id) references requests (id);

create table notices (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  icon    text not null, title text not null, body text not null, href text,
  read    boolean not null default false,
  at      timestamptz not null default now()
);
create index notices_by_user on notices (user_id, at desc);

create table blocks (
  user_id uuid not null references users (id), target_id uuid not null references users (id),
  at timestamptz not null default now(), primary key (user_id, target_id), check (user_id <> target_id)
);
create index blocks_reverse on blocks (target_id);

create table reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id), target_id uuid references users (id), post_id uuid references posts (id),
  reason text not null, note text not null default '', status text not null default 'open' check (status in ('open', 'closed')),
  decided_by uuid references users (id), decided_at timestamptz, created_at timestamptz not null default now()
);
create index reports_open on reports (created_at) where status = 'open';

create table appeals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id), what text not null, text text not null,
  status text not null default 'open' check (status in ('open', 'closed')), answer text,
  decided_by uuid references users (id), decided_at timestamptz, created_at timestamptz not null default now()
);
create index appeals_open on appeals (created_at) where status = 'open';

create table reminders (user_id uuid not null references users (id) on delete cascade, what text not null, at timestamptz not null default now(), primary key (user_id, what));

create table uploads (
  key text primary key, user_id uuid not null references users (id), kind text not null check (kind in ('item', 'id')),
  used boolean not null default false, at timestamptz not null default now()
);
create index uploads_unused on uploads (at) where not used;

-- Who decided what, for every action by the team.
create table audit (id bigint generated always as identity primary key, admin_id uuid not null references users (id), action text not null, target text not null, detail jsonb not null default '{}', at timestamptz not null default now());

-- Random keys made inside the database, so no person ever has to handle them.
create table secrets (name text primary key, value text not null);
insert into secrets values ('hash', encode(sha256((gen_random_uuid()::text || gen_random_uuid()::text)::bytea), 'hex'));
