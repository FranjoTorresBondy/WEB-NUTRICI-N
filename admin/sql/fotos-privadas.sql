-- Fotos de comidas privadas: pacientes solo SUBEN; solo el admin puede verlas (con enlace firmado)
update storage.buckets set public = false where id = 'fotos-comidas';

do $$
declare r record;
begin
  for r in select policyname from pg_policies
           where schemaname = 'storage' and tablename = 'objects'
             and (qual ilike '%fotos-comidas%' or with_check ilike '%fotos-comidas%')
  loop
    execute format('drop policy %I on storage.objects', r.policyname);
  end loop;
end $$;

create policy fotos_paciente_sube on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'fotos-comidas');
create policy fotos_admin_todo on storage.objects for all to authenticated
  using (bucket_id = 'fotos-comidas' and public.es_admin())
  with check (bucket_id = 'fotos-comidas' and public.es_admin());
