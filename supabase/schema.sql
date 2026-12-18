-- ============================================================================
-- Suhbat — Supabase ma'lumotlar bazasi sxemasi
-- Supabase → SQL Editor → New query → shu faylni to'liq joylab "Run" bosing.
-- Qayta ishga tushirish xavfsiz: mavjud jadvallar va ma'lumotlar o'chmaydi.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Profillar (ommaviy ma'lumot) va telefon raqamlar (maxfiy)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  first_name  text not null default '',
  last_name   text not null default '',
  username    text,
  bio         text not null default '',
  avatar_url  text not null default '',
  country     text not null default 'UZ',
  region      text not null default '',
  last_seen   timestamptz not null default now(),
  created_at  timestamptz not null default now()
);
create unique index if not exists profiles_username_key
  on public.profiles (lower(username)) where username is not null and username <> '';

-- Telefon raqam boshqalarga ko'rinmaydi — faqat find_user_by_phone() orqali qidiriladi
create table if not exists public.user_phones (
  user_id uuid primary key references auth.users (id) on delete cascade,
  phone   text not null -- faqat raqamlar, mamlakat kodi bilan: 998901234567
);
create index if not exists user_phones_phone_idx on public.user_phones (phone);

-- Ro'yxatdan o'tganda profil avtomatik yaratiladi (ma'lumotlar signUp metadata'sidan)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, first_name, last_name, bio, avatar_url, country, region)
  values (
    new.id,
    coalesce(m->>'first_name', ''),
    coalesce(m->>'last_name', ''),
    coalesce(m->>'bio', ''),
    coalesce(m->>'avatar_url', ''),
    coalesce(nullif(m->>'country', ''), 'UZ'),
    coalesce(m->>'region', '')
  )
  on conflict (id) do nothing;

  if coalesce(m->>'phone', '') <> '' then
    insert into public.user_phones (user_id, phone)
    values (new.id, regexp_replace(coalesce(m->>'dial_code', '') || (m->>'phone'), '\D', '', 'g'))
    on conflict (user_id) do update set phone = excluded.phone;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Avval ro'yxatdan o'tganlar uchun ham profil yaratib qo'yamiz
insert into public.profiles (id, first_name, last_name, avatar_url, country, region)
select u.id,
       coalesce(u.raw_user_meta_data->>'first_name', split_part(u.email, '@', 1)),
       coalesce(u.raw_user_meta_data->>'last_name', ''),
       coalesce(u.raw_user_meta_data->>'avatar_url', ''),
       coalesce(nullif(u.raw_user_meta_data->>'country', ''), 'UZ'),
       coalesce(u.raw_user_meta_data->>'region', '')
from auth.users u
on conflict (id) do nothing;

insert into public.user_phones (user_id, phone)
select u.id, regexp_replace(coalesce(u.raw_user_meta_data->>'dial_code', '') || (u.raw_user_meta_data->>'phone'), '\D', '', 'g')
from auth.users u
where coalesce(u.raw_user_meta_data->>'phone', '') <> ''
on conflict (user_id) do nothing;

-- ----------------------------------------------------------------------------
-- 2. Kontaktlar
-- ----------------------------------------------------------------------------
create table if not exists public.contacts (
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_id  uuid not null references auth.users (id) on delete cascade,
  first_name  text not null default '',
  last_name   text not null default '',
  phone       text not null default '',
  created_at  timestamptz not null default now(),
  primary key (owner_id, contact_id)
);

-- ----------------------------------------------------------------------------
-- 3. Suhbatlar, a'zolar, xabarlar
-- ----------------------------------------------------------------------------
create table if not exists public.chats (
  id           uuid primary key default gen_random_uuid(),
  type         text not null check (type in ('direct', 'group', 'channel', 'saved')),
  title        text not null default '',
  description  text not null default '',
  avatar_url   text not null default '',
  link         text,
  owner_id     uuid references auth.users (id) on delete set null,
  -- shaxsiy chat uchun "uuid1:uuid2" (tartiblangan), saqlanganlar uchun "saved:uuid"
  direct_key   text unique,
  created_at   timestamptz not null default now()
);
create unique index if not exists chats_link_key on public.chats (lower(link)) where link is not null;

