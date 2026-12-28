-- i-Solar: tables, and who may see and change what.
--
-- The same four staff roles as the app (site/src/app/staff/store.ts), plus
-- customers and website visitors. Every rule is checked here, in the database,
-- whatever a screen shows. tests/db.mjs tries to break each one.
--
-- Accounts are made only by the server (the service key), never by a browser:
-- it adds the sign-in, then the staff or customer row that points to it.

-- Supabase hands every new table and function to everyone by default. Take that
-- back, then give out exactly what each rule below needs.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Helpers live where the API cannot reach them.
create schema private;

create type public.staff_role as enum ('owner', 'sales', 'installer', 'support');

-- ---------- tables ----------

create table public.staff (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  role public.staff_role not null,
  -- What they sign in with. Only the server writes it.
  email text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  name text not null check (length(trim(name)) between 1 and 80),
  segment text not null check (segment in ('Home', 'Business', 'Factory')),
  area text not null check (length(trim(area)) between 1 and 80),
  phone text not null check (phone ~ '^[0-9+() -]{8,20}$'),
  kwp numeric not null default 0 check (kwp >= 0 and kwp <= 100000),
  status text not null default 'installing' check (status in ('active', 'installing', 'quoted')),
  created_at timestamptz not null default now()
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (length(trim(name)) between 1 and 80),
  phone text not null check (phone ~ '^[0-9+() -]{8,20}$'),
  area text not null check (length(trim(area)) between 1 and 80),
  bill numeric not null check (bill > 0 and bill <= 10000000),
  roof text not null check (roof in ('q.roof.concrete', 'q.roof.clay', 'q.roof.metal', 'q.roof.flat', 'q.roof.unsure')),
  type text not null default '' check (type in ('', 'home', 'company', 'factory')),
  system text not null default '' check (length(system) <= 120),
  message text not null default '' check (length(message) <= 2000),
  consent boolean not null check (consent),
  status text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'won', 'lost')),
  owner uuid references public.staff (id) on delete set null
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  service text not null check (service in ('install', 'cleaning', 'inspection', 'repair')),
  date date not null,
  time text not null check (time in ('am', 'pm')),
  note text not null default '' check (length(note) <= 500),
  status text not null default 'requested' check (status in ('requested', 'confirmed', 'done', 'cancelled')),
  assignee uuid references public.staff (id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.jobs (customer_id);
create index on public.jobs (assignee);

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  type text not null check (type in ('low', 'offline', 'cleaning', 'confirmed', 'summary')),
  date date not null default current_date,
  site text,
  handled boolean not null default false,
  handled_by uuid references public.staff (id) on delete set null,
  handled_at timestamptz
);
create index on public.alerts (customer_id);

create table public.customer_settings (
  customer_id uuid primary key references public.customers (id) on delete cascade,
  whatsapp text[] not null default '{}' check (cardinality(whatsapp) <= 10 and length(array_to_string(whatsapp, '')) <= 200),
  muted text[] not null default '{}' check (muted <@ array['low', 'offline', 'cleaning', 'confirmed', 'summary']),
  tnb_account text not null default '' check (length(tnb_account) <= 30)
);

-- Who did what. Written by the database itself, never by a browser.
create table public.activity (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  who uuid,
  -- Their name at the time, so it survives their removal.
  by_name text not null default '',
  area text not null check (area in ('customers', 'quotes', 'bookings', 'alerts', 'team')),
  action text not null,
  what text not null,
  job_id uuid
);

-- ---------- who is asking ----------
-- These read the tables as their owner, so a rule can ask about another table
-- without going round in circles. A staff member switched off loses access on
-- their very next request, even while their sign-in is still valid.

create function private.role() returns public.staff_role
language sql stable security definer set search_path = '' as $$
  select role from public.staff where id = (select auth.uid()) and active
$$;

create function private.is_one_of(variadic roles public.staff_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.role() = any (roles), false)
$$;

