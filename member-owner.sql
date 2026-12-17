-- Pending administrative access is provisioned privately for a specific invitation.
create table ddlelab_private.owner_invitation(
 user_id uuid primary key references auth.users(id) on delete cascade,
 address_hash bytea not null,
 expires_at timestamptz not null
);
alter table ddlelab_private.owner_invitation enable row level security;
revoke all on ddlelab_private.owner_invitation from public,anon,authenticated,service_role;
create function ddlelab_private.confirm_owner_invitation() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if old.email_confirmed_at is not null or new.email_confirmed_at is null
 or new.invited_at is null or new.is_anonymous is true or new.deleted_at is not null
 or new.email is null or new.banned_until>now() then return new; end if;
 delete from ddlelab_private.owner_invitation
 where user_id=new.id and expires_at>now()
 and address_hash=sha256(convert_to(lower(new.email),'UTF8'));
 if found then
  insert into public.member_roles(user_id,role) values(new.id,'admin')
  on conflict(user_id) do update set role='admin';
 end if;
 return new;
end $$;
revoke all on function ddlelab_private.confirm_owner_invitation() from public,anon,authenticated,service_role;
create trigger ddlelab_confirm_owner after update of email_confirmed_at on auth.users
for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function ddlelab_private.confirm_owner_invitation();
