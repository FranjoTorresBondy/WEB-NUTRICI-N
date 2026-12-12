-- Planes publicados desde el armador: la página /paciente/<slug> los lee de aquí
create table if not exists public.planes_web (
  slug text primary key,
  cliente_id uuid,
  datos jsonb not null,
  publicado boolean not null default false,
  updated_at timestamptz default now()
);
alter table public.planes_web enable row level security;
drop policy if exists admin_todo on public.planes_web;
create policy admin_todo on public.planes_web for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

create or replace function public.leer_plan_web(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select datos from planes_web where slug = p_slug and publicado
$$;
grant execute on function public.leer_plan_web(text) to anon, authenticated;

-- Enlace web de cada cliente del admin
alter table public.clientes add column if not exists slug text unique;

notify pgrst, 'reload schema';
