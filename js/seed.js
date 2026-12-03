/* 오르미 — 예시 데이터 (현재 시각 기준으로 생성). 모든 회원·상호·제보는 가상의 예시입니다. */
'use strict';

function createSeed() {
  const now = Date.now();
  const users = {};
  const U = (id, nickname, birthYear, gender, region, exp, pace, drink, menus, dislikes, score, hikes, hue, praise) => {
    users[id] = { id, nickname, birthYear, gender, region, exp, pace, drink, menus, dislikes, score, hikes, hue, praise: praise || {}, bad: {}, verified: true, photo: null };
  };
  U('me', '산들바람', 1994, 'F', '서울 동작구', 1, '보통', '가볍게', ['파전·막걸리', '국밥'], '오이', 82, 9, 92,
    { '시간 약속을 잘 지켜요': 7, '페이스를 배려해줘요': 5, '분위기 메이커예요': 4, '길을 잘 알아요': 2, '사진을 잘 찍어줘요': 1 });
  Object.assign(users.me, {
    phone: '01012345678', name: '김오름', visited: ['gwanak', 'acha'],
    emergency: { name: '박지현', relation: '가족', phone: '010-9876-5432' },
    log: [
      { m: 'acha', title: '아차산 보루 능선 저녁 번개', at: slot(-6, 19) }, { m: 'gwanak', title: '관악산 과천향교 코스', at: slot(-13, 9) },
      { m: 'gwanak', title: '관악산 사당 능선 번개', at: slot(-27, 9) }, { m: 'bukhan', title: '북한산 백운대 번개', at: slot(-41, 8) },
      { m: 'acha', title: '아차산 해맞이 번개', at: slot(-48, 6) }, { m: 'gwanak', title: '관악산 무장애숲길 산책', at: slot(-62, 10) },
      { m: 'bukhan', title: '북한산 둘레길 번개', at: slot(-76, 13) }, { m: 'acha', title: '아차산·용마산 종주', at: slot(-90, 14) },
      { m: 'gwanak', title: '관악산 공학관 코스', at: slot(-104, 10) }
    ]
  });
  U('u1', '노을사냥꾼', 1991, 'M', '서울 광진구', 2, '보통', '가볍게', ['치킨·맥주'], '', 91, 48, 28, { '길을 잘 알아요': 21, '안전을 잘 챙겨요': 15, '시간 약속을 잘 지켜요': 12 });
  U('u2', '관악산다람쥐', 1989, 'M', '서울 관악구', 2, '빠르게', '즐겨요', ['파전·막걸리'], '', 88, 62, 140, { '길을 잘 알아요': 30, '분위기 메이커예요': 18, '뒤풀이가 즐거웠어요': 11 });
  U('u3', '숲길산책러', 1997, 'F', '서울 관악구', 1, '느긋하게', '안 마셔요', ['카페·디저트'], '', 79, 14, 300, { '페이스를 배려해줘요': 9, '사진을 잘 찍어줘요': 6 });
  U('u4', '새벽등반', 1993, 'F', '서울 강북구', 2, '보통', '안 마셔요', ['국밥'], '', 93, 37, 200, { '안전을 잘 챙겨요': 17, '시간 약속을 잘 지켜요': 14 });
  U('u5', '릿지러버', 1985, 'M', '경기 고양시', 2, '빠르게', '즐겨요', ['닭백숙'], '', 87, 120, 50, { '길을 잘 알아요': 40, '안전을 잘 챙겨요': 22 });
  U('u6', '주말엔산', 1996, 'F', '서울 성동구', 1, '보통', '가볍게', ['국밥', '칼국수'], '', 77, 11, 340, { '분위기 메이커예요': 5 });
  U('u7', '등산초보J', 1999, 'M', '서울 동작구', 0, '느긋하게', '가볍게', ['고기'], '', 70, 1, 170, {});
  U('u8', '우이동토박이', 1982, 'M', '서울 강북구', 2, '보통', '가볍게', ['칼국수'], '', 90, 85, 110, { '길을 잘 알아요': 33, '페이스를 배려해줘요': 20 });
  U('u9', '오르락', 1995, 'M', '서울 광진구', 1, '보통', '즐겨요', ['파전·막걸리'], '', 74, 9, 15, { '분위기 메이커예요': 6, '뒤풀이가 즐거웠어요': 4 });
  U('u10', '봉우리', 1992, 'F', '경기 구리시', 2, '빠르게', '가볍게', ['감자탕'], '', 84, 26, 260, { '사진을 잘 찍어줘요': 8, '시간 약속을 잘 지켜요': 7 });
  U('u11', '바람숲', 1979, 'M', '경기 과천시', 2, '느긋하게', '즐겨요', ['고기'], '', 86, 70, 75, { '안전을 잘 챙겨요': 18 });
  U('u12', '하이킹고양이', 1998, 'F', '서울 은평구', 0, '느긋하게', '안 마셔요', ['카페·디저트'], '', 70, 2, 320, {});
  U('u13', '초록발자국', 1990, 'F', '서울 관악구', 2, '보통', '가볍게', ['국밥'], '', 81, 19, 120, { '페이스를 배려해줘요': 8, '안전을 잘 챙겨요': 5 });
  U('u14', '산타는개발자', 1994, 'M', '서울 동작구', 1, '보통', '가볍게', ['치킨·맥주'], '', 58, 6, 230, { '사진을 잘 찍어줘요': 2 });

  const mem = (u, s = 'ok', at = now - 3 * DAY) => ({ u, s, at });
  const M = o => ({
    id: o.id, title: o.title, m: o.m, course: o.course, start: o.start, meet: o.meet,
    level: o.level ?? COURSE[o.course].level, pace: o.pace || '보통', summit: o.summit || '정상까지',
    min: o.min || 3, max: o.max || 6,
    cond: Object.assign({ ages: [], gender: '무관', mix: 'any', minScore: 0, allowNew: true, exp: 0, noShowBan: false }, o.cond),
    join: o.join || 'first', deadlineH: o.deadlineH ?? 3,
    party: Object.assign({ mode: 'fixed', menu: '파전·막걸리', candidates: [], votes: {}, drink: '가볍게 한두 잔', cost: 15000, split: 'N빵', attend: 'optional' }, o.party),
    extras: Object.assign({ gear: '', dog: false, beginner: false, intro: '', photo: 'ask', autoCancel: true }, o.extras),
    host: o.host, members: o.members, status: o.status || 'open', cancelReason: o.cancelReason || '',
    chat: o.chat || [], day: { att: {}, started: false, descended: false, overdue: false, safety: null, noShow: [], food: null, startedAt: null },
    reviewed: o.reviewed || false, createdAt: now - 3 * DAY
  });

  const sat = daysUntil(6), sun = daysUntil(0);
  const eve = kst(now).h >= 17 ? 1 : 0;
  const t0 = Math.ceil((now + 70 * MIN) / (30 * MIN)) * 30 * MIN;

  const meetups = [
    M({ id: 'm1', title: '퇴근 후 아차산 야경 번개', m: 'acha', course: 'ac-bori', start: slot(eve, 19, 30), meet: '아차산역 2번 출구', min: 3, max: 8,
      cond: { ages: ['20대', '30대'], minScore: 60 }, join: 'first', deadlineH: 2,
      party: { mode: 'fixed', menu: '치킨·맥주', drink: '가볍게 한두 잔', cost: 15000 },
      extras: { gear: '헤드랜턴, 바람막이', beginner: true, intro: '야경 보고 가볍게 치맥해요. 헤드랜턴은 꼭 챙겨 주세요.' },
      host: 'u1', members: [mem('u1'), mem('u9'), mem('u10'), mem('u6')] }),
    M({ id: 'm2', title: '토요일 관악산 사당 능선 + 파전', m: 'gwanak', course: 'gw-sadang', start: slot(sat, 9), meet: '사당역 4번 출구', pace: '빠르게', min: 4, max: 8,
      cond: { ages: ['20대', '30대', '40대'], minScore: 70, allowNew: false, exp: 1 }, join: 'approval', deadlineH: 12,
      party: { mode: 'fixed', menu: '파전·막걸리', drink: '음주 OK', cost: 20000, split: 'N빵' },
      extras: { gear: '아이젠, 장갑, 물 1L', intro: '하마바위 구간이 있어요. 경력 1년 이상만 받을게요.' },
      host: 'u2', members: [mem('u2'), mem('u5'), mem('u13'), mem('u11'), mem('u9')] }),
    M({ id: 'm3', title: '초보 환영! 관악산 무장애숲길 산책', m: 'gwanak', course: 'gw-park', start: slot(1, 10), meet: '관악산역 1번 출구', pace: '느긋하게', summit: '둘레길·산책', min: 3, max: 6,
      join: 'first', deadlineH: 3,
      party: { mode: 'vote', candidates: ['국밥', '칼국수', '카페·디저트'], votes: { '국밥': ['u3'], '카페·디저트': ['u12'] }, drink: '무알콜', cost: 12000, split: '각자 계산' },
      extras: { gear: '운동화면 충분해요', beginner: true, dog: true, intro: '경사가 거의 없는 데크길이에요. 반려견 동반도 괜찮아요.' },
      host: 'u3', members: [mem('u3'), mem('u12'), mem('u7')] }),
    M({ id: 'm4', title: '일요일 북한산 백운대 일출 번개', m: 'bukhan', course: 'bh-baekun', start: slot(sun, 5, 30), meet: '북한산우이역 2번 출구', min: 3, max: 6,
      cond: { ages: ['20대', '30대'], gender: '여성만', minScore: 75, exp: 1 }, join: 'approval', deadlineH: 12,
      party: { mode: 'fixed', menu: '국밥', drink: '무알콜', cost: 12000 },
      extras: { gear: '헤드랜턴, 아이젠, 핫팩', intro: '여성 회원만 모집해요. 해 뜨기 전에 출발해요.' },
      host: 'u4', members: [mem('u4'), mem('u10'), mem('me', 'ok', now - 2 * HOUR)] }),
    M({ id: 'm5', title: '북한산 숨은벽 능선 (경력자)', m: 'bukhan', course: 'bh-sumeun', start: slot(sat, 8), meet: '구파발역 1번 출구', pace: '빠르게', min: 3, max: 6,
      cond: { ages: ['30대', '40대'], minScore: 85, allowNew: false, exp: 2 }, join: 'approval', deadlineH: 24,
      party: { mode: 'fixed', menu: '닭백숙', drink: '음주 OK', cost: 25000, split: 'N빵' },
      extras: { gear: '장갑 필수, 릿지화 권장', intro: '암릉 구간이 길어요. 경력 3년 이상만 받을게요.' },
      host: 'u5', members: [mem('u5'), mem('u8'), mem('u11')] }),
    M({ id: 'm6', title: '40·50대 모여라, 관악산 과천 코스', m: 'gwanak', course: 'gw-gwacheon', start: slot(sun, 9, 30), meet: '과천역 7번 출구', pace: '느긋하게', min: 3, max: 8,
      cond: { ages: ['40대', '50대+'] }, join: 'first',
      party: { mode: 'fixed', menu: '고기', drink: '음주 OK', cost: 25000 },
      extras: { intro: '천천히 걷고 맛있게 먹어요.' }, host: 'u11', members: [mem('u11'), mem('u8'), mem('u5')] }),
    M({ id: 'm7', title: '아차산·용마산 종주 + 감자탕', m: 'acha', course: 'ac-yongma', start: slot(sat, 14), meet: '광나루역 1번 출구', min: 4, max: 10,
      cond: { ages: ['20대', '30대', '40대'], minScore: 65 }, join: 'first', deadlineH: 6,
      party: { mode: 'fixed', menu: '감자탕', drink: '가볍게 한두 잔', cost: 18000 },
      extras: { gear: '물 1L, 간식', beginner: true, intro: '두 산을 이어 걸어요. 해맞이광장에서 한 번 쉬어 가요.' },
      host: 'u9', members: [mem('u9'), mem('u1'), mem('u6'), mem('u14'), mem('u10')] }),
    M({ id: 'm8', title: '북한산 둘레길 조용히 걷기', m: 'bukhan', course: 'bh-dulle', start: slot(sun, 13), meet: '북한산우이역 2번 출구', pace: '느긋하게', summit: '둘레길·산책', min: 3, max: 6,
      cond: { minScore: 90, allowNew: false }, join: 'approval',
      party: { mode: 'fixed', menu: '칼국수', drink: '무알콜', cost: 11000, split: '각자 계산' },
      extras: { intro: '대화보다 걷기에 집중하는 번개예요. 매너 점수 90점 이상만 받아요.' }, host: 'u8', members: [mem('u8'), mem('u4'), mem('u1')] }),
    M({ id: 'm9', title: '오늘 관악산 공학관 코스 번개', m: 'gwanak', course: 'gw-snu', start: t0, meet: '서울대입구역 3번 출구', min: 3, max: 6,
      cond: { ages: ['20대', '30대'], minScore: 60 }, join: 'first', deadlineH: 1,
      party: { mode: 'vote', candidates: ['파전·막걸리', '국밥', '치킨·맥주'], votes: { '파전·막걸리': ['u9'], '국밥': ['u13', 'u6'] }, drink: '가볍게 한두 잔', cost: 15000 },
      extras: { gear: '아이젠, 장갑, 따뜻한 물', beginner: true, intro: '연주대 찍고 원점 회귀해요.' },
      host: 'u13', members: [mem('u13'), mem('u9'), mem('u6'), mem('me', 'ok', now - DAY), mem('u12')],
      chat: [
        { id: 'c1', u: null, text: '번개 채팅방이 열렸어요. 참가가 확정된 분만 들어올 수 있어요.', at: now - 26 * HOUR },
        { id: 'c2', u: 'u13', text: '안녕하세요! 오늘은 공학관 코스로 연주대 찍고 원점 회귀해요. 서울대입구역 3번 출구에서 만나서 같이 버스 타요.', at: now - 25 * HOUR },
        { id: 'c3', u: 'u9', text: '정상 쪽에 결빙 제보가 올라왔던데 아이젠 챙기면 될까요?', at: now - 3 * HOUR },
        { id: 'c4', u: 'u13', text: '네! 아이젠이랑 장갑 꼭 챙겨 주세요. 뒤풀이 메뉴 투표도 부탁드려요.', at: now - 170 * MIN },
        { id: 'c5', u: 'u6', text: '국밥 한 표요. 오늘 춥대요.', at: now - 40 * MIN }
      ] }),
    M({ id: 'm10', title: '토요일 아차산 해맞이 + 카페', m: 'acha', course: 'ac-sunrise', start: slot(sat, 6, 30), meet: '아차산역 2번 출구', pace: '느긋하게', min: 3, max: 6,
      cond: { ages: ['20대', '30대'] }, join: 'approval', deadlineH: 10,
      party: { mode: 'fixed', menu: '카페·디저트', drink: '무알콜', cost: 8000, split: '각자 계산' },
      extras: { gear: '헤드랜턴, 핫팩', beginner: true, intro: '해 뜨는 것 보고 따뜻한 커피 마셔요.' },
      host: 'me', members: [mem('me'), mem('u3'), mem('u13'), mem('u7', 'wait', now - 40 * MIN), mem('u6', 'wait', now - 15 * MIN)] }),
    M({ id: 'm11', title: '일요일 북한산 둘레길 + 칼국수', m: 'bukhan', course: 'bh-dulle', start: slot(sun, 10), meet: '북한산우이역 2번 출구', pace: '느긋하게', summit: '둘레길·산책', min: 3, max: 6,
      cond: { ages: ['20대', '30대', '40대'] }, join: 'approval',
      party: { mode: 'fixed', menu: '칼국수', drink: '무알콜', cost: 11000 },
      extras: { beginner: true, intro: '소나무숲길 걷고 칼국수 먹어요.' },
      host: 'u8', members: [mem('u8'), mem('u13'), mem('u4'), mem('me', 'wait', now - 30 * MIN)] }),
    M({ id: 'm12', title: '아차산 보루 능선 저녁 번개', m: 'acha', course: 'ac-bori', start: slot(-6, 19), meet: '아차산역 2번 출구', min: 3, max: 6,
      join: 'first', party: { mode: 'fixed', menu: '파전·막걸리', cost: 15000 },
      host: 'u1', members: [mem('u1'), mem('me'), mem('u10'), mem('u9')], status: 'done' }),
    M({ id: 'm13', title: '관악산 과천향교 코스', m: 'gwanak', course: 'gw-gwacheon', start: slot(-13, 9), meet: '과천역 7번 출구',
      join: 'first', party: { mode: 'fixed', menu: '칼국수', drink: '무알콜', cost: 11000 },
      host: 'u11', members: [mem('u11'), mem('me'), mem('u13')], status: 'done', reviewed: true }),
    M({ id: 'm14', title: '평일 저녁 북한산 둘레길', m: 'bukhan', course: 'bh-dulle', start: slot(1, 19), meet: '북한산우이역 2번 출구', min: 3, max: 6, deadlineH: 30,
      join: 'first', party: { mode: 'fixed', menu: '칼국수', drink: '무알콜', cost: 11000 },
      host: 'u8', members: [mem('u8'), mem('me')], status: 'cancelled', cancelReason: '마감까지 최소 인원(3명)을 채우지 못해 자동 취소됐어요.' })
  ];

  const winter = isWinter();
  const R = (id, course, t, u, tags, text, place, ago, helpful, photo, alt) => {
    const c = COURSE[course];
    let tg = tags, tx = text, ph = photo;
    if (!winter && tags.includes('ice')) { tg = tags.map(x => x === 'ice' ? 'mud' : x); tx = alt || '비 온 뒤라 흙길이 질척해요. 스패츠 있으면 좋아요.'; ph = photo ? 'mud' : null; }
    const helpers = Object.keys(users).filter(x => x !== 'me').slice(0, Math.min(helpful, 13));
    return { id, m: c.m, course, t, u, tags: tg, text: tx, place, at: now - ago * MIN, helpful: helpers, extra: Math.max(0, helpful - helpers.length), photo: ph };
  };
  const reports = [
    R('r1', 'gw-snu', 0.92, 'u9', ['ice'], '연주대 바로 아래 계단이 얼어 있어요. 아이젠 없으면 내려올 때 위험해요.', '연주대 정상', 9, 14, 'ice'),
    R('r2', 'gw-sadang', 0.45, 'u2', ['ice', 'slip'], '하마바위 그늘진 구간에 살얼음이 있어요. 낙엽 밑이 미끄러워요.', '하마바위', 26, 8, 'ice', '하마바위 구간 낙엽이 젖어서 미끄러워요.'),
    R('r3', 'gw-snu', 0.86, 'u13', ['toilet-closed'], '연주암 화장실이 동파 점검으로 닫혀 있어요. 공학관에서 미리 들르세요.', '연주암', 52, 11, null),
    R('r4', 'gw-snu', 0.98, 'u5', ['queue', 'clear'], '정상석 인증 줄이 15명 정도예요. 하늘은 아주 맑아요.', '연주대 정상', 75, 6, 'clear'),
    R('r5', 'gw-park', 0.02, 'u3', ['parking-full'], '관악산공원 주차장 만차예요. 대중교통을 추천해요.', '관악산공원 주차장', 140, 4, 'parking'),
    R('r6', 'gw-sadang', 0.1, 'u11', ['mud'], '관음사 들머리 쪽은 녹아서 질척해요.', '관음사 들머리', 260, 2, 'mud'),
    R('r7', 'gw-gwacheon', 0.03, 'me', ['toilet-ok'], '과천향교 화장실 깨끗하게 운영 중이에요.', '과천향교', 320, 3, null),
    R('r8', 'bh-baekun', 0.97, 'u5', ['ice', 'queue'], '백운대 철난간 구간 결빙 + 정상 대기 20분 정도예요.', '백운대 정상', 18, 12, 'ice', '백운대 정상 대기 20분 정도예요. 바위가 젖어 있어요.'),
    R('r9', 'bh-baekun', 0.32, 'u8', ['parking-full'], '도선사 주차장 만차예요. 우이역에서 걸어오세요.', '도선사 주차장', 64, 7, 'parking'),
    R('r10', 'bh-baekun', 0.76, 'u4', ['toilet-ok'], '백운대피소 화장실 이용 가능해요.', '백운대피소', 95, 5, null),
    R('r11', 'bh-sumeun', 0.6, 'u10', ['fog'], '숨은벽 쪽은 완전 곰탕이에요. 조망은 기대하지 마세요.', '숨은벽 능선', 200, 3, 'fog'),
    R('r12', 'bh-dulle', 0.5, 'me', ['slip'], '소나무숲길에 낙엽이 많이 쌓여서 미끄러워요.', '우이동 솔밭공원', 400, 9, null),
    R('r13', 'ac-sunrise', 0.95, 'u1', ['clear'], '해맞이광장 조망 최고예요. 롯데타워까지 선명해요.', '해맞이광장', 14, 9, 'clear'),
    R('r14', 'ac-bori', 0.6, 'u10', ['slip', 'mud'], '보루 능선 흙길이 얼었다 녹아서 미끄러워요.', '아차산성', 48, 4, 'mud'),
    R('r15', 'ac-bori', 0.02, 'u14', ['parking-full'], '생태공원 주차장 만차예요. 아차산역에서 걸어오는 게 더 빨라요.', '생태공원 주차장', 110, 2, 'parking'),
    R('r16', 'ac-yongma', 0.7, 'u9', ['ice'], '용마산 정상 계단 북사면에 결빙이 있어요.', '용마산 정상', 33, 6, 'ice', '용마산 정상 계단이 젖어서 미끄러워요.'),
    R('r17', 'ac-sunrise', 0.95, 'me', ['queue'], '해맞이광장 일출 인파가 많아요. 6시 전에 도착하는 걸 추천해요.', '해맞이광장', 3 * 24 * 60, 10, 'queue')
  ];

  const notes = {
    me: [
      { id: 'n1', type: 'report', title: '내 산행 코스 새 제보', body: '오늘 참가하는 관악산 공학관 코스에 ‘아이젠 필수’ 제보가 올라왔어요.', at: now - 9 * MIN, read: false, link: 'reports-gwanak' },
      { id: 'n2', type: 'approve', title: '참가 승인', body: '새벽등반님이 ‘일요일 북한산 백운대 일출 번개’ 참가를 승인했어요.', at: now - 2 * HOUR, read: false, link: 'meetup-m4' },
      { id: 'n3', type: 'cancel', title: '자동 취소', body: '‘평일 저녁 북한산 둘레길’이 마감까지 최소 인원(3명)을 채우지 못해 자동 취소됐어요.', at: now - 5 * HOUR, read: true, link: 'mine' },
      { id: 'n4', type: 'system', title: '마일리지 적립', body: '아차산 해맞이광장 제보가 도움돼요 10개를 받아 100P가 적립됐어요.', at: now - 2 * DAY, read: true, link: 'mileage' }
    ]
  };
  const miles = {
    me: [
      { id: 'p1', at: now - 320 * MIN, amt: 50, label: '제보 · 관악산 과천향교' },
      { id: 'p2', at: now - 400 * MIN, amt: 50, label: '제보 · 북한산 우이동 솔밭공원' },
      { id: 'p3', at: now - 2 * DAY, amt: 100, label: '도움돼요 10개 달성 보너스' },
      { id: 'p4', at: now - 3 * DAY, amt: 80, label: '제보 · 아차산 해맞이광장 (사진 포함)' },
      { id: 'p5', at: now - 13 * DAY, amt: 20, label: '산행 후 평가 작성' },
      { id: 'p6', at: now - 20 * DAY, amt: 80, label: '제보 · 관악산 깔딱고개 (사진 포함)' },
      { id: 'p7', at: now - 27 * DAY, amt: 50, label: '제보 · 관악산 하마바위' },
      { id: 'p8', at: now - 27 * DAY - HOUR, amt: 20, label: '산행 후 평가 작성' },
      { id: 'p9', at: now - 41 * DAY, amt: 80, label: '제보 · 북한산 하루재 (사진 포함)' },
      { id: 'p10', at: now - 48 * DAY, amt: 100, label: '도움돼요 10개 달성 보너스' },
      { id: 'p11', at: now - 62 * DAY, amt: 50, label: '제보 · 관악산공원 주차장' }
    ]
  };

  return {
    v: 1, savedAt: now, session: null, users, meetups, reports, notes, miles,
    social: { kakao: 'me' }, demo: false,
    alerts: [],
    prefs: { me: { approve: true, cancel: true, safety: true, report: true, marketing: false } }
  };
}
