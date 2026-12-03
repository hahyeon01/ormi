/* 오르미 · 휴대폰 본인인증 확인 (Supabase Edge Function)
 *
 * 앱이 포트원 본인인증 창(PASS·문자)을 마치면 본인인증 번호(identityVerificationId)만 이 함수에 보냅니다.
 * 이 함수가 포트원 서버에서 결과를 직접 조회해서, 서버가 확인한 이름·생년월일·성별·휴대폰만 DB에 저장합니다.
 * (브라우저가 보낸 이름·생년월일은 믿지 않음)
 *
 * 필요한 비밀 값 (Edge Functions → Secrets)
 *   PORTONE_API_SECRET  포트원 콘솔 → 연동 정보 → V2 API Secret   (필수 · 절대 브라우저에 넣지 마세요)
 *   PORTONE_STORE_ID    포트원 상점 아이디 store-…                 (권장 · 다른 상점의 인증을 받지 않게)
 *   PORTONE_LIVE_ONLY   'true'면 테스트 채널로 한 인증은 거절        (실제 계약 후 켜기)
 * SUPABASE_URL과 서비스 키(SUPABASE_SERVICE_ROLE_KEY 또는 SUPABASE_SECRET_KEYS)는 Supabase가 자동으로 넣어 줍니다.
 *
 * 배포할 때 JWT 검증을 꺼 주세요(함수 안에서 로그인 회원을 직접 확인함).
 *   CLI: supabase functions deploy identity-verify --no-verify-jwt
 *
 * 용도(purpose)
 *   가입(기본)    로그인한 회원의 본인인증 결과를 저장 → { ok: true, name, birthYear, gender, phone, test }
 *   'find'        아이디 찾기. 로그인 없이, 같은 사람(CI·DI) 또는 같은 휴대폰으로 가입한 계정의 가린 이메일·로그인 방법
 *                 → { ok: true, accounts: [{ email, providers, joined }] }
 * 실패: { ok: false, reason } — reason: login_required · not_found · not_verified · missing_fields · test_channel
 *                               underage · duplicate · reused · not_configured · portone_error
 */
const PORTONE_API = 'https://api.portone.io';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const fail = (reason, status = 200) => reply({ ok: false, reason }, status);
const env = (k) => Deno.env.get(k) || '';

/* 서비스 키: 예전 방식(service_role JWT) 또는 새 방식(sb_secret_…) */
function serviceKey() {
  if (env('SUPABASE_SERVICE_ROLE_KEY')) return env('SUPABASE_SERVICE_ROLE_KEY');
  try {
    const keys = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}');
    return keys.default || Object.values(keys)[0] || '';
  } catch (_e) {
    return '';
  }
}
/* 새 방식 키(sb_…)는 apikey 헤더로만, 예전 JWT 키는 Authorization에도 */
const keyHeaders = (key) => (key.startsWith('sb_') ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` });

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return fail('method_not_allowed', 405);

  const secret = env('PORTONE_API_SECRET'), supabaseUrl = env('SUPABASE_URL'), svc = serviceKey();
  if (!secret || !supabaseUrl || !svc) return fail('not_configured', 500);

  // 1) 본인인증 번호 · 용도
  const body = await req.json().catch(() => ({}));
  const id = String((body && body.identityVerificationId) || '');
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(id)) return fail('bad_request', 400);
  const finding = body && body.purpose === 'find';

  // 2) 가입이면 로그인한 회원 확인 (앱이 보낸 로그인 토큰을 Supabase Auth에 물어봄). 아이디 찾기는 로그인 전이라 건너뜀
  let user = null;
  if (!finding) {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token) return fail('login_required');
    const who = await fetch(`${supabaseUrl}/auth/v1/user`, { headers: { apikey: req.headers.get('apikey') || svc, Authorization: `Bearer ${token}` } });
    if (!who.ok) return fail('login_required');
    user = await who.json();
    if (!user || !user.id) return fail('login_required');
  }

  // 3) 포트원에서 결과 조회
  const storeId = env('PORTONE_STORE_ID');
  const q = storeId ? `?storeId=${encodeURIComponent(storeId)}` : '';
  let res;
  try {
    res = await fetch(`${PORTONE_API}/identity-verifications/${encodeURIComponent(id)}${q}`, { headers: { Authorization: `PortOne ${secret}` } });
  } catch (_e) {
    return fail('portone_error', 502);
  }
  if (res.status === 404) return fail('not_found');
  if (!res.ok) return fail(res.status === 401 || res.status === 403 ? 'not_configured' : 'portone_error', 502);
  const iv = await res.json();
  if (iv.status !== 'VERIFIED') return fail('not_verified');
  const isTest = !!(iv.channel && iv.channel.type === 'TEST');
  if (isTest && env('PORTONE_LIVE_ONLY') === 'true') return fail('test_channel');

  const c = iv.verifiedCustomer || {};
  const birth = String(c.birthDate || ''), gender = c.gender === 'MALE' ? 'M' : c.gender === 'FEMALE' ? 'F' : '';
  const phone = String(c.phoneNumber || '').replace(/\D/g, '');
  // 같은 사람 확인용: DI(이 서비스 안에서 고유) 또는 CI. 원문은 저장하지 않고 해시만.
  // 테스트 채널은 값이 가짜일 수 있어서 사람 단위 중복 확인을 하지 않음 (휴대폰 번호 중복은 확인)
  const key = c.di || c.ci;
  const identityHash = key && !isTest ? await sha256(`oreumi:${key}`) : null;

  // 아이디 찾기: 저장하지 않고 계정만 찾음 (service_role 전용 함수 · 이메일은 가려서 돌려줌)
  if (finding) {
    if (!identityHash && !phone) return fail('missing_fields');
    const found = await fetch(`${supabaseUrl}/rest/v1/rpc/find_account_by_identity`, {
      method: 'POST',
      headers: { ...keyHeaders(svc), 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_hash: identityHash, p_phone: phone }),
    });
    if (!found.ok) {
      console.error('find_account_by_identity', found.status, await found.text());
      return fail('db_error', 500);
    }
    return reply({ ok: true, accounts: await found.json() });
  }

  // 4) 가입: 이름·생년월일·성별이 있어야 함
  if (!c.name || !/^\d{4}-\d{2}-\d{2}$/.test(birth) || !gender) return fail('missing_fields');

  // 5) DB에 저장 (service_role 전용 함수 · 중복·미성년·재사용을 여기서 확인)
  const saved = await fetch(`${supabaseUrl}/rest/v1/rpc/record_identity`, {
    method: 'POST',
    headers: { ...keyHeaders(svc), 'Content-Type': 'application/json' },
    body: JSON.stringify({ p: { user_id: user.id, verification_id: id, name: c.name, birth_date: birth, gender, phone, identity_hash: identityHash, is_test: isTest } }),
  });
  if (!saved.ok) {
    console.error('record_identity', saved.status, await saved.text());
    return fail('db_error', 500);
  }
  const result = await saved.json();
  if (result !== 'ok') return fail(result);

  return reply({ ok: true, name: c.name, birthYear: Number(birth.slice(0, 4)), gender, phone, test: isTest });
});
