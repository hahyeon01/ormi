/* 오르미 설정
 *
 * Supabase에 연결하려면 아래 두 값을 채우세요. (Supabase 대시보드 상단 Connect 버튼 또는 Project Settings에서 확인)
 *   supabaseUrl     : Project URL
 *   supabaseAnonKey : Publishable key(sb_publishable_…) 또는 예전 방식의 anon public key(eyJ…)
 * 비워 두면 브라우저 안에서만 동작하는 체험판(예시 데이터)으로 실행돼요.
 *
 * 이 두 값은 웹에 공개돼도 괜찮아요. 데이터는 schema.sql의 보안 정책(RLS)이 지켜요.
 * Secret key(sb_secret_…)나 service_role 키는 절대 여기에 넣지 마세요.
 */
window.OREUMI_CONFIG = {
  supabaseUrl: 'https://ufjmzmqmisprgwbvejvn.supabase.co',        // 예: 'https://abcdefghijklmn.supabase.co'
  supabaseAnonKey: 'sb_publishable_RdvqaJMWmt6H3pxptRZ-8Q_M4FXgCp5',    // 예: 'sb_publishable_xxxxxxxx' 또는 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'

  // 설정을 마친 소셜 로그인만 적어요. 적은 순서대로 버튼이 나와요. 예: ['kakao', 'naver', 'google']
  // 구글·카카오·애플은 Supabase 기본 공급자, 네이버는 커스텀 공급자(custom:naver)로 연결해요. 설정 방법은 README 3단계.
  oauthProviders: ['google', 'kakao', 'naver'],

  // (선택) 휴대폰 본인인증(PASS)을 실제로 연결: 포트원 콘솔의 상점 아이디와 본인인증 채널 키. 둘 다 공개돼도 괜찮아요.
  // 비워 두면 체험용 본인인증(인증번호 123456)으로 동작해요. 설정 방법은 README 6단계.
  portone: { storeId: '', channelKey: '' }
};
