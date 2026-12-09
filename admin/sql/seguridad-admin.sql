begin;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;

insert into public.admins (user_id)
select id from auth.users where lower(email) = lower('TU_CORREO_DE_ADMIN')
on conflict do nothing;

do $$
begin
  if not exists (select 1 from public.admins) then
    raise exception 'Ese correo no existe como usuario. No se cambio nada.';
  end if;
end $$;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

do $$
declare p record;
begin
  for p in
    select tablename, policyname, with_check from pg_policies
    where schemaname = 'public'
      and not (tablename = 'alimentos_db' and cmd = 'SELECT')
      and (regexp_replace(coalesce(qual, ''), '\s|[()]', '', 'g') = 'auth.role=''authenticated''::text'
        or regexp_replace(coalesce(with_check, ''), '\s|[()]', '', 'g') = 'auth.role=''authenticated''::text')
  loop
    if (select cmd from pg_policies where schemaname = 'public' and tablename = p.tablename and policyname = p.policyname) = 'INSERT' then
      execute format('alter policy %I on public.%I with check (public.es_admin())', p.policyname, p.tablename);
    elsif p.with_check is null then
      execute format('alter policy %I on public.%I using (public.es_admin())', p.policyname, p.tablename);
    else
      execute format('alter policy %I on public.%I using (public.es_admin()) with check (public.es_admin())', p.policyname, p.tablename);
    end if;
  end loop;
end $$;

commit;

select tablename, policyname, cmd, roles::text as roles,
       coalesce(qual, '-') as lee, coalesce(with_check, '-') as escribe
from pg_policies
where schemaname = 'public'
  and coalesce(qual, '') not like '%es_admin%'
  and coalesce(with_check, '') not like '%es_admin%'
order by 1, 2;
