-- Review only. Match 20261210000001's two phone expressions (normal and
-- duplicate-username inserts). Retain all other deployed trigger logic and ACLs.
begin;
do $patch$
declare
  definition text:=pg_get_functiondef('public.handle_new_user()'::regprocedure);
  phone_case constant text:=$pattern$CASE\s+WHEN\s+v_role\s*=\s*'renter'\s+THEN\s+v_phone\s+END\M$pattern$;
begin
  if (select count(*) from regexp_matches(definition,phone_case,'gi'))<>2 then
    raise exception 'Unexpected handle_new_user body. Compare both phone inserts manually.';
  end if;
  execute regexp_replace(definition,phone_case,'v_phone','gi');
end $patch$;
commit;
