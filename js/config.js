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
  supabaseUrl: '',        // 예: 'https://abcdefghijklmn.supabase.co'
  supabaseAnonKey: '',    // 예: 'sb_publishable_xxxxxxxx' 또는 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'

  // Supabase Authentication → Sign In / Providers에서 켠 소셜 로그인만 적어요. 예: ['kakao', 'google', 'apple']
  oauthProviders: [],

  // (선택) 발표용 '데모 계정으로 둘러보기' 버튼에 쓸 계정. 앱에서 가입을 마친 뒤 적어 두면 버튼이 나타나요.
  // 여기 적은 비밀번호는 누구나 볼 수 있으니, 데모 전용 계정만 쓰세요.
  demoEmail: '',
  demoPassword: ''
};
