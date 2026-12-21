-- Move the staff check out of the API-exposed schema so it cannot be called via /rest/v1/rpc.
-- Policies reference the function by OID, so they keep working after the move.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

alter function public.is_staff() set schema private;
revoke all on function private.is_staff() from public, anon;
grant execute on function private.is_staff() to authenticated;
