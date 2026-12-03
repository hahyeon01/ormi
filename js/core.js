/* 오르미 — 공통 유틸 · 상수 · 시간/날씨 계산 */
'use strict';

/* ---------- 유틸 ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const won = n => `${Number(n).toLocaleString('ko-KR')}원`;
const num = n => Number(n).toLocaleString('ko-KR');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const newId = p => `${p}${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 6)}`;
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0 || 1; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- 시간 (모두 한국 표준시 기준) ---------- */
const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const _fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', weekday: 'short', hourCycle: 'h23' });
const _wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
function kst(ts) { const p = {}; for (const x of _fmt.formatToParts(new Date(ts))) p[x.type] = x.value; return { y: +p.year, m: +p.month, d: +p.day, h: (+p.hour) % 24, mi: +p.minute, wd: _wd[p.weekday] }; }
const kstTs = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);
function dayStart(ts) { const k = kst(ts); return kstTs(k.y, k.m, k.d); }
const dayDiff = (ts, now = Date.now()) => Math.round((dayStart(ts) - dayStart(now)) / DAY);
const hm = ts => { const k = kst(ts); return `${pad(k.h)}:${pad(k.mi)}`; };
function dayLabel(ts) {
  const dd = dayDiff(ts), k = kst(ts);
  if (dd === 0) return '오늘'; if (dd === 1) return '내일'; if (dd === 2) return '모레'; if (dd === -1) return '어제';
  if (dd > 0 && dd < 7) return `${WD[k.wd]}요일`;
  return `${k.m}월 ${k.d}일`;
}
const whenShort = ts => `${dayLabel(ts)} ${hm(ts)}`;
function dateFull(ts) { const k = kst(ts); return `${k.m}월 ${k.d}일 (${WD[k.wd]}) ${pad(k.h)}:${pad(k.mi)}`; }
function dateOnly(ts) { const k = kst(ts); return `${k.m}월 ${k.d}일 (${WD[k.wd]})`; }
function isoDate(ts) { const k = kst(ts); return `${k.y}-${pad(k.m)}-${pad(k.d)}`; }
function fromInputs(dateStr, timeStr) { const [y, m, d] = dateStr.split('-').map(Number); const [h, mi] = (timeStr || '09:00').split(':').map(Number); return kstTs(y, m, d, h, mi); }
function rel(ts, now = Date.now()) {
  const d = now - ts, a = Math.abs(d), f = d < 0 ? '후' : '전';
  if (a < MIN) return d < 0 ? '곧' : '방금';
  if (a < HOUR) return `${Math.round(a / MIN)}분 ${f}`;
  if (a < DAY) return `${Math.floor(a / HOUR)}시간 ${f}`;
  return `${Math.floor(a / DAY)}일 ${f}`;
}
function durLabel(min) { const h = Math.floor(min / 60), m = min % 60; return h ? `${h}시간${m ? ` ${m}분` : ''}` : `${m}분`; }
function slot(dayOffset, h, mi = 0) { const k = kst(Date.now()); return kstTs(k.y, k.m, k.d + dayOffset, h, mi); }
function daysUntil(wd) { const k = kst(Date.now()); const d = (wd - k.wd + 7) % 7; return d === 0 ? 7 : d; }
function isThisWeekend(ts) {
  const dd = dayDiff(ts); if (dd < 0) return false;
  const today = kst(Date.now()).wd; const toSun = (7 - today) % 7;
  return dd <= toSun && [0, 6].includes(kst(ts).wd);
}

/* ---------- 일출·일몰 (SunCalc 알고리즘, 서울 기준) ---------- */
function sunTimes(ts, lat = 37.5665, lng = 126.978) {
  const rad = Math.PI / 180, J1970 = 2440588, J2000 = 2451545;
  const k = kst(ts); const noon = kstTs(k.y, k.m, k.d, 12);
  const d = noon / DAY - 0.5 + J1970 - J2000;
  const lw = rad * -lng, phi = rad * lat;
  const n = Math.round(d - 0.0009 - lw / (2 * Math.PI));
  const ds = 0.0009 + lw / (2 * Math.PI) + n;
  const M = rad * (357.5291 + 0.98560028 * ds);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + rad * 102.9372 + Math.PI;
  const dec = Math.asin(Math.sin(rad * 23.4397) * Math.sin(L));
  const Jnoon = J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const w = Math.acos((Math.sin(rad * -0.833) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));
  const a = 0.0009 + (w + lw) / (2 * Math.PI) + n;
  const Jset = J2000 + a + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const Jrise = Jnoon - (Jset - Jnoon);
  const toTs = j => (j + 0.5 - J1970) * DAY;
  return { rise: toTs(Jrise), set: toTs(Jset) };
}

