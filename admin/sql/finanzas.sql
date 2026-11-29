-- ══════════════════════════════════════════
--  TABLA: ingresos
--  Ejecutar en Supabase > SQL Editor
-- ══════════════════════════════════════════

create table if not exists public.ingresos (
  id         uuid primary key default gen_random_uuid(),
  fecha      date not null,
  monto      numeric(10,2) not null,
  moneda     text not null default 'PEN' check (moneda in ('PEN','USD')),
  concepto   text not null,
  metodo     text not null check (metodo in ('Yape','Plin','Transferencia','Efectivo','Tarjeta','Otro')),
  paciente   text,
  created_at timestamptz default now()
);

create index if not exists ingresos_fecha_idx on public.ingresos (fecha);

alter table public.ingresos enable row level security;

create policy "Solo autenticados" on public.ingresos
  for all using (auth.role() = 'authenticated');
