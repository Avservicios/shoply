-- Reseñas de comercios y puntos por compras.
-- Pegar entero en Supabase → SQL Editor → Run, después de comunidad2.sql. Se puede correr más de una vez.
-- No modifica ni borra listas, compras ni precios.
--
-- Las tablas nuevas no se leen ni se escriben desde la app: todo pasa por las funciones de abajo.
-- Una reseña la ven otras casas solo si las dos participan de los precios compartidos y el comercio
-- está ubicado en el mapa. Nunca se muestra quién la escribió.

begin;

create table if not exists resenas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  hogar_id uuid not null references hogares(id) on delete cascade,
  comercio_id uuid not null references comercios(id) on delete cascade,
  puntaje smallint not null check (puntaje between 1 and 5),
  texto text check (char_length(texto) <= 300),
  creada_en timestamptz not null default now(),
  unique (user_id, comercio_id)
);
create index if not exists resenas_comercio_idx on resenas (comercio_id);

create table if not exists resenas_denuncias (
  resena_id uuid not null references resenas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (resena_id, user_id)
);

-- Un movimiento por motivo y referencia: la misma compra no suma dos veces.
create table if not exists puntos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  motivo text not null check (motivo in ('compra', 'resena')),
  referencia uuid not null,
  puntos int not null check (puntos > 0),
  detalle text,
  creado_en timestamptz not null default now(),
  unique (user_id, motivo, referencia)
);

alter table resenas enable row level security;
alter table resenas_denuncias enable row level security;
alter table puntos enable row level security;
revoke all on resenas, resenas_denuncias, puntos from public, anon, authenticated;

-- ─────────────── Puntos ───────────────
-- Cada compra cerrada suma 10, más 1 por producto (hasta 20). Hasta 3 compras por día.
-- Las compras las declara cada casa: antes de que los puntos valgan plata hace falta comprobarlas con el comercio.
create or replace function puntos_por_compra() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_productos int; v_comercio text;
begin
  if auth.uid() is null or new.cerrada_en is null or new.total <= 0 or old.total > 0 then return new; end if;
  -- si algo falla acá, la compra se cierra igual
  begin
    if (select count(*) from puntos p where p.user_id = auth.uid() and p.motivo = 'compra' and p.creado_en > now() - interval '1 day') < 3 then
      select count(*) into v_productos from compra_items ci where ci.compra_id = new.id;
      select c.nombre into v_comercio from comercios c where c.id = new.comercio_id;
      insert into puntos (user_id, motivo, referencia, puntos, detalle)
      values (auth.uid(), 'compra', new.id, 10 + least(v_productos, 20), v_comercio)
      on conflict do nothing;
    end if;
  exception when others then null;
  end;
  return new;
end $$;
drop trigger if exists puntos_por_compra on compras;
create trigger puntos_por_compra after update of total on compras
  for each row execute function puntos_por_compra();

-- Las compras ya cerradas también suman, a quien las cerró.
insert into puntos (user_id, motivo, referencia, puntos, detalle, creado_en)
select c.cerrada_por, 'compra', c.id, 10 + least((select count(*) from compra_items ci where ci.compra_id = c.id), 20)::int, co.nombre, c.cerrada_en
from compras c join comercios co on co.id = c.comercio_id
where c.cerrada_por is not null and c.cerrada_en is not null and c.total > 0
on conflict do nothing;

create or replace function mis_puntos() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'total', coalesce((select sum(p.puntos) from puntos p where p.user_id = auth.uid()), 0),
    'movimientos', coalesce((select json_agg(m) from (
      select p.motivo, p.puntos, p.detalle, p.creado_en from puntos p
      where p.user_id = auth.uid() order by p.creado_en desc limit 30) m), '[]'::json));
$$;

-- ─────────────── Reseñas ───────────────
-- Las que puede ver una casa sobre uno de sus comercios. Con 3 denuncias se ocultan a los demás.
create or replace function resenas_visibles(p_hogar uuid, p_comercio uuid)
returns table (id uuid, user_id uuid, hogar_id uuid, puntaje smallint, texto text, creada_en timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.user_id, r.hogar_id, r.puntaje, r.texto, r.creada_en
  from resenas r join comercios suyo on suyo.id = r.comercio_id
  join comercios mio on mio.id = p_comercio and mio.hogar_id = p_hogar
  join hogares h on h.id = r.hogar_id
  where r.hogar_id = p_hogar and r.comercio_id = p_comercio
     or r.hogar_id <> p_hogar and suyo.local_id = mio.local_id and h.comparte_precios and participa(p_hogar)
        and (select count(*) from resenas_denuncias d where d.resena_id = r.id) < 3;
$$;

create or replace function puntajes_comercios(p_hogar uuid)
returns table (comercio_id uuid, promedio numeric, cantidad int, mio int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  return query
    select c.id, round(avg(v.puntaje), 1), count(*)::int, max(case when v.user_id = auth.uid() then v.puntaje end)::int
    from comercios c cross join lateral resenas_visibles(p_hogar, c.id) v
    where c.hogar_id = p_hogar group by c.id;
end $$;

create or replace function resenas_comercio(p_hogar uuid, p_comercio uuid) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  return json_build_object(
    -- solo opina quien compró ahí
    'puede', exists (select 1 from compras k where k.comercio_id = p_comercio and k.hogar_id = p_hogar and k.cerrada_en is not null and k.total > 0),
    'publica', participa(p_hogar) and exists (select 1 from comercios c where c.id = p_comercio and c.local_id is not null),
    'resenas', coalesce((select json_agg(x) from (
      select v.id, v.puntaje, v.texto, v.creada_en, v.user_id = auth.uid() as mia, v.hogar_id = p_hogar as de_casa
      from resenas_visibles(p_hogar, p_comercio) v
      order by v.user_id = auth.uid() desc, v.creada_en desc limit 50) x), '[]'::json));
end $$;

create or replace function resenar(p_hogar uuid, p_comercio uuid, p_puntaje int, p_texto text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_texto text := nullif(btrim(regexp_replace(p_texto, '\s+', ' ', 'g')), '');
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  if not exists (select 1 from compras k where k.comercio_id = p_comercio and k.hogar_id = p_hogar and k.cerrada_en is not null and k.total > 0) then
    raise exception 'sin compras';
  end if;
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

create or replace function borrar_resena(p_comercio uuid) returns void
language sql security definer set search_path = public as $$
  delete from resenas where user_id = auth.uid() and comercio_id = p_comercio;
$$;

create or replace function denunciar_resena(p_hogar uuid, p_comercio uuid, p_resena uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_miembro(p_hogar) then raise exception 'sin permiso'; end if;
  insert into resenas_denuncias (resena_id, user_id)
  select v.id, auth.uid() from resenas_visibles(p_hogar, p_comercio) v where v.id = p_resena and v.hogar_id <> p_hogar
  on conflict do nothing;
end $$;

revoke execute on function puntos_por_compra(), resenas_visibles(uuid, uuid) from public, anon, authenticated;
revoke execute on function mis_puntos(), puntajes_comercios(uuid), resenas_comercio(uuid, uuid),
  resenar(uuid, uuid, int, text), borrar_resena(uuid), denunciar_resena(uuid, uuid, uuid) from public, anon;
grant execute on function mis_puntos(), puntajes_comercios(uuid), resenas_comercio(uuid, uuid),
  resenar(uuid, uuid, int, text), borrar_resena(uuid), denunciar_resena(uuid, uuid, uuid) to authenticated;

commit;

notify pgrst, 'reload schema';