/* ---------- 산 · 코스 ---------- */
const MOUNTAINS = [
  { id: 'gwanak', name: '관악산', height: 632, peak: '연주대', lat: 37.4453, lng: 126.9642, foot: 100, area: '서울 관악구 · 경기 과천시', stations: '사당역 · 관악산역 · 과천역', desc: '도심에서 가까운 바위산. 연주대 정상부 암릉 구간이 있어요.' },
  { id: 'bukhan', name: '북한산', height: 836, peak: '백운대', lat: 37.6586, lng: 126.9780, foot: 100, area: '서울 강북·은평구 · 경기 고양시', stations: '북한산우이역 · 구파발역', desc: '서울에서 가장 높은 산. 백운대 정상부는 철난간을 잡고 오르는 바위 구간이에요.' },
  { id: 'acha', name: '아차산', height: 296, peak: '아차산 정상', lat: 37.5711, lng: 127.1044, foot: 50, area: '서울 광진구 · 경기 구리시', stations: '아차산역 · 광나루역', desc: '낮고 완만해서 입문자와 퇴근 후 야간 산행에 좋아요. 해맞이 명소예요.' }
];
const MOUNTAIN = Object.fromEntries(MOUNTAINS.map(m => [m.id, m]));
const LEVELS = ['', '쉬움', '보통', '어려움'];

/* shape: up(들머리→정상) · loop(순환) · traverse(능선 종주) · walk(둘레길)
   pois.t = 코스 위 위치(0=들머리, 1=날머리) · danger = [시작 t, 끝 t, 이름] */
