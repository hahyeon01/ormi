-- =====================================================================
--  오르미 · 예시 데이터 (선택)
--  schema.sql을 먼저 실행한 뒤 SQL Editor에서 실행하세요.
--  예시 회원(로그인 계정 없음)·번개·제보·채팅을 만들어서, 처음 연 앱이 비어 보이지 않게 합니다.
--  다시 실행하면 이전 예시 데이터를 지우고 오늘 날짜 기준으로 새로 만듭니다.
--  실제 운영 전에 예시 데이터만 지우려면 아래 [1] 블록만 실행하세요.
-- =====================================================================

-- [1] 예시 데이터 지우기 -------------------------------------------------
do $$
declare
  v_demo uuid[] := array(select id from public.profiles where is_demo);
begin
  delete from public.meetups        where host_id = any (v_demo);
  delete from public.reports        where user_id = any (v_demo);
  delete from public.meetup_members where user_id = any (v_demo);
  delete from public.report_helpful where user_id = any (v_demo);
  delete from public.votes          where user_id = any (v_demo);
  delete from public.chat_messages  where user_id = any (v_demo);
  delete from public.reviews        where from_user = any (v_demo) or to_user = any (v_demo);
  delete from public.abuse_reports  where reporter_id = any (v_demo) or target_id = any (v_demo);
  delete from public.profiles       where id = any (v_demo);
end $$;

-- [2] 예시 데이터 넣기 ---------------------------------------------------
do $$
declare
  v_today date := (now() at time zone 'Asia/Seoul')::date;
  v_dow   int  := extract(dow from v_today)::int;                    -- 0=일요일
  v_sat   date := v_today + ((6 - v_dow + 7) % 7) + case when v_dow = 6 then 7 else 0 end;
  v_sun   date := v_today + ((7 - v_dow) % 7) + case when v_dow = 0 then 7 else 0 end;
  v_eve   date := v_today + case when extract(hour from (now() at time zone 'Asia/Seoul')) >= 17 then 1 else 0 end;
  -- 예시 회원 id
  u1 uuid := 'dddddddd-0000-4000-a000-000000000001';  u2 uuid := 'dddddddd-0000-4000-a000-000000000002';
  u3 uuid := 'dddddddd-0000-4000-a000-000000000003';  u4 uuid := 'dddddddd-0000-4000-a000-000000000004';
  u5 uuid := 'dddddddd-0000-4000-a000-000000000005';  u6 uuid := 'dddddddd-0000-4000-a000-000000000006';
  u8 uuid := 'dddddddd-0000-4000-a000-000000000008';  u9 uuid := 'dddddddd-0000-4000-a000-000000000009';
  u10 uuid := 'dddddddd-0000-4000-a000-000000000010'; u13 uuid := 'dddddddd-0000-4000-a000-000000000013';
  m1 uuid; m2 uuid; m3 uuid; m4 uuid; m5 uuid; m6 uuid;
  r1 uuid; r2 uuid; r8 uuid; r13 uuid;
