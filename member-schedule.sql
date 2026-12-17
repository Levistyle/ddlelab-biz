create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create table ddlelab_private.worker (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false,
 ticket uuid, expires timestamptz
);
alter table ddlelab_private.worker enable row level security;
revoke all on ddlelab_private.worker from public, anon, authenticated;
insert into ddlelab_private.worker default values;
create function public.ddlelab_take_ticket(candidate uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 update ddlelab_private.worker set ticket=null, expires=null
 where enabled and ticket=candidate and expires>clock_timestamp();
 return found;
end $$;
revoke all on function public.ddlelab_take_ticket(uuid) from public,anon,authenticated;
grant execute on function public.ddlelab_take_ticket(uuid) to service_role;
create function ddlelab_private.mail_tick() returns void language plpgsql set search_path='' as $$
declare nonce uuid;
begin
 if not exists(select from ddlelab_private.worker where enabled)
 or not exists(select from ddlelab_private.deliveries where state='pending')
 or (select count(*) from ddlelab_private.deliveries where attempt>now()-interval '24 hours')>=100 then return; end if;
 update ddlelab_private.worker set ticket=gen_random_uuid(),expires=now()+interval '90 seconds'
 where enabled and (expires is null or expires<now()) returning ticket into nonce;
 if nonce is null then return; end if;
 perform net.http_post(url:='https://oovqaagiuezixwkvjdxe.supabase.co/functions/v1/member-api',
 body:='{"op":"drain"}'::jsonb,headers:=jsonb_build_object('Content-Type','application/json','x-worker',nonce),timeout_milliseconds:=45000);
end $$;
revoke all on function ddlelab_private.mail_tick() from public,anon,authenticated;
select cron.schedule('ddlelab-mail','*/10 * * * *','select ddlelab_private.mail_tick()');
revoke all on table net.http_request_queue, net._http_response from public,anon,authenticated;
revoke usage on schema net from public,anon,authenticated;