const COURSES = [
  { id: 'gw-park', m: 'gwanak', name: '관악산공원 무장애숲길', short: '무장애숲길', from: '관악산공원 입구', to: '관악산공원 입구', station: '관악산역 1번 출구', dist: 2.1, min: 60, level: 1, shape: 'loop', base: 70, top: 160,
    pois: [{ t: 0.02, type: 'toilet', label: '공원 입구 화장실' }, { t: 0.3, type: 'shelter', label: '숲속 쉼터' }, { t: 0.52, type: 'water', label: '약수터' }, { t: 0.78, type: 'toilet', label: '호수공원 화장실' }], danger: [] },
  { id: 'gw-snu', m: 'gwanak', name: '서울대 공학관 · 연주대 최단 코스', short: '공학관 코스', from: '서울대 공학관', to: '연주대 정상', station: '서울대입구역 3번 출구 → 버스', dist: 2.6, min: 100, level: 2, shape: 'up', base: 280, top: 632,
    pois: [{ t: 0.02, type: 'toilet', label: '공학관 화장실' }, { t: 0.45, type: 'shelter', label: '깔딱고개 쉼터' }, { t: 0.86, type: 'toilet', label: '연주암 화장실' }], danger: [[0.78, 0.97, '연주대 암릉']] },
  { id: 'gw-sadang', m: 'gwanak', name: '사당 능선 코스', short: '사당 능선', from: '관음사 들머리', to: '연주대 정상', station: '사당역 4번 출구', dist: 4.8, min: 180, level: 3, shape: 'up', base: 70, top: 632,
    pois: [{ t: 0.04, type: 'toilet', label: '관음사 입구 화장실' }, { t: 0.24, type: 'water', label: '관음사 약수터' }, { t: 0.58, type: 'shelter', label: '마당바위 쉼터' }, { t: 0.9, type: 'toilet', label: '연주암 화장실' }], danger: [[0.38, 0.5, '하마바위 구간'], [0.82, 0.98, '연주대 암릉']] },
  { id: 'gw-gwacheon', m: 'gwanak', name: '과천향교 · 연주암 코스', short: '과천 코스', from: '과천향교', to: '연주대 정상', station: '과천역 7번 출구', dist: 3.4, min: 130, level: 2, shape: 'up', base: 110, top: 632,
    pois: [{ t: 0.03, type: 'toilet', label: '과천향교 화장실' }, { t: 0.4, type: 'water', label: '계곡 약수터' }, { t: 0.72, type: 'shelter', label: '연주암 쉼터' }, { t: 0.74, type: 'toilet', label: '연주암 화장실' }], danger: [[0.86, 0.99, '연주대 암릉']] },
  { id: 'bh-dulle', m: 'bukhan', name: '북한산 둘레길 소나무숲길', short: '둘레길 1구간', from: '우이령길 입구', to: '솔밭근린공원', station: '북한산우이역 2번 출구', dist: 3.1, min: 80, level: 1, shape: 'walk', base: 90, top: 170,
    pois: [{ t: 0.03, type: 'toilet', label: '우이동 입구 화장실' }, { t: 0.4, type: 'shelter', label: '소나무숲 쉼터' }, { t: 0.62, type: 'water', label: '약수터' }, { t: 0.97, type: 'toilet', label: '솔밭공원 화장실' }], danger: [] },
  { id: 'bh-baekun', m: 'bukhan', name: '우이동 · 하루재 · 백운대 코스', short: '백운대 최단', from: '우이분소', to: '백운대 정상', station: '북한산우이역 2번 출구', dist: 4.0, min: 160, level: 2, shape: 'up', base: 150, top: 836,
    pois: [{ t: 0.02, type: 'toilet', label: '우이분소 화장실' }, { t: 0.32, type: 'toilet', label: '도선사 주차장 화장실' }, { t: 0.58, type: 'shelter', label: '하루재' }, { t: 0.76, type: 'toilet', label: '백운대피소' }, { t: 0.78, type: 'water', label: '백운대피소 식수대' }], danger: [[0.86, 0.99, '백운대 철난간 암릉']] },
  { id: 'bh-sanseong', m: 'bukhan', name: '북한산성 계곡 코스', short: '북한산성 계곡', from: '북한산성 탐방지원센터', to: '백운대 정상', station: '구파발역 1번 출구 → 버스', dist: 4.6, min: 180, level: 2, shape: 'up', base: 100, top: 836,
    pois: [{ t: 0.02, type: 'toilet', label: '탐방지원센터 화장실' }, { t: 0.3, type: 'water', label: '계곡 약수터' }, { t: 0.55, type: 'shelter', label: '대동사 쉼터' }, { t: 0.8, type: 'toilet', label: '위문 아래 화장실' }], danger: [[0.84, 0.99, '백운대 철난간 암릉']] },
  { id: 'bh-sumeun', m: 'bukhan', name: '밤골 · 숨은벽 능선 코스', short: '숨은벽 능선', from: '밤골 공원지킴터', to: '백운대 정상', station: '구파발역 → 버스(효자동)', dist: 4.4, min: 200, level: 3, shape: 'up', base: 120, top: 836,
    pois: [{ t: 0.03, type: 'toilet', label: '밤골 화장실' }, { t: 0.35, type: 'water', label: '밤골계곡' }, { t: 0.62, type: 'shelter', label: '숨은벽 전망바위' }], danger: [[0.5, 0.7, '숨은벽 암릉'], [0.86, 0.99, '백운대 정상부']] },
  { id: 'ac-sunrise', m: 'acha', name: '아차산 해맞이 코스', short: '해맞이 코스', from: '아차산 생태공원', to: '해맞이광장', station: '아차산역 2번 출구', dist: 1.4, min: 45, level: 1, shape: 'up', base: 60, top: 210,
    pois: [{ t: 0.03, type: 'toilet', label: '생태공원 화장실' }, { t: 0.45, type: 'shelter', label: '고구려정' }, { t: 0.95, type: 'toilet', label: '해맞이광장 화장실' }], danger: [] },
  { id: 'ac-bori', m: 'acha', name: '아차산성 · 보루 능선 코스', short: '보루 능선', from: '아차산 생태공원', to: '아차산 정상', station: '아차산역 2번 출구', dist: 2.8, min: 90, level: 1, shape: 'up', base: 60, top: 296,
    pois: [{ t: 0.03, type: 'toilet', label: '생태공원 화장실' }, { t: 0.3, type: 'shelter', label: '아차산성' }, { t: 0.55, type: 'toilet', label: '해맞이광장 화장실' }, { t: 0.7, type: 'water', label: '보루 능선 약수터' }], danger: [] },
  { id: 'ac-yongma', m: 'acha', name: '아차산 · 용마산 종주', short: '용마산 종주', from: '광나루역', to: '용마산역', station: '광나루역 1번 출구', dist: 6.0, min: 180, level: 2, shape: 'traverse', base: 40, top: 348,
    pois: [{ t: 0.04, type: 'toilet', label: '생태공원 화장실' }, { t: 0.3, type: 'shelter', label: '해맞이광장' }, { t: 0.5, type: 'water', label: '긴고랑 약수터' }, { t: 0.72, type: 'shelter', label: '용마산 정상 쉼터' }, { t: 0.95, type: 'toilet', label: '용마폭포공원 화장실' }], danger: [[0.62, 0.7, '용마산 급경사 계단']] }
];
const COURSE = Object.fromEntries(COURSES.map(c => [c.id, c]));
const coursesOf = mid => COURSES.filter(c => c.m === mid);

