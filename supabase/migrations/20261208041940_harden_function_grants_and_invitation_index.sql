-- Restrict trigger-only functions without changing their attached triggers.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- Keep the RLS helper out of PostgREST's exposed public schema.
-- ALTER preserves its OID and policy dependencies.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;
alter function public.is_admin() set schema private;
revoke all on function private.is_admin() from public, anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated, service_role;

-- Default Supabase privileges can include explicit grants in addition to PUBLIC.
revoke execute on function public.match_freelancers(extensions.vector, integer) from public, anon;
grant execute on function public.match_freelancers(extensions.vector, integer) to authenticated;
revoke execute on function public.consume_ai_quota(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(text, integer, integer) to service_role;

-- Public, read-only token sharing is an intentional exception.
revoke execute on function public.read_shared_project(text) from public;
grant execute on function public.read_shared_project(text) to anon, authenticated;

-- Auth metadata is untrusted, including names shorter than the profile constraint.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path='' as $$
declare display_name text := btrim(coalesce(new.raw_user_meta_data->>'name',''));
begin
 if length(display_name)<2 then display_name := 'New member'; end if;
 insert into public.profiles(id,name,role)
 values(new.id,left(display_name,80),
 case when new.raw_user_meta_data->>'role'='freelancer' then 'freelancer' else 'client' end);
 return new;
end; $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create index if not exists invitations_client on public.invitations(client_id);
