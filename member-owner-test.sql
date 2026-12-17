begin;
do $$ declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid();
begin
 insert into auth.users(id,email,invited_at) values(a,a::text||'@example.invalid',now()),(b,b::text||'@example.invalid',now());
 insert into ddlelab_private.owner_invitation select id,sha256(convert_to(lower(email),'UTF8')),now()+interval '1 hour' from auth.users where id=a;
 update auth.users set email_confirmed_at=now() where id=b;
 if exists(select from public.member_roles where user_id=b and role='admin') then raise exception 'uninvited';end if;
 update auth.users set email_confirmed_at=now() where id=a;
 if not exists(select from public.member_roles where user_id=a and role='admin') or exists(select from ddlelab_private.owner_invitation where user_id=a) then raise exception 'activation';end if;
 update public.member_roles set role='member' where user_id=a;
 update auth.users set email_confirmed_at=null where id=a;
 update auth.users set email_confirmed_at=now() where id=a;
 if exists(select from public.member_roles where user_id=a and role='admin') then raise exception 'replay';end if;
end $$;
rollback;