const MEET_POINTS = {
  gwanak: ['사당역 4번 출구', '관악산역 1번 출구', '서울대입구역 3번 출구', '과천역 7번 출구'],
  bukhan: ['북한산우이역 2번 출구', '구파발역 1번 출구', '불광역 2번 출구'],
  acha: ['아차산역 2번 출구', '광나루역 1번 출구', '용마산역 1번 출구']
};
/* 제보 위치: [이름, 코스, 코스 위 위치(0=들머리, 1=날머리)] */
const PLACES = {
  gwanak: [['연주대 정상', 'gw-snu', 0.97], ['깔딱고개', 'gw-snu', 0.45], ['하마바위', 'gw-sadang', 0.45], ['마당바위', 'gw-sadang', 0.58], ['관음사 들머리', 'gw-sadang', 0.05], ['연주암', 'gw-gwacheon', 0.72], ['공학관 들머리', 'gw-snu', 0.03], ['관악산공원 주차장', 'gw-park', 0.02]],
  bukhan: [['백운대 정상', 'bh-baekun', 0.97], ['하루재', 'bh-baekun', 0.58], ['백운대피소', 'bh-baekun', 0.76], ['도선사 주차장', 'bh-baekun', 0.32], ['북한산성 탐방지원센터', 'bh-sanseong', 0.03], ['숨은벽 능선', 'bh-sumeun', 0.6], ['우이동 솔밭공원', 'bh-dulle', 0.95]],
  acha: [['해맞이광장', 'ac-sunrise', 0.95], ['고구려정', 'ac-sunrise', 0.45], ['아차산 정상', 'ac-bori', 0.97], ['아차산 생태공원', 'ac-bori', 0.03], ['아차산성', 'ac-bori', 0.3], ['용마산 정상', 'ac-yongma', 0.72], ['생태공원 주차장', 'ac-bori', 0.02]]
};

/* ---------- 선택지 ---------- */
const MENUS = ['파전·막걸리', '국밥', '닭백숙', '고기', '치킨·맥주', '칼국수', '감자탕', '카페·디저트'];
const DRINK_PREF = ['안 마셔요', '가볍게', '즐겨요'];
const DRINK_OPT = ['무알콜', '가볍게 한두 잔', '음주 OK'];
/* 정산: N빵(똑같이 나눔) · 각자 계산(먹은 만큼). 예전 값 '더치페이'는 N빵과 같은 뜻으로 봄 */
const SPLIT = [['N빵', 'N빵 (똑같이)'], ['각자 계산', '각자 계산 (먹은 만큼)']];
const splitOf = v => (v === '더치페이' || !v ? 'N빵' : v);
const PACES = ['느긋하게', '보통', '빠르게'];
const SUMMIT = ['정상까지', '중턱까지', '둘레길·산책'];
const EXP = ['입문 (1년 미만)', '1~3년', '3년 이상'];
const EXP_COND = ['경력 무관', '1년 이상', '3년 이상'];
const expOf = n => clamp(Number(n) || 0, 0, EXP.length - 1);   // 예전 값(3: 5년 이상)은 '3년 이상'으로
const AGES = ['20대', '30대', '40대', '50대+'];
const GENDER_COND = ['무관', '여성만', '남성만'];
const REGIONS = ['서울 관악구', '서울 동작구', '서울 강북구', '서울 은평구', '서울 광진구', '서울 성동구', '서울 노원구', '경기 과천시', '경기 구리시', '경기 고양시', '기타 지역'];
const CARRIERS = ['SKT', 'KT', 'LG U+', '알뜰폰'];

