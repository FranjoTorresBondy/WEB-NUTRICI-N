-- PASO B (después de publicar el código): quitar todo acceso público directo a las tablas de pacientes
do $$
declare r record;
begin
  for r in select tablename, policyname from pg_policies
           where schemaname = 'public'
             and tablename in ('registros_diarios','registros_peso','registros_fuera',
                               'paciente_historia','paciente_monitoreo','paciente_medidas')
             and policyname <> 'admin_todo'
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- "Comer fuera": el paciente solo puede AGREGAR (no leer)
create policy paciente_agrega on public.registros_fuera for insert to anon, authenticated with check (true);
