/* 오르미 — 상태 · 공통 컴포넌트 · 셸(사이드바/상단 바/하단 메뉴) */
'use strict';

/* ---------- 실행 방식 ----------
   config.js에 Supabase 주소와 키가 있으면 실서비스(LIVE), 없으면 체험판(브라우저 저장 · 예시 데이터) */
const CFG = window.OREUMI_CONFIG || {};
const LIVE = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
const blankState = () => ({ v: 1, session: null, authId: null, authEmail: '', users: {}, meetups: [], reports: [], notes: {}, miles: {}, prefs: {}, alerts: [], social: {}, demo: false });

/* ---------- 상태 (체험판은 브라우저 저장소에 보관 · 실서비스는 서버 데이터를 담는 캐시) ---------- */
const STORE = 'oreumi.v1';
/* seed.js 내용으로 만든 지문. 예시 데이터를 고치면 지문이 바뀌어서 저장된 데모 상태 대신 새 데이터로 시작함 */
const SEED_SIG = hash(createSeed.toString());
const freshSeed = () => Object.assign(createSeed(), { sig: SEED_SIG });
function loadState() {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || s.v !== 1 || !s.users || !s.meetups) return null;
    if (s.sig !== SEED_SIG) {                                  // 예시 데이터가 바뀜 → 새로 시작하되 로그인·체험 모드는 유지
      const fresh = freshSeed();
      if (s.session && fresh.users[s.session]) fresh.session = s.session;
      fresh.demo = !!s.demo;
      return fresh;
    }
    rebase(s);
    return s;
  } catch (e) { return null; }
}
/* 오랜만에 열면 예시 데이터의 시각을 현재로 당겨서 '오늘의 번개'가 계속 살아 있게 함 */
function rebase(s) {
  const gap = Date.now() - (s.savedAt || Date.now());
  if (gap < 6 * HOUR) return;
  const days = Math.round(gap / DAY) * DAY;
  const walk = o => {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (k === 'at' && typeof v === 'number') o[k] = v + gap;
      else if ((k === 'start' || k === 'startedAt') && typeof v === 'number') o[k] = v + days;
      else if (v && typeof v === 'object') walk(v);
    }
  };
  walk(s.meetups); walk(s.reports); walk(s.notes); walk(s.miles);
  Object.values(s.users).forEach(u => u.log && walk(u.log));
  s.savedAt = Date.now();
}
let S = LIVE ? blankState() : (loadState() || freshSeed());
function save() {
  if (LIVE) return;   // 실서비스는 서버에 저장
  try { S.savedAt = Date.now(); localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* 저장소를 쓸 수 없는 환경: 메모리에서만 유지 */ }
}

/* ---------- 화면 테마 (이 기기에 저장 · 기본 라이트). 처음 적용은 index.html <head>에서 ---------- */
const THEME_KEY = 'oreumi.theme';
const curTheme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
function setTheme(t) {
  t = t === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* 저장소를 쓸 수 없는 환경: 이번 방문에만 적용 */ }
}

const UI = {
  filters: { m: 'all', date: 'all', menu: 'all', level: 0, course: null },
  showHidden: false, login: { step: 1, email: '', pw: '', err: '' }, signup: null, draft: null,
  repFilter: 'all', easyOnly: null, mineTab: 'upcoming',
  gearChecked: {}, demoLoc: 'real', mannerPreview: 'real', rep: null, review: null, pe: null, em: null, chatDraft: ''
};