/* 제보 태그 — cat = 리포트 필터 분류 (결빙·진흙·화장실·정상 대기 줄·주차장) */
const TAGS = [
  { id: 'ice', label: '아이젠 필수', cat: 'ice', scene: 'ice' },
  { id: 'mud', label: '진흙탕', cat: 'mud', scene: 'mud' },
  { id: 'toilet-closed', label: '화장실 닫힘', cat: 'toilet', scene: 'toilet' },
  { id: 'toilet-ok', label: '화장실 이용 가능', cat: 'toilet', scene: 'toilet' },
  { id: 'queue', label: '정상 대기 줄', cat: 'queue', scene: 'queue' },
  { id: 'parking-full', label: '주차장 만차', cat: 'parking', scene: 'parking' },
  { id: 'parking-ok', label: '주차 여유', cat: 'parking', scene: 'parking' },
  { id: 'fog', label: '정상 곰탕뷰', cat: 'etc', scene: 'fog' },
  { id: 'clear', label: '조망 최고', cat: 'etc', scene: 'clear' },
  { id: 'slip', label: '낙엽·미끄럼 주의', cat: 'etc', scene: 'clear' },
  { id: 'crowd', label: '등산로 혼잡', cat: 'etc', scene: 'queue' }
];
const TAG = Object.fromEntries(TAGS.map(t => [t.id, t]));
const TAG_CATS = [
  { id: 'all', label: '전체' }, { id: 'ice', label: '결빙' }, { id: 'mud', label: '진흙' },
  { id: 'toilet', label: '화장실' }, { id: 'queue', label: '정상 대기 줄' }, { id: 'parking', label: '주차장' }
];
const PRAISES = ['시간 약속을 잘 지켜요', '페이스를 배려해줘요', '길을 잘 알아요', '분위기 메이커예요', '사진을 잘 찍어줘요', '안전을 잘 챙겨요', '뒤풀이가 즐거웠어요'];
const BADS = ['지각했어요', '페이스를 무시했어요', '음주를 강요했어요', '불쾌한 말을 했어요', '연락처를 계속 물어봤어요'];
const REPORT_TYPES = ['성희롱·불쾌한 신체 접촉', '음주·연락처 강요', '노쇼 (나타나지 않음)', '폭언·위협', '기타'];

/* 하산 지점 맛집 (예시 상호) */
const FOOD = [
  { id: 'f1', m: 'gwanak', name: '연주골 파전집', menu: '파전·막걸리', near: '사당 방면 하산 후 5분', coupon: '막걸리 1병 서비스' },
  { id: 'f2', m: 'gwanak', name: '낙성대 뜨끈국밥', menu: '국밥', near: '서울대 정문 7분', coupon: null },
  { id: 'f3', m: 'gwanak', name: '사당 치킨창고', menu: '치킨·맥주', near: '사당역 3분', coupon: '10% 할인' },
  { id: 'f4', m: 'gwanak', name: '과천 손칼국수', menu: '칼국수', near: '과천향교 3분', coupon: null },
  { id: 'f5', m: 'gwanak', name: '관악 숯불갈비', menu: '고기', near: '관악산역 6분', coupon: '음료 1병 서비스' },
  { id: 'f6', m: 'gwanak', name: '숲 입구 카페', menu: '카페·디저트', near: '관악산공원 입구 2분', coupon: null },
  { id: 'f7', m: 'bukhan', name: '우이동 백숙마을', menu: '닭백숙', near: '우이동 계곡 입구 4분', coupon: '10% 할인' },
  { id: 'f8', m: 'bukhan', name: '구파발 두부국밥', menu: '국밥', near: '북한산성 입구 5분', coupon: null },
  { id: 'f9', m: 'bukhan', name: '백운 파전주막', menu: '파전·막걸리', near: '우이동 버스 종점 3분', coupon: '파전 사이즈 업' },
  { id: 'f10', m: 'bukhan', name: '솔밭 칼국수', menu: '칼국수', near: '솔밭근린공원 2분', coupon: null },
  { id: 'f11', m: 'bukhan', name: '우이 브루잉', menu: '치킨·맥주', near: '북한산우이역 4분', coupon: '첫 잔 할인' },
  { id: 'f12', m: 'acha', name: '광나루 감자탕', menu: '감자탕', near: '광나루역 3분', coupon: '볶음밥 서비스' },
  { id: 'f13', m: 'acha', name: '아차산 주막', menu: '파전·막걸리', near: '아차산 생태공원 4분', coupon: '10% 할인' },
  { id: 'f14', m: 'acha', name: '구의동 치킨', menu: '치킨·맥주', near: '아차산역 5분', coupon: null },
  { id: 'f15', m: 'acha', name: '해맞이 카페', menu: '카페·디저트', near: '아차산역 2분', coupon: '음료 500원 할인' },
  { id: 'f16', m: 'acha', name: '아차 순대국', menu: '국밥', near: '아차산역 3분', coupon: null }
];

