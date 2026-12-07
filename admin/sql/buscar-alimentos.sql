create or replace function public.buscar_alimentos(q text)
returns setof public.alimentos_db
language sql stable security definer
set search_path = public
set statement_timeout = '10s'
as $$
  (select * from alimentos_db
    where revisar = false and prioridad < 2 and nombre ilike '%' || q || '%'
    order by prioridad, fuente limit 20)
  union all
  (select * from alimentos_db
    where prioridad = 2 and nombre ilike '%' || q || '%'
    limit 20)
$$;
grant execute on function public.buscar_alimentos(text) to anon, authenticated;