/* ---------- 조회 도우미 ---------- */
const me = () => (S.session ? S.users[S.session] : null);
const meet = id => S.meetups.find(m => m.id === id);
const memberOf = (m, u) => m.members.find(x => x.u === u);
const confirmed = m => m.members.filter(x => x.s === 'ok');
const pendingOf = m => m.members.filter(x => x.s === 'wait');
const deadline = m => m.start - m.deadlineH * HOUR;
const endOf = m => m.start + COURSE[m.course].min * MIN;
function roleIn(m) { const u = me(); if (!u) return null; if (m.host === u.id) return 'host'; const x = memberOf(m, u.id); return x ? x.s : null; }
const notesOf = id => (S.notes[id] = S.notes[id] || []);
const milesOf = id => (S.miles[id] = S.miles[id] || []);
const unreadCount = () => (me() ? notesOf(me().id).filter(n => !n.read).length : 0);
const balance = id => milesOf(id).reduce((a, b) => a + b.amt, 0);
function notify(userId, n) {
  const pref = S.prefs[userId] || {};
  if (n.type !== 'safety' && n.type !== 'system' && pref[n.type === 'reject' ? 'approve' : n.type] === false) return;
  notesOf(userId).unshift(Object.assign({ id: newId('n'), read: false, at: Date.now() }, n));
}
function addMiles(userId, amt, label) { milesOf(userId).unshift({ id: newId('p'), at: Date.now(), amt, label }); }
function sysMsg(m, text, kind = '') { m.chat.push({ id: newId('c'), u: null, text, at: Date.now(), kind }); }
function voteResult(m) {
  const v = m.party.votes || {};
  let best = m.party.candidates[0], n = -1;
  for (const c of m.party.candidates) { const k = (v[c] || []).length; if (k > n) { best = c; n = k; } }
  return { menu: best, count: Math.max(0, n) };
}
const partyMenu = m => (m.party.mode === 'fixed' ? m.party.menu : m.party.mode === 'vote' ? (m.party.decided || null) : null);
/* 최근 3개월 노쇼 횟수 (불러온 번개 기준 · 서버도 같은 기준으로 확인) */
const recentNoShows = uid => S.meetups.filter(m => m.start > Date.now() - 90 * DAY && (m.day.noShow || []).includes(uid)).length;
/* '남녀 반반' 번개: 한 성별이 최대 인원의 절반(올림)까지. 내 성별 자리가 찼으면 그 성별 이름을 돌려줌 */
function mixFull(m, u) {
  if (m.cond.mix !== 'half' || m.cond.gender !== '무관' || !u) return null;
  const same = confirmed(m).filter(x => x.u !== u.id && (S.users[x.u] || {}).gender === u.gender).length;
  return same >= Math.ceil(m.max / 2) ? genderLabel(u) : null;
}
/* 코스에 맞는 집결 장소: 코스 안내의 역 이름으로 고름 */
const meetFor = cid => { const c = COURSE[cid], pts = MEET_POINTS[c.m]; return pts.find(p => c.station.startsWith(p)) || pts.find(p => c.station.startsWith(p.split(' ')[0])) || pts[0]; };
/* 마감 시각이 지났는데 최소 인원이 안 되면 자동 취소하고 참가자에게 알림 */
function sweepDeadlines() {
  const now = Date.now(); let changed = false;
  S.meetups.forEach(m => {
    if (m.status !== 'open' || now < deadline(m) || confirmed(m).length >= m.min || m.extras.autoCancel === false) return;   // 자동 취소를 끈 번개는 그대로 진행
    m.status = 'cancelled';
    m.cancelReason = `마감까지 최소 인원(${m.min}명)을 채우지 못해 자동 취소됐어요.`;
    m.members.forEach(x => {
      if (x.s === 'wait') x.s = 'no';
      if (x.s === 'ok' || x.s === 'no') notify(x.u, { type: 'cancel', title: '자동 취소', body: `‘${m.title}’ 번개가 최소 인원 미달로 자동 취소됐어요.`, link: x.u === m.host ? `manage-${m.id}` : 'mine' });
    });
    sysMsg(m, m.cancelReason, 'alert'); changed = true;
  });
  if (changed) save();
}

