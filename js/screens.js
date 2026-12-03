/* 오르미 — 화면 */
'use strict';

const notFound = () => ({ title: '찾을 수 없음', back: 'home', html: `<div class="card empty">${icon('alert', 40)}<h3>화면을 찾을 수 없어요</h3><a class="btn" href="#home">번개 찾기로 가기</a></div>` });
const errBox = msg => (msg ? `<div class="callout bad" role="alert">${icon('alert')}<div>${esc(msg)}</div></div>` : '');
const PROVIDER = { kakao: '카카오', naver: '네이버', google: 'Google', apple: 'Apple' };

/* ======================= 로그인 전 ======================= */
/* 랜딩 — Figma Main 구성(헤더 이미지 · 로고 월 · 벤토 · 혜택 · 아이콘 타일 · CTA · 푸터) */
function scrWelcome() {
  const u = me();
  const cta = u ? '<a class="btn btn-lime" href="#home">번개 찾으러 가기</a>'
    : '<a class="btn btn-lime" href="#login">시작하기</a>';
  const html = `<div class="lp">
  <section class="lp-sec lp-head" aria-label="소개">
    <div class="lp-hero">
      <img src="assets/hero.jpg" alt="휴대폰으로 알림을 확인하며 웃고 있는 사람" width="1400" height="782">
      <span class="float-pill fp1"><i>${icon('shield', 15)}</i>본인인증 완료</span>
      <span class="float-pill fp3"><i>${icon('snow', 15)}</i>관악산 결빙 제보 · 3분 전</span>
    </div>
    <p class="lp-tagline">본인인증된 사람과, 하산 후 메뉴까지 맞춰서 가는 등산 번개</p>
    <div class="logo-wall">${MOUNTAINS.map(m => `<span>${icon('mountain', 18)}${m.name}<small>${m.height}m</small></span>`).join('')}</div>
  </section>
  <section class="lp-sec" id="lp-bento">
    <h2 class="h-sec">혼자 가기 망설였다면</h2>
    <div class="lp-bento">
      <div class="bento-card"><b class="bento-num">100<small>%</small></b><span class="lbl">본인인증을 거친 회원만 참가해요</span></div>
      <div class="bento-card"><b class="bento-num">70<small>점</small></b><span class="lbl">모두 같은 매너 점수에서 출발해요</span></div>
      <div class="bento-card"><b class="bento-num">3<small>개 산</small></b><span class="lbl">관악산·북한산·아차산 코스 지도</span></div>
      <div class="bento-card"><b class="bento-num word">지금</b><span class="lbl">산에 있는 사람들의 실시간 제보</span></div>
    </div>
  </section>
  <section class="lp-sec" id="lp-trust">
    <h2 class="h-sec">믿을 수 있는 번개의 조건</h2>
    <div class="benefits">
      <article class="benefit"><img src="assets/station.jpg" alt="역 플랫폼에서 휴대폰을 확인하는 사람" width="900" height="703" loading="lazy"><div><h3>집결지 출석 체크</h3><p>나타나지 않은 참가자는 노쇼로 기록돼요.</p></div></article>
      <article class="benefit"><img src="assets/phone.jpg" alt="휴대폰 화면을 보며 서 있는 사람" width="900" height="703" loading="lazy"><div><h3>하산까지 안부 확인</h3><p>하산이 늦어지면 안부를 묻고, 응답이 없으면 ${LIVE ? '함께한 일행에게' : '비상연락처에'} 알려요.</p></div></article>
    </div>
  </section>
  <section class="lp-sec" id="lp-day">
    <h2 class="h-sec">산행 하루를 함께해요</h2>
    <div class="icon-tiles">
      <figure><img src="assets/tile-verify.png" alt="" width="240" height="240" loading="lazy"><figcaption>PASS 본인인증</figcaption></figure>
      <figure><img src="assets/tile-people.png" alt="" width="240" height="240" loading="lazy"><figcaption>조건 맞춤 번개</figcaption></figure>
      <figure><img src="assets/tile-wallet.png" alt="" width="240" height="240" loading="lazy"><figcaption>뒤풀이 메뉴·정산</figcaption></figure>
      <figure><img src="assets/tile-chart.png" alt="" width="240" height="240" loading="lazy"><figcaption>매너 점수</figcaption></figure>
    </div>
  </section>
  <section class="lp-sec lp-cta" aria-label="시작하기"><div class="cta-card"><h2>오늘 같이 오를 사람,<br>오르미에서 찾아보세요.</h2><div class="btn-row" style="max-width:440px">${cta}</div></div></section>
  <footer class="lp-foot">
    <div class="fl"><span class="logo">${logoMark(22)}오르미</span><span class="muted">모든 회원·번개·제보는 예시 데이터예요.</span></div>
    <div class="fr"><button data-act="terms" data-k="svc">이용약관</button><button data-act="terms" data-k="priv">개인정보처리방침</button></div>
  </footer></div>`;
  return { mode: 'landing', title: '오르미', html };
}

/* 로그인 — 소셜 버튼은 켜 둔 로그인 방법만 (실서비스: config.js의 oauthProviders) */
function scrLogin() {
  const socials = API.providers.map(p => `<button class="btn s-${p}" data-act="social" data-p="${p}">${PROVIDER[p]}로 계속하기</button>`).join('');
  return { mode: 'auth', title: '로그인', back: 'welcome', html: `<div class="auth">
    <div class="page-head"><h1>${socials ? '간편하게 로그인하세요' : '로그인하세요'}</h1></div>
    ${socials ? `<div class="social">${socials}</div><div class="or">또는</div>` : ''}
    <div class="stack" style="gap:10px"><a class="btn btn-ghost btn-block" href="#login-email">이메일로 로그인</a><a class="btn btn-block" href="#signup">회원가입</a></div>
    ${findLinks}
    ${demoBox('<p>카카오는 가입된 계정, 네이버·구글·애플은 가입되지 않은 계정으로 동작해요.</p>')}
  </div>` };
}

/* ---------- 계정 찾기: 아이디(가입한 이메일·로그인 방법) · 비밀번호 ---------- */
const findLinks = '<p class="find-links"><a href="#find-id">아이디 찾기</a><span aria-hidden="true">·</span><a href="#find-pw">비밀번호 찾기</a></p>';
const LOGIN_WAY = { email: '이메일', kakao: '카카오', google: 'Google', apple: 'Apple', 'custom:naver': '네이버', naver: '네이버' };
const newFind = () => ({ name: '', phone: '', sent: false, code: '', err: '', result: null });
function findResult(list) {
  if (!list.length) return `<div class="card empty">${icon('user', 36)}<h3>가입된 계정을 찾지 못했어요</h3><p>가입할 때 인증한 이름·휴대폰 번호인지 확인해 주세요.</p><div class="btn-row"><button class="btn btn-ghost" data-act="findIdAgain">다시 찾기</button><a class="btn" href="#signup">회원가입</a></div></div>`;
  const ways = a => (a.providers || []).map(pv => `<span class="tag">${esc(LOGIN_WAY[pv] || pv)}${pv === 'email' ? '' : ' 로그인'}</span>`).join('');
  return `<section class="card pad stack" aria-live="polite">${secHead(`가입한 계정 ${list.length}개`)}<ul class="acct-list">${list.map(a => `<li>
      <b>${a.email ? esc(a.email) : '이메일 없이 소셜 로그인으로 가입'}</b>
      <span class="chips">${ways(a)}${a.joined ? `<span class="small muted">${esc(a.joined)} 가입</span>` : ''}</span></li>`).join('')}</ul>
    <p class="small muted">개인정보 보호를 위해 이메일 일부를 가렸어요. 소셜 로그인 계정은 그 서비스로 로그인해 주세요.</p>
    <div class="btn-row"><a class="btn" href="#login">로그인하기</a><a class="btn btn-ghost" href="#find-pw">비밀번호 찾기</a></div></section>`;
}
/* 아이디 찾기 — 포트원을 연결했으면 실제 본인인증, 아니면 체험용 인증번호(123456) */
function scrFindId() {
  const F = UI.find || (UI.find = newFind());
  let body;
  if (F.result) body = findResult(F.result);
  else if (API.identity) body = `<div class="card pad stack-lg"><p>가입할 때 인증한 휴대폰으로 본인인증하면 가입한 계정을 알려 드려요.</p><button class="btn btn-block" data-act="findIdPass">${icon('shield', 18)} 휴대폰 본인인증으로 찾기</button>${errBox(F.err)}</div>`;
  else body = `<form class="card pad stack-lg" data-submit="findIdDemo" novalidate>
      <div class="field"><label for="fi-name">이름</label><input id="fi-name" class="input" autocomplete="name" data-bind="find.name" value="${esc(F.name)}"></div>
      <div class="field"><label for="fi-phone">휴대폰 번호</label><input id="fi-phone" class="input" inputmode="tel" maxlength="13" autocomplete="tel" placeholder="010-0000-0000" data-phone data-bind="find.phone" value="${esc(F.phone)}"></div>
      ${F.sent ? `<div class="field"><label for="fi-code">인증번호</label><input id="fi-code" class="input" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="체험용 번호 123456" data-bind="find.code" value="${esc(F.code)}"></div>` : ''}
      ${errBox(F.err)}
      <button class="btn btn-block" type="submit">${F.sent ? '확인' : '인증번호 받기'}</button></form>`;
  return { mode: 'auth', title: '아이디 찾기', back: 'login', html: `<div class="auth"><div class="page-head"><h1>아이디 찾기</h1><p>오르미 아이디는 가입할 때 쓴 이메일 또는 소셜 로그인이에요.</p></div>${body}</div>` };
}
/* 비밀번호 찾기 — 가입한 이메일로 재설정 링크 (소셜 로그인 계정은 비밀번호가 없음) */
function scrFindPw() {
  const P = UI.findPw || (UI.findPw = { email: '', sent: '', err: '' });
  const body = P.sent
    ? `<div class="callout ok" role="status">${icon('checkCircle')}<div><b>재설정 메일을 보냈어요</b><p>${esc(P.sent)} 메일함에서 링크를 누르면 새 비밀번호를 정할 수 있어요. 링크는 지금 이 브라우저에서 열어 주세요.</p></div></div>
       <p class="small muted">가입된 이메일일 때만 메일이 가요. 안 오면 스팸함을 확인하고, 소셜 로그인으로 가입했다면 그 방법으로 로그인해 주세요.</p>
       <div class="btn-row"><button class="btn btn-ghost" data-act="findPwAgain">다시 보내기</button><a class="btn" href="#login">로그인으로</a></div>`
    : `<form class="card pad stack-lg" data-submit="findPwSend" novalidate><div class="field"><label for="fp-email">가입한 이메일</label><input id="fp-email" class="input" type="email" autocomplete="email" inputmode="email" placeholder="name@example.com" data-bind="findPw.email" value="${esc(P.email)}"></div>${errBox(P.err)}<button class="btn btn-block" type="submit">재설정 메일 보내기</button></form>
       <p class="small muted">이메일이 기억나지 않으면 <a class="link" href="#find-id">아이디 찾기</a>를 먼저 해 주세요.</p>`;
  return { mode: 'auth', title: '비밀번호 찾기', back: 'login', html: `<div class="auth"><div class="page-head"><h1>비밀번호 찾기</h1><p>가입한 이메일로 비밀번호 재설정 링크를 보내 드려요.</p></div>${body}</div>` };
}
/* 새 비밀번호 — 재설정 메일의 링크로 들어왔을 때만 */
function scrResetPw() {
  if (!API.recovery) return { mode: 'auth', title: '새 비밀번호', back: 'login', html: `<div class="auth"><div class="card empty">${icon('lock', 40)}<h3>링크가 만료됐거나 잘못됐어요</h3><p>비밀번호 찾기를 다시 해 주세요. 메일의 링크는 요청한 브라우저에서 열어야 해요.</p><a class="btn" href="#find-pw">비밀번호 찾기</a></div></div>` };
  const R = UI.resetPw || (UI.resetPw = { pw: '', pw2: '', err: '' });
  return { mode: 'auth', title: '새 비밀번호', html: `<div class="auth"><div class="page-head"><h1>새 비밀번호 정하기</h1><p>${esc(S.authEmail || '')}</p></div>
    <form class="card pad stack-lg" data-submit="resetPwSave" novalidate>
      <div class="field"><label for="rp-pw">새 비밀번호</label><input id="rp-pw" class="input" type="password" autocomplete="new-password" placeholder="6자 이상" data-bind="resetPw.pw" value="${esc(R.pw)}"></div>
      <div class="field"><label for="rp-pw2">새 비밀번호 확인</label><input id="rp-pw2" class="input" type="password" autocomplete="new-password" data-bind="resetPw.pw2" value="${esc(R.pw2)}"></div>
      ${errBox(R.err)}<button class="btn btn-block" type="submit">비밀번호 바꾸기</button></form></div>` };
}

