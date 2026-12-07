-- 1) Mostrar los 348 que estaban en revisión
update public.alimentos_db set revisar = false where revisar = true;

-- 2) Columnas para la base USA (porción de etiqueta y unidad g/ml) y orden de búsqueda
alter table public.alimentos_db add column if not exists porcion_g numeric;
alter table public.alimentos_db add column if not exists unidad text default 'g';
alter table public.alimentos_db add column if not exists prioridad smallint default 1;
alter table public.alimentos_db alter column nombre type text;
alter table public.alimentos_db alter column categoria type text;
update public.alimentos_db set prioridad = 0 where fuente = 'curado';

-- 3) Búsqueda rápida por texto (necesaria con 420 mil alimentos)
create extension if not exists pg_trgm;
create index if not exists alimentos_db_nombre_trgm on public.alimentos_db using gin (nombre gin_trgm_ops);
