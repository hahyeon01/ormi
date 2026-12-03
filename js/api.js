/* 오르미 — 데이터 계층
 * 화면과 버튼 동작은 API.xxx()만 부릅니다. 같은 이름의 함수를 두 가지로 구현했어요.
 *  · 체험판(LIVE=false): 브라우저 안 예시 데이터(S)를 바로 바꾸고 localStorage에 저장
 *  · 실서비스(LIVE=true): Supabase에 저장한 뒤, 화면용 캐시(S)를 서버 데이터로 다시 채움
 * 함수는 모두 Promise를 돌려주고, 실패하면 사용자에게 보여 줄 한국어 메시지로 Error를 던집니다.
 */
'use strict';

const API = LIVE ? createLiveAPI() : createLocalAPI();

/* =====================================================================
   체험판 (브라우저 저장)
   ===================================================================== */
function createLocalAPI() {
  const A = { mode: 'local', identity: false, providers: ['kakao', 'naver', 'google', 'apple'] };
  const fail = msg => { throw new Error(msg); };

  /* 호스트 응답 (체험판에서는 잠시 뒤 자동 승인 · 체험 모드 버튼으로 승인/거절) */
  function hostDecide(mid, userId, approve) {
    const m = meet(mid); if (!m) return false;
    const x = memberOf(m, userId); if (!x || x.s !== 'wait') return false;
    const host = S.users[m.host], usr = S.users[userId];
    if (approve && mixFull(m, usr)) approve = false;            // '남녀 반반' 번개에서 그 성별 자리가 찼으면 승인할 수 없음
    x.s = approve ? 'ok' : 'no'; x.at = Date.now();
    if (approve) { sysMsg(m, `${usr.nickname}님이 참가했어요.`); notify(userId, { type: 'approve', title: '참가 승인', body: `${host.nickname}님이 ‘${m.title}’ 참가를 승인했어요.`, link: `chat-${m.id}` }); }
    else notify(userId, { type: 'reject', title: '참가 거절', body: `‘${m.title}’ 참가 신청이 거절됐어요.`, link: 'home' });
    save();
    return true;
  }
  const noShowPick = m => { const others = confirmed(m).filter(x => x.u !== me().id && x.u !== m.host); if (others.length < 2) return null; return others.slice().sort((a, b) => S.users[a.u].hikes - S.users[b.u].hikes)[0].u; };
  function escalate(id, help) {
    const m = meet(id), u = me(), em = u.emergency || {};
    m.day.safety = 'escalated';
    sysMsg(m, help ? `${u.nickname}님이 도움을 요청했어요.` : '안부 알림에 응답이 없어 비상연락처에 알렸어요.', 'alert');
    notify(u.id, { type: 'safety', title: '비상연락처 알림', body: `${em.name || '비상연락처'}님에게 마지막 위치와 번개 정보를 보냈어요.`, link: `chat-${m.id}` });
    save();
  }

  A.init = async () => {};
  A.reload = async () => {};
  A.sweep = async () => { sweepDeadlines(); return false; };

  /* 로그인 · 가입 */
  A.signInEmail = async (email, pw) => {
    const u = Object.values(S.users).find(x => !x.deleted && x.email && x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || u.password !== pw) fail('이메일 또는 비밀번호가 맞지 않아요.');
    S.session = u.id; save();
  };
  /* 계정 찾기: 이름·휴대폰이 같은 회원의 로그인 방법 (체험판에는 이메일 계정이 없음) */
  A.findAccount = async (name, phone) => Object.values(S.users).filter(u => !u.deleted && u.phone === phone && u.name === name)
    .map(u => ({ email: null, providers: Object.keys(S.social).filter(k => S.social[k] === u.id), joined: '' }));
  A.requestPasswordReset = async () => fail('체험판에는 이메일 계정이 없어서 재설정 메일을 보내지 않아요. 카카오로 로그인해 보세요.');
  A.updatePassword = async () => fail('체험판에서는 비밀번호를 바꿀 수 없어요.');
  A.signInOAuth = async p => {                                  // 가입된 계정이면 'in', 아니면 'signup'
    const id = S.social[p];
    if (id && S.users[id] && !S.users[id].deleted) { S.session = id; save(); return 'in'; }
    return 'signup';
  };
  A.signUpEmail = async () => 'session';
  A.signOut = async () => { S.session = null; save(); };
  A.phoneCheck = async phone => { const ex = Object.values(S.users).find(x => !x.deleted && x.phone === phone); return { owner: ex ? ex.id : null }; };
  A.signInAs = async (id, provider) => { if (provider) S.social[provider] = id; S.session = id; save(); };
  A.completeSignup = async d => {
    if (Object.values(S.users).some(x => !x.deleted && x.nickname === d.nickname)) fail('이미 쓰고 있는 닉네임이에요.');
    const id = newId('u');
    S.users[id] = { id, nickname: d.nickname, name: d.name, birthYear: d.birthYear, gender: d.gender, region: d.region, exp: d.exp, pace: d.pace,
      drink: d.drink, menus: [...d.menus], dislikes: d.dislikes, visited: [...(d.visited || [])], score: 70, hikes: 0, hue: d.hue, praise: {}, bad: {}, verified: true, photo: d.photo, phone: d.phone,
      emergency: { ...d.em }, log: [] };
    if (d.provider) S.social[d.provider] = id;
    S.prefs[id] = { ...d.prefs };
    S.notes[id] = [{ id: newId('n'), type: 'system', title: '가입 완료', body: 'NEW MEMBER 배지를 받았어요. 산행 3회를 마치면 매너 점수가 공개돼요.', at: Date.now(), read: false, link: 'manner' }];
    S.miles[id] = [];
    S.session = id; save();
  };
  A.withdraw = async () => {
    const u = me();
    Object.assign(u, { deleted: true, nickname: '탈퇴한 회원', email: null, phone: null, photo: null });
    Object.keys(S.social).forEach(k => { if (S.social[k] === u.id) delete S.social[k]; });
    S.meetups.forEach(m => {
      if (m.host === u.id && m.status === 'open') { m.status = 'cancelled'; m.cancelReason = '호스트가 탈퇴해서 번개가 취소됐어요.'; }
      const x = memberOf(m, u.id); if (x && m.status === 'open' && m.host !== u.id) x.s = 'cancel';
    });
    S.session = null; save();
  };
  A.resetDemo = async () => { const demo = S.demo; S = freshSeed(); S.demo = demo; save(); };

  /* 번개 */
  A.joinMeetup = async id => {                                 // 'ok' 확정 · 'wait' 승인 대기
    const m = meet(id), u = me(), g = mixFull(m, u);
    if (g) fail(`남녀 반반 번개라 ${g} 자리가 다 찼어요`);
    let x = memberOf(m, u.id);
    if (!x) { x = { u: u.id, s: 'wait', at: Date.now() }; m.members.push(x); }
    x.at = Date.now();
    if (m.join === 'first') { x.s = 'ok'; sysMsg(m, `${u.nickname}님이 참가했어요.`); save(); return 'ok'; }
    x.s = 'wait'; save();
    setTimeout(() => { if (hostDecide(m.id, u.id, true) && S.session === u.id) dataChanged('참가가 승인됐어요', { href: `chat-${m.id}`, label: '채팅방' }); }, 9000);
    return 'wait';
  };
  A.leaveMeetup = async id => {
    const m = meet(id), u = me(), x = memberOf(m, u.id); if (!x) return null;
    const was = x.s; x.s = 'cancel'; x.at = Date.now();
    Object.values(m.party.votes || {}).forEach(a => { const i = a.indexOf(u.id); if (i >= 0) a.splice(i, 1); });
    if (was === 'ok') sysMsg(m, `${u.nickname}님이 참가를 취소했어요.`);
    save(); return was;
  };
  A.decide = async (id, userId, approve) => {
    const m = meet(id);
    if (approve && confirmed(m).length >= m.max) fail('정원이 다 찼어요');
    const g = approve && mixFull(m, S.users[userId]);
    if (g) fail(`남녀 반반 번개라 ${g} 자리가 다 찼어요`);
    hostDecide(id, userId, approve);
  };
  A.createMeetup = async pm => {
    pm.id = newId('m');
    sysMsg(pm, '번개 채팅방이 열렸어요.');
    S.meetups.push(pm); save();
    return pm.id;
  };
  A.updateMeetup = async (id, pm) => { const m = meet(id); Object.assign(m, pm, { id }); sysMsg(m, '호스트가 번개 내용을 수정했어요.'); save(); };
  A.cancelMeetup = async id => {
    const m = meet(id);
    m.status = 'cancelled'; m.cancelReason = '호스트가 번개를 취소했어요.';
    m.members.filter(x => x.u !== m.host).forEach(x => notify(x.u, { type: 'cancel', title: '번개 취소', body: `‘${m.title}’ 번개가 호스트 사정으로 취소됐어요.`, link: 'home' }));
    sysMsg(m, '호스트가 번개를 취소했어요.', 'alert'); save();
  };

  /* 산행 당일 */
  A.loadChat = async () => {};
  A.vote = async (id, menu) => {
    const m = meet(id), u = me(); if (m.party.decided) return;
    const V = m.party.votes; Object.keys(V).forEach(k => { V[k] = V[k].filter(x => x !== u.id); });
    (V[menu] = V[menu] || []).push(u.id);
    save();
  };
  A.attend = async id => {                                     // 집결지 위치 확인은 시뮬레이션
    const m = meet(id), u = me(), now = Date.now(), pick = noShowPick(m);
    m.day.att[u.id] = now;
    confirmed(m).forEach((x, i) => { if (x.u !== u.id && x.u !== pick && !m.day.att[x.u]) m.day.att[x.u] = now - (3 + i * 2) * MIN; });
    sysMsg(m, `${u.nickname}님 출석 완료`, 'ok'); save();
  };
  A.startHike = async id => {
    const m = meet(id), now = Date.now(), d = m.day;
    confirmed(m).filter(x => !d.att[x.u]).forEach(x => {          // 미출석 → 노쇼 기록 · 점수 하락
      const pu = S.users[x.u];
      if (!d.noShow.includes(x.u)) d.noShow.push(x.u);
      if (!isNewMember(pu)) pu.score = Math.max(0, pu.score - 10);
      sysMsg(m, `${pu.nickname}님이 출석하지 않아 노쇼로 기록됐어요.`, 'alert');
    });
    if (m.party.mode === 'vote' && !m.party.decided) { const r = voteResult(m); m.party.decided = r.menu; sysMsg(m, `뒤풀이 메뉴가 ‘${r.menu}’(으)로 정해졌어요.`, 'ok'); }
    d.started = true; d.startedAt = now;
    sysMsg(m, `산행 시작! 하산 예정 ${hm(now + COURSE[m.course].min * MIN)}`, 'ok'); save();
  };
  A.descend = async id => {
    const m = meet(id), u = me(), wasNew = isNewMember(u);
    m.day.descended = true; m.status = 'done';
    sysMsg(m, `${u.nickname}님 하산 완료`, 'ok');
    u.hikes = (u.hikes || 0) + 1; (u.log = u.log || []).push({ m: m.m, title: m.title, at: m.start });
    if (wasNew && !isNewMember(u)) notify(u.id, { type: 'system', title: '매너 점수 공개', body: `산행 3회를 마쳐서 매너 점수가 공개됐어요. 지금 ${u.score}점이에요.`, link: 'manner' });
    save();
  };
  A.setSafety = async (id, state) => {                          // 'ok' 괜찮아요 · 'help' 도움 요청
    if (state === 'ok') { const m = meet(id); m.day.safety = 'ok'; sysMsg(m, `${me().nickname}님이 안부 알림에 응답했어요.`, 'ok'); save(); }
    else escalate(id, true);
  };
  A.pickFood = async (id, fid, text) => { const m = meet(id); m.day.food = fid; m.chat.push({ id: newId('c'), u: me().id, text, at: Date.now() }); save(); };
  A.sendChat = async (id, text) => {
    const m = meet(id), u = me();
    m.chat.push({ id: newId('c'), u: u.id, text, at: Date.now() }); save();
    const other = confirmed(m).map(x => x.u).find(x => x !== u.id);
    if (other) setTimeout(() => {                                // 체험판: 다른 참가자의 짧은 답장
      m.chat.push({ id: newId('c'), u: other, text: ['좋아요!', '네, 확인했어요.', '이따 봬요!', '고마워요 :)'][Math.floor(Math.random() * 4)], at: Date.now() });
      save(); dataChanged(null, null, 'chat');
    }, 1600);
  };
  A.submitReview = async (id, marks, report) => {
    const m = meet(id), u = me();
    Object.entries(marks).forEach(([uid2, k]) => {
      const pu = S.users[uid2];
      k.praise.forEach(t => { pu.praise[t] = (pu.praise[t] || 0) + 1; });
      k.bad.forEach(t => { pu.bad = pu.bad || {}; pu.bad[t] = (pu.bad[t] || 0) + 1; });
      if (!isNewMember(pu)) pu.score = clamp(pu.score + Math.min(3, k.praise.length) - 3 * k.bad.length, 0, 100);
    });
    m.reviewed = true; addMiles(u.id, 20, '산행 후 평가 작성');
    const got = PRAISES[Math.floor(Math.random() * 4)];             // 체험판: 다른 참가자가 남긴 칭찬
    u.praise[got] = (u.praise[got] || 0) + 1;
    if (!isNewMember(u)) u.score = Math.min(100, u.score + 1);
    notify(u.id, { type: 'system', title: '받은 칭찬', body: `함께한 분이 ‘${got}’ 칭찬을 남겼어요.`, link: 'manner' });
    if (report) {
      (S.reportsLog = S.reportsLog || []).push({ m: m.id, ...report, at: Date.now(), by: u.id });
      notify(u.id, { type: 'system', title: '신고 접수', body: `‘${report.type}’ 신고가 접수됐어요. 운영팀이 확인 후 알려드릴게요.`, link: 'inbox' });
    }
    save();
  };

  /* 제보 */
  A.uploadPhoto = async dataURL => dataURL;
  A.createReport = async r => {
    const u = me();
    S.reports.unshift({ id: newId('r'), m: r.m, course: r.course, t: r.t, u: u.id, tags: [...r.tags], text: r.text, place: r.place, at: Date.now(), helpful: [], extra: 0, photo: r.photo });
    const amt = 50 + (r.photo ? 30 : 0);
    addMiles(u.id, amt, `제보 · ${MOUNTAIN[r.m].name} ${r.place}`);
    save(); return amt;
  };
  A.toggleHelpful = async rid => {
    const r = S.reports.find(x => x.id === rid), u = me(); if (!r || r.u === u.id) return;
    const i = r.helpful.indexOf(u.id); if (i >= 0) r.helpful.splice(i, 1); else r.helpful.push(u.id);
    save();
  };

  /* 내 정보 · 알림 */
  A.updateProfile = async f => {
    if (Object.values(S.users).some(x => x.id !== me().id && !x.deleted && x.nickname === f.nickname)) fail('이미 쓰고 있는 닉네임이에요.');
    Object.assign(me(), f); save();
  };
  A.updatePrefs = async prefs => { S.prefs[me().id] = { ...prefs }; save(); };
  A.updateEmergency = async em => { me().emergency = { ...em }; save(); };
  A.toggleAlert = async key => {
    const u = me(), i = S.alerts.findIndex(a => a.u === u.id && a.key === key);
    if (i >= 0) S.alerts.splice(i, 1); else S.alerts.push({ u: u.id, key, at: Date.now() });
    save(); return i < 0;
  };
  A.markRead = async nid => { const n = notesOf(me().id).find(x => x.id === nid); if (n) { n.read = true; save(); } };
  A.markAllRead = async () => { notesOf(me().id).forEach(n => { n.read = true; }); save(); };

  /* 체험 모드 전용 (기다려야 생기는 상황 바로 재현) */
  A.simHost = async (id, approve) => { hostDecide(id, me().id, approve); };
  A.closeNow = async id => {
    const m = meet(id), u = me(), conf = confirmed(m);
    if (conf.length < m.min) {
      m.status = 'cancelled'; m.cancelReason = `마감까지 최소 인원(${m.min}명)을 채우지 못해 자동 취소됐어요.`;
      m.members.forEach(x => { if (x.s === 'wait') x.s = 'no'; });
      m.members.forEach(x => notify(x.u, { type: 'cancel', title: '자동 취소', body: `‘${m.title}’ 번개가 최소 인원 미달로 자동 취소됐어요.`, link: x.u === u.id ? `manage-${m.id}` : 'home' }));
      sysMsg(m, m.cancelReason, 'alert'); save(); return 'cancelled';
    }
    m.deadlineH = Math.max(0, (m.start - Date.now()) / HOUR);
    m.members.forEach(x => { if (x.s === 'wait') { x.s = 'no'; notify(x.u, { type: 'reject', title: '모집 마감', body: `‘${m.title}’ 모집이 마감됐어요.`, link: 'home' }); } });
    sysMsg(m, '모집이 마감됐어요. 산행 당일에 만나요!', 'ok'); save(); return 'closed';
  };
  A.simOverdue = async id => {
    const m = meet(id), u = me();
    m.day.overdue = true; m.day.safety = 'asked';
    notify(u.id, { type: 'safety', title: '안부 알림', body: '하산 예정 시간이 30분 지났어요. 괜찮으세요?', link: `chat-${m.id}` });
    sysMsg(m, `하산 예정 시간이 지나 ${u.nickname}님께 안부 알림을 보냈어요.`, 'alert'); save();
  };
  A.simNoAnswer = async id => escalate(id, false);
  return A;
}

