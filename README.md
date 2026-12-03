# 오르미

본인인증 기반 등산 번개 매칭 웹앱(관악산 · 북한산 · 아차산)입니다.
린캔버스 · IA · 플로차트를 참고하고, Figma 템플릿 “Trustworthy App Download”의 디자인 요소로 만들었습니다.

## 두 가지 실행 방식

| | 체험판 | 실서비스 |
| --- | --- | --- |
| 조건 | `js/config.js`가 비어 있을 때 | `js/config.js`에 Supabase 주소·키를 넣었을 때 |
| 데이터 | 이 브라우저에만 저장되는 예시 데이터 | Supabase 데이터베이스 (모든 사용자가 공유) |
| 로그인 | 가짜 소셜 로그인 · 휴대폰 인증(체험용) | 이메일 가입·로그인, 카카오·네이버·구글·애플 로그인 (실제 인증) |
| 실시간 | 자동 응답 흉내 | 다른 사람의 채팅·참가 신청·알림이 바로 반영 |

빌드 과정이 없는 정적 사이트라서, 설치할 것 없이 `index.html`을 열거나 그대로 Vercel에 올리면 됩니다.

---

## 배포하기 (Supabase + Vercel)

### 1. Supabase 프로젝트 만들기

1. [supabase.com](https://supabase.com)에서 **New project**를 만들어요. Region은 **Northeast Asia (Seoul)** 을 추천해요.
2. 왼쪽 **SQL Editor → New query**에 `supabase/schema.sql` 전체를 붙여넣고 **Run**. 여러 번 실행해도 안전해요.
   - 테이블 13개, 보안 정책(RLS), 서버 함수, 실시간 설정, 사진 저장소(`photos` 버킷)가 한 번에 만들어져요.
   - **앱 코드를 새로 올릴 때마다 이 파일도 다시 실행하세요.** 코드만 배포하고 SQL을 안 돌리면 새 기능(다녀온 산·아이디 찾기·참가 조건 등)이 서버에 없어서 저장이 안 되거나 "서버 업데이트가 아직 반영되지 않았어요"가 나와요. 브라우저 개발자 도구(F12) Console에 `[오르미] Supabase DB가 예전 버전이에요`가 보이면 이 경우예요.
3. (선택) 같은 방법으로 `supabase/seed.sql`을 실행하면 예시 회원 10명 · 번개 6개 · 제보가 들어가서 처음 연 앱이 비어 보이지 않아요. 실제 운영 전에는 파일 안의 **[1] 블록만** 실행해서 예시 데이터를 지우세요.
4. 대시보드 상단 **Connect** 버튼(또는 Project Settings)에서 두 값을 복사해 `js/config.js`에 넣어요.
   ```js
   supabaseUrl: 'https://abcdefghijklmn.supabase.co',   // Project URL
   supabaseAnonKey: 'sb_publishable_...',               // Publishable key (예전 프로젝트는 anon public key)
   ```
   이 두 값은 공개돼도 괜찮아요. **Secret key(`sb_secret_…`)나 `service_role` 키는 절대 넣지 마세요.**

### 2. 로그인 설정 (Supabase → Authentication)

**URL Configuration**
- **Site URL**: Vercel 배포 주소 (예: `https://oreumi.vercel.app`)
- **Redirect URLs**에 추가:
  - `https://oreumi.vercel.app/**` (실제 배포 주소로)
  - `http://127.0.0.1:3000/**`, `http://localhost:3000/**` (VS Code Live Preview로 확인할 때)

**이메일 가입** — 꼭 확인하세요
- Supabase 기본 메일은 **조직(Team) 멤버 주소로만, 프로젝트 전체 시간당 2통**까지만 보내요. 이대로면 일반 사용자는 인증 메일을 받지 못해 가입이 막혀요.
- 수업·발표용이면 **Sign In / Providers → Email의 Confirm email을 끄세요.** 가입하면 바로 로그인돼요.
- 실제 운영이라면 **Custom SMTP**(무료 플랜 포함)를 연결한 뒤 Confirm email을 켜세요.

**아이디·비밀번호 찾기**
- **아이디 찾기**: 이름과 휴대폰 번호로 본인인증(체험용 번호 `123456`)하면, 가입한 계정의 이메일(일부 가림)과 로그인 방법(이메일·카카오·구글·네이버)을 보여 줘요. 6단계에서 포트원을 연결하면 PASS 본인인증으로 찾아요. `require_identity`를 켜면 이름·번호만으로는 찾을 수 없어요.
- **비밀번호 찾기**: 가입한 이메일을 넣으면 Supabase가 재설정 메일을 보내요. 메일의 링크를 누르면 오르미로 돌아와 새 비밀번호를 정해요. 링크는 **요청한 브라우저에서** 열어야 해요.
- 재설정 메일도 위 '이메일 가입'과 같은 제한이 있어요. 기본 메일은 팀원 주소로만 가니, 일반 사용자에게 보내려면 **Custom SMTP**를 연결하세요. 메일 문구는 Authentication → Emails의 Reset Password 템플릿에서 바꿀 수 있어요.
- 링크로 돌아올 주소가 위 **Redirect URLs**에 있어야 해요.

**소셜 로그인**은 3단계에서 따로 설정해요.

### 3. 소셜 로그인 연결 (선택)

체험판의 소셜 버튼은 흉내만 내요. **실제 인증은 Supabase를 연결한 실서비스에서만** 돼요.
공급자마다 ① 개발자 콘솔에 앱 등록 → ② Supabase에 키 입력 → ③ `js/config.js`의 `oauthProviders`에 이름 추가 순서로 해요. 적은 순서대로 버튼이 나와요.

```js
oauthProviders: ['kakao', 'naver', 'google'],
```

모든 개발자 콘솔에 등록할 **Callback(Redirect) URL**은 하나예요. `<project-ref>`는 Supabase 주소 `https://<project-ref>.supabase.co`의 앞부분이에요.

```
https://<project-ref>.supabase.co/auth/v1/callback
```

**구글** ([공식 안내](https://supabase.com/docs/guides/auth/social-login/auth-google))
1. [Google Cloud Console](https://console.cloud.google.com) → **Google 인증 플랫폼**에서 앱 정보를 입력하고 **클라이언트 만들기**: 유형 **웹 애플리케이션**, 승인된 리디렉션 URI에 Callback URL
2. Supabase → Authentication → **Sign In / Providers → Google**을 켜고 Client ID · Client Secret 입력
3. 처음엔 **테스트** 상태라 테스트 사용자로 등록한 계정만 로그인돼요. 누구나 쓰게 하려면 **대상 → 앱 게시**를 누르세요. (이메일·프로필만 쓰면 보통 별도 심사 없이 게시돼요)

**카카오** ([공식 안내](https://supabase.com/docs/guides/auth/social-login/auth-kakao))

Supabase는 카카오에 **이메일 · 닉네임 · 프로필 사진을 항상 함께** 요청해요. 이 동의항목 중 하나라도 설정돼 있지 않으면 카카오가 **KOE205** 오류로 로그인을 막아요.
이메일 동의항목은 **비즈 앱**에서만 켤 수 있어서 비즈 앱 전환이 꼭 필요해요. (Supabase의 Allow users without an email로는 해결되지 않아요)
1. [Kakao Developers](https://developers.kakao.com)에서 앱 만들기 → **카카오 로그인 사용 설정 ON**, **Redirect URI**에 Callback URL 등록
2. **비즈 앱 전환**: 앱 설정의 비즈니스(비즈니스 정보) 메뉴 → **개인 개발자 비즈 앱 전환**. 사업자 없이 본인 인증과 약관 동의로 전환돼요.
3. **카카오 로그인 → 동의항목**: 닉네임 · 프로필 사진 · 카카오계정(이메일)을 모두 켜요. 이메일은 **필수 동의**를 권해요. 선택 동의로 두면 Supabase 카카오 설정의 **Allow users without an email**도 켜세요.
4. **REST API 키** = Client ID, **Client Secret**을 발급하고 상태를 사용함으로 = Client Secret
5. Supabase → Sign In / Providers → **Kakao**를 켜고 두 값 입력

**네이버** — Supabase에 기본 공급자가 없어서 **커스텀 공급자 + 작은 Edge Function**으로 연결해요.

네이버는 회원 정보를 `{ "response": { "id": … } }`처럼 한 겹 감싸서 주는데, Supabase는 표준 모양(`{ "sub": … }`)만 읽어요. 그 사이를 `supabase/functions/naver-userinfo/index.ts`가 바꿔 줘요. 비밀 키 없이 네이버에 회원 정보를 묻기만 하는 함수예요.
1. **Edge Function 올리기**
   - 대시보드: **Edge Functions → Deploy a new function → Via Editor** → 이름 `naver-userinfo` → `index.ts` 내용을 붙여넣고 **Deploy**
   - 함수 상세 화면에서 **JWT 검증(Verify JWT)을 끄고** 저장하세요. Supabase 서버가 네이버 토큰을 들고 부르는 함수라서, 켜 두면 401로 막혀요. 다시 배포하면 도로 켜질 수 있으니 배포할 때마다 확인하세요.
   - CLI를 쓴다면: `supabase functions deploy naver-userinfo --no-verify-jwt --project-ref <project-ref>`
2. **[네이버 개발자센터](https://developers.naver.com/apps) → Application 등록**
   - 사용 API **네이버 로그인**. 제공 정보는 **별명** 하나만 골라도 돼요. 오르미는 네이버 회원 식별값만 써요.
   - 로그인 오픈 API 서비스 환경 **PC 웹**: 서비스 URL은 배포 주소, **Callback URL**은 위의 Callback URL
   - 등록한 뒤 Client ID · Client Secret을 복사해요.
3. **Supabase → Sign In / Providers → 맨 아래 Custom Providers → New Provider → Manual configuration**

   | 항목 | 값 |
   | --- | --- |
   | Identifier | `custom:naver` |
   | Name | `네이버` |
   | Client ID · Client Secret | 네이버에서 복사한 값 |
   | Authorization URL | `https://nid.naver.com/oauth2.0/authorize` |
   | Token URL | `https://nid.naver.com/oauth2.0/token` |
   | UserInfo URL | `https://<project-ref>.supabase.co/functions/v1/naver-userinfo` |
   | Scopes | 비워 두기 (꼭 넣어야 하면 `profile`) |
   | PKCE | 끄기 (네이버 로그인 API 문서에 PKCE가 없어요) |
   | Allow users without email | **켜기** |

   종류를 고르는 칸이 있으면 **OAuth2**(OIDC 아님)를 고르세요. 이메일은 일부러 넘기지 않아요. 계정을 네이버 회원 식별값으로만 구분해서, 같은 이메일을 쓰는 다른 계정과 자동으로 합쳐지지 않게 하려는 거예요. 무료 플랜은 커스텀 공급자를 3개까지 만들 수 있어요.
4. 네이버 앱은 처음에 **개발 중** 상태라서 개발자센터 **멤버관리**에 등록한 아이디만 로그인할 수 있어요. 수업·발표라면 쓸 사람의 네이버 아이디를 테스터로 등록하고, 누구나 쓰게 하려면 **네이버 로그인 검수**를 요청하세요.

**애플**은 유료 Apple Developer Program 가입이 필요해요. ([공식 안내](https://supabase.com/docs/guides/auth/social-login/auth-apple))

### 4. Vercel에 올리기

1. GitHub에 새 저장소를 만들고 이 폴더 내용을 올려요. (웹에서 **Add file → Upload files**로 끌어다 놓아도 돼요)
2. [vercel.com](https://vercel.com) → **Add New → Project** → 저장소 **Import**
3. **Framework Preset: Other**, Build Command는 비워 두기. `index.html`이 저장소 맨 위가 아니라 `oreumi/` 안에 있다면 **Root Directory**를 `oreumi`로 지정
4. **Deploy** → 나온 주소(`https://….vercel.app`)를 2단계의 Site URL · Redirect URLs에 넣어요.

이후 `js/config.js`나 다른 파일을 고쳐서 GitHub에 올리면 Vercel이 자동으로 다시 배포해요.

### 5. (선택) 서버에서 자동 정리 돌리기

모집 마감 미달 자동 취소, 하산 지연 안부 확인, 무응답 알림, 지난 번개 완료 처리는 `sweep()` 함수가 해요.
기본으로는 **누군가 앱을 열어 두었을 때 1분마다** 실행돼요. 아무도 앱을 열지 않아도 제때 처리하려면:

1. **Integrations → Cron**(또는 Database → Extensions에서 `pg_cron`)을 켜요.
2. SQL Editor에서 실행:
   ```sql
   select cron.schedule('oreumi-sweep', '* * * * *', 'select public.sweep()');
   ```

### 6. (선택) 휴대폰 본인인증(PASS) 연결 — 포트원

연결하지 않으면 가입 첫 단계의 본인인증은 체험용이에요. 인증번호 `123456`으로 통과하고, 입력한 이름·번호를 그대로 저장해요.
[포트원](https://portone.io)을 연결하면 실제 본인인증 창(PASS 앱·문자)으로 인증해요. 서버(Edge Function `identity-verify`)가 포트원에서 결과를 직접 확인하고, 그 이름·생년월일·성별·휴대폰만 저장해요.

> **먼저 알아 두세요**
> - 실제 사람을 인증하려면 **사업자등록**과 본인인증 대행사(다날·KCP·KG이니시스) **계약**이 필요해요. 실제 인증은 건당 요금이 있어요(계약 조건에 따라 다름).
> - 포트원 콘솔 가입은 무료예요. 계약 전에는 **테스트 채널**로 같은 흐름을 끝까지 시험할 수 있어요. 테스트 채널은 실제 인증이 아니에요. 포트원 안내 기준으로 KCP 테스트 채널은 문자가 오지 않고 아무 숫자 6자리로 통과해요.

**1. 포트원 준비** ([본인인증 연동 안내](https://developers.portone.io/opi/ko/extra/identity-verification/readme-v2?v=v2))
1. [포트원 관리자 콘솔](https://admin.portone.io)에 가입해요.
2. **연동 정보**에서 **상점 아이디**(`store-…`)를 복사해요.
3. 같은 화면 **식별코드 · API Keys → V2 API**에서 **API Secret**을 발급해요. 비밀 값이니 대화창·GitHub·`config.js`에 넣지 마세요.
4. **채널 관리**에서 채널을 추가해요. 환경 **테스트**, 채널 속성 **본인인증**, 대행사(예: KCP)를 고르고 **채널 키**(`channel-key-…`)를 복사해요.

**2. Supabase**
1. SQL Editor에서 `supabase/schema.sql` 전체를 다시 실행해요. 본인인증 결과 표(`identity_checks`)와 저장 함수가 추가돼요.
2. Edge Function `identity-verify`를 올려요. 네이버와 같은 방법(**Edge Functions → Deploy a new function → Via Editor**)으로 이름 `identity-verify`, 내용은 `supabase/functions/identity-verify/index.ts`예요. 올린 뒤 함수 상세 화면에서 **JWT 검증을 꺼요**. 로그인 회원은 함수 안에서 직접 확인해요.
   CLI: `supabase functions deploy identity-verify --no-verify-jwt --project-ref <project-ref>`
3. **Edge Functions → Secrets**에 두 값을 넣어요: `PORTONE_API_SECRET`(API Secret), `PORTONE_STORE_ID`(상점 아이디)

**3. 앱** — `js/config.js`에 공개 값 두 개를 적고 커밋·푸시해요.
```js
portone: { storeId: 'store-…', channelKey: 'channel-key-…' }
```
가입 첫 단계가 **휴대폰 본인인증 하기** 버튼으로 바뀌어요. PC는 팝업, 모바일은 인증창으로 이동했다가 돌아와요.

**4. (권장) 서버에서 본인인증 강제** — 켜면 본인인증 없이 가입하는 요청을 서버가 거절해요.
```sql
insert into public.app_settings values ('require_identity', 'on') on conflict (key) do update set value = 'on';
```

**5. 실제 인증으로 바꾸기**
- 포트원 콘솔에서 비즈니스(사업자) 정보를 등록하고, 본인인증 대행사와 계약한 뒤 **실연동 채널**을 추가해요. `config.js`의 `channelKey`를 실연동 채널 키로 바꿔요.
- Secrets에 `PORTONE_LIVE_ONLY` = `true`를 추가해요. 테스트 채널로 한 인증을 거절해요.
- 다날은 CI·통신사·전화번호 제공을 계약할 때 함께 신청해야 해요. KCP는 KCP 상점관리자 → 부가서비스 → 휴대폰본인확인에서 **신규 연동방식(V2) 사용**을 켜야 해요.

**저장하는 정보**: 이름·생년월일·성별·휴대폰은 본인만 볼 수 있어요. CI·DI(사람마다 고유한 값)는 원문 대신 해시만 저장해서, 같은 사람이 여러 계정을 만들지 못하게 해요. 만 19세 미만은 서버에서 거절해요. 테스트 채널 인증은 값이 가짜일 수 있어서 사람 단위 중복은 확인하지 않고, 휴대폰 번호 중복만 확인해요.

### 문제가 생기면

| 증상 | 확인할 것 |
| --- | --- |
| “서버에 연결하지 못했어요” | `js/config.js`의 주소·키, 인터넷 연결 |
| 소셜 로그인 후 다시 로그인 화면 | Redirect URLs에 지금 주소가 있는지 |
| 카카오 화면에 **KOE205** | 3단계 카카오: 비즈 앱 전환 후 닉네임·프로필 사진·이메일 동의항목을 모두 켰는지 |
| 카카오·네이버 화면에 redirect URI 오류 (카카오 KOE006 등) | 개발자 콘솔에 Callback URL(`…supabase.co/auth/v1/callback`)을 정확히 등록했는지 |
| 네이버 로그인 뒤 “로그인 서비스와 연결하지 못했어요” | `naver-userinfo` 함수의 JWT 검증이 꺼져 있는지, 커스텀 공급자의 UserInfo URL · Client Secret. Edge Functions → naver-userinfo → Logs에서 호출 기록을 확인 |
| 네이버 로그인 뒤 “이메일 정보를 받지 못했어요” | 커스텀 공급자의 **Allow users without email**이 켜져 있는지 |
| 네이버 로그인이 안 되는 아이디가 있어요 | 네이버 앱이 개발 중이면 멤버관리에 등록한 아이디만 돼요 |
| 구글 화면에 “액세스 차단됨” | 동의 화면이 테스트 상태면 테스트 사용자로 등록하거나 앱 게시 |
| 프로필 저장 때 “다녀온 산은 아직 저장할 수 없어서…” · 가입 때 고른 다녀온 산이 안 보여요 | DB에 다녀온 산 칸이 없어요. SQL Editor에서 `schema.sql` 전체를 다시 실행 |
| “서버 업데이트가 아직 반영되지 않았어요” | 앱 코드는 새것인데 Supabase에 새 서버 함수가 없어요. SQL Editor에서 `schema.sql` 전체를 다시 실행 |
| “요청을 처리하지 못했어요” | 미리 정해 두지 않은 오류예요. 브라우저 개발자 도구(F12) → Console의 `[오르미] 처리하지 못한 서버 오류`에서 원문을 확인 |
| 비밀번호 재설정 메일이 안 와요 | 2단계 **아이디·비밀번호 찾기**: 기본 메일은 팀원 주소로만 가요. Custom SMTP 연결 |
| 재설정 링크를 눌렀는데 “링크가 만료됐어요” | 요청한 브라우저에서 열었는지, Redirect URLs에 사이트 주소가 있는지. 링크는 한 번만 쓸 수 있어요 |
| 인증 메일이 안 와요 | 2단계 **이메일 가입** (Confirm email 끄기 또는 SMTP 연결) |
| 사진 업로드 실패 | Storage에 `photos` 버킷이 있는지. 없으면 Storage → New bucket에서 이름 `photos`, Public으로 만들고 schema.sql을 다시 실행 |
| 본인인증 창이 안 떠요 · “본인인증을 마치지 못했어요” | `config.js`의 `portone.storeId` · `channelKey`, 포트원 채널 속성이 **본인인증**인지 |
| “본인인증 결과를 확인하지 못했어요” | `identity-verify` 함수가 올라갔는지, JWT 검증이 꺼져 있는지. Edge Functions → identity-verify → Logs 확인 |
| “본인인증 설정이 끝나지 않았어요” | Secrets의 `PORTONE_API_SECRET`(V2 API Secret)이 맞는지 |
| 다른 사람 채팅이 바로 안 보여요 | Database → Publications → `supabase_realtime`에 `chat_messages`가 있는지 |
| SQL 실행 중 오류 | 오류 메시지 전체를 복사해 두고 해당 줄을 확인 |

---

## 데이터와 보안

- **테이블**: 회원 공개 프로필(`profiles`), 본인만 보는 정보(`profile_private`: 실명·휴대폰·비상연락처), 번개(`meetups`), 참가자(`meetup_members`), 메뉴 투표(`votes`), 채팅(`chat_messages`), 제보(`reports`, `report_helpful`), 알림(`notifications`), 마일리지(`mileage`), 산행 후 평가(`reviews`), 신고(`abuse_reports`), 새 번개 알림 설정(`alerts`), 휴대폰 본인인증 결과(`identity_checks`: 서버 함수만 읽고 씀), 서비스 설정(`app_settings`)
- **모든 테이블에 RLS**가 켜져 있어요. 채팅은 참가가 확정된 사람만 읽고 쓸 수 있고, 휴대폰·비상연락처는 본인만 볼 수 있어요.
- **매너 점수 · 마일리지 · 참가 승인 · 출석 · 하산 체크**는 브라우저에서 직접 바꿀 수 없고, 조건을 검사하는 서버 함수(RPC)로만 바뀌어요.
- **사진**(프로필·제보)은 Storage `photos` 버킷에 저장돼요. 읽기는 공개, 올리기는 본인 폴더에만, 3MB 이하 jpg·png·webp.

## 실서비스에서 아직 시뮬레이션인 것

| 기능 | 지금 동작 | 실제로 하려면 |
| --- | --- | --- |
| 휴대폰 본인인증(PASS) | 포트원을 연결하지 않으면 인증번호 `123456`으로 통과하고 입력한 이름·번호를 그대로 저장 | 6단계: 포트원 연결 (서버 검증까지 구현됨). 실제 사람 인증은 사업자등록 + 대행사 계약 필요 |
| 비상연락처 알림 | 채팅방에 알리고, 본인에게 “비상연락처에 직접 연락하세요” 알림 | 문자 발송 붙이기 (아래) |
| 위치 확인(제보·출석) | 제보는 브라우저 위치로 그 산 등산로 2.5km 안인지 확인 (위치는 저장 안 함). 출석은 위치 확인 없이 모임 당일에만 가능 | 서버에서도 거리 검사 (위치 값을 함께 보내 확인) |

**문자 발송 붙이기**: Supabase **Edge Function**을 만들고, `meetup_members`의 `safety`가 `escalated`로 바뀔 때 **Database Webhook**으로 호출해서 `profile_private.em_phone`으로 문자 서비스 API를 부르면 돼요. 문자 서비스 키는 Edge Function의 Secrets에만 넣으세요.
연결한 뒤에는 `supabase/schema.sql`의 `escalate_safety` 함수와 `js/screens.js`의 안부 확인 문구를 “보냈어요”로 바꾸세요.

## 지도·날씨 (외부 서비스 · 키 없음)

체험판과 실서비스 모두 그대로 동작하고, 따로 가입하거나 키를 넣을 필요가 없어요.

| 기능 | 쓰는 서비스 | 받지 못하면 |
| --- | --- | --- |
| 코스 지도 (코스 상세 · 번개 상세) | [Leaflet](https://leafletjs.com) + [OpenStreetMap](https://www.openstreetmap.org) 지도. 오른쪽 위 버튼으로 **지형도**([OpenTopoMap](https://opentopomap.org)) 전환 | 실제 경로로 그린 그림을 보여 줘요 |
| 코스 경로 · 거리 · 고도 · 시설 | `js/trails.js` (OpenStreetMap 등산로를 미리 받아 둔 파일) | — (앱 안에 들어 있음) |
| 날씨 | [Open-Meteo](https://open-meteo.com) 예보 — 산 아래와 정상 고도 각각, 16일치, 30분마다 새로 받음 | 평년 기온으로 추정하고 “추정”이라고 표시해요 |

- **코스 경로 다시 만들기**: `tools/build_trails.py`가 [BRouter](https://brouter.de)(OpenStreetMap 등산로 + SRTM 고도)로 경로를 받고, OpenStreetMap에서 경로 근처의 화장실·약수터·쉼터를 찾아 `js/trails.js`를 만들어요. 코스를 고치거나 더하려면 파일 위쪽 `WAYPOINTS`에 지점을 적고 `python3 tools/build_trails.py`를 실행하세요. 앱은 실행 중에 이 서비스들을 부르지 않아요.
- **고도**: 지형 데이터는 바위 정상 높이를 조금 낮게 잡아서, 정상까지 가는 코스는 알려진 정상 높이(연주대 632m 등)에 맞춰 보정해요.
- **이용 조건**: 지도 아래 출처 표기(© OpenStreetMap 등)는 지우지 마세요. OpenStreetMap 기본 지도 서버는 소규모 사용만 허용하니, 사용자가 많아지면 타일 제공 업체로 바꾸세요. Open-Meteo는 비상업적 이용이 무료예요. 상업 서비스로 운영하면 유료 플랜이 필요해요.
- 기상청 모델은 지금 Open-Meteo에서 값을 주지 않아요. 기상청 자료를 직접 쓰려면 공공데이터포털 키와 Edge Function이 필요해요.

---

## 체험판 (config.js가 비어 있을 때)

예시 데이터가 채워진 상태로 시작해요. 로그인 화면에서 **카카오로 계속하기**를 누르면 예시 회원 ‘산들바람’으로 들어가요.
진행 상황은 이 브라우저에만 저장되고, `설정 → 데모 데이터 초기화`로 처음 상태로 돌아가요.

| 체험용 입력 | 값 |
| --- | --- |
| 본인인증 번호 | `123456` (다른 번호는 인증 실패) |
| 이미 가입된 회원으로 인증 | 휴대폰 `010-1234-5678` |
| 소셜 로그인 | 카카오 = 가입된 계정, 네이버·구글·애플 = 미가입 → 회원가입 |

**체험 모드**: `설정 → 체험 모드`를 켜면, 실제로는 기다려야 생기는 상황을 바로 재현하는 버튼이 점선 상자로 나타나요. (실서비스에서는 이 메뉴가 없어요)

- 승인 대기 중인 번개 → 호스트가 승인 / 거절
- 내가 만든 번개 → 지금 모집 마감하기 (최소 인원 미달이면 자동 취소)
- 산행 중 채팅방 → 하산 예정 시간 30분 지남 → 안부 알림에 응답하지 않음
- 제보 올리기 → 실제 위치 대신 '산 근처에 있음 / 멀리 있음'으로 바꿔 보기
- 매너 점수 → 산행 3회 전 / 30점 이하 상태 보기 (마이페이지 첫 화면에도 반영)

## 화면 구성

- 로그인 전: 랜딩 · 로그인(간편·소셜/이메일) · 아이디 찾기 · 비밀번호 찾기(재설정 메일 → 새 비밀번호) · 회원가입(본인인증 → 프로필 → 등산 정보(경력·페이스·다녀온 산) → 뒤풀이 취향 → 비상연락처 → 약관) · 가입 완료
- 번개 찾기: 번개 목록(내 조건에 맞는 번개만, 산·날짜·메뉴·난이도 필터) · 번개 상세
- 번개 만들기: 6단계 작성 · 미리보기·등록
  - 참가 조건: 나이대 · 성별 · 혼성 비율(남녀 반반이면 한 성별은 최대 인원의 절반까지) · 최소 매너 점수 · NEW MEMBER 받기(끄면 산행 3회 전 회원은 참가 불가) · 경력 · 노쇼 이력자 제외(최근 3개월)
  - 참가 방식: 선착순/승인제 · 모집 마감 · 최소 인원 미달 시 자동 취소 여부
  - 뒤풀이: 메뉴 지정 / 참가자 투표 / 뒤풀이 없음 · 참석 필수/선택 · 음주 · 비용 · 정산(N빵/각자 계산)
  - 기타: 준비물 · 초보 환영 · 반려견 · 사진 촬영(찍어요/원하는 사람만/안 찍어요)
  - 집결 장소 기본값은 고른 코스의 들머리 역이에요. 날짜를 바꾸면 제목 예시도 바로 바뀌어요.
- 홈의 '조건이 안 맞는 N개 보기': 기본 목록은 참여 가능한 번개만 보여 주고, 링크를 누르면 참여 불가 번개를 이유와 함께 참고용으로 보여 줘요(참가 버튼은 잠김).
- 산 지도·제보: 산 선택 · 실시간 제보 · 제보 올리기 · 코스 목록 · 코스 지도 · 준비물 추천
- 내 번개: 참가 예정 · 내가 만든 번개(승인·거절, 수정·취소) · 채팅방(메뉴 투표, 출석 체크, 산행 시작·하산 체크인, 하산 맛집) · 산행 후 평가·신고
- 마이페이지: 매너 점수·받은 칭찬 · 마일리지 · 산행 기록 · 프로필·취향 수정 · 비상연락처 · 설정(알림 · 화면 모드)
- 알림함: 참가 승인·거절, 자동 취소, 안부 알림, 내 산행 코스 새 제보

## 화면을 보면서 글자 고치기 (실시간 미리보기)

1. VS Code 확장(`Ctrl+Shift+X`)에서 **Live Preview**(Microsoft)를 설치해요.
2. 메뉴 **파일 → 자동 저장**을 켜요. 고칠 때마다 저장돼서 미리보기가 바로 바뀌어요.
3. `index.html`을 열고 편집기 오른쪽 위 미리보기 아이콘(또는 우클릭 → **Show Preview**)을 누르면 옆 창에 앱이 떠요.
4. 바꾸고 싶은 문구를 `Ctrl+Shift+F`로 검색해서 해당 파일에서 고치거나 지워요. 보던 화면과 로그인은 그대로 유지돼요.

`js/config.js`를 채운 뒤에는 미리보기도 실제 데이터베이스에 연결돼요. 소셜 로그인까지 확인하려면 2단계의 localhost 주소를 Redirect URLs에 넣어 두세요.

| 바꾸려는 글 | 파일 |
| --- | --- |
| 화면 제목·버튼·안내 문구 | `js/screens.js` |
| 랜딩 헤드라인·사이드바·하단 메뉴 이름 | `js/ui.js` (`sideHTML`, `gnbHTML`) |
| 누른 뒤 뜨는 메시지 | `js/app.js` |
| 오류 안내 문구 | `js/api.js` (`ERR`) |
| 산·코스·뒤풀이 메뉴·제보 태그·맛집 이름 | `js/core.js` |
| 코스 경로·시설 (지도에 그려지는 선) | `tools/build_trails.py`의 `WAYPOINTS`를 고친 뒤 다시 실행 |
| 체험판 예시 번개·닉네임·제보·알림 | `js/seed.js` |
| 실서비스 예시 데이터 | `supabase/seed.sql` (고친 뒤 SQL Editor에서 다시 실행) |
| 서버가 보내는 알림·채팅방 안내 문구 | `supabase/schema.sql` (고친 뒤 다시 실행) |
| 색·글꼴·크기 | `css/style.css` (맨 위 `:root`, 다크 모드는 바로 아래 `:root[data-theme="dark"]`) |

- JS 파일의 글은 백틱(`` ` ``) 안에 있어요. 백틱·따옴표·`${...}`·`<태그>`는 남기고 글자만 고치세요. 화면이 하얗게 비면 `Ctrl+Z`로 되돌리면 돼요.
- `js/seed.js`를 고치면 체험판이 새 예시 데이터로 다시 시작돼요. 로그인은 유지돼요.

## 폴더 구조

```
index.html            셸: 좌측 사이드바 + 메인 컬럼 + 모바일 하단 메뉴
css/style.css         디자인 토큰(라이트/다크)과 컴포넌트
js/config.js          Supabase 연결 설정 (비우면 체험판)
js/icons.js           라인 아이콘
js/core.js            상수(산·코스·메뉴·태그·맛집), 시간(KST)·일몰, 날씨(Open-Meteo), 참가 조건 비교
js/trails.js          코스 실제 경로·고도·시설 (tools/build_trails.py로 만든 데이터)
js/seed.js            체험판 예시 데이터
js/map.js             코스 지도(Leaflet + OpenStreetMap, 대체 그림)·고도 그래프·제보 사진·산 그래픽
js/ui.js              화면 상태, 공통 컴포넌트, 사이드바/상단 바/하단 메뉴
js/api.js             데이터 계층: 체험판(브라우저 저장)과 실서비스(Supabase)를 같은 함수로 제공
js/screens.js         화면
js/app.js             버튼 동작, 해시 라우터, 이벤트
supabase/schema.sql   테이블 · 보안 정책 · 서버 함수 · 실시간 · 사진 저장소
supabase/seed.sql     (선택) 실서비스용 예시 데이터
supabase/functions/naver-userinfo/   네이버 로그인용 회원 정보 변환 (Edge Function)
supabase/functions/identity-verify/  휴대폰 본인인증 결과 확인·저장 (Edge Function)
tools/build_trails.py 코스 경로 데이터 만들기 (한 번만 실행)
assets/               Figma 템플릿에서 가져온 사진·아이콘 타일(웹용으로 줄임)
```

## 디자인 출처

Figma “Trustworthy App Download (Community)” 파일의 Styles 프레임 값을 그대로 썼습니다.

- 색: 다크 올리브 `#394508`, 라임 `#D2FD9C`, 미드 그린 `#619111`, 섹션 바탕 `#EDEDED`
- 글꼴: Manrope(라틴·숫자) + IBM Plex Sans KR(한글)
- 구조: 데스크톱 고정 사이드바 + 760px 메인 컬럼, 모바일은 사이드바가 위로 접힘
- 컴포넌트: 메뉴 타일, 라임 버튼, 벤토 카드, 헤더 이미지 위 알림 표시, 로고 월, 아이콘 타일, CTA 이미지 카드

## 참고

- 예시 회원·번개·제보·상호명은 모두 가상입니다. 코스 경로와 등산로 시설은 OpenStreetMap 실제 데이터입니다.
- 지도·경로 데이터: © OpenStreetMap contributors (ODbL) · 지형도 © OpenTopoMap (CC-BY-SA) · 고도 SRTM · 날씨 Open-Meteo (CC BY 4.0)
- 모집 마감 시각이 지나도 최소 인원이 안 되면 번개가 자동 취소됩니다.
- `assets/`의 사진·아이콘은 Figma Community 템플릿에 들어 있던 이미지입니다. 외부에 공개 배포할 때는 템플릿 라이선스를 확인하세요.