create function private.my_customer() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.customers where user_id = (select auth.uid())
$$;

create function private.on_my_job(customer uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_one_of('installer') and exists (
    select 1 from public.jobs where customer_id = customer and assignee = (select auth.uid()) and status <> 'cancelled')
$$;

create function private.my_job(job uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.jobs where id = job and assignee = (select auth.uid()))
$$;

create function private.today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Kuala_Lumpur')::date
$$;

grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;

-- ---------- rules ----------

revoke all on all tables in schema public from anon, authenticated;
alter table public.staff enable row level security;
alter table public.customers enable row level security;
alter table public.quotes enable row level security;
alter table public.jobs enable row level security;
alter table public.alerts enable row level security;
alter table public.customer_settings enable row level security;
alter table public.activity enable row level security;

-- Staff see the team's names and roles (to show who has a job). Only an owner
-- changes them, and never their own, so there is always an owner left.
grant select, delete on public.staff to authenticated;
grant update (name, role, active) on public.staff to authenticated;
create policy see on public.staff for select to authenticated using (private.role() is not null);
create policy change on public.staff for update to authenticated
  using (private.is_one_of('owner') and id <> (select auth.uid()))
  with check (private.is_one_of('owner') and id <> (select auth.uid()));
create policy remove on public.staff for delete to authenticated
  using (private.is_one_of('owner') and id <> (select auth.uid()));

-- user_id is left out on purpose: only the server ties a sign-in to a customer.
grant select, delete on public.customers to authenticated;
grant insert (name, segment, area, phone, kwp, status) on public.customers to authenticated;
grant update (name, segment, area, phone, kwp, status) on public.customers to authenticated;
create policy see on public.customers for select to authenticated
  using (private.is_one_of('owner', 'sales', 'support') or private.on_my_job(id) or user_id = (select auth.uid()));
create policy add on public.customers for insert to authenticated with check (private.is_one_of('owner', 'sales'));
create policy change on public.customers for update to authenticated using (private.is_one_of('owner')) with check (private.is_one_of('owner'));
create policy remove on public.customers for delete to authenticated using (private.is_one_of('owner'));

-- A website visitor may add a request and can never read one back.
grant insert (name, phone, area, bill, roof, type, system, message, consent) on public.quotes to anon, authenticated;
grant select, delete on public.quotes to authenticated;
grant update (status, owner) on public.quotes to authenticated;
create policy ask on public.quotes for insert to anon, authenticated with check (status = 'new' and owner is null);
create policy see on public.quotes for select to authenticated using (private.is_one_of('owner', 'sales'));
create policy change on public.quotes for update to authenticated using (private.is_one_of('owner', 'sales')) with check (private.is_one_of('owner', 'sales'));
create policy remove on public.quotes for delete to authenticated using (private.is_one_of('owner'));

grant select, delete on public.jobs to authenticated;
grant insert (customer_id, service, date, time, note, status, assignee) on public.jobs to authenticated;
grant update (service, date, time, note, status, assignee) on public.jobs to authenticated;
create policy see on public.jobs for select to authenticated
  using (private.is_one_of('owner', 'support') or (private.is_one_of('installer') and assignee = (select auth.uid())) or customer_id = private.my_customer());
create policy add on public.jobs for insert to authenticated
  with check (
    private.is_one_of('owner', 'support')
    or (customer_id = private.my_customer() and status = 'requested' and assignee is null and service <> 'install' and date >= private.today()));
create policy change on public.jobs for update to authenticated
  using (private.is_one_of('owner', 'support') or (private.is_one_of('installer') and assignee = (select auth.uid())) or customer_id = private.my_customer())
  with check (private.is_one_of('owner', 'support') or (private.is_one_of('installer') and assignee = (select auth.uid())) or customer_id = private.my_customer());
create policy remove on public.jobs for delete to authenticated using (private.is_one_of('owner'));

-- Alerts come from the server. Staff may only mark them handled.
grant select on public.alerts to authenticated;
grant update (handled) on public.alerts to authenticated;
create policy see on public.alerts for select to authenticated
  using (private.is_one_of('owner', 'support') or customer_id = private.my_customer());
create policy handle on public.alerts for update to authenticated
  using (private.is_one_of('owner', 'support')) with check (private.is_one_of('owner', 'support'));

grant select on public.customer_settings to authenticated;
grant insert (customer_id, whatsapp, muted, tnb_account) on public.customer_settings to authenticated;
grant update (whatsapp, muted, tnb_account) on public.customer_settings to authenticated;
create policy see on public.customer_settings for select to authenticated
  using (customer_id = private.my_customer() or private.is_one_of('owner', 'support'));
create policy add on public.customer_settings for insert to authenticated with check (customer_id = private.my_customer());
create policy change on public.customer_settings for update to authenticated
  using (customer_id = private.my_customer()) with check (customer_id = private.my_customer());

-- News only about the parts each role can open; installers, only their own jobs.
grant select on public.activity to authenticated;
create policy see on public.activity for select to authenticated
  using (
    private.is_one_of('owner')
    or (private.is_one_of('sales') and area in ('customers', 'quotes'))
    or (private.is_one_of('support') and area in ('customers', 'bookings', 'alerts'))
    or (private.is_one_of('installer') and area = 'bookings' and private.my_job(job_id)));

-- ---------- what a rule on rows cannot say ----------
-- Who may change which column, and in what direction.

create function private.check_job() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r public.staff_role := private.role();
begin
  if new.assignee is not null and (tg_op = 'INSERT' or new.assignee is distinct from old.assignee)
    and not exists (select 1 from public.staff where id = new.assignee and role = 'installer' and active) then
    raise exception 'only an active installer can be given a job' using errcode = '42501';
  end if;
  -- The server has no signed-in person, and may do anything.
  if tg_op = 'INSERT' or (select auth.uid()) is null or r in ('owner', 'support') then
    return new;
  end if;
  -- Anyone else may change the status and nothing else.
  if (new.service, new.date, new.time, new.note, new.assignee) is distinct from (old.service, old.date, old.time, old.note, old.assignee) then
    raise exception 'you may only change the status of this job' using errcode = '42501';
  end if;
  if new.status = old.status then
    return new;
  end if;
  if r = 'installer' and old.status = 'confirmed' and new.status = 'done' and old.date <= private.today() then
    return new;
  end if;
  if r is null and old.status in ('requested', 'confirmed') and new.status = 'cancelled' and old.date >= private.today() then
    return new;
  end if;
  raise exception 'that change of status is not yours to make' using errcode = '42501';
end $$;
create trigger check_job before insert or update on public.jobs for each row execute function private.check_job();

-- A finished installation means the system is on.
create function private.switch_on() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.service = 'install' and new.status = 'done' then
    update public.customers set status = 'active' where id = new.customer_id and status = 'installing';
  end if;
  return new;
end $$;
create trigger switch_on after insert or update on public.jobs for each row execute function private.switch_on();

create function private.check_quote() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.owner is not null and new.owner is distinct from old.owner
    and not exists (select 1 from public.staff where id = new.owner and role in ('owner', 'sales') and active) then
    raise exception 'only sales or an owner can look after a quotation' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger check_quote before update on public.quotes for each row execute function private.check_quote();

create function private.stamp_alert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.handled is distinct from old.handled then
    new.handled_by := case when new.handled then (select auth.uid()) end;
    new.handled_at := case when new.handled then now() end;
  end if;
  return new;
end $$;
create trigger stamp_alert before update on public.alerts for each row execute function private.stamp_alert();

create function private.name_actor() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.by_name := coalesce(
    (select name from public.staff where id = new.who),
    (select name from public.customers where user_id = new.who), '');
  return new;
end $$;
create trigger name_actor before insert on public.activity for each row execute function private.name_actor();

-- The action names are the app's own wording keys, so it can show them in
-- English, BM or Chinese.
create function private.note_down() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  customer text;
begin
  -- Only what a signed-in person does is news.
  if me is null then
    return coalesce(new, old);
  end if;
  if tg_table_name = 'customers' then
    insert into public.activity (who, area, action, what) values (me, 'customers', 'sf.log.customer', new.name);
  elsif tg_table_name = 'quotes' then
    if new.status is distinct from old.status then
      insert into public.activity (who, area, action, what) values (me, 'quotes', 'sf.log.quote.' || new.status, new.name);
    end if;
    if new.owner is distinct from old.owner then
      insert into public.activity (who, area, action, what)
      values (me, 'quotes', case when new.owner is null then 'sf.log.unassigned' else 'sf.log.assigned' end, new.name || coalesce(' → ' || (select name from public.staff where id = new.owner), ''));
    end if;
  elsif tg_table_name = 'alerts' then
    if new.handled is distinct from old.handled then
      select name into customer from public.customers where id = new.customer_id;
      insert into public.activity (who, area, action, what)
      values (me, 'alerts', case when new.handled then 'sf.log.handled' else 'sf.log.reopened' end, customer);
    end if;
  elsif tg_table_name = 'jobs' then
    select name into customer from public.customers where id = new.customer_id;
    if tg_op = 'INSERT' then
      insert into public.activity (who, area, action, what, job_id) values (me, 'bookings', 'sf.log.booked', customer, new.id);
    else
      if new.assignee is distinct from old.assignee then
        insert into public.activity (who, area, action, what, job_id)
        values (me, 'bookings', case when new.assignee is null then 'sf.log.unassigned' else 'sf.log.assigned' end, customer || coalesce(' → ' || (select name from public.staff where id = new.assignee), ''), new.id);
      end if;
      if new.status is distinct from old.status and new.status in ('confirmed', 'done', 'cancelled') then
        insert into public.activity (who, area, action, what, job_id) values (me, 'bookings', 'sf.log.' || new.status, customer, new.id);
      end if;
    end if;
  elsif tg_table_name = 'staff' then
    if tg_op = 'DELETE' then
      insert into public.activity (who, area, action, what) values (me, 'team', 'sf.log.staffRemoved', old.name);
    elsif new.role is distinct from old.role then
      insert into public.activity (who, area, action, what) values (me, 'team', 'sf.log.role', new.name);
    elsif new.active is distinct from old.active then
      insert into public.activity (who, area, action, what)
      values (me, 'team', case when new.active then 'sf.log.staffAdded' else 'sf.log.staffRemoved' end, new.name);
    end if;
  end if;
  return coalesce(new, old);
end $$;
create trigger note after insert on public.customers for each row execute function private.note_down();
create trigger note after update on public.quotes for each row execute function private.note_down();
create trigger note after update on public.alerts for each row execute function private.note_down();
create trigger note after insert or update on public.jobs for each row execute function private.note_down();
create trigger note after update or delete on public.staff for each row execute function private.note_down();

-- ---------- live updates ----------
-- Staff screens refresh when these change. The same rules decide who hears.
alter publication supabase_realtime add table public.staff, public.customers, public.quotes, public.jobs, public.alerts, public.activity;

-- ---------- uploaded bills ----------
-- Private files, kept under the customer's own folder: <customer id>/<name>.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bills', 'bills', false, 10000000, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

create policy "bills: see" on storage.objects for select to authenticated
  using (bucket_id = 'bills' and ((storage.foldername(name))[1] = private.my_customer()::text or private.is_one_of('owner', 'sales')));
create policy "bills: add" on storage.objects for insert to authenticated
  with check (bucket_id = 'bills' and (storage.foldername(name))[1] = private.my_customer()::text);
create policy "bills: remove" on storage.objects for delete to authenticated
  using (bucket_id = 'bills' and (storage.foldername(name))[1] = private.my_customer()::text);
