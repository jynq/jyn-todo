begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'member-a@test.local'),
  ('00000000-0000-4000-8000-00000000000b', 'member-b@test.local'),
  ('00000000-0000-4000-8000-00000000000c', 'outsider@test.local');
insert into private.app_members (app, user_id) values
  ('jyn_todo', '00000000-0000-4000-8000-00000000000a'),
  ('jyn_todo', '00000000-0000-4000-8000-00000000000b');

create function pg_temp.check(name text, passed boolean) returns void language plpgsql as $$
begin
  if passed is not true then raise exception 'FAILED: %', name; end if;
  raise notice 'ok: %', name;
end $$;

create function pg_temp.refused(name text, command text) returns void language plpgsql as $$
begin
  begin
    execute command;
  exception when insufficient_privilege or foreign_key_violation then
    raise notice 'ok: %', name;
    return;
  end;
  raise exception 'FAILED: %', name;
end $$;

create function pg_temp.sign_in(letter text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-8000-00000000000' || letter, 'role', 'authenticated')::text, true);
$$;

set local role authenticated;

select pg_temp.sign_in('a');
insert into jyn_todo.tasks (id, title, position, field_dates) values
  ('10000000-0000-4000-8000-000000000001', 'task', 'a0', '{"title": 100, "note": 100, "progress": 100}');
insert into jyn_todo.categories (id, name, position, field_dates) values
  ('20000000-0000-4000-8000-000000000001', 'category', 'a0', '{"name": 100}');
insert into jyn_todo.task_categories (task_id, category_id, position, field_dates) values
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'a0', '{"position": 100}');
select pg_temp.check('a member reads own rows', (select count(*) = 1 from jyn_todo.task_categories));

update jyn_todo.tasks set title = 'newer', note = 'older', field_dates = '{"title": 200, "note": 50}';
select pg_temp.check('newer title wins, older note is ignored', (select title = 'newer' and note = '' from jyn_todo.tasks));
select pg_temp.check('dates are merged',
  (select field_dates = '{"title": 200, "note": 100, "progress": 100}' from jyn_todo.tasks));
update jyn_todo.tasks set progress = 50, field_dates = '{"title": 200}';
select pg_temp.check('a field sent without its date does not change', (select progress = 0 from jyn_todo.tasks));
update jyn_todo.tasks set title = 'future', field_dates = '{"title": 99999999999999}';
select pg_temp.check('a future date is cut to the server time',
  (select title = 'future' and (field_dates ->> 'title')::bigint <= extract(epoch from clock_timestamp()) * 1000 from jyn_todo.tasks));
select pg_temp.refused('a member cannot create rows for someone else',
  $$insert into jyn_todo.tasks (id, user_id, title, position, field_dates) values
    (gen_random_uuid(), '00000000-0000-4000-8000-00000000000b', 'x', 'a0', '{}')$$);
select pg_temp.refused('rows are marked as deleted, never removed', 'delete from jyn_todo.tasks');

select pg_temp.sign_in('b');
select pg_temp.check('another member sees nothing',
  (select count(*) = 0 from jyn_todo.tasks) and (select count(*) = 0 from jyn_todo.categories)
  and (select count(*) = 0 from jyn_todo.task_categories));
insert into jyn_todo.categories (id, name, position, field_dates) values
  ('20000000-0000-4000-8000-000000000002', 'other', 'a0', '{}');
select pg_temp.refused('a task of another member cannot be linked',
  $$insert into jyn_todo.task_categories (task_id, category_id, position, field_dates) values
    ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'a0', '{}')$$);

select pg_temp.sign_in('c');
select pg_temp.refused('an account without access cannot write',
  $$insert into jyn_todo.tasks (id, title, position, field_dates) values (gen_random_uuid(), 'x', 'a0', '{}')$$);

set local role anon;
select pg_temp.refused('a visitor cannot read', 'select * from jyn_todo.tasks');

reset role;
select pg_temp.check('every table has forced row level security',
  (select count(*) = 3 and bool_and(relrowsecurity and relforcerowsecurity) from pg_class
    where relnamespace = 'jyn_todo'::regnamespace and relkind = 'r'));
rollback;
