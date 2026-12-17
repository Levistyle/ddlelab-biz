begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); s uuid:=gen_random_uuid(); t uuid:=gen_random_uuid();
begin
insert into auth.users(id,email,email_confirmed_at) values(a,a::text||'@example.invalid',now()),(b,b::text||'@example.invalid',now());
insert into auth.sessions(id,user_id) values(s,a),(t,b);
insert into public.member_roles(user_id,role) values(a,'admin') on conflict(user_id) do update set role='admin';
perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'session_id',t)::text,true);
perform public.save_member_profile('{}',true,true,false,false);
perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'session_id',s)::text,true);
perform public.save_member_profile('{}',true,true,false,false);
set local role authenticated;
if (select count(*) from public.member_profiles)<>1 or (select count(*) from public.member_consents)<>1 or (select count(*) from public.member_roles where role='admin')<>1 then raise exception 'isolation'; end if;
if (public.member_statistics()->>'total')::int<>2 then raise exception 'aggregate'; end if;
perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'session_id',t)::text,true);
if exists(select from public.member_profiles) or exists(select from public.member_roles) then raise exception 'session'; end if;
reset role;
end $$;
rollback;
