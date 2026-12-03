do $$
begin
  if exists (select 1 from pg_extension e join pg_namespace n on n.oid=e.extnamespace
    where e.extname='http' and n.nspname='x1_auth_transport') then
    execute 'drop extension http';
  end if;
end $$;
drop schema x1_auth_transport;
