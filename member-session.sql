create function ddlelab_private.live_member_id() returns uuid
language sql stable security definer set search_path='' as $$
 select s.user_id from auth.sessions s join auth.users u on u.id=s.user_id
 where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
 and (s.not_after is null or s.not_after>now()) and u.email_confirmed_at is not null
 and (u.banned_until is null or u.banned_until<now())
$$;
revoke all on function ddlelab_private.live_member_id() from public,anon;
grant execute on function ddlelab_private.live_member_id() to authenticated;
alter policy "Read own or admin profiles" on public.member_profiles
 using (user_id=(select ddlelab_private.live_member_id()));
alter policy "Read own or admin profiles" on public.member_profiles rename to "Active member reads own profiles";
alter policy "Read own or admin consents" on public.member_consents
 using (user_id=(select ddlelab_private.live_member_id()));
alter policy "Read own or admin consents" on public.member_consents rename to "Active member reads own consents";
alter policy "Read own or admin roles" on public.member_roles
 using (user_id=(select ddlelab_private.live_member_id()));
alter policy "Read own or admin roles" on public.member_roles rename to "Active member reads own roles";
