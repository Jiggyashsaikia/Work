-- Run in a fresh Supabase project. All exposed tables have RLS enabled.
create extension if not exists vector with schema extensions;
create table public.profiles (
 id uuid primary key references auth.users on delete cascade,
 name text not null check (length(name) between 2 and 80),
 role text not null default 'client' check (role in ('client','freelancer','admin')),
 created_at timestamptz not null default now()
);
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,name,role) values(new.id,left(coalesce(nullif(new.raw_user_meta_data->>'name',''),'New member'),80),case when new.raw_user_meta_data->>'role'='freelancer' then 'freelancer' else 'client' end);
 return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin'); $$;
create table public.projects (
 id uuid primary key,
 owner_id uuid not null references public.profiles on delete cascade,
 document jsonb not null check (jsonb_typeof(document)='object' and document->>'id'=id::text),
 updated_at timestamptz not null default now(),
 share_token text unique check (share_token is null or share_token ~ '^[a-f0-9]{48}$'),
 embedding extensions.vector(1536)
);
create index projects_owner on public.projects(owner_id);
create table public.freelancers (
 id uuid primary key references public.profiles on delete cascade,
 document jsonb not null check (jsonb_typeof(document)='object' and document->>'id'=id::text),
 published boolean not null default false,
 embedding extensions.vector(1536)
);
create index freelancers_embedding on public.freelancers using hnsw (embedding extensions.vector_cosine_ops);
create table public.invitations (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.projects on delete cascade,
 client_id uuid not null references public.profiles on delete cascade,
 freelancer_id uuid not null references public.freelancers on delete cascade,
 message text not null check (length(message) between 10 and 2000),
 status text not null default 'pending' check(status in ('pending','accepted','declined')),
 created_at timestamptz not null default now(),
 unique(project_id,freelancer_id)
);
create index invitations_freelancer on public.invitations(freelancer_id);
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.freelancers enable row level security;
alter table public.invitations enable row level security;
revoke all on public.profiles,public.projects,public.freelancers,public.invitations from anon,authenticated;
grant select on public.profiles to authenticated;
grant update(name) on public.profiles to authenticated;
grant select,insert,update,delete on public.projects to authenticated;
grant select on public.freelancers to anon,authenticated;
grant insert,update,delete on public.freelancers to authenticated;
grant select,insert on public.invitations to authenticated;
grant update(status) on public.invitations to authenticated;
create policy profile_read on public.profiles for select to authenticated using(id=(select auth.uid()) or public.is_admin());
create policy profile_update on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy project_read on public.projects for select to authenticated using(owner_id=(select auth.uid()) or public.is_admin());
create policy project_insert on public.projects for insert to authenticated with check(owner_id=(select auth.uid()));
create policy project_update on public.projects for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy project_delete on public.projects for delete to authenticated using(owner_id=(select auth.uid()));
create policy freelancer_read on public.freelancers for select using(published or id=(select auth.uid()) or public.is_admin());
create policy freelancer_insert on public.freelancers for insert to authenticated with check(id=(select auth.uid()) and exists(select 1 from public.profiles where id=(select auth.uid()) and role='freelancer'));
create policy freelancer_update on public.freelancers for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()) and exists(select 1 from public.profiles where id=(select auth.uid()) and role='freelancer'));
create policy freelancer_delete on public.freelancers for delete to authenticated using(id=(select auth.uid()));
create policy invitation_read on public.invitations for select to authenticated using(client_id=(select auth.uid()) or freelancer_id=(select auth.uid()) or public.is_admin());
create policy invitation_insert on public.invitations for insert to authenticated with check(client_id=(select auth.uid()) and status='pending' and exists(select 1 from public.profiles where id=(select auth.uid()) and role='client') and exists(select 1 from public.projects where id=project_id and owner_id=(select auth.uid())) and exists(select 1 from public.freelancers where id=freelancer_id and published));
create policy invitation_update on public.invitations for update to authenticated using(freelancer_id=(select auth.uid()) and status='pending') with check(freelancer_id=(select auth.uid()) and status in ('accepted','declined'));
-- Sharing is read-only and exposes only the document, never owner identifiers.
create function public.read_shared_project(token text) returns jsonb language sql stable security definer set search_path='' as $$ select document from public.projects where share_token=token and token ~ '^[a-f0-9]{48}$'; $$;
revoke all on function public.read_shared_project(text) from public;
grant execute on function public.read_shared_project(text) to anon,authenticated;
create function public.match_freelancers(query_embedding extensions.vector(1536),match_count int default 20) returns table(id uuid,similarity float) language sql stable security invoker set search_path='' as $$
 select f.id, 1-(f.embedding operator(extensions.<=>) query_embedding) from public.freelancers f where f.published and f.embedding is not null order by f.embedding operator(extensions.<=>) query_embedding limit least(greatest(match_count,1),50);
$$;
revoke all on function public.match_freelancers(extensions.vector,int) from public;
grant execute on function public.match_freelancers(extensions.vector,int) to authenticated;
-- Atomic distributed quotas for paid AI. Only the server service role may consume.
create table public.ai_quotas(bucket text primary key,hits int not null,expires_at timestamptz not null);
alter table public.ai_quotas enable row level security;
revoke all on public.ai_quotas from anon,authenticated;
create function public.consume_ai_quota(bucket_key text,maximum int,window_seconds int) returns boolean language plpgsql security definer set search_path='' as $$
declare n int;
begin
 delete from public.ai_quotas where expires_at<now();
 insert into public.ai_quotas(bucket,hits,expires_at) values(bucket_key,1,now()+make_interval(secs=>window_seconds)) on conflict(bucket) do update set hits=public.ai_quotas.hits+1 returning hits into n;
 return n<=maximum;
end; $$;
revoke all on function public.consume_ai_quota(text,int,int) from public,anon,authenticated;
grant execute on function public.consume_ai_quota(text,int,int) to service_role;
