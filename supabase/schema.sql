-- supabase/schema.sql
-- Esquema completo de la base de datos de AquaChile (EFT 2026).
-- Puede ejecutarse varias veces sin duplicar tablas ni datos base.

-- 1) Numeración legible: SOL-001, SOL-002, ...
create sequence if not exists public.solicitudes_numero_seq;

-- 2) Tabla de ofertas laborales (Portal Público y Gestión Interna)
create table if not exists public.ofertas (
  id text primary key,
  titulo text not null,
  familia text not null,
  ubicacion text not null,
  modalidad text not null default 'Presencial'
    check (modalidad in ('Presencial', 'Híbrida', 'Remota')),
  vacantes integer not null default 1 check (vacantes >= 1),
  remuneracion text not null default 'A convenir',
  descripcion text not null default '',
  requisitos text[] not null default '{}',
  funciones text[] not null default '{}',
  beneficios text[] not null default '{}',
  estado text not null default 'Borrador'
    check (estado in ('Publicada', 'Borrador', 'Cerrada')),
  fecha_publicacion date not null default current_date,
  fecha_cierre date not null default (current_date + interval '30 days')::date,
  created_at timestamptz not null default now()
);

-- 3) Tabla de postulaciones públicas vinculadas a ofertas y carpeta privada de CV
create table if not exists public.postulaciones (
  id uuid primary key default gen_random_uuid(),
  oferta_id text not null references public.ofertas (id) on delete cascade,
  nombre_completo text not null,
  correo text not null,
  telefono text not null,
  carpeta_privada text not null unique,
  cv_path text not null,
  cv_nombre_original text not null,
  solicitud_id text,
  fecha_postulacion date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists postulaciones_oferta_id_idx
on public.postulaciones (oferta_id);

-- 4) Tabla de solicitudes de evaluación psicolaboral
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

alter table public.solicitudes
add column if not exists email text;

alter table public.solicitudes
add column if not exists carpeta_path text;

-- 5) Tabla de evaluaciones
create table if not exists public.evaluaciones (
  id bigint generated always as identity primary key,
  solicitud_id text not null unique
    references public.solicitudes (id) on delete cascade,
  resultado text not null
    check (resultado in ('Apto', 'Apto con observaciones', 'No Apto')),
  informe text not null,
  created_at timestamptz not null default now()
);

-- 6) Tabla de entrevistas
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

create index if not exists entrevistas_solicitud_id_idx
on public.entrevistas (solicitud_id);

create index if not exists entrevistas_fecha_inicio_idx
on public.entrevistas (fecha_inicio);

-- 7) Seguridad por filas (RLS)
alter table public.ofertas enable row level security;
alter table public.postulaciones enable row level security;
alter table public.solicitudes enable row level security;
alter table public.evaluaciones enable row level security;
alter table public.entrevistas enable row level security;

-- Políticas de ofertas
drop policy if exists "ofertas_select" on public.ofertas;
drop policy if exists "ofertas_insert" on public.ofertas;
drop policy if exists "ofertas_update" on public.ofertas;
drop policy if exists "ofertas_delete" on public.ofertas;

create policy "ofertas_select"
on public.ofertas for select to anon, authenticated
using (true);

create policy "ofertas_insert"
on public.ofertas for insert to anon, authenticated
with check (true);

create policy "ofertas_update"
on public.ofertas for update to anon, authenticated
using (true) with check (true);

create policy "ofertas_delete"
on public.ofertas for delete to anon, authenticated
using (true);

-- Políticas de postulaciones
drop policy if exists "postulaciones_select" on public.postulaciones;
drop policy if exists "postulaciones_insert" on public.postulaciones;

create policy "postulaciones_select"
on public.postulaciones for select to anon, authenticated
using (true);

create policy "postulaciones_insert"
on public.postulaciones for insert to anon, authenticated
with check (true);

-- Políticas de solicitudes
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

-- Políticas de evaluaciones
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

