begin;
do $$
declare a uuid; s uuid; item jsonb; revised jsonb; published jsonb;
begin
select r.user_id,z.id into strict a,s from public.member_roles r join auth.sessions z on z.user_id=r.user_id where r.role='admin' order by z.created_at desc limit 1;
perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'session_id',s)::text,true);
set local role authenticated;
if not exists(select from public.member_roles where user_id=a and role='admin') or public.member_statistics() is null then raise exception 'dashboard failed'; end if;
reset role;
set local role service_role;
item:=public.ddlelab_editor(a,s,'save','{"title":"QA only","body":"test"}');
revised:=public.ddlelab_editor(a,s,'save',item||'{"body":"revision"}'::jsonb);
if public.ddlelab_feed((item->>'id')::uuid)<>'[]' then raise exception 'draft leak';end if;
begin perform public.ddlelab_editor(a,s,'publish_web',item); raise exception 'stale'; exception when no_data_found then null;end;
published:=public.ddlelab_editor(a,s,'publish_web',revised);
if public.ddlelab_feed((item->>'id')::uuid)->0->>'body' is distinct from 'revision' then raise exception 'feed';end if;
begin perform public.ddlelab_editor(a,s,'publish_web',published); raise exception 'duplicate'; exception when no_data_found then null;end;
begin perform public.ddlelab_editor(a,gen_random_uuid(),'list','{}');raise exception 'session';exception when insufficient_privilege then null;end;
perform public.ddlelab_editor(a,s,'retract_web',published);
if public.ddlelab_feed((item->>'id')::uuid)<>'[]' then raise exception 'retract failed'; end if;
reset role;
if exists(select from ddlelab_private.deliveries where issue=(item->>'id')::uuid) then raise exception 'mail';end if;
end $$;
select 'passed';rollback;
