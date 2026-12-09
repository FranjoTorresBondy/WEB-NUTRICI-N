-- Fotos de progreso (frontal, perfil derecho, perfil izquierdo, posterior) con fecha
create table if not exists public.progreso_fotos (
  id uuid primary key default gen_random_uuid(),
  paciente text not null,
  fecha date not null,
  vista text not null check (vista in ('frontal','perfil_der','perfil_izq','posterior')),
  url text not null,
  created_at timestamptz default now()
);
create index if not exists progreso_fotos_paciente on public.progreso_fotos (paciente, fecha);
alter table public.progreso_fotos enable row level security;
drop policy if exists admin_todo on public.progreso_fotos;
create policy admin_todo on public.progreso_fotos for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

create or replace function public.listar_progreso(p_slug text)
returns setof public.progreso_fotos language sql stable security definer set search_path = public as $$
  select * from progreso_fotos where paciente = p_slug order by fecha desc, created_at
$$;
create or replace function public.guardar_progreso(p_slug text, p_fecha date, p_vista text, p_url text)
returns void language sql security definer set search_path = public as $$
  insert into progreso_fotos (paciente, fecha, vista, url) values (p_slug, p_fecha, p_vista, p_url)
$$;
create or replace function public.borrar_progreso(p_slug text, p_id uuid)
returns void language sql security definer set search_path = public as $$
  delete from progreso_fotos where id = p_id and paciente = p_slug
$$;
grant execute on function public.listar_progreso(text), public.guardar_progreso(text, date, text, text),
  public.borrar_progreso(text, uuid) to anon, authenticated;

-- Carpeta de fotos: nombres aleatorios imposibles de adivinar; nadie puede listarla
insert into storage.buckets (id, name, public) values ('fotos-progreso', 'fotos-progreso', true)
  on conflict (id) do nothing;
drop policy if exists progreso_paciente_sube on storage.objects;
create policy progreso_paciente_sube on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'fotos-progreso');
drop policy if exists progreso_admin_todo on storage.objects;
create policy progreso_admin_todo on storage.objects for all to authenticated
  using (bucket_id = 'fotos-progreso' and public.es_admin())
  with check (bucket_id = 'fotos-progreso' and public.es_admin());

notify pgrst, 'reload schema';
