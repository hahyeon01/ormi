-- =====================================================================
--  오르미 · Supabase 스키마
--  사용법: Supabase 대시보드 → SQL Editor → New query → 이 파일 전체를 붙여넣고 Run
--  여러 번 실행해도 안전합니다. (테이블은 없을 때만 만들고, 함수·정책·권한은 새로 고칩니다)
--
--  설계 원칙
--  · 앱(브라우저)은 anon 키로 접속하므로, 모든 테이블에 RLS(행 단위 보안)를 켭니다.
--  · 매너 점수·마일리지·참가 승인처럼 조작되면 안 되는 값은 클라이언트가 직접 못 쓰고,
--    아래 서버 함수(RPC)만 바꿀 수 있습니다.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. 테이블
-- ---------------------------------------------------------------------

-- 회원 공개 프로필 (다른 회원에게 보이는 정보)
create table if not exists public.profiles (
  id          uuid primary key,                       -- auth.users.id (예시 회원은 로그인 계정 없이 생성)
  nickname    text not null unique check (char_length(nickname) between 2 and 10),
  birth_year  int  not null check (birth_year between 1920 and 2020),
  gender      text not null check (gender in ('F', 'M')),
  region      text not null default '',
  exp         int  not null default 0 check (exp between 0 and 3),
  pace        text not null default '보통',
  drink       text not null default '가볍게',
  menus       text[] not null default '{}',
  dislikes    text not null default '' check (char_length(dislikes) <= 60),
  hue         int  not null default 92,
  photo_url   text,
  score       int  not null default 70 check (score between 0 and 100),
  hikes       int  not null default 0,
  praise      jsonb not null default '{}'::jsonb,
  prefs       jsonb not null default '{"approve": true, "cancel": true, "safety": true, "report": true, "marketing": false}'::jsonb,
  verified    boolean not null default false,
  is_demo     boolean not null default false,
  deleted     boolean not null default false,
  created_at  timestamptz not null default now()
);

-- 본인만 볼 수 있는 정보 (실명 · 휴대폰 · 비상연락처)
create table if not exists public.profile_private (
  id          uuid primary key references public.profiles(id) on delete cascade,
  real_name   text not null default '',
  phone       text not null default '',
  em_name     text not null default '',
  em_relation text not null default '가족',
  em_phone    text not null default ''
);
create unique index if not exists profile_private_phone_key on public.profile_private (phone) where phone <> '';

-- 번개
create table if not exists public.meetups (
  id             uuid primary key default gen_random_uuid(),
  host_id        uuid not null references public.profiles(id),
  title          text not null check (char_length(title) between 1 and 40),
  mountain       text not null check (mountain in ('gwanak', 'bukhan', 'acha')),
  course         text not null,
  start_at       timestamptz not null,
  meet_point     text not null,
  duration_min   int  not null default 120 check (duration_min between 10 and 720),
  level          int  not null default 2 check (level between 1 and 3),
  pace           text not null default '보통',
  summit         text not null default '정상까지',
  min_people     int  not null default 3 check (min_people between 2 and 12),
  max_people     int  not null default 6 check (max_people between 2 and 12),
  cond           jsonb not null default '{"ages": [], "gender": "무관", "minScore": 0, "allowNew": true, "exp": 0}'::jsonb,
  join_type      text not null default 'first' check (join_type in ('first', 'approval')),
  deadline_hours int  not null default 3 check (deadline_hours between 0 and 72),
  party          jsonb not null default '{}'::jsonb,   -- mode, menu, candidates, drink, cost, split, decided
  extras         jsonb not null default '{}'::jsonb,   -- gear, dog, beginner, intro
  status         text not null default 'open' check (status in ('open', 'cancelled', 'done')),
  cancel_reason  text not null default '',
  started_at     timestamptz,
  food           text,
  created_at     timestamptz not null default now(),
  constraint meetups_people_check check (min_people <= max_people)
);
create index if not exists meetups_start_idx on public.meetups (start_at);

-- 번개 참가자 (호스트도 포함) · status: ok 확정, wait 승인 대기, no 거절, cancel 취소
create table if not exists public.meetup_members (
  meetup_id    uuid not null references public.meetups(id) on delete cascade,
  user_id      uuid not null references public.profiles(id),
  status       text not null check (status in ('ok', 'wait', 'no', 'cancel')),
  attended_at  timestamptz,
  descended_at timestamptz,
  safety       text check (safety in ('asked', 'ok', 'escalated')),
  safety_at    timestamptz,
  no_show      boolean not null default false,
  reviewed_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (meetup_id, user_id)
);
create index if not exists meetup_members_user_idx on public.meetup_members (user_id);

-- 뒤풀이 메뉴 투표
create table if not exists public.votes (
  meetup_id uuid not null references public.meetups(id) on delete cascade,
  user_id   uuid not null references public.profiles(id),
  menu      text not null,
  primary key (meetup_id, user_id)
);

-- 번개 채팅 (user_id가 비어 있으면 시스템 메시지)
create table if not exists public.chat_messages (
  id         bigint generated always as identity primary key,
  meetup_id  uuid not null references public.meetups(id) on delete cascade,
  user_id    uuid references public.profiles(id),
  body       text not null check (char_length(body) between 1 and 300),
  kind       text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_meetup_idx on public.chat_messages (meetup_id, created_at);

-- 실시간 현장 제보
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id),
  mountain    text not null check (mountain in ('gwanak', 'bukhan', 'acha')),
  course      text not null,
  place       text not null check (char_length(place) between 1 and 30),
  t           real not null default 0.5,
  tags        text[] not null check (
                cardinality(tags) between 1 and 6
                and tags <@ array['ice', 'mud', 'toilet-closed', 'toilet-ok', 'queue', 'parking-full', 'parking-ok', 'fog', 'clear', 'slip', 'crowd']::text[]),
  body        text not null default '' check (char_length(body) <= 100),
  photo_url   text,
  bonus_given boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists reports_created_idx on public.reports (created_at desc);

create table if not exists public.report_helpful (
  report_id uuid not null references public.reports(id) on delete cascade,
  user_id   uuid not null references public.profiles(id),
  primary key (report_id, user_id)
);