create table if not exists public.chat_members (
  chat_id       uuid not null references public.chats (id) on delete cascade,
  user_id       uuid not null references auth.users (id) on delete cascade,
  role          text not null default 'member' check (role in ('owner', 'member')),
  muted         boolean not null default false,
  pinned        boolean not null default false,
  last_read_at  timestamptz not null default now(),
  -- "Suhbatni tozalash": bundan oldingi xabarlar shu foydalanuvchiga ko'rinmaydi
  cleared_at    timestamptz,
  joined_at     timestamptz not null default now(),
  primary key (chat_id, user_id)
);
create index if not exists chat_members_user_idx on public.chat_members (user_id);

create table if not exists public.messages (
  id            uuid primary key default gen_random_uuid(),
  chat_id       uuid not null references public.chats (id) on delete cascade,
  sender_id     uuid references auth.users (id) on delete set null,
  type          text not null check (type in ('text', 'image', 'voice', 'file')),
  text          text,
  image_url     text,
  duration      integer,
  files         jsonb,
  reply_to_id   uuid references public.messages (id) on delete set null,
  -- "Saqlanganlarga" yuborilgan xabarning asl muallifi
  forward_from  uuid references auth.users (id) on delete set null,
  edited        boolean not null default false,
  views         integer not null default 0,
  reactions     jsonb not null default '[]'::jsonb, -- [{ "emoji": "👍", "userIds": ["uuid", ...] }]
  created_at    timestamptz not null default now()
);
create index if not exists messages_chat_created_idx on public.messages (chat_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 4. Hikoyalar
-- ----------------------------------------------------------------------------
create table if not exists public.stories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  image_url   text not null,
  caption     text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists stories_user_created_idx on public.stories (user_id, created_at desc);

create table if not exists public.story_views (
  story_id   uuid not null references public.stories (id) on delete cascade,
  viewer_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  viewed_at  timestamptz not null default now(),
  primary key (story_id, viewer_id)
);

-- ----------------------------------------------------------------------------
-- 5. Yordamchi funksiyalar (RLS ichida rekursiyasiz ishlatish uchun security definer)
-- ----------------------------------------------------------------------------
create or replace function public.is_member(c uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.chat_members where chat_id = c and user_id = auth.uid());
$$;

create or replace function public.is_chat_owner(c uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.chats where id = c and owner_id = auth.uid());
$$;

create or replace function public.can_post(c uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.chats ch
    join public.chat_members m on m.chat_id = ch.id and m.user_id = auth.uid()
    where ch.id = c and (ch.type <> 'channel' or ch.owner_id = auth.uid())
  );
$$;

-- Hikoyalarni kim ko'radi: o'zi, kontaktlari va shaxsiy chat/guruhdoshlari
create or replace function public.knows_user(u uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select u = auth.uid()
    or exists (select 1 from public.contacts where owner_id = auth.uid() and contact_id = u)
    or exists (select 1 from public.contacts where owner_id = u and contact_id = auth.uid())
    or exists (
      select 1 from public.chat_members a
      join public.chat_members b on b.chat_id = a.chat_id
      join public.chats c on c.id = a.chat_id
      where a.user_id = auth.uid() and b.user_id = u and c.type in ('direct', 'group')
    );
$$;

-- ----------------------------------------------------------------------------
-- 6. Row Level Security
-- ----------------------------------------------------------------------------
alter table public.profiles      enable row level security;
alter table public.user_phones   enable row level security;
alter table public.contacts      enable row level security;
alter table public.chats         enable row level security;
alter table public.chat_members  enable row level security;
alter table public.messages      enable row level security;
alter table public.stories       enable row level security;
alter table public.story_views   enable row level security;

-- Jadval darajasidagi ruxsatlar. Yangi Supabase loyihalarida SQL orqali yaratilgan jadvallar
-- avtomatik ochilmaydi — tizimga kirganlar (authenticated) uchun aniq beramiz. Mehmon (anon) hech narsani ko'rmaydi.
-- Qaysi qatorlar ko'rinishini pastdagi RLS siyosatlari belgilaydi.
grant usage on schema public to authenticated;
revoke all on public.profiles, public.user_phones, public.contacts, public.chats, public.chat_members,
  public.messages, public.stories, public.story_views from anon;
grant select, insert, update          on public.profiles     to authenticated;
grant select, insert, update, delete  on public.contacts     to authenticated;
grant select, update, delete          on public.chats        to authenticated;
grant select, delete                  on public.chat_members to authenticated;
grant select, insert, delete          on public.messages     to authenticated;
grant select, insert, delete          on public.stories      to authenticated;
grant select, insert                  on public.story_views  to authenticated;
revoke all on public.user_phones from authenticated;

drop policy if exists "profiles: read" on public.profiles;
create policy "profiles: read" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles: insert own" on public.profiles;
create policy "profiles: insert own" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
-- user_phones: hech qanday siyosat yo'q — to'g'ridan-to'g'ri o'qib bo'lmaydi

drop policy if exists "contacts: own" on public.contacts;
create policy "contacts: own" on public.contacts for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "chats: read" on public.chats;
create policy "chats: read" on public.chats for select to authenticated
  using (public.is_member(id) or (type = 'channel' and link is not null));
drop policy if exists "chats: owner update" on public.chats;
create policy "chats: owner update" on public.chats for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "chats: owner delete" on public.chats;
create policy "chats: owner delete" on public.chats for delete to authenticated using (owner_id = auth.uid());
-- chats/chat_members ga yozish faqat quyidagi RPC funksiyalar orqali

drop policy if exists "members: read" on public.chat_members;
create policy "members: read" on public.chat_members for select to authenticated using (public.is_member(chat_id));
drop policy if exists "members: update own" on public.chat_members;
create policy "members: update own" on public.chat_members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "members: leave or kick" on public.chat_members;
create policy "members: leave or kick" on public.chat_members for delete to authenticated
  using (user_id = auth.uid() or public.is_chat_owner(chat_id));
revoke update on public.chat_members from authenticated, anon;
grant update (muted, pinned, last_read_at, cleared_at) on public.chat_members to authenticated;

drop policy if exists "messages: read" on public.messages;
create policy "messages: read" on public.messages for select to authenticated using (public.is_member(chat_id));
drop policy if exists "messages: send" on public.messages;
create policy "messages: send" on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.can_post(chat_id));
drop policy if exists "messages: edit own" on public.messages;
create policy "messages: edit own" on public.messages for update to authenticated
  using (sender_id = auth.uid()) with check (sender_id = auth.uid());
drop policy if exists "messages: delete" on public.messages;
create policy "messages: delete" on public.messages for delete to authenticated
  using (sender_id = auth.uid() or public.is_chat_owner(chat_id));
-- Xabarda faqat matnni tahrirlash mumkin; reaksiya va ko'rishlar RPC orqali
revoke update on public.messages from authenticated, anon;
grant update (text, edited) on public.messages to authenticated;

drop policy if exists "stories: read" on public.stories;
create policy "stories: read" on public.stories for select to authenticated using (public.knows_user(user_id));
drop policy if exists "stories: insert own" on public.stories;
create policy "stories: insert own" on public.stories for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "stories: delete own" on public.stories;
create policy "stories: delete own" on public.stories for delete to authenticated using (user_id = auth.uid());

drop policy if exists "story_views: read" on public.story_views;
create policy "story_views: read" on public.story_views for select to authenticated
  using (viewer_id = auth.uid() or exists (select 1 from public.stories s where s.id = story_id and s.user_id = auth.uid()));
drop policy if exists "story_views: insert own" on public.story_views;
create policy "story_views: insert own" on public.story_views for insert to authenticated with check (viewer_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 7. RPC funksiyalar
-- ----------------------------------------------------------------------------

-- Telefon raqam bo'yicha ro'yxatdan o'tgan foydalanuvchini topish
create or replace function public.find_user_by_phone(p_phone text)
returns uuid language sql stable security definer set search_path = '' as $$
  select user_id from public.user_phones
  where phone = regexp_replace(p_phone, '\D', '', 'g') and user_id <> auth.uid()
  limit 1;
$$;

create or replace function public.get_or_create_saved()
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); cid uuid;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  select id into cid from public.chats where direct_key = 'saved:' || me;
  if cid is null then
    insert into public.chats (type, owner_id, direct_key) values ('saved', me, 'saved:' || me)
    on conflict (direct_key) do nothing returning id into cid;
    if cid is null then select id into cid from public.chats where direct_key = 'saved:' || me; end if;
  end if;
  insert into public.chat_members (chat_id, user_id, role) values (cid, me, 'owner') on conflict do nothing;
  return cid;
end $$;

create or replace function public.get_or_create_direct(p_other uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); k text; cid uuid; is_new boolean := false;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if p_other = me then return public.get_or_create_saved(); end if;
  if not exists (select 1 from public.profiles where id = p_other) then raise exception 'user_not_found'; end if;
  k := least(me::text, p_other::text) || ':' || greatest(me::text, p_other::text);
  select id into cid from public.chats where direct_key = k;
  if cid is null then
    insert into public.chats (type, direct_key) values ('direct', k)
    on conflict (direct_key) do nothing returning id into cid;
    if cid is null then select id into cid from public.chats where direct_key = k; else is_new := true; end if;
  end if;
  -- Avval chatni o'chirgan bo'lsa — eski tarix ko'rinmaydi
  insert into public.chat_members (chat_id, user_id, cleared_at)
  values (cid, me, case when is_new then null else now() end),
         (cid, p_other, case when is_new then null else now() end)
  on conflict do nothing;
  return cid;
end $$;

create or replace function public.create_group(p_title text, p_avatar text, p_members uuid[])
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); cid uuid;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if coalesce(trim(p_title), '') = '' then raise exception 'title_required'; end if;
  insert into public.chats (type, title, avatar_url, owner_id)
  values ('group', left(trim(p_title), 64), coalesce(p_avatar, ''), me) returning id into cid;
  insert into public.chat_members (chat_id, user_id, role) values (cid, me, 'owner');
  insert into public.chat_members (chat_id, user_id)
  select cid, p.id from public.profiles p where p.id = any (coalesce(p_members, '{}')) and p.id <> me
  on conflict do nothing;
  return cid;
