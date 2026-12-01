# 오르미

본인인증 기반 등산 번개 매칭 웹앱(관악산 · 북한산 · 아차산)입니다.
린캔버스 · IA · 플로차트를 참고하고, Figma 템플릿 “Trustworthy App Download”의 디자인 요소로 만들었습니다.

## 두 가지 실행 방식

| | 체험판 | 실서비스 |
| --- | --- | --- |
| 조건 | `js/config.js`가 비어 있을 때 | `js/config.js`에 Supabase 주소·키를 넣었을 때 |
| 데이터 | 이 브라우저에만 저장되는 예시 데이터 | Supabase 데이터베이스 (모든 사용자가 공유) |
| 로그인 | 데모 계정 · 가짜 소셜 로그인 | 이메일 가입·로그인, 카카오·구글·애플 로그인 |
| 실시간 | 자동 응답 흉내 | 다른 사람의 채팅·참가 신청·알림이 바로 반영 |

빌드 과정이 없는 정적 사이트라서, 설치할 것 없이 `index.html`을 열거나 그대로 Vercel에 올리면 됩니다.

---

## 배포하기 (Supabase + Vercel)

### 1. Supabase 프로젝트 만들기

1. [supabase.com](https://supabase.com)에서 **New project**를 만들어요. Region은 **Northeast Asia (Seoul)** 을 추천해요.
2. 왼쪽 **SQL Editor → New query**에 `supabase/schema.sql` 전체를 붙여넣고 **Run**. 여러 번 실행해도 안전해요.
   - 테이블 13개, 보안 정책(RLS), 서버 함수, 실시간 설정, 사진 저장소(`photos` 버킷)가 한 번에 만들어져요.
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

**소셜 로그인** (선택)
- **Sign In / Providers**에서 켠 뒤, `js/config.js`의 `oauthProviders`에 적어야 버튼이 나타나요. 예: `['kakao', 'google']`
- 각 서비스 개발자 콘솔에 등록할 Callback URL: `https://<project-ref>.supabase.co/auth/v1/callback` (Providers 화면에서 복사)
- **카카오**: [Kakao Developers](https://developers.kakao.com)에서 앱 생성 → REST API 키(=Client ID), 카카오 로그인 Client Secret(활성화 필요), 카카오 로그인 사용 설정 ON, Redirect URI에 Callback URL 등록, 동의항목에 닉네임·프로필 사진 설정.
  이메일(`account_email`) 동의항목은 **비즈 앱만** 쓸 수 있어요. 비즈 앱이 아니면 Supabase 카카오 설정에서 **Allow users without an email**을 켜세요. ([공식 안내](https://supabase.com/docs/guides/auth/social-login/auth-kakao))
- **구글**: Google Cloud Console → 사용자 인증 정보 → OAuth 클라이언트 ID(웹 애플리케이션) → 승인된 리디렉션 URI에 Callback URL. ([공식 안내](https://supabase.com/docs/guides/auth/social-login/auth-google))
- **애플**: 유료 Apple Developer Program 가입이 필요해요. ([공식 안내](https://supabase.com/docs/guides/auth/social-login/auth-apple))
- **네이버**: Supabase가 지원하지 않아서 실서비스에서는 버튼이 나타나지 않아요. (체험판에서만 보임)

### 3. Vercel에 올리기

1. GitHub에 새 저장소를 만들고 이 폴더 내용을 올려요. (웹에서 **Add file → Upload files**로 끌어다 놓아도 돼요)
2. [vercel.com](https://vercel.com) → **Add New → Project** → 저장소 **Import**
3. **Framework Preset: Other**, Build Command는 비워 두기. `index.html`이 저장소 맨 위가 아니라 `oreumi/` 안에 있다면 **Root Directory**를 `oreumi`로 지정
4. **Deploy** → 나온 주소(`https://….vercel.app`)를 2단계의 Site URL · Redirect URLs에 넣어요.

이후 `js/config.js`나 다른 파일을 고쳐서 GitHub에 올리면 Vercel이 자동으로 다시 배포해요.

### 4. (선택) 서버에서 자동 정리 돌리기

모집 마감 미달 자동 취소, 하산 지연 안부 확인, 무응답 알림, 지난 번개 완료 처리는 `sweep()` 함수가 해요.
기본으로는 **누군가 앱을 열어 두었을 때 1분마다** 실행돼요. 아무도 앱을 열지 않아도 제때 처리하려면:

1. **Integrations → Cron**(또는 Database → Extensions에서 `pg_cron`)을 켜요.
2. SQL Editor에서 실행:
   ```sql
   select cron.schedule('oreumi-sweep', '* * * * *', 'select public.sweep()');
   ```

### 5. (선택) 발표용 데모 계정

앱에서 이메일로 가입을 마친 계정을 `js/config.js`의 `demoEmail` · `demoPassword`에 적으면 첫 화면에 **데모 계정으로 둘러보기** 버튼이 생겨요.
여기 적은 비밀번호는 누구나 볼 수 있으니 데모 전용 계정만 쓰세요.

### 문제가 생기면

| 증상 | 확인할 것 |
| --- | --- |
| “서버에 연결하지 못했어요” | `js/config.js`의 주소·키, 인터넷 연결 |
| 소셜 로그인 후 다시 로그인 화면 | Redirect URLs에 지금 주소가 있는지 |
| 인증 메일이 안 와요 | 2단계 **이메일 가입** (Confirm email 끄기 또는 SMTP 연결) |
| 사진 업로드 실패 | Storage에 `photos` 버킷이 있는지. 없으면 Storage → New bucket에서 이름 `photos`, Public으로 만들고 schema.sql을 다시 실행 |
| 다른 사람 채팅이 바로 안 보여요 | Database → Publications → `supabase_realtime`에 `chat_messages`가 있는지 |
| SQL 실행 중 오류 | 오류 메시지 전체를 복사해 두고 해당 줄을 확인 |

---

## 데이터와 보안

- **테이블**: 회원 공개 프로필(`profiles`), 본인만 보는 정보(`profile_private`: 실명·휴대폰·비상연락처), 번개(`meetups`), 참가자(`meetup_members`), 메뉴 투표(`votes`), 채팅(`chat_messages`), 제보(`reports`, `report_helpful`), 알림(`notifications`), 마일리지(`mileage`), 산행 후 평가(`reviews`), 신고(`abuse_reports`), 새 번개 알림 설정(`alerts`)
- **모든 테이블에 RLS**가 켜져 있어요. 채팅은 참가가 확정된 사람만 읽고 쓸 수 있고, 휴대폰·비상연락처는 본인만 볼 수 있어요.
- **매너 점수 · 마일리지 · 참가 승인 · 출석 · 하산 체크**는 브라우저에서 직접 바꿀 수 없고, 조건을 검사하는 서버 함수(RPC)로만 바뀌어요.
- **사진**(프로필·제보)은 Storage `photos` 버킷에 저장돼요. 읽기는 공개, 올리기는 본인 폴더에만, 3MB 이하 jpg·png·webp.

## 실서비스에서 아직 시뮬레이션인 것

| 기능 | 지금 동작 | 실제로 하려면 |
| --- | --- | --- |
| 휴대폰 본인인증(PASS) | 인증번호 `123456`으로 통과, 입력한 이름·번호를 그대로 저장 | 본인인증 대행사(PASS·NICE 등) 계약 + 서버에서 결과 검증 |
| 비상연락처 알림 | 채팅방에 알리고, 본인에게 “비상연락처에 직접 연락하세요” 알림 | 문자 발송 붙이기 (아래) |
| 위치 확인(제보·출석) | 위치 확인 없이 진행 (출석은 모임 당일에만 가능) | 브라우저 위치 권한 + 서버 거리 검사 |
| 날씨 | 서울 월평균 기온·고도로 추정 (일몰 시각만 실제 계산) | 기상청 API |

**문자 발송 붙이기**: Supabase **Edge Function**을 만들고, `meetup_members`의 `safety`가 `escalated`로 바뀔 때 **Database Webhook**으로 호출해서 `profile_private.em_phone`으로 문자 서비스 API를 부르면 돼요. 문자 서비스 키는 Edge Function의 Secrets에만 넣으세요.
연결한 뒤에는 `supabase/schema.sql`의 `escalate_safety` 함수와 `js/screens.js`의 안부 확인 문구를 “보냈어요”로 바꾸세요.

---

## 체험판 (config.js가 비어 있을 때)

첫 화면에서 **데모 계정으로 둘러보기**를 누르면 예시 데이터가 채워진 상태로 시작해요.
진행 상황은 이 브라우저에만 저장되고, `설정 → 데모 데이터 초기화`로 처음 상태로 돌아가요.

| 체험용 입력 | 값 |
| --- | --- |
| 이메일 로그인 | `demo@oreumi.kr` / `oreumi123` |
| 본인인증 번호 | `123456` (다른 번호는 인증 실패) |
| 이미 가입된 회원으로 인증 | 휴대폰 `010-1234-5678` |
| 소셜 로그인 | 카카오 = 가입된 계정, 네이버·구글·애플 = 미가입 → 회원가입 |

**체험 모드**: `설정 → 체험 모드`를 켜면, 실제로는 기다려야 생기는 상황을 바로 재현하는 버튼이 점선 상자로 나타나요. (실서비스에서는 이 메뉴가 없어요)

- 승인 대기 중인 번개 → 호스트가 승인 / 거절
- 내가 만든 번개 → 지금 모집 마감하기 (최소 인원 미달이면 자동 취소)
- 산행 중 채팅방 → 하산 예정 시간 30분 지남 → 안부 알림에 응답하지 않음
- 제보 올리기 → 산에서 멀리 있음
- 매너 점수 → 산행 3회 전 / 30점 이하 상태 보기

## 화면 구성

- 로그인 전: 랜딩 · 로그인(간편·소셜/이메일) · 회원가입(본인인증 → 프로필 → 등산 정보 → 뒤풀이 취향 → 비상연락처 → 약관) · 가입 완료
- 번개 찾기: 번개 목록(내 조건에 맞는 번개만, 산·날짜·메뉴·난이도 필터) · 번개 상세
- 번개 만들기: 6단계 작성 · 미리보기·등록
- 산 지도·제보: 산 선택 · 실시간 제보 · 제보 올리기 · 코스 목록 · 코스 지도 · 준비물 추천
- 내 번개: 참가 예정 · 내가 만든 번개(승인·거절, 수정·취소) · 채팅방(메뉴 투표, 출석 체크, 산행 시작·하산 체크인, 하산 맛집) · 산행 후 평가·신고
- 마이페이지: 매너 점수·받은 칭찬 · 마일리지 · 산행 기록 · 프로필·취향 수정 · 비상연락처 · 설정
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
| 체험판 예시 번개·닉네임·제보·알림 | `js/seed.js` |
| 실서비스 예시 데이터 | `supabase/seed.sql` (고친 뒤 SQL Editor에서 다시 실행) |
| 서버가 보내는 알림·채팅방 안내 문구 | `supabase/schema.sql` (고친 뒤 다시 실행) |
| 색·글꼴·크기 | `css/style.css` (맨 위 `:root`) |

- JS 파일의 글은 백틱(`` ` ``) 안에 있어요. 백틱·따옴표·`${...}`·`<태그>`는 남기고 글자만 고치세요. 화면이 하얗게 비면 `Ctrl+Z`로 되돌리면 돼요.
- `js/seed.js`를 고치면 체험판이 새 예시 데이터로 다시 시작돼요. 로그인은 유지돼요.

## 폴더 구조

```
index.html            셸: 좌측 사이드바 + 메인 컬럼 + 모바일 하단 메뉴
css/style.css         디자인 토큰(라이트/다크)과 컴포넌트
js/config.js          Supabase 연결 설정 (비우면 체험판)
js/icons.js           라인 아이콘
js/core.js            상수(산·코스·메뉴·태그·맛집), 시간(KST)·일몰·날씨 계산, 참가 조건 비교
js/seed.js            체험판 예시 데이터
js/map.js             코스 지도·고도 그래프·제보 사진·산 그래픽(SVG)
js/ui.js              화면 상태, 공통 컴포넌트, 사이드바/상단 바/하단 메뉴
js/api.js             데이터 계층: 체험판(브라우저 저장)과 실서비스(Supabase)를 같은 함수로 제공
js/screens.js         화면
js/app.js             버튼 동작, 해시 라우터, 이벤트
supabase/schema.sql   테이블 · 보안 정책 · 서버 함수 · 실시간 · 사진 저장소
supabase/seed.sql     (선택) 실서비스용 예시 데이터
assets/               Figma 템플릿에서 가져온 사진·아이콘 타일(웹용으로 줄임)
```

## 디자인 출처

Figma “Trustworthy App Download (Community)” 파일의 Styles 프레임 값을 그대로 썼습니다.

- 색: 다크 올리브 `#394508`, 라임 `#D2FD9C`, 미드 그린 `#619111`, 섹션 바탕 `#EDEDED`
- 글꼴: Manrope(라틴·숫자) + IBM Plex Sans KR(한글)
- 구조: 데스크톱 고정 사이드바 + 760px 메인 컬럼, 모바일은 사이드바가 위로 접힘
- 컴포넌트: 메뉴 타일, 라임 버튼, 벤토 카드, 헤더 이미지 위 알림 표시, 로고 월, 아이콘 타일, CTA 이미지 카드

## 참고

- 예시 회원·번개·제보·상호명은 모두 가상입니다.
- 모집 마감 시각이 지나도 최소 인원이 안 되면 번개가 자동 취소됩니다.
- `assets/`의 사진·아이콘은 Figma Community 템플릿에 들어 있던 이미지입니다. 외부에 공개 배포할 때는 템플릿 라이선스를 확인하세요.
