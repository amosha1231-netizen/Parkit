-- In-app account deletion, required by the App Store (guideline 5.1.1(v)) and Google Play.
-- Refuses while the user has a confirmed booking that has not ended yet, as a driver or
-- on one of their spots, so nobody loses a parking spot they already paid for.
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if exists (
    select 1 from public.bookings b
    left join public.spots s on s.id = b.spot_id
    where b.status = 'confirmed' and upper(b.period) > now()
      and (b.driver_id = me or s.owner_id = me)
  ) then
    raise exception 'has_upcoming_bookings';
  end if;
  -- Past bookings on the user's spots block deleting the spots (on delete restrict).
  delete from public.bookings where spot_id in (select id from public.spots where owner_id = me);
  -- Everything else (profile, spots, availability, the user's bookings and reviews) cascades.
  delete from auth.users where id = me;
end $$;
revoke execute on function public.delete_my_account from public, anon;
grant execute on function public.delete_my_account to authenticated;
