/* 오르미 — 버튼 동작 · 라우터 · 이벤트
 * 데이터를 바꾸는 동작은 모두 API(api.js)를 거칩니다. 체험판·실서비스 어느 쪽이든 같은 코드로 동작해요.
 */
'use strict';

/* ---------- 경로 도우미 ---------- */
const getPath = path => path.split('.').reduce((o, k) => (o == null ? o : o[k]), UI);
function setPath(path, val) { const ks = path.split('.'); let o = UI; for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) return; o = o[ks[i]]; } o[ks[ks.length - 1]] = val; }
function parseVal(ds) { const v = ds.val; if (v === 'null') return null; if (v === 'true') return true; if (v === 'false') return false; return ds.num !== undefined ? Number(v) : v; }
const digits = s => String(s || '').replace(/\D/g, '');
const isPhone = s => /^01\d{8,9}$/.test(digits(s));
/* 전화번호 하이픈: 010-1234-5678 · 011-123-4567 · 02-123-4567 · 031-123-4567 */
function fmtPhone(v) {
  const d = digits(v).slice(0, 11), a = d.startsWith('02') ? 2 : 3;
  if (d.length <= a) return d;
  const rest = d.slice(a), mid = rest.length > 7 ? 4 : 3;
  return rest.length <= mid ? `${d.slice(0, a)}-${rest}` : `${d.slice(0, a)}-${rest.slice(0, mid)}-${rest.slice(mid)}`;
}
/* 만 나이 (한국 시간 오늘 기준) */
function ageOn(y, m, d) { const t = kst(Date.now()); return t.y - y - (t.m < m || (t.m === m && t.d < d) ? 1 : 0); }
const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());
function readImage(file, max = 640, q = 0.75) {
  return new Promise((res, rej) => {
    if (!file) return rej(new Error('파일을 고르지 않았어요'));
    if (!/^image\//.test(file.type)) return rej(new Error('이미지 파일만 올릴 수 있어요'));
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        res(cv.toDataURL('image/jpeg', q));
      };
      img.onerror = () => rej(new Error('이미지를 읽지 못했어요'));
      img.src = fr.result;
    };
    fr.onerror = () => rej(new Error('파일을 읽지 못했어요'));
    fr.readAsDataURL(file);
  });
}
function resetUI() {
  Object.assign(UI, { draft: null, signup: null, find: null, findPw: null, resetPw: null, rep: null, review: null, pe: null, em: null, easyOnly: null, mannerPreview: 'real', showHidden: false, chatDraft: '', demoLoc: 'real',
    filters: { m: 'all', date: 'all', menu: 'all', level: 0, course: null }, login: { step: 1, email: '', pw: '', err: '' } });
}