begin
  insert into public.profiles (id, nickname, birth_year, gender, region, exp, pace, drink, menus, hue, score, hikes, praise, verified, is_demo) values
    (u1,  '노을사냥꾼',   1991, 'M', '서울 광진구', 3, '보통',     '가볍게',    '{치킨·맥주}',   28, 91, 48,  '{"길을 잘 알아요": 21, "안전을 잘 챙겨요": 15, "시간 약속을 잘 지켜요": 12}', true, true),
    (u2,  '관악산다람쥐', 1989, 'M', '서울 관악구', 3, '빠르게',   '즐겨요',    '{파전·막걸리}', 140, 88, 62, '{"길을 잘 알아요": 30, "분위기 메이커예요": 18, "뒤풀이가 즐거웠어요": 11}', true, true),
    (u3,  '숲길산책러',   1997, 'F', '서울 관악구', 1, '느긋하게', '안 마셔요', '{카페·디저트}', 300, 79, 14, '{"페이스를 배려해줘요": 9, "사진을 잘 찍어줘요": 6}', true, true),
    (u4,  '새벽등반',     1993, 'F', '서울 강북구', 2, '보통',     '안 마셔요', '{국밥}',        200, 93, 37, '{"안전을 잘 챙겨요": 17, "시간 약속을 잘 지켜요": 14}', true, true),
    (u5,  '릿지러버',     1985, 'M', '경기 고양시', 3, '빠르게',   '즐겨요',    '{닭백숙}',      50, 87, 120, '{"길을 잘 알아요": 40, "안전을 잘 챙겨요": 22}', true, true),
    (u6,  '주말엔산',     1996, 'F', '서울 성동구', 1, '보통',     '가볍게',    '{국밥,칼국수}', 340, 77, 11, '{"분위기 메이커예요": 5}', true, true),
    (u8,  '우이동토박이', 1982, 'M', '서울 강북구', 3, '보통',     '가볍게',    '{칼국수}',      110, 90, 85, '{"길을 잘 알아요": 33, "페이스를 배려해줘요": 20}', true, true),
    (u9,  '오르락',       1995, 'M', '서울 광진구', 1, '보통',     '즐겨요',    '{파전·막걸리}', 15, 74, 9,   '{"분위기 메이커예요": 6, "뒤풀이가 즐거웠어요": 4}', true, true),
    (u10, '봉우리',       1992, 'F', '경기 구리시', 2, '빠르게',   '가볍게',    '{감자탕}',      260, 84, 26, '{"사진을 잘 찍어줘요": 8, "시간 약속을 잘 지켜요": 7}', true, true),
    (u13, '초록발자국',   1990, 'F', '서울 관악구', 2, '보통',     '가볍게',    '{국밥}',        120, 81, 19, '{"페이스를 배려해줘요": 8, "안전을 잘 챙겨요": 5}', true, true);

  -- 번개 (호스트는 트리거가 참가자로 자동 추가)
  insert into public.meetups (host_id, title, mountain, course, start_at, meet_point, duration_min, level, pace, summit, min_people, max_people, cond, join_type, deadline_hours, party, extras)
  values (u1, '퇴근 후 아차산 야경 번개', 'acha', 'ac-bori', (v_eve + time '19:30') at time zone 'Asia/Seoul', '아차산역 2번 출구', 90, 1, '보통', '정상까지', 3, 8,
          '{"ages": ["20대", "30대", "40대"], "gender": "무관", "minScore": 60, "allowNew": true, "exp": 0}', 'first', 2,
          '{"mode": "fixed", "menu": "치킨·맥주", "candidates": [], "drink": "가볍게 한두 잔", "cost": 15000, "split": "더치페이"}',
          '{"gear": "헤드랜턴, 바람막이", "dog": false, "beginner": true, "intro": "야경 보고 가볍게 치맥해요. 헤드랜턴은 꼭 챙겨 주세요."}')
  returning id into m1;

  insert into public.meetups (host_id, title, mountain, course, start_at, meet_point, duration_min, level, pace, summit, min_people, max_people, cond, join_type, deadline_hours, party, extras)
  values (u2, '토요일 관악산 사당 능선 + 파전', 'gwanak', 'gw-sadang', (v_sat + time '09:00') at time zone 'Asia/Seoul', '사당역 4번 출구', 180, 3, '빠르게', '정상까지', 4, 8,
          '{"ages": ["20대", "30대", "40대"], "gender": "무관", "minScore": 70, "allowNew": false, "exp": 1}', 'approval', 12,
          '{"mode": "fixed", "menu": "파전·막걸리", "candidates": [], "drink": "음주 OK", "cost": 20000, "split": "N빵"}',
          '{"gear": "아이젠, 장갑, 물 1L", "dog": false, "beginner": false, "intro": "하마바위 구간이 있어요. 경력 1년 이상만 받을게요."}')
  returning id into m2;

  insert into public.meetups (host_id, title, mountain, course, start_at, meet_point, duration_min, level, pace, summit, min_people, max_people, cond, join_type, deadline_hours, party, extras)
  values (u3, '초보 환영! 관악산 무장애숲길 산책', 'gwanak', 'gw-park', (v_today + 1 + time '10:00') at time zone 'Asia/Seoul', '관악산역 1번 출구', 60, 1, '느긋하게', '둘레길·산책', 3, 6,
          '{"ages": [], "gender": "무관", "minScore": 0, "allowNew": true, "exp": 0}', 'first', 3,
          '{"mode": "vote", "menu": null, "candidates": ["국밥", "칼국수", "카페·디저트"], "drink": "무알콜", "cost": 12000, "split": "각자 계산"}',
          '{"gear": "운동화면 충분해요", "dog": true, "beginner": true, "intro": "경사가 거의 없는 데크길이에요. 반려견 동반도 괜찮아요."}')
  returning id into m3;

  insert into public.meetups (host_id, title, mountain, course, start_at, meet_point, duration_min, level, pace, summit, min_people, max_people, cond, join_type, deadline_hours, party, extras)
  values (u4, '일요일 북한산 백운대 일출 번개', 'bukhan', 'bh-baekun', (v_sun + time '05:30') at time zone 'Asia/Seoul', '북한산우이역 2번 출구', 160, 2, '보통', '정상까지', 3, 6,
          '{"ages": ["20대", "30대"], "gender": "여성만", "minScore": 75, "allowNew": true, "exp": 1}', 'approval', 12,
          '{"mode": "fixed", "menu": "국밥", "candidates": [], "drink": "무알콜", "cost": 12000, "split": "더치페이"}',
          '{"gear": "헤드랜턴, 아이젠, 핫팩", "dog": false, "beginner": false, "intro": "여성 회원만 모집해요. 해 뜨기 전에 출발해요."}')
  returning id into m4;

  insert into public.meetups (host_id, title, mountain, course, start_at, meet_point, duration_min, level, pace, summit, min_people, max_people, cond, join_type, deadline_hours, party, extras)
  values (u9, '아차산·용마산 종주 + 감자탕', 'acha', 'ac-yongma', (v_sat + time '14:00') at time zone 'Asia/Seoul', '광나루역 1번 출구', 180, 2, '보통', '정상까지', 4, 10,
          '{"ages": ["20대", "30대", "40대"], "gender": "무관", "minScore": 65, "allowNew": true, "exp": 0}', 'first', 6,
          '{"mode": "fixed", "menu": "감자탕", "candidates": [], "drink": "가볍게 한두 잔", "cost": 18000, "split": "더치페이"}',
          '{"gear": "물 1L, 간식", "dog": false, "beginner": true, "intro": "두 산을 이어 걸어요. 해맞이광장에서 한 번 쉬어 가요."}')
  returning id into m5;

  insert into public.meetups (host_id, title, mountain, course, start_at, meet_point, duration_min, level, pace, summit, min_people, max_people, cond, join_type, deadline_hours, party, extras)
  values (u8, '일요일 북한산 둘레길 + 칼국수', 'bukhan', 'bh-dulle', (v_sun + time '10:00') at time zone 'Asia/Seoul', '북한산우이역 2번 출구', 80, 1, '느긋하게', '둘레길·산책', 3, 6,
          '{"ages": [], "gender": "무관", "minScore": 0, "allowNew": true, "exp": 0}', 'first', 3,
          '{"mode": "fixed", "menu": "칼국수", "candidates": [], "drink": "무알콜", "cost": 11000, "split": "더치페이"}',
          '{"gear": "", "dog": false, "beginner": true, "intro": "소나무숲길 걷고 칼국수 먹어요."}')
  returning id into m6;

  insert into public.meetup_members (meetup_id, user_id, status) values
    (m1, u9, 'ok'), (m1, u10, 'ok'), (m1, u6, 'ok'),
    (m2, u5, 'ok'), (m2, u13, 'ok'), (m2, u9, 'ok'),
    (m3, u6, 'ok'),
    (m4, u10, 'ok'), (m4, u13, 'ok'),
    (m5, u1, 'ok'), (m5, u6, 'ok'), (m5, u10, 'ok'),
    (m6, u13, 'ok'), (m6, u4, 'ok')
  on conflict do nothing;

  insert into public.votes (meetup_id, user_id, menu) values (m3, u3, '국밥'), (m3, u6, '카페·디저트');

  insert into public.chat_messages (meetup_id, user_id, body, created_at) values
    (m1, u1, '오늘 야경 좋을 것 같아요. 아차산역 2번 출구에서 만나요!', now() - interval '3 hours'),
    (m1, u9, '헤드랜턴 챙겨 갈게요.', now() - interval '2 hours'),
    (m3, u3, '천천히 걸어요. 뒤풀이 메뉴 투표도 부탁드려요.', now() - interval '5 hours');

  -- 실시간 현장 제보
  insert into public.reports (user_id, mountain, course, place, t, tags, body, photo_url, created_at) values
    (u9,  'gwanak', 'gw-snu',      '연주대 정상',        0.97, '{ice}',            '연주대 바로 아래 계단이 얼어 있어요. 아이젠 없으면 내려올 때 위험해요.', null, now() - interval '9 minutes')
  returning id into r1;
  insert into public.reports (user_id, mountain, course, place, t, tags, body, created_at) values
    (u2,  'gwanak', 'gw-sadang',   '하마바위',           0.45, '{ice,slip}',       '하마바위 그늘진 구간에 살얼음이 있어요. 낙엽 밑이 미끄러워요.', now() - interval '26 minutes')
  returning id into r2;
  insert into public.reports (user_id, mountain, course, place, t, tags, body, created_at) values
    (u13, 'gwanak', 'gw-gwacheon', '연주암',             0.72, '{toilet-closed}',  '연주암 화장실이 동파 점검으로 닫혀 있어요.', now() - interval '52 minutes'),
    (u5,  'gwanak', 'gw-snu',      '연주대 정상',        0.97, '{queue,clear}',    '정상석 인증 줄이 15명 정도예요. 하늘은 아주 맑아요.', now() - interval '75 minutes'),
    (u3,  'gwanak', 'gw-park',     '관악산공원 주차장',  0.02, '{parking-full}',   '관악산공원 주차장 만차예요. 대중교통을 추천해요.', now() - interval '140 minutes');
  insert into public.reports (user_id, mountain, course, place, t, tags, body, created_at) values
    (u5,  'bukhan', 'bh-baekun',   '백운대 정상',        0.97, '{ice,queue}',      '백운대 철난간 구간 결빙 + 정상 대기 20분 정도예요.', now() - interval '18 minutes')
  returning id into r8;
  insert into public.reports (user_id, mountain, course, place, t, tags, body, created_at) values
    (u8,  'bukhan', 'bh-baekun',   '도선사 주차장',      0.32, '{parking-full}',   '도선사 주차장 만차예요. 우이역에서 걸어오세요.', now() - interval '64 minutes'),
    (u4,  'bukhan', 'bh-baekun',   '백운대피소',         0.76, '{toilet-ok}',      '백운대피소 화장실 이용 가능해요.', now() - interval '95 minutes'),
    (u10, 'bukhan', 'bh-sumeun',   '숨은벽 능선',        0.6,  '{fog}',            '숨은벽 쪽은 완전 곰탕이에요. 조망은 기대하지 마세요.', now() - interval '200 minutes');
  insert into public.reports (user_id, mountain, course, place, t, tags, body, created_at) values
    (u1,  'acha',   'ac-sunrise',  '해맞이광장',         0.95, '{clear}',          '해맞이광장 조망 최고예요. 롯데타워까지 선명해요.', now() - interval '14 minutes')
  returning id into r13;
  insert into public.reports (user_id, mountain, course, place, t, tags, body, created_at) values
    (u10, 'acha',   'ac-bori',     '아차산성',           0.3,  '{slip,mud}',       '보루 능선 흙길이 얼었다 녹아서 미끄러워요.', now() - interval '48 minutes'),
    (u9,  'acha',   'ac-yongma',   '용마산 정상',        0.72, '{ice}',            '용마산 정상 계단 북사면에 결빙이 있어요.', now() - interval '33 minutes');

  insert into public.report_helpful (report_id, user_id) values
    (r1, u2), (r1, u3), (r1, u4), (r1, u5), (r1, u6), (r1, u8), (r1, u10), (r1, u13),
    (r2, u1), (r2, u4), (r2, u9),
    (r8, u1), (r8, u2), (r8, u4), (r8, u9),
    (r13, u3), (r13, u6), (r13, u10);
end $$;