/* ---------- 날씨 ----------
   Open-Meteo 예보(키 없이 · 16일 · 산 아래와 정상 고도 각각)를 받아 씀. 30분마다 새로 받고 브라우저에 보관.
   받지 못했거나 예보 기간 밖이면 평년 기온으로 추정 (live: false) */
const WMO = [[[0], '맑음'], [[1], '대체로 맑음'], [[2], '구름 조금'], [[3], '흐림'], [[45, 48], '안개'], [[51, 53, 55], '이슬비', 'rain'], [[56, 57], '어는 이슬비', 'rain'],
  [[61], '비 조금', 'rain'], [[63], '비', 'rain'], [[65], '강한 비', 'rain'], [[66, 67], '어는 비', 'rain'], [[71], '눈 조금', 'snow'], [[73], '눈', 'snow'], [[75], '많은 눈', 'snow'],
  [[77], '싸락눈', 'snow'], [[80], '소나기 조금', 'rain'], [[81], '소나기', 'rain'], [[82], '강한 소나기', 'rain'], [[85, 86], '눈 소나기', 'snow'], [[95], '뇌우', 'rain'], [[96, 99], '우박 동반 뇌우', 'rain']];
const wmo = code => { const r = WMO.find(([cs]) => cs.includes(code)); return { cond: r ? r[1] : '흐림', wet: (r && r[2]) || null }; };
const WX = { data: null, loading: null }, WX_KEY = 'oreumi.wx.v1', WX_TTL = 30 * MIN;
function wxUrl() {
  const two = f => MOUNTAINS.flatMap(m => f(m)).join(',');   // 산마다 [산 아래, 정상] 두 지점
  return 'https://api.open-meteo.com/v1/forecast?latitude=' + two(m => [m.lat, m.lat]) + '&longitude=' + two(m => [m.lng, m.lng]) + '&elevation=' + two(m => [m.foot, m.height])
    + '&hourly=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&wind_speed_unit=ms&timezone=Asia%2FSeoul&past_days=1&forecast_days=16';
}
function wxParse(list) {
  const out = { at: Date.now(), m: {} };
  MOUNTAINS.forEach((mt, i) => {
    const foot = list[i * 2].hourly, top = list[i * 2 + 1].hourly, [d, h] = foot.time[0].split('T'), [y, mo, da] = d.split('-').map(Number);
    out.m[mt.id] = { t0: kstTs(y, mo, da, Number(h.slice(0, 2))), t: foot.temperature_2m, s: top.temperature_2m, f: top.apparent_temperature, c: foot.weather_code, w: top.wind_speed_10m };
  });
  return out;
}
/* 예보를 새로 받으면 true (화면을 다시 그릴 때 씀) */
function wxLoad() {
  if (!WX.data) { try { const c = JSON.parse(localStorage.getItem(WX_KEY)); if (c && c.m && Date.now() - c.at < 12 * HOUR) WX.data = c; } catch (e) { /* 보관된 예보 없음 */ } }
  if (WX.data && Date.now() - WX.data.at < WX_TTL) return Promise.resolve(false);
  if (!WX.loading) {
    WX.loading = fetch(wxUrl()).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(j => { WX.data = wxParse(Array.isArray(j) ? j : [j]); try { localStorage.setItem(WX_KEY, JSON.stringify(WX.data)); } catch (e) { /* 저장 못 해도 이번 방문엔 씀 */ } return true; })
      .catch(() => false).finally(() => { WX.loading = null; });
  }
  return WX.loading;
}
const MONTH_T = [-2.4, 0.4, 5.7, 12.5, 17.8, 22.2, 24.9, 25.7, 21.2, 14.8, 7.2, 0.4];
function weatherOf(mid, ts = Date.now()) {
  const sun = sunTimes(ts), d = WX.data && WX.data.m[mid], i = d ? Math.round((ts - d.t0) / HOUR) : -1;
  if (d && i >= 0 && d.t[i] != null && d.s[i] != null) {
    const { cond, wet } = wmo(d.c[i]), wind = Math.round((d.w[i] || 0) * 10) / 10;
    return { t: Math.round(d.t[i]), summit: Math.round(d.s[i]), feels: Math.round(d.f[i] ?? d.s[i] - wind * 0.8), wind, cond, wet, sunset: sun.set, sunrise: sun.rise, live: true };
  }
  const mt = MOUNTAIN[mid], k = kst(ts), r = rng(hash(`${mid}${k.y}-${k.m}-${k.d}`));
  const base = MONTH_T[k.m - 1] + (r() - 0.5) * 4;
  const diurnal = -3.2 * Math.cos(((k.h + k.mi / 60) - 14.5) / 24 * 2 * Math.PI);
  const t = Math.round(base + diurnal);
  const summit = Math.round(t - mt.height * 0.0065);
  const wind = Math.round((2 + r() * 5) * 10) / 10;
  const feels = Math.round(summit - wind * 0.8);
  const ci = r(), winter = k.m >= 11 || k.m <= 3;
  const cond = ci < 0.45 ? '맑음' : ci < 0.75 ? '구름 조금' : ci < 0.93 ? '흐림' : (winter ? '눈 조금' : '비 조금');
  return { t, summit, feels, wind, cond, wet: cond === '비 조금' ? 'rain' : cond === '눈 조금' ? 'snow' : null, sunset: sun.set, sunrise: sun.rise, live: false };
}
const wxIcon = c => /눈/.test(c) ? 'snow' : /비|소나기|뇌우/.test(c) ? 'rain' : /맑음/.test(c) ? 'sun' : 'cloud';
const isWinter = () => { const m = kst(Date.now()).m; return m >= 11 || m <= 3; };

