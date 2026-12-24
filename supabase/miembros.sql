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
