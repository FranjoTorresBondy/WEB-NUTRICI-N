-- Las páginas de paciente entran sin cuenta (clave anon): necesitan leer la base de alimentos
drop policy if exists "Lectura anonima alimentos" on public.alimentos_db;
create policy "Lectura anonima alimentos" on public.alimentos_db
  for select to anon using (revisar = false);
