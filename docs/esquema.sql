-- Esquema de SafeRoute (estado actual). Solo como referencia:
-- no se ejecuta sobre una base de datos que ya tenga las tablas.

create table incidencias (
  id uuid primary key default gen_random_uuid(),
  descripcion text not null check (char_length(descripcion) between 1 and 200),
  peligro text not null check (peligro in ('alto', 'medio', 'bajo')),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  creada_en timestamptz not null default now(),
  estado text not null default 'activa' check (estado in ('activa', 'resuelta')),
  huella text not null,
  autor uuid,
  token_edicion_hash text
);

create table marcas_resuelta (
  incidencia_id uuid not null references incidencias(id) on delete cascade,
  huella text not null,
  creada_en timestamptz not null default now(),
  primary key (incidencia_id, huella)
);

-- RLS activado sin políticas: solo el servidor accede, con la clave secreta
alter table incidencias enable row level security;
alter table marcas_resuelta enable row level security;