-- Mudanza de InsForge a Supabase (noviembre de 2026). El esquema y los datos se copiaron tal cual
-- (pg_dump de public, con los triggers apagados al cargar los datos) y los usuarios pasaron a auth.users
-- con su mismo id y su clave en bcrypt, más su fila en auth.identities (proveedor email).
--
-- Supabase le da todos los permisos a anon y authenticated en cada tabla nueva de public. Aquí se quitan
-- y se deja solo lo que usa la app móvil por la API pública (RLS decide qué filas ve cada quien).
-- Las herramientas contables (empresas, cuentas_bancarias, terceros, terceros_alias, reglas_movimiento)
-- quedan sin acceso por la API: coco web entra como postgres. Una tabla nueva debe repetir el revoke.

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from anon;
grant select on public.administradores, public.entidad_usuarios, public.entidades to authenticated;
grant select, insert, update on public.categorias, public.movimientos to authenticated;
