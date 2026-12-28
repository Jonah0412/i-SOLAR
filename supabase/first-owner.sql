-- The first owner, once, on a new project. Everyone else is added in the app.
-- 1. Supabase dashboard > Authentication > Users > Add user (tick auto confirm).
-- 2. Put that email and your name below, then run this in the SQL editor.
insert into public.staff (id, name, role, email)
select id, 'Your name', 'owner', email from auth.users where email = 'you@example.com';