/* 이메일 로그인 (이메일 → 비밀번호 → 정보 일치 확인) */
function scrLoginEmail() {
  const L = UI.login;
  const body = L.step === 1
    ? `<div class="field"><label for="le-email">이메일</label><input id="le-email" class="input${L.err ? ' is-err' : ''}" type="email" autocomplete="username" inputmode="email" placeholder="name@example.com" data-bind="login.email" value="${esc(L.email)}" autofocus></div><button class="btn btn-block" type="submit">다음</button>`
    : `<div class="row"><span class="tag">${esc(L.email)}</span><button type="button" class="link" data-act="loginEmailEdit">변경</button></div><div class="field"><label for="le-pw">비밀번호</label><input id="le-pw" class="input" type="password" autocomplete="current-password" data-bind="login.pw" value="${esc(L.pw)}" autofocus></div><button class="btn btn-block" type="submit">로그인</button>`;
  return { mode: 'auth', title: '이메일 로그인', back: 'login', html: `<div class="auth">
    ${errBox(L.err)}
    <form class="card pad stack" data-submit="loginEmail" novalidate>${body}</form>
    ${findLinks}
  </div>` };
}

/* 회원가입 */
const SU_STEPS = ['휴대폰 본인인증', '프로필', '등산 정보', '뒤풀이 취향', '비상연락처', '약관 동의'];
function newSignup(provider) {
  return { step: 0, provider: provider || null, email: '', pw: '', confirmTo: '', pass: { name: '', birth: '', gd: '', carrier: 'SKT', phone: '', sent: false, code: '', err: '' },
    nickname: '', photo: null, hue: [92, 28, 140, 200, 300, 340][Math.floor(Math.random() * 6)], region: '서울 관악구', exp: 0, pace: '보통', drink: '가볍게', menus: [], dislikes: '',
    visited: [], em: { name: '', relation: '가족', phone: '' }, terms: { svc: false, priv: false, loc: false, safe: false, mkt: false }, err: '' };
}
const termsReqOk = t => t.svc && t.priv && t.loc && t.safe;
function scrSignup() {
  const s = UI.signup || (UI.signup = newSignup(null)), p = s.pass;
  if (LIVE && !S.authId) {                                           // 실서비스: 이메일 계정부터 (소셜 로그인은 이미 계정이 있음)
    const body = s.confirmTo
      ? `<div class="callout ok">${icon('checkCircle')}<div><b>인증 메일을 보냈어요</b><p>${esc(s.confirmTo)} 메일함에서 링크를 누르면 여기서 가입을 이어갈 수 있어요.</p></div></div>`
      : `<form class="card pad stack-lg" data-submit="suAccount" novalidate>
          <div class="field"><label for="su-email">이메일</label><input id="su-email" class="input" type="email" autocomplete="email" inputmode="email" placeholder="name@example.com" data-bind="signup.email" value="${esc(s.email)}"></div>
          <div class="field"><label for="su-pw">비밀번호</label><input id="su-pw" class="input" type="password" autocomplete="new-password" placeholder="6자 이상" data-bind="signup.pw" value="${esc(s.pw)}"></div>
          <button class="btn btn-block" type="submit">다음</button></form>`;
    return { mode: 'auth', title: '회원가입', back: 'login', html: `<div class="auth"><div class="page-head"><h1>계정 만들기</h1></div>${errBox(s.err)}${body}</div>` };
  }
  const head = `<div class="wiz-head"><span class="count">${s.step + 1}/${SU_STEPS.length}</span><div class="wiz-steps">${SU_STEPS.map((_, i) => `<i class="${i <= s.step ? 'on' : ''}"></i>`).join('')}</div></div>`;
  let body = '';
  if (s.step === 0 && API.identity) {                                // 실제 휴대폰 본인인증 (포트원)
    body = `<div class="page-head"><h1>휴대폰 본인인증</h1><p>본인 명의 휴대폰으로 PASS 앱이나 문자로 인증해요. 이름·생년월일·성별은 인증 결과로 들어가요.</p></div>
    <div class="card pad stack-lg">
      ${p.verified ? `<div class="callout ok">${icon('checkCircle')}<div><b>${esc(p.name)}님 · ${p.birthYear}년생 · 인증 완료${p.test ? ' (테스트)' : ''}</b><p>다시 인증하려면 아래 버튼을 눌러 주세요.</p></div></div>` : ''}
      <ul class="ledger"><li>만 19세 이상만 가입할 수 있어요.</li><li>한 사람당 한 계정만 만들 수 있어요.</li><li>인증 정보는 가입 확인과 참가 조건 비교에만 써요.</li></ul>
      <button class="btn btn-block" data-act="passStart">${icon('shield', 18)} ${p.verified ? '다시 인증하기' : '휴대폰 본인인증 하기'}</button>
      ${errBox(p.err)}
    </div>`;
  } else if (s.step === 0) {
    body = `<div class="page-head"><h1>휴대폰 본인인증</h1></div>
    <div class="card pad stack-lg">
      <div class="field"><label for="su-name">이름</label><input id="su-name" class="input" autocomplete="name" data-bind="signup.pass.name" value="${esc(p.name)}"></div>
      <div class="field"><label for="su-birth">생년월일 · 성별</label><div class="input-row"><input id="su-birth" class="input" inputmode="numeric" maxlength="6" placeholder="YYMMDD" data-bind="signup.pass.birth" value="${esc(p.birth)}"><input id="su-gd" class="input" style="flex:0 0 60px;text-align:center" inputmode="numeric" maxlength="1" placeholder="●" aria-label="주민등록번호 뒷자리 첫 숫자" data-bind="signup.pass.gd" value="${esc(p.gd)}"><span class="muted" style="align-self:center;letter-spacing:2px" aria-hidden="true">●●●●●●</span></div></div>
      <div class="field"><label for="su-phone">휴대폰 번호</label><div class="input-row"><select id="su-carrier" class="select" style="flex:0 0 104px" aria-label="통신사" data-bind="signup.pass.carrier">${CARRIERS.map(c => `<option${c === p.carrier ? ' selected' : ''}>${c}</option>`).join('')}</select><input id="su-phone" class="input" inputmode="tel" autocomplete="tel" maxlength="13" placeholder="010-0000-0000" data-phone data-bind="signup.pass.phone" value="${esc(p.phone)}"></div></div>
      <button class="btn btn-ghost" data-act="passSend">${p.sent ? '인증번호 다시 받기' : '인증번호 받기'}</button>
      ${p.sent ? `<div class="field"><label for="su-code">인증번호</label><div class="input-row"><input id="su-code" class="input" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="체험용 번호 123456" data-bind="signup.pass.code" value="${esc(p.code)}"><button class="btn" data-act="passVerify">확인</button></div></div>` : ''}
      ${errBox(p.err)}
    </div>
    ${demoBox('<p>휴대폰 010-1234-5678로 인증하면 이미 가입된 회원으로 처리돼요.</p>')}`;
  } else if (s.step === 1) {
    body = `<div class="page-head"><h1>프로필</h1></div>
    <div class="card pad stack-lg">
      <div class="row" style="gap:16px">${avatar({ nickname: s.nickname || '오', hue: s.hue, photo: s.photo }, 'lg')}<div class="row-wrap"><label class="btn btn-ghost btn-sm" for="su-photo">${icon('camera', 16)} 사진 선택</label>${s.photo ? '<button class="btn btn-soft btn-sm" data-act="set" data-path="signup.photo" data-val="null">지우기</button>' : ''}</div><input id="su-photo" type="file" accept="image/*" class="sr" data-change="suPhoto"></div>
      <div class="field"><label for="su-nick">닉네임</label><input id="su-nick" class="input" maxlength="10" placeholder="2~10자" data-bind="signup.nickname" value="${esc(s.nickname)}"></div>
      <div class="field"><label for="su-region">활동 지역</label><select id="su-region" class="select" data-bind="signup.region">${REGIONS.map(r => `<option${r === s.region ? ' selected' : ''}>${r}</option>`).join('')}</select></div>
    </div>`;
  } else if (s.step === 2) {
    body = `<div class="page-head"><h1>등산 정보</h1></div>
    <div class="card pad stack-lg"><div class="field"><span class="label">등산 경력</span>${chipsSel('signup.exp', EXP.map((l, i) => [i, l]), s.exp, { num: true })}</div><div class="field"><span class="label">평소 페이스</span>${segSel('signup.pace', PACES, s.pace)}</div>
      <div class="field"><span class="label">다녀온 산 <span class="muted">(선택 · 여러 개)</span></span>${chipsSel('signup.visited', MOUNTAINS.map(x => [x.id, x.name]), s.visited, { multi: true })}</div></div>`;
  } else if (s.step === 3) {
    body = `<div class="page-head"><h1>뒤풀이 취향</h1></div>
    <div class="card pad stack-lg"><div class="field"><span class="label">음주</span>${segSel('signup.drink', DRINK_PREF, s.drink)}</div><div class="field"><span class="label">좋아하는 메뉴</span>${chipsSel('signup.menus', MENUS, s.menus, { multi: true })}</div><div class="field"><label for="su-dis">못 먹는 것</label><input id="su-dis" class="input" placeholder="예: 해산물, 오이" data-bind="signup.dislikes" value="${esc(s.dislikes)}"></div></div>`;
  } else if (s.step === 4) {
    body = `<div class="page-head"><h1>비상연락처</h1><p>다른 회원에게 공개되지 않아요.</p></div>
    <div class="card pad stack-lg"><div class="field"><label for="su-emn">이름</label><input id="su-emn" class="input" data-bind="signup.em.name" value="${esc(s.em.name)}"></div><div class="field"><span class="label">관계</span>${segSel('signup.em.relation', ['가족', '친구', '동료', '기타'], s.em.relation)}</div><div class="field"><label for="su-emp">휴대폰 번호</label><input id="su-emp" class="input" inputmode="tel" maxlength="13" placeholder="010-0000-0000" data-phone data-bind="signup.em.phone" value="${esc(s.em.phone)}"></div></div>`;
  } else {
    const t = s.terms, all = termsReqOk(t) && t.mkt;
    const row = (k, req, label) => `<label class="check"><input type="checkbox" ${t[k] ? 'checked' : ''} data-change="suTerm" data-k="${k}"><span><b>${req ? '(필수)' : '(선택)'}</b> ${label}</span></label>`;
    body = `<div class="page-head"><h1>약관 동의</h1></div>
    <div class="card pad stack"><label class="check"><input type="checkbox" ${all ? 'checked' : ''} data-change="suAll"><span><b>전체 동의</b></span></label><hr class="divider">
      ${row('svc', true, '서비스 이용약관')}${row('priv', true, '개인정보 수집·이용')}${row('loc', true, '위치기반 서비스')}${row('safe', true, '안전 수칙 (성희롱·음주 강요·노쇼 시 이용 제한)')}${row('mkt', false, '이벤트·혜택 알림')}</div>`;
  }
  const err = s.err ? `<div class="wiz-err">${errBox(s.err)}</div>` : '';   // 오류는 '다음' 버튼 바로 위에
  const foot = s.step === 0 && !(API.identity && s.pass.verified) ? '' : s.step === 0 ? `<div class="wiz-foot">${err}<button class="btn btn-block" data-act="suNext">다음</button></div>` : `<div class="wiz-foot">${err}<button class="btn btn-ghost" data-act="suPrev">이전</button><button class="btn" data-act="suNext">${s.step === 5 ? '가입 완료' : '다음'}</button></div>`;
  return { mode: 'auth', title: '회원가입', back: 'login', html: `<div class="auth">${head}${foot ? '' : errBox(s.err)}${body}${foot}</div>` };
}

/* 가입 완료 */
function scrSignupDone() {
  const u = me();
  return { mode: 'auth', title: '가입 완료', html: `<div class="auth">
    <div class="card new-badge-big"><div class="medal"><b>NEW<br>MEMBER</b></div><h1 style="font-size:24px;font-weight:600">${esc(u.nickname)}님, 환영해요!</h1></div>
    <a class="btn btn-block" href="#home">번개 찾으러 가기</a></div>` };
}

