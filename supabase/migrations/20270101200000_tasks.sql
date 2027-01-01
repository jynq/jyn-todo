create table jyn_todo.tasks (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(title) between 1 and 500),
  note text not null default '' check (length(note) <= 20000),
  priority smallint not null default 2 check (priority between 1 and 3),
  progress smallint not null default 0 check (progress between 0 and 100 and progress % 10 = 0),
  previous_progress smallint not null default 0 check (previous_progress between 0 and 90),
  position text collate "C" not null,
  deleted boolean not null default false,
  field_dates jsonb not null check (jsonb_typeof(field_dates) = 'object'),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index tasks_user_id_idx on jyn_todo.tasks (user_id);

create table jyn_todo.categories (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 100),
  position text collate "C" not null,
  deleted boolean not null default false,
  field_dates jsonb not null check (jsonb_typeof(field_dates) = 'object'),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index categories_user_id_idx on jyn_todo.categories (user_id);

-- The composite keys keep both sides of a link in the hands of the same user.
create table jyn_todo.task_categories (
  task_id uuid not null,
  category_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position text collate "C" not null,
  deleted boolean not null default false,
  field_dates jsonb not null check (jsonb_typeof(field_dates) = 'object'),
  primary key (task_id, category_id),
  foreign key (task_id, user_id) references jyn_todo.tasks (id, user_id) on delete cascade,
  foreign key (category_id, user_id) references jyn_todo.categories (id, user_id) on delete cascade
);
create index task_categories_user_id_idx on jyn_todo.task_categories (user_id);
create index task_categories_category_id_idx on jyn_todo.task_categories (category_id);

-- field_dates holds the edit time of every field in milliseconds. An update keeps the newer value
-- of each field, so an old change sent late by an offline device cannot undo a newer one.
-- Times from the future are cut to the server time, so a wrong clock cannot block later edits.
create function jyn_todo.merge_fields() returns trigger
language plpgsql set search_path = '' as $$
declare
  server_time bigint := floor(extract(epoch from clock_timestamp()) * 1000);
  sent_row jsonb := to_jsonb(new);
  dates jsonb := '{}';
  field text;
  sent_date bigint;
begin
  for field in select jsonb_object_keys(new.field_dates) loop
    dates := dates || jsonb_build_object(field, least((new.field_dates ->> field)::bigint, server_time));
  end loop;
  if tg_op = 'UPDATE' then
    for field in select jsonb_object_keys(old.field_dates) loop
      sent_date := (dates ->> field)::bigint;
      if sent_date is null or sent_date < (old.field_dates ->> field)::bigint then
        sent_row := jsonb_set(sent_row, array[field], to_jsonb(old) -> field);
        dates := dates || jsonb_build_object(field, old.field_dates -> field);
      end if;
    end loop;
  end if;
  new := jsonb_populate_record(new, sent_row || jsonb_build_object('field_dates', dates));
  return new;
end;
$$;

create trigger merge_fields before insert or update on jyn_todo.tasks
  for each row execute function jyn_todo.merge_fields();
create trigger merge_fields before insert or update on jyn_todo.categories
  for each row execute function jyn_todo.merge_fields();
create trigger merge_fields before insert or update on jyn_todo.task_categories
  for each row execute function jyn_todo.merge_fields();

alter table jyn_todo.tasks enable row level security;
alter table jyn_todo.tasks force row level security;
create policy tasks_own on jyn_todo.tasks for all to authenticated
  using ((select private.is_member('jyn_todo')) and user_id = (select auth.uid()))
  with check ((select private.is_member('jyn_todo')) and user_id = (select auth.uid()));
grant select, insert, update on jyn_todo.tasks to authenticated;

alter table jyn_todo.categories enable row level security;
alter table jyn_todo.categories force row level security;
create policy categories_own on jyn_todo.categories for all to authenticated
  using ((select private.is_member('jyn_todo')) and user_id = (select auth.uid()))
  with check ((select private.is_member('jyn_todo')) and user_id = (select auth.uid()));
grant select, insert, update on jyn_todo.categories to authenticated;

alter table jyn_todo.task_categories enable row level security;
alter table jyn_todo.task_categories force row level security;
create policy task_categories_own on jyn_todo.task_categories for all to authenticated
  using ((select private.is_member('jyn_todo')) and user_id = (select auth.uid()))
  with check ((select private.is_member('jyn_todo')) and user_id = (select auth.uid()));
grant select, insert, update on jyn_todo.task_categories to authenticated;
