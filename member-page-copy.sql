create table ddlelab_private.page_copy(
 path text primary key check(path='/about.html' or path~'^/(magazine|guides|reports)/[a-z0-9-]+\.html$'),
 changes jsonb not null,
 title text,
 revision int not null check(revision>0)
);
alter table ddlelab_private.page_copy enable row level security;
revoke all on ddlelab_private.page_copy from public,anon,authenticated,service_role;

create function public.ddlelab_get_page_copy(paths text[]) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(path,jsonb_build_object('title',title,'revision',revision,
        'changes',case when array_length(paths,1)=1 then changes else '{}'::jsonb end)),'{}'::jsonb)
 from ddlelab_private.page_copy where array_length(paths,1)<=100 and path=any(paths)
$$;

create function public.ddlelab_save_page_copy(actor uuid, sid uuid, target text, expected int, edits jsonb, new_title text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare saved ddlelab_private.page_copy;
begin
 if not exists(select from auth.sessions s join public.member_roles r on r.user_id=s.user_id
 join auth.users u on u.id=s.user_id where s.id=sid and s.user_id=actor and r.role='admin'
 and u.email_confirmed_at is not null and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())
 and (s.not_after is null or s.not_after>now())) then raise insufficient_privilege; end if;
 if jsonb_typeof(edits) is distinct from 'object' or octet_length(edits::text)>350000 or length(new_title)>300
 or exists(select from jsonb_each(edits) e where e.key !~ '^[0-9]{1,5}$' or jsonb_typeof(e.value) is distinct from 'object'
 or jsonb_typeof(e.value->'from') is distinct from 'string' or jsonb_typeof(e.value->'to') is distinct from 'string'
 or length(e.value->>'to')>20000) then raise invalid_parameter_value;end if;
 if expected=0 then
 insert into ddlelab_private.page_copy(path,changes,title,revision) values(target,edits,nullif(new_title,''),1)
 on conflict do nothing returning * into saved;
 else
 update ddlelab_private.page_copy set changes=edits,title=nullif(new_title,''),revision=revision+1
 where path=target and revision=expected returning * into saved;
 end if;
 if not found then raise serialization_failure;end if;
 return to_jsonb(saved);
end $$;
revoke all on function public.ddlelab_get_page_copy(text[]),public.ddlelab_save_page_copy(uuid,uuid,text,int,jsonb,text) from public,anon,authenticated;
grant execute on function public.ddlelab_get_page_copy(text[]),public.ddlelab_save_page_copy(uuid,uuid,text,int,jsonb,text) to service_role;
