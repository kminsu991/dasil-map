-- 다실 지도: 찻집 메모 (로그인하면 다른 기기·브라우저에서도 보이게)
-- 제주다실과 같은 Supabase 프로젝트에서, SQL Editor 에 이 파일 전체를 붙여 넣고 Run 을 한 번 누르세요.
-- 기존 표(profiles, records, my_places)는 건드리지 않아요. 다시 실행해도 괜찮아요(이미 있으면 건너뛰거나 새로 만들어요).
--
-- 무엇을 만드나요
--   1. place_memos 표: 메모 하나가 한 줄 (다녀온 날, 마신 차, 맛과 느낌, 사진 경로 4개까지)
--   2. memo-photos 저장소(Storage bucket): 메모 사진. 공개하지 않아요. 자기 폴더(사용자 id) 안의 사진만 보고 올리고 지울 수 있어요.
-- 접근 규칙(RLS) 때문에 공개용 키로는 로그인한 사람이 자기 메모와 사진만 다룰 수 있어요.

-- 1. 메모 표 ------------------------------------------------------------------
create table if not exists public.place_memos (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  memo_key   text not null check (memo_key ~ '^[a-z0-9]{6,32}$'),
  house_id   text not null check (house_id ~ '^[a-z0-9-]{1,40}$'),
  visit_on   date not null,
  tea        text check (char_length(tea) <= 100),
  body       text check (char_length(body) <= 2000),
  photos     text[] not null default '{}' check (cardinality(photos) <= 4),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, memo_key)
);
alter table public.place_memos enable row level security;
revoke all on public.place_memos from anon, authenticated;
grant select, delete on public.place_memos to authenticated;
grant insert (memo_key, house_id, visit_on, tea, body, photos) on public.place_memos to authenticated;
grant update (memo_key, house_id, visit_on, tea, body, photos) on public.place_memos to authenticated;

drop policy if exists "내 메모만 읽기" on public.place_memos;
drop policy if exists "내 메모만 넣기" on public.place_memos;
drop policy if exists "내 메모만 고치기" on public.place_memos;
drop policy if exists "내 메모만 지우기" on public.place_memos;
create policy "내 메모만 읽기" on public.place_memos
  for select to authenticated using (user_id = (select auth.uid()));
create policy "내 메모만 넣기" on public.place_memos
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "내 메모만 고치기" on public.place_memos
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "내 메모만 지우기" on public.place_memos
  for delete to authenticated using (user_id = (select auth.uid()));

-- 고친 때를 남기고, 날짜와 사진 경로를 검사하고, 한 사람당 1000개까지만 받아요.
create or replace function public.check_place_memo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p text;
begin
  new.updated_at := now();
  if new.visit_on < date '2020-01-01' or new.visit_on > current_date + 1 then
    raise exception 'bad_date';
  end if;
  foreach p in array new.photos loop
    if p !~ ('^' || new.user_id::text || '/[a-z0-9-]{1,60}\.jpg$') then
      raise exception 'bad_photo';
    end if;
  end loop;
  if tg_op = 'INSERT' and (select count(*) from public.place_memos where user_id = new.user_id) >= 1000 then
    raise exception 'memo_limit';
  end if;
  return new;
end $$;
revoke all on function public.check_place_memo() from public, anon, authenticated;
drop trigger if exists check_place_memo on public.place_memos;
create trigger check_place_memo before insert or update on public.place_memos
  for each row execute function public.check_place_memo();

-- 2. 사진 저장소 ---------------------------------------------------------------
-- 공개하지 않는 저장소, 사진 한 장 2MB까지, JPEG만 (사이트가 사진을 1280px JPEG로 줄여서 올려요)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memo-photos', 'memo-photos', false, 2097152, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg'];

-- 사진 경로는 '사용자 id/파일이름.jpg' 예요. 첫 폴더가 자기 id 인 사진만 다룰 수 있어요.
drop policy if exists "메모 사진 보기" on storage.objects;
drop policy if exists "메모 사진 올리기" on storage.objects;
drop policy if exists "메모 사진 바꾸기" on storage.objects;
drop policy if exists "메모 사진 지우기" on storage.objects;
create policy "메모 사진 보기" on storage.objects for select to authenticated
  using (bucket_id = 'memo-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "메모 사진 올리기" on storage.objects for insert to authenticated
  with check (bucket_id = 'memo-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "메모 사진 바꾸기" on storage.objects for update to authenticated
  using (bucket_id = 'memo-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'memo-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "메모 사진 지우기" on storage.objects for delete to authenticated
  using (bucket_id = 'memo-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
