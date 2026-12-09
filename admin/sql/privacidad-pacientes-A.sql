-- PASO A: funciones para que las páginas de paciente lean/guarden SOLO lo suyo, y acceso total para el admin

create or replace function public.leer_registro(p_slug text, p_fecha date)
returns jsonb language sql stable security definer set search_path = public as $$
  select datos from registros_diarios where paciente = p_slug and fecha = p_fecha limit 1
$$;

create or replace function public.guardar_registro(p_slug text, p_fecha date, p_datos jsonb)
returns void language sql security definer set search_path = public as $$
  insert into registros_diarios (paciente, fecha, datos) values (p_slug, p_fecha, p_datos)
  on conflict (paciente, fecha) do update set datos = excluded.datos
$$;

create or replace function public.listar_pesos(p_slug text)
returns setof registros_peso language sql stable security definer set search_path = public as $$
  select * from registros_peso where paciente_slug = p_slug order by fecha
$$;

create or replace function public.guardar_peso(p_slug text, p_id uuid, p_fecha date, p_peso numeric, p_nota text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_id is null then
    insert into registros_peso (paciente_slug, fecha, peso, nota) values (p_slug, p_fecha, p_peso, p_nota);
  else
    update registros_peso set fecha = p_fecha, peso = p_peso, nota = p_nota
      where id = p_id and paciente_slug = p_slug;
  end if;
end $$;

create or replace function public.borrar_peso(p_slug text, p_id uuid)
returns void language sql security definer set search_path = public as $$
  delete from registros_peso where id = p_id and paciente_slug = p_slug
$$;

grant execute on function public.leer_registro(text, date), public.guardar_registro(text, date, jsonb),
  public.listar_pesos(text), public.guardar_peso(text, uuid, date, numeric, text),
  public.borrar_peso(text, uuid) to anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['registros_diarios','registros_peso','registros_fuera',
                           'paciente_historia','paciente_monitoreo','paciente_medidas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists admin_todo on public.%I', t);
    execute format('create policy admin_todo on public.%I for all to authenticated using (public.es_admin()) with check (public.es_admin())', t);
  end loop;
end $$;

notify pgrst, 'reload schema';
