-- Precios compartidos, etapa 2: precios raros, confirmaciones y dónde conviene comprar la lista.
-- Pegar entero en Supabase → SQL Editor → Run, después de comunidad.sql. Se puede correr más de una vez.
-- Solo cambia funciones: no toca listas, compras ni precios.

begin;

-- El precio vigente de cada producto en cada local (últimos 30 días).
-- raro: muy distinto a lo que cargaron los demás y sin otra casa que lo confirme. Si el más nuevo
-- es raro pero hay otro normal en ese local, vale el normal.
create or replace function precios_vigentes(p_codigos text[])
returns table (codigo text, lid uuid, p numeric, v timestamptz, casas int, raro boolean)
language sql stable security definer set search_path = public as $$
  with vig as (
    select pc.* from precios_comunidad pc
    where pc.codigo_barras = any (p_codigos) and pc.visto_en > now() - interval '30 days'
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

-- Igual que antes, más: cuántas casas vieron ese precio, si es raro y cuándo lo cargó la casa que pregunta.
drop function if exists mejores_precios(uuid, text, uuid, double precision, double precision);
create function mejores_precios(p_hogar uuid, p_codigo text, p_comercio uuid default null,
  p_lat double precision default null, p_lng double precision default null)
returns table (local_id uuid, nombre text, metros int, precio numeric, visto_en timestamptz, es_aca boolean,
  casas int, raro boolean, mio_en timestamptz)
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
        where pc.codigo_barras = p_codigo and pc.local_id = c.lid and pc.hogar_id = p_hogar)
    from (
      select u.*, l.nombre as n, metros_entre(v_lat, v_lng, l.lat, l.lng) as m
      from precios_vigentes(array[p_codigo]) u join locales l on l.id = u.lid
    ) c
    where c.m <= 10000 or c.lid = v_aca
    order by c.raro, c.p, c.m limit 20;
end $$;

-- Cuánto saldría en cada local cercano lo que falta comprar de la lista.
-- Usa los precios de la comunidad (productos con código) y, si no hay, los propios de esa casa en ese comercio.
-- A los productos sin precio en un local se les pone el valor medio de los demás, para comparar parejo.
create or replace function conviene_comprar(p_hogar uuid, p_comercio uuid default null,
  p_lat double precision default null, p_lng double precision default null)
returns table (local_id uuid, nombre text, metros int, es_aca boolean, con_precio int, comparables int, pendientes int, estimado numeric)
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
    with item as (
      select li.id as iid, lower(btrim(li.nombre)) as nom, li.cantidad as cant, li.unidad as uni,
        case when li.unidad = 'u' then li.codigo_barras end as cod
      from lista_items li
      where li.hogar_id = p_hogar and li.compra_id is null and not coalesce(li.tildado, false)
    ), cerca as (
      select l.id as lid, l.nombre as n, metros_entre(v_lat, v_lng, l.lat, l.lng) as m
      from locales l where metros_entre(v_lat, v_lng, l.lat, l.lng) <= 10000
    ), comun as (
      select u.codigo, u.lid, u.p from precios_vigentes(array(select distinct i.cod from item i where i.cod is not null)) u
      where not u.raro
    ), propio as (
      select distinct on (c.local_id, lower(btrim(pr.nombre)), pr.unidad)
        c.local_id as lid, lower(btrim(pr.nombre)) as nom, pr.unidad as uni, pr.precio_unitario as p
      from precios pr join comercios c on c.id = pr.comercio_id
      where pr.hogar_id = p_hogar and c.local_id is not null and pr.precio_unitario > 0
        and pr.registrado_en > now() - interval '30 days'
      order by c.local_id, lower(btrim(pr.nombre)), pr.unidad, pr.registrado_en desc
    ), precio as (
      select i.iid, i.cant, ce.lid, coalesce(co.p, pp.p) as p
      from item i cross join cerca ce
      left join comun co on co.codigo = i.cod and co.lid = ce.lid
      left join propio pp on pp.lid = ce.lid and pp.nom = i.nom and pp.uni = i.uni
      where coalesce(co.p, pp.p) is not null
    ), medio as (
      select x.iid, x.cant, (percentile_cont(0.5) within group (order by x.p))::numeric as m
      from precio x group by x.iid, x.cant
    ), suma as (
      select ce.lid, ce.n, ce.m, count(x.p)::int as con, count(*)::int as de,
        sum(md.cant * coalesce(x.p, md.m)) as total
      from cerca ce cross join medio md
      left join precio x on x.lid = ce.lid and x.iid = md.iid
      group by ce.lid, ce.n, ce.m
    )
    select s.lid, s.n, round(s.m)::int, coalesce(s.lid = v_aca, false), s.con, s.de,
      (select count(*)::int from item), round(s.total, 2)
    from suma s
    where s.con * 2 >= s.de  -- con menos de la mitad de los precios, el total sería casi todo adivinado
    order by s.total, s.con desc, s.m limit 10;
end $$;

revoke execute on function precios_vigentes(text[]) from public, anon, authenticated;
revoke execute on function mejores_precios(uuid, text, uuid, double precision, double precision),
  conviene_comprar(uuid, uuid, double precision, double precision) from public, anon;
grant execute on function mejores_precios(uuid, text, uuid, double precision, double precision),
  conviene_comprar(uuid, uuid, double precision, double precision) to authenticated;

commit;

notify pgrst, 'reload schema';