end $$;

create or replace function public.create_channel(p_title text, p_description text, p_link text, p_avatar text, p_members uuid[])
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); cid uuid; l text := nullif(lower(trim(coalesce(p_link, ''))), '');
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if coalesce(trim(p_title), '') = '' then raise exception 'title_required'; end if;
  if l is not null and l !~ '^[a-z0-9_]{5,32}$' then raise exception 'invalid_link'; end if;
  if l is not null and exists (select 1 from public.chats where lower(link) = l) then raise exception 'link_taken'; end if;
  insert into public.chats (type, title, description, link, avatar_url, owner_id)
  values ('channel', left(trim(p_title), 64), left(coalesce(p_description, ''), 255), l, coalesce(p_avatar, ''), me)
  returning id into cid;
  insert into public.chat_members (chat_id, user_id, role) values (cid, me, 'owner');
  insert into public.chat_members (chat_id, user_id)
  select cid, p.id from public.profiles p where p.id = any (coalesce(p_members, '{}')) and p.id <> me
  on conflict do nothing;
  return cid;
end $$;

-- Guruhga istalgan a'zo, kanalga faqat egasi odam qo'sha oladi
create or replace function public.add_members(p_chat uuid, p_members uuid[])
returns void language plpgsql security definer set search_path = '' as $$
declare t text; o uuid;
begin
  select type, owner_id into t, o from public.chats where id = p_chat;
  if t is null or not public.is_member(p_chat) then raise exception 'not_allowed'; end if;
  if t not in ('group', 'channel') or (t = 'channel' and o is distinct from auth.uid()) then raise exception 'not_allowed'; end if;
  insert into public.chat_members (chat_id, user_id)
  select p_chat, p.id from public.profiles p where p.id = any (coalesce(p_members, '{}'))
  on conflict do nothing;
