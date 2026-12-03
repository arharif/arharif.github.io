-- Isolated transport for the authorized, one-time Auth provider maintenance.
-- The following migration removes this schema and any extension it created.
create schema x1_auth_transport;
revoke all on schema x1_auth_transport from public, anon, authenticated, service_role;
create extension if not exists http with schema x1_auth_transport;
