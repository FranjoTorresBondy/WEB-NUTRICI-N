-- ══════════════════════════════════════════════════════════════════
--  PORTAL UNIFICADO — Ejecutar en Supabase > SQL Editor
--  Vincula auth.users con clientes y habilita acceso del paciente
-- ══════════════════════════════════════════════════════════════════

-- ── 1. Agregar auth_user_id a clientes ──────────────────────────
alter table public.clientes
  add column if not exists auth_user_id uuid references auth.users(id) on delete set null;

create unique index if not exists clientes_auth_user_idx
  on public.clientes (auth_user_id)
  where auth_user_id is not null;

-- ── 2. RLS en clientes: paciente ve solo su fila ─────────────────
-- (ya tiene política para admin autenticado; agregamos la del paciente)
drop policy if exists "Paciente lee su propia fila" on public.clientes;
create policy "Paciente lee su propia fila" on public.clientes
  for select using (auth_user_id = auth.uid());

-- ── 3. RLS en planes_nutricionales: paciente lee su plan ─────────
alter table if exists public.planes_nutricionales enable row level security;

drop policy if exists "Solo autenticados" on public.planes_nutricionales;
create policy "Solo autenticados" on public.planes_nutricionales
  for all using (auth.role() = 'authenticated');

drop policy if exists "Paciente lee su plan" on public.planes_nutricionales;
create policy "Paciente lee su plan" on public.planes_nutricionales
  for select using (
    cliente_id in (
      select id from public.clientes where auth_user_id = auth.uid()
    )
  );

-- ── 4. Tabla registro_diario ─────────────────────────────────────
create table if not exists public.registro_diario (
  id          uuid primary key default gen_random_uuid(),
  cliente_id  uuid not null references public.clientes(id) on delete cascade,
  fecha       date not null default current_date,
  -- Comidas
  desayuno    text,
  media_m     text,
  almuerzo    text,
  media_t     text,
  cena        text,
  pre_entreno text,
  post_entreno text,
  -- Adherencia
  adherencia  integer check (adherencia between 1 and 10),
  -- Agua
  agua_litros numeric(4,1),
  -- Notas del paciente
  nota        text,
  -- Notas del nutricionista (Franjo)
  nota_franjo text,
  -- Estado
  revisado    boolean default false,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  unique (cliente_id, fecha)
);

create index if not exists reg_diario_cliente_fecha_idx
  on public.registro_diario (cliente_id, fecha desc);

alter table public.registro_diario enable row level security;

-- Admin (Franjo) puede todo
drop policy if exists "Solo autenticados" on public.registro_diario;
create policy "Solo autenticados" on public.registro_diario
  for all using (auth.role() = 'authenticated');

-- Paciente lee y escribe sus propios registros
drop policy if exists "Paciente gestiona sus registros" on public.registro_diario;
create policy "Paciente gestiona sus registros" on public.registro_diario
  for all using (
    cliente_id in (
      select id from public.clientes where auth_user_id = auth.uid()
    )
  );

-- ── 5. Trigger updated_at en registro_diario ────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists trg_reg_diario_updated on public.registro_diario;
create trigger trg_reg_diario_updated
  before update on public.registro_diario
  for each row execute function public.set_updated_at();
