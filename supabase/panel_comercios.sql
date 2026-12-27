-- Panel para comercios: cada local puede cargar sus precios y datos, publicar ofertas, dar descuentos por puntos, responder sus reseñas y llevar pedidos a domicilio.
-- Pegar entero en Supabase → SQL Editor → Run, después de resenas_puntos.sql. Se puede correr más de una vez.
-- No modifica ni borra listas, compras, precios ni reseñas existentes.
--
-- Un pedido no da acceso a nada hasta que lo aprueba un administrador de Shoply.
-- Para nombrar al primero, correr aparte (cambiando el mail):
--   insert into administradores select id from auth.users where email = 'tu@mail.com' on conflict do nothing;
--
-- Las tablas nuevas no se leen ni se escriben desde la app: todo pasa por las funciones de abajo.
-- El comercio nunca recibe quién escribió una reseña, ni compras, listas o gastos de las casas.
-- De un envío ve solo lo que esa casa le pidió, con su dirección y teléfono. Los dos se borran cuando el pedido termina.

begin;

create table if not exists administradores (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- Un comercio por cuenta. Un local tiene un solo responsable aprobado.
create table if not exists locales_responsables (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  local_id uuid not null references locales(id) on delete cascade,
  contacto text not null check (char_length(contacto) between 6 and 40),
  rubro text not null default 'otro' check (rubro in ('almacen', 'verduleria', 'carniceria', 'panaderia', 'kiosco', 'farmacia', 'ferreteria', 'comidas', 'otro')),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobado', 'rechazado')),
  pedido_en timestamptz not null default now(),
  resuelto_en timestamptz
);
create unique index if not exists locales_responsables_uno on locales_responsables (local_id) where estado = 'aprobado';

create table if not exists locales_fichas (
  local_id uuid primary key references locales(id) on delete cascade,
  telefono text check (char_length(telefono) <= 40),
  horario text check (char_length(horario) <= 120),
  direccion text check (char_length(direccion) <= 120)
);

-- El código es opcional: lo que se vende suelto no tiene.
create table if not exists precios_locales (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references locales(id) on delete cascade,
  codigo_barras text check (codigo_barras ~ '^\d{8,14}$'),
  nombre text not null check (char_length(nombre) between 2 and 120),
  unidad text not null default 'u' check (unidad in ('u', 'kg', 'L')),
  precio numeric(12,2) not null check (precio > 0),
  actualizado_en timestamptz not null default now(),
  unique (local_id, codigo_barras)
);
create unique index if not exists precios_locales_sueltos on precios_locales (local_id, lower(nombre), unidad) where codigo_barras is null;
create index if not exists precios_locales_codigo on precios_locales (codigo_barras);

create table if not exists resenas_respuestas (
  resena_id uuid primary key references resenas(id) on delete cascade,
  local_id uuid not null references locales(id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 300),
  creada_en timestamptz not null default now()
);

create table if not exists ofertas_locales (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references locales(id) on delete cascade,
  texto text not null check (char_length(texto) between 5 and 90),
  hasta date not null,
  revisada boolean not null default false, -- un administrador la miró y está bien: las denuncias ya no la ocultan
  creada_en timestamptz not null default now()
);
create index if not exists ofertas_locales_local on ofertas_locales (local_id, hasta);
create table if not exists ofertas_denuncias (
  oferta_id uuid not null references ofertas_locales(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (oferta_id, user_id)
);

-- Descuentos que se canjean con puntos. Al quitarlos quedan inactivos: los códigos ya entregados se respetan.
create table if not exists descuentos (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null references locales(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 5 and 60),
  puntos int not null check (puntos between 50 and 1000),
  cupo int not null check (cupo between 1 and 500), -- cuántos entrega por mes
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
create index if not exists descuentos_local on descuentos (local_id) where activo;
-- Un canje gasta los puntos mientras el código vale o si se usó. Si vence sin usarse, dejan de descontarse.
create table if not exists canjes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  descuento_id uuid references descuentos(id) on delete set null,
  local_id uuid references locales(id) on delete set null,
  comercio text not null,
  titulo text not null,
  puntos int not null,
  codigo text not null unique,
  creado_en timestamptz not null default now(),
  vence_en timestamptz not null,
  usado_en timestamptz
);
create index if not exists canjes_user on canjes (user_id, creado_en);
create index if not exists canjes_descuento on canjes (descuento_id, creado_en);

-- Envíos a domicilio: los hace cada comercio con su gente. Shoply pasa el pedido y no cobra ni reparte.
create table if not exists envios_locales (
  local_id uuid primary key references locales(id) on delete cascade,
  activo boolean not null default true,
  precio numeric(12,2) not null check (precio >= 0),
  km numeric(3,1) not null check (km between 0.5 and 15),
  minimo numeric(12,2) not null default 0 check (minimo >= 0),
  nota text check (char_length(nota) <= 120)
);
create table if not exists pedidos_envio (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references hogares(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  local_id uuid references locales(id) on delete set null,
  comercio text not null,
  estado text not null default 'nuevo' check (estado in ('nuevo', 'aceptado', 'en_camino', 'entregado', 'rechazado', 'cancelado', 'vencido')),
  items jsonb not null, -- [{ nombre, cantidad, unidad, precio }]. precio: el publicado al pedir, o null
  envio numeric(12,2) not null, -- lo que costaba al pedir: si el comercio lo cambia, este queda igual
  total numeric(12,2) check (total > 0), -- los productos, sin el envío. Lo pone el comercio al aceptar
  moneda text not null,
  metros int not null,
  direccion text check (char_length(direccion) between 5 and 160),
  telefono text check (char_length(telefono) between 6 and 40),
  nota text check (char_length(nota) <= 200),
  lat double precision,
  lng double precision,
  motivo text check (motivo in ('sin_reparto', 'sin_stock', 'lejos', 'otro')),
  zona text, -- el huso horario de la casa, para la fecha de la compra
  lista uuid[], -- el producto de la lista de cada item, en el mismo orden. El comercio no lo recibe
  compra_id uuid references compras(id) on delete set null, -- con qué compra entró en el gasto al entregarse
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists pedidos_envio_hogar on pedidos_envio (hogar_id, creado_en);
create index if not exists pedidos_envio_local on pedidos_envio (local_id, creado_en);
-- Un pedido por vez a cada comercio.
create unique index if not exists pedidos_envio_uno on pedidos_envio (hogar_id, local_id) where estado in ('nuevo', 'aceptado', 'en_camino');

-- Terminado el pedido, nadie necesita la dirección ni el teléfono.
create or replace function olvidar_direccion() returns trigger
language plpgsql set search_path = public as $$
begin
  new.actualizado_en := now();
  if new.estado in ('entregado', 'rechazado', 'cancelado', 'vencido') then
    new.direccion := null; new.telefono := null; new.nota := null; new.lat := null; new.lng := null;
  end if;
  return new;
end $$;
drop trigger if exists pedido_terminado on pedidos_envio;
create trigger pedido_terminado before update of estado on pedidos_envio for each row execute function olvidar_direccion();

alter table envios_locales enable row level security;
alter table pedidos_envio enable row level security;
revoke all on envios_locales, pedidos_envio from public, anon, authenticated;

alter table descuentos enable row level security;
alter table canjes enable row level security;
alter table ofertas_locales enable row level security;
alter table ofertas_denuncias enable row level security;
alter table administradores enable row level security;
alter table locales_responsables enable row level security;
alter table locales_fichas enable row level security;
alter table precios_locales enable row level security;
alter table resenas_respuestas enable row level security;
revoke all on descuentos, canjes, ofertas_locales, ofertas_denuncias, administradores, locales_responsables, locales_fichas, precios_locales, resenas_respuestas from public, anon, authenticated;

-- ─────────────── Quién es quién ───────────────
create or replace function es_administrador() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from administradores a where a.user_id = auth.uid());
$$;

-- El día de hoy en Argentina: las ofertas vencen a la medianoche de acá y no a la del servidor.
create or replace function hoy_local() returns date
language sql stable set search_path = public as $$ select (now() at time zone 'America/Argentina/Buenos_Aires')::date $$;

create or replace function inicio_mes() returns timestamptz
language sql stable set search_path = public as $$ select date_trunc('month', now() at time zone 'America/Argentina/Buenos_Aires') at time zone 'America/Argentina/Buenos_Aires' $$;

create or replace function entregados_mes(p_descuento uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from canjes k where k.descuento_id = p_descuento and k.creado_en >= inicio_mes() and (k.usado_en is not null or k.vence_en > now());
$$;

-- El local aprobado de quien llama. Corta si no tiene.
create or replace function mi_local() returns uuid
language plpgsql stable security definer set search_path = public as $$
declare v uuid;
begin
  select r.local_id into v from locales_responsables r where r.user_id = auth.uid() and r.estado = 'aprobado';
  if v is null then raise exception 'sin permiso'; end if;
  return v;
end $$;

-- ─────────────── Pedir el panel ───────────────
create or replace function locales_para_pedir(p_lat double precision, p_lng double precision)
returns table (id uuid, nombre text, metros int)
language sql stable security definer set search_path = public as $$
  select l.id, l.nombre, round(metros_entre(p_lat, p_lng, l.lat, l.lng))::int as m
  from locales l
  where auth.uid() is not null and metros_entre(p_lat, p_lng, l.lat, l.lng) <= 200
  order by m limit 6;
$$;

create or replace function pedir_comercio(p_lat double precision, p_lng double precision, p_nombre text, p_contacto text, p_local uuid default null, p_rubro text default 'otro')
returns void language plpgsql security definer set search_path = public as $$
declare v_local uuid; v_nombre text := regexp_replace(btrim(p_nombre), '\s+', ' ', 'g');
begin
  if auth.uid() is null then raise exception 'sin permiso'; end if;
  if exists (select 1 from locales_responsables r where r.user_id = auth.uid() and r.estado = 'aprobado') then
    raise exception 'ya tenés un comercio';
  end if;
  select l.id into v_local from locales l
  where metros_entre(p_lat, p_lng, l.lat, l.lng) <= 200
    and (l.id = p_local or p_local is null and lower(l.nombre) = lower(v_nombre))
  order by metros_entre(p_lat, p_lng, l.lat, l.lng) limit 1;
  if v_local is null and p_local is not null then raise exception 'ese local no está cerca'; end if;
  if v_local is null then
    if (select count(*) from locales l where l.creado_por = auth.uid() and l.creado_en > now() - interval '1 day') >= 20 then
      raise exception 'demasiados comercios nuevos por hoy';
    end if;
    insert into locales (nombre, lat, lng, creado_por)
    values (v_nombre, round(p_lat::numeric, 4), round(p_lng::numeric, 4), auth.uid())
    returning locales.id into v_local;
  end if;
  if exists (select 1 from locales_responsables r where r.local_id = v_local and r.estado = 'aprobado') then
    raise exception 'ese local ya tiene responsable' using errcode = 'P0002';
  end if;
  insert into locales_responsables (user_id, local_id, contacto, rubro)
  values (auth.uid(), v_local, btrim(p_contacto), p_rubro)
  on conflict (user_id) do update
    set local_id = excluded.local_id, contacto = excluded.contacto, rubro = excluded.rubro, estado = 'pendiente', pedido_en = now(), resuelto_en = null;
end $$;

-- Cancela el pedido. Si ya estaba aprobado, el local queda sin panel.
create or replace function vaciar_local(p_local uuid) returns void
language sql security definer set search_path = public as $$
  delete from precios_locales where local_id = p_local;
  delete from locales_fichas where local_id = p_local;
  delete from ofertas_locales where local_id = p_local;
  update canjes set vence_en = now() where local_id = p_local and usado_en is null and vence_en > now(); -- vuelven los puntos
  delete from descuentos where local_id = p_local;
  delete from envios_locales where local_id = p_local;
  update pedidos_envio set estado = 'rechazado', motivo = 'sin_reparto' where local_id = p_local and estado in ('nuevo', 'aceptado', 'en_camino');
  delete from resenas_respuestas where local_id = p_local;
$$;

create or replace function dejar_comercio() returns void
language plpgsql security definer set search_path = public as $$
declare r locales_responsables;
begin
  delete from locales_responsables x where x.user_id = auth.uid() returning * into r;
  if r.estado = 'aprobado' then perform vaciar_local(r.local_id); end if;
end $$;

-- ─────────────── Administrador ───────────────
create or replace function solicitudes_comercios()
returns table (id uuid, nombre text, lat double precision, lng double precision, contacto text, estado text, pedido_en timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_administrador() then raise exception 'sin permiso'; end if;
  return query
    select r.id, l.nombre, l.lat, l.lng, r.contacto, r.estado, r.pedido_en
    from locales_responsables r join locales l on l.id = r.local_id
    where r.estado <> 'rechazado'
    order by r.estado = 'aprobado', r.pedido_en;
end $$;

create or replace function resolver_solicitud(p_id uuid, p_aprobar boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r locales_responsables;
begin
  if not es_administrador() then raise exception 'sin permiso'; end if;
  select * into r from locales_responsables x where x.id = p_id for update;
  if r.id is null then raise exception 'el pedido ya no existe'; end if;
  if p_aprobar and exists (select 1 from locales_responsables x where x.local_id = r.local_id and x.estado = 'aprobado' and x.id <> p_id) then
    raise exception 'ese local ya tiene responsable' using errcode = 'P0002';
  end if;
  update locales_responsables x set estado = case when p_aprobar then 'aprobado' else 'rechazado' end, resuelto_en = now() where x.id = p_id;
  if p_aprobar then
    -- nadie puntúa su propio comercio
    delete from resenas s using comercios c where c.id = s.comercio_id and c.local_id = r.local_id and s.user_id = r.user_id;
  elsif r.estado = 'aprobado' then
    perform vaciar_local(r.local_id);
  end if;
end $$;

create or replace function ofertas_denunciadas()
returns table (id uuid, nombre text, texto text, denuncias int, oculta boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_administrador() then raise exception 'sin permiso'; end if;
  return query
    select o.id, l.nombre, o.texto, count(*)::int, count(*) >= 3
    from ofertas_locales o join ofertas_denuncias d on d.oferta_id = o.id join locales l on l.id = o.local_id
    where not o.revisada and o.hasta >= hoy_local()
    group by o.id, l.nombre order by count(*) desc, o.creada_en;
end $$;

create or replace function resolver_oferta(p_id uuid, p_quitar boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_administrador() then raise exception 'sin permiso'; end if;
  if p_quitar then delete from ofertas_locales o where o.id = p_id;
  else update ofertas_locales o set revisada = true where o.id = p_id; end if;
end $$;

-- ─────────────── El panel ───────────────
-- Las reseñas de un local que se pueden mostrar afuera de la casa que las escribió.
create or replace function resenas_publicas(p_local uuid)
returns table (id uuid, puntaje smallint, texto text, creada_en timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.puntaje, r.texto, r.creada_en
  from resenas r join comercios c on c.id = r.comercio_id join hogares h on h.id = r.hogar_id
  where c.local_id = p_local and h.comparte_precios
    and (select count(*) from resenas_denuncias d where d.resena_id = r.id) < 3;
$$;

create or replace function mi_comercio() returns json
language plpgsql stable security definer set search_path = public as $$
declare r locales_responsables; v_casas int; v json;
begin
  select * into r from locales_responsables x where x.user_id = auth.uid();
  if r.id is not null then
    -- con menos de 3 casas no se dice cuántas son: se podría adivinar quién es
    select count(distinct c.hogar_id) into v_casas
    from comercios c join hogares h on h.id = c.hogar_id
    where c.local_id = r.local_id and h.comparte_precios
      and not exists (select 1 from hogar_miembros m where m.hogar_id = c.hogar_id and m.user_id = r.user_id);
    select json_build_object('nombre', l.nombre, 'estado', r.estado, 'contacto', r.contacto, 'rubro', r.rubro) into v from locales l where l.id = r.local_id;
    if r.estado = 'aprobado' then
      select (v::jsonb || jsonb_build_object(
        'casas', case when v_casas >= 3 then v_casas end,
        'ficha', (select jsonb_build_object('telefono', f.telefono, 'horario', f.horario, 'direccion', f.direccion) from locales_fichas f where f.local_id = r.local_id),
        'precios', coalesce((select jsonb_agg(p order by p.nombre) from (
          select p.id, p.codigo_barras as codigo, p.nombre, p.unidad, p.precio, p.actualizado_en, p.actualizado_en <= now() - interval '30 days' as vencido
          from precios_locales p where p.local_id = r.local_id) p), '[]'::jsonb),
        'ofertas', coalesce((select jsonb_agg(o order by o.hasta, o.creada_en) from (
          select o.id, o.texto, o.hasta, o.creada_en, not o.revisada and (select count(*) from ofertas_denuncias d where d.oferta_id = o.id) >= 3 as oculta
          from ofertas_locales o where o.local_id = r.local_id and o.hasta >= hoy_local()) o), '[]'::jsonb),
        'envio', (select jsonb_build_object('activo', e.activo, 'precio', e.precio, 'km', e.km, 'minimo', e.minimo, 'nota', e.nota) from envios_locales e where e.local_id = r.local_id),
        'por_usar', (select count(*) from canjes k where k.local_id = r.local_id and k.usado_en is null and k.vence_en > now()),
        'descuentos', coalesce((select jsonb_agg(d order by d.creado_en) from (
          select d.id, d.titulo, d.puntos, d.cupo, d.creado_en, entregados_mes(d.id) as entregados,
            (select count(*) from canjes k where k.descuento_id = d.id and k.usado_en >= inicio_mes()) as usados
          from descuentos d where d.local_id = r.local_id and d.activo) d), '[]'::jsonb),
        'resenas', coalesce((select jsonb_agg(s order by s.creada_en desc) from (
          select q.id, q.puntaje, q.texto, q.creada_en, t.texto as respuesta
          from resenas_publicas(r.local_id) q left join resenas_respuestas t on t.resena_id = q.id
          order by q.creada_en desc limit 100) s), '[]'::jsonb)))::json into v;
    end if;
  end if;
  return json_build_object('comercio', v, 'administra', es_administrador(),
    'pendientes', case when es_administrador() then (select count(*) from locales_responsables x where x.estado = 'pendiente') + (select count(*) from ofertas_denunciadas()) end);
end $$;

create or replace function guardar_ficha(p_telefono text, p_horario text, p_direccion text, p_rubro text) returns void
language plpgsql security definer set search_path = public as $$
declare v_local uuid := mi_local();
begin
  insert into locales_fichas values (v_local, nullif(btrim(p_telefono), ''), nullif(btrim(p_horario), ''), nullif(btrim(p_direccion), ''))
  on conflict (local_id) do update set telefono = excluded.telefono, horario = excluded.horario, direccion = excluded.direccion;
  update locales_responsables r set rubro = p_rubro where r.local_id = v_local and r.estado = 'aprobado' and r.rubro <> p_rubro;
end $$;

-- p_id: el que se está corrigiendo. Sin él, un producto que ya estaba se actualiza.
create or replace function guardar_precio_local(p_codigo text, p_nombre text, p_unidad text, p_precio numeric, p_id uuid default null) returns void
language plpgsql security definer set search_path = public as $$
declare v_local uuid := mi_local(); v_codigo text := nullif(btrim(p_codigo), ''); v_nombre text := regexp_replace(btrim(p_nombre), '\s+', ' ', 'g'); v_id uuid;
begin
  if p_precio is null or p_precio <= 0 or p_precio >= 100000000 then raise exception 'precio inválido' using errcode = '22023'; end if;
  -- los códigos que empiezan con 2 los arma cada comercio en su balanza: no sirven para comparar con otros
  if char_length(v_codigo) = 13 and v_codigo ~ '^0?2' then v_codigo := null; end if;
  select p.id into v_id from precios_locales p
  where p.local_id = v_local and (case when v_codigo is null then p.codigo_barras is null and lower(p.nombre) = lower(v_nombre) and p.unidad = p_unidad else p.codigo_barras = v_codigo end);
  if p_id is not null and v_id is distinct from p_id then
    if v_id is not null then delete from precios_locales p where p.id = p_id and p.local_id = v_local; else v_id := p_id; end if;
  end if;
  if v_id is not null then
    update precios_locales p set codigo_barras = v_codigo, nombre = v_nombre, unidad = p_unidad, precio = p_precio, actualizado_en = now()
    where p.id = v_id and p.local_id = v_local;
    if found then return; end if;
  end if;
  if (select count(*) from precios_locales p where p.local_id = v_local) >= 500 then raise exception 'hasta 500 productos' using errcode = '54000'; end if;
  insert into precios_locales (local_id, codigo_barras, nombre, unidad, precio) values (v_local, v_codigo, v_nombre, p_unidad, p_precio);
end $$;

create or replace function borrar_precio_local(p_id uuid) returns void
language sql security definer set search_path = public as $$
  delete from precios_locales p where p.id = p_id and p.local_id = mi_local();
$$;

-- "Siguen iguales": vuelven a valer por 30 días.
create or replace function confirmar_precios_local() returns void
language sql security definer set search_path = public as $$
  update precios_locales p set actualizado_en = now() where p.local_id = mi_local();
$$;

-- Hasta 3 ofertas a la vez y 30 días cada una. No se corrigen: se quitan y se publica otra, así las denuncias valen para lo que se leyó.
create or replace function publicar_oferta(p_texto text, p_hasta date) returns void
language plpgsql security definer set search_path = public as $$
declare v_local uuid := mi_local();
begin
  if p_hasta is null or p_hasta < hoy_local() or p_hasta > hoy_local() + 30 then raise exception 'fecha inválida' using errcode = '22023'; end if;
  perform 1 from locales l where l.id = v_local for update; -- dos toques a la vez no pasan de 3
  if (select count(*) from ofertas_locales o where o.local_id = v_local and o.hasta >= hoy_local()) >= 3 then
    raise exception 'hasta 3 ofertas' using errcode = '54001';
  end if;
  insert into ofertas_locales (local_id, texto, hasta) values (v_local, btrim(regexp_replace(p_texto, '\s+', ' ', 'g')), p_hasta);
end $$;

create or replace function quitar_oferta(p_id uuid) returns void
language sql security definer set search_path = public as $$
  delete from ofertas_locales o where o.id = p_id and o.local_id = mi_local();
$$;

create or replace function crear_descuento(p_titulo text, p_puntos int, p_cupo int) returns void
language plpgsql security definer set search_path = public as $$
declare v_local uuid := mi_local();
begin
  perform 1 from locales l where l.id = v_local for update;
  if (select count(*) from descuentos d where d.local_id = v_local and d.activo) >= 3 then raise exception 'hasta 3 descuentos' using errcode = '54002'; end if;
  insert into descuentos (local_id, titulo, puntos, cupo) values (v_local, btrim(regexp_replace(p_titulo, '\s+', ' ', 'g')), p_puntos, p_cupo);
end $$;

create or replace function quitar_descuento(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update descuentos d set activo = false where d.id = p_id and d.local_id = mi_local();
$$;

create or replace function limpiar_codigo(p_codigo text) returns text
language sql immutable set search_path = public as $$ select regexp_replace(upper(p_codigo), '[^A-Z0-9]', '', 'g') $$;

-- Qué es ese código, sin gastarlo. Solo encuentra los de este local.
create or replace function revisar_codigo(p_codigo text) returns json
language plpgsql stable security definer set search_path = public as $$
declare v_local uuid := mi_local();
begin
  return (select json_build_object('titulo', k.titulo, 'vence_en', k.vence_en, 'usado_en', k.usado_en,
      'estado', case when k.usado_en is not null then 'usado' when k.vence_en <= now() then 'vencido' else 'vale' end)
    from canjes k where k.local_id = v_local and k.codigo = limpiar_codigo(p_codigo));
end $$;

create or replace function usar_codigo(p_codigo text) returns void
language plpgsql security definer set search_path = public as $$
declare v_local uuid := mi_local();
begin
  update canjes k set usado_en = now()
  where k.local_id = v_local and k.codigo = limpiar_codigo(p_codigo) and k.usado_en is null and k.vence_en > now();
  if not found then raise exception 'el código ya no vale' using errcode = 'SH005'; end if;
end $$;

create or replace function responder_resena(p_resena uuid, p_texto text) returns void
language plpgsql security definer set search_path = public as $$
declare v_local uuid := mi_local(); v_texto text := nullif(btrim(regexp_replace(p_texto, '\s+', ' ', 'g')), '');
begin
  if not exists (select 1 from resenas_publicas(v_local) q where q.id = p_resena) then raise exception 'sin permiso'; end if;
  if v_texto is null then delete from resenas_respuestas t where t.resena_id = p_resena and t.local_id = v_local; return; end if;
  insert into resenas_respuestas (resena_id, local_id, texto) values (p_resena, v_local, v_texto)
  on conflict (resena_id) do update set texto = excluded.texto, local_id = excluded.local_id, creada_en = now();
end $$;

-- ─────────────── Lo que ven las casas ───────────────
create or replace function ofertas_vigentes()
returns table (id uuid, lid uuid, texto text, hasta date, creada_en timestamptz)
language sql stable security definer set search_path = public as $$
  select o.id, o.local_id, o.texto, o.hasta, o.creada_en
  from ofertas_locales o join locales_responsables r on r.local_id = o.local_id and r.estado = 'aprobado'
  where o.hasta >= hoy_local()
    and (o.revisada or (select count(*) from ofertas_denuncias d where d.oferta_id = o.id) < 3);
$$;

-- Sin ubicación, los comercios de la casa y los que estén a p_km de ellos; con ubicación, los que estén a p_km de ahí. No se guarda.
create or replace function locales_de_zona(p_hogar uuid, p_lat double precision, p_lng double precision, p_km int)
returns table (lid uuid, nombre text, metros int, orden double precision, de_casa boolean, propio boolean, rubro text)
language sql stable security definer set search_path = public as $$
  with mios as (select distinct l.id, l.lat, l.lng from comercios c join locales l on l.id = c.local_id where c.hogar_id = p_hogar)
  select x.id, x.nombre, x.m, coalesce(x.m, x.de_mios), x.casa, x.user_id = auth.uid(), x.rubro from (
    select l.id, l.nombre, r.user_id, r.rubro,
      case when p_lat is not null and p_lng is not null then round(metros_entre(p_lat, p_lng, l.lat, l.lng))::int end as m,
      (select min(metros_entre(m.lat, m.lng, l.lat, l.lng)) from mios m) as de_mios,
      exists (select 1 from mios m where m.id = l.id) as casa
    from locales_responsables r join locales l on l.id = r.local_id where r.estado = 'aprobado') x
  where case when x.m is not null then x.m <= least(p_km, 30) * 1000 else x.casa or x.de_mios <= least(p_km, 30) * 1000 end;
$$;

create or replace function ofertas_cerca(p_hogar uuid, p_lat double precision default null, p_lng double precision default null, p_km int default 5)
returns table (id uuid, nombre text, texto text, hasta date, metros int, de_casa boolean, propia boolean, rubro text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  return query
    select v.id, z.nombre, v.texto, v.hasta, z.metros, z.de_casa, z.propio, z.rubro
    from ofertas_vigentes() v join locales_de_zona(p_hogar, p_lat, p_lng, p_km) z on z.lid = v.lid
    order by z.de_casa desc, z.orden, v.hasta, v.creada_en limit 40;
end $$;

create or replace function denunciar_oferta(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from hogar_miembros m where m.user_id = auth.uid()) then raise exception 'sin permiso'; end if;
  insert into ofertas_denuncias (oferta_id, user_id)
  select v.id, auth.uid() from ofertas_vigentes() v
  where v.id = p_id and not exists (select 1 from locales_responsables r where r.local_id = v.lid and r.user_id = auth.uid())
  on conflict do nothing;
end $$;

create or replace function resenas_comercio(p_hogar uuid, p_comercio uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare v_local uuid; v_propio boolean;
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  select c.local_id into v_local from comercios c where c.id = p_comercio and c.hogar_id = p_hogar;
  v_propio := exists (select 1 from locales_responsables r where r.local_id = v_local and r.user_id = auth.uid() and r.estado = 'aprobado');
  return json_build_object(
    'puede', not v_propio and exists (select 1 from compras k where k.comercio_id = p_comercio and k.hogar_id = p_hogar and k.cerrada_en is not null and k.total > 0),
    'propio', v_propio,
    'publica', participa(p_hogar) and v_local is not null,
    'local', (select json_build_object('telefono', f.telefono, 'horario', f.horario, 'direccion', f.direccion,
        'precios', coalesce((select json_agg(p) from (
          select p.nombre, p.unidad, p.precio from precios_locales p
          where p.local_id = v_local and p.actualizado_en > now() - interval '30 days'
            and moneda_de(r.user_id) = (select h.moneda from hogares h where h.id = p_hogar) order by p.nombre limit 100) p), '[]'::json))
      from locales_responsables r left join locales_fichas f on f.local_id = r.local_id
      where r.local_id = v_local and r.estado = 'aprobado'),
    'ofertas', coalesce((select json_agg(json_build_object('id', o.id, 'texto', o.texto, 'hasta', o.hasta) order by o.hasta, o.creada_en) from ofertas_vigentes() o where o.lid = v_local), '[]'::json),
    'resenas', coalesce((select json_agg(x) from (
      select v.id, v.puntaje, v.texto, v.creada_en, v.user_id = auth.uid() as mia, v.hogar_id = p_hogar as de_casa,
        (select t.texto from resenas_respuestas t where t.resena_id = v.id) as respuesta
      from resenas_visibles(p_hogar, p_comercio) v
      order by v.user_id = auth.uid() desc, v.creada_en desc limit 50) x), '[]'::json));
end $$;

-- ─────────────── Canjear puntos ───────────────
create or replace function saldo_puntos(p_user uuid) returns int
language sql stable security definer set search_path = public as $$
  select (coalesce((select sum(p.puntos) from puntos p where p.user_id = p_user), 0)
    - coalesce((select sum(k.puntos) from canjes k where k.user_id = p_user and (k.usado_en is not null or k.vence_en > now())), 0))::int;
$$;

create or replace function canjes_mes(p_user uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from canjes k where k.user_id = p_user and k.creado_en >= inicio_mes() and (k.usado_en is not null or k.vence_en > now());
$$;

create or replace function mis_puntos() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'total', saldo_puntos(auth.uid()),
    'canjes_quedan', greatest(0, 2 - canjes_mes(auth.uid())),
    'codigos', coalesce((select json_agg(k order by k.vence_en) from (
      select k.id, k.codigo, k.titulo, k.comercio, k.puntos, k.vence_en from canjes k
      where k.user_id = auth.uid() and k.usado_en is null and k.vence_en > now()) k), '[]'::json),
    'movimientos', coalesce((select json_agg(m) from (
      select p.motivo, p.puntos, p.detalle, p.creado_en from puntos p where p.user_id = auth.uid()
      union all
      select 'canje', -k.puntos, k.titulo || ' · ' || k.comercio, k.creado_en from canjes k
      where k.user_id = auth.uid() and (k.usado_en is not null or k.vence_en > now())
      order by creado_en desc limit 30) m), '[]'::json));
$$;

create or replace function descuentos_cerca(p_hogar uuid, p_lat double precision default null, p_lng double precision default null, p_km int default 5)
returns table (id uuid, nombre text, titulo text, puntos int, quedan int, metros int, de_casa boolean, ya boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  return query
    select d.id, z.nombre, d.titulo, d.puntos, greatest(0, d.cupo - entregados_mes(d.id)), z.metros, z.de_casa,
      exists (select 1 from canjes k where k.descuento_id = d.id and k.user_id = auth.uid() and k.creado_en >= inicio_mes() and (k.usado_en is not null or k.vence_en > now()))
    from descuentos d join locales_de_zona(p_hogar, p_lat, p_lng, p_km) z on z.lid = d.local_id
    where d.activo and not z.propio
    order by z.de_casa desc, z.orden, d.puntos limit 40;
end $$;

-- Las compras las carga cada casa y nadie las comprueba: por eso hay topes. 2 canjes por persona y por mes,
-- uno de cada descuento, y el cupo mensual que ponga el comercio.
create or replace function canjear(p_hogar uuid, p_descuento uuid) returns void
language plpgsql security definer set search_path = public as $$
declare d descuentos; v_codigo text; v_nombre text; v_bytes bytea;
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  perform pg_advisory_xact_lock(hashtext('canje' || auth.uid())); -- dos toques a la vez no gastan dos veces
  select x.* into d from descuentos x join locales_responsables r on r.local_id = x.local_id and r.estado = 'aprobado' and r.user_id <> auth.uid()
  where x.id = p_descuento and x.activo for update of x;
  if d.id is null then raise exception 'ya no está' using errcode = 'SH005'; end if;
  if exists (select 1 from canjes k where k.descuento_id = d.id and k.user_id = auth.uid() and k.creado_en >= inicio_mes() and (k.usado_en is not null or k.vence_en > now())) then
    raise exception 'ya lo canjeaste este mes' using errcode = 'SH004';
  end if;
  if canjes_mes(auth.uid()) >= 2 then raise exception 'dos por mes' using errcode = 'SH003'; end if;
  if entregados_mes(d.id) >= d.cupo then raise exception 'sin cupo' using errcode = 'SH002'; end if;
  if saldo_puntos(auth.uid()) < d.puntos then raise exception 'no alcanzan los puntos' using errcode = 'SH001'; end if;
  select l.nombre into v_nombre from locales l where l.id = d.local_id;
  loop
    v_bytes := uuid_send(gen_random_uuid()); -- sin 0, O, 1, I ni L, que se confunden al dictarlos
    select string_agg(substr('23456789ABCDEFGHJKMNPQRSTUVWXYZ', get_byte(v_bytes, i) % 31 + 1, 1), '') into v_codigo from generate_series(0, 5) i;
    exit when not exists (select 1 from canjes k where k.codigo = v_codigo);
  end loop;
  insert into canjes (user_id, descuento_id, local_id, comercio, titulo, puntos, codigo, vence_en)
  values (auth.uid(), d.id, d.local_id, v_nombre, d.titulo, d.puntos, v_codigo, now() + interval '7 days');
end $$;

-- Arrepentirse antes de usarlo devuelve los puntos y el lugar del cupo.
create or replace function devolver_canje(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from canjes k where k.id = p_id and k.user_id = auth.uid() and k.usado_en is null and k.vence_en > now();
  if not found then raise exception 'ya se usó o venció' using errcode = 'SH005'; end if;
end $$;

create or replace function resenar(p_hogar uuid, p_comercio uuid, p_puntaje int, p_texto text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_texto text := nullif(btrim(regexp_replace(p_texto, '\s+', ' ', 'g')), '');
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  if not exists (select 1 from compras k where k.comercio_id = p_comercio and k.hogar_id = p_hogar and k.cerrada_en is not null and k.total > 0) then
    raise exception 'sin compras';
  end if;
  if exists (select 1 from locales_responsables r join comercios c on c.local_id = r.local_id
      where c.id = p_comercio and r.user_id = auth.uid() and r.estado = 'aprobado') then
    raise exception 'es tu comercio';
  end if;
  -- la respuesta contestaba a lo que decía antes
  delete from resenas_respuestas t using resenas r
  where t.resena_id = r.id and r.user_id = auth.uid() and r.comercio_id = p_comercio
    and (r.puntaje <> p_puntaje or r.texto is distinct from v_texto);
  insert into resenas (user_id, hogar_id, comercio_id, puntaje, texto)
  values (auth.uid(), p_hogar, p_comercio, p_puntaje, v_texto)
  on conflict (user_id, comercio_id) do update set puntaje = excluded.puntaje, texto = excluded.texto, creada_en = now();

  -- 5 puntos la primera vez que se opina de un comercio, hasta 3 por día
  if (select count(*) from puntos p where p.user_id = auth.uid() and p.motivo = 'resena' and p.creado_en > now() - interval '1 day') < 3 then
    insert into puntos (user_id, motivo, referencia, puntos, detalle)
    select auth.uid(), 'resena', p_comercio, 5, c.nombre from comercios c where c.id = p_comercio
    on conflict do nothing;
  end if;
end $$;

-- Un precio está en la moneda de la casa que lo cargó: solo se compara con casas y comercios de esa misma moneda.
-- Si una casa cambia de moneda, lo que había compartido deja de valer.
create or replace function borrar_precios_otra_moneda() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from precios_comunidad where hogar_id = new.id;
  return new;
end $$;
drop trigger if exists cambio_moneda on hogares;
create trigger cambio_moneda after update of moneda on hogares
  for each row when (old.moneda is distinct from new.moneda) execute function borrar_precios_otra_moneda();

-- La moneda en la que carga precios quien tiene el panel: la de la última casa a la que se sumó, que es la que abre la app.
create or replace function moneda_de(p_user uuid) returns text
language sql stable security definer set search_path = public as $$
  select h.moneda from hogar_miembros m join hogares h on h.id = m.hogar_id
  where m.user_id = p_user order by m.creado_en desc limit 1;
$$;

-- Igual que en comunidad2.sql, más la moneda.
drop function if exists precios_vigentes(text[]);
drop function if exists precios_vigentes(text[], text);
create function precios_vigentes(p_codigos text[], p_moneda text default null)
returns table (codigo text, lid uuid, p numeric, v timestamptz, casas int, raro boolean)
language sql stable security definer set search_path = public as $$
  with vig as (
    select pc.* from precios_comunidad pc
    where pc.codigo_barras = any (p_codigos) and pc.visto_en > now() - interval '30 days'
      and (p_moneda is null or exists (select 1 from hogares h where h.id = pc.hogar_id and h.moneda = p_moneda))
  ), eval as (
    select a.codigo_barras, a.local_id, a.precio, a.visto_en,
      (select count(*) from vig b where b.codigo_barras = a.codigo_barras and b.local_id = a.local_id
        and abs(b.precio - a.precio) <= a.precio * 0.05)::int as casas,
      r.n, r.m
    from vig a cross join lateral (
      select count(*) as n, (percentile_cont(0.5) within group (order by b.precio))::numeric as m
      from vig b where b.codigo_barras = a.codigo_barras and (b.local_id, b.hogar_id) <> (a.local_id, a.hogar_id)
    ) r
  ), marcado as (
    -- con un solo precio para comparar, solo se desconfía del que parece demasiado barato
    select e.*, coalesce(e.casas < 2 and case
      when e.n >= 2 then e.precio < e.m / 2 or e.precio > e.m * 2
      when e.n = 1 then e.precio < e.m / 3
      else false end, false) as raro
    from eval e
  )
  select distinct on (x.codigo_barras, x.local_id) x.codigo_barras, x.local_id, x.precio, x.visto_en, x.casas, x.raro
  from marcado x
  order by x.codigo_barras, x.local_id, x.raro, x.visto_en desc;
$$;

-- Los precios que vieron las casas junto con los que publica cada comercio.
-- Vale el del comercio, salvo que después al menos dos casas hayan visto otro.
drop function if exists precios_con_locales(text[]);
create or replace function precios_con_locales(p_codigos text[], p_moneda text)
returns table (codigo text, lid uuid, p numeric, v timestamptz, casas int, raro boolean, oficial boolean)
language sql stable security definer set search_path = public as $$
  with casas as (select * from precios_vigentes(p_codigos, p_moneda)),
  propios as (
    select pl.codigo_barras as codigo, pl.local_id as lid, pl.precio as p, pl.actualizado_en as v,
      -- un precio publicado a menos de la mitad que en los demás lugares queda a confirmar
      coalesce((select count(*) >= 2 and pl.precio < percentile_cont(0.5) within group (order by o.p) / 2
        from casas o where o.codigo = pl.codigo_barras and o.lid <> pl.local_id and not o.raro), false) as raro
    from precios_locales pl join locales_responsables r on r.local_id = pl.local_id and r.estado = 'aprobado'
    where pl.codigo_barras = any (p_codigos) and pl.unidad = 'u' and moneda_de(r.user_id) = p_moneda and pl.actualizado_en > now() - interval '30 days'
  ), junto as (
    select coalesce(o.codigo, c.codigo) as codigo, coalesce(o.lid, c.lid) as lid, o.p as op, o.v as ov, o.raro as oraro,
      c.p as cp, c.v as cv, c.casas, c.raro as craro,
      o.p is not null and (c.p is null or abs(c.p - o.p) <= o.p * 0.05 or c.v <= o.v or c.casas < 2) as gana
    from propios o full join casas c on c.codigo = o.codigo and c.lid = o.lid
  )
  select j.codigo, j.lid, case when j.gana then j.op else j.cp end, case when j.gana then j.ov else j.cv end,
    case when j.gana and (j.cp is null or abs(j.cp - j.op) > j.op * 0.05) then 0 else j.casas end,
    -- si las casas vieron ese mismo precio, está confirmado
    case when j.gana then j.oraro and not coalesce(j.casas >= 2 and abs(j.cp - j.op) <= j.op * 0.05, false) else j.craro end, j.gana
  from junto j;
$$;

drop function if exists mejores_precios(uuid, text, uuid, double precision, double precision);
create function mejores_precios(p_hogar uuid, p_codigo text, p_comercio uuid default null,
  p_lat double precision default null, p_lng double precision default null)
returns table (local_id uuid, nombre text, metros int, precio numeric, visto_en timestamptz, es_aca boolean,
  casas int, raro boolean, mio_en timestamptz, oficial boolean)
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
    select c.lid, c.n, round(c.m)::int, c.p, c.v, coalesce(c.lid = v_aca, false), c.casas, c.raro,
      (select pc.visto_en from precios_comunidad pc
        where pc.codigo_barras = p_codigo and pc.local_id = c.lid and pc.hogar_id = p_hogar), c.oficial
    from (
      select u.*, l.nombre as n, metros_entre(v_lat, v_lng, l.lat, l.lng) as m
      from precios_con_locales(array[p_codigo], (select h.moneda from hogares h where h.id = p_hogar)) u join locales l on l.id = u.lid
    ) c
    where c.m <= 10000 or c.lid = v_aca
    order by c.raro, c.p, c.m limit 20;
end $$;

revoke execute on function inicio_mes(), entregados_mes(uuid), limpiar_codigo(text), saldo_puntos(uuid), canjes_mes(uuid),
  locales_de_zona(uuid, double precision, double precision, int), ofertas_vigentes(), hoy_local(), es_administrador(), mi_local(), vaciar_local(uuid), resenas_publicas(uuid), precios_con_locales(text[], text), precios_vigentes(text[], text), moneda_de(uuid), borrar_precios_otra_moneda() from public, anon, authenticated;
revoke execute on function locales_para_pedir(double precision, double precision),
  pedir_comercio(double precision, double precision, text, text, uuid, text), dejar_comercio(), solicitudes_comercios(), resolver_solicitud(uuid, boolean),
  mi_comercio(), guardar_ficha(text, text, text, text), guardar_precio_local(text, text, text, numeric, uuid), borrar_precio_local(uuid),
  crear_descuento(text, int, int), quitar_descuento(uuid), revisar_codigo(text), usar_codigo(text), mis_puntos(),
  descuentos_cerca(uuid, double precision, double precision, int), canjear(uuid, uuid), devolver_canje(uuid),
  publicar_oferta(text, date), quitar_oferta(uuid), ofertas_cerca(uuid, double precision, double precision, int), denunciar_oferta(uuid),
  ofertas_denunciadas(), resolver_oferta(uuid, boolean), confirmar_precios_local(), responder_resena(uuid, text), resenas_comercio(uuid, uuid), resenar(uuid, uuid, int, text),
  mejores_precios(uuid, text, uuid, double precision, double precision) from public, anon;
grant execute on function locales_para_pedir(double precision, double precision),
  pedir_comercio(double precision, double precision, text, text, uuid, text), dejar_comercio(), solicitudes_comercios(), resolver_solicitud(uuid, boolean),
  mi_comercio(), guardar_ficha(text, text, text, text), guardar_precio_local(text, text, text, numeric, uuid), borrar_precio_local(uuid),
  crear_descuento(text, int, int), quitar_descuento(uuid), revisar_codigo(text), usar_codigo(text), mis_puntos(),
  descuentos_cerca(uuid, double precision, double precision, int), canjear(uuid, uuid), devolver_canje(uuid),
  publicar_oferta(text, date), quitar_oferta(uuid), ofertas_cerca(uuid, double precision, double precision, int), denunciar_oferta(uuid),
  ofertas_denunciadas(), resolver_oferta(uuid, boolean), confirmar_precios_local(), responder_resena(uuid, text), resenas_comercio(uuid, uuid), resenar(uuid, uuid, int, text),
  mejores_precios(uuid, text, uuid, double precision, double precision) to authenticated;

-- ─────────────── Envíos a domicilio ───────────────
create or replace function configurar_envio(p_activo boolean, p_precio numeric, p_km numeric, p_minimo numeric, p_nota text) returns void
language plpgsql security definer set search_path = public as $$
declare v_local uuid := mi_local();
begin
  insert into envios_locales values (v_local, p_activo, p_precio, p_km, coalesce(p_minimo, 0), nullif(btrim(regexp_replace(p_nota, '\s+', ' ', 'g')), ''))
  on conflict (local_id) do update set activo = excluded.activo, precio = excluded.precio, km = excluded.km, minimo = excluded.minimo, nota = excluded.nota;
end $$;

-- Lo que quedó sin cerrar: nadie lo aceptó en 3 horas, o pasó un día sin novedades. A los 90 días se borra.
create or replace function cerrar_pedidos_viejos() returns void
language sql security definer set search_path = public as $$
  update pedidos_envio set estado = 'vencido'
  where estado = 'nuevo' and creado_en < now() - interval '3 hours' or estado = 'aceptado' and actualizado_en < now() - interval '1 day';
  update pedidos_envio set estado = 'entregado' where estado = 'en_camino' and actualizado_en < now() - interval '1 day';
  delete from pedidos_envio where creado_en < now() - interval '90 days';
$$;

-- El precio que publica ese comercio, por código o por nombre. Null si no lo publicó o venció.
create or replace function precio_en_local(p_local uuid, p_codigo text, p_nombre text, p_unidad text) returns numeric
language sql stable security definer set search_path = public as $$
  select p.precio from precios_locales p
  where p.local_id = p_local and p.unidad = p_unidad and p.actualizado_en > now() - interval '30 days'
    and (p.codigo_barras = p_codigo or lower(p.nombre) = lower(btrim(p_nombre)))
  order by p.codigo_barras = p_codigo desc nulls last limit 1;
$$;

-- Los comercios que llevan hasta ahí. Sin ubicación, los que llegan cerca de los comercios de la casa.
create or replace function envios_cerca(p_hogar uuid, p_lat double precision default null, p_lng double precision default null)
returns table (id uuid, nombre text, precio numeric, km numeric, minimo numeric, nota text, metros int, de_casa boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  return query
    select z.lid, z.nombre, e.precio, e.km, e.minimo, e.nota, z.metros, z.de_casa
    from envios_locales e join locales_de_zona(p_hogar, p_lat, p_lng, 15) z on z.lid = e.local_id
    join locales_responsables r on r.local_id = e.local_id and r.estado = 'aprobado'
    where e.activo and not z.propio and z.orden <= e.km * 1000
      and moneda_de(r.user_id) = (select h.moneda from hogares h where h.id = p_hogar)
    order by z.de_casa desc, z.orden limit 30;
end $$;

-- p_items: [{ nombre, cantidad, unidad, codigo }]. Devuelve los precios publicados, en el mismo orden.
create or replace function cotizar_envio(p_hogar uuid, p_local uuid, p_items jsonb) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_miembro(p_hogar) or not exists (select 1 from envios_locales e where e.local_id = p_local and e.activo) then raise exception 'sin permiso'; end if;
  if jsonb_array_length(p_items) > 60 then raise exception 'demasiados productos' using errcode = '22023'; end if;
  return (select coalesce(json_agg(precio_en_local(p_local, i.x->>'codigo', i.x->>'nombre', i.x->>'unidad') order by i.n), '[]'::json)
    from jsonb_array_elements(p_items) with ordinality i(x, n));
end $$;

create or replace function pedir_envio(p_hogar uuid, p_local uuid, p_items jsonb, p_direccion text, p_telefono text, p_nota text, p_lat double precision, p_lng double precision, p_zona text default null)
returns void language plpgsql security definer set search_path = public as $$
declare e envios_locales; v_nombre text; v_metros int; v_items jsonb; v_moneda text; v_lista uuid[];
begin
  if not es_miembro(p_hogar) or p_lat is null or p_lng is null then raise exception 'sin permiso'; end if;
  perform pg_advisory_xact_lock(hashtext('envio' || p_hogar)); -- dos toques a la vez no piden dos veces
  perform cerrar_pedidos_viejos();
  select h.moneda into v_moneda from hogares h where h.id = p_hogar;
  select x.*, l.nombre, round(metros_entre(p_lat, p_lng, l.lat, l.lng)) into e.local_id, e.activo, e.precio, e.km, e.minimo, e.nota, v_nombre, v_metros
  from envios_locales x join locales l on l.id = x.local_id
  join locales_responsables r on r.local_id = x.local_id and r.estado = 'aprobado' and r.user_id <> auth.uid()
  where x.local_id = p_local and x.activo and moneda_de(r.user_id) = v_moneda;
  if e.local_id is null or v_metros > e.km * 1000 then raise exception 'no llega hasta ahí' using errcode = 'SH010'; end if;
  if exists (select 1 from pedidos_envio p where p.hogar_id = p_hogar and p.local_id = p_local and p.estado in ('nuevo', 'aceptado', 'en_camino')) then
    raise exception 'ya hay un pedido' using errcode = 'SH011';
  end if;
  if (select count(*) from pedidos_envio p where p.hogar_id = p_hogar and p.creado_en > now() - interval '1 day') >= 10 then
    raise exception 'demasiados pedidos' using errcode = 'SH013';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 60
    or exists (select 1 from jsonb_array_elements(p_items) x where char_length(btrim(coalesce(x->>'nombre', ''))) not between 1 and 120
      or coalesce((x->>'cantidad')::numeric, 0) not between 0.01 and 999 or coalesce(x->>'unidad', '') not in ('u', 'kg', 'L')) then
    raise exception 'productos inválidos' using errcode = '22023';
  end if;
  select jsonb_agg(jsonb_build_object('nombre', btrim(i.x->>'nombre'), 'cantidad', (i.x->>'cantidad')::numeric, 'unidad', i.x->>'unidad',
      'precio', precio_en_local(p_local, i.x->>'codigo', i.x->>'nombre', i.x->>'unidad')) order by i.n),
    array_agg((select li.id from lista_items li where li.id::text = i.x->>'id' and li.hogar_id = p_hogar and li.compra_id is null) order by i.n)
  into v_items, v_lista
  from jsonb_array_elements(p_items) with ordinality i(x, n);
  insert into pedidos_envio (hogar_id, user_id, local_id, comercio, items, envio, moneda, metros, direccion, telefono, nota, lat, lng, lista, zona)
  values (p_hogar, auth.uid(), p_local, v_nombre, v_items, e.precio, v_moneda, v_metros, btrim(p_direccion), btrim(p_telefono), nullif(btrim(p_nota), ''),
    round(p_lat::numeric, 4), round(p_lng::numeric, 4), v_lista,
    (select z.name from pg_timezone_names z where z.name = p_zona));
end $$;

-- Los de la casa: los que están en curso y los últimos terminados.
create or replace function pedidos_casa(p_hogar uuid) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  perform cerrar_pedidos_viejos();
  return (select coalesce(json_agg(x), '[]'::json) from (
    select p.id, p.comercio, p.estado, p.items, p.envio, p.total, p.moneda, p.motivo, p.creado_en, p.actualizado_en, p.lista,
      (select c.total from compras c where c.id = p.compra_id) as sumado,
      (select count(*) from lista_items li where li.compra_id = p.compra_id)::int as tachados,
      (select f.telefono from locales_fichas f where f.local_id = p.local_id) as telefono
    from pedidos_envio p where p.hogar_id = p_hogar
    order by p.estado in ('nuevo', 'aceptado', 'en_camino') desc, p.creado_en desc limit 8) x);
end $$;

create or replace function cancelar_envio(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update pedidos_envio p set estado = 'cancelado' where p.id = p_id and es_miembro(p.hogar_id) and p.estado in ('nuevo', 'aceptado');
  if not found then raise exception 'ya salió o terminó' using errcode = 'SH012'; end if;
end $$;

-- Los del comercio: los que están en curso, del más viejo al más nuevo, y los que terminaron en los últimos dos días.
create or replace function pedidos_local() returns json
language plpgsql security definer set search_path = public as $$
declare v_local uuid := mi_local();
begin
  perform cerrar_pedidos_viejos();
  return (select coalesce(json_agg(x), '[]'::json) from (
    select p.id, p.estado, p.items, p.envio, p.total, p.moneda, p.metros, p.direccion, p.telefono, p.nota, p.lat, p.lng, p.motivo, p.creado_en, p.actualizado_en
    from pedidos_envio p where p.local_id = v_local and (p.estado in ('nuevo', 'aceptado', 'en_camino') or p.actualizado_en > now() - interval '2 days')
    order by p.estado in ('nuevo', 'aceptado', 'en_camino') desc, case when p.estado in ('nuevo', 'aceptado', 'en_camino') then p.creado_en end, p.actualizado_en desc limit 60) x);
end $$;

create or replace function mover_envio(p_id uuid, p_estado text, p_total numeric default null, p_motivo text default null) returns void
language plpgsql security definer set search_path = public as $$
declare v_local uuid := mi_local();
begin
  if p_estado = 'aceptado' and (p_total is null or p_total <= 0) then raise exception 'falta el total' using errcode = '22023'; end if;
  update pedidos_envio p set estado = p_estado, total = coalesce(case when p_estado = 'aceptado' then p_total end, p.total), motivo = case when p_estado = 'rechazado' then coalesce(p_motivo, 'otro') end
  where p.id = p_id and p.local_id = v_local and case p_estado
    when 'aceptado' then p.estado = 'nuevo' and p.creado_en > now() - interval '3 hours'
    when 'rechazado' then p.estado in ('nuevo', 'aceptado')
    when 'en_camino' then p.estado = 'aceptado'
    when 'entregado' then p.estado = 'en_camino'
    else false end;
  if not found then raise exception 'el pedido cambió' using errcode = 'SH012'; end if;
end $$;

-- Al entregarse, lo pedido se tacha de la lista y entra en el gasto de la casa, con el envío.
-- Lo mueve el comercio: por eso todo queda a nombre de quien pidió, y la casa lo puede deshacer.
create or replace function anotar_entrega() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_comercio uuid; v_compra uuid; v_nombre text; v_productos int; v_exacto boolean;
begin
  if new.estado <> 'entregado' or old.estado = 'entregado' or new.total is null then return null; end if;
  -- si algo falla acá, el pedido queda entregado igual
  begin
    -- la casa ya lo había cerrado a mano como una compra: no se cuenta dos veces
    if exists (select 1 from lista_items li where li.id = any(new.lista) and li.compra_id is not null)
      and not exists (select 1 from lista_items li where li.id = any(new.lista) and li.compra_id is null) then return null; end if;

    select c.id into v_comercio from comercios c where c.hogar_id = new.hogar_id and c.local_id = new.local_id order by c.archivado limit 1;
    if v_comercio is null then
      insert into comercios (hogar_id, nombre, lat, lng, local_id)
      select new.hogar_id, new.comercio, l.lat, l.lng, l.id from (select 1) x left join locales l on l.id = new.local_id
      on conflict (hogar_id, nombre) do update set nombre = excluded.nombre returning id into v_comercio;
    end if;
    insert into compras (hogar_id, comercio_id, fecha, total, cerrada_en, cerrada_por)
    values (new.hogar_id, v_comercio, coalesce((now() at time zone new.zona)::date, hoy_local()), new.total + new.envio, now(), new.user_id) returning id into v_compra;

    insert into compra_items (compra_id, producto_id, categoria_id, nombre, cantidad, unidad, precio_unitario)
    select v_compra, li.producto_id, li.categoria_id, i.x->>'nombre', (i.x->>'cantidad')::numeric, i.x->>'unidad', (i.x->>'precio')::numeric
    from jsonb_array_elements(new.items) with ordinality i(x, n) left join lista_items li on li.id = new.lista[i.n]
    where i.x->>'precio' is not null;
    -- los precios valen para comparar solo si el comercio cobró justo eso
    select count(*), coalesce(bool_and(i.x->>'precio' is not null), false) and abs(coalesce(sum((i.x->>'precio')::numeric * (i.x->>'cantidad')::numeric), 0) - new.total) < 1
    into v_productos, v_exacto from jsonb_array_elements(new.items) i(x);
    if v_exacto then
      insert into precios (hogar_id, comercio_id, producto_id, nombre, precio_unitario, unidad)
      select new.hogar_id, v_comercio, ci.producto_id, ci.nombre, ci.precio_unitario, ci.unidad from compra_items ci where ci.compra_id = v_compra;
    end if;
    update lista_items li set compra_id = v_compra, tildado = true, cantidad = (i.x->>'cantidad')::numeric,
      precio_unitario = (i.x->>'precio')::numeric, precio_comercio_id = v_comercio
    from jsonb_array_elements(new.items) with ordinality i(x, n)
    where li.id = new.lista[i.n] and li.hogar_id = new.hogar_id and li.compra_id is null;
    update pedidos_envio set compra_id = v_compra where id = new.id;

    -- los mismos puntos que una compra cerrada, para quien pidió
    if new.user_id is not null and (select count(*) from puntos p where p.user_id = new.user_id and p.motivo = 'compra' and p.creado_en > now() - interval '1 day') < 3 then
      select c.nombre into v_nombre from comercios c where c.id = v_comercio;
      insert into puntos (user_id, motivo, referencia, puntos, detalle)
      values (new.user_id, 'compra', v_compra, 10 + least(v_productos, 20), v_nombre) on conflict do nothing;
    end if;
  exception when others then raise warning 'anotar_entrega: %', sqlerrm;
  end;
  return null;
end $$;
drop trigger if exists pedido_entregado on pedidos_envio;
create trigger pedido_entregado after update of estado on pedidos_envio for each row execute function anotar_entrega();

-- El comercio dijo que lo entregó y no llegó: vuelve a la lista y sale del gasto.
create or replace function no_llego_envio(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_compra uuid;
begin
  select p.compra_id into v_compra from pedidos_envio p where p.id = p_id and es_miembro(p.hogar_id) and p.estado = 'entregado' for update;
  if v_compra is null then raise exception 'ya no se puede deshacer' using errcode = 'SH012'; end if;
  update lista_items set compra_id = null, tildado = false, precio_unitario = null, precio_comercio_id = null where compra_id = v_compra;
  delete from puntos where motivo = 'compra' and referencia = v_compra;
  delete from compras where id = v_compra;
end $$;

revoke execute on function anotar_entrega(), olvidar_direccion(), cerrar_pedidos_viejos(), precio_en_local(uuid, text, text, text) from public, anon, authenticated;
revoke execute on function configurar_envio(boolean, numeric, numeric, numeric, text), envios_cerca(uuid, double precision, double precision), cotizar_envio(uuid, uuid, jsonb),
  pedir_envio(uuid, uuid, jsonb, text, text, text, double precision, double precision, text), pedidos_casa(uuid), cancelar_envio(uuid), no_llego_envio(uuid), pedidos_local(), mover_envio(uuid, text, numeric, text) from public, anon;
grant execute on function configurar_envio(boolean, numeric, numeric, numeric, text), envios_cerca(uuid, double precision, double precision), cotizar_envio(uuid, uuid, jsonb),
  pedir_envio(uuid, uuid, jsonb, text, text, text, double precision, double precision, text), pedidos_casa(uuid), cancelar_envio(uuid), no_llego_envio(uuid), pedidos_local(), mover_envio(uuid, text, numeric, text) to authenticated;

-- ─────────────── Avisos en el celular ───────────────
-- Los manda la función supabase/functions/avisar. Acá quedan los celulares que los pidieron y lo que falta mandar.
create table if not exists avisos_dispositivos (
  endpoint text primary key check (char_length(endpoint) <= 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|jmt17\.google\.com|([a-z0-9-]+\.)+push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)/'),
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'),
  idioma text not null check (idioma in ('es', 'en', 'pt')),
  visto_en timestamptz not null default now()
);
create index if not exists avisos_dispositivos_user on avisos_dispositivos (user_id);
create table if not exists avisos_cola (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  datos jsonb not null, -- sin dirección, teléfono ni productos
  creado_en timestamptz not null default now()
);
create table if not exists avisos_claves (id int primary key default 1 check (id = 1), publica text not null, privada jsonb not null);
alter table avisos_dispositivos enable row level security;
alter table avisos_cola enable row level security;
alter table avisos_claves enable row level security;
revoke all on avisos_dispositivos, avisos_cola, avisos_claves from public, anon, authenticated;

create or replace function guardar_aviso(p_endpoint text, p_p256dh text, p_auth text, p_idioma text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sin permiso'; end if;
  -- si ya estaba a nombre de otra cuenta, ahora es de quien usa ese celular
  insert into avisos_dispositivos values (p_endpoint, auth.uid(), p_p256dh, p_auth, p_idioma)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, idioma = excluded.idioma, visto_en = now();
  delete from avisos_dispositivos where endpoint in (select d.endpoint from avisos_dispositivos d where d.user_id = auth.uid() order by d.visto_en desc offset 10);
end $$;

create or replace function quitar_aviso(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from avisos_dispositivos where endpoint = p_endpoint and user_id = auth.uid();
$$;

create or replace function anotar_aviso() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_quien uuid;
begin
  if tg_op = 'UPDATE' and new.estado = old.estado then return null; end if;
  if new.estado in ('nuevo', 'cancelado') then
    select r.user_id into v_quien from locales_responsables r where r.local_id = new.local_id and r.estado = 'aprobado';
  elsif new.estado in ('aceptado', 'en_camino', 'rechazado') then v_quien := new.user_id;
  end if;
  insert into avisos_cola (user_id, datos)
  select v_quien, jsonb_build_object('tipo', new.estado, 'pedido', new.id, 'comercio', new.comercio, 'productos', jsonb_array_length(new.items), 'metros', new.metros)
  where v_quien is distinct from auth.uid() and exists (select 1 from avisos_dispositivos d where d.user_id = v_quien);
  return null;
end $$;
drop trigger if exists pedido_avisar on pedidos_envio;
create trigger pedido_avisar after insert or update of estado on pedidos_envio for each row execute function anotar_aviso();

-- Lo que usa la función que manda los avisos. La primera clave que llega es la que queda.
create or replace function avisos_clave(p_publica text default null, p_privada jsonb default null) returns json
language plpgsql security definer set search_path = public as $$
begin
  if p_publica is not null then insert into avisos_claves values (1, p_publica, p_privada) on conflict do nothing; end if;
  return (select json_build_object('publica', c.publica, 'privada', c.privada) from avisos_claves c);
end $$;

-- Cada aviso se entrega una sola vez. Lo que tiene más de media hora ya no sirve.
create or replace function avisos_tomar() returns json
language plpgsql security definer set search_path = public as $$
declare v json;
begin
  delete from avisos_cola where creado_en < now() - interval '30 minutes';
  with van as (delete from avisos_cola where id in (select c.id from avisos_cola c order by c.id limit 100 for update skip locked) returning *)
  select coalesce(json_agg(json_build_object('endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth, 'idioma', d.idioma, 'datos', v.datos) order by v.id), '[]'::json) into v
  from van v join avisos_dispositivos d on d.user_id = v.user_id;
  return v;
end $$;

create or replace function avisos_olvidar(p_endpoint text) returns void
language sql security definer set search_path = public as $$ delete from avisos_dispositivos where endpoint = p_endpoint; $$;

revoke execute on function anotar_aviso(), avisos_clave(text, jsonb), avisos_tomar(), avisos_olvidar(text) from public, anon, authenticated;
grant execute on function avisos_clave(text, jsonb), avisos_tomar(), avisos_olvidar(text) to service_role;
revoke execute on function guardar_aviso(text, text, text, text), quitar_aviso(text) from public, anon;
grant execute on function guardar_aviso(text, text, text, text), quitar_aviso(text) to authenticated;

commit;

notify pgrst, 'reload schema';
