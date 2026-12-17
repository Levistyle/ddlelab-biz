begin;
create table ddlelab_private.issues(
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(trim(title)) between 1 and 160),
 body text not null check(length(trim(body)) between 1 and 50000),
 revision int not null default 1,
 published timestamptz,
 updated timestamptz not null default now()
);
create table ddlelab_private.deliveries(
 issue uuid references ddlelab_private.issues on delete cascade,
 member uuid references auth.users on delete cascade,
 state text not null default 'pending' check(state in ('pending','sending','sent','unknown','skipped')),
 attempt timestamptz,
 primary key(issue,member)
);
alter table ddlelab_private.issues enable row level security;
alter table ddlelab_private.deliveries enable row level security;
revoke all on ddlelab_private.issues,ddlelab_private.deliveries from public,anon,authenticated;
create function public.ddlelab_editor(actor uuid, sid uuid, op text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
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
 where id=target and revision=(payload->>'revision')::int and published is null returning * into strict item;
 elsif op='discard' then
 delete from ddlelab_private.issues where id=target and revision=(payload->>'revision')::int and published is null returning * into strict item;
 elsif op='publish' then
 update ddlelab_private.issues set published=now(),updated=now(),revision=revision+1
 where id=target and revision=(payload->>'revision')::int and published is null returning * into strict item;
 insert into ddlelab_private.deliveries(issue,member)
 select target,c.user_id from public.member_consents c join auth.users u on u.id=c.user_id
 where c.newsletter_agreed and c.privacy_agreed and c.age_14_or_over and u.email_confirmed_at is not null;
 else raise exception 'Invalid operation'; end if;
 return to_jsonb(item);
end $$;
create function public.ddlelab_feed(target uuid default null)
returns jsonb language sql security definer stable set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(i) order by published desc),'[]') from
 (select id,title,published,case when target is not null then body end as body
 from ddlelab_private.issues where published is not null and (target is null or id=target) order by published desc limit 100) i
$$;
create function public.ddlelab_dispatch(op text, target uuid default null, recipient uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare job ddlelab_private.deliveries; result jsonb;
begin
 if op in ('sent','unknown') then
 update ddlelab_private.deliveries set state=op where issue=target and member=recipient and state='sending';
 return '{}'::jsonb;
 end if;
 if op is distinct from 'claim' then raise exception 'Invalid operation'; end if;
 perform pg_advisory_xact_lock(992718);
 if (select count(*) from ddlelab_private.deliveries where attempt>now()-interval '24 hours')>=100 then return null; end if;
 select * into job from ddlelab_private.deliveries where state='pending' order by issue,member limit 1 for update skip locked;
 if not found then return null; end if;
 select jsonb_build_object('issue',i.id,'title',i.title,'member',u.id,'email',u.email) into result
 from public.member_consents c join auth.users u on u.id=c.user_id join ddlelab_private.issues i on i.id=job.issue
 where c.user_id=job.member and c.newsletter_agreed and c.privacy_agreed and c.age_14_or_over
 and u.email_confirmed_at is not null and u.email is not null and i.published is not null
 and (u.banned_until is null or u.banned_until<now());
 update ddlelab_private.deliveries set state=case when result is null then 'skipped' else 'sending' end,
 attempt=case when result is not null then now() end where issue=job.issue and member=job.member;
 return coalesce(result,'{}');
end $$;
revoke all on function public.ddlelab_editor(uuid,uuid,text,jsonb),public.ddlelab_feed(uuid),public.ddlelab_dispatch(text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.ddlelab_editor(uuid,uuid,text,jsonb),public.ddlelab_feed(uuid),public.ddlelab_dispatch(text,uuid,uuid) to service_role;
commit;