end $$;

-- Ommaviy kanalga havola orqali obuna bo'lish
create or replace function public.join_channel(p_chat uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.chats where id = p_chat and type = 'channel' and link is not null) then
    raise exception 'not_allowed';
  end if;
  insert into public.chat_members (chat_id, user_id) values (p_chat, auth.uid()) on conflict do nothing;
end $$;

-- Chatni o'qilgan deb belgilash; kanalda yangi postlarning ko'rishlar soni oshadi
create or replace function public.mark_read(p_chat uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare prev timestamptz;
begin
  select last_read_at into prev from public.chat_members where chat_id = p_chat and user_id = auth.uid();
  if not found then return; end if;
  update public.chat_members set last_read_at = now() where chat_id = p_chat and user_id = auth.uid();
  if (select type from public.chats where id = p_chat) = 'channel' then
    update public.messages set views = views + 1
    where chat_id = p_chat and created_at > prev and sender_id is distinct from auth.uid();
  end if;
end $$;

-- Reaksiya qo'shish / olib tashlash
create or replace function public.toggle_reaction(p_message uuid, p_emoji text)
returns void language plpgsql security definer set search_path = '' as $$
declare me text := auth.uid()::text; cid uuid; r jsonb;
begin
  if me is null or coalesce(p_emoji, '') = '' or length(p_emoji) > 16 then raise exception 'not_allowed'; end if;
  select chat_id, reactions into cid, r from public.messages where id = p_message for update;
  if cid is null or not public.is_member(cid) then raise exception 'not_allowed'; end if;

  if exists (select 1 from jsonb_array_elements(r) e where e->>'emoji' = p_emoji and (e->'userIds') ? me) then
    select coalesce(jsonb_agg(x order by ord), '[]'::jsonb) into r
    from (
      select case when e->>'emoji' = p_emoji
                  then jsonb_build_object('emoji', e->>'emoji', 'userIds', (e->'userIds') - me)
                  else e end as x, ord
      from jsonb_array_elements(r) with ordinality as t (e, ord)
    ) s
    where jsonb_array_length(x->'userIds') > 0;
  elsif exists (select 1 from jsonb_array_elements(r) e where e->>'emoji' = p_emoji) then
    select jsonb_agg(case when e->>'emoji' = p_emoji
                          then jsonb_set(e, '{userIds}', (e->'userIds') || to_jsonb(me))
                          else e end order by ord) into r
    from jsonb_array_elements(r) with ordinality as t (e, ord);
  else
    r := r || jsonb_build_array(jsonb_build_object('emoji', p_emoji, 'userIds', jsonb_build_array(me)));
  end if;

  update public.messages set reactions = r where id = p_message;
end $$;

-- Yangi xabarda server tomonidagi maydonlarni mijoz o'zgartira olmaydi
create or replace function public.sanitize_message()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.created_at := now();
  new.edited := false;
  new.reactions := '[]'::jsonb;
  new.views := case when (select type from public.chats where id = new.chat_id) = 'channel' then 1 else 0 end;
  return new;
end $$;

drop trigger if exists sanitize_message on public.messages;
create trigger sanitize_message before insert on public.messages
  for each row execute function public.sanitize_message();

-- Shaxsiy chatni o'chirgan suhbatdosh yangi xabar kelganda chatni qayta ko'radi
create or replace function public.on_direct_message()
returns trigger language plpgsql security definer set search_path = '' as $$
declare k text;
begin
  select direct_key into k from public.chats where id = new.chat_id and type = 'direct';
  if k is not null then
    insert into public.chat_members (chat_id, user_id, cleared_at)
    select new.chat_id, u::uuid, new.created_at - interval '1 millisecond'
    from unnest(string_to_array(k, ':')) as u
    where exists (select 1 from public.profiles p where p.id = u::uuid)
    on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists on_direct_message on public.messages;
create trigger on_direct_message after insert on public.messages
  for each row execute function public.on_direct_message();

-- Hisobni butunlay o'chirish (Sozlamalar → Ma'lumotlar)
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- Funksiyalarni faqat tizimga kirganlar chaqira oladi
do $$
declare f text;
begin
  foreach f in array array[
    'is_member(uuid)', 'is_chat_owner(uuid)', 'can_post(uuid)', 'knows_user(uuid)',
    'find_user_by_phone(text)', 'get_or_create_saved()', 'get_or_create_direct(uuid)',
    'create_group(text, text, uuid[])', 'create_channel(text, text, text, text, uuid[])',
    'add_members(uuid, uuid[])', 'join_channel(uuid)', 'mark_read(uuid)',
    'toggle_reaction(uuid, text)', 'delete_my_account()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.on_direct_message() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 8. Rasmlar uchun Storage (avatar, chat rasmlari, hikoyalar)
-- Fayl yo'li: <user_id>/<tasodifiy>.jpg — ommaviy havola orqali o'qiladi
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media: upload own folder" on storage.objects;
create policy "media: upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "media: delete own" on storage.objects;
create policy "media: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

-- ----------------------------------------------------------------------------
-- 9. Realtime (yangi xabarlar, reaksiyalar, a'zolar darhol yetib keladi)
-- ----------------------------------------------------------------------------
do $$
declare tbl text;
begin
  foreach tbl in array array['messages', 'chat_members', 'chats', 'stories', 'profiles'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
