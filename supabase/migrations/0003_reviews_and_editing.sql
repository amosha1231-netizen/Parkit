-- Parkit 0003: driver reviews, and letting hosts edit a published spot.
-- Run after 0002_host_tools_and_safety.sql.

-- One review per finished booking. The reviewer's identity is never exposed to other users.
create table public.reviews (
  booking_id uuid primary key references public.bookings on delete cascade,
  spot_id uuid not null references public.spots on delete cascade,
  driver_id uuid not null references auth.users on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 500),
  created_at timestamptz not null default now()
);
create index reviews_spot_idx on public.reviews (spot_id, created_at desc);

alter table public.reviews enable row level security;
-- Drivers see their own reviews in full; everyone else reads them through public_reviews (no driver_id).
create policy "driver reads own reviews" on public.reviews for select using (driver_id = auth.uid());
-- Writes only through review_booking().
revoke insert, update, delete on public.reviews from anon, authenticated;

create or replace view public.public_reviews with (security_invoker = false) as
  select spot_id, rating, comment, created_at from public.reviews;
grant select on public.public_reviews to anon, authenticated;

create or replace view public.spot_ratings with (security_invoker = false) as
  select spot_id, round(avg(rating)::numeric, 1)::float8 as avg, count(*)::int as count
  from public.reviews group by spot_id;
grant select on public.spot_ratings to anon, authenticated;

-- Keep in sync with canReview() in src/lib/reviews.ts.
create or replace function public.review_booking(p_booking uuid, p_rating int, p_comment text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  b public.bookings;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'invalid_rating'; end if;
  select * into b from public.bookings where id = p_booking and driver_id = auth.uid() and status = 'confirmed';
  if not found then raise exception 'booking_not_found'; end if;
  if upper(b.period) > now() then raise exception 'not_finished'; end if;
  insert into public.reviews (booking_id, spot_id, driver_id, rating, comment)
  values (p_booking, b.spot_id, auth.uid(), p_rating, nullif(left(trim(p_comment), 500), ''));
exception when unique_violation then
  raise exception 'already_reviewed';
end $$;
grant execute on function public.review_booking to authenticated;

-- Editing price, description and entry instructions in one transaction.
-- security invoker: the existing owner-only RLS policies on spots and spot_secrets apply.
create or replace function public.update_spot(
  p_spot uuid, p_price_hour int, p_price_day int, p_description text, p_access_instructions text, p_has_ev boolean
) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  update public.spots
     set price_hour_agorot = p_price_hour, price_day_agorot = p_price_day,
         description = nullif(p_description, ''), has_ev = p_has_ev
   where id = p_spot and owner_id = auth.uid();
  if not found then raise exception 'not_owner'; end if;
  update public.spot_secrets set access_instructions = nullif(p_access_instructions, '') where spot_id = p_spot;
end $$;
grant execute on function public.update_spot to authenticated;
