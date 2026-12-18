-- Rutinas publicadas desde admin/entrenamiento.html: la página /paciente/<slug> las lee de aquí
create table if not exists public.entrenos_web (
  slug text primary key,
  datos jsonb not null,
  publicado boolean not null default true,
  updated_at timestamptz default now()
);
alter table public.entrenos_web enable row level security;
drop policy if exists admin_todo on public.entrenos_web;
create policy admin_todo on public.entrenos_web for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

create or replace function public.leer_entreno_web(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select datos from entrenos_web where slug = p_slug and publicado
$$;
grant execute on function public.leer_entreno_web(text) to anon, authenticated;

notify pgrst, 'reload schema';
