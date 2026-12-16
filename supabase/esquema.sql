-- EcoReporte Cuenca - Semana 10 - Tabla en la nube (Supabase)
-- Pegalo en Supabase -> SQL Editor -> New query -> Run.

-- Solo publica datos del reporte; no incluye nombre, correo ni foto.
create table if not exists public.reportes_publicos (
  id bigint generated always as identity primary key,
  titulo text not null check (char_length(titulo) between 5 and 80),
  categoria text not null check (
    categoria in ('basura', 'areas_verdes', 'agua', 'otro')
  ),
  barrio text not null check (char_length(barrio) between 1 and 60),
  latitud double precision not null check (latitud between -90 and 90),
  longitud double precision not null check (longitud between -180 and 180),
  resuelto boolean not null default false,
  creado_en timestamptz not null default now()
);
