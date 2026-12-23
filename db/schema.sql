-- Schema, roles and Row Level Security. Run by scripts/db-setup.mjs as the admin.
-- Running it again resets the table.

-- 1. Roles ------------------------------------------------------------------
-- catalogue_app is the only role that can log in. It is not a superuser, has no
-- BYPASSRLS, owns no table and has no rights on the table itself.
-- NOINHERIT: it gets the rights of viewer or editor only after SET ROLE.
do $$
begin
  if not exists (select from pg_roles where rolname = 'catalogue_viewer') then
    create role catalogue_viewer nologin;
  end if;
  if not exists (select from pg_roles where rolname = 'catalogue_editor') then
    create role catalogue_editor nologin;
  end if;
  if not exists (select from pg_roles where rolname = 'catalogue_app') then
    create role catalogue_app login noinherit password 'demo_app_password'; -- demo value
  end if;
end $$;

grant catalogue_viewer to catalogue_app with inherit false, set true;
grant catalogue_editor to catalogue_app with inherit false, set true;

-- 2. Table ------------------------------------------------------------------
drop table if exists components;

create table components (
  id            integer generated always as identity primary key,
  part_number   text not null unique,
  name          text not null,
  category      text not null check (category in ('sensor', 'actuator', 'controller', 'connector')),
  manufacturer  text not null,
  description   text not null default '',
  weight_g      integer not null check (weight_g > 0),
  max_temp_c    integer not null,
  published     boolean not null default false,
  version       integer not null default 1, -- goes up by 1 with every save
  updated_at    timestamptz not null default now()
);

-- 3. Rights and Row Level Security -------------------------------------------
grant select on components to catalogue_viewer;
grant select, insert, update on components to catalogue_editor;

alter table components enable row level security;

-- A viewer sees published rows only. Drafts do not exist for a viewer.
create policy viewer_reads_published on components
  for select to catalogue_viewer
  using (published);

-- An editor sees and writes everything.
create policy editor_all on components
  for all to catalogue_editor
  using (true) with check (true);