/* ======================= 번개 찾기 ======================= */
/* 번개 목록 — 내 조건에 맞는 번개만 · 필터(산·날짜·메뉴·난이도) */
const DATE_LABEL = { all: '날짜', today: '오늘', tomorrow: '내일', weekend: '이번 주말' };
const alertKey = F => [F.m, F.date, F.menu, F.level, F.course].join('|');
function scrHome() {
  const u = me(), F = UI.filters, now = Date.now();
  let list = S.meetups.filter(m => m.status === 'open' && m.start > now && (now < deadline(m) || roleIn(m)));
  if (F.m !== 'all') list = list.filter(m => m.m === F.m);
  if (F.course) list = list.filter(m => m.course === F.course);
  if (F.date === 'today') list = list.filter(m => dayDiff(m.start) === 0);
  else if (F.date === 'tomorrow') list = list.filter(m => dayDiff(m.start) === 1);
  else if (F.date === 'weekend') list = list.filter(m => isThisWeekend(m.start));
  if (F.menu !== 'all') list = list.filter(m => (m.party.mode === 'fixed' ? m.party.menu === F.menu : m.party.candidates.includes(F.menu)));
  if (F.level) list = list.filter(m => m.level === F.level);
  list.sort((a, b) => a.start - b.start);
  const okList = list.filter(m => roleIn(m) || checksFor(u, m).every(c => c.ok));
  const hidden = list.length - okList.length, shown = UI.showHidden ? list : okList;
  const alertOn = S.alerts.some(a => a.u === u.id && a.key === alertKey(F));
  const html = `
  <div class="chips scroll" role="group" aria-label="필터">
    ${[['all', '전체'], ...MOUNTAINS.map(m => [m.id, m.name])].map(([v, l]) => `<button class="chip${F.m === v ? ' on' : ''}" aria-pressed="${F.m === v}" data-act="set" data-path="filters.m" data-val="${v}">${l}</button>`).join('')}
    <span class="chip-sep" aria-hidden="true"></span>
    <button class="chip${F.date !== 'all' ? ' on' : ''}" data-act="pickDate">${DATE_LABEL[F.date]} ${icon('chevD', 14)}</button>
    <button class="chip${F.menu !== 'all' ? ' on' : ''}" data-act="pickMenu">${F.menu === 'all' ? '뒤풀이 메뉴' : esc(F.menu)} ${icon('chevD', 14)}</button>
    <button class="chip${F.level ? ' on' : ''}" data-act="pickLevel">${F.level ? LEVELS[F.level] : '난이도'} ${icon('chevD', 14)}</button>
    ${F.course ? `<button class="chip on" data-act="set" data-path="filters.course" data-val="null">${esc(COURSE[F.course].short)} ${icon('x', 14)}</button>` : ''}
  </div>
  <div class="result-line"><span>내 조건에 맞는 번개 <b class="num">${okList.length}</b>개</span><span class="spacer"></span>${hidden ? `<button class="link" data-act="set" data-path="showHidden" data-val="${!UI.showHidden}">${UI.showHidden ? '맞는 번개만 보기' : `조건이 안 맞는 ${hidden}개 보기`}</button>` : ''}</div>
  ${shown.length ? `<div class="mlist">${shown.map(m => meetupCard(m)).join('')}</div>` : `
  <div class="card empty">${icon('mountain', 40)}<h3>조건에 맞는 번개가 없어요</h3>
    <div class="btn-row" style="width:100%;max-width:420px"><button class="btn" data-act="createFromFilter">${icon('plus', 18)} 직접 만들기</button><button class="btn ${alertOn ? 'btn-ok' : 'btn-ghost'}" data-act="toggleAlert">${icon('bell', 18)} ${alertOn ? '알림 받는 중' : '알림 받기'}</button></div>
    <button class="link" data-act="resetFilters">필터 초기화</button></div>`}`;
  return { title: '번개 찾기', tab: 'home', html };
}

function reportMini(r) {
  return `<div class="rep-mini"><div class="chips">${r.tags.map(tagChip).join('')}<span class="when-tiny">${rel(r.at)}</span></div>${r.text ? `<p>${esc(r.text)}</p>` : ''}</div>`;
}

/* 모임 정보 — 항목마다 아이콘 · 라벨 · 값을 같은 규격으로. o.when: 일시·집결 포함, o.host/o.status: false면 숨김 */
function meetInfo(m, o = {}) {
  const u = me(), host = S.users[m.host], conf = confirmed(m), cd = m.cond, menu = partyMenu(m);
  const ck = checksFor(u, m), ok = ck.every(x => x.ok), reached = conf.length >= m.min, left = deadline(m) - Date.now();
  const conds = [cd.ages.length ? cd.ages.join('·') : '', cd.gender !== '무관' ? cd.gender : '', cd.mix === 'half' && cd.gender === '무관' ? '남녀 반반' : '', cd.minScore ? `${cd.minScore}점 이상` : '',
    cd.allowNew === false ? 'NEW MEMBER 제외' : '', expOf(cd.exp) ? `경력 ${EXP_COND[expOf(cd.exp)]}` : '', cd.noShowBan ? '최근 3개월 노쇼 없는 회원' : ''].filter(Boolean);
  const gear = (m.extras.gear || '').split(/[,，]/).map(s => s.trim()).filter(Boolean);
  const tags = list => `<span class="chips">${list.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</span>`;
  const item = (ic, label, value, extra = '') => `<div class="ii"><span class="ii-ic">${icon(ic, 18)}</span><div class="ii-b"><span class="ii-label">${label}</span><div class="ii-v">${value}</div>${extra}</div></div>`;
  const items = [];
  if (o.when) items.push(item('calendar', '일시 · 집결', dateFull(m.start), `<span class="ii-sub">${esc(m.meet)}</span>`));
  items.push(item('shield', '참가 조건', conds.length ? tags(conds) : '누구나',
    o.status === false ? '' : `<span class="ii-status ${ok ? 'ok' : 'bad'}">${icon(ok ? 'checkCircle' : 'xCircle', 14)} ${ok ? '참가할 수 있어요' : `${esc(ck.filter(x => !x.ok).map(x => x.k).join('·'))} 조건이 맞지 않아요`}</span>`));
  items.push(item('users', '인원', `${conf.length}/${m.max}명 · ${m.join === 'first' ? '선착순' : '승인제'}`,
    `<div class="meter${reached ? '' : ' low'}" role="img" aria-label="${m.max}명 중 ${conf.length}명 확정, 최소 ${m.min}명"><i style="width:${Math.min(100, conf.length / m.max * 100).toFixed(0)}%"></i><span class="meter-min" style="left:${(m.min / m.max * 100).toFixed(0)}%"></span></div><span class="ii-sub">${m.extras.autoCancel === false ? `최소 ${m.min}명 · 덜 모여도 출발해요` : `최소 ${m.min}명이 모이면 출발해요 · 마감까지 덜 모이면 자동 취소`}</span>`));
  items.push(item('clock', '모집 마감', whenShort(deadline(m)), `<span class="ii-sub">${left > 0 ? rel(deadline(m)).replace(' 후', ' 남았어요') : '모집이 끝났어요'}</span>`));
  items.push(m.party.mode === 'none' ? item('utensils', '뒤풀이', '뒤풀이 없음', '<span class="ii-sub">하산 후 바로 헤어져요</span>')
    : item('utensils', '뒤풀이', menu ? esc(menu) : '메뉴 투표 중', `<span class="ii-sub">1인 약 ${won(m.party.cost)} · ${esc(splitOf(m.party.split))} · 참석 ${m.party.attend === 'required' ? '필수' : '선택'}</span>`));
  items.push(item('camera', '사진 촬영', PHOTO_LABEL[m.extras.photo] || PHOTO_LABEL.ask));
  if (gear.length) items.push(item('backpack', '준비물', tags(gear)));
  const hostRow = o.host === false ? '' : `<div class="host-row">${avatar(host, 'md')}<div class="hr-t"><span class="ii-label">호스트</span><b>${esc(host.nickname)}</b></div>${scoreChip(host)}</div>`;
  return `<section class="card pad meet-info">${hostRow}<div class="info-grid${items.length % 2 ? ' odd' : ''}">${items.join('')}</div></section>`;
}

