-- =====================================================================
-- Tabla para descubrimiento dinamico del Personal Media Server en Review
-- Ejecutar una sola vez en Supabase (review) -> SQL Editor
-- =====================================================================

create table if not exists public.media_server_config (
  id text primary key,
  public_url text not null default '',
  online boolean not null default false,
  total_images integer not null default 0,
  total_audio integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.media_server_config enable row level security;

drop policy if exists "Public read media_server_config" on public.media_server_config;
create policy "Public read media_server_config"
  on public.media_server_config
  for select
  to anon, authenticated
  using (true);

create or replace function public.upsert_media_server_endpoint(
  p_secret text,
  p_id text,
  p_public_url text,
  p_online boolean,
  p_total_images integer default 0,
  p_total_audio integer default 0
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_secret is distinct from 'pms_sync_f5022c3a948a45f1a0fac3f3a7b0c9ad' then
    raise exception 'Unauthorized sync secret';
  end if;

  insert into public.media_server_config (id, public_url, online, total_images, total_audio, updated_at)
  values (coalesce(nullif(p_id, ''), 'default'), coalesce(p_public_url, ''), p_online, coalesce(p_total_images, 0), coalesce(p_total_audio, 0), now())
  on conflict (id) do update
  set
    public_url = case when excluded.public_url <> '' then excluded.public_url else media_server_config.public_url end,
    online = excluded.online,
    total_images = case when excluded.online then excluded.total_images else media_server_config.total_images end,
    total_audio = case when excluded.online then excluded.total_audio else media_server_config.total_audio end,
    updated_at = now();
end;
$$;

grant execute on function public.upsert_media_server_endpoint(text, text, text, boolean, integer, integer) to anon, authenticated;