/* =====================================================================
   실서비스 (Supabase)
   ===================================================================== */
function createLiveAPI() {
  const A = {
    mode: 'live', sb: null, authError: '', pendingIdentity: null, recovery: false,   // recovery: 비밀번호 재설정 링크로 들어온 상태
    recoveryFailed: false,                                       // 재설정 링크가 만료·사용됨 → 비밀번호 찾기 화면에서 안내
    identity: !!(CFG.portone && CFG.portone.storeId && CFG.portone.channelKey),   // 포트원 휴대폰 본인인증 연결 여부
    providers: (CFG.oauthProviders || []).filter(p => ['kakao', 'naver', 'google', 'apple'].includes(p))
  };
  let sb = null, authUser = null, channel = null, reloadTimer = null, pendingNote = null;

  /* 오류 메시지를 한국어로 */
  const ERR = [
    [/Invalid login credentials/i, '이메일 또는 비밀번호가 맞지 않아요.'],
    [/Email not confirmed/i, '메일함에서 인증 링크를 먼저 눌러 주세요.'],
    [/User already registered/i, '이미 가입된 이메일이에요. 로그인해 주세요.'],
    [/Password should be at least (\d+)/i, m => `비밀번호는 ${m[1]}자 이상이어야 해요.`],
    [/Password should contain/i, '비밀번호에 영문 대·소문자, 숫자, 기호를 섞어 주세요.'],
    [/Unable to validate email|invalid format/i, '이메일 형식이 맞지 않아요.'],
    [/provider is not enabled|Unsupported provider/i, '이 로그인 방법은 아직 설정되지 않았어요.'],
    /* 소셜 로그인 뒤 돌아온 주소의 오류 (Supabase Auth) */
    [/provider_email_needs_verification|Unverified email/i, '이메일 인증이 필요해요. 메일함을 확인해 주세요.'],
    [/already belongs to an existing account/i, '같은 이메일로 가입한 계정이 있어요. 그 계정으로 로그인해 주세요.'],
    [/getting user email from external provider/i, '로그인 서비스에서 이메일 정보를 받지 못했어요. 운영자에게 문의해 주세요.'],
    [/exchange external code|getting user profile from external provider/i, '로그인 서비스와 연결하지 못했어요. 잠시 뒤에 다시 해 주세요.'],
    /* 메일 링크가 만료됐거나 이미 쓰였음 (메일 보안 검사가 먼저 열어 버린 경우 포함) */
    [/otp_expired|link is invalid or has expired|Token has expired or is invalid|flow_state_expired|flow_state_not_found|invalid flow state/i, '링크가 만료됐거나 이미 사용됐어요. 다시 요청해 주세요.'],
    [/access_denied|Canceled By User|User denied/i, '로그인을 취소했어요.'],
    [/profiles_nickname_key/i, '이미 쓰고 있는 닉네임이에요.'],
    [/profile_private_phone_key/i, '이미 가입된 휴대폰 번호예요.'],
    [/nickname_check|char_length\(nickname\)/i, '닉네임은 2~10자로 정해 주세요.'],
    [/email_address_not_authorized|cannot be used as it is not authorized/i, '지금은 이 주소로 메일을 보낼 수 없어요. 운영자에게 문의해 주세요.'],
    /* 비밀번호 찾기·바꾸기 */
    [/should be different from the old password|same_password/i, '이전과 다른 비밀번호를 입력해 주세요.'],
    [/weak_password|known to be weak|easy to guess/i, '너무 쉬운 비밀번호예요. 다른 비밀번호를 입력해 주세요.'],
    [/Auth session missing|session_not_found/i, '링크가 만료됐어요. 비밀번호 찾기를 다시 해 주세요.'],
    [/only request this after (\d+) seconds?/i, m => `${m[1]}초 뒤에 다시 요청해 주세요.`],
    [/only request this after/i, '잠시 뒤에 다시 요청해 주세요.'],
    [/over_email_send_rate_limit|email rate limit/i, '메일을 너무 자주 요청했어요. 잠시 뒤에 다시 해 주세요.'],
    [/Error sending (recovery|confirmation|magic link|email change)|smtp/i, '메일을 보내지 못했어요. 잠시 뒤에 다시 해 주세요.'],
    /* 서버 쪽 설정이 아직 반영되지 않았음 (schema.sql을 다시 실행하지 않은 경우 등) */
    [/Could not find the function|PGRST202|PGRST204|schema cache|column .+ does not exist|42703/i, '서버 업데이트가 아직 반영되지 않았어요. 잠시 뒤에 다시 해 주세요.'],
    /* 사진 올리기 (Storage) */
    [/Payload too large|exceeded the maximum allowed size/i, '사진 용량이 너무 커요. 3MB 이하로 올려 주세요.'],
    [/mime type|invalid_mime_type/i, '이 형식의 사진은 올릴 수 없어요. jpg·png·webp만 돼요.'],
    [/Bucket not found/i, '사진 저장소가 아직 준비되지 않았어요. 운영자에게 문의해 주세요.'],
    [/Invalid API key|No API key/i, '서버에 연결하지 못했어요. 잠시 뒤에 다시 해 주세요.'],
    [/user_banned|is banned/i, '이용이 제한된 계정이에요.'],
    [/rate limit|too many/i, '요청이 너무 많아요. 잠시 뒤에 다시 해 주세요.'],
    [/JWT expired|invalid JWT/i, '로그인이 만료됐어요. 다시 로그인해 주세요.'],
    [/Failed to fetch|NetworkError|Load failed/i, '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.'],
    [/row-level security|permission denied/i, '권한이 없는 요청이에요.']
  ];
  /* 오류를 사용자에게 보여 줄 한국어로. 서버 함수가 보낸 한국어 안내는 그대로 쓰고,
     처리하지 못한 영어 오류는 그대로 보이지 않게 바꿈 (원문은 개발자 도구 Console에 남김) */
  const toErr = e => {
    const msg = String((e && (e.message || e.error_description || e.msg)) || e || '');
    const hay = msg + ' ' + ((e && e.code) || '');
    const hit = ERR.find(([re]) => re.test(hay));
    if (hit) return new Error(typeof hit[1] === 'function' ? hit[1](hay.match(hit[0])) : hit[1]);
    if (/[가-힣]/.test(msg)) return new Error(msg);
    console.warn('[오르미] 처리하지 못한 서버 오류:', e);
    return new Error('요청을 처리하지 못했어요. 잠시 뒤에 다시 해 주세요.');
  };
  const must = res => { if (res.error) throw toErr(res.error); return res.data; };
  /* DB가 예전 schema.sql이라 새 컬럼이 아직 없을 때 (예: profiles.visited) */
  const SCHEMA_MIN = 20261203;
  const SCHEMA_HINT = '[오르미] Supabase DB가 예전 버전이에요. SQL Editor에서 supabase/schema.sql 전체를 다시 실행하세요.';
  const missingColumn = (e, col) => !!e && /PGRST204|42703|schema cache|does not exist/i.test(`${e.code || ''} ${e.message || ''}`) && String(e.message || '').includes(col);
  const rpc = async (fn, args) => must(await sb.rpc(fn, args || {}));
  const iso = ms => new Date(ms).toISOString();
  const ts = s => (s ? Date.parse(s) : null);
  const uid = () => (authUser ? authUser.id : null);
  const here = () => location.origin + location.pathname;

  /* 서버 행 → 화면 캐시(S) 모양 */
  const mapUser = p => ({
    id: p.id, nickname: p.deleted ? '탈퇴한 회원' : p.nickname, birthYear: p.birth_year, gender: p.gender, region: p.region,
    exp: expOf(p.exp), pace: p.pace, drink: p.drink, menus: p.menus || [], dislikes: p.dislikes || '', visited: p.visited || [], score: p.score, hikes: p.hikes,
    hue: p.hue, praise: p.praise || {}, bad: {}, verified: p.verified, photo: p.photo_url, deleted: p.deleted
  });
  const mapMsg = x => ({ id: x.id, u: x.user_id, text: x.body, kind: x.kind || '', at: ts(x.created_at) });
  function mapMeetup(r, chat, me_) {
    const mm = r.meetup_members || [], mine = mm.find(x => x.user_id === me_) || {};
    const votes = {}; (r.votes || []).forEach(v => { (votes[v.menu] = votes[v.menu] || []).push(v.user_id); });
    const att = {}; mm.forEach(x => { if (x.attended_at) att[x.user_id] = ts(x.attended_at); });
    const party = Object.assign({ mode: 'fixed', menu: null, candidates: [], drink: '', cost: 0, split: '', attend: 'optional' }, r.party || {});
    party.votes = votes;
    return {
      id: r.id, title: r.title, m: r.mountain, course: r.course, start: ts(r.start_at), meet: r.meet_point,
      level: r.level, pace: r.pace, summit: r.summit, min: r.min_people, max: r.max_people,
      cond: Object.assign({ ages: [], gender: '무관', minScore: 0, allowNew: true, exp: 0, mix: 'any', noShowBan: false }, r.cond || {}),
      join: r.join_type, deadlineH: r.deadline_hours, party,
      extras: Object.assign({ gear: '', dog: false, beginner: false, intro: '', photo: 'ask', autoCancel: true }, r.extras || {}),
      host: r.host_id, members: mm.map(x => ({ u: x.user_id, s: x.status, at: ts(x.updated_at) })),
      status: r.status, cancelReason: r.cancel_reason || '',
      chat: chat || [], _chatLoaded: !!chat,
      day: { att, started: !!r.started_at, startedAt: ts(r.started_at), descended: !!mine.descended_at, overdue: false,
        safety: mine.safety || null, noShow: mm.filter(x => x.no_show).map(x => x.user_id), food: r.food || null },
      reviewed: !!mine.reviewed_at, createdAt: ts(r.created_at)
    };
  }
  const mapReport = r => ({ id: r.id, m: r.mountain, course: r.course, t: r.t, u: r.user_id, tags: r.tags || [], text: r.body || '', place: r.place,
    at: ts(r.created_at), helpful: (r.report_helpful || []).map(h => h.user_id), extra: 0, photo: r.photo_url });
  const mapNote = n => ({ id: n.id, type: n.type, title: n.title, body: n.body, link: n.link, read: n.read, at: ts(n.created_at) });
  const mapMile = x => ({ id: x.id, amt: x.amount, label: x.label, at: ts(x.created_at) });

  /* 서버 데이터 전체 다시 읽기 */
  A.reload = async () => {
    if (!authUser) { S = blankState(); return; }
    const me_ = authUser.id;
    const since = iso(Date.now() - 120 * DAY), repSince = iso(Date.now() - 7 * DAY);
    const [profs, priv, meets, reps, notes, miles, alerts] = await Promise.all([
      sb.from('profiles').select('*').limit(2000),
      sb.from('profile_private').select('*').eq('id', me_).maybeSingle(),
      sb.from('meetups').select('*, meetup_members(*), votes(*)').gte('start_at', since).order('start_at').limit(500),
      sb.from('reports').select('*, report_helpful(user_id)').gte('created_at', repSince).order('created_at', { ascending: false }).limit(300),
      sb.from('notifications').select('*').eq('user_id', me_).order('created_at', { ascending: false }).limit(100),
      sb.from('mileage').select('*').eq('user_id', me_).order('created_at', { ascending: false }).limit(300),
      sb.from('alerts').select('*').eq('user_id', me_)
    ].map(q => q.then(must)));
    const prevChat = {}; S.meetups.forEach(m => { if (m._chatLoaded) prevChat[m.id] = m.chat; });
    const next = blankState();
    profs.forEach(p => { next.users[p.id] = mapUser(p); });
    next.meetups = meets.map(r => mapMeetup(r, prevChat[r.id], me_));
    next.reports = reps.map(mapReport);
    next.notes[me_] = notes.map(mapNote);
    next.miles[me_] = miles.map(mapMile);
    next.alerts = alerts.map(a => ({ u: a.user_id, key: a.key, at: ts(a.created_at) }));
    next.authId = me_; next.authEmail = authUser.email || '';
    const p = profs.find(x => x.id === me_), u = next.users[me_];
    if (p && !p.deleted) {
      next.prefs[me_] = Object.assign({ approve: true, cancel: true, safety: true, report: true, marketing: false }, p.prefs || {});
      u.email = authUser.email || '';
      if (priv) { u.name = priv.real_name; u.phone = priv.phone; u.emergency = { name: priv.em_name, relation: priv.em_relation, phone: priv.em_phone }; }
      u.log = next.meetups.filter(m => m.day.descended).map(m => ({ m: m.m, title: m.title, at: m.start }));
      next.session = me_;
    }
    S = next;
  };

  /* 실시간 반영: 다른 사람의 참가·채팅·제보·알림이 들어오면 화면을 새로 그림 */
  function scheduleReload(note) {
    if (note) pendingNote = note;
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(async () => {
      try { await A.reload(); } catch (e) { /* 다음 주기에 다시 시도 */ }
      const n = pendingNote; pendingNote = null;
      dataChanged(n ? `새 알림 · ${n}` : null, n ? { href: 'inbox', label: '알림함' } : null);
    }, 400);
  }
  function subscribe() {
    if (channel || !authUser) return;
    channel = sb.channel(`oreumi-${authUser.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, p => {
        const m = meet(p.new.meetup_id);
        if (m && m._chatLoaded && !m.chat.some(x => x.id === p.new.id)) { m.chat.push(mapMsg(p.new)); dataChanged(null, null, 'chat'); }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${authUser.id}` }, p => scheduleReload(p.new && p.new.title))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meetup_members' }, () => scheduleReload())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meetups' }, () => scheduleReload())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'votes' }, () => scheduleReload())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reports' }, () => scheduleReload())
      .subscribe();
  }
  function unsubscribe() { if (channel) { sb.removeChannel(channel); channel = null; } }
  async function afterSignIn(user) { authUser = user; await A.reload(); await A.sweep(); subscribe(); }

  const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/dist/umd/supabase.js';
  const PORTONE_SDK = 'https://cdn.portone.io/v2/browser-sdk.js', IV_KEY = 'oreumi.iv', IV_PURPOSE = 'oreumi.iv.purpose', PW_KEY = 'oreumi.pwreset';
  const koNote = m => (m && /[가-힣]/.test(m) ? ` (${m})` : '');   // 포트원 안내는 한국어일 때만 덧붙임
  const store = (k, v) => { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* 저장소를 못 씀 */ } };
  const stored = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const loadScript = (src, what = 'Supabase 라이브러리') => new Promise((res, rej) => {
    const el = document.createElement('script');
    el.src = src; el.onload = res;
    el.onerror = () => rej(new Error(`${what}를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.`));
    document.head.appendChild(el);
  });

  A.init = async () => {
    /* 모바일 본인인증 창에서 돌아온 경우: 주소의 결과를 꺼내 두고 지움 (Supabase가 code 값을 로그인 코드로 착각하지 않게) */
    const back = new URL(location.href);
    if (back.searchParams.has('identityVerificationId')) {
      A.pendingIdentity = { id: back.searchParams.get('identityVerificationId'), code: back.searchParams.get('code'), message: back.searchParams.get('message') };
      ['identityVerificationId', 'identityVerificationTxId', 'transactionType', 'code', 'message', 'pgCode', 'pgMessage'].forEach(k => back.searchParams.delete(k));
      history.replaceState(null, '', back.pathname + back.search + back.hash);
    }
    if (!window.supabase || !window.supabase.createClient) await loadScript(SUPABASE_JS);
    sb = A.sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    /* DB 버전 확인 (기다리지 않음): 예전 버전이면 운영자가 볼 수 있게 Console에 안내 */
    Promise.resolve(sb.rpc('schema_version')).then(({ data, error }) => {
      A.schemaOutdated = !!error || !(Number(data) >= SCHEMA_MIN);
      if (A.schemaOutdated) console.warn(SCHEMA_HINT, error || `schema_version ${data}`);
    }).catch(() => {});
    /* 로그인 상태 변화는 세션을 복원하기 전에 들어야 비밀번호 재설정 링크(PASSWORD_RECOVERY)를 놓치지 않음 */
    sb.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') { authUser = null; A.recovery = false; unsubscribe(); S = blankState(); dataChanged(); }
      else if (session && session.user) authUser = session.user;
      if (event === 'PASSWORD_RECOVERY') { A.recovery = true; if (BOOTED) go('reset-pw', true); }
    });
    /* Supabase가 돌려보낸 오류 (소셜 로그인 실패·취소, 만료된 메일 링크 등). 주소의 ? 뒤와 # 뒤 양쪽에 붙어 옴 */
    const url = new URL(location.href);
    const hp = new URLSearchParams(/(^#|&)(error|error_code|error_description)=/.test(url.hash) ? url.hash.slice(1) : '');
    const pick = k => url.searchParams.get(k) || hp.get(k);
    const authErr = pick('error_description') || pick('error'), errCode = pick('error_code') || '';
    A.authError = authErr ? toErr({ message: authErr, code: errCode }).message : '';
    const linkExpired = /otp_expired|link is invalid or has expired/i.test(`${errCode} ${authErr || ''}`);
    const { data } = await sb.auth.getSession();
    let resetAt = 0;
    try { resetAt = Number(localStorage.getItem(PW_KEY)) || 0; } catch (e) { /* 없음 */ }
    const resetting = Date.now() - resetAt < 2 * HOUR;               // 이 브라우저에서 비밀번호 재설정 메일을 요청했음
    if (linkExpired && resetting) A.recoveryFailed = true;
    if (url.searchParams.has('code') && data.session && resetting) A.recovery = true;
    // 메일 링크를 다른 브라우저에서 연 경우: 인증은 끝났지만 세션은 이 브라우저에 없음
    if (url.searchParams.has('code') && !data.session && !A.authError) {
      A.authError = resetting ? '비밀번호 재설정 링크는 요청한 브라우저에서 열어 주세요.' : '로그인을 마치지 못했어요. 메일 인증을 했다면 이메일로 로그인해 주세요.';
    }
    ['code', 'error', 'error_code', 'error_description'].forEach(k => url.searchParams.delete(k));   // 로그인 후 주소 정리
    history.replaceState(null, '', url.pathname + url.search + (hp.has('error') || hp.has('error_description') ? '' : url.hash));   // # 뒤의 오류도 지움
    if (data.session) await afterSignIn(data.session.user);
  };

  /* 로그인 · 가입 */
  A.signInEmail = async (email, pw) => { const d = must(await sb.auth.signInWithPassword({ email: email.trim(), password: pw })); await afterSignIn(d.user); };
  /* 소셜 로그인: 구글·카카오·애플은 Supabase 기본 공급자, 네이버는 커스텀 공급자(custom:naver · README 3단계) */
  const OAUTH_ID = { naver: 'custom:naver' };
  A.signInOAuth = async p => { must(await sb.auth.signInWithOAuth({ provider: OAUTH_ID[p] || p, options: { redirectTo: here() } })); return 'redirect'; };
  A.signUpEmail = async (email, pw) => {                        // 'session' 바로 진행 · 'confirm' 인증 메일 확인 필요
    const d = must(await sb.auth.signUp({ email: email.trim(), password: pw, options: { emailRedirectTo: here() } }));
    if (d.session) { await afterSignIn(d.user); return 'session'; }
    if (d.user && Array.isArray(d.user.identities) && d.user.identities.length === 0) throw new Error('이미 가입된 이메일이에요. 로그인해 주세요.');
    return 'confirm';
  };
  A.signOut = async () => { unsubscribe(); await sb.auth.signOut(); authUser = null; A.recovery = false; S = blankState(); };

  /* 아이디 찾기 (체험용 본인인증): 이름·휴대폰이 같은 회원의 가린 이메일·로그인 방법. 포트원을 연결했으면 startIdentity('find') */
  A.findAccount = async (name, phone) => rpc('find_account', { p_name: name, p_phone: phone });
  /* 비밀번호 찾기: Supabase가 재설정 메일을 보냄 → 링크를 누르면 이 사이트로 돌아와 PASSWORD_RECOVERY */
  A.requestPasswordReset = async email => {
    must(await sb.auth.resetPasswordForEmail(email, { redirectTo: here() }));
    try { localStorage.setItem(PW_KEY, String(Date.now())); } catch (e) { /* 없어도 됨 */ }
  };
  A.updatePassword = async pw => {
    must(await sb.auth.updateUser({ password: pw }));
    A.recovery = false;
    try { localStorage.removeItem(PW_KEY); } catch (e) { /* 없음 */ }
  };

  /* 휴대폰 본인인증 (포트원 · PASS·문자). 인증창을 마치면 서버(Edge Function identity-verify)가 포트원에서 결과를 직접 확인함.
     PC는 팝업 결과로 바로 이어지고, 모바일은 인증창으로 이동했다가 돌아와서 pendingIdentity로 이어짐 */
  A.koNote = koNote;
  A.identityPurpose = () => stored(IV_PURPOSE) || 'signup';         // 'signup' 가입 · 'find' 아이디 찾기
  A.startIdentity = async (purpose = 'signup') => {
    if (!window.PortOne) await loadScript(PORTONE_SDK, '본인인증 모듈');
    const id = `oreumi${crypto.randomUUID().replace(/-/g, '').slice(0, 28)}`;   // 영문·숫자 40자 이하
    store(IV_KEY, id); store(IV_PURPOSE, purpose);
    const r = await window.PortOne.requestIdentityVerification({ storeId: CFG.portone.storeId, channelKey: CFG.portone.channelKey, identityVerificationId: id, redirectUrl: here() });
    if (!r) return 'redirect';
    if (r.code) throw new Error(`본인인증을 마치지 못했어요.${koNote(r.message)}`);
    return A.confirmIdentity(r.identityVerificationId);
  };
  A.confirmIdentity = async id => {
    if (!id || id !== stored(IV_KEY)) throw new Error('이 브라우저에서 시작한 본인인증이 아니에요. 다시 인증해 주세요.');   // 남이 보낸 인증 결과 링크로 가입하는 것 방지
    const purpose = A.identityPurpose();
    const { data, error } = await sb.functions.invoke('identity-verify', { body: purpose === 'find' ? { identityVerificationId: id, purpose } : { identityVerificationId: id } });
    if (error || !data) throw new Error('본인인증 결과를 확인하지 못했어요. 잠시 뒤에 다시 해 주세요.');
    if (data.ok) { store(IV_KEY, null); store(IV_PURPOSE, null); }
    return data;   // { ok, reason } · 가입: { name, birthYear, gender, phone, test } · 아이디 찾기: { accounts }
  };
  A.phoneCheck = async phone => ({ inUse: !!(await rpc('phone_in_use', { p_phone: phone })) });
  A.completeSignup = async d => {
    if (!uid()) throw new Error('로그인 정보가 없어요. 처음부터 다시 시도해 주세요.');
    const photo = d.photo ? await A.uploadPhoto(d.photo, 'avatar') : null;
    await rpc('create_profile', { p: {
      nickname: d.nickname, birth_year: d.birthYear, gender: d.gender, region: d.region, exp: d.exp, pace: d.pace, drink: d.drink,
      menus: d.menus, dislikes: d.dislikes, visited: d.visited || [], hue: d.hue, photo_url: photo, prefs: d.prefs,
      real_name: d.name, phone: d.phone, em_name: d.em.name, em_relation: d.em.relation, em_phone: d.em.phone
    } });
    await A.reload();
    const lost = (d.visited || []).length && !((S.users[uid()] || {}).visited || []).length;   // 예전 가입 함수는 다녀온 산을 저장하지 않음
    if (lost) console.warn(SCHEMA_HINT);
    return { partial: !!lost };
  };
  A.withdraw = async () => { await rpc('withdraw'); await A.signOut(); };

  /* 번개 */
  const meetRow = pm => ({
    title: pm.title, mountain: pm.m, course: pm.course, start_at: iso(pm.start), meet_point: pm.meet, duration_min: COURSE[pm.course].min,
    level: pm.level, pace: pm.pace, summit: pm.summit, min_people: pm.min, max_people: pm.max, cond: pm.cond, join_type: pm.join,
    deadline_hours: Math.round(pm.deadlineH),
    party: { mode: pm.party.mode, menu: pm.party.menu, candidates: pm.party.candidates, drink: pm.party.drink, cost: pm.party.cost, split: pm.party.split, attend: pm.party.attend },
    extras: pm.extras
  });
  A.joinMeetup = async id => { const st = await rpc('join_meetup', { p_meetup: id }); await A.reload(); return st; };
  A.leaveMeetup = async id => { const was = roleIn(meet(id)); await rpc('leave_meetup', { p_meetup: id }); await A.reload(); return was; };
  A.decide = async (id, userId, approve) => { await rpc('decide_member', { p_meetup: id, p_user: userId, p_approve: approve }); await A.reload(); };
  A.createMeetup = async pm => {
    const d = must(await sb.from('meetups').insert(Object.assign({ host_id: uid() }, meetRow(pm))).select('id').single());
    await A.reload(); return d.id;
  };
  A.updateMeetup = async (id, pm) => {
    const rows = must(await sb.from('meetups').update(meetRow(pm)).eq('id', id).select('id'));
    if (!rows.length) throw new Error('이 번개는 수정할 수 없어요.');
    await A.reload();
  };
  A.cancelMeetup = async id => { await rpc('cancel_meetup', { p_meetup: id }); await A.reload(); };

  /* 산행 당일 (상태가 바뀌면 채팅방 시스템 메시지도 다시 읽음) */
  A.loadChat = async id => {
    const rows = must(await sb.from('chat_messages').select('*').eq('meetup_id', id).order('created_at').limit(500));
    const m = meet(id); if (m) { m.chat = rows.map(mapMsg); m._chatLoaded = true; }
  };
  const dayStep = fn => async (id, ...args) => { await fn(id, ...args); await A.reload(); await A.loadChat(id); };
  A.vote = async (id, menu) => { await rpc('cast_vote', { p_meetup: id, p_menu: menu }); await A.reload(); };
  A.attend = dayStep(id => rpc('attend', { p_meetup: id }));
  A.startHike = dayStep(id => rpc('start_hike', { p_meetup: id }));
  A.descend = dayStep(id => rpc('descend', { p_meetup: id }));
  A.setSafety = dayStep((id, state) => rpc('set_safety', { p_meetup: id, p_state: state === 'ok' ? 'ok' : 'help' }));
  A.pickFood = dayStep((id, fid, text) => rpc('pick_food', { p_meetup: id, p_food: fid, p_text: text }));
  A.sendChat = async (id, text) => {
    const row = must(await sb.from('chat_messages').insert({ meetup_id: id, user_id: uid(), body: text }).select().single());
    const m = meet(id); if (m && !m.chat.some(x => x.id === row.id)) m.chat.push(mapMsg(row));
  };
  A.submitReview = async (id, marks, report) => { await rpc('submit_review', { p_meetup: id, p_marks: marks, p_report: report || null }); await A.reload(); };

  /* 제보 · 사진 */
  A.uploadPhoto = async (dataURL, kind) => {
    if (!dataURL || !/^data:/.test(dataURL)) return dataURL || null;
    const blob = await (await fetch(dataURL)).blob();
    const path = `${uid()}/${kind}-${Date.now().toString(36)}.jpg`;
    must(await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false }));
    return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
  };
  A.createReport = async r => {
    const photo = r.photo ? await A.uploadPhoto(r.photo, 'report') : null;
    must(await sb.from('reports').insert({ user_id: uid(), mountain: r.m, course: r.course, place: r.place, t: r.t, tags: r.tags, body: r.text, photo_url: photo }));
    await A.reload();
    return 50 + (photo ? 30 : 0);
  };
  A.toggleHelpful = async rid => {
    const r = S.reports.find(x => x.id === rid); if (!r || r.u === uid()) return;
    if (r.helpful.includes(uid())) must(await sb.from('report_helpful').delete().eq('report_id', rid).eq('user_id', uid()));
    else must(await sb.from('report_helpful').insert({ report_id: rid, user_id: uid() }));
    await A.reload();
  };

  /* 내 정보 · 알림 */
  A.updateProfile = async f => {
    const photo = f.photo && /^data:/.test(f.photo) ? await A.uploadPhoto(f.photo, 'avatar') : (f.photo || null);
    const row = { nickname: f.nickname, region: f.region, hue: f.hue, photo_url: photo, exp: f.exp, pace: f.pace, drink: f.drink, menus: f.menus, dislikes: f.dislikes, visited: f.visited || [] };
    let res = await sb.from('profiles').update(row).eq('id', uid()), partial = false;
    if (res.error && missingColumn(res.error, 'visited')) {              // DB에 다녀온 산 칸이 아직 없음 → 나머지는 저장
      console.warn(SCHEMA_HINT, res.error);
      const { visited, ...rest } = row;
      res = await sb.from('profiles').update(rest).eq('id', uid()); partial = true;
    }
    must(res);
    await A.reload();
    return { partial };                                                // partial: 다녀온 산은 저장하지 못함
  };
  A.updatePrefs = async prefs => { must(await sb.from('profiles').update({ prefs }).eq('id', uid())); S.prefs[uid()] = { ...prefs }; };
  A.updateEmergency = async em => {
    must(await sb.from('profile_private').update({ em_name: em.name, em_relation: em.relation, em_phone: em.phone }).eq('id', uid()));
    await A.reload();
  };
  A.toggleAlert = async key => {
    const on = S.alerts.some(a => a.u === uid() && a.key === key);
    if (on) must(await sb.from('alerts').delete().eq('user_id', uid()).eq('key', key));
    else must(await sb.from('alerts').insert({ user_id: uid(), key }));
    await A.reload(); return !on;
  };
  A.markRead = async nid => { must(await sb.from('notifications').update({ read: true }).eq('id', nid)); const n = notesOf(uid()).find(x => x.id === nid); if (n) n.read = true; };
  A.markAllRead = async () => { must(await sb.from('notifications').update({ read: true }).eq('user_id', uid()).eq('read', false)); notesOf(uid()).forEach(n => { n.read = true; }); };

  /* 주기 정리 (마감 미달 자동 취소 · 하산 지연 안부 알림 등) · 바뀐 게 있으면 true */
  A.sweep = async () => {
    if (!authUser) return false;
    try { const r = await rpc('sweep'); return !!(r && (r.cancelled || r.safety)); } catch (e) { return false; }
  };
  return A;
}