/* ---------- 회원 · 조건 비교 ---------- */
const isNewMember = u => (u.hikes || 0) < 3;
const ageOf = u => kst(Date.now()).y - u.birthYear;
function ageGroup(u) { const a = ageOf(u); return a < 30 ? '20대' : a < 40 ? '30대' : a < 50 ? '40대' : '50대+'; }
const genderLabel = u => (u.gender === 'F' ? '여성' : '남성');
/* 참가 조건 비교. NEW MEMBER(산행 3회 전)는 점수 대신 'NEW MEMBER도 받기'로만 판단 */
function checksFor(u, m) {
  const c = m.cond, nu = isNewMember(u), ag = ageGroup(u), allowNew = c.allowNew !== false;
  const out = [
    { k: '나이대', need: c.ages.length ? c.ages.join('·') : '무관', mine: ag, ok: !c.ages.length || c.ages.includes(ag) },
    { k: '성별', need: c.gender, mine: genderLabel(u), ok: c.gender === '무관' || (c.gender === '여성만' && u.gender === 'F') || (c.gender === '남성만' && u.gender === 'M') },
    { k: '매너 점수', need: `${c.minScore ? `${c.minScore}점 이상` : '무관'} · NEW ${allowNew ? '환영' : '제외'}`, mine: nu ? 'NEW MEMBER' : `${u.score}점`, ok: nu ? allowNew : (!c.minScore || u.score >= c.minScore) },
    { k: '경력', need: EXP_COND[expOf(c.exp)], mine: EXP[expOf(u.exp)], ok: expOf(u.exp) >= expOf(c.exp) }
  ];
  if (c.noShowBan) { const n = recentNoShows(u.id); out.push({ k: '노쇼 기록', need: '최근 3개월 노쇼 없음', mine: n ? `${n}회` : '없음', ok: !n }); }
  return out;
}
