-- Precios compartidos entre casas (comunidad).
-- Pegar entero en Supabase → SQL Editor → Run. Se puede correr más de una vez.
-- No modifica ni borra listas, precios ni compras existentes.
--
-- Las tablas nuevas no se pueden leer ni escribir desde la app: todo pasa por las
-- funciones de abajo, que nunca devuelven qué casa cargó cada precio.

begin;

alter table hogares add column if not exists comparte_precios boolean not null default false;

-- Un local es una sucursal en el mapa, común a todas las casas.
create table if not exists locales (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 60),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  creado_por uuid references auth.users(id) on delete set null,
  creado_en timestamptz not null default now()
);

-- El comercio propio de cada casa ("Coto") apunta al local común.
alter table comercios add column if not exists local_id uuid references locales(id) on delete set null;

-- Un precio por producto, local y casa: volver a cargarlo lo actualiza.
create table if not exists precios_comunidad (
  codigo_barras text not null,
  local_id uuid not null references locales(id) on delete cascade,
  hogar_id uuid not null references hogares(id) on delete cascade,
  precio numeric(12,2) not null check (precio > 0),
  visto_en timestamptz not null default now(),
  primary key (codigo_barras, local_id, hogar_id)
);
create index if not exists precios_comunidad_hogar on precios_comunidad (hogar_id);

alter table locales enable row level security;
alter table precios_comunidad enable row level security;
revoke all on locales, precios_comunidad from public, anon, authenticated;

-- Al dejar de participar se borra lo que esa casa había compartido.
create or replace function dejar_de_compartir() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from precios_comunidad where hogar_id = new.id;
  return new;
end $$;
drop trigger if exists dejar_de_compartir on hogares;
create trigger dejar_de_compartir after update of comparte_precios on hogares
  for each row when (old.comparte_precios and not new.comparte_precios)
  execute function dejar_de_compartir();