/* ---------- 비동기 처리 · 화면 갱신 ---------- */
let BOOTED = false, BUSY = false, PENDING_REFRESH = false;
/* 서버 작업: 두 번 누르기를 막고, 실패하면 이유를 알려 줌 */
async function run(fn) {
  if (BUSY) return;
  BUSY = true; document.body.classList.add('busy');
  try { await fn(); }
  catch (e) { console.error(e); toast(e && /[가-힣]/.test(e.message || '') ? e.message : '요청을 처리하지 못했어요. 잠시 뒤에 다시 해 주세요.'); }   // 영어 오류 문장은 그대로 보이지 않게
  finally { BUSY = false; document.body.classList.remove('busy'); }
}
const isEditing = () => { const a = document.activeElement; return !!(a && ['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName)); };
/* 다른 사람의 변경(실시간)·타이머로 데이터가 바뀌었을 때. 입력 중이면 입력이 끝난 뒤 갱신 */
function dataChanged(msg, link, kind) {
  if (!BOOTED) return;
  if (msg) toast(msg, link || undefined);
  if (kind === 'chat' && !/^#chat-/.test(curHash())) return;
  if (isEditing() || $('#sheet-root').innerHTML) { PENDING_REFRESH = true; return; }
  const nearBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 240;
  refresh();
  if (kind === 'chat' && nearBottom) window.scrollTo(0, document.body.scrollHeight);
}
function flushPending() { if (PENDING_REFRESH && !isEditing() && !$('#sheet-root').innerHTML) { PENDING_REFRESH = false; refresh(); } }

/* ---------- 액션 ---------- */
const ACT = {};
ACT.closeSheet = () => { closeSheet(); setTimeout(flushPending, 0); };
ACT.reloadPage = () => location.reload();
ACT.back = ds => { if (NAV.length > 1) history.back(); else go(ds.fallback || 'home'); };
ACT.set = ds => {
  setPath(ds.path, parseVal(ds));
  if (ds.path === 'filters.m' && UI.filters.course && COURSE[UI.filters.course].m !== UI.filters.m) UI.filters.course = null;
  refresh();
};
ACT.toggleIn = ds => {
  const arr = getPath(ds.path); if (!Array.isArray(arr)) return;
  const v = ds.num !== undefined ? Number(ds.val) : ds.val, i = arr.indexOf(v);
  if (i >= 0) arr.splice(i, 1);
  else { if (ds.path === 'draft.candidates' && arr.length >= 4) { toast('후보는 4개까지 고를 수 있어요'); return; } arr.push(v); }
  refresh();
};
ACT.stepNum = ds => {
  const dr = UI.draft; let v = getPath(ds.path) + Number(ds.val);
  v = ds.path === 'draft.min' ? clamp(v, 2, dr.max) : clamp(v, dr.min, 12);
  setPath(ds.path, v); refresh();
};
ACT.bindToggle = (ds, el) => setPath(ds.path, el.checked);
ACT.rangeLive = (ds, el) => { const b = $('#cr-score-v'); if (b) b.textContent = Number(el.value) ? `${el.value}점 이상` : '무관'; };
ACT.lpScroll = ds => {
  const run2 = () => { const t = document.getElementById(ds.target); if (t) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); };
  if (resolve(curHash()).name !== 'welcome') { go('welcome'); setTimeout(run2, 80); } else run2();
};
ACT.terms = ds => openSheet(`<h2>${ds.k === 'priv' ? '개인정보처리방침' : '이용약관'}</h2><ul class="ledger">${ds.k === 'priv'
  ? '<li>본인인증 정보는 가입 확인과 참가 조건 비교에만 써요.</li><li>비상연락처는 공개하지 않고, 안부 알림에 응답이 없을 때만 써요.</li><li>위치는 제보 작성과 출석 체크 때만 확인해요.</li>'
  : '<li>본인인증을 마친 만 19세 이상만 가입할 수 있어요.</li><li>성희롱·음주 강요·노쇼가 확인되면 이용이 제한돼요.</li><li>산행 중 안전은 각자 책임지고, 오르미는 안부 알림으로 도와요.</li>'}</ul><button class="btn btn-block" data-act="closeSheet">닫기</button>`);
ACT.toggleDemo = (ds, el) => { S.demo = el.checked; save(); toast(el.checked ? '체험 모드를 켰어요' : '체험 모드를 껐어요'); };
ACT.peek = (ds, el) => { const was = el.classList.contains('on'); $$('.pav.on').forEach(b => b.classList.remove('on')); if (!was) el.classList.add('on'); };

/* 로그인 · 회원가입 */
function afterLogin(msg) { UI.signup = null; UI.login = { step: 1, email: '', pw: '', err: '' }; toast(msg); go(S.session ? 'home' : 'signup'); }
ACT.logout = () => confirmSheet('로그아웃할까요?', '', '로그아웃', 'doLogout');
ACT.doLogout = () => run(async () => { closeSheet(); await API.signOut(); resetUI(); toast('로그아웃했어요'); go('welcome'); });
ACT.social = ds => run(async () => {
  const r = await API.signInOAuth(ds.p);
  if (r === 'redirect') return;                                      // 실서비스: 소셜 로그인 화면으로 이동
  if (r === 'in') { afterLogin(`${PROVIDER[ds.p]} 계정으로 로그인했어요`); return; }
  UI.signup = newSignup(ds.p);                                       // 가입되지 않은 계정 → 본인인증부터
  toast('가입된 계정이 없어서 회원가입으로 이동해요');
  go('signup');
});
ACT.loginEmail = () => {
  const L = UI.login;
  if (L.step === 1) {
    if (!isEmail(L.email)) { L.err = '이메일 형식이 맞지 않아요.'; refresh(); return; }
    L.err = ''; L.step = 2; refresh(); return;
  }
  run(async () => {
    try { await API.signInEmail(L.email, L.pw); }
    catch (e) { L.err = e.message; L.step = 1; L.pw = ''; refresh(); return; }   // 정보 불일치 → 이메일 입력으로
    afterLogin('로그인했어요');
  });
};
ACT.loginEmailEdit = () => { UI.login.step = 1; UI.login.pw = ''; refresh(); };
ACT.suAccount = () => {                                              // 실서비스: 이메일 계정 만들기
  const s = UI.signup; s.err = '';
  if (!isEmail(s.email)) s.err = '이메일 형식이 맞지 않아요.';
  else if ((s.pw || '').length < 6) s.err = '비밀번호는 6자 이상이어야 해요.';
  if (s.err) { refresh(); return; }
  run(async () => {
    try {
      const r = await API.signUpEmail(s.email, s.pw);
      s.pw = '';
      if (r === 'confirm') s.confirmTo = s.email.trim();
      else toast('계정을 만들었어요. 본인인증을 이어서 해 주세요');
    } catch (e) { s.err = e.message; }
    refresh(); scrollTop();
  });
};
const birthYearOf = (b, g) => (g === '3' || g === '4' ? 2000 : 1900) + Number(b.slice(0, 2));
function validBirth(b, g) {
  if (!/^[1-4]$/.test(g) || b.length !== 6) return false;
  const y = birthYearOf(b, g), m = Number(b.slice(2, 4)), d = Number(b.slice(4, 6)), dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
ACT.passSend = () => {
  const p = UI.signup.pass, b = digits(p.birth), g = digits(p.gd);
  p.err = '';
  if (p.name.trim().length < 2) p.err = '이름을 확인해 주세요.';
  else if (!validBirth(b, g)) p.err = '생년월일과 성별 숫자를 확인해 주세요.';
  else if (!isPhone(p.phone)) p.err = '휴대폰 번호를 확인해 주세요.';
  else if (ageOn(birthYearOf(b, g), Number(b.slice(2, 4)), Number(b.slice(4, 6))) < 19) p.err = '만 19세 이상만 가입할 수 있어요.';   // 생일이 지났는지까지 봄
  if (!p.err) { p.sent = true; p.code = ''; toast('인증번호를 보냈어요'); }
  refresh();
  if (p.sent && !p.err) { const c = $('#su-code'); if (c) c.focus(); }
};
ACT.passVerify = () => {
  const s = UI.signup, p = s.pass;
  if (digits(p.code) !== '123456') { p.err = '인증번호가 맞지 않아요.'; refresh(); return; }      // 인증 실패
  p.err = '';
  run(async () => {
    const r = await API.phoneCheck(digits(p.phone));
    if (r.owner) {                                                   // 체험판: 이미 가입된 회원 → 그 계정으로 로그인
      openSheet(`<h2>이미 가입된 회원이에요</h2><p class="sheet-sub">${esc(S.users[r.owner].nickname)}님 계정으로 로그인할게요.</p><button class="btn btn-block" data-act="passExisting" data-id="${r.owner}">로그인하기</button>`);
      return;
    }
    if (r.inUse) {                                                   // 실서비스: 다른 계정에서 쓰는 번호
      openSheet(`<h2>이미 가입된 휴대폰 번호예요</h2><p class="sheet-sub">원래 쓰던 계정으로 로그인해 주세요.</p><button class="btn btn-block" data-act="relogin">다른 계정으로 로그인</button>`);
      return;
    }
    s.step = 1; toast('본인인증을 완료했어요'); refresh(); scrollTop();
  });
};
/* 실제 휴대폰 본인인증 (포트원 연결 시) */
const IDENTITY_FAIL = {
  underage: '만 19세 이상만 가입할 수 있어요.',
  reused: '이미 사용한 본인인증이에요. 다시 인증해 주세요.',
  not_verified: '본인인증이 끝나지 않았어요. 다시 해 주세요.',
  not_found: '본인인증 내역을 찾지 못했어요. 다시 해 주세요.',
  missing_fields: '인증 결과에 생년월일·성별이 없어요. 휴대폰 인증으로 다시 해 주세요.',
  test_channel: '테스트 인증은 쓸 수 없어요. 운영자에게 문의해 주세요.',
  login_required: '로그인이 만료됐어요. 다시 로그인해 주세요.',
  not_configured: '본인인증 설정이 끝나지 않았어요. 운영자에게 문의해 주세요.'
};
function applyIdentity(r) {
  const s = UI.signup || (UI.signup = newSignup(null)), p = s.pass;
  if (r.ok) {
    Object.assign(p, { name: r.name, phone: r.phone, birthYear: r.birthYear, gender: r.gender, verified: true, test: !!r.test, err: '' });
    s.step = 1; toast(r.test ? '본인인증을 완료했어요 (테스트 인증)' : '본인인증을 완료했어요'); refresh(); scrollTop();
    return;
  }
  if (r.reason === 'duplicate') {
    openSheet(`<h2>이미 가입된 회원이에요</h2><p class="sheet-sub">한 사람당 한 계정만 만들 수 있어요. 원래 쓰던 계정으로 로그인해 주세요.</p><button class="btn btn-block" data-act="relogin">다른 계정으로 로그인</button>`);
    return;
  }
  p.err = IDENTITY_FAIL[r.reason] || '본인인증 결과를 확인하지 못했어요. 다시 해 주세요.';
  refresh();
}
ACT.passStart = () => run(async () => {
  const p = UI.signup.pass; p.err = '';
  let r;
  try { r = await API.startIdentity(); }
  catch (e) { p.err = e.message; refresh(); return; }
  if (r !== 'redirect') applyIdentity(r);
});
/* 모바일 본인인증 창에서 돌아왔을 때 이어서 확인 (가입 또는 아이디 찾기) */
function resumeIdentity() {
  const pi = API.pendingIdentity; API.pendingIdentity = null;
  if (!pi || !LIVE) return;
  if (API.identityPurpose() === 'find') {
    if (S.session) return;
    UI.find = newFind(); go('find-id', true);
    if (pi.code) { UI.find.err = `본인인증을 마치지 못했어요.${API.koNote(pi.message)}`; refresh(); return; }
    run(async () => { try { applyFind(await API.confirmIdentity(pi.id)); } catch (e) { UI.find.err = e.message; refresh(); } });
    return;
  }
  if (!S.authId || S.session) return;                              // 로그인 전이거나 이미 가입을 마침
  if (!UI.signup) UI.signup = newSignup(null);
  go('signup');
  if (pi.code) { UI.signup.pass.err = `본인인증을 마치지 못했어요.${API.koNote(pi.message)}`; refresh(); return; }
  run(async () => {
    try { applyIdentity(await API.confirmIdentity(pi.id)); }
    catch (e) { UI.signup.pass.err = e.message; refresh(); }
  });
}
/* 아이디 찾기: 체험용 인증(이름·휴대폰·인증번호 123456) 또는 포트원 본인인증 */
ACT.findIdDemo = () => {
  const F = UI.find; F.err = '';
  if (!F.sent) {
    if (F.name.trim().length < 2) F.err = '이름을 확인해 주세요.';
    else if (!isPhone(F.phone)) F.err = '휴대폰 번호를 확인해 주세요.';
    if (!F.err) { F.sent = true; F.code = ''; toast('인증번호를 보냈어요'); }
    refresh();
    if (F.sent && !F.err) { const c = $('#fi-code'); if (c) c.focus(); }
    return;
  }
  if (digits(F.code) !== '123456') { F.err = '인증번호가 맞지 않아요.'; refresh(); return; }
  run(async () => { try { F.result = await API.findAccount(F.name.trim(), digits(F.phone)); } catch (e) { F.err = e.message; } refresh(); });
};
function applyFind(r) {
  const F = UI.find || (UI.find = newFind());
  if (r.ok) F.result = r.accounts || [];
  else F.err = IDENTITY_FAIL[r.reason] || '본인인증 결과를 확인하지 못했어요. 다시 해 주세요.';
  refresh();
}
ACT.findIdPass = () => run(async () => {
  const F = UI.find; F.err = '';
  let r;
  try { r = await API.startIdentity('find'); }
  catch (e) { F.err = e.message; refresh(); return; }
  if (r !== 'redirect') applyFind(r);
});
ACT.findIdAgain = () => { UI.find = newFind(); refresh(); };
/* 비밀번호 찾기 · 새 비밀번호 */
ACT.findPwSend = () => {
  const P = UI.findPw; P.err = '';
  if (!isEmail(P.email)) { P.err = '이메일 형식이 맞지 않아요.'; refresh(); return; }
  run(async () => { try { await API.requestPasswordReset(P.email.trim()); P.sent = P.email.trim(); } catch (e) { P.err = e.message; } refresh(); });
};
ACT.findPwAgain = () => { UI.findPw.sent = ''; refresh(); };
ACT.resetPwSave = () => {
  const R = UI.resetPw; R.err = '';
  if ((R.pw || '').length < 6) R.err = '비밀번호는 6자 이상이어야 해요.';
  else if (R.pw !== R.pw2) R.err = '두 비밀번호가 서로 달라요.';
  if (R.err) { refresh(); return; }
  run(async () => {
    try { await API.updatePassword(R.pw); } catch (e) { R.err = e.message; refresh(); return; }
    UI.resetPw = null; toast('비밀번호를 바꿨어요'); go(S.session ? 'home' : 'signup', true);
  });
};
ACT.passExisting = ds => run(async () => { closeSheet(); const s = UI.signup; await API.signInAs(ds.id, s && s.provider); afterLogin('로그인했어요'); });
ACT.relogin = () => run(async () => { closeSheet(); await API.signOut(); resetUI(); go('login'); });
ACT.suPrev = () => { const s = UI.signup; s.err = ''; s.step = Math.max(0, s.step - 1); refresh(); scrollTop(); };
ACT.suNext = () => {
  const s = UI.signup; s.err = '';
  if (s.step === 1) {
    const n = s.nickname.trim();
    if (n.length < 2) s.err = '닉네임을 2자 이상 입력해 주세요.';
    else if (Object.values(S.users).some(x => !x.deleted && x.nickname === n)) s.err = '이미 쓰고 있는 닉네임이에요.';
  }
  if (s.step === 4) {
    if (!s.em.name.trim()) s.err = '이름을 입력해 주세요.';
    else if (!isPhone(s.em.phone)) s.err = '휴대폰 번호를 확인해 주세요.';
    else if (digits(s.em.phone) === digits(s.pass.phone)) s.err = '본인이 아닌 다른 사람의 번호를 입력해 주세요.';
  }
  if (s.step === 5) { if (!termsReqOk(s.terms)) s.err = '필수 약관에 모두 동의해 주세요.'; else { finishSignup(); return; } }
  if (!s.err) { s.step++; scrollTop(); }
  refresh();
};
function finishSignup() {
  const s = UI.signup, p = s.pass, b = digits(p.birth), g = digits(p.gd);
  const d = {   // 실제 본인인증을 했으면 인증 결과 값 (서버도 앱이 보낸 값 대신 인증 결과를 씀)
    nickname: s.nickname.trim(), name: p.name.trim(), birthYear: p.verified ? p.birthYear : birthYearOf(b, g), gender: p.verified ? p.gender : (g === '1' || g === '3' ? 'M' : 'F'),
    region: s.region, exp: s.exp, pace: s.pace, drink: s.drink, menus: [...s.menus], dislikes: s.dislikes, hue: s.hue, photo: s.photo, visited: [...s.visited],
    phone: digits(p.phone), em: { name: s.em.name.trim(), relation: s.em.relation, phone: s.em.phone.trim() },
    prefs: { approve: true, cancel: true, safety: true, report: true, marketing: !!s.terms.mkt }, provider: s.provider
  };
  run(async () => {
    let r;
    try { r = await API.completeSignup(d); }
    catch (e) { s.err = e.message; if (/닉네임/.test(e.message)) s.step = 1; refresh(); return; }
    resetUI(); go('signup-done');
    if (r && r.partial) toast('가입을 마쳤어요. 다녀온 산은 아직 저장되지 않아서 나중에 프로필 수정에서 다시 골라 주세요.');
  });
}
ACT.suPhoto = async (ds, el) => { try { UI.signup.photo = await readImage(el.files[0], 256, 0.8); refresh(); } catch (e) { toast(e.message); } };
ACT.suTerm = (ds, el) => { UI.signup.terms[ds.k] = el.checked; refresh(); };
ACT.suAll = (ds, el) => { const t = UI.signup.terms; ['svc', 'priv', 'loc', 'safe', 'mkt'].forEach(k => { t[k] = el.checked; }); refresh(); };

/* 번개 찾기·참가 */
const optSheet = (title, k, opts, cur, num) => openSheet(`<h2>${title}</h2><ul class="opt-list">${opts.map(([v, l]) => `<li><button aria-pressed="${cur === v}" data-act="setFilter" data-k="${k}"${num ? ' data-num' : ''} data-val="${esc(v)}">${l}${cur === v ? icon('check', 18, 'chk') : ''}</button></li>`).join('')}</ul>`);
ACT.pickDate = () => optSheet('날짜', 'date', [['all', '전체'], ['today', '오늘'], ['tomorrow', '내일'], ['weekend', '이번 주말']], UI.filters.date);
ACT.pickMenu = () => optSheet('뒤풀이 메뉴', 'menu', [['all', '전체'], ...MENUS.map(x => [x, esc(x)])], UI.filters.menu);
ACT.pickLevel = () => optSheet('난이도', 'level', [[0, '전체'], [1, '쉬움'], [2, '보통'], [3, '어려움']], UI.filters.level, true);
ACT.setFilter = ds => { UI.filters[ds.k] = ds.num !== undefined ? Number(ds.val) : ds.val; closeSheet(); refresh(); };
ACT.resetFilters = () => { UI.filters = { m: 'all', date: 'all', menu: 'all', level: 0, course: null }; refresh(); };
ACT.createFromFilter = () => {
  const F = UI.filters, p = {};
  if (F.m !== 'all') p.m = F.m;
  if (F.course) { p.m = COURSE[F.course].m; p.course = F.course; }
  if (F.menu !== 'all') p.menu = F.menu;
  if (F.level) p.level = F.level;
  UI.draft = newDraft(p);
  if (F.date === 'today' || F.date === 'tomorrow') { const t = kst(Date.now() + 3 * HOUR); UI.draft.date = isoDate(slot(F.date === 'today' ? 0 : 1, 9)); if (F.date === 'today') UI.draft.time = `${pad(t.h)}:00`; }
  go('create');
};
ACT.toggleAlert = () => run(async () => { const on = await API.toggleAlert(alertKey(UI.filters)); toast(on ? '맞는 번개가 생기면 알려드릴게요' : '알림을 껐어요'); refresh(); });
ACT.applyJoin = ds => {
  const m = meet(ds.id);
  openSheet(`<h2>참가 신청할까요?</h2><p class="sheet-sub">${esc(m.title)}</p><p class="small">출석 체크를 하지 않으면 노쇼로 기록돼요.</p>
    <div class="btn-row"><button class="btn btn-ghost" data-act="closeSheet">닫기</button><button class="btn" data-act="confirmJoin" data-id="${m.id}">신청하기</button></div>`);
};
ACT.confirmJoin = ds => run(async () => {
  closeSheet();
  const st = await API.joinMeetup(ds.id);
  if (st === 'ok') { toast('참가 확정!'); go(`chat-${ds.id}`); }            // 선착순 → 채팅방
  else { toast('참가 신청 완료 · 호스트 승인을 기다려요'); refresh(); }   // 승인제 → 승인 대기
});
ACT.simHost = ds => run(async () => { await API.simHost(ds.id, ds.val === '1'); toast(ds.val === '1' ? '참가가 승인됐어요' : '참가 신청이 거절됐어요'); refresh(); });
ACT.cancelJoin = ds => { const r = roleIn(meet(ds.id)); confirmSheet(r === 'wait' ? '신청을 취소할까요?' : '참가를 취소할까요?', '', r === 'wait' ? '신청 취소' : '참가 취소', 'doCancelJoin', { id: ds.id }, true); };
ACT.doCancelJoin = ds => run(async () => { closeSheet(); const was = await API.leaveMeetup(ds.id); toast(was === 'wait' ? '신청을 취소했어요' : '참가를 취소했어요'); refresh(); });

/* 번개 만들기 */
ACT.draftMountain = ds => { const dr = UI.draft; if (dr.m === ds.val) return; const cs = coursesOf(ds.val); Object.assign(dr, { m: ds.val, course: (cs[1] || cs[0]).id }); dr.meet = meetFor(dr.course); dr.level = COURSE[dr.course].level; refresh(); };
/* 코스를 바꾸면 집결 장소도 그 코스 들머리 역으로 (직접 고른 장소는 그대로 둠) */
ACT.draftCourse = ds => { const dr = UI.draft; if (dr.meet === meetFor(dr.course)) dr.meet = meetFor(ds.val); dr.course = ds.val; dr.level = COURSE[ds.val].level; refresh(); };
/* 날짜·시간을 바꾸면 제목 예시도 바로 바꿈 */
ACT.crTitleHint = () => { const t = $('#cr-title'), dr = UI.draft; if (t && dr && dr.date && dr.time) t.placeholder = autoTitle(dr); };
ACT.crPrev = () => { const dr = UI.draft; dr.err = ''; dr.step = Math.max(0, dr.step - 1); refresh(); scrollTop(); };
ACT.crNext = () => {
  const dr = UI.draft; dr.err = '';
  const st = dr.date && dr.time ? fromInputs(dr.date, dr.time) : 0;
  if (dr.step === 0) { if (!st) dr.err = '날짜와 시간을 정해 주세요.'; else if (st < Date.now() + 60 * MIN) dr.err = '집결 시간은 1시간 뒤부터 정할 수 있어요.'; }
  if (dr.step === 2 && dr.min > dr.max) dr.err = '최소 인원이 최대 인원보다 많아요.';
  if (dr.step === 3 && st - dr.deadlineH * HOUR < Date.now()) dr.err = '마감 시각이 이미 지났어요. 마감을 출발에 더 가깝게 정해 주세요.';
  if (dr.step === 4 && dr.partyMode === 'vote' && (dr.candidates.length < 2 || dr.candidates.length > 4)) dr.err = '투표 후보를 2~4개 골라 주세요.';
  if (dr.err) { refresh(); return; }
  if (dr.step < CR_STEPS.length - 1) { dr.step++; refresh(); scrollTop(); } else go('create-preview');
};
ACT.crEdit = () => go('create');
ACT.publish = () => {
  const dr = UI.draft, pm = draftToMeetup(dr);
  if (pm.start < Date.now() + 60 * MIN) { toast('집결 시간이 너무 가까워요'); return; }
  run(async () => {
    if (dr.editId) { await API.updateMeetup(dr.editId, pm); UI.draft = null; toast('수정했어요'); go(`meetup-${dr.editId}`); return; }
    const id = await API.createMeetup(pm);
    UI.draft = null; toast('번개를 등록했어요'); go(`meetup-${id}`);
  });
};
ACT.editMeetup = ds => { UI.draft = draftFrom(meet(ds.id)); go('create'); };
ACT.cancelMeetup = ds => confirmSheet('번개를 취소할까요?', '참가자에게 취소 알림이 가요.', '번개 취소', 'doCancelMeetup', { id: ds.id }, true);
ACT.doCancelMeetup = ds => run(async () => { closeSheet(); await API.cancelMeetup(ds.id); toast('번개를 취소했어요'); refresh(); });
ACT.decide = ds => {
  const m = meet(ds.id), ok = ds.val === '1';
  if (ok && confirmed(m).length >= m.max) { toast('정원이 다 찼어요'); return; }
  run(async () => { await API.decide(ds.id, ds.u, ok); toast(ok ? '승인했어요' : '거절했어요'); refresh(); });
};
ACT.closeSim = ds => run(async () => { const r = await API.closeNow(ds.id); toast(r === 'cancelled' ? '최소 인원 미달로 자동 취소됐어요' : '모집을 마감했어요'); refresh(); });

/* 산 지도·제보 */
ACT.helpful = ds => run(async () => { await API.toggleHelpful(ds.id); refresh(); });
/* 제보 위치 확인: 지금 위치에서 그 산 등산로(실제 경로)까지 가장 가까운 거리 */
function checkLocation(R) {
  if (!navigator.geolocation) { R.loc = { state: 'unsupported' }; return; }
  R.loc = { state: 'checking' };
  navigator.geolocation.getCurrentPosition(pos => {
    const here = [pos.coords.latitude, pos.coords.longitude];
    const km = Math.min(...COURSES.filter(c => c.m === R.mid && c.path).flatMap(c => c.path.map(q => distM(here, q)))) / 1000;
    R.loc = { state: km <= NEAR_KM ? 'near' : 'far', km: km < 10 ? Math.round(km * 10) / 10 : Math.round(km) };
    if (UI.rep === R) refresh();
  }, err => { R.loc = { state: err.code === 1 ? 'denied' : 'error' }; if (UI.rep === R) refresh(); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
}
ACT.recheckLocation = () => { if (UI.rep) { checkLocation(UI.rep); refresh(); } };
ACT.repPhoto = async (ds, el) => { try { UI.rep.photo = await readImage(el.files[0], 720, 0.72); refresh(); } catch (e) { toast(e.message); } };
ACT.submitReport = () => {
  const R = UI.rep; R.err = '';
  if (!repNear(R)) R.err = `산 근처(등산로 ${NEAR_KM}km 안)에서만 제보할 수 있어요.`;
  else if (!R.tags.length) R.err = '상황을 1개 이상 골라 주세요.';
  if (R.err) { refresh(); return; }
  const place = PLACES[R.mid].find(p => p[0] === R.place) || PLACES[R.mid][0];
  run(async () => {
    const amt = await API.createReport({ m: R.mid, course: place[1], t: place[2], place: place[0], tags: [...R.tags], text: R.text.trim(), photo: R.photo });
    const from = R.from && meet(R.from) ? R.from : null;
    if (from) { try { await API.sendChat(from, `현장 제보를 올렸어요 · ${R.tags.map(x => TAG[x].label).join(', ')} · ${place[0]}`); } catch (e) { /* 제보는 저장됨 */ } }
    UI.rep = null; UI.repFilter = 'all';
    toast(`제보 완료 · ${amt}P 적립`);
    go(from ? `chat-${from}` : `reports-${place[1] ? COURSE[place[1]].m : R.mid}`);
  });
};
ACT.pickReportMountain = () => openSheet(`<h2>어느 산에 있나요?</h2><ul class="opt-list">${MOUNTAINS.map(m => `<li><button data-act="goReportNew" data-val="${m.id}">${icon('mountain', 18)} ${m.name}</button></li>`).join('')}</ul>`);
ACT.goReportNew = ds => { closeSheet(); go(`report-new-${ds.val}`); };
ACT.reportFromChat = ds => {
  const m = meet(ds.id), place = PLACES[m.m].find(p => p[1] === m.course) || PLACES[m.m][0];
  UI.rep = { mid: m.m, place: place[0], tags: [], text: '', photo: null, from: m.id, err: '' };
  go(`report-new-${m.m}`);
};
ACT.courseMeetups = ds => { const c = COURSE[ds.id]; UI.filters = { m: c.m, date: 'all', menu: 'all', level: 0, course: c.id }; UI.showHidden = false; go('home'); };
ACT.createFromCourse = ds => { const c = COURSE[ds.id]; UI.draft = newDraft({ m: c.m, course: c.id }); go('create'); };
ACT.gearCheck = (ds, el) => { UI.gearChecked[ds.k] = el.checked; const li = el.closest('li'); if (li) li.classList.toggle('done', el.checked); };

/* 산행 당일 · 평가 */
ACT.vote = ds => run(async () => { await API.vote(ds.id, ds.val); refresh(); });
ACT.attend = ds => run(async () => { await API.attend(ds.id); toast('출석 완료'); refresh(); });
ACT.startHike = ds => run(async () => { await API.startHike(ds.id); toast('산행을 시작했어요'); refresh(); });
ACT.descend = ds => run(async () => { await API.descend(ds.id); toast('하산 완료. 수고하셨어요!'); refresh(); });
ACT.overdue = ds => run(async () => { await API.simOverdue(ds.id); toast('안부 알림이 도착했어요'); refresh(); });
ACT.safeOk = ds => run(async () => { await API.setSafety(ds.id, 'ok'); refresh(); });
ACT.safeHelp = ds => run(async () => { await API.setSafety(ds.id, 'help'); toast(LIVE ? '채팅방에 도움 요청을 알렸어요. 긴급하면 119에 신고하세요' : '비상연락처에 알렸어요. 긴급하면 119에 신고하세요'); refresh(); });
ACT.safeNone = ds => run(async () => { await API.simNoAnswer(ds.id); toast('응답이 없어 비상연락처에 알렸어요'); refresh(); });
ACT.pickFood = ds => run(async () => {
  const f = FOOD.find(x => x.id === ds.val);
  await API.pickFood(ds.id, f.id, `뒤풀이는 ‘${f.name}’ 어때요? ${f.menu} · ${f.near}${f.coupon ? ` · 제휴 쿠폰(${f.coupon})` : ''}`);
  refresh();
});
ACT.sendChat = ds => {
  const text = (UI.chatDraft || '').trim(); if (!text) return;
  UI.chatDraft = '';
  run(async () => {
    try { await API.sendChat(ds.id, text); } catch (e) { UI.chatDraft = text; refresh(); throw e; }
    refresh(); window.scrollTo(0, document.body.scrollHeight);
    const inp = $('#chat-text'); if (inp) inp.focus({ preventScroll: true });
  });
};
ACT.revTag = ds => { const k = UI.review.marks[ds.u][ds.k], i = k.indexOf(ds.val); if (i >= 0) k.splice(i, 1); else k.push(ds.val); refresh(); };
ACT.revBad = (ds, el) => { const mk = UI.review.marks[ds.u]; mk.badOn = el.checked; if (!el.checked) mk.bad = []; refresh(); };
ACT.submitReview = ds => {                                           // 평가 → (신고) → 매너 점수 반영
  const R = UI.review; R.err = '';
  const empty = Object.entries(R.marks).find(([, k]) => k.badOn && !k.bad.length);
  if (empty) R.err = `${(S.users[empty[0]] || {}).nickname || '참가자'}님에게 불편했던 점을 하나 이상 골라 주세요. 없으면 스위치를 꺼 주세요.`;
  else if (R.reportOn) { if (!R.target) R.err = '신고할 대상을 골라 주세요.'; else if (!R.type) R.err = '신고 유형을 골라 주세요.'; }
  if (R.err) { refresh(); return; }
  const marks = {}; Object.entries(R.marks).forEach(([id, k]) => { marks[id] = { praise: [...k.praise], bad: [...k.bad] }; });
  const report = R.reportOn ? { target: R.target, type: R.type, text: R.text } : null;
  run(async () => { await API.submitReview(ds.id, marks, report); UI.review = null; toast('평가를 남겼어요 · 20P 적립'); refresh(); });
};

/* 마이페이지 */
ACT.pePhoto = async (ds, el) => { try { UI.pe.photo = await readImage(el.files[0], 256, 0.8); refresh(); } catch (e) { toast(e.message); } };
ACT.peSave = () => {
  const P = UI.pe, n = P.nickname.trim(); P.err = '';
  if (n.length < 2) P.err = '닉네임을 2자 이상 입력해 주세요.';
  else if (Object.values(S.users).some(x => x.id !== me().id && !x.deleted && x.nickname === n)) P.err = '이미 쓰고 있는 닉네임이에요.';
  if (P.err) { refresh(); return; }
  run(async () => {
    let r;
    try { r = await API.updateProfile({ nickname: n, region: P.region, hue: P.hue, photo: P.photo, exp: P.exp, pace: P.pace, drink: P.drink, menus: [...P.menus], dislikes: P.dislikes, visited: [...P.visited] }); }
    catch (e) { P.err = e.message; refresh(); return; }
    UI.pe = null; UI.easyOnly = null;
    toast(r && r.partial ? '프로필을 저장했어요. 다녀온 산은 아직 저장할 수 없어서 나중에 다시 골라 주세요.' : '저장했어요');
    go('me');
  });
};
ACT.prefToggle = (ds, el) => run(async () => {
  try { await API.updatePrefs(Object.assign({}, S.prefs[me().id], { [ds.k]: el.checked })); }
  catch (e) { el.checked = !el.checked; throw e; }
});
ACT.setTheme = ds => { setTheme(ds.val); refresh(); };
ACT.emSave = () => {
  const E = UI.em; E.err = '';
  if (!E.name.trim()) E.err = '이름을 입력해 주세요.'; else if (!isPhone(E.phone)) E.err = '휴대폰 번호를 확인해 주세요.';
  if (E.err) { refresh(); return; }
  run(async () => { await API.updateEmergency({ name: E.name.trim(), relation: E.relation, phone: E.phone.trim() }); UI.em = null; toast('저장했어요'); go('me'); });
};
ACT.resetDemo = () => confirmSheet('데모 데이터를 초기화할까요?', '예시 데이터가 처음 상태로 돌아가고 로그아웃돼요.', '초기화', 'doResetDemo', {}, true);
ACT.doResetDemo = () => run(async () => { closeSheet(); await API.resetDemo(); resetUI(); toast('초기화했어요'); go('welcome'); });
ACT.withdraw = () => confirmSheet('정말 탈퇴할까요?', '매너 점수·마일리지·산행 기록이 모두 사라져요.', '탈퇴하기', 'doWithdraw', {}, true);
ACT.doWithdraw = () => run(async () => { closeSheet(); await API.withdraw(); resetUI(); toast('탈퇴했어요'); go('welcome'); });
ACT.openNote = ds => run(async () => {
  const n = notesOf(me().id).find(x => String(x.id) === String(ds.id)); if (!n) return;
  if (!n.read) await API.markRead(n.id);
  if (n.link) go(n.link); else refresh();
});
ACT.readAll = () => run(async () => { await API.markAllRead(); refresh(); });

/* ---------- 라우터 ---------- */
const SCREENS = {
  welcome: { open: true, fn: scrWelcome }, login: { guest: true, fn: scrLogin }, 'login-email': { guest: true, fn: scrLoginEmail },
  'find-id': { guest: true, fn: scrFindId }, 'find-pw': { guest: true, fn: scrFindPw }, 'reset-pw': { open: true, fn: scrResetPw }, signup: { guest: true, fn: scrSignup }, 'signup-done': { fn: scrSignupDone },
  home: { fn: scrHome }, meetup: { fn: scrMeetup }, create: { fn: scrCreate }, 'create-preview': { fn: scrPreview },
  mountains: { fn: scrMountains }, reports: { fn: scrReports }, 'report-new': { fn: scrReportNew }, courses: { fn: scrCourses }, course: { fn: scrCourse }, gear: { fn: scrGear },
  mine: { fn: scrMine }, manage: { fn: scrManage }, chat: { fn: scrChat }, review: { fn: scrReview },
  me: { fn: scrMe }, manner: { fn: scrManner }, mileage: { fn: scrMileage }, history: { fn: scrHistory }, 'profile-edit': { fn: scrProfileEdit }, prefs: { fn: scrPrefs }, emergency: { fn: scrEmergency },
  inbox: { fn: scrInbox }
};
const ROUTE_RE = [[/^meetup-(.+)$/, 'meetup', 'id'], [/^chat-(.+)$/, 'chat', 'id'], [/^manage-(.+)$/, 'manage', 'id'], [/^review-(.+)$/, 'review', 'id'],
  [/^reports-(gwanak|bukhan|acha)$/, 'reports', 'mid'], [/^report-new-(gwanak|bukhan|acha)$/, 'report-new', 'mid'], [/^courses-(gwanak|bukhan|acha)$/, 'courses', 'mid'],
  [/^gear-(gwanak|bukhan|acha)$/, 'gear', 'mid'], [/^course-([a-z]+-[a-z]+)$/, 'course', 'id']];
const curHash = () => location.hash || '';
function resolve(h) {
  h = (h || '').replace(/^#/, '');
  try { h = decodeURIComponent(h); } catch (e) { /* 그대로 사용 */ }
  if (!h) return { name: S.session ? 'home' : 'welcome' };
  for (const [re, name, key] of ROUTE_RE) { const mm = h.match(re); if (mm) return { name, [key]: mm[1] }; }
  return { name: h };
}
function captureFocus() {
  const a = document.activeElement;
  if (!a || a === document.body) return null;
  if (a.id) return `#${CSS.escape(a.id)}`;
  if (a.dataset && a.dataset.act) { let s = `[data-act="${a.dataset.act}"]`; for (const k of ['path', 'val', 'id', 'u', 'k', 'p']) if (a.dataset[k] !== undefined) s += `[data-${k}="${CSS.escape(a.dataset[k])}"]`; return s; }
  return null;
}
let _last = null;
function render(keep) {
  if (!BOOTED) return;
  const h = curHash(), r = resolve(h), def = SCREENS[r.name];
  if (!def) { go(S.session ? 'home' : 'welcome', true); return; }
  if (LIVE && S.authId && !S.session && !['signup', 'welcome', 'reset-pw'].includes(r.name)) { go('signup', true); return; }   // 가입을 마치지 않은 계정
  if (def.guest && S.session) { go('home', true); return; }
  if (!def.guest && !def.open && !S.session) { go('welcome', true); return; }
  if (!LIVE) sweepDeadlines();
  const fsel = keep ? captureFocus() : null, sy = window.scrollY;
  let out;
  try { out = def.fn(r); } catch (e) {
    console.error(e);
    out = { title: '오류', back: 'home', html: `<div class="card empty">${icon('alert', 40)}<h3>화면을 그리는 중에 문제가 생겼어요</h3><p>${esc(e.message)}</p>${LIVE ? '<button class="btn" data-act="reloadPage">새로고침</button>' : '<button class="btn" data-act="doResetDemo">데모 데이터 초기화</button>'}</div>` };
  }
  if (!out) return;
  const mode = out.mode || 'app';
  document.body.dataset.mode = mode;
  $('#view').innerHTML = out.html;
  $('#side').innerHTML = sideHTML(out);
  $('#topbar').innerHTML = mode === 'landing' ? '' : topHTML(out, mode);
  $('#gnb').innerHTML = mode === 'app' ? gnbHTML(out.tab) : '';
  mountMaps();                                                       // 코스 지도를 OpenStreetMap 실제 지도로
  document.title = r.name === 'welcome' ? '오르미' : `${out.title} · 오르미`;
  if (keep) window.scrollTo(0, sy); else if (_last !== h) window.scrollTo(0, 0);
  _last = h;
  if (fsel) { const el = document.querySelector(fsel); if (el) el.focus({ preventScroll: true }); }
  if (out.load) out.load().then(() => { if (curHash() === h) dataChanged(null, null, 'chat'); }).catch(e => toast(e.message));   // 화면에 필요한 데이터를 이어서 불러옴 (예: 채팅)
}
const NAV = [curHash()];
function go(name, replace) {
  const t = `#${name}`;
  if (curHash() === t) { render(); return; }
  if (replace) {
    try { history.replaceState(null, '', location.href.split('#')[0] + t); } catch (e) { location.hash = name; return; }
    NAV[NAV.length - 1] = t; render();
  } else location.hash = name;
}
const refresh = () => render(true);
const scrollTop = () => window.scrollTo(0, 0);

/* ---------- 이벤트 ---------- */
document.addEventListener('click', e => {
  if (!e.target.closest('.pav')) $$('.pav.on').forEach(b => b.classList.remove('on'));   // 다른 곳을 누르면 이름 말풍선 닫기
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  e.preventDefault(); fn(el.dataset, el, e);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.phone !== undefined) { const f = fmtPhone(el.value); if (f !== el.value) el.value = f; }   // 휴대폰 번호 하이픈 자동
  if (el.dataset.bind && !['checkbox', 'radio', 'file'].includes(el.type)) setPath(el.dataset.bind, el.dataset.num !== undefined ? Number(el.value) : el.value);
  if (el.dataset.live && ACT[el.dataset.live]) ACT[el.dataset.live](el.dataset, el, e);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.bind && el.tagName === 'SELECT') setPath(el.dataset.bind, el.value);
  if (el.dataset.change && ACT[el.dataset.change]) ACT[el.dataset.change](el.dataset, el, e);
});
/* 한글 조합 중 Enter는 글자 확정만 하고 보내지 않음 (Mac 크롬에서 마지막 글자가 한 번 더 들어가는 문제) */
let COMPOSING = false;
document.addEventListener('compositionstart', () => { COMPOSING = true; });
document.addEventListener('compositionend', () => { COMPOSING = false; });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229) && e.target.closest('form')) e.preventDefault(); });
document.addEventListener('submit', e => { e.preventDefault(); if (COMPOSING) return; const f = e.target; if (f.dataset.submit && ACT[f.dataset.submit]) ACT[f.dataset.submit](f.dataset, f, e); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sheet-root').innerHTML) { closeSheet(); setTimeout(flushPending, 0); } });
document.addEventListener('focusout', () => setTimeout(flushPending, 0));
window.addEventListener('hashchange', () => {
  if (!BOOTED) return;
  const h = curHash();
  if (NAV.length > 1 && NAV[NAV.length - 2] === h) NAV.pop(); else NAV.push(h);
  if (NAV.length > 60) NAV.shift();
  closeSheet(); render();
});

/* 1분마다: 마감·안부 정리(서버), 데이터 새로 읽기, 상대 시각(‘12분 전’) 갱신 */
async function tick() {
  if (!BOOTED) return;
  if (LIVE && S.authId) {
    try {
      await API.sweep();
      await API.reload();
      const r = resolve(curHash());
      if (r.name === 'chat' && meet(r.id)) await API.loadChat(r.id);
    } catch (e) { /* 다음 주기에 다시 시도 */ }
  }
  await wxLoad();                                                    // 날씨 예보는 30분마다 새로
  dataChanged();
}

/* ---------- 시작 ---------- */
(async function boot() {
  try { await API.init(); }
  catch (e) {
    console.error(e);
    $('#view').innerHTML = `<div class="card empty">${icon('alert', 40)}<h3>서버에 연결하지 못했어요</h3><p>${esc(e.message)}</p><button class="btn" data-act="reloadPage">다시 시도</button></div>`;
    return;
  }
  BOOTED = true;
  render();
  resumeIdentity();                                                 // 모바일 본인인증 창에서 돌아온 경우
  if (API.recovery) go('reset-pw', true);                           // 비밀번호 재설정 메일의 링크로 들어온 경우
  else if (API.recoveryFailed) { UI.findPw = { email: '', sent: '', err: API.authError }; go('find-pw', true); }   // 만료된 재설정 링크
  wxLoad().then(fresh => { if (fresh) dataChanged(); });            // 날씨 예보를 받으면 다시 그림
  if (API.authError && !API.recoveryFailed) toast(API.authError);
  setInterval(tick, 60000);
})();
