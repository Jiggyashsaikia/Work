-- Run only through a privileged SQL session. Fixtures are rolled back.
-- An assertion error also aborts the transaction; never replace ROLLBACK with COMMIT.
begin;
do $test$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); f uuid:=gen_random_uuid(); p uuid:=gen_random_uuid(); inv uuid; n int;
begin
insert into auth.users(id,raw_user_meta_data) values
(a,'{"name":"RLS Test Client","role":"admin"}'),(b,'{"name":"RLS Test Other","role":"client"}'),(f,'{"name":"RLS Test Freelancer","role":"freelancer"}');
if (select role from public.profiles where id=a)<>'client' then raise exception 'Signup role escalation'; end if;
insert into public.freelancers(id,document,published) values(f,jsonb_build_object('id',f),false);
perform set_config('request.jwt.claim.sub',a::text,true);
perform set_config('role','authenticated',true);
insert into public.projects(id,owner_id,document,share_token) values(p,a,jsonb_build_object('id',p),repeat('a',48));
if (select count(*) from public.projects where id=p)<>1 then raise exception 'Owner read failed'; end if;
update public.projects set document=document||'{"test":true}' where id=p;
begin
update public.profiles set role='admin' where id=a;
raise exception 'Role escalation allowed';
exception when insufficient_privilege then null; end;
begin
insert into public.projects(id,owner_id,document) values(gen_random_uuid(),b,'{}');
raise exception 'Foreign owner insert allowed';
exception when insufficient_privilege then null; end;
perform set_config('request.jwt.claim.sub',b::text,true);
if exists(select 1 from public.projects where id=p) then raise exception 'Cross-user read allowed'; end if;
update public.projects set updated_at=now() where id=p;
get diagnostics n=row_count;
if n<>0 then raise exception 'Cross-user update allowed'; end if;
if exists(select 1 from public.freelancers where id=f) then raise exception 'Draft portfolio visible'; end if;
perform set_config('request.jwt.claim.sub',f::text,true);
update public.freelancers set published=true where id=f;
perform set_config('request.jwt.claim.sub',a::text,true);
insert into public.invitations(project_id,client_id,freelancer_id,message) values(p,a,f,'RLS verification invitation') returning id into inv;
perform set_config('request.jwt.claim.sub',b::text,true);
if exists(select 1 from public.invitations where id=inv) then raise exception 'Foreign invitation visible'; end if;
perform set_config('request.jwt.claim.sub',f::text,true);
update public.invitations set status='accepted' where id=inv;
get diagnostics n=row_count;
if n<>1 then raise exception 'Invitation acceptance failed'; end if;
begin
update public.invitations set message='unauthorized rewrite' where id=inv;
raise exception 'Invitation message rewrite allowed';
exception when insufficient_privilege then null; end;
begin
perform public.consume_ai_quota('rls-test',1,60);
raise exception 'Authenticated quota RPC allowed';
exception when insufficient_privilege then null; end;
perform set_config('role','anon',true);
perform set_config('request.jwt.claim.sub','',true);
if not exists(select 1 from public.freelancers where id=f) then raise exception 'Published portfolio unavailable'; end if;
if public.read_shared_project(repeat('a',48))->>'id'<>p::text then raise exception 'Shared project unavailable'; end if;
if public.read_shared_project('invalid') is not null then raise exception 'Invalid token accepted'; end if;
perform set_config('role','authenticated',true);
perform set_config('request.jwt.claim.sub',a::text,true);
update public.projects set share_token=null where id=p;
perform set_config('role','anon',true);
perform set_config('request.jwt.claim.sub','',true);
if public.read_shared_project(repeat('a',48)) is not null then raise exception 'Revoked token accepted'; end if;
begin
perform 1 from public.projects limit 1;
raise exception 'Anon private project read allowed';
exception when insufficient_privilege then null; end;
begin
perform 1 from public.ai_quotas limit 1;
raise exception 'Anon quotas read allowed';
exception when insufficient_privilege then null; end;
perform set_config('role','postgres',true);
end $test$;
rollback;
select 'PASS: signup role protection, owner insert/read/update, cross-user isolation, profile role protection, portfolio visibility, invitation isolation/acceptance/column grants, sharing, anonymous denial, quota denial; all fixtures rolled back' as result;
