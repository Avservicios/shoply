-- App de compras del hogar · esquema Supabase (Postgres)
-- Alineado con el prototipo: lista compartida, categorías propias, comercios,
-- precio unitario × cantidad, compras separadas por comercio, código de barras.

create extension if not exists "pgcrypto";

-- ─────────────── Hogar y miembros ───────────────
create table hogares (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  moneda text not null default 'ARS',
  presupuesto_compra numeric(12,2) default 35000,
  creado_en timestamptz not null default now()
);

create table hogar_miembros (
  hogar_id uuid not null references hogares(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rol text not null default 'miembro' check (rol in ('dueño','miembro')),
  creado_en timestamptz not null default now(),  -- la app abre la última casa a la que te sumaste
  primary key (hogar_id, user_id)
);

-- ─────────────── Catálogos editables por el hogar ───────────────
create table categorias (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references hogares(id) on delete cascade,
  nombre text not null,
  color text not null default '#b39ddb',
  orden int not null default 0,
  unique (hogar_id, nombre)
);

create table comercios (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references hogares(id) on delete cascade,
  nombre text not null,
  direccion text,
  lat double precision,
  lng double precision,
  archivado boolean not null default false, -- quitado, pero con compras en el historial
  unique (hogar_id, nombre)
);

-- Producto identificado por código de barras (compartible entre hogares si querés)
create table productos (
  id uuid primary key default gen_random_uuid(),
  codigo_barras text unique,
  nombre text not null,
  marca text,
  unidad text not null default 'u' check (unidad in ('u','kg','g','L','ml')),
  contenido numeric(10,3)
);

-- ─────────────── Compras cerradas (una por comercio) ───────────────
create table compras (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references hogares(id) on delete cascade,
  comercio_id uuid not null references comercios(id),
  fecha date not null default current_date,
  total numeric(12,2) not null default 0,
  presupuesto numeric(12,2),
  cerrada_en timestamptz,
  cerrada_por uuid references auth.users(id)
);

-- ─────────────── Lista de la casa ───────────────
create table lista_items (
  id uuid primary key default gen_random_uuid(),
  codigo_barras text,
  hogar_id uuid not null references hogares(id) on delete cascade,
  categoria_id uuid references categorias(id) on delete set null,
  producto_id uuid references productos(id) on delete set null,
  nombre text not null,               -- nombre libre si no hay producto
  cantidad numeric(10,3) not null default 1,
  unidad text not null default 'u',
  frecuente boolean not null default false,
  -- estado dentro de la salida en curso
  tildado boolean not null default false,
  precio_unitario numeric(12,2),
  precio_comercio_id uuid references comercios(id) on delete set null,
  compra_id uuid references compras(id) on delete set null,  -- ≠ null ⇒ bloqueado
  creado_por uuid references auth.users(id),
  creado_en timestamptz not null default now()
);

-- Renglón congelado: lo que realmente se pagó
create table compra_items (
  id uuid primary key default gen_random_uuid(),
  compra_id uuid not null references compras(id) on delete cascade,
  producto_id uuid references productos(id) on delete set null,
  categoria_id uuid references categorias(id) on delete set null,
  nombre text not null,
  cantidad numeric(10,3) not null,
  unidad text not null,
  precio_unitario numeric(12,2) not null,
  subtotal numeric(12,2) generated always as (cantidad * precio_unitario) stored
);

-- Historial de precios para comparar entre comercios
create table precios (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references hogares(id) on delete cascade,
  comercio_id uuid not null references comercios(id) on delete cascade,
  producto_id uuid references productos(id) on delete cascade,
  nombre text not null,               -- para ítems sin código de barras
  precio_unitario numeric(12,2) not null,
  unidad text not null default 'u',
  registrado_en timestamptz not null default now()
);

create index on lista_items (hogar_id, compra_id);
create index on precios (hogar_id, nombre, registrado_en desc);
create index on compras (hogar_id, fecha desc);

-- Último precio por comercio (alimenta el comparador de la app)
create view v_ultimo_precio with (security_invoker = true) as
select distinct on (hogar_id, nombre, comercio_id)
  hogar_id, nombre, comercio_id, precio_unitario, unidad, registrado_en
from precios
order by hogar_id, nombre, comercio_id, registrado_en desc;

-- Gasto por mes y categoría (pestaña Gasto)
create view v_gasto_mensual with (security_invoker = true) as
select c.hogar_id,
       date_trunc('month', c.fecha)::date as mes,
       ci.categoria_id,
       sum(ci.subtotal) as total
from compras c
join compra_items ci on ci.compra_id = c.id
group by 1,2,3;

-- ─────────────── RLS: cada hogar ve solo lo suyo ───────────────
alter table hogares enable row level security;
alter table hogar_miembros enable row level security;
alter table categorias enable row level security;
alter table comercios enable row level security;
alter table lista_items enable row level security;
alter table compras enable row level security;
alter table compra_items enable row level security;
alter table precios enable row level security;
alter table productos enable row level security;

-- Base de productos compartida entre hogares: los usuarios con cuenta leen y agregan, nadie pisa lo ajeno
create policy "productos lectura" on productos for select to authenticated using (true);
create policy "productos alta" on productos for insert to authenticated with check (true);

create or replace function es_miembro(h uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from hogar_miembros m
                 where m.hogar_id = h and m.user_id = auth.uid());
$$;

create policy "hogar propio" on hogares
  for select using (es_miembro(id));
create policy "hogar edicion" on hogares
  for update using (es_miembro(id)) with check (es_miembro(id));
-- Sin policy de insert en hogares ni hogar_miembros: solo se entra por
-- crear_hogar() o aceptar_invitacion(), nunca escribiendo la tabla directo.

create policy "miembros del hogar" on hogar_miembros
  for select using (es_miembro(hogar_id));

create policy "categorias del hogar" on categorias
  for all using (es_miembro(hogar_id)) with check (es_miembro(hogar_id));
create policy "comercios del hogar" on comercios
  for all using (es_miembro(hogar_id)) with check (es_miembro(hogar_id));
create policy "lista del hogar" on lista_items
  for all using (es_miembro(hogar_id)) with check (es_miembro(hogar_id));
create policy "compras del hogar" on compras
  for all using (es_miembro(hogar_id)) with check (es_miembro(hogar_id));
create policy "precios del hogar" on precios
  for all using (es_miembro(hogar_id)) with check (es_miembro(hogar_id));
create policy "renglones del hogar" on compra_items
  for all using (exists (select 1 from compras c where c.id = compra_id and es_miembro(c.hogar_id)))
  with check (exists (select 1 from compras c where c.id = compra_id and es_miembro(c.hogar_id)));

-- ─────────────── Cerrar compra en una transacción ───────────────
-- Congela los ítems tildados con precio, crea la compra del comercio,
-- guarda los precios en el historial y libera el resto para el próximo comercio.
-- p_fecha: el día en el celular al cerrarla. El servidor está en otro huso y puede ir un día adelante.
create or replace function cerrar_compra(p_hogar uuid, p_comercio uuid, p_fecha date default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_compra uuid; v_total numeric;
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;

  insert into compras (hogar_id, comercio_id, fecha, cerrada_en, cerrada_por)
  values (p_hogar, p_comercio, case when p_fecha between current_date - 60 and current_date + 1 then p_fecha
    else (now() at time zone 'America/Argentina/Buenos_Aires')::date end, now(), auth.uid())
  returning id into v_compra;

  insert into compra_items (compra_id, producto_id, categoria_id, nombre, cantidad, unidad, precio_unitario)
  select v_compra, li.producto_id, li.categoria_id, li.nombre, li.cantidad, li.unidad, li.precio_unitario
  from lista_items li
  where li.hogar_id = p_hogar and li.tildado and li.compra_id is null and li.precio_unitario is not null;

  insert into precios (hogar_id, comercio_id, producto_id, nombre, precio_unitario, unidad)
  select p_hogar, p_comercio, li.producto_id, li.nombre, li.precio_unitario, li.unidad
  from lista_items li
  where li.hogar_id = p_hogar and li.tildado and li.compra_id is null and li.precio_unitario is not null;

  update lista_items li set compra_id = v_compra
  where li.hogar_id = p_hogar and li.tildado and li.compra_id is null and li.precio_unitario is not null;

  select coalesce(sum(subtotal),0) into v_total from compra_items where compra_id = v_compra;
  update compras set total = v_total where id = v_compra;

  return v_compra;
end $$;

-- ─────────────── Alta de hogar en una transacción ───────────────
create or replace function crear_hogar(p_nombre text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_hogar uuid;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;

  insert into hogares (nombre) values (coalesce(nullif(p_nombre,''),'Mi casa'))
  returning id into v_hogar;

  insert into hogar_miembros (hogar_id, user_id, rol) values (v_hogar, auth.uid(), 'dueño');

  insert into categorias (hogar_id, nombre, color, orden) values
    (v_hogar,'Frescos','#f8a5c2',0), (v_hogar,'Almacén','#b39ddb',1),
    (v_hogar,'Bebidas','#4dd0e1',2), (v_hogar,'Ferretería','#ffb74d',3),
    (v_hogar,'Farmacia','#81c784',4);

  insert into comercios (hogar_id, nombre) values
    (v_hogar,'Coto'), (v_hogar,'Chino'), (v_hogar,'Feria');

  return v_hogar;
end $$;

-- ─────────────── Invitar a un miembro nuevo ───────────────
-- codigo va en un link (?invite=codigo); crear/aceptar pasan siempre por estas
-- funciones (security definer), así la tabla no necesita ser escribible desde el cliente.
create table invitaciones (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references hogares(id) on delete cascade,
  codigo text not null unique,
  creado_por uuid references auth.users(id),
  creado_en timestamptz not null default now(),
  usado_en timestamptz,
  usado_por uuid references auth.users(id)
);

alter table invitaciones enable row level security;

create policy "invitaciones del hogar" on invitaciones
  for select using (es_miembro(hogar_id));

create or replace function crear_invitacion(p_hogar uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_codigo text;
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  v_codigo := replace(gen_random_uuid()::text, '-', '');
  insert into invitaciones (hogar_id, codigo, creado_por) values (p_hogar, v_codigo, auth.uid());
  return v_codigo;
end $$;

create or replace function aceptar_invitacion(p_codigo text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_hogar uuid;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;

  -- marca y lee en un solo paso: dos personas no pueden usar el mismo código a la vez
  update invitaciones set usado_en = now(), usado_por = auth.uid()
  where codigo = p_codigo and usado_en is null
  returning hogar_id into v_hogar;
  if v_hogar is null then raise exception 'invitación inválida o ya usada'; end if;

  insert into hogar_miembros (hogar_id, user_id, rol)
  values (v_hogar, auth.uid(), 'miembro')
  on conflict (hogar_id, user_id) do update set creado_en = now();

  return v_hogar;
end $$;

-- ─────────────── Realtime: publicar las tablas que escucha la app ───────────────
alter publication supabase_realtime add table lista_items;
alter publication supabase_realtime add table categorias;
alter publication supabase_realtime add table comercios;
alter publication supabase_realtime add table compras;
alter publication supabase_realtime add table hogares;

-- ─────────────── Permisos: solo usuarios con sesión ───────────────
-- RLS decide qué filas; estos grants, quién puede llegar a las tablas.
revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;
grant select, insert, update, delete on categorias, comercios, lista_items, compras, compra_items, precios to authenticated;
grant select, update on hogares to authenticated;
grant select on hogar_miembros, invitaciones, v_ultimo_precio, v_gasto_mensual to authenticated;
grant select, insert on productos to authenticated;

revoke execute on function es_miembro(uuid), cerrar_compra(uuid, uuid, date), crear_hogar(text),
  crear_invitacion(uuid), aceptar_invitacion(text) from public, anon;
grant execute on function es_miembro(uuid), cerrar_compra(uuid, uuid, date), crear_hogar(text),
  crear_invitacion(uuid), aceptar_invitacion(text) to authenticated;

-- ─────────────── Miembros de la casa (Ajustes) ───────────────
-- El mail vive en auth.users, que el cliente no puede leer: esta función lo
-- devuelve solo para la casa de quien pregunta.
create or replace function miembros_hogar(p_hogar uuid)
returns table (email text, rol text, desde timestamptz, soy_yo boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  return query
    select u.email::text, m.rol, m.creado_en, m.user_id = auth.uid()
    from hogar_miembros m join auth.users u on u.id = m.user_id
    where m.hogar_id = p_hogar
    order by m.creado_en;
end $$;

revoke execute on function miembros_hogar(uuid) from public, anon;
grant execute on function miembros_hogar(uuid) to authenticated;