/* 번개 상세 */
function scrMeetup({ id }) {
  const m = meet(id); if (!m) return notFound();
  const u = me(), c = COURSE[m.course], mt = MOUNTAIN[m.m], role = roleIn(m);
  const ok = checksFor(u, m).every(x => x.ok), conf = confirmed(m), pend = pendingOf(m);
  const w = weatherOf(m.m, m.start), late = endOf(m) + 30 * MIN > w.sunset || m.start < w.sunrise;
  const reps = S.reports.filter(r => r.m === m.m).sort((a, b) => b.at - a.at), creps = reps.filter(r => r.course === m.course);
  const full = conf.length >= m.max, closed = Date.now() > deadline(m);
  const tags = [m.extras.beginner && '초보 환영', m.extras.dog && '반려견 가능'].filter(Boolean);
  let cta;
  if (m.status === 'cancelled') cta = `<div class="callout bad">${icon('xCircle')}<div><b>취소된 번개예요</b><p>${esc(m.cancelReason || '호스트가 번개를 취소했어요.')}</p></div></div>`;
  else if (m.status === 'done') cta = `<div class="btn-row"><a class="btn" href="#review-${m.id}">${icon('star', 18)} ${m.reviewed ? '평가 보기' : '산행 후 평가'}</a><a class="btn btn-ghost" href="#chat-${m.id}">채팅방</a></div>`;
  else if (role === 'host') cta = `<div class="btn-row"><a class="btn" href="#manage-${m.id}">${icon('users', 18)} 참가 신청 관리${pend.length ? ` (${pend.length})` : ''}</a><a class="btn btn-ghost" href="#chat-${m.id}">채팅방</a></div>`;
  else if (role === 'ok') cta = `<div class="btn-row"><a class="btn" href="#chat-${m.id}">${icon('message', 18)} 채팅방 입장</a><button class="btn btn-ghost" data-act="cancelJoin" data-id="${m.id}">참가 취소</button></div>`;
  else if (role === 'wait') cta = `${demoBox(`<div class="btn-row"><button class="btn btn-ok" data-act="simHost" data-id="${m.id}" data-val="1">호스트가 승인</button><button class="btn btn-danger" data-act="simHost" data-id="${m.id}" data-val="0">호스트가 거절</button></div>`)}<div class="btn-row"><button class="btn" disabled>${icon('clock', 18)} 승인 대기 중</button><button class="btn btn-ghost" data-act="cancelJoin" data-id="${m.id}">신청 취소</button></div>`;
  else if (role === 'no') cta = `<div class="callout bad">${icon('xCircle')}<div><b>참가가 거절된 번개예요</b></div></div><a class="btn btn-block" href="#home">다른 번개 찾기</a>`;
  else if (!ok) cta = `<button class="btn btn-block" disabled>${icon('lock', 18)} 참가 조건이 맞지 않아요</button>`;
  else if (full) cta = '<button class="btn btn-block" disabled>정원이 다 찼어요</button>';
  else if (mixFull(m, u)) cta = `<button class="btn btn-block" disabled>남녀 반반 번개라 ${mixFull(m, u)} 자리가 다 찼어요</button>`;
  else if (closed) cta = '<button class="btn btn-block" disabled>모집이 마감됐어요</button>';
  else cta = `<button class="btn btn-block" data-act="applyJoin" data-id="${m.id}">${icon('bolt', 18)} 참가 신청</button>`;

  const html = `
  <article class="card hero-card">
    <div class="map-wrap">${courseMap(c, { meet: m.meet, reports: creps.filter(r => Date.now() - r.at < 6 * HOUR) })}</div>
    <div class="hero-body">
      <p class="mcard-top"><span class="mtag">${mt.name}</span><span class="when">${dateFull(m.start)}</span>${statusPill(m, role)}</p>
      <h1>${esc(m.title)}</h1>
      <p class="meet-line">${icon('pin', 15)} ${esc(m.meet)} 집결</p>
      ${m.extras.intro ? `<p>${esc(m.extras.intro)}</p>` : ''}
      ${tags.length ? `<div class="chips">${tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>` : ''}
    </div>
    <div class="facts facts-3"><div><span>거리</span><b>${c.dist}km</b></div><div><span>예상 시간</span><b>${durLabel(c.min)}</b></div><div><span>난이도</span><b>${LEVELS[m.level]}</b></div></div>
  </article>
  ${meetInfo(m)}
  <section class="card pad sec">${secHead(`참가자 ${conf.length}명`)}${peopleAvatars(conf, m)}</section>
  <section class="card pad sec">${secHead('산 상황', `<a class="link" href="#reports-${m.m}">제보 더 보기 ${icon('chevR', 14)}</a>`)}
    ${wxLine(m.m, m.start)}
    ${late ? `<p class="warn-text">${icon('sunset', 15)} 어두울 때 걷는 구간이 있어요. 헤드랜턴을 챙기세요.</p>` : ''}
    ${(creps.length ? creps : reps).slice(0, 2).map(reportMini).join('')}
    <a class="link" href="#gear-${m.m}">${icon('backpack', 14)} 준비물 추천</a>
  </section>
  <div class="cta-bar">${cta}</div>`;
  return { title: '번개 상세', tab: 'home', back: 'home', html };
}

/* ======================= 번개 만들기 ======================= */
const CR_STEPS = ['기본 정보', '산행 스타일', '인원·참가 조건', '참가 방식', '뒤풀이', '기타'];
const PHOTO_LABEL = { ok: '단체 사진 찍어요', ask: '원하는 사람만 찍어요', no: '사진은 찍지 않아요' };
function newDraft(p = {}) {
  const mid = p.m || 'gwanak', cs = coursesOf(mid), cid = p.course || (cs[1] || cs[0]).id;
  return Object.assign({ owner: (me() || {}).id, editId: null, step: 0, m: mid, course: cid, date: isoDate(slot(daysUntil(6), 9)), time: '09:00', meet: meetFor(cid), title: '', level: COURSE[cid].level, pace: '보통', summit: '정상까지',
    min: 3, max: 6, ages: [], gender: '무관', mix: 'any', minScore: 0, allowNew: true, exp: 0, noShowBan: false, join: 'first', deadlineH: 3, autoCancel: true,
    partyMode: 'fixed', menu: '파전·막걸리', candidates: ['파전·막걸리', '국밥'], attend: 'optional', drink: '가볍게 한두 잔', cost: 15000, split: 'N빵',
    gear: '', dog: false, beginner: true, photo: 'ask', intro: '', err: '' }, p);
}
function draftFrom(m) {
  return newDraft({ editId: m.id, m: m.m, course: m.course, date: isoDate(m.start), time: hm(m.start), meet: m.meet, title: m.title, level: m.level, pace: m.pace, summit: m.summit, min: m.min, max: m.max,
    ages: [...m.cond.ages], gender: m.cond.gender, minScore: m.cond.minScore, allowNew: m.cond.allowNew !== false, exp: expOf(m.cond.exp), mix: m.cond.mix || 'any', noShowBan: !!m.cond.noShowBan,
    join: m.join, deadlineH: m.deadlineH, autoCancel: m.extras.autoCancel !== false, partyMode: m.party.mode,
    menu: m.party.menu || '파전·막걸리', candidates: m.party.candidates.length ? [...m.party.candidates] : ['파전·막걸리', '국밥'], drink: m.party.drink || '가볍게 한두 잔', cost: m.party.cost, split: splitOf(m.party.split), attend: m.party.attend || 'optional',
    gear: m.extras.gear, dog: m.extras.dog, beginner: m.extras.beginner, photo: m.extras.photo || 'ask', intro: m.extras.intro });
}
const autoTitle = dr => `${dayLabel(fromInputs(dr.date, dr.time))} ${MOUNTAIN[dr.m].name} ${COURSE[dr.course].short} 번개`;
const stepper = (path, val, label) => `<div class="stepper" role="group" aria-label="${label}"><button type="button" data-act="stepNum" data-path="${path}" data-val="-1" aria-label="${label} 줄이기">−</button><output class="num">${val}명</output><button type="button" data-act="stepNum" data-path="${path}" data-val="1" aria-label="${label} 늘리기">+</button></div>`;

/* 번개 작성 (단계별 입력) */
function scrCreate() {
  if (UI.draft && UI.draft.owner !== me().id) UI.draft = null;      // 다른 계정이 쓰던 초안은 버림
  const dr = UI.draft || (UI.draft = newDraft());
  const head = `<div class="wiz-head"><span class="count">${dr.step + 1}/${CR_STEPS.length} · ${CR_STEPS[dr.step]}</span><div class="wiz-steps">${CR_STEPS.map((_, i) => `<i class="${i <= dr.step ? 'on' : ''}"></i>`).join('')}</div></div>`;
  let body = '';
  if (dr.step === 0) {
    body = `<div class="field"><span class="label">산</span>${chipsSel('draft.m', MOUNTAINS.map(x => [x.id, x.name]), dr.m, { act: 'draftMountain' })}</div>
    <div class="field"><span class="label">코스</span><div class="stack" style="gap:8px">${coursesOf(dr.m).map(x => `<button type="button" class="opt-card" aria-pressed="${dr.course === x.id}" data-act="draftCourse" data-val="${x.id}"><span><b>${esc(x.name)}</b><span class="r">${x.dist}km · ${durLabel(x.min)} · ${LEVELS[x.level]}</span></span>${dr.course === x.id ? icon('checkCircle', 20, 'ok-ic') : ''}</button>`).join('')}</div></div>
    <div class="grid-2"><div class="field"><label for="cr-date">날짜</label><input id="cr-date" type="date" class="input" min="${isoDate(Date.now())}" data-bind="draft.date" data-live="crTitleHint" value="${dr.date}"></div><div class="field"><label for="cr-time">집결 시간</label><input id="cr-time" type="time" class="input" step="600" data-bind="draft.time" data-live="crTitleHint" value="${dr.time}"></div></div>
    <div class="field"><span class="label">집결 장소</span>${chipsSel('draft.meet', MEET_POINTS[dr.m], dr.meet)}</div>
    <div class="field"><label for="cr-title">번개 제목 <span class="muted">(선택)</span></label><input id="cr-title" class="input" maxlength="30" placeholder="${esc(autoTitle(dr))}" aria-describedby="cr-title-hint" data-bind="draft.title" value="${esc(dr.title)}"><p class="small muted" id="cr-title-hint">비워 두면 예시 제목으로 등록돼요.</p></div>`;
  } else if (dr.step === 1) {
    body = `<div class="field"><span class="label">난이도</span>${segSel('draft.level', [[1, '쉬움'], [2, '보통'], [3, '어려움']], dr.level, { num: true })}</div>
    <div class="field"><span class="label">페이스</span>${segSel('draft.pace', PACES, dr.pace)}</div>
    <div class="field"><span class="label">목표</span>${segSel('draft.summit', SUMMIT, dr.summit)}</div>`;
  } else if (dr.step === 2) {
    body = `<div class="field"><span class="label">인원</span><div class="row-wrap" style="gap:12px 20px"><span class="row">최소 ${stepper('draft.min', dr.min, '최소 인원')}</span><span class="row">최대 ${stepper('draft.max', dr.max, '최대 인원')}</span></div></div>
    <div class="field"><span class="label">나이대</span>${chipsSel('draft.ages', AGES, dr.ages, { multi: true })}</div>
    <div class="field"><span class="label">성별</span>${segSel('draft.gender', GENDER_COND, dr.gender)}</div>
    ${dr.gender === '무관' ? `<div class="field"><span class="label">혼성 비율</span>${segSel('draft.mix', [['any', '상관없음'], ['half', '남녀 반반']], dr.mix)}${dr.mix === 'half' ? `<p class="small">한 성별은 최대 ${Math.ceil(dr.max / 2)}명까지 참가할 수 있어요.</p>` : ''}</div>` : ''}
    <div class="field"><label for="cr-score">최소 매너 점수 <b class="num" id="cr-score-v" style="margin-left:auto">${dr.minScore ? `${dr.minScore}점 이상` : '무관'}</b></label><input id="cr-score" type="range" class="range" min="0" max="90" step="5" value="${dr.minScore}" data-bind="draft.minScore" data-num data-live="rangeLive">
      <div class="set-row"><div class="t"><b>NEW MEMBER도 받기</b></div>${sw('cr-new', dr.allowNew, 'bindToggle', 'data-path="draft.allowNew"', 'NEW MEMBER도 받기')}</div></div>
    <div class="field"><span class="label">경력</span>${chipsSel('draft.exp', EXP_COND.map((l, i) => [i, l]), dr.exp, { num: true })}</div>
    <div class="card" style="padding:0 16px"><div class="set-row"><div class="t"><b>노쇼 이력자 제외</b><span>최근 3개월 안에 노쇼 기록이 있는 회원은 참가할 수 없어요</span></div>${sw('cr-noshow', dr.noShowBan, 'bindToggle', 'data-path="draft.noShowBan"', '노쇼 이력자 제외')}</div></div>`;
  } else if (dr.step === 3) {
    body = `<div class="field"><span class="label">참가 방식</span>${segSel('draft.join', [['first', '선착순'], ['approval', '승인제']], dr.join)}</div>
    <div class="field"><span class="label">모집 마감</span>${chipsSel('draft.deadlineH', [[1, '출발 1시간 전'], [3, '3시간 전'], [6, '6시간 전'], [12, '12시간 전'], [24, '하루 전']], dr.deadlineH, { num: true })}</div>
    <div class="card" style="padding:0 16px"><div class="set-row"><div class="t"><b>최소 인원 미달 시 자동 취소</b><span>마감까지 ${dr.min}명이 안 모이면 취소돼요. 끄면 적게 모여도 진행해요.</span></div>${sw('cr-auto', dr.autoCancel, 'bindToggle', 'data-path="draft.autoCancel"', '최소 인원 미달 시 자동 취소')}</div></div>`;
  } else if (dr.step === 4) {
    const none = dr.partyMode === 'none';
    body = `<div class="field"><span class="label">뒤풀이</span>${segSel('draft.partyMode', [['fixed', '메뉴 지정'], ['vote', '참가자 투표'], ['none', '뒤풀이 없음']], dr.partyMode)}</div>
    ${none ? '<p class="small">하산 후 바로 헤어져요. 메뉴·음주·비용은 정하지 않아요.</p>' : `${dr.partyMode === 'fixed' ? `<div class="field">${chipsSel('draft.menu', MENUS, dr.menu)}</div>` : `<div class="field"><span class="label">투표 후보</span>${chipsSel('draft.candidates', MENUS, dr.candidates, { multi: true })}</div>`}
    <div class="field"><span class="label">뒤풀이 참석</span>${segSel('draft.attend', [['optional', '선택 (원하는 사람만)'], ['required', '필수 (모두 함께)']], dr.attend)}</div>
    <div class="field"><span class="label">음주</span>${segSel('draft.drink', DRINK_OPT, dr.drink)}</div>
    <div class="grid-2"><div class="field"><label for="cr-cost">1인 예상 비용 (원)</label><input id="cr-cost" type="number" class="input" min="0" step="1000" inputmode="numeric" data-bind="draft.cost" data-num value="${dr.cost}"></div><div class="field"><span class="label">정산</span>${segSel('draft.split', SPLIT, dr.split)}</div></div>`}`;
  } else {
    body = `<div class="field"><label for="cr-gear">준비물</label><input id="cr-gear" class="input" placeholder="예: 아이젠, 헤드랜턴, 물 1L" data-bind="draft.gear" value="${esc(dr.gear)}"></div>
    <div class="card" style="padding:0 16px"><div class="set-row"><div class="t"><b>초보 환영</b></div>${sw('cr-beg', dr.beginner, 'bindToggle', 'data-path="draft.beginner"', '초보 환영')}</div><div class="set-row"><div class="t"><b>반려견 동반 가능</b></div>${sw('cr-dog', dr.dog, 'bindToggle', 'data-path="draft.dog"', '반려견 동반 가능')}</div></div>
    <div class="field"><span class="label">사진 촬영</span>${segSel('draft.photo', Object.entries(PHOTO_LABEL), dr.photo)}</div>
    <div class="field"><label for="cr-intro">소개</label><textarea id="cr-intro" class="textarea" maxlength="200" placeholder="코스 분위기, 쉬어 가는 곳 등을 알려 주세요" data-bind="draft.intro">${esc(dr.intro)}</textarea></div>`;
  }
  const html = `${head}<div class="card pad stack-lg">${body}</div>
    <div class="wiz-foot">${dr.err ? `<div class="wiz-err">${errBox(dr.err)}</div>` : ''}${dr.step > 0 ? '<button class="btn btn-ghost" data-act="crPrev">이전</button>' : (dr.editId ? `<a class="btn btn-ghost" href="#manage-${dr.editId}">취소</a>` : '')}<button class="btn" data-act="crNext">${dr.step === CR_STEPS.length - 1 ? '미리보기' : '다음'}</button></div>`;
  return { title: dr.editId ? '번개 수정' : '번개 만들기', tab: 'create', back: dr.editId ? `manage-${dr.editId}` : null, html };
}
function draftToMeetup(dr) {
  const u = me(), old = dr.editId ? meet(dr.editId) : null;
  return {
    id: dr.editId || 'preview', title: dr.title.trim() || autoTitle(dr), m: dr.m, course: dr.course, start: fromInputs(dr.date, dr.time), meet: dr.meet,
    level: Number(dr.level), pace: dr.pace, summit: dr.summit, min: dr.min, max: dr.max,
    cond: { ages: [...dr.ages], gender: dr.gender, minScore: Number(dr.minScore), allowNew: !!dr.allowNew, exp: Number(dr.exp), mix: dr.gender === '무관' ? dr.mix : 'any', noShowBan: !!dr.noShowBan },
    join: dr.join, deadlineH: Number(dr.deadlineH),
    party: { mode: dr.partyMode, menu: dr.partyMode === 'fixed' ? dr.menu : null, candidates: dr.partyMode === 'vote' ? [...dr.candidates] : [], votes: old && old.party.mode === 'vote' ? old.party.votes : {},
      drink: dr.partyMode === 'none' ? '' : dr.drink, cost: dr.partyMode === 'none' ? 0 : Math.max(0, Number(dr.cost) || 0), split: dr.partyMode === 'none' ? '' : dr.split, attend: dr.partyMode === 'none' ? '' : dr.attend },
    extras: { gear: dr.gear, dog: !!dr.dog, beginner: !!dr.beginner, intro: dr.intro, photo: dr.photo, autoCancel: !!dr.autoCancel },
    host: u.id, members: old ? old.members : [{ u: u.id, s: 'ok', at: Date.now() }], status: 'open', cancelReason: '', chat: old ? old.chat : [],
    day: old ? old.day : { att: {}, started: false, descended: false, overdue: false, safety: null, noShow: [], food: null, startedAt: null }, reviewed: false, createdAt: old ? old.createdAt : Date.now()
  };
}

/* 미리보기·등록 */
function scrPreview() {
  const dr = UI.draft; if (!dr) { go('create', true); return null; }
  const pm = draftToMeetup(dr);
  const html = `<div class="mlist" style="grid-template-columns:minmax(0,1fr)">${meetupCard(pm, { static: true })}</div>
    ${meetInfo(pm, { when: true, host: false, status: false })}
    <div class="cta-bar"><div class="btn-row"><button class="btn btn-ghost" data-act="crEdit">수정하기</button><button class="btn" data-act="publish">${dr.editId ? '수정 완료' : '등록하기'}</button></div></div>`;
  return { title: '미리보기', tab: 'create', back: 'create', html };
}

/* ======================= 산 지도·제보 ======================= */
function mtHeader(mid, tab) {
  const mt = MOUNTAIN[mid], w = weatherOf(mid), now = Date.now();
  const repN = S.reports.filter(r => r.m === mid && now - r.at < 3 * HOUR).length;
  return `<div class="mt-head">${mountainArt(mid).replace('<svg ', '<svg class="ridge-mini" ')}<h1>${mt.name}<small>${mt.height}m</small></h1><p class="wx-items"><span>${icon(wxIcon(w.cond), 16)} <b>${w.t}°C</b></span><span>정상 체감 <b>${w.feels}°C</b></span><span>일몰 <b>${hm(w.sunset)}</b></span><span>${w.live ? 'Open-Meteo 예보' : '평년 기준 추정'}</span></p></div>
  <nav class="tabs" aria-label="${mt.name} 메뉴"><a href="#reports-${mid}"${tab === 'reports' ? ' aria-current="page"' : ''}>실시간 제보${repN ? ` <span class="cnt">${repN}</span>` : ''}</a><a href="#courses-${mid}"${tab === 'courses' ? ' aria-current="page"' : ''}>코스</a><a href="#gear-${mid}"${tab === 'gear' ? ' aria-current="page"' : ''}>준비물</a></nav>`;
}

/* 산 선택 */
function scrMountains() {
  const now = Date.now();
  const cards = MOUNTAINS.map(mt => {
    const repN = S.reports.filter(r => r.m === mt.id && now - r.at < 3 * HOUR).length, w = weatherOf(mt.id);
    const open = S.meetups.filter(m => m.m === mt.id && m.status === 'open' && m.start > now).length;
    return `<a class="mt-card" href="#reports-${mt.id}"><div class="art">${mountainArt(mt.id)}</div><div class="body"><h2>${mt.name}<small>${mt.height}m</small></h2><p class="stat-row"><span>제보 <b>${repN}</b></span><span>번개 <b>${open}</b></span><span>${icon(wxIcon(w.cond), 14)} <b>${w.t}°C</b></span></p></div></a>`;
  }).join('');
  const html = `<div class="page-head"><h1>어느 산으로 갈까요?</h1></div><div class="mt-cards">${cards}</div>
    <button class="fab" data-act="pickReportMountain">${icon('megaphone', 20)} 제보 올리기</button>`;
  return { title: '산 지도·제보', tab: 'mountains', html };
}

function reportItem(r) {
  const u = S.users[r.u], cur = me(), old = Date.now() - r.at > 3 * HOUR, mine = r.helpful.includes(cur.id), cnt = r.helpful.length + (r.extra || 0);
  return `<article class="rep${old ? ' is-old' : ''}">${avatar(u)}<div class="rep-body">
    <p class="rep-meta"><b>${esc(u.nickname)}</b><span>${esc(r.place)}</span><span aria-hidden="true">·</span><time>${rel(r.at)}</time></p>
    <div class="chips">${r.tags.map(tagChip).join('')}</div>
    ${r.text ? `<p class="rep-text">${esc(r.text)}</p>` : ''}
    ${r.photo ? `<div class="rep-photo">${/^(data:|https?:|\/)/.test(r.photo) ? `<img src="${esc(r.photo)}" alt="제보 사진" loading="lazy">` : scene(r.photo)}</div>` : ''}
    <div class="rep-foot"><button class="helpful" aria-pressed="${mine}" data-act="helpful" data-id="${r.id}"${r.u === cur.id ? ' disabled' : ''}>${icon('thumb', 15)} 도움돼요 ${cnt}</button></div>
  </div></article>`;
}

/* 실시간 현장 리포트 */
function scrReports({ mid }) {
  let list = S.reports.filter(r => r.m === mid);
  const n = cat => list.filter(r => cat === 'all' || r.tags.some(t => TAG[t].cat === cat)).length;
  const chips = TAG_CATS.filter(t => t.id === 'all' || n(t.id)).map(t => `<button class="chip${UI.repFilter === t.id ? ' on' : ''}" aria-pressed="${UI.repFilter === t.id}" data-act="set" data-path="repFilter" data-val="${t.id}">${t.label} <span class="num">${n(t.id)}</span></button>`).join('');
  if (UI.repFilter !== 'all') list = list.filter(r => r.tags.some(t => TAG[t].cat === UI.repFilter));
  list.sort((a, b) => b.at - a.at);
  const html = `${mtHeader(mid, 'reports')}
  <div class="chips scroll" role="group" aria-label="태그 필터">${chips}</div>
  <div class="card">${list.length ? list.map(reportItem).join('') : `<div class="empty">${icon('megaphone', 36)}<h3>아직 제보가 없어요</h3></div>`}</div>
  <a class="fab" href="#report-new-${mid}">${icon('megaphone', 20)} 제보 올리기</a>`;
  return { title: `${MOUNTAIN[mid].name} 실시간 제보`, tab: 'mountains', back: 'mountains', html };
}

/* 제보 올리기 — 산 근처에서만 · 태그 · 사진 1장
   브라우저 위치로 그 산 등산로(실제 경로)까지 거리를 재서 NEAR_KM 안이면 열어 줌. 위치는 저장하지 않음.
   체험판의 체험 모드에서는 '산 근처/멀리'를 버튼으로 바꿔 볼 수 있음 */
const NEAR_KM = 2.5;
const demoLoc = () => (!LIVE && S.demo && UI.demoLoc !== 'real' ? UI.demoLoc : null);
const repNear = R => (demoLoc() ? demoLoc() === 'near' : !!(R.loc && R.loc.state === 'near'));
function scrReportNew({ mid }) {
  const mt = MOUNTAIN[mid];
  if (!UI.rep || UI.rep.mid !== mid) UI.rep = { mid, place: PLACES[mid][0][0], tags: [], text: '', photo: null, from: null, err: '' };
  const R = UI.rep, near = repNear(R), L = R.loc || { state: 'checking' };
  if (!R.loc && !demoLoc()) setTimeout(() => { if (UI.rep === R && !R.loc) { checkLocation(R); refresh(); } }, 0);
  const again = '<button class="link" data-act="recheckLocation">다시 확인</button>';
  const locLine = demoLoc() ? `<p class="${near ? 'ok-ic' : 'no-ic'}" style="font-weight:600">${icon('nav', 15)} ${near ? `${mt.name} 근처에 있어요 (체험 모드)` : '산에서 멀리 있어요 (체험 모드)'}</p>`
    : L.state === 'near' ? `<p class="ok-ic" style="font-weight:600">${icon('nav', 15)} ${mt.name} 근처에 있어요 · 등산로까지 ${L.km}km</p>`
    : L.state === 'far' ? `<p class="no-ic" style="font-weight:600">${icon('nav', 15)} ${mt.name} 등산로에서 ${L.km}km 떨어져 있어요. 제보는 ${NEAR_KM}km 안에서만 올릴 수 있어요. ${again}</p>`
    : L.state === 'denied' ? `<p class="no-ic" style="font-weight:600">${icon('nav', 15)} 위치 권한이 꺼져 있어요. 브라우저에서 위치를 허용한 뒤 ${again}</p>`
    : L.state === 'unsupported' ? `<p class="no-ic" style="font-weight:600">${icon('nav', 15)} 이 브라우저는 위치 확인을 지원하지 않아요.</p>`
    : L.state === 'error' ? `<p class="no-ic" style="font-weight:600">${icon('nav', 15)} 위치를 확인하지 못했어요. ${again}</p>`
    : `<p class="muted" style="font-weight:600">${icon('nav', 15)} 위치를 확인하는 중이에요…</p>`;
  const html = `<div class="page-head"><h1>지금 ${mt.name}은 어때요?</h1>${locLine}<p class="small">위치는 산 근처인지 확인하는 데만 쓰고 저장하지 않아요.</p></div>
  ${demoBox(`<div class="btn-row">${[['real', '실제 위치'], ['near', '산 근처에 있음'], ['far', '멀리 있음']].map(([v, l]) => `<button class="btn ${UI.demoLoc === v ? 'btn-ok' : 'btn-soft'}" data-act="set" data-path="demoLoc" data-val="${v}">${l}</button>`).join('')}</div>`)}
  <fieldset class="card pad stack-lg" style="margin:0;border-color:var(--line)" ${near ? '' : 'disabled'}><legend class="sr">제보 내용</legend>
    <div class="field"><span class="label">지금 위치</span>${chipsSel('rep.place', PLACES[mid].map(p => p[0]), R.place, { scroll: true })}</div>
    <div class="field"><span class="label">상황</span>${chipsSel('rep.tags', TAGS.map(t => [t.id, t.label]), R.tags, { multi: true })}</div>
    <div class="field"><span class="label">사진</span>${R.photo ? `<div class="row" style="align-items:flex-end;gap:12px"><div class="rep-photo" style="max-width:200px"><img src="${R.photo}" alt="첨부한 사진 미리보기"></div><button class="btn btn-soft btn-sm" data-act="set" data-path="rep.photo" data-val="null">빼기</button></div>` : `<label class="btn btn-ghost" for="rep-photo" style="align-self:flex-start">${icon('camera', 18)} 사진 고르기</label>`}<input id="rep-photo" type="file" accept="image/*" class="sr" data-change="repPhoto"></div>
    <div class="field"><label for="rep-text">메모</label><textarea id="rep-text" class="textarea" style="min-height:72px" maxlength="100" placeholder="예: 연주대 아래 계단이 얼어 있어요" data-bind="rep.text">${esc(R.text)}</textarea></div>
  </fieldset>
  ${errBox(R.err)}
  <div class="cta-bar"><button class="btn btn-block" data-act="submitReport" ${near ? '' : 'disabled'}>${icon('send', 18)} 제보 올리기 · ${50 + (R.photo ? 30 : 0)}P 적립</button></div>`;
  return { title: '제보 올리기', tab: 'mountains', back: R.from ? `chat-${R.from}` : `reports-${mid}`, html };
}

/* 코스 목록 — 입문자는 '쉬운 코스'부터 */
function scrCourses({ mid }) {
  const u = me();
  if (UI.easyOnly === null) UI.easyOnly = u.exp === 0;
  const list = coursesOf(mid).filter(c => !UI.easyOnly || c.level === 1);
  const rows = list.map(c => `<a class="course-row" href="#course-${c.id}"><div class="thumb">${courseMap(c, { mini: true })}</div><div class="stack" style="gap:4px;min-width:0"><h3>${esc(c.name)}</h3><p class="sub">${c.dist}km · ${durLabel(c.min)} · ${LEVELS[c.level]}</p></div></a>`).join('');
  const html = `${mtHeader(mid, 'courses')}
  <div class="row-wrap"><button class="chip${UI.easyOnly ? ' on' : ''}" aria-pressed="${UI.easyOnly}" data-act="set" data-path="easyOnly" data-val="${!UI.easyOnly}">${icon('sprout', 15)} 쉬운 코스만</button></div>
  <div class="card">${rows || '<div class="empty"><h3>쉬운 코스가 없어요</h3></div>'}</div>`;
  return { title: `${MOUNTAIN[mid].name} 코스`, tab: 'mountains', back: 'mountains', html };
}

/* 코스 지도 */
function scrCourse({ id }) {
  const c = COURSE[id]; if (!c) return notFound();
  const mt = MOUNTAIN[c.m], now = Date.now(), w = weatherOf(c.m);
  const reps = S.reports.filter(r => r.course === c.id && now - r.at < 6 * HOUR);
  const nMeet = S.meetups.filter(m => m.course === c.id && m.status === 'open' && m.start > now).length;
  const late = now + c.min * MIN + 30 * MIN > w.sunset && now < w.sunset;
  const pois = [...c.pois, ...c.danger.map(([a, b, n]) => ({ t: (a + b) / 2, type: 'danger', label: n }))].sort((a, b) => a.t - b.t);
  const html = `<article class="card hero-card"><div class="map-wrap">${courseMap(c, { reports: reps })}</div>
    <div class="hero-body"><h1>${esc(c.name)}</h1><p class="meet-line">${esc(c.from)} → ${esc(c.to)}</p></div>
    <div class="facts"><div><span>거리</span><b>${c.dist}km</b></div><div><span>예상 시간</span><b>${durLabel(c.min)}</b></div><div><span>난이도</span><b>${LEVELS[c.level]}</b></div><div><span>고도</span><b>${c.base}→${c.top}m</b></div></div></article>
  <section class="card pad sec">${wxLine(c.m, now)}${late ? `<p class="warn-text">${icon('sunset', 15)} 지금 출발하면 해 지기 전 하산이 빠듯해요.</p>` : ''}</section>
  <section class="card pad sec elev">${secHead('고도')}${elevChart(c)}</section>
  <section class="card pad sec">${secHead('등산로 시설')}<ul class="poi-list">${pois.map(p => `<li><span class="g g-${p.type}">${POI_GLYPH[p.type]}</span><span>${esc(p.label)}</span><span class="at">${(p.t * c.dist).toFixed(1)}km</span></li>`).join('')}</ul></section>
  <div class="cta-bar"><div class="btn-row"><button class="btn" data-act="courseMeetups" data-id="${c.id}">${icon('bolt', 18)} 이 코스 번개 (${nMeet})</button><button class="btn btn-ghost" data-act="createFromCourse" data-id="${c.id}">${icon('plus', 18)} 번개 열기</button></div></div>`;
  return { title: `${mt.name} 코스`, tab: 'mountains', back: `courses-${c.m}`, html };
}

/* 준비물 추천 — 오늘 제보·날씨 기반 */
function gearList(mid, o = {}) {
  const w = weatherOf(mid, o.start || Date.now()), now = Date.now();
  const recent = S.reports.filter(r => r.m === mid && now - r.at < 6 * HOUR);
  const cnt = t => recent.filter(r => r.tags.includes(t)).length;
  const out = [], add = (lv, ic, name, why) => { if (!out.some(x => x.name === name)) out.push({ lv, ic, name, why }); };
  if (cnt('ice')) { add('must', 'shoe', '아이젠', `결빙 제보 ${cnt('ice')}건`); add('rec', 'shoe', '스패츠', '결빙·눈 구간'); }
  if (cnt('mud')) add('rec', 'shoe', '스패츠 · 방수 등산화', `진흙 제보 ${cnt('mud')}건`);
  if (cnt('slip')) add('rec', 'flag', '등산 스틱', `미끄럼 제보 ${cnt('slip')}건`);
  if (w.feels <= 0) { add('must', 'glove', '방한 장갑 · 넥워머', `정상 체감 ${w.feels}°C`); add('rec', 'bottle', '보온병', `정상 체감 ${w.feels}°C`); add('rec', 'jacket', '경량 패딩', '쉴 때 체온 유지'); }
  else if (w.feels <= 10) add('rec', 'jacket', '바람막이', `정상 체감 ${w.feels}°C`);
  if (w.t >= 25) { add('must', 'bottle', '물 1L 이상', `기온 ${w.t}°C`); add('rec', 'cap', '모자 · 선크림', '햇볕이 강해요'); }
  if (w.wet) add('must', 'jacket', '방수 재킷', `예보: ${w.cond}`);
  if (w.wet === 'snow') add('must', 'shoe', '아이젠', `예보: ${w.cond}`);
  if (w.wind >= 8) add('rec', 'jacket', '바람막이', `정상 바람 ${w.wind}m/s`);
  const st = o.start || now, dur = (o.course ? o.course.min : 150) * MIN;
  if (st + dur + 30 * MIN > w.sunset || st < w.sunrise) add('must', 'flash', '헤드랜턴', `일몰 ${hm(w.sunset)}`);
  else if (isWinter()) add('rec', 'flash', '헤드랜턴', `일몰 ${hm(w.sunset)}`);
  if (cnt('toilet-closed')) add('rec', 'tissue', '휴대용 휴지', '화장실 닫힘 제보');
  if (cnt('queue')) add('rec', 'snack', '간식 여유분', '정상 대기 줄 제보');
  add('base', 'bottle', '물 500ml 이상', ''); add('base', 'snack', '간식', ''); add('base', 'battery', '보조배터리', '');
  add('base', 'idcard', '신분증 · 교통카드', ''); add('base', 'cross', '상비약', '');
  return out;
}
function scrGear({ mid }) {
  const u = me(), now = Date.now(), mt = MOUNTAIN[mid];
  const next = S.meetups.filter(m => m.m === mid && m.status === 'open' && m.start > now - 2 * HOUR && (m.host === u.id || (memberOf(m, u.id) || {}).s === 'ok')).sort((a, b) => a.start - b.start)[0];
  const list = gearList(mid, next ? { course: COURSE[next.course], start: next.start } : {});
  const group = (lv, title) => {
    const g = list.filter(x => x.lv === lv); if (!g.length) return '';
    return `<section class="card pad sec">${secHead(title)}<ul class="gear">${g.map(x => { const k = `${mid}|${x.name}`, on = !!UI.gearChecked[k]; return `<li class="${lv}${on ? ' done' : ''}"><span class="gi">${icon(x.ic, 22)}</span><div class="t"><b>${esc(x.name)}</b>${x.why ? `<span class="why">${esc(x.why)}</span>` : ''}</div><input type="checkbox" aria-label="${esc(x.name)} 챙김" ${on ? 'checked' : ''} data-change="gearCheck" data-k="${esc(k)}"></li>`; }).join('')}</ul></section>`;
  };
  const html = `${mtHeader(mid, 'gear')}${group('must', '꼭 챙기세요')}${group('rec', '있으면 좋아요')}${group('base', '기본')}`;
  return { title: `${mt.name} 준비물`, tab: 'mountains', back: 'mountains', html };
}

/* ======================= 내 번개 ======================= */
const isDoneM = m => m.status === 'done' || (m.status === 'open' && endOf(m) + 3 * HOUR < Date.now());
function mineRow(m, actions) {
  return `<article class="card pad stack"><p class="mcard-top"><span class="mtag">${MOUNTAIN[m.m].name}</span><span class="when">${whenShort(m.start)}</span><span class="spacer"></span>${statusPill(m, roleIn(m))}</p>
    <a href="#meetup-${m.id}"><h3 class="row-title">${esc(m.title)}</h3></a>${actions || ''}</article>`;
}
function scrMine() {
  const u = me(), now = Date.now(), tab = UI.mineTab;
  const inv = S.meetups.filter(m => m.host === u.id || memberOf(m, u.id));
  const upcoming = inv.filter(m => m.host !== u.id && !isDoneM(m) && !(m.status === 'cancelled' && m.start < now - DAY)).sort((a, b) => a.start - b.start);
  const hosted = inv.filter(m => m.host === u.id && !isDoneM(m)).sort((a, b) => a.start - b.start);
  const past = inv.filter(m => isDoneM(m) && m.status !== 'cancelled' && (m.host === u.id || (memberOf(m, u.id) || {}).s === 'ok')).sort((a, b) => b.start - a.start);
  /* 취소·거절된 번개는 목록 아래에 따로 모으고, 탭 숫자에서 뺌 */
  const live = m => m.status !== 'cancelled' && ['ok', 'wait', 'host'].includes(roleIn(m));
  const split = (list, row) => { const on = list.filter(live), off = list.filter(m => !live(m));
    return on.map(row).join('') + (off.length ? `<p class="list-sub">취소·거절된 번개 ${off.length}</p>${off.map(row).join('')}` : ''); };
  let body = '';
  if (tab === 'upcoming') {
    body = split(upcoming, m => {
      const role = roleIn(m), today = dayDiff(m.start) === 0;
      let a = '';
      if (m.status === 'open' && role === 'ok') a = `<a class="btn${today ? '' : ' btn-ghost'}" href="#chat-${m.id}">${icon('message', 18)} ${today ? '오늘 산행 · 채팅방' : '채팅방'}</a>`;
      else if (m.status === 'open' && role === 'wait') a = demoBox(`<div class="btn-row"><button class="btn btn-ok" data-act="simHost" data-id="${m.id}" data-val="1">호스트가 승인</button><button class="btn btn-danger" data-act="simHost" data-id="${m.id}" data-val="0">호스트가 거절</button></div>`);
      return mineRow(m, a);
    }) || `<div class="card empty">${icon('calendar', 40)}<h3>참가 예정인 번개가 없어요</h3><a class="btn" href="#home">번개 찾기</a></div>`;
  } else if (tab === 'hosted') {
    body = split(hosted, m => mineRow(m, m.status === 'cancelled' ? '' : `<a class="btn" href="#manage-${m.id}">${icon('users', 18)} 신청 관리${pendingOf(m).length ? ` · 대기 ${pendingOf(m).length}` : ''}</a>`))
      || `<div class="card empty">${icon('plus', 40)}<h3>내가 만든 번개가 없어요</h3><a class="btn" href="#create">번개 만들기</a></div>`;
  } else {
    const todo = past.filter(m => !m.reviewed).length;
    body = (todo ? `<p class="list-sub">평가를 기다리는 번개 ${todo}개</p>` : '') + past.map(m => mineRow(m, m.reviewed ? '' : `<a class="btn" href="#review-${m.id}">${icon('star', 18)} 산행 후 평가</a>`)).join('')
      || `<div class="card empty">${icon('mountain', 40)}<h3>지난 번개가 없어요</h3></div>`;
  }
  const tabBtn = (k, label, n) => `<button role="tab" aria-selected="${tab === k}" data-act="set" data-path="mineTab" data-val="${k}">${label}${n ? ` <span class="cnt">${n}</span>` : ''}</button>`;
  const html = `<div class="tabs" role="tablist">${tabBtn('upcoming', '참가 예정', upcoming.filter(live).length)}${tabBtn('hosted', '내가 만든', hosted.filter(live).length)}${tabBtn('past', '지난 번개', past.length)}</div><div class="stack">${body}</div>`;
  return { title: '내 번개', tab: 'mine', html };
}

/* 내가 만든 번개 — 참가 신청 승인·거절, 수정·취소 */
function scrManage({ id }) {
  const m = meet(id); if (!m) return notFound();
  if (m.host !== me().id) return { title: '신청 관리', back: `meetup-${id}`, tab: 'mine', html: `<div class="card empty">${icon('lock', 40)}<h3>호스트만 볼 수 있어요</h3></div>` };
  const conf = confirmed(m), pend = pendingOf(m);
  const applicant = x => {
    const pu = S.users[x.u], bad = checksFor(pu, m).filter(c => !c.ok).map(c => c.k);
    return `<article class="card pad stack"><div class="row" style="gap:12px">${avatar(pu)}<div style="flex:1;min-width:0"><p class="row-wrap" style="gap:6px"><b>${esc(pu.nickname)}</b>${scoreChip(pu)}</p><p class="small">${ageGroup(pu)} · ${genderLabel(pu)} · 경력 ${EXP[pu.exp]}</p></div></div>
      ${bad.length ? `<p class="small no-ic" style="font-weight:600">${icon('alert', 15)} ${esc(bad.join('·'))} 조건이 맞지 않아요</p>` : ''}
      <div class="btn-row"><button class="btn btn-ghost" data-act="decide" data-id="${m.id}" data-u="${x.u}" data-val="0">거절</button><button class="btn" data-act="decide" data-id="${m.id}" data-u="${x.u}" data-val="1">승인</button></div></article>`;
  };
  const html = `<section class="card pad stack"><p class="mcard-top"><span class="mtag">${MOUNTAIN[m.m].name}</span><span class="when">${dateFull(m.start)}</span><span class="spacer"></span>${statusPill(m, 'host')}</p><a href="#meetup-${m.id}"><h1 class="row-title" style="font-size:20px">${esc(m.title)}</h1></a>
      <p class="small">확정 ${conf.length}명 · 최소 ${m.min}명 · 최대 ${m.max}명</p></section>
    ${m.status === 'cancelled' ? `<div class="callout bad">${icon('xCircle')}<div>${esc(m.cancelReason)}</div></div>` : ''}
    ${pend.length ? `<div class="sec">${secHead(`참가 신청 ${pend.length}명`)}${pend.map(applicant).join('')}</div>` : ''}
    <section class="card pad sec">${secHead(`확정 ${conf.length}명`)}${peopleAvatars(conf, m)}</section>
    ${m.status === 'open' ? `${demoBox(`<button class="btn btn-soft" data-act="closeSim" data-id="${m.id}">지금 모집 마감하기</button>`)}
    <div class="btn-row"><button class="btn btn-ghost" data-act="editMeetup" data-id="${m.id}">${icon('edit', 18)} 수정</button><button class="btn btn-danger" data-act="cancelMeetup" data-id="${m.id}">번개 취소</button></div>` : ''}`;
  return { title: '참가 신청 관리', tab: 'mine', back: 'mine', html };
}

/* 번개 채팅방 — 메뉴 투표 · 출석 체크 · 산행 시작/하산 체크인 · 현장 제보 · 하산 맛집 */
function voteCard(m) {
  if (m.party.mode !== 'vote') return '';
  if (m.party.decided) return `<p class="callout ok">${icon('utensils')}<span>뒤풀이 메뉴는 <b>${esc(m.party.decided)}</b>로 정해졌어요.</span></p>`;
  const u = me(), total = Object.values(m.party.votes).reduce((a, b) => a + b.length, 0) || 1;
  return `<section class="card pad sec">${secHead('뒤풀이 메뉴 투표')}<div class="stack" style="gap:8px">${m.party.candidates.map(cn => { const vs = m.party.votes[cn] || [], mine = vs.includes(u.id); return `<button class="vote-opt${mine ? ' mine' : ''}" data-act="vote" data-id="${m.id}" data-val="${esc(cn)}" aria-pressed="${mine}"><span class="bar" style="width:${(vs.length / total * 100).toFixed(0)}%"></span>${icon(mine ? 'checkCircle' : 'utensils', 18, mine ? 'ok-ic' : '')}<span>${esc(cn)}</span><span class="c">${vs.length}표</span></button>`; }).join('')}</div></section>`;
}
function dayPanel(m) {
  const u = me(), d = m.day, c = COURSE[m.course];
  if (m.status === 'cancelled') return `<div class="callout bad">${icon('xCircle')}<div>${esc(m.cancelReason)}</div></div>`;
  if (dayDiff(m.start) > 0) return '';
  if (!d.att[u.id]) return `<button class="btn btn-block" data-act="attend" data-id="${m.id}">${icon('pin', 18)} 집결지 출석 체크 · ${esc(m.meet)}</button>`;
  if (!d.started) {
    return `<section class="card pad sec">${secHead('출석 현황')}<ul class="people">${confirmed(m).map(x => { const pu = S.users[x.u], a = d.att[x.u]; return `<li>${avatar(pu, 'sm')}<span class="nm" style="flex:1">${esc(pu.nickname)}</span>${a ? `<span class="badge-ok">${icon('check', 14)} 출석</span>` : '<span class="pill st-wait">도착 전</span>'}</li>`; }).join('')}</ul><button class="btn btn-block" data-act="startHike" data-id="${m.id}">${icon('flag', 18)} 산행 시작</button></section>`;
  }
  if (!d.descended) {
    const due = d.startedAt + c.min * MIN, em = u.emergency || { name: '비상연락처' };
    let safety = '';
    if (d.safety === 'asked') safety = `<div class="callout warn">${icon('siren')}<div><b>괜찮으세요?</b><p>하산 예정 시간이 30분 지났어요.</p><div class="btn-row" style="margin-top:10px"><button class="btn btn-sm" data-act="safeOk" data-id="${m.id}">괜찮아요</button><button class="btn btn-sm btn-danger" data-act="safeHelp" data-id="${m.id}">도움이 필요해요</button></div></div></div>${demoBox(`<button class="btn btn-soft" data-act="safeNone" data-id="${m.id}">응답하지 않음</button>`)}`;
    else if (d.safety === 'escalated') safety = LIVE   // 실서비스는 문자 발송이 연결되지 않아 채팅방 알림까지만 함
      ? `<div class="callout bad">${icon('phone')}<div><b>채팅방에 알렸어요</b><p>${esc(em.name)}님에게는 직접 연락해 주세요. 긴급하면 119에 신고하세요.</p></div></div>`
      : `<div class="callout bad">${icon('phone')}<div><b>${esc(em.name)}님에게 위치를 보냈어요</b><p>긴급하면 119에 신고하세요.</p></div></div>`;
    return `<section class="card pad sec">${secHead('산행 중', `<span class="small">하산 예정 ${hm(due)}</span>`)}${safety}<div class="btn-row"><a class="btn btn-ghost" href="#report-new-${m.m}" data-act="reportFromChat" data-id="${m.id}">${icon('megaphone', 18)} 현장 제보</a><button class="btn" data-act="descend" data-id="${m.id}">${icon('checkCircle', 18)} 하산 체크인</button></div>${d.safety ? '' : demoBox(`<button class="btn btn-soft" data-act="overdue" data-id="${m.id}">하산 예정 시간 30분 지남</button>`)}</section>`;
  }
  const menu = partyMenu(m), foods = FOOD.filter(f => f.m === m.m).sort((a, b) => (b.menu === menu) - (a.menu === menu) || (b.coupon ? 1 : 0) - (a.coupon ? 1 : 0));
  return `<section class="card pad sec">${secHead('하산 지점 맛집')}<div>${foods.slice(0, 3).map(f => `<div class="food"><span class="fi">${icon('utensils', 20)}</span><div class="t"><b>${esc(f.name)}</b><span>${esc(f.menu)} · ${esc(f.near)}</span>${f.coupon ? `<em class="coupon">제휴 쿠폰 · ${esc(f.coupon)}</em>` : ''}</div><button class="btn btn-sm ${d.food === f.id ? 'btn-ok' : 'btn-ghost'}" data-act="pickFood" data-id="${m.id}" data-val="${f.id}">${d.food === f.id ? '정함' : '여기로'}</button></div>`).join('')}</div></section>
  ${m.reviewed ? '' : `<a class="btn btn-block" href="#review-${m.id}">${icon('star', 18)} 산행 후 평가 남기기</a>`}`;
}
function msgHTML(x, m) {
  if (!x.u) return `<div class="msg sys ${x.kind || ''}"><div class="bubble">${esc(x.text)}</div></div>`;
  const pu = S.users[x.u], mine = x.u === me().id;
  return `<div class="msg${mine ? ' me' : ''}">${mine ? '' : avatar(pu, 'sm')}<div>${mine ? '' : `<div class="who">${esc(pu.nickname)}${x.u === m.host ? ' · 호스트' : ''}</div>`}<div class="bubble">${esc(x.text)}</div></div><time>${hm(x.at)}</time></div>`;
}
function scrChat({ id }) {
  const m = meet(id); if (!m) return notFound();
  const role = roleIn(m);
  if (role !== 'ok' && role !== 'host') return { title: '채팅방', tab: 'mine', back: `meetup-${id}`, html: `<div class="card empty">${icon('lock', 40)}<h3>참가가 확정된 분만 들어올 수 있어요</h3><a class="btn" href="#meetup-${id}">번개 상세 보기</a></div>` };
  const html = `<section class="card pad stack"><a href="#meetup-${m.id}"><h1 class="row-title" style="font-size:19px">${esc(m.title)}</h1></a><p class="small">${dateFull(m.start)} · ${esc(m.meet)}</p></section>
    ${voteCard(m)}
    ${dayPanel(m)}
    <section class="card"><div class="msgs" aria-live="polite">${m.chat.map(x => msgHTML(x, m)).join('')}</div></section>
    <form class="chat-input" data-submit="sendChat" data-id="${m.id}"><label class="sr" for="chat-text">메시지</label><input id="chat-text" class="input" autocomplete="off" placeholder="메시지 보내기" maxlength="200" data-bind="chatDraft" value="${esc(UI.chatDraft)}"><button class="btn" type="submit" aria-label="보내기">${icon('send', 20)}</button></form>`;
  return { title: '채팅방', tab: 'mine', back: 'mine', html, load: LIVE && !m._chatLoaded ? () => API.loadChat(m.id) : null };
}

/* 산행 후 평가(칭찬·비매너) · 신고 */
function scrReview({ id }) {
  const m = meet(id); if (!m) return notFound();
  const u = me();
  if (m.reviewed) return { title: '산행 후 평가', tab: 'mine', back: 'mine', html: `<div class="card empty">${icon('checkCircle', 40, 'ok-ic')}<h3>평가를 남겼어요</h3><a class="btn" href="#mine">내 번개로</a></div>` };
  const others = confirmed(m).filter(x => x.u !== u.id && !(m.day.noShow || []).includes(x.u)).map(x => S.users[x.u]);
  if (!UI.review || UI.review.id !== id) UI.review = { id, marks: {}, reportOn: false, target: null, type: null, text: '', err: '' };
  const R = UI.review;
  others.forEach(o => { R.marks[o.id] = R.marks[o.id] || { praise: [], bad: [], badOn: false }; });
  const card = o => {
    const k = R.marks[o.id];
    return `<article class="card pad stack"><p class="row" style="gap:10px">${avatar(o, 'sm')}<b>${esc(o.nickname)}</b>${o.id === m.host ? '<span class="pill st-host">호스트</span>' : ''}</p>
      <div class="chips">${PRAISES.map(t => { const on = k.praise.includes(t); return `<button class="chip${on ? ' on' : ''}" aria-pressed="${on}" data-act="revTag" data-u="${o.id}" data-k="praise" data-val="${esc(t)}">${esc(t)}</button>`; }).join('')}</div>
      <div class="set-row" style="padding:6px 0"><div class="t"><b>불편한 점이 있었어요</b></div>${sw(`rv-bad-${o.id}`, k.badOn, 'revBad', `data-u="${o.id}"`, `${o.nickname}님에게 불편한 점이 있었어요`)}</div>
      ${k.badOn ? `<div class="chips">${BADS.map(t => { const on = k.bad.includes(t); return `<button class="chip${on ? ' on' : ''}" aria-pressed="${on}" data-act="revTag" data-u="${o.id}" data-k="bad" data-val="${esc(t)}">${esc(t)}</button>`; }).join('')}</div>` : ''}</article>`;
  };
  const html = `<div class="page-head"><h1>오늘 산행은 어땠나요?</h1></div>
    ${others.map(card).join('') || '<div class="card empty"><p>평가할 참가자가 없어요.</p></div>'}
    <section class="card pad sec">${secHead('신고할 일이 있었나요?')}${segSel('review.reportOn', [['false', '없어요'], ['true', '신고할게요']], String(R.reportOn))}
      ${R.reportOn ? `<div class="field"><span class="label">대상</span><div class="chips">${others.map(o => `<button class="chip${R.target === o.id ? ' on' : ''}" aria-pressed="${R.target === o.id}" data-act="set" data-path="review.target" data-val="${o.id}">${esc(o.nickname)}</button>`).join('')}</div></div>
      <div class="field"><span class="label">유형</span>${chipsSel('review.type', REPORT_TYPES, R.type || '')}</div>
      <div class="field"><label for="rv-text">내용</label><textarea id="rv-text" class="textarea" maxlength="500" placeholder="운영팀만 볼 수 있어요. 언제, 어떤 일이 있었는지 적어 주세요." data-bind="review.text">${esc(R.text)}</textarea></div>` : ''}</section>
    ${errBox(R.err)}
    <div class="cta-bar"><button class="btn btn-block" data-act="submitReview" data-id="${m.id}">평가 완료 · 20P 적립</button></div>`;
  return { title: '산행 후 평가', tab: 'mine', back: 'mine', html };
}

/* ======================= 마이페이지 ======================= */
/* 매너 점수 상태: new(산행 3회 전) · low(30점 이하) · ok. 체험 모드에서는 미리보기로 바꿔 볼 수 있음 */
function mannerState(u) {
  const P = S.demo ? UI.mannerPreview : 'real';
  if (P === 'new') return { state: 'new', score: u.score, praise: {} };
  if (P === 'low') return { state: 'low', score: 28, praise: u.praise };
  return { state: isNewMember(u) ? 'new' : u.score <= 30 ? 'low' : 'ok', score: u.score, praise: u.praise };
}
const lowCallout = `<div class="callout bad" role="status">${icon('alert')}<div><b>노력이 필요합니다</b><p>매너 점수가 30점 이하예요. 약속을 지키고 칭찬을 받으면 점수가 올라요.</p></div></div>`;
function scrMe() {
  const u = me(), ms = mannerState(u), nu = ms.state === 'new';
  const html = `<section class="card pad"><div class="profile">${avatar(u, 'lg')}<div style="min-width:0"><h1>${esc(u.nickname)} ${nu ? '<span class="badge-new">NEW MEMBER</span>' : ''}</h1><p>${ageGroup(u)} · ${genderLabel(u)} · ${esc(u.region)}</p><p class="small"><span class="badge-ok">${icon('shield', 13)} 본인인증 완료</span></p></div></div></section>
    ${ms.state === 'low' ? `<a href="#manner" class="link-block">${lowCallout}</a>` : ''}
    <div class="bento">
      <a class="bento-card" href="#manner"><b class="bento-num">${nu ? 'NEW' : `${ms.score}<small>점</small>`}</b><span class="lbl">매너 점수</span></a>
      <a class="bento-card" href="#mileage"><b class="bento-num">${num(balance(u.id))}<small>P</small></b><span class="lbl">마일리지</span></a>
      <a class="bento-card" href="#history"><b class="bento-num">${u.hikes}<small>회</small></b><span class="lbl">산행 기록</span></a>
    </div>
    <section class="card"><ul class="menu-list">
      <li><a href="#profile-edit">${icon('edit', 20, 'lead')}<span class="t">프로필·취향 수정</span>${icon('chevR', 18)}</a></li>
      <li><a href="#emergency">${icon('phone', 20, 'lead')}<span class="t">비상연락처</span>${icon('chevR', 18)}</a></li>
      <li><a href="#prefs">${icon('gear', 20, 'lead')}<span class="t">설정</span>${icon('chevR', 18)}</a></li>
    </ul></section>`;
  return { title: '마이페이지', tab: 'me', html };
}

/* 매너 점수 · 받은 칭찬 TOP 3 */
function scrManner() {
  const u = me(), { state, score, praise } = mannerState(u);
  const top = Object.entries(praise || {}).sort((a, b) => b[1] - a[1]).slice(0, 3), maxN = top.length ? top[0][1] : 1;
  const html = `<section class="card pad sec">
    <div class="gauge">${gauge(score, state)}<div class="val">${state === 'new' ? `<b>NEW</b><span>산행 3회 후 공개</span>` : `<b>${score}</b><span>점</span>`}</div></div>
    ${state === 'low' ? lowCallout : ''}
    ${demoBox(segSel('mannerPreview', [['real', '내 상태'], ['new', '산행 3회 전'], ['low', '30점 이하']], UI.mannerPreview))}</section>
    <section class="card pad sec">${secHead('받은 칭찬 TOP 3')}${top.length ? `<ol class="rank">${top.map(([t, n], i) => `<li><span class="no">${i + 1}</span><div><b>${esc(t)}</b><div class="bar"><i style="width:${(n / maxN * 100).toFixed(0)}%"></i></div></div><span class="c">${n}회</span></li>`).join('')}</ol>` : '<p class="small">아직 받은 칭찬이 없어요.</p>'}</section>
    <section class="card pad sec">${secHead('점수가 바뀌는 경우')}<ul class="ledger"><li>칭찬 1개 <span class="amt">+1점</span></li><li>비매너 1개 <span class="amt neg">−3점</span></li><li>노쇼 <span class="amt neg">−10점</span></li></ul></section>`;
  return { title: '매너 점수', tab: 'me', back: 'me', html };
}

/* 마일리지 */
function scrMileage() {
  const u = me(), list = milesOf(u.id).slice().sort((a, b) => b.at - a.at), reps = S.reports.filter(r => r.u === u.id).sort((a, b) => b.at - a.at);
  const html = `<div class="bento" style="grid-template-columns:minmax(0,1fr)"><div class="bento-card"><b class="bento-num">${num(balance(u.id))}<small>P</small></b><span class="lbl">모은 마일리지</span></div></div>
    <section class="card pad sec">${secHead('적립 내역')}${list.length ? `<ul class="ledger">${list.map(p => `<li><div><b style="font-weight:500">${esc(p.label)}</b><div class="d">${dateOnly(p.at)}</div></div><span class="amt">+${num(p.amt)}P</span></li>`).join('')}</ul>` : '<p class="small">아직 적립 내역이 없어요.</p>'}</section>
    ${reps.length ? `<section class="card pad sec">${secHead('내가 올린 제보')}${reps.slice(0, 5).map(reportMini).join('')}</section>` : ''}`;
  return { title: '마일리지', tab: 'me', back: 'me', html };
}

/* 산행 기록 */
function scrHistory() {
  const u = me(), log = (u.log || []).slice().sort((a, b) => b.at - a.at);
  const beenSet = new Set([...log.map(x => x.m), ...(u.visited || [])]), been = beenSet.size;
  const html = `<div class="bento" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="bento-card"><b class="bento-num">${u.hikes}<small>회</small></b><span class="lbl">함께한 번개</span></div><div class="bento-card"><b class="bento-num">${been}<small>/3곳</small></b><span class="lbl">다녀온 산${been ? ` · ${MOUNTAINS.filter(x => beenSet.has(x.id)).map(x => x.name).join('·')}` : ''}</span></div></div>
    <section class="card pad sec">${secHead('지난 산행')}${log.length ? `<ul class="ledger">${log.map(x => `<li><span class="tag">${MOUNTAIN[x.m].name}</span><div style="min-width:0"><b style="font-weight:500">${esc(x.title)}</b><div class="d">${dateOnly(x.at)}</div></div></li>`).join('')}</ul>` : '<p class="small">아직 다녀온 산행이 없어요.</p>'}</section>`;
  return { title: '산행 기록', tab: 'me', back: 'me', html };
}

/* 프로필·취향 수정 */
function scrProfileEdit() {
  const u = me();
  if (!UI.pe || UI.pe.id !== u.id) UI.pe = { id: u.id, nickname: u.nickname, region: u.region, hue: u.hue, photo: u.photo, exp: u.exp, pace: u.pace, drink: u.drink, menus: [...(u.menus || [])], dislikes: u.dislikes || '', visited: [...(u.visited || [])], err: '' };
  const P = UI.pe;
  const html = `<section class="card pad stack-lg">
      <div class="row" style="gap:16px">${avatar({ nickname: P.nickname || '?', hue: P.hue, photo: P.photo }, 'lg')}<div class="row-wrap"><label class="btn btn-ghost btn-sm" for="pe-photo">${icon('camera', 16)} 사진 바꾸기</label>${P.photo ? '<button class="btn btn-soft btn-sm" data-act="set" data-path="pe.photo" data-val="null">지우기</button>' : ''}</div><input id="pe-photo" type="file" accept="image/*" class="sr" data-change="pePhoto"></div>
      <div class="field"><label for="pe-nick">닉네임</label><input id="pe-nick" class="input" maxlength="10" data-bind="pe.nickname" value="${esc(P.nickname)}"></div>
      <div class="field"><label for="pe-region">활동 지역</label><select id="pe-region" class="select" data-bind="pe.region">${REGIONS.map(r => `<option${r === P.region ? ' selected' : ''}>${r}</option>`).join('')}</select></div></section>
    <section class="card pad stack-lg">${secHead('등산 정보')}<div class="field"><span class="label">경력</span>${chipsSel('pe.exp', EXP.map((l, i) => [i, l]), expOf(P.exp), { num: true })}</div><div class="field"><span class="label">페이스</span>${segSel('pe.pace', PACES, P.pace)}</div><div class="field"><span class="label">다녀온 산</span>${chipsSel('pe.visited', MOUNTAINS.map(x => [x.id, x.name]), P.visited, { multi: true })}</div></section>
    <section class="card pad stack-lg">${secHead('뒤풀이 취향')}<div class="field"><span class="label">음주</span>${segSel('pe.drink', DRINK_PREF, P.drink)}</div><div class="field"><span class="label">좋아하는 메뉴</span>${chipsSel('pe.menus', MENUS, P.menus, { multi: true })}</div><div class="field"><label for="pe-dis">못 먹는 것</label><input id="pe-dis" class="input" data-bind="pe.dislikes" value="${esc(P.dislikes)}"></div></section>
    ${errBox(P.err)}
    <div class="cta-bar"><button class="btn btn-block" data-act="peSave">저장하기</button></div>`;
  return { title: '프로필·취향 수정', tab: 'me', back: 'me', html };
}

/* 설정 */
function scrPrefs() {
  const u = me(), p = S.prefs[u.id] || (S.prefs[u.id] = { approve: true, cancel: true, safety: true, report: true, marketing: false });
  const row = (k, t, d, lock) => `<div class="set-row"><div class="t"><b>${t}</b>${d ? `<span>${d}</span>` : ''}</div>${sw(`pf-${k}`, lock ? true : p[k], 'prefToggle', `data-k="${k}"${lock ? ' disabled' : ''}`, `${t} 알림`)}</div>`;
  const html = `<section class="card pad">${secHead('알림')}${row('approve', '참가 승인·거절')}${row('cancel', '번개 취소')}${row('safety', '안부 알림', '안전을 위해 끌 수 없어요', true)}${row('report', '내 산행 코스 새 제보')}${row('marketing', '이벤트·혜택')}</section>
    <section class="card pad">${secHead('화면')}<div class="set-row"><div class="t"><b>화면 모드</b><span>이 기기에만 적용돼요</span></div><div class="seg seg-theme" role="group" aria-label="화면 모드">${[['light', 'sun', '라이트'], ['dark', 'moon', '다크']].map(([v, ic, l]) => `<button type="button" aria-pressed="${curTheme() === v}" data-act="setTheme" data-val="${v}">${icon(ic, 16)}${l}</button>`).join('')}</div></div></section>
    <section class="card"><ul class="menu-list"><li><a href="#emergency">${icon('phone', 20, 'lead')}<span class="t">비상연락처</span>${icon('chevR', 18)}</a></li><li><button data-act="logout">${icon('logout', 20, 'lead')}<span class="t">로그아웃</span></button></li><li><button data-act="withdraw">${icon('trash', 20)}<span class="t" style="color:var(--bad-fg)">회원 탈퇴</span></button></li></ul></section>
    ${LIVE ? '' : `<section class="card pad">${secHead('발표·테스트')}<div class="set-row"><div class="t"><b>체험 모드</b><span>기다려야 생기는 상황을 바로 보는 버튼</span></div>${sw('pf-demo', S.demo, 'toggleDemo', '', '체험 모드')}</div><div class="set-row"><div class="t"><b>데모 데이터 초기화</b></div><button class="btn btn-soft btn-sm" data-act="resetDemo">초기화</button></div></section>`}`;
  return { title: '설정', tab: 'me', back: 'me', html };
}

/* 비상연락처 */
function scrEmergency() {
  const u = me();
  if (!UI.em || UI.em.id !== u.id) UI.em = Object.assign({ id: u.id, name: '', relation: '가족', phone: '', err: '' }, u.emergency || {});
  const E = UI.em;
  const html = `<section class="card pad stack-lg"><div class="field"><label for="em-name">이름</label><input id="em-name" class="input" data-bind="em.name" value="${esc(E.name)}"></div><div class="field"><span class="label">관계</span>${segSel('em.relation', ['가족', '친구', '동료', '기타'], E.relation)}</div><div class="field"><label for="em-phone">휴대폰 번호</label><input id="em-phone" class="input" inputmode="tel" maxlength="13" placeholder="010-0000-0000" data-phone data-bind="em.phone" value="${esc(E.phone)}"></div></section>
    <p class="note">${icon('lock', 14)} 다른 회원에게 공개되지 않아요.</p>
    ${errBox(E.err)}
    <div class="cta-bar"><button class="btn btn-block" data-act="emSave">저장하기</button></div>`;
  return { title: '비상연락처', tab: 'me', back: 'me', html };
}

/* 알림함 */
const NOTE_IC = { approve: 'checkCircle', reject: 'xCircle', cancel: 'xCircle', safety: 'siren', report: 'megaphone', system: 'gift' };
function scrInbox() {
  const u = me(), list = notesOf(u.id).slice().sort((a, b) => b.at - a.at), unread = list.filter(n => !n.read).length;
  const html = `${unread ? '<div class="result-line"><span class="spacer"></span><button class="link" data-act="readAll">모두 읽음</button></div>' : ''}
    <section class="card">${list.length ? list.map(n => `<button class="noti n-${n.type}${n.read ? '' : ' unread'}" data-act="openNote" data-id="${n.id}"><span class="ni">${icon(NOTE_IC[n.type] || 'bell', 18)}</span><span class="t"><b>${esc(n.title)}</b><p>${esc(n.body)}</p><time>${rel(n.at)}</time></span></button>`).join('') : `<div class="empty">${icon('bell', 36)}<p>새 알림이 없어요.</p></div>`}</section>`;
  return { title: '알림함', tab: 'inbox', back: 'home', html };
}
