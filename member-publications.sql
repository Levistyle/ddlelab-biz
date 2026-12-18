create table ddlelab_private.page_publications (
  id uuid primary key default gen_random_uuid(),
  section text not null check(section in ('reports','datasets','courses')),
  title text not null check(length(btrim(title)) between 1 and 160),
  body text not null check(length(btrim(body)) between 1 and 20000),
  file_path text check(file_path ~ '^[0-9a-f-]{36}\.(pdf|csv|xlsx|tsv|json)$'),
  filename text check(length(filename)<=120),
  video_id text check(video_id ~ '^[A-Za-z0-9_-]{11}$'),
  published timestamptz not null default now(),
  check ((section='courses' and video_id is not null and file_path is null and filename is null)
      or (section in ('reports','datasets') and video_id is null and file_path is not null and filename is not null)),
  check (section<>'reports' or file_path like '%.pdf'),
  check (section<>'datasets' or file_path not like '%.pdf')
);
alter table ddlelab_private.page_publications enable row level security;
revoke all on ddlelab_private.page_publications from public,anon,authenticated,service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ddlelab-publications','ddlelab-publications',true,5242880,array[
  'application/pdf','text/csv','text/tab-separated-values','application/json',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
]);

create function public.ddlelab_publication_admin(actor uuid, sid uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from auth.sessions s
     join public.member_roles r on r.user_id=s.user_id
     join auth.users u on u.id=s.user_id
     where s.id=sid and s.user_id=actor and r.role='admin'
       and u.email_confirmed_at is not null and u.deleted_at is null
       and (u.banned_until is null or u.banned_until<=now())
       and (s.not_after is null or s.not_after>now()))
$$;

create function public.ddlelab_list_publications(section_name text) returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(to_jsonb(p) order by published desc),'[]'::jsonb)
    from (select * from ddlelab_private.page_publications
      where section=section_name order by published desc limit 100) p
$$;

create function public.ddlelab_write_publication(actor uuid, sid uuid, entry jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item ddlelab_private.page_publications; article ddlelab_private.issues;
begin
  if not public.ddlelab_publication_admin(actor,sid) then raise insufficient_privilege; end if;
  if entry->>'section'='magazine' then
    insert into ddlelab_private.issues(title,body,published) values(entry->>'title',entry->>'body',now())
      returning * into article;
    return to_jsonb(article);
  end if;
  insert into ddlelab_private.page_publications(section,title,body,file_path,filename,video_id)
    values(entry->>'section',entry->>'title',entry->>'body',entry->>'file_path',entry->>'filename',entry->>'video_id')
    returning * into item;
  return to_jsonb(item);
end $$;

create function public.ddlelab_update_publication(actor uuid, sid uuid, entry jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item ddlelab_private.page_publications;
  new_id uuid; new_section text;
begin
  if not public.ddlelab_publication_admin(actor,sid) then raise insufficient_privilege; end if;
  new_id := entry->>'id';
  new_section := entry->>'section';
  if new_id is null or new_section is null or new_section not in ('reports','datasets','courses') then
    raise exception 'invalid publication' using errcode='22023';
  end if;
  select * into item from ddlelab_private.page_publications
    where id=new_id and section=new_section for update;
  if not found then raise exception 'publication not found' using errcode='P0002'; end if;
  update ddlelab_private.page_publications set
    title=entry->>'title',
    body=entry->>'body',
    video_id=case when new_section='courses' then entry->>'video_id' else item.video_id end,
    file_path=case when new_section in ('reports','datasets') and nullif(entry->>'file_path','') is not null
      then entry->>'file_path' else item.file_path end,
    filename=case when new_section in ('reports','datasets') and nullif(entry->>'filename','') is not null
      then entry->>'filename' else item.filename end
    where id=item.id and section=item.section
    returning * into item;
  return to_jsonb(item);
end $$;

create function public.ddlelab_delete_publication(actor uuid, sid uuid, target uuid, section_name text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item ddlelab_private.page_publications;
begin
  if not public.ddlelab_publication_admin(actor,sid) then raise insufficient_privilege; end if;
  delete from ddlelab_private.page_publications
    where id=target and section=section_name
    returning * into item;
  if not found then raise exception 'publication not found' using errcode='P0002'; end if;
  return to_jsonb(item);
end $$;

revoke all on function public.ddlelab_publication_admin(uuid,uuid),
  public.ddlelab_list_publications(text),public.ddlelab_write_publication(uuid,uuid,jsonb),
  public.ddlelab_update_publication(uuid,uuid,jsonb),public.ddlelab_delete_publication(uuid,uuid,uuid,text)
  from public,anon,authenticated;
grant execute on function public.ddlelab_publication_admin(uuid,uuid),
  public.ddlelab_list_publications(text),public.ddlelab_write_publication(uuid,uuid,jsonb),
  public.ddlelab_update_publication(uuid,uuid,jsonb),public.ddlelab_delete_publication(uuid,uuid,uuid,text)
  to service_role;