/* ---------- 컴포넌트 ---------- */
function avatar(u, cls = '') {
  if (!u) return '';
  if (u.photo) return `<span class="av ${cls}"><img src="${esc(u.photo)}" alt="" loading="lazy"></span>`;
  return `<span class="av ${cls}" style="--h:${u.hue}" aria-hidden="true">${esc((u.nickname || '?')[0])}</span>`;
}
const scoreChip = u => (isNewMember(u) ? '<span class="badge-new">NEW MEMBER</span>' : `<span class="badge-ok">${icon('star', 13)} ${u.score}점</span>`);
const tagChip = t => `<span class="tag t-${TAG[t] ? TAG[t].cat : 'etc'}">${esc(TAG[t] ? TAG[t].label : t)}</span>`;
function statusPill(m, role) {
  if (m.status === 'cancelled') return `<span class="pill st-bad">${m.cancelReason.includes('최소 인원') ? '자동 취소' : '번개 취소'}</span>`;
  if (m.status === 'done') return '<span class="pill st-mute">산행 완료</span>';
  return { host: '<span class="pill st-host">내가 만든 번개</span>', ok: '<span class="pill st-ok">참가 확정</span>', wait: '<span class="pill st-wait">승인 대기</span>', no: '<span class="pill st-bad">거절됨</span>', cancel: '<span class="pill st-mute">참가 취소</span>' }[role] || '';
}
function chipsSel(path, opts, cur, o = {}) {
  return `<div class="chips${o.scroll ? ' scroll' : ''}">${opts.map(op => {
    const [val, label] = Array.isArray(op) ? op : [op, op];
    const on = o.multi ? cur.includes(val) : String(cur) === String(val);
    return `<button type="button" class="chip${on ? ' on' : ''}" aria-pressed="${on}" data-act="${o.act || (o.multi ? 'toggleIn' : 'set')}" data-path="${path}" data-val="${esc(val)}"${o.num ? ' data-num' : ''}>${esc(label)}</button>`;
  }).join('')}</div>`;
}
function segSel(path, opts, cur, o = {}) {
  return `<div class="seg" role="group">${opts.map(op => {
    const [val, label] = Array.isArray(op) ? op : [op, op];
    const on = String(cur) === String(val);
    return `<button type="button" aria-pressed="${on}" data-act="${o.act || 'set'}" data-path="${path}" data-val="${esc(val)}"${o.num ? ' data-num' : ''}>${esc(label)}</button>`;
  }).join('')}</div>`;
}
/* 스위치. name은 화면낭독기가 읽는 이름 (옆의 굵은 제목과 같게) */
const sw = (id, checked, change, extra = '', name = '') => `<label class="switch"><input type="checkbox" role="switch" id="${id}" ${checked ? 'checked' : ''} data-change="${change}"${name ? ` aria-label="${esc(name)}"` : ''} ${extra}><span></span></label>`;
const secHead = (title, right = '') => `<div class="sec-head"><h2>${title}</h2>${right}</div>`;
/* 체험 모드(설정에서 켬)일 때만 보이는, 기다려야 생기는 상황을 바로 재현하는 버튼 묶음 */
const demoBox = body => (!LIVE && S.demo ? `<div class="demo"><span class="demo-label">${icon('sparkle', 13)} 체험 모드</span>${body}</div>` : '');

function meetupCard(m, o = {}) {
  const u = me(), mt = MOUNTAIN[m.m], c = COURSE[m.course];
  const conf = confirmed(m), role = roleIn(m), ck = checksFor(u, m), ok = role || ck.every(x => x.ok);
  const menu = m.party.mode === 'fixed' ? m.party.menu : m.party.mode === 'vote' ? '메뉴 투표 중' : '뒤풀이 없음';
  const tag = o.static ? 'div' : 'a';
  return `<${tag} class="mcard${ok ? '' : ' is-off'}"${o.static ? '' : ` href="#meetup-${m.id}"`}>
    ${role ? `<span class="mcard-mine">${statusPill(m, role)}</span>` : ''}
    <p class="mcard-top"><span class="mtag">${mt.name}</span><span class="when">${whenShort(m.start)}</span></p>
    <h3>${esc(m.title)}</h3>
    <p class="mcard-meta">${esc(c.short)} · ${LEVELS[m.level]} · ${durLabel(c.min)}</p>
    <p class="mcard-party">${icon('utensils', 16)}<span>${esc(menu)}</span></p>
    <div class="mcard-foot"><span class="cnt">${conf.length}/${m.max}명</span></div>
    ${ok ? '' : `<p class="mcard-why">${icon('lock', 14)} ${esc(ck.filter(x => !x.ok).map(x => x.k).join('·'))} 조건이 맞지 않아요</p>`}
  </${tag}>`;
}
/* 참가자 아바타 — 이름은 마우스를 올리거나(데스크톱) 탭하면(앱) 말풍선으로 보임 */
function peopleAvatars(members, m) {
  const cur = me();
  return `<ul class="pavs">${members.map(x => {
    const pu = S.users[x.u], name = `${pu.nickname}${x.u === m.host ? ' · 호스트' : cur && x.u === cur.id ? ' (나)' : ''}`;
    return `<li><button type="button" class="pav${x.u === m.host ? ' is-host' : ''}" data-act="peek" data-name="${esc(name)}" aria-label="${esc(name)}">${avatar(pu, 'md')}</button></li>`;
  }).join('')}</ul>`;
}
const wxSrc = w => `<small class="wx-src">${w.live ? '예보 · <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>' : '예보를 받지 못해 평년 기온으로 추정했어요'}</small>`;
function wxLine(mid, ts) {
  const w = weatherOf(mid, ts);
  return `<p class="wx-line">${icon(wxIcon(w.cond), 20)}<b>${w.t}°</b><span>${w.cond} · 정상 체감 ${w.feels}° · 바람 ${w.wind}m/s · 일몰 ${hm(w.sunset)}</span>${wxSrc(w)}</p>`;
}

