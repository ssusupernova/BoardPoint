-- Optional proposal, one approved application object creator at a time.
-- Connect as that creator; inspect 01's defaclrole, namespace and global grants
-- first. Do not apply as a Supabase-managed owner. Never target other schemas.
begin;
alter default privileges in schema public revoke all on tables from public,anon,authenticated;
alter default privileges in schema public revoke all on sequences from public,anon,authenticated;
alter default privileges in schema public revoke execute on functions from public,anon,authenticated;
-- Schema-scoped revokes cannot cancel global defaults (including PostgreSQL's
-- implicit PUBLIC EXECUTE). Every new function must still revoke EXECUTE from
-- PUBLIC, anon and authenticated at creation, then explicitly grant its callers.
-- Grant client DML per new table only after RLS policies are in place. Preserve
-- service_role's independent grants. No existing object permissions are changed.
commit;
