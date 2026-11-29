-- ══════════════════════════════════════════
--  TABLA: citas
--  Ejecutar en Supabase > SQL Editor
-- ══════════════════════════════════════════

create table if not exists public.citas (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  paciente_id uuid references public.clientes(id) on delete set null,
  fecha       date not null,
  hora        time not null,
  duracion    integer not null default 60,  -- minutos
  tipo        text not null check (tipo in ('primera','control','entrega','otra')),
  modalidad   text not null check (modalidad in ('online','presencial')),
  nota        text,
  estado      text check (estado in ('cancelada')),
  created_at  timestamptz default now()
);

-- Índice para consultas por fecha
create index if not exists citas_fecha_idx on public.citas (fecha);

-- RLS: solo el dueño de la cuenta ve sus citas
alter table public.citas enable row level security;

create policy "Solo autenticados" on public.citas
  for all using (auth.role() = 'authenticated');
