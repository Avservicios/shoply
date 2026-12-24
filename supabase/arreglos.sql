-- Permite quitar un comercio que ya tiene compras: se archiva en vez de borrarse,
-- así el historial conserva su nombre. Se puede correr más de una vez.
alter table comercios add column if not exists archivado boolean not null default false;