/* 매너 점수 반원 게이지 (0–100, 기본 70 표시) */
function gauge(score, state) {
  const cx = 150, cy = 150, r = 118, pt = v => { const a = Math.PI * (1 - v / 100); return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
  const [x0, y0] = pt(0), [x1, y1] = pt(100), [xv, yv] = pt(state === 'new' ? 0 : clamp(score, 0, 100)), [xb, yb] = pt(70);
  const col = state === 'low' ? 'var(--bad-fg)' : 'var(--accent)';
  let s = `<svg viewBox="0 0 300 172" role="img" aria-label="${state === 'new' ? '매너 점수 미산정' : `매너 점수 ${score}점 (100점 만점)`}">`;
  s += `<path d="M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}" fill="none" stroke="var(--surface-3)" stroke-width="18" stroke-linecap="round"/>`;
  if (state !== 'new') s += `<path d="M${x0} ${y0}A${r} ${r} 0 0 1 ${xv.toFixed(1)} ${yv.toFixed(1)}" fill="none" stroke="${col}" stroke-width="18" stroke-linecap="round"/>`;
  s += `<path d="M${(cx + (r - 16) * Math.cos(Math.PI * 0.3)).toFixed(1)} ${(cy - (r - 16) * Math.sin(Math.PI * 0.3)).toFixed(1)}L${(cx + (r + 16) * Math.cos(Math.PI * 0.3)).toFixed(1)} ${(cy - (r + 16) * Math.sin(Math.PI * 0.3)).toFixed(1)}" stroke="var(--ink-2)" stroke-width="2"/>`;
  s += `<text x="${(xb + 22).toFixed(1)}" y="${(yb - 8).toFixed(1)}" font-size="11" fill="var(--muted)" font-family="var(--mono)">기본 70</text>`;
  s += `<text x="${x0}" y="${y0 + 20}" font-size="11" fill="var(--muted)" text-anchor="middle" font-family="var(--mono)">0</text><text x="${x1}" y="${y1 + 20}" font-size="11" fill="var(--muted)" text-anchor="middle" font-family="var(--mono)">100</text>`;
  return s + '</svg>';
}

/* ---------- 시트 · 토스트 ---------- */
function openSheet(html) {
  const r = $('#sheet-root');
  r.innerHTML = `<div class="sheet-backdrop" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  const f = r.querySelector('.sheet [autofocus], .sheet button, .sheet input');
  if (f) f.focus({ preventScroll: true });
}
const closeSheet = () => { $('#sheet-root').innerHTML = ''; };
let _toastT;
function toast(msg, link) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${link ? `<a href="#${link.href}">${esc(link.label)}</a>` : ''}`;
  t.classList.add('show');
  clearTimeout(_toastT);
  _toastT = setTimeout(() => t.classList.remove('show'), link ? 5200 : 3200);
}
function confirmSheet(title, body, okLabel, act, data = {}, danger = false) {
  const attrs = Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
  openSheet(`<h2>${esc(title)}</h2>${body ? `<p class="sheet-sub">${body}</p>` : ''}<div class="btn-row"><button class="btn btn-ghost" data-act="closeSheet">닫기</button><button class="btn${danger ? ' btn-danger' : ''}" data-act="${act}" ${attrs}>${esc(okLabel)}</button></div>`);
}

/* ---------- 셸 ---------- */
function tile(ic, label, href, cur, badge) {
  return `<a class="tile" href="#${href}" ${cur ? 'aria-current="page"' : ''}>${icon(ic, 30)}<span>${label}</span>${badge ? `<span class="badge-dot"><span class="sr">, 승인 대기 </span>${badge}<span class="sr">건</span></span>` : ''}</a>`;
}
function sideHTML(out) {
  const u = me();
  if (!u) {
    return `<div class="side-nav"><a class="logo" href="#welcome">${logoMark(18)}오르미</a><a class="btn btn-lime btn-nav" href="#login">시작하기</a></div>
      <div class="side-head"><h1 class="display">믿을 수 있는<br><em>등산 번개</em></h1><p class="side-sub">관악산 · 북한산 · 아차산</p></div>
      <div class="side-block"><p class="side-label">오르미가 하는 일</p><div class="tiles">
        <button class="tile" data-act="lpScroll" data-target="lp-bento">${icon('bolt', 30)}<span>조건 맞는<br>번개 매칭</span></button>
        <button class="tile" data-act="lpScroll" data-target="lp-trust">${icon('shield', 30)}<span>본인인증 ·<br>매너 점수</span></button>
        <button class="tile" data-act="lpScroll" data-target="lp-day">${icon('globe', 30)}<span>산 지도 ·<br>실시간 제보</span></button>
      </div></div>`;
  }
  const unread = unreadCount(), tab = out.tab;
  const hostWaiting = S.meetups.filter(m => m.host === u.id && m.status === 'open').reduce((a, m) => a + pendingOf(m).length, 0);
  return `<div class="side-nav"><a class="logo" href="#home">${logoMark(18)}오르미</a><a class="btn btn-lime btn-nav" href="#inbox">${icon('bell', 15)} 알림${unread ? ` ${unread}` : ''}</a></div>
    <div class="side-head"><h1 class="display display-sm">${esc(u.nickname)}님,<br><em>어디로 오를까요?</em></h1></div>
    <nav class="side-block" aria-labelledby="side-menu-label"><p class="side-label" id="side-menu-label">메뉴</p><div class="tiles">
      ${tile('bolt', '번개 찾기', 'home', tab === 'home')}
      ${tile('plus', '번개 만들기', 'create', tab === 'create')}
      ${tile('globe', '산 지도·제보', 'mountains', tab === 'mountains')}
      ${tile('calendar', '내 번개', 'mine', tab === 'mine', hostWaiting)}
      ${tile('user', '마이페이지', 'me', tab === 'me')}
    </div></nav>
    <div class="side-links"><a href="#prefs">설정</a><button data-act="logout">로그아웃</button></div>`;
}
function topHTML(out, mode) {
  const u = me(), unread = unreadCount();
  const back = out.back ? `<button class="icon-btn" data-act="back" data-fallback="${out.back}" aria-label="뒤로">${icon('back', 22)}</button>` : '';
  const logo = !out.back && mode === 'app' ? `<a class="logo tb-logo" href="#home">${logoMark(18)}오르미</a>` : '';
  const title = `<div class="tb-title"><span>${esc(out.title || '')}</span></div>`;
  const bell = u && mode === 'app' ? `<a class="icon-btn tb-bell" href="#inbox" aria-label="알림함${unread ? `, 안 읽은 알림 ${unread}개` : ''}">${icon('bell', 22)}${unread ? `<span class="dot">${unread}</span>` : ''}</a>` : '';
  return back + logo + title + bell;
}
function gnbHTML(tab) {
  return [['home', 'bolt', '번개 찾기'], ['create', 'plus', '번개 만들기'], ['mountains', 'map', '산 지도·제보'], ['mine', 'calendar', '내 번개'], ['me', 'user', '마이페이지']]
    .map(([h, ic, l]) => `<a href="#${h}" ${tab === h ? 'aria-current="page"' : ''}><span class="ic-box">${icon(ic, 21)}</span>${l}</a>`).join('');
}
