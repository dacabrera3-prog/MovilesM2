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

-- La app usa autenticación local, así que las peticiones a Supabase usan el rol anon.
-- Estos reportes son públicos: cualquiera puede consultarlos y publicar uno.
alter table public.reportes_publicos enable row level security;

revoke all on table public.reportes_publicos from anon, authenticated;
grant usage on schema public to anon;
grant select, insert on table public.reportes_publicos to anon;

drop policy if exists reportes_publicos_lectura_anon on public.reportes_publicos;
create policy reportes_publicos_lectura_anon
  on public.reportes_publicos
  for select
  to anon
  using (true);

drop policy if exists reportes_publicos_insercion_anon on public.reportes_publicos;
create policy reportes_publicos_insercion_anon
  on public.reportes_publicos
  for insert
  to anon
  with check (true);