create or replace function metros_entre(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable set search_path = public as $$
  select 2 * 6371000 * asin(least(1, sqrt(
    sin(radians(lat2 - lat1) / 2) ^ 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(radians(lng2 - lng1) / 2) ^ 2)));
$$;

create or replace function participa(p_hogar uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select es_miembro(p_hogar) and exists (select 1 from hogares h where h.id = p_hogar and h.comparte_precios);
$$;

-- Locales ya cargados alrededor de una ubicación.
create or replace function locales_cerca(p_hogar uuid, p_lat double precision, p_lng double precision)
returns table (id uuid, nombre text, metros int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not participa(p_hogar) then raise exception 'sin permiso'; end if;
  return query
    select l.id, l.nombre, round(metros_entre(p_lat, p_lng, l.lat, l.lng))::int as m
    from locales l
    where metros_entre(p_lat, p_lng, l.lat, l.lng) <= 200
    order by m limit 6;
end $$;

-- Une un comercio de la casa con un local: el elegido, uno igual que ya esté ahí, o uno nuevo.
create or replace function vincular_local(p_hogar uuid, p_comercio uuid, p_lat double precision, p_lng double precision,
  p_nombre text, p_local uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_local uuid; v_nombre text := regexp_replace(btrim(p_nombre), '\s+', ' ', 'g');
begin
  if not participa(p_hogar) then raise exception 'sin permiso'; end if;
  if not exists (select 1 from comercios c where c.id = p_comercio and c.hogar_id = p_hogar) then
    raise exception 'el comercio no es de esta casa';
  end if;

  if p_local is not null then
    select l.id into v_local from locales l where l.id = p_local and metros_entre(p_lat, p_lng, l.lat, l.lng) <= 200;
    if v_local is null then raise exception 'ese local no está cerca'; end if;
  else
    select l.id into v_local from locales l
    where lower(l.nombre) = lower(v_nombre) and metros_entre(p_lat, p_lng, l.lat, l.lng) <= 200
    order by metros_entre(p_lat, p_lng, l.lat, l.lng) limit 1;
    if v_local is null then
      if (select count(*) from locales l where l.creado_por = auth.uid() and l.creado_en > now() - interval '1 day') >= 20 then
        raise exception 'demasiados comercios nuevos por hoy';
      end if;
      -- 4 decimales: unos 10 metros, alcanza para ubicar un local
      insert into locales (nombre, lat, lng, creado_por)
      values (v_nombre, round(p_lat::numeric, 4), round(p_lng::numeric, 4), auth.uid())
      returning locales.id into v_local;
    end if;
  end if;

  update comercios set local_id = v_local where id = p_comercio;
  return v_local;
end $$;

-- Devuelve si quedó compartido. No falla si la casa no participa o el comercio no está ubicado,
-- así un precio que esperaba señal no se reintenta para siempre.
create or replace function compartir_precio(p_hogar uuid, p_comercio uuid, p_codigo text, p_precio numeric, p_visto timestamptz default now())
returns boolean language plpgsql security definer set search_path = public as $$
declare v_local uuid; v_visto timestamptz := least(coalesce(p_visto, now()), now());
begin
  if not participa(p_hogar) then return false; end if;
  if p_codigo is null or p_codigo !~ '^\d{8,14}$' then return false; end if;
  -- los códigos que empiezan con 2 los arma cada comercio en su balanza: no sirven para comparar
  if p_codigo ~ '^0?2\d+$' and char_length(p_codigo) = 13 then return false; end if;
  if p_precio is null or p_precio <= 0 or p_precio >= 100000000 then return false; end if;

  select c.local_id into v_local from comercios c where c.id = p_comercio and c.hogar_id = p_hogar;
  if v_local is null then return false; end if;

  insert into precios_comunidad as pc (codigo_barras, local_id, hogar_id, precio, visto_en)
  values (p_codigo, v_local, p_hogar, p_precio, v_visto)
  on conflict (codigo_barras, local_id, hogar_id) do update
    set precio = excluded.precio, visto_en = excluded.visto_en
    where excluded.visto_en >= pc.visto_en;
  return true;
end $$;

-- Mejores precios de un producto a menos de 10 km, del último mes. Un precio por local: el más nuevo.
-- El punto de partida es la ubicación recibida (no se guarda) o el local del comercio elegido.
create or replace function mejores_precios(p_hogar uuid, p_codigo text, p_comercio uuid default null,
  p_lat double precision default null, p_lng double precision default null)
returns table (local_id uuid, nombre text, metros int, precio numeric, visto_en timestamptz, es_aca boolean)
language plpgsql stable security definer set search_path = public as $$
declare v_aca uuid; v_lat double precision := p_lat; v_lng double precision := p_lng;
begin
  if not participa(p_hogar) then raise exception 'sin permiso'; end if;
  select c.local_id into v_aca from comercios c where c.id = p_comercio and c.hogar_id = p_hogar;
  if v_lat is null or v_lng is null then
    select l.lat, l.lng into v_lat, v_lng from locales l where l.id = v_aca;
  end if;
  if v_lat is null then return; end if;

  return query
    with ultimo as (
      select distinct on (pc.local_id) pc.local_id as lid, pc.precio as p, pc.visto_en as v
      from precios_comunidad pc
      where pc.codigo_barras = p_codigo and pc.visto_en > now() - interval '30 days'
      order by pc.local_id, pc.visto_en desc
    ), cerca as (
      select u.*, l.nombre as n, metros_entre(v_lat, v_lng, l.lat, l.lng) as m
      from ultimo u join locales l on l.id = u.lid
    )
    select c.lid, c.n, round(c.m)::int, c.p, c.v, coalesce(c.lid = v_aca, false)
    from cerca c where c.m <= 10000 or c.lid = v_aca
    order by c.p, c.m limit 20;
end $$;

revoke execute on function metros_entre(double precision, double precision, double precision, double precision),
  participa(uuid), dejar_de_compartir() from public, anon, authenticated;
revoke execute on function locales_cerca(uuid, double precision, double precision),
  vincular_local(uuid, uuid, double precision, double precision, text, uuid),
  compartir_precio(uuid, uuid, text, numeric, timestamptz),
  mejores_precios(uuid, text, uuid, double precision, double precision) from public, anon;
grant execute on function locales_cerca(uuid, double precision, double precision),
  vincular_local(uuid, uuid, double precision, double precision, text, uuid),
  compartir_precio(uuid, uuid, text, numeric, timestamptz),
  mejores_precios(uuid, text, uuid, double precision, double precision) to authenticated;

commit;

-- la app ve las funciones nuevas al instante
notify pgrst, 'reload schema';
