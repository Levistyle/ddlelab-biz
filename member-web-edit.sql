CREATE OR REPLACE FUNCTION public.ddlelab_editor(actor uuid, sid uuid, op text, payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare item ddlelab_private.issues; target uuid := (payload->>'id')::uuid;
begin
 if not exists(select from auth.sessions s join public.member_roles r on r.user_id=s.user_id
 join auth.users u on u.id=s.user_id where s.id=sid and s.user_id=actor and r.role='admin'
 and u.email_confirmed_at is not null and (s.not_after is null or s.not_after>now()))
 then raise insufficient_privilege; end if;
 if op='list' then
 return coalesce((select jsonb_agg(to_jsonb(i) order by updated desc) from
 (select id,title,revision,published,updated from ddlelab_private.issues) i),'[]');
 elsif op='read' then select * into strict item from ddlelab_private.issues where id=target;
 elsif op='save' and target is null then
 insert into ddlelab_private.issues(title,body) values(payload->>'title',payload->>'body') returning * into item;
 elsif op='save' then
 update ddlelab_private.issues set title=payload->>'title',body=payload->>'body',revision=revision+1,updated=now()
 where id=target and revision=(payload->>'revision')::int returning * into strict item;
 elsif op='discard' then
 delete from ddlelab_private.issues where id=target and revision=(payload->>'revision')::int and published is null returning * into strict item;
 elsif op='publish_web' then
 update ddlelab_private.issues set published=now(),updated=now(),revision=revision+1
 where id=target and revision=(payload->>'revision')::int and published is null returning * into strict item;
 elsif op='retract_web' then
 update ddlelab_private.issues set published=null,updated=now(),revision=revision+1
 where id=target and revision=(payload->>'revision')::int and published is not null
 and not exists(select from ddlelab_private.deliveries where issue=target) returning * into strict item;
 elsif op='publish' then
 update ddlelab_private.issues set published=now(),updated=now(),revision=revision+1
 where id=target and revision=(payload->>'revision')::int and published is null returning * into strict item;
 insert into ddlelab_private.deliveries(issue,member)
 select target,c.user_id from public.member_consents c join auth.users u on u.id=c.user_id
 where c.newsletter_agreed and c.privacy_agreed and c.age_14_or_over and u.email_confirmed_at is not null;
 else raise exception 'Invalid operation'; end if;
 return to_jsonb(item);
end $function$;

