-- Plain Postgres lacks the Supabase schemas/roles that schema.sql references.
-- Shape only (no GoTrue/PostgREST) — real auth comes from `npx supabase start`.
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key);

create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
