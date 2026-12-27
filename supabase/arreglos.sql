-- Permite quitar un comercio que ya tiene compras: se archiva en vez de borrarse,
-- así el historial conserva su nombre. Se puede correr más de una vez.
alter table comercios add column if not exists archivado boolean not null default false;

-- La fecha de cada compra es la del celular al cerrarla. Antes la ponía el servidor, que va tres horas
-- adelante: lo cerrado después de las 21 quedaba con la fecha del día siguiente.
begin;
drop function if exists cerrar_compra(uuid, uuid);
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
revoke execute on function cerrar_compra(uuid, uuid, date) from public, anon;
grant execute on function cerrar_compra(uuid, uuid, date) to authenticated;

-- Las que ya quedaron un día adelante vuelven a su día. Solo cambia la fecha.
update compras c set fecha = (c.cerrada_en at time zone 'America/Argentina/Buenos_Aires')::date
from hogares h
where h.id = c.hogar_id and h.moneda = 'ARS' and c.fecha = (c.cerrada_en at time zone 'UTC')::date
  and c.fecha <> (c.cerrada_en at time zone 'America/Argentina/Buenos_Aires')::date;
commit;

notify pgrst, 'reload schema';