-- 8) Storage: bucket privado "cvs"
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
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
on conflict (id) do update
set allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "cvs_subir" on storage.objects;
drop policy if exists "cvs_leer" on storage.objects;
drop policy if exists "cvs_actualizar" on storage.objects;

create policy "cvs_subir"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'cvs');

create policy "cvs_leer"
on storage.objects for select to anon, authenticated
using (bucket_id = 'cvs');

create policy "cvs_actualizar"
on storage.objects for update to anon, authenticated
using (bucket_id = 'cvs') with check (bucket_id = 'cvs');

-- 9) Datos iniciales de ofertas laborales para demostración AquaChile
insert into public.ofertas (
  id, titulo, familia, ubicacion, modalidad, vacantes, remuneracion,
  descripcion, requisitos, funciones, beneficios, estado, fecha_publicacion, fecha_cierre
)
values
  (
    'OFE-001',
    'Analista de Aseguramiento de Calidad',
    'Calidad',
    'Calbuco, Los Lagos',
    'Presencial',
    2,
    '$1.100.000 - $1.450.000',
    'Responsable de supervisar los estándares sanitarios y protocolos de inocuidad alimentaria en planta de proceso.',
    array['Título en Ingeniería en Alimentos o afín', '2 años en plantas de proceso', 'Manejo de HACCP y BRC'],
    array['Monitorear puntos críticos de calidad', 'Elaborar informes de no conformidad', 'Acompañar auditorías externas'],
    array['Seguro complementario de salud', 'Bus de acercamiento', 'Bono de desempeño anual'],
    'Publicada',
    '2026-12-01',
    '2027-01-15'
  ),
  (
    'OFE-002',
    'Ejecutivo/a de Cuentas Corporativas',
    'Comercial',
    'Santiago, RM',
    'Híbrida',
    1,
    '$1.600.000 - $2.100.000',
    'Gestión estratégica de cartera de clientes internacionales y desarrollo comercial de productos acuícolas.',
    array['Ingeniería Comercial o Comercio Exterior', 'Inglés avanzado excluyente', 'Experiencia en exportación de alimentos'],
    array['Gestionar contratos y proyecciones de venta', 'Coordinar logística de despacho con planta', 'Participar en ferias internacionales'],
    array['Modalidad híbrida 3x2', 'Seguro de vida y salud', 'Bono por cumplimiento de metas'],
    'Publicada',
    '2026-12-03',
    '2027-01-20'
  ),
  (
    'OFE-003',
    'Técnico/a en Mantención Mecánica',
    'Operaciones',
    'Puerto Montt, Los Lagos',
    'Presencial',
    3,
    '$950.000 - $1.200.000',
    'Ejecución de planes de mantenimiento preventivo y correctivo en líneas automatizadas de procesamiento.',
    array['Técnico Nivel Superior en Mecánica Industrial', 'Disponibilidad para turnos rotativos', 'Conocimiento en neumática e hidráulica'],
    array['Ejecutar pautas de mantención preventiva', 'Diagnosticar fallas mecánicas en línea', 'Registrar intervenciones en bitácora técnica'],
    array['Alimentación en casino corporativo', 'Bus de acercamiento', 'Aguinaldos y bono vacaciones'],
    'Publicada',
    '2026-12-05',
    '2027-01-25'
  ),
  (
    'OFE-004',
    'Analista de Control de Gestión',
    'Finanzas',
    'Santiago, RM',
    'Híbrida',
    1,
    '$1.400.000 - $1.750.000',
    'Análisis de costos operacionales, presupuestos y KPI financieros para unidades de cultivo y proceso.',
    array['Ingeniería Civil Industrial o Contador Auditor', 'Excel avanzado y Power BI', '2 años en control de gestión'],
    array['Elaborar reportes mensuales de gestión', 'Analizar desviaciones presupuestarias', 'Apoyar cierres contables'],
    array['Seguro complementario', 'Convenio gimnasio', 'Teletrabajo parcial'],
    'Borrador',
    '2026-12-10',
    '2027-02-01'
  )
on conflict (id) do nothing;
