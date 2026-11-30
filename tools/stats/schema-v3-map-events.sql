-- MoveCondo stats v3 (migration visit_stats_v3_admins_rls_map_events).
-- 1) Enable RLS on private.stats_admins with no policies (defense in depth).
--    private.is_stats_admin() stays SECURITY DEFINER (owner postgres, bypassrls).
-- 2) Allow map events: map_open, map_pin, map_card, map_tile.
--    Same insert-only RLS; props still go through private.event_props_ok.

alter table private.stats_admins enable row level security;
revoke all on table private.stats_admins from public, anon, authenticated;

alter table public.events drop constraint events_name_check;
alter table public.events add constraint events_name_check
  check (name = any (array[
    'engage'::text, 'search'::text, 'match'::text, 'line_click'::text, 'photo_swipe'::text,
    'map_open'::text, 'map_pin'::text, 'map_card'::text, 'map_tile'::text
  ]));

-- event_props_ok and stats_insights were replaced in the same migration.
-- See the live function bodies (or this file's companion notes in README.md).
-- Map event props (no personal data):
--   map_open  {place: home|search|station|project|room, n?: 0-999}
--   map_pin   {slug: ^[a-z0-9-]{2,80}$, n?: 0-999, place?: home|search|station}
--   map_card  {room: MC-###, place?: rail}
--   map_tile  {room: MC-###}
