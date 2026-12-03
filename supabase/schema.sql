
-- supabase/schema.sql
-- Esquema de la base de datos de AquaChile.
-- Puede ejecutarse varias veces sin duplicar las tablas.

-- 1) Numeración legible: SOL-001, SOL-002, ...
create sequence if not exists public.solicitudes_numero_seq;

-- 2) Tabla de solicitudes
create table if not exists public.solicitudes (
  id text primary key
    default ('SOL-' || lpad(nextval('public.solicitudes_numero_seq')::text, 3, '0')),
  candidato text not null,
  email text,
  familia_cargo text not null,
  cargo text not null,
  cv_path text,
  estado text not null default 'Pendiente'
    check (estado in ('Pendiente', 'En Proceso', 'Completada')),
  fecha_solicitud date not null default current_date,
  created_at timestamptz not null default now()
);

-- Mantiene la columna email en bases de datos creadas anteriormente.
alter table public.solicitudes
add column if not exists email text;

-- 3) Tabla de evaluaciones
create table if not exists public.evaluaciones (
  id bigint generated always as identity primary key,
  solicitud_id text not null unique
    references public.solicitudes (id) on delete cascade,
  resultado text not null
    check (resultado in ('Apto', 'Apto con observaciones', 'No Apto')),
  informe text not null,
  created_at timestamptz not null default now()
);

-- 4) Tabla de entrevistas
create table if not exists public.entrevistas (
  id uuid primary key default gen_random_uuid(),
  solicitud_id text not null
    references public.solicitudes (id) on delete cascade,
  fecha_inicio timestamptz not null,
  fecha_fin timestamptz not null,
  google_event_id text unique,
  enlace_reunion text,
  estado text not null default 'Programada'
    check (estado in ('Programada', 'Cancelada', 'Realizada')),
  created_at timestamptz not null default now(),
  constraint entrevista_fechas_validas check (fecha_fin > fecha_inicio)
);

-- Índices para consultar entrevistas por candidato y fecha.
create index if not exists entrevistas_solicitud_id_idx
on public.entrevistas (solicitud_id);

create index if not exists entrevistas_fecha_inicio_idx
on public.entrevistas (fecha_inicio);

-- 5) Seguridad por filas (RLS)
-- Políticas de demostración: la aplicación utiliza la llave anon
-- y actualmente no tiene autenticación real con Supabase Auth.
-- No usar estas políticas abiertas en producción.

alter table public.solicitudes enable row level security;
alter table public.evaluaciones enable row level security;
alter table public.entrevistas enable row level security;

drop policy if exists "solicitudes_insert" on public.solicitudes;
drop policy if exists "solicitudes_select" on public.solicitudes;
drop policy if exists "solicitudes_update" on public.solicitudes;

create policy "solicitudes_insert"
on public.solicitudes for insert to anon, authenticated
with check (estado = 'Pendiente');

create policy "solicitudes_select"
on public.solicitudes for select to anon, authenticated
using (true);

create policy "solicitudes_update"
on public.solicitudes for update to anon, authenticated
using (true) with check (true);

drop policy if exists "evaluaciones_insert" on public.evaluaciones;
drop policy if exists "evaluaciones_select" on public.evaluaciones;
drop policy if exists "evaluaciones_update" on public.evaluaciones;

create policy "evaluaciones_insert"
on public.evaluaciones for insert to anon, authenticated
with check (true);

create policy "evaluaciones_select"
on public.evaluaciones for select to anon, authenticated
using (true);

create policy "evaluaciones_update"
on public.evaluaciones for update to anon, authenticated
using (true) with check (true);

-- Políticas de entrevistas
drop policy if exists "entrevistas_insert" on public.entrevistas;
drop policy if exists "entrevistas_select" on public.entrevistas;
drop policy if exists "entrevistas_update" on public.entrevistas;

create policy "entrevistas_insert"
on public.entrevistas for insert to anon, authenticated
with check (true);

create policy "entrevistas_select"
on public.entrevistas for select to anon, authenticated
using (true);

create policy "entrevistas_update"
on public.entrevistas for update to anon, authenticated
using (true) with check (true);

-- 6) Storage: bucket privado "cvs"
insert into storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
)
values (
  'cvs',
  'cvs',
  false,
  5242880,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing;

drop policy if exists "cvs_subir" on storage.objects;
drop policy if exists "cvs_leer" on storage.objects;

create policy "cvs_subir"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'cvs');

create policy "cvs_leer"
on storage.objects for select to anon, authenticated
using (bucket_id = 'cvs');

-- 7) OPCIONAL: solicitudes de ejemplo.
-- Quita los comentarios si quieres insertarlas.
-- insert into public.solicitudes
--   (candidato, email, familia_cargo, cargo, estado, fecha_solicitud)
-- values
--   ('Juan Pérez', 'juan@ejemplo.cl', 'Recursos Humanos',
--    'Analista de Selección', 'Pendiente', '2026-10-05'),
--   ('María Gómez', 'maria@ejemplo.cl', 'Operaciones',
--    'Supervisor de Producción', 'En Proceso', '2026-10-06'),
--   ('Carlos Soto', 'carlos@ejemplo.cl', 'Tecnología',
--    'Analista de Soporte TI', 'Pendiente', '2026-10-07');
