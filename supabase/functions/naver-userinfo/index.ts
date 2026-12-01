/* 오르미 · 네이버 로그인용 회원 정보 변환 (Supabase Edge Function)
 *
 * Supabase Auth에는 네이버 공급자가 없어서 커스텀 공급자(custom:naver)로 연결합니다.
 * 로그인 중에 Supabase가 이 함수를 '회원 정보(UserInfo) 주소'로 부르면,
 * 받은 네이버 액세스 토큰으로 네이버 회원 정보를 읽고 Supabase가 이해하는 표준 모양({ sub })으로 돌려줍니다.
 *   네이버 응답: { resultcode: '00', message: 'success', response: { id, nickname, ... } }
 *   돌려주는 값: { sub: id }
 *
 * - 비밀 키를 쓰지 않아요. 토큰을 가진 사람이 원래 네이버에서 볼 수 있는 정보만 다뤄요.
 * - 이메일·이름 등은 일부러 넘기지 않아요. 계정은 네이버 회원 식별값(id)으로만 구분해서,
 *   같은 이메일을 쓰는 다른 계정과 자동으로 합쳐지지 않게 해요.
 *   그래서 Supabase 커스텀 공급자 설정에서 'Allow users without email'을 켜야 해요.
 * - Supabase 서버가 네이버 토큰을 들고 부르므로(Supabase 로그인 토큰이 아님) 배포할 때 JWT 검증을 꺼야 해요.
 *   CLI: supabase functions deploy naver-userinfo --no-verify-jwt
 */
const NAVER_ME = 'https://openapi.naver.com/v1/nid/me';

const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

Deno.serve(async (req) => {
  if (req.method !== 'GET') return reply({ error: 'method_not_allowed' }, 405);

  const auth = req.headers.get('Authorization') || '';
  if (!/^Bearer\s+\S+$/i.test(auth)) return reply({ error: 'missing_token' }, 401);

  let res;
  try {
    res = await fetch(NAVER_ME, { headers: { Authorization: auth } });
  } catch (_e) {
    return reply({ error: 'naver_unreachable' }, 502);
  }
  const data = await res.json().catch(() => null);
  const profile = data && data.resultcode === '00' && data.response;
  if (!res.ok || !profile || !profile.id) {
    const status = res.status === 401 || (data && data.resultcode === '024') ? 401 : 502;   // 024: 네이버 인증 실패(토큰 만료 등)
    return reply({ error: 'naver_error', message: (data && data.message) || `HTTP ${res.status}` }, status);
  }

  return reply({ sub: String(profile.id) });
});