-- 알림함
create table if not exists public.notifications (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  type       text not null,
  title      text not null,
  body       text not null,
  link       text not null default '',
  read       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

-- 마일리지 적립 내역
create table if not exists public.mileage (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  amount     int not null,
  label      text not null,
  created_at timestamptz not null default now()
);
create index if not exists mileage_user_idx on public.mileage (user_id, created_at desc);

-- 산행 후 평가 (비공개 · 서버 함수만 씀)
create table if not exists public.reviews (
  meetup_id  uuid not null references public.meetups(id) on delete cascade,
  from_user  uuid not null references public.profiles(id),
  to_user    uuid not null references public.profiles(id),
  praise     text[] not null default '{}',
  bad        text[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (meetup_id, from_user, to_user)
);

-- 신고 (운영팀만 확인 · 서버 함수만 씀)
create table if not exists public.abuse_reports (
  id          bigint generated always as identity primary key,
  meetup_id   uuid references public.meetups(id) on delete set null,
  reporter_id uuid not null references public.profiles(id),
  target_id   uuid not null references public.profiles(id),
  type        text not null,
  body        text not null default '',
  created_at  timestamptz not null default now()
);

-- "맞는 번개가 생기면 알림 받기" 조건
create table if not exists public.alerts (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  key        text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- 휴대폰 본인인증 결과 (포트원 연결 시). Edge Function identity-verify가 포트원에서 직접 확인한 값만 들어감
create table if not exists public.identity_checks (
  user_id         uuid primary key,                       -- auth.users.id (가입을 마치기 전에 인증하므로 profiles와 연결하지 않음)
  verification_id text not null unique,                   -- 포트원 본인인증 번호 (한 계정에서만 쓸 수 있음)
  real_name       text not null,
  birth_date      date not null,
  gender          text not null check (gender in ('F', 'M')),
  phone           text not null default '',
  identity_hash   text,                                   -- CI·DI의 SHA-256 (같은 사람 중복 가입 확인용 · 원문은 저장하지 않음)
  is_test         boolean not null default false,         -- 포트원 테스트 채널로 한 인증
  verified_at     timestamptz not null default now()
);
create unique index if not exists identity_checks_hash_key on public.identity_checks (identity_hash) where identity_hash is not null;

-- 서비스 설정 (SQL Editor에서만 바꿈). require_identity = 'on'이면 휴대폰 본인인증 없이 가입할 수 없음
create table if not exists public.app_settings (
  key   text primary key,
  value text not null
);

-- 가입 때 고르는 '다녀온 산' (gwanak · bukhan · acha)
alter table public.profiles add column if not exists visited text[] not null default '{}';

-- 경력 선택지가 '입문 · 1~3년 · 3년 이상' 세 가지로 바뀜 → 예전 '5년 이상'(3)은 '3년 이상'(2) (여러 번 실행해도 안전)
-- 번개의 경력 조건·정산 '더치페이'는 수정 알림이 가지 않도록 데이터는 그대로 두고, 읽을 때 맞춰 씀
update public.profiles set exp = 2 where exp > 2;

-- ---------------------------------------------------------------------
-- 2. 도우미 함수
-- ---------------------------------------------------------------------

create or replace function public.mt_name(p text) returns text
language sql immutable as $$
  select case p when 'gwanak' then '관악산' when 'bukhan' then '북한산' when 'acha' then '아차산' else p end
$$;

create or replace function public.tag_label(p text) returns text
language sql immutable as $$
  select case p
    when 'ice' then '아이젠 필수' when 'mud' then '진흙탕' when 'toilet-closed' then '화장실 닫힘'
    when 'toilet-ok' then '화장실 이용 가능' when 'queue' then '정상 대기 줄' when 'parking-full' then '주차장 만차'
    when 'parking-ok' then '주차 여유' when 'fog' then '정상 곰탕뷰' when 'clear' then '조망 최고'
    when 'slip' then '낙엽·미끄럼 주의' when 'crowd' then '등산로 혼잡' else p end
$$;

-- 한국 나이대 (앱의 ageGroup과 같은 규칙)
create or replace function public.age_group(p_birth int) returns text
language sql stable as $$
  select case when a < 30 then '20대' when a < 40 then '30대' when a < 50 then '40대' else '50대+' end
  from (select extract(year from (now() at time zone 'Asia/Seoul'))::int - p_birth as a) s
$$;

-- 알림 보내기 (알림 설정을 끈 종류는 건너뜀 · 안부/시스템 알림은 항상 보냄)
create or replace function public.notify(p_user uuid, p_type text, p_title text, p_body text, p_link text default '')
returns void language plpgsql security definer set search_path = public as $$
declare
  v_pref jsonb;
  v_key  text := case when p_type = 'reject' then 'approve' else p_type end;
begin
  if p_type not in ('safety', 'system') then
    select prefs into v_pref from profiles where id = p_user;
    if coalesce(v_pref ->> v_key, 'true') = 'false' then
      return;
    end if;
  end if;
  insert into notifications (user_id, type, title, body, link)
  values (p_user, p_type, p_title, p_body, coalesce(p_link, ''));
end $$;

-- 채팅방 시스템 메시지
create or replace function public.sys_msg(p_meetup uuid, p_body text, p_kind text default '')
returns void language sql security definer set search_path = public as $$
  insert into chat_messages (meetup_id, user_id, body, kind)
  values (p_meetup, null, left(p_body, 300), coalesce(p_kind, ''));
$$;

-- 참가 조건 확인: 맞으면 null, 안 맞으면 조건 이름
create or replace function public.check_eligible(p_user uuid, p_cond jsonb)
returns text language plpgsql stable security definer set search_path = public as $$
declare
  p     profiles;
  v_ag  text;
  v_min int := coalesce((p_cond ->> 'minScore')::int, 0);
begin
  select * into p from profiles where id = p_user;
  if not found or p.deleted then
    return '프로필';
  end if;
  v_ag := age_group(p.birth_year);
  if jsonb_array_length(coalesce(p_cond -> 'ages', '[]'::jsonb)) > 0 and not ((p_cond -> 'ages') ? v_ag) then
    return '나이대';
  end if;
  if (p_cond ->> 'gender') = '여성만' and p.gender <> 'F' then return '성별'; end if;
  if (p_cond ->> 'gender') = '남성만' and p.gender <> 'M' then return '성별'; end if;
  if p.hikes < 3 then
    -- 산행 3회 전(NEW MEMBER)은 점수가 없으니 'NEW MEMBER도 받기'로만 판단 (끄면 참가 불가)
    if not coalesce((p_cond ->> 'allowNew')::boolean, true) then
      return '매너 점수';
    end if;
  elsif v_min > 0 and p.score < v_min then
    return '매너 점수';
  end if;
  -- 노쇼 이력자 제외: 최근 3개월 안에 노쇼 기록이 있으면 참가 불가
  if coalesce((p_cond ->> 'noShowBan')::boolean, false) and exists (
       select 1 from meetup_members mm join meetups mt on mt.id = mm.meetup_id
       where mm.user_id = p_user and mm.no_show and mt.start_at > now() - interval '3 months') then
    return '노쇼 기록';
  end if;
  if p.exp < least(coalesce((p_cond ->> 'exp')::int, 0), 2) then
    return '경력';
  end if;
  return null;
end $$;

-- 채팅방에 들어갈 수 있는지 (확정된 참가자 또는 호스트)
create or replace function public.is_member(p_meetup uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from meetup_members
    where meetup_id = p_meetup and user_id = auth.uid() and status = 'ok'
  )
$$;

-- 안부 알림에 응답이 없거나 도움을 요청하면 비상연락처에 알림
-- (실제 문자 발송은 별도 연동 필요 · 여기서는 기록과 알림만 남김)
create or replace function public.escalate_safety(p_meetup uuid, p_user uuid, p_help boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_em   text;
  v_nick text;
begin
  select nullif(em_name, '') into v_em from profile_private where id = p_user;
  select nickname into v_nick from profiles where id = p_user;
  update meetup_members set safety = 'escalated', safety_at = now(), updated_at = now()
  where meetup_id = p_meetup and user_id = p_user;
  -- 문자(SMS) 발송은 연결되어 있지 않으므로, 실제로 하는 일(채팅방 알림)만 알립니다. README의 '문자 발송 붙이기' 참고
  perform sys_msg(p_meetup,
    case when p_help then v_nick || '님이 도움을 요청했어요. 가까이 있는 분은 바로 연락해 주세요.'
         else v_nick || '님이 안부 알림에 응답하지 않았어요. 함께한 분들은 연락해 봐 주세요.' end,
    'alert');
  perform notify(p_user, 'safety', '안부 확인',
    coalesce(v_em, '비상연락처') || '님에게 직접 연락해 주세요. 긴급하면 119에 신고하세요.', 'chat-' || p_meetup);
end $$;

-- ---------------------------------------------------------------------
-- 3. 트리거
-- ---------------------------------------------------------------------

-- 가입 축하 알림
create or replace function public.on_profile_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not new.is_demo then
    perform notify(new.id, 'system', '가입 완료', 'NEW MEMBER 배지를 받았어요. 산행 3회를 마치면 매너 점수가 공개돼요.', 'manner');
  end if;
  return new;
end $$;
drop trigger if exists profiles_after_insert on public.profiles;
create trigger profiles_after_insert after insert on public.profiles
  for each row execute function public.on_profile_insert();

-- 번개 작성·수정 검사 (앱에서 직접 쓸 때만 · 서버 함수와 예시 데이터는 통과)
create or replace function public.meetups_validate() returns trigger
language plpgsql as $$
begin
  if current_user <> 'authenticated' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.start_at < now() + interval '30 minutes' then
      raise exception '집결 시간은 지금부터 1시간 뒤 이후로 정해 주세요';
    end if;
  else
    if new.start_at is distinct from old.start_at and new.start_at < now() + interval '30 minutes' then
      raise exception '집결 시간은 지금부터 1시간 뒤 이후로 정해 주세요';
    end if;
    if new.max_people < (select count(*) from meetup_members where meetup_id = new.id and status = 'ok') then
      raise exception '이미 확정된 인원보다 최대 인원을 적게 정할 수 없어요';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists meetups_before_write on public.meetups;
create trigger meetups_before_write before insert or update on public.meetups
  for each row execute function public.meetups_validate();

-- 번개를 만들면 호스트를 참가자로 넣고 채팅방을 엶
create or replace function public.on_meetup_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into meetup_members (meetup_id, user_id, status) values (new.id, new.host_id, 'ok')
  on conflict (meetup_id, user_id) do nothing;
  perform sys_msg(new.id, '번개 채팅방이 열렸어요.');
  return new;
end $$;
drop trigger if exists meetups_after_insert on public.meetups;
create trigger meetups_after_insert after insert on public.meetups
  for each row execute function public.on_meetup_insert();

-- 호스트가 번개 내용을 고치면 채팅방에 안내 (상태·투표 결과 변경은 제외)
create or replace function public.on_meetup_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (old.title, old.start_at, old.meet_point, old.course, old.min_people, old.max_people, old.cond,
      old.join_type, old.deadline_hours, old.extras, old.party - 'decided')
     is distinct from
     (new.title, new.start_at, new.meet_point, new.course, new.min_people, new.max_people, new.cond,
      new.join_type, new.deadline_hours, new.extras, new.party - 'decided') then
    perform sys_msg(new.id, '호스트가 번개 내용을 수정했어요.');
  end if;
  return new;
end $$;
drop trigger if exists meetups_after_update on public.meetups;
create trigger meetups_after_update after update on public.meetups
  for each row execute function public.on_meetup_update();

-- 제보하면 마일리지 적립 + 같은 코스에 오늘·내일 가는 참가자에게 알림
create or replace function public.on_report_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r     record;
  v_amt int := 50 + case when new.photo_url is not null then 30 else 0 end;
begin
  if exists (select 1 from profiles where id = new.user_id and is_demo) then
    return new;
  end if;
  insert into mileage (user_id, amount, label)
  values (new.user_id, v_amt, '제보 · ' || mt_name(new.mountain) || ' ' || new.place);
  for r in
    select distinct mm.user_id
    from meetups m join meetup_members mm on mm.meetup_id = m.id
    where m.course = new.course and m.status = 'open'
      and m.start_at between now() - interval '6 hours' and now() + interval '2 days'
      and mm.status = 'ok' and mm.user_id <> new.user_id
  loop
    perform notify(r.user_id, 'report', '내 산행 코스 새 제보',
      mt_name(new.mountain) || ' ' || new.place || '에 ‘' ||
      (select string_agg(tag_label(x), ', ') from unnest(new.tags) x) || '’ 제보가 올라왔어요.',
      'reports-' || new.mountain);
  end loop;
  return new;
end $$;
drop trigger if exists reports_after_insert on public.reports;
create trigger reports_after_insert after insert on public.reports
  for each row execute function public.on_report_insert();

-- 내 제보가 도움돼요 10개를 받으면 100P 보너스 (한 번만)
create or replace function public.on_helpful_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_rep reports;
begin
  select * into v_rep from reports where id = new.report_id for update;
  if v_rep.bonus_given then
    return new;
  end if;
  if (select count(*) from report_helpful where report_id = new.report_id) >= 10 then
    update reports set bonus_given = true where id = new.report_id;
    if not exists (select 1 from profiles where id = v_rep.user_id and is_demo) then
      insert into mileage (user_id, amount, label) values (v_rep.user_id, 100, '도움돼요 10개 달성 보너스');
      perform notify(v_rep.user_id, 'system', '마일리지 적립',
        mt_name(v_rep.mountain) || ' ' || v_rep.place || ' 제보가 도움돼요 10개를 받아 100P가 적립됐어요.', 'mileage');
    end if;
  end if;
  return new;
end $$;
drop trigger if exists report_helpful_after_insert on public.report_helpful;
create trigger report_helpful_after_insert after insert on public.report_helpful
  for each row execute function public.on_helpful_insert();

-- ---------------------------------------------------------------------
-- 4. 서버 함수 (앱에서 supabase.rpc로 호출)
-- ---------------------------------------------------------------------

-- 참가 신청: 조건·정원·마감을 서버에서 확인. 선착순이면 'ok', 승인제면 'wait'을 돌려줌
-- '남녀 반반' 번개에서 그 회원의 성별 자리가 다 찼으면 '여성'/'남성', 아니면 null
create or replace function public.mix_full(p_meetup uuid, p_user uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  m     meetups;
  v_g   text;
  v_cnt int;
begin
  select * into m from meetups where id = p_meetup;
  if not found or coalesce(m.cond ->> 'mix', 'any') <> 'half' or coalesce(m.cond ->> 'gender', '무관') <> '무관' then return null; end if;
  select gender into v_g from profiles where id = p_user;
  select count(*) into v_cnt from meetup_members mm join profiles p on p.id = mm.user_id
  where mm.meetup_id = p_meetup and mm.status = 'ok' and mm.user_id <> p_user and p.gender = v_g;
  if v_cnt >= ceil(m.max_people / 2.0) then return case when v_g = 'F' then '여성' else '남성' end; end if;
  return null;
end $$;

create or replace function public.join_meetup(p_meetup uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  m        meetups;
  v_cur    meetup_members;
  v_reason text;
  v_cnt    int;
  v_st     text;
  v_nick   text;
begin
  if v_uid is null then raise exception '로그인이 필요해요'; end if;
  select * into m from meetups where id = p_meetup for update;
  if not found then raise exception '번개를 찾을 수 없어요'; end if;
  if m.status <> 'open' then raise exception '모집 중인 번개가 아니에요'; end if;
  if now() > m.start_at - make_interval(hours => m.deadline_hours) then raise exception '모집이 마감됐어요'; end if;
  if m.host_id = v_uid then raise exception '내가 만든 번개예요'; end if;

  select * into v_cur from meetup_members where meetup_id = p_meetup and user_id = v_uid;
  if found and v_cur.status in ('ok', 'wait') then raise exception '이미 신청한 번개예요'; end if;
  if found and v_cur.status = 'no' then raise exception '참가가 거절된 번개예요'; end if;

  v_reason := check_eligible(v_uid, m.cond);
  if v_reason is not null then raise exception '% 조건이 맞지 않아요', v_reason; end if;
  v_reason := mix_full(p_meetup, v_uid);
  if v_reason is not null then raise exception '남녀 반반 번개라 % 자리가 다 찼어요', v_reason; end if;

  select count(*) into v_cnt from meetup_members where meetup_id = p_meetup and status = 'ok';
  if v_cnt >= m.max_people then raise exception '정원이 다 찼어요'; end if;

  v_st := case when m.join_type = 'first' then 'ok' else 'wait' end;
  insert into meetup_members (meetup_id, user_id, status) values (p_meetup, v_uid, v_st)
  on conflict (meetup_id, user_id) do update
    set status = excluded.status, updated_at = now(), attended_at = null, descended_at = null,
        safety = null, safety_at = null, no_show = false;

  select nickname into v_nick from profiles where id = v_uid;
  if v_st = 'ok' then
    perform sys_msg(p_meetup, v_nick || '님이 참가했어요.');
  else
    perform notify(m.host_id, 'approve', '새 참가 신청', v_nick || '님이 ‘' || m.title || '’ 참가를 신청했어요.', 'manage-' || p_meetup);
  end if;
  return v_st;
end $$;

-- 참가·신청 취소
create or replace function public.leave_meetup(p_meetup uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_cur  meetup_members;
  v_nick text;
begin
  if exists (select 1 from meetups where id = p_meetup and host_id = v_uid) then
    raise exception '호스트는 번개 취소를 이용해 주세요';
  end if;
  select * into v_cur from meetup_members where meetup_id = p_meetup and user_id = v_uid for update;
  if not found or v_cur.status not in ('ok', 'wait') then raise exception '신청한 번개가 아니에요'; end if;
  update meetup_members set status = 'cancel', updated_at = now() where meetup_id = p_meetup and user_id = v_uid;
  delete from votes where meetup_id = p_meetup and user_id = v_uid;
  if v_cur.status = 'ok' then
    select nickname into v_nick from profiles where id = v_uid;
    perform sys_msg(p_meetup, v_nick || '님이 참가를 취소했어요.');
  end if;
end $$;

-- 호스트: 참가 신청 승인·거절
create or replace function public.decide_member(p_meetup uuid, p_user uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  m      meetups;
  v_cnt  int;
  v_nick text;
  v_host text;
begin
  select * into m from meetups where id = p_meetup for update;
  if not found or m.host_id is distinct from v_uid then raise exception '호스트만 할 수 있어요'; end if;
  if m.status <> 'open' then raise exception '모집 중인 번개가 아니에요'; end if;
  if not exists (select 1 from meetup_members where meetup_id = p_meetup and user_id = p_user and status = 'wait') then
    raise exception '대기 중인 신청이 아니에요';
  end if;
  if p_approve then
    select count(*) into v_cnt from meetup_members where meetup_id = p_meetup and status = 'ok';
    if v_cnt >= m.max_people then raise exception '정원이 다 찼어요'; end if;
    v_nick := mix_full(p_meetup, p_user);
    if v_nick is not null then raise exception '남녀 반반 번개라 % 자리가 다 찼어요', v_nick; end if;
  end if;
  update meetup_members set status = case when p_approve then 'ok' else 'no' end, updated_at = now()
  where meetup_id = p_meetup and user_id = p_user;
  select nickname into v_nick from profiles where id = p_user;
  select nickname into v_host from profiles where id = v_uid;
  if p_approve then
    perform sys_msg(p_meetup, v_nick || '님이 참가했어요.');
    perform notify(p_user, 'approve', '참가 승인', v_host || '님이 ‘' || m.title || '’ 참가를 승인했어요.', 'chat-' || p_meetup);
  else
    perform notify(p_user, 'reject', '참가 거절', '‘' || m.title || '’ 참가 신청이 거절됐어요.', 'home');
  end if;
end $$;

-- 호스트: 번개 취소
create or replace function public.cancel_meetup(p_meetup uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  m     meetups;
  r     record;
begin
  select * into m from meetups where id = p_meetup for update;
  if not found or m.host_id is distinct from v_uid then raise exception '호스트만 할 수 있어요'; end if;
  if m.status <> 'open' then raise exception '모집 중인 번개가 아니에요'; end if;
  update meetups set status = 'cancelled', cancel_reason = '호스트가 번개를 취소했어요.' where id = p_meetup;
  for r in select user_id from meetup_members where meetup_id = p_meetup and status in ('ok', 'wait') and user_id <> v_uid loop
    perform notify(r.user_id, 'cancel', '번개 취소', '‘' || m.title || '’ 번개가 호스트 사정으로 취소됐어요.', 'home');
  end loop;
  perform sys_msg(p_meetup, '호스트가 번개를 취소했어요.', 'alert');
end $$;

-- 뒤풀이 메뉴 투표 (한 사람 한 표, 다시 누르면 바꿈)
create or replace function public.cast_vote(p_meetup uuid, p_menu text) returns void
language plpgsql security definer set search_path = public as $$
declare
  m meetups;
begin
  if not is_member(p_meetup) then raise exception '참가가 확정된 분만 투표할 수 있어요'; end if;
  select * into m from meetups where id = p_meetup;
  if coalesce(m.party ->> 'mode', '') <> 'vote' or (m.party ->> 'decided') is not null then
    raise exception '투표가 끝났어요';
  end if;
  if not ((m.party -> 'candidates') ? p_menu) then raise exception '후보에 없는 메뉴예요'; end if;
  insert into votes (meetup_id, user_id, menu) values (p_meetup, auth.uid(), p_menu)
  on conflict (meetup_id, user_id) do update set menu = excluded.menu;
end $$;

-- 집결지 출석 체크 (산행 당일부터 · 위치 확인은 앱에서)
create or replace function public.attend(p_meetup uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  m      meetups;
  v_nick text;
begin
  if not is_member(p_meetup) then raise exception '참가가 확정된 분만 출석할 수 있어요'; end if;
  select * into m from meetups where id = p_meetup;
  if m.status <> 'open' or m.started_at is not null then raise exception '출석 체크가 끝났어요'; end if;
  if (m.start_at at time zone 'Asia/Seoul')::date > (now() at time zone 'Asia/Seoul')::date then
    raise exception '산행 당일에 출석할 수 있어요';
  end if;
  update meetup_members set attended_at = coalesce(attended_at, now()), updated_at = now()
  where meetup_id = p_meetup and user_id = v_uid;
  select nickname into v_nick from profiles where id = v_uid;
  perform sys_msg(p_meetup, v_nick || '님 출석 완료', 'ok');
end $$;

-- 산행 시작: 출석하지 않은 참가자는 노쇼로 기록(점수 -10), 메뉴 투표 마감
create or replace function public.start_hike(p_meetup uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  m     meetups;
  r     record;
  v_win text;
begin
  select * into m from meetups where id = p_meetup for update;
  if not found or m.status <> 'open' then raise exception '진행 중인 번개가 아니에요'; end if;
  if m.started_at is not null then raise exception '이미 산행을 시작했어요'; end if;
  if not exists (select 1 from meetup_members where meetup_id = p_meetup and user_id = v_uid and status = 'ok' and attended_at is not null) then
    raise exception '출석 체크를 먼저 해 주세요';
  end if;

  for r in
    select mm.user_id, p.nickname, p.hikes
    from meetup_members mm join profiles p on p.id = mm.user_id
    where mm.meetup_id = p_meetup and mm.status = 'ok' and mm.attended_at is null
  loop
    update meetup_members set no_show = true, updated_at = now() where meetup_id = p_meetup and user_id = r.user_id;
    if r.hikes >= 3 then
      update profiles set score = greatest(0, score - 10) where id = r.user_id;
    end if;
    perform sys_msg(p_meetup, r.nickname || '님이 출석하지 않아 노쇼로 기록됐어요.', 'alert');
    perform notify(r.user_id, 'system', '노쇼 기록', '‘' || m.title || '’ 집결 시간까지 출석하지 않아 노쇼로 기록됐어요.', 'mine');
  end loop;

  if coalesce(m.party ->> 'mode', '') = 'vote' and (m.party ->> 'decided') is null then
    select c.menu into v_win
    from jsonb_array_elements_text(m.party -> 'candidates') with ordinality as c(menu, ord)
    order by (select count(*) from votes v where v.meetup_id = p_meetup and v.menu = c.menu) desc, c.ord
    limit 1;
    if v_win is not null then
      update meetups set party = jsonb_set(party, '{decided}', to_jsonb(v_win)) where id = p_meetup;
      perform sys_msg(p_meetup, '뒤풀이 메뉴가 ‘' || v_win || '’(으)로 정해졌어요.', 'ok');
    end if;
  end if;

  update meetups set started_at = now() where id = p_meetup;
  perform sys_msg(p_meetup,
    '산행 시작! 하산 예정 ' || to_char((now() + make_interval(mins => m.duration_min)) at time zone 'Asia/Seoul', 'HH24:MI'),
    'ok');
end $$;

-- 하산 체크인: 산행 횟수 +1, 모두 하산하면 번개 완료
create or replace function public.descend(p_meetup uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  m       meetups;
  v_nick  text;
  v_hikes int;
  v_score int;
begin
  select * into m from meetups where id = p_meetup;
  if not found or m.started_at is null then raise exception '산행을 시작한 뒤에 하산 체크인할 수 있어요'; end if;
  if not exists (select 1 from meetup_members where meetup_id = p_meetup and user_id = v_uid and status = 'ok'
                 and not no_show and descended_at is null) then
    raise exception '하산 체크인할 수 없어요';
  end if;
  update meetup_members set descended_at = now(), updated_at = now() where meetup_id = p_meetup and user_id = v_uid;
  update profiles set hikes = hikes + 1 where id = v_uid returning nickname, hikes, score into v_nick, v_hikes, v_score;
  perform sys_msg(p_meetup, v_nick || '님 하산 완료', 'ok');
  if v_hikes = 3 then
    perform notify(v_uid, 'system', '매너 점수 공개', '산행 3회를 마쳐서 매너 점수가 공개됐어요. 지금 ' || v_score || '점이에요.', 'manner');
  end if;
  if not exists (select 1 from meetup_members where meetup_id = p_meetup and status = 'ok' and not no_show and descended_at is null) then
    update meetups set status = 'done' where id = p_meetup;
  end if;
end $$;

-- 안부 알림 응답: 'ok' 괜찮아요 · 'help' 도움이 필요해요
create or replace function public.set_safety(p_meetup uuid, p_state text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_nick text;
begin
  if not is_member(p_meetup) then raise exception '참가한 번개가 아니에요'; end if;
  if p_state = 'ok' then
    update meetup_members set safety = 'ok', safety_at = now(), updated_at = now()
    where meetup_id = p_meetup and user_id = v_uid and safety = 'asked';
    if found then
      select nickname into v_nick from profiles where id = v_uid;
      perform sys_msg(p_meetup, v_nick || '님이 안부 알림에 응답했어요.', 'ok');
    end if;
  elsif p_state = 'help' then
    perform escalate_safety(p_meetup, v_uid, true);
  else
    raise exception '알 수 없는 상태예요';
  end if;
end $$;

-- 하산 지점 맛집 정하기 (채팅방에 제안 메시지도 남김)
create or replace function public.pick_food(p_meetup uuid, p_food text, p_text text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_member(p_meetup) then raise exception '참가가 확정된 분만 정할 수 있어요'; end if;
  update meetups set food = left(p_food, 20) where id = p_meetup;
  insert into chat_messages (meetup_id, user_id, body) values (p_meetup, auth.uid(), left(p_text, 300));
end $$;

-- 산행 후 평가 + (선택) 신고. p_marks = {"상대 id": {"praise": [...], "bad": [...]}}
create or replace function public.submit_review(p_meetup uuid, p_marks jsonb, p_report jsonb default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  m        meetups;
  v_key    text;
  v_val    jsonb;
  v_to     uuid;
  v_praise text[];
  v_bad    text[];
  v_tag    text;
  v_hikes  int;
  c_praise text[] := array['시간 약속을 잘 지켜요', '페이스를 배려해줘요', '길을 잘 알아요', '분위기 메이커예요', '사진을 잘 찍어줘요', '안전을 잘 챙겨요', '뒤풀이가 즐거웠어요'];
  c_bad    text[] := array['지각했어요', '페이스를 무시했어요', '음주를 강요했어요', '불쾌한 말을 했어요', '연락처를 계속 물어봤어요'];
begin
  select * into m from meetups where id = p_meetup;
  if not found or m.started_at is null then raise exception '산행을 시작한 번개만 평가할 수 있어요'; end if;
  if not exists (select 1 from meetup_members where meetup_id = p_meetup and user_id = v_uid and status = 'ok' and not no_show) then
    raise exception '함께 산행한 번개만 평가할 수 있어요';
  end if;
  if exists (select 1 from meetup_members where meetup_id = p_meetup and user_id = v_uid and reviewed_at is not null) then
    raise exception '이미 평가했어요';
  end if;

  for v_key, v_val in select key, value from jsonb_each(coalesce(p_marks, '{}'::jsonb)) loop
    begin
      v_to := v_key::uuid;
    exception when others then
      continue;
    end;
    if v_to = v_uid or not exists (select 1 from meetup_members where meetup_id = p_meetup and user_id = v_to and status = 'ok' and not no_show) then
      continue;
    end if;
    select coalesce(array_agg(x), '{}') into v_praise from jsonb_array_elements_text(coalesce(v_val -> 'praise', '[]'::jsonb)) x where x = any (c_praise);
    select coalesce(array_agg(x), '{}') into v_bad    from jsonb_array_elements_text(coalesce(v_val -> 'bad', '[]'::jsonb)) x where x = any (c_bad);
    insert into reviews (meetup_id, from_user, to_user, praise, bad) values (p_meetup, v_uid, v_to, v_praise, v_bad)
    on conflict do nothing;
    if not found then
      continue;
    end if;
    foreach v_tag in array v_praise loop
      update profiles set praise = jsonb_set(praise, array[v_tag], to_jsonb(coalesce((praise ->> v_tag)::int, 0) + 1)) where id = v_to;
    end loop;
    select hikes into v_hikes from profiles where id = v_to;
    if v_hikes >= 3 then
      update profiles set score = least(100, greatest(0, score + least(3, cardinality(v_praise)) - 3 * cardinality(v_bad))) where id = v_to;
    end if;
    if cardinality(v_praise) > 0 then
      perform notify(v_to, 'system', '받은 칭찬', '함께한 분이 ‘' || v_praise[1] || '’ 칭찬을 남겼어요.', 'manner');
    end if;
  end loop;

  update meetup_members set reviewed_at = now(), updated_at = now() where meetup_id = p_meetup and user_id = v_uid;
  insert into mileage (user_id, amount, label) values (v_uid, 20, '산행 후 평가 작성');

  if p_report is not null and (p_report ->> 'target') is not null then
    insert into abuse_reports (meetup_id, reporter_id, target_id, type, body)
    values (p_meetup, v_uid, (p_report ->> 'target')::uuid, left(coalesce(p_report ->> 'type', '기타'), 40), left(coalesce(p_report ->> 'text', ''), 500));
    perform notify(v_uid, 'system', '신고 접수', '‘' || coalesce(p_report ->> 'type', '기타') || '’ 신고가 접수됐어요. 운영팀이 확인 후 알려드릴게요.', 'inbox');
  end if;
end $$;

-- 본인인증 결과 저장 (Edge Function identity-verify만 service_role로 호출)
-- 돌려주는 값: 'ok' 저장함 · 'underage' 만 19세 미만 · 'duplicate' 같은 사람(또는 같은 휴대폰 번호)으로 가입한 회원이 있음
--             'reused' 다른 계정에서 이미 쓴 본인인증 번호
create or replace function public.record_identity(p jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := (p ->> 'user_id')::uuid;
  v_birth date := (p ->> 'birth_date')::date;
  v_hash  text := nullif(p ->> 'identity_hash', '');
  v_phone text := coalesce(p ->> 'phone', '');
begin
  if v_uid is null or v_birth is null or coalesce(p ->> 'verification_id', '') = '' or coalesce(p ->> 'name', '') = '' then
    raise exception '본인인증 결과가 올바르지 않아요';
  end if;
  if v_birth > ((now() at time zone 'Asia/Seoul')::date - interval '19 years')::date then return 'underage'; end if;
  if exists (select 1 from identity_checks where verification_id = p ->> 'verification_id' and user_id <> v_uid) then return 'reused'; end if;
  if (v_hash is not null and exists (
        select 1 from identity_checks c join profiles pr on pr.id = c.user_id and not pr.deleted
        where c.identity_hash = v_hash and c.user_id <> v_uid))
     or (v_phone <> '' and exists (select 1 from profile_private where phone = v_phone and id <> v_uid)) then
    return 'duplicate';
  end if;
  -- 같은 사람이 가입을 마치지 않은 다른 계정에 남긴 인증은 지움 (한 사람은 한 계정으로만 가입)
  if v_hash is not null then delete from identity_checks where identity_hash = v_hash and user_id <> v_uid; end if;
  insert into identity_checks (user_id, verification_id, real_name, birth_date, gender, phone, identity_hash, is_test, verified_at)
  values (v_uid, p ->> 'verification_id', p ->> 'name', v_birth, p ->> 'gender', v_phone, v_hash, coalesce((p ->> 'is_test')::boolean, false), now())
  on conflict (user_id) do update set
    verification_id = excluded.verification_id, real_name = excluded.real_name, birth_date = excluded.birth_date, gender = excluded.gender,
    phone = excluded.phone, identity_hash = excluded.identity_hash, is_test = excluded.is_test, verified_at = now();
  return 'ok';
end $$;

-- DB 버전: 앱이 시작할 때 확인해서, 예전 버전이면 Console에 'schema.sql을 다시 실행하세요'를 남김
-- (이 파일을 고칠 때 날짜 숫자를 올리고 js/api.js의 SCHEMA_MIN도 같이 올림)
create or replace function public.schema_version() returns int
language sql immutable as $$ select 20261203 $$;

-- ---------- 아이디 찾기 ----------
-- 이메일 가리기: songha@gmail.com → so****@gmail.com
create or replace function public.mask_email(e text) returns text
language sql immutable set search_path = public as $$
  select case when coalesce(e, '') = '' or position('@' in e) = 0 then null
    else left(split_part(e, '@', 1), case when length(split_part(e, '@', 1)) <= 3 then 1 else 2 end)
      || repeat('*', greatest(length(split_part(e, '@', 1)) - case when length(split_part(e, '@', 1)) <= 3 then 1 else 2 end, 2))
      || '@' || split_part(e, '@', 2) end
$$;

-- 계정 요약: 가린 이메일 · 로그인 방법(email · google · kakao · custom:naver …) · 가입일. 탈퇴한 회원은 null
create or replace function public.account_info(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('email', mask_email(u.email), 'providers', coalesce(u.raw_app_meta_data -> 'providers', '[]'::jsonb),
         'joined', to_char(pr.created_at at time zone 'Asia/Seoul', 'YYYY-MM-DD'))
  from profiles pr join auth.users u on u.id = pr.id
  where pr.id = p_id and not pr.deleted
$$;

-- 아이디 찾기 (앱에서 호출 · 체험용 본인인증): 이름과 휴대폰 번호가 모두 같은 회원
-- 포트원 본인인증을 강제한 서비스(require_identity = 'on')에서는 막고, 본인인증으로만 찾게 함
create or replace function public.find_account(p_name text, p_phone text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if exists (select 1 from app_settings where key = 'require_identity' and value = 'on') then
    raise exception '휴대폰 본인인증으로 찾아 주세요';
  end if;
  if coalesce(trim(p_name), '') = '' or v_phone = '' then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(a) from (select account_info(pp.id) a from profile_private pp
                   where pp.phone = v_phone and pp.real_name = trim(p_name)) x where a is not null), '[]'::jsonb);
end $$;

-- 아이디 찾기 (Edge Function identity-verify 전용 · 포트원 본인인증): 같은 사람(CI·DI 해시) 또는 같은 휴대폰 번호
create or replace function public.find_account_by_identity(p_hash text, p_phone text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(a), '[]'::jsonb) from (
    select account_info(i.id) a from (
      select c.user_id id from identity_checks c where p_hash is not null and c.identity_hash = p_hash
      union
      select pp.id from profile_private pp where coalesce(p_phone, '') <> '' and pp.phone = p_phone
    ) i
  ) x where a is not null
$$;

-- 가입 마무리: 공개 프로필과 비공개 정보를 한 번에 저장 (본인인증 후 호출)
-- 포트원 본인인증을 했으면 이름·생년·성별·휴대폰은 앱이 보낸 값 대신 서버가 확인한 값을 씀
create or replace function public.create_profile(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_id  identity_checks;
begin
  if v_uid is null then raise exception '로그인이 필요해요'; end if;
  if exists (select 1 from profiles where id = v_uid and not deleted) then raise exception '이미 가입을 마쳤어요'; end if;
  select * into v_id from identity_checks where user_id = v_uid;
  if v_id.user_id is null and exists (select 1 from app_settings where key = 'require_identity' and value = 'on') then
    raise exception '휴대폰 본인인증을 먼저 해 주세요';
  end if;
  -- 탈퇴했는데 로그인 계정이 남아 있던 경우: 같은 행을 새 회원 정보로 덮어써서 다시 가입할 수 있게 함
  delete from profile_private where id = v_uid;
  insert into profiles (id, nickname, birth_year, gender, region, exp, pace, drink, menus, dislikes, visited, hue, photo_url, prefs, verified)
  values (
    v_uid, trim(p ->> 'nickname'), coalesce(extract(year from v_id.birth_date)::int, (p ->> 'birth_year')::int), coalesce(v_id.gender, p ->> 'gender'),
    coalesce(p ->> 'region', ''), least(greatest(coalesce((p ->> 'exp')::int, 0), 0), 2), coalesce(p ->> 'pace', '보통'), coalesce(p ->> 'drink', '가볍게'),
    array(select jsonb_array_elements_text(coalesce(p -> 'menus', '[]'::jsonb))), left(coalesce(p ->> 'dislikes', ''), 60),
    array(select x from jsonb_array_elements_text(coalesce(p -> 'visited', '[]'::jsonb)) x where x in ('gwanak', 'bukhan', 'acha')),
    coalesce((p ->> 'hue')::int, 92), p ->> 'photo_url',
    coalesce(p -> 'prefs', '{"approve": true, "cancel": true, "safety": true, "report": true, "marketing": false}'::jsonb),
    true)
  on conflict (id) do update set
    nickname = excluded.nickname, birth_year = excluded.birth_year, gender = excluded.gender, region = excluded.region,
    exp = excluded.exp, pace = excluded.pace, drink = excluded.drink, menus = excluded.menus, dislikes = excluded.dislikes,
    visited = excluded.visited, hue = excluded.hue, photo_url = excluded.photo_url, prefs = excluded.prefs, verified = true,
    score = 70, hikes = 0, praise = '{}'::jsonb, deleted = false, created_at = now();
  insert into profile_private (id, real_name, phone, em_name, em_relation, em_phone)
  values (v_uid, coalesce(v_id.real_name, p ->> 'real_name', ''), coalesce(nullif(v_id.phone, ''), p ->> 'phone', ''), coalesce(p ->> 'em_name', ''),
          coalesce(p ->> 'em_relation', '가족'), coalesce(p ->> 'em_phone', ''));
end $$;

-- 가입할 때 휴대폰 번호가 이미 쓰이는지 확인
create or replace function public.phone_in_use(p_phone text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profile_private
    where phone = p_phone and id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
  )
$$;

-- 회원 탈퇴: 진행 중인 내 번개 취소, 개인정보 삭제, 프로필 익명화, 로그인 계정 삭제
create or replace function public.withdraw() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  m     record;
  r     record;
begin
  if v_uid is null then raise exception '로그인이 필요해요'; end if;
  for m in select id, title from meetups where host_id = v_uid and status = 'open' loop
    update meetups set status = 'cancelled', cancel_reason = '호스트가 탈퇴해서 번개가 취소됐어요.' where id = m.id;
    for r in select user_id from meetup_members where meetup_id = m.id and status in ('ok', 'wait') and user_id <> v_uid loop
      perform notify(r.user_id, 'cancel', '번개 취소', '‘' || m.title || '’ 번개가 호스트 탈퇴로 취소됐어요.', 'home');
    end loop;
  end loop;
  update meetup_members mm set status = 'cancel', updated_at = now()
  from meetups mt
  where mt.id = mm.meetup_id and mm.user_id = v_uid and mt.status = 'open' and mm.status in ('ok', 'wait');
  delete from votes where user_id = v_uid;
  delete from alerts where user_id = v_uid;
  delete from profile_private where id = v_uid;
  delete from identity_checks where user_id = v_uid;
  update profiles
  set deleted = true, nickname = 'x' || left(replace(v_uid::text, '-', ''), 9), photo_url = null,
      menus = '{}', dislikes = '', region = ''
  where id = v_uid;
  begin
    delete from auth.users where id = v_uid;
  exception when others then
    raise notice '로그인 계정은 대시보드 Authentication에서 지워 주세요: %', sqlerrm;
  end;
end $$;

-- 주기 정리: 마감 미달 자동 취소 · 하산 지연 안부 알림 · 무응답 비상연락처 알림 · 지난 번개 완료 처리
-- 앱이 열려 있으면 1분마다 호출합니다. pg_cron을 쓰면 서버에서도 돌릴 수 있어요(README 참고).
create or replace function public.sweep() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  m          record;
  r          record;
  v_cancel   int := 0;
  v_safety   int := 0;
begin
  for m in
    select mt.* from meetups mt
    where mt.status = 'open'
      and now() >= mt.start_at - make_interval(hours => mt.deadline_hours)
      and (select count(*) from meetup_members mm where mm.meetup_id = mt.id and mm.status = 'ok') < mt.min_people
      and coalesce((mt.extras ->> 'autoCancel')::boolean, true)          -- 호스트가 '자동 취소'를 끄면 그대로 진행
    for update of mt skip locked
  loop
    update meetups set status = 'cancelled',
      cancel_reason = format('마감까지 최소 인원(%s명)을 채우지 못해 자동 취소됐어요.', m.min_people)
    where id = m.id;
    for r in select user_id, status from meetup_members where meetup_id = m.id and status in ('ok', 'wait') loop
      if r.status = 'wait' then
        update meetup_members set status = 'no', updated_at = now() where meetup_id = m.id and user_id = r.user_id;
      end if;
      perform notify(r.user_id, 'cancel', '자동 취소', '‘' || m.title || '’ 번개가 최소 인원 미달로 자동 취소됐어요.',
        case when r.user_id = m.host_id then 'manage-' || m.id else 'mine' end);
    end loop;
    perform sys_msg(m.id, format('마감까지 최소 인원(%s명)을 채우지 못해 자동 취소됐어요.', m.min_people), 'alert');
    v_cancel := v_cancel + 1;
  end loop;

  for r in
    select mm.meetup_id, mm.user_id, p.nickname
    from meetup_members mm
      join meetups mt on mt.id = mm.meetup_id
      join profiles p on p.id = mm.user_id
    where mm.status = 'ok' and not mm.no_show and mm.attended_at is not null and mm.descended_at is null
      and mm.safety is null and mt.status = 'open' and mt.started_at is not null
      and now() > mt.started_at + make_interval(mins => mt.duration_min + 30)
  loop
    update meetup_members set safety = 'asked', safety_at = now(), updated_at = now()
    where meetup_id = r.meetup_id and user_id = r.user_id;
    perform notify(r.user_id, 'safety', '안부 알림', '하산 예정 시간이 30분 지났어요. 괜찮으세요?', 'chat-' || r.meetup_id);
    perform sys_msg(r.meetup_id, '하산 예정 시간이 지나 ' || r.nickname || '님께 안부 알림을 보냈어요.', 'alert');
    v_safety := v_safety + 1;
  end loop;

  for r in
    select meetup_id, user_id from meetup_members
    where safety = 'asked' and descended_at is null and safety_at < now() - interval '10 minutes'
  loop
    perform escalate_safety(r.meetup_id, r.user_id, false);
  end loop;

  update meetups set status = 'done' where status = 'open' and start_at < now() - interval '12 hours';
  return jsonb_build_object('cancelled', v_cancel, 'safety', v_safety);
end $$;

-- ---------------------------------------------------------------------
-- 5. 권한 · 행 단위 보안(RLS)
-- ---------------------------------------------------------------------

alter table public.profiles        enable row level security;
alter table public.profile_private enable row level security;
alter table public.meetups         enable row level security;
alter table public.meetup_members  enable row level security;
alter table public.votes           enable row level security;
alter table public.chat_messages   enable row level security;
alter table public.reports         enable row level security;
alter table public.report_helpful  enable row level security;
alter table public.notifications   enable row level security;
alter table public.mileage         enable row level security;
alter table public.reviews         enable row level security;
alter table public.abuse_reports   enable row level security;
alter table public.alerts          enable row level security;
alter table public.identity_checks enable row level security;   -- 정책 없음: 앱에서는 읽지도 쓰지도 못함 (서버 함수만)
alter table public.app_settings    enable row level security;

-- 기본으로 열려 있는 권한을 거두고, 필요한 것만 다시 줌 (점수·마일리지 같은 열은 직접 못 고침)
revoke all on public.profiles, public.profile_private, public.meetups, public.meetup_members, public.votes,
  public.chat_messages, public.reports, public.report_helpful, public.notifications, public.mileage,
  public.reviews, public.abuse_reports, public.alerts, public.identity_checks, public.app_settings from anon, authenticated;

-- 프로필 생성은 create_profile 함수로만 (나이대·성별·점수는 직접 못 고침)
grant select on public.profiles to authenticated;
grant update (nickname, region, exp, pace, drink, menus, dislikes, visited, hue, photo_url, prefs) on public.profiles to authenticated;

grant select on public.profile_private to authenticated;
grant update (em_name, em_relation, em_phone) on public.profile_private to authenticated;

grant select on public.meetups to authenticated;
grant insert (host_id, title, mountain, course, start_at, meet_point, duration_min, level, pace, summit, min_people, max_people,
  cond, join_type, deadline_hours, party, extras) on public.meetups to authenticated;
grant update (title, mountain, course, start_at, meet_point, duration_min, level, pace, summit, min_people, max_people,
  cond, join_type, deadline_hours, party, extras) on public.meetups to authenticated;

grant select on public.meetup_members, public.votes to authenticated;
grant select on public.chat_messages to authenticated;
grant insert (meetup_id, user_id, body) on public.chat_messages to authenticated;
grant select on public.reports to authenticated;
grant insert (user_id, mountain, course, place, t, tags, body, photo_url) on public.reports to authenticated;
grant select, insert, delete on public.report_helpful to authenticated;
grant select on public.notifications to authenticated;
grant update (read) on public.notifications to authenticated;
grant select on public.mileage to authenticated;
grant select, insert, delete on public.alerts to authenticated;
-- reviews · abuse_reports: 앱에서 읽거나 쓰지 않음 (서버 함수만)

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (true);
drop policy if exists profiles_insert on public.profiles;
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() and not deleted) with check (id = auth.uid());

drop policy if exists private_select on public.profile_private;
create policy private_select on public.profile_private for select to authenticated using (id = auth.uid());
drop policy if exists private_insert on public.profile_private;
drop policy if exists private_update on public.profile_private;
create policy private_update on public.profile_private for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists meetups_select on public.meetups;
create policy meetups_select on public.meetups for select to authenticated using (true);
drop policy if exists meetups_insert on public.meetups;
create policy meetups_insert on public.meetups for insert to authenticated
  with check (host_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and not p.deleted));
drop policy if exists meetups_update on public.meetups;
create policy meetups_update on public.meetups for update to authenticated
  using (host_id = auth.uid() and status = 'open') with check (host_id = auth.uid());

drop policy if exists members_select on public.meetup_members;
create policy members_select on public.meetup_members for select to authenticated using (true);
drop policy if exists votes_select on public.votes;
create policy votes_select on public.votes for select to authenticated using (true);

drop policy if exists chat_select on public.chat_messages;
create policy chat_select on public.chat_messages for select to authenticated using (public.is_member(meetup_id));
drop policy if exists chat_insert on public.chat_messages;
create policy chat_insert on public.chat_messages for insert to authenticated
  with check (user_id = auth.uid() and public.is_member(meetup_id));

drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports for select to authenticated using (true);
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated with check (user_id = auth.uid());

drop policy if exists helpful_select on public.report_helpful;
create policy helpful_select on public.report_helpful for select to authenticated using (true);
drop policy if exists helpful_insert on public.report_helpful;
create policy helpful_insert on public.report_helpful for insert to authenticated
  with check (user_id = auth.uid() and not exists (select 1 from public.reports r where r.id = report_id and r.user_id = auth.uid()));
drop policy if exists helpful_delete on public.report_helpful;
create policy helpful_delete on public.report_helpful for delete to authenticated using (user_id = auth.uid());

drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists mileage_select on public.mileage;
create policy mileage_select on public.mileage for select to authenticated using (user_id = auth.uid());

drop policy if exists alerts_select on public.alerts;
create policy alerts_select on public.alerts for select to authenticated using (user_id = auth.uid());
drop policy if exists alerts_insert on public.alerts;
create policy alerts_insert on public.alerts for insert to authenticated with check (user_id = auth.uid());
drop policy if exists alerts_delete on public.alerts;
create policy alerts_delete on public.alerts for delete to authenticated using (user_id = auth.uid());

-- 함수 실행 권한: 내부용은 막고, 앱이 부르는 함수만 로그인 회원에게 허용
revoke all on function public.notify(uuid, text, text, text, text) from public, anon, authenticated;
revoke all on function public.sys_msg(uuid, text, text) from public, anon, authenticated;
revoke all on function public.check_eligible(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.mix_full(uuid, uuid) from public, anon, authenticated;
revoke all on function public.escalate_safety(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.on_profile_insert() from public, anon, authenticated;
revoke all on function public.on_meetup_insert() from public, anon, authenticated;
revoke all on function public.on_report_insert() from public, anon, authenticated;
revoke all on function public.on_helpful_insert() from public, anon, authenticated;
revoke all on function public.on_meetup_update() from public, anon, authenticated;
-- 본인인증 결과 저장 · 본인인증으로 아이디 찾기는 Edge Function(service_role)만
revoke all on function public.record_identity(jsonb) from public, anon, authenticated;
grant execute on function public.record_identity(jsonb) to service_role;
revoke all on function public.find_account_by_identity(text, text) from public, anon, authenticated;
grant execute on function public.find_account_by_identity(text, text) to service_role;
revoke all on function public.account_info(uuid) from public, anon, authenticated;
revoke all on function public.mask_email(text) from public, anon, authenticated;
grant execute on function public.schema_version() to anon, authenticated;
-- 아이디 찾기는 로그인 전에 하므로 anon도 부를 수 있음 (가린 이메일만 돌려줌)
revoke all on function public.find_account(text, text) from public;
grant execute on function public.find_account(text, text) to anon, authenticated;

revoke all on function public.is_member(uuid) from public, anon;
grant execute on function public.is_member(uuid) to authenticated;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.join_meetup(uuid)', 'public.leave_meetup(uuid)', 'public.decide_member(uuid, uuid, boolean)',
    'public.cancel_meetup(uuid)', 'public.cast_vote(uuid, text)', 'public.attend(uuid)', 'public.start_hike(uuid)',
    'public.descend(uuid)', 'public.set_safety(uuid, text)', 'public.pick_food(uuid, text, text)',
    'public.submit_review(uuid, jsonb, jsonb)', 'public.create_profile(jsonb)', 'public.phone_in_use(text)',
    'public.withdraw()', 'public.sweep()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 6. 실시간(Realtime) · 사진 저장소(Storage)
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['chat_messages', 'meetup_members', 'meetups', 'votes', 'reports', 'notifications'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception
      when duplicate_object then null;        -- 이미 추가됨
      when undefined_object then
        raise notice 'supabase_realtime 발행이 없어 실시간 설정을 건너뛰었어요';
        exit;
    end;
  end loop;
end $$;

-- 사진(프로필·제보) 공개 버킷. 각자 자기 폴더(회원 id)에만 올릴 수 있음
do $$
begin
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('photos', 'photos', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do update
    set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

  execute 'drop policy if exists photos_read on storage.objects';
  execute $p$create policy photos_read on storage.objects for select using (bucket_id = 'photos')$p$;
  execute 'drop policy if exists photos_insert_own on storage.objects';
  execute $p$create policy photos_insert_own on storage.objects for insert to authenticated
            with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
  execute 'drop policy if exists photos_delete_own on storage.objects';
  execute $p$create policy photos_delete_own on storage.objects for delete to authenticated
            using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
exception when others then
  raise notice '사진 저장소 설정을 건너뛰었어요(%). 대시보드 Storage에서 photos 공개 버킷을 만들어 주세요.', sqlerrm;
end $$;
