# 🏡 우리 가족 (family hub)

김주호 님 가족 4명(아빠·엄마·현성·막내)이 함께 쓰는 작은 가족 웹앱입니다.
아이폰 홈 화면에 추가하면 앱처럼 열리고, GitHub Pages에 그대로 올릴 수 있습니다.

- **홈 · 공지** — 가족 인사, 오늘의 일정, 고정 공지, 가족 한줄 상태
- **가족 톡** — 4인 프로필 전환, 말풍선 채팅, 이모지 리액션(❤️👍😂), 삭제
- **학교·학원 일정** — 요일별 주간 시간표(자녀별 필터) + 날짜별 캘린더 일정
- **우리 위시보드** — 먹고 싶은 거 / 가고 싶은 곳 / 하고 싶은 거, 하트·댓글·완료
- **새 글 알림** — 탭마다 안 읽은 글 숫자 배지, 홈 화면 앱에서는 푸시 알림과 아이콘 배지

## 1. 바로 미리 보기 (데모 모드)

`js/config.js`에 Supabase 주소가 비어 있으면 **데모 모드**로 열립니다.
샘플 데이터가 들어 있고, 이 브라우저(localStorage)에만 저장됩니다.
Supabase 주소가 들어 있어도 테이블이 아직 없으면 자동으로 데모 데이터로 열리고,
홈 아래에 “SQL을 실행해 주세요” 안내가 표시됩니다.

- **기본 가족 암호: `2580`**
- 파일을 더블클릭(`file://`)하면 암호 확인용 브라우저 보안 기능이 막혀 열리지 않습니다.
  폴더에서 간단한 서버를 띄워 확인하세요.

```bash
cd work/family-hub
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

## 2. 가족 암호 바꾸기

`js/config.js`의 `FAMILY_PIN_HASH`를 새 암호의 SHA-256 해시로 바꿉니다.
(앱이 `familyhub:` + 암호 를 해시해서 비교합니다.)

```bash
# macOS / Linux
echo -n "familyhub:새암호" | shasum -a 256
```

```powershell
# Windows PowerShell
$s = "familyhub:새암호"; $h = [System.Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($s)); ($h | ForEach-Object { $_.ToString("x2") }) -join ""
```

나온 64자리 문자열을 `FAMILY_PIN_HASH`에 붙여 넣으면 됩니다.
암호를 없애려면 `FAMILY_PIN_HASH`를 `''`로, 평문으로 두려면 `FAMILY_PIN`을 쓰세요.

> ⚠️ 이 암호는 화면 잠금입니다. 앱 파일이 공개되면 해시도 함께 공개되므로
> 4자리 숫자는 몇 초면 풀립니다. **정말 감추고 싶은 내용은 아래 3-B를 보세요.**

## 3. 가족 모두와 함께 쓰기 (Supabase)

### 3-A. 5분 설정

> `js/config.js`에 이미 프로젝트 주소와 anon key가 들어 있다면, 아래 2번(SQL 실행)만 하면 됩니다.

1. [supabase.com](https://supabase.com)에서 새 프로젝트를 만듭니다(무료 플랜 충분).
2. **SQL Editor**를 열고 `supabase_schema.sql` 전체를 붙여 넣고 **RUN**.
3. **Project Settings → API**에서
   - `Project URL` → `js/config.js`의 `SUPABASE_URL`
   - `anon public` key → `js/config.js`의 `SUPABASE_ANON_KEY`
   에 넣습니다.
4. 커밋하면 끝. 이제 가족 모두가 같은 데이터를 보고, 5초마다 새 소식을 확인합니다.
   (외부 스크립트 없이 `fetch`로 Supabase REST API만 사용합니다.)

### 3-B. 더 안전하게 (선택)

- Supabase **Authentication**에 가족 이메일 계정을 만들고,
  `supabase_schema.sql` 맨 아래의 주석처럼 `anon` 정책을 지우고
  `authenticated` 정책으로 바꾸면 anon key만으로는 데이터에 접근할 수 없습니다.
  (이 경우 앱에 로그인 화면을 추가로 붙여야 합니다.)
- 가족만 아는 주소·암호 + 공개하지 않는 저장소를 함께 쓰는 것을 권합니다.

## 4. GitHub Pages에 올리기

1. GitHub에 새 저장소를 만듭니다(공개/비공개 모두 가능하지만, 무료 비공개 저장소는 Pages가 유료일 수 있습니다).
2. 이 폴더의 파일을 저장소 **루트**에 올립니다.
   (`index.html`, `styles.css`, `manifest.json`, `js/`, 이미지들, `supabase_schema.sql`)
3. 저장소 **Settings → Pages → Build and deployment**
   - Source: `Deploy from a branch`
   - Branch: `main` / `/ (root)` → **Save**
4. 1~2분 뒤 `https://<아이디>.github.io/<저장소>/` 로 열립니다.

## 5. 아이폰 홈 화면에 추가

Safari로 주소를 연 뒤 **공유 → 홈 화면에 추가**.
`manifest.json`과 `apple-touch-icon.png` 덕분에 앱처럼 전체 화면으로 열립니다.

## 6. 파일 구성

```
index.html            화면 뼈대
styles.css            색·타이포·카드·모바일/데스크톱 레이아웃
js/config.js          ★ Supabase 주소·가족 암호·구성원 설정 (+ VAPID 공개키)
js/store.js           Supabase REST ↔ localStorage 저장소 어댑터
js/app.js             화면 렌더링과 동작 (탭 배지·푸시 구독)
sw.js                 서비스 워커 — 푸시 알림·홈 화면 배지 (오프라인 캐시 없음)
manifest.json         PWA 설정
apple-touch-icon.png  홈 화면 아이콘 (180×180)
icon-192.png / icon-512.png / icon-maskable-512.png
favicon.png
supabase_schema.sql   Supabase 테이블·RLS 정책
push_schema.sql       푸시 구독 테이블만 따로 만들 때
supabase/functions/send-push/index.ts   푸시 발송 Edge Function
.vapid.json           VAPID 개인키 — 이 컴퓨터에만, 깃에는 올리지 않음 (.gitignore)
preview-mobile.png    아이폰 화면 미리보기
```

## 7. 데이터 구조

| 테이블 | 내용 | 주요 컬럼 |
|---|---|---|
| `family_messages` | 가족 톡 | `author`, `body`, `reactions`(jsonb), `created_at` |
| `family_events` | 날짜별 일정 | `title`, `event_date`, `event_time`, `member`, `kind`, `memo`, `done` |
| `family_wishes` | 위시보드 | `category`, `title`, `description`, `author`, `likes`(jsonb), `comments`(jsonb), `done` |
| `family_notices` | 공지 | `title`, `body`, `author`, `pinned` |
| `family_status` | 한줄 상태 | `member`, `status_text`, `updated_at` |
| `family_academy` | 주간 시간표 | `member`, `day_of_week`(1=월~7=일), `subject`, `start_time`, `end_time`, `place` |
| `family_push_subscriptions` | 기기별 푸시 구독 | `endpoint`(기기 키, unique), `p256dh`, `auth`, `member` |

구성원 id는 `dad` / `mom` / `hyeonseong` / `maknae` 이고, 가족 전체는 `family`입니다.
이름은 앱 설정에서 바꿀 수 있고(이 기기에 저장), id는 데이터 연결 키라 그대로 둡니다.

## 8. 참고

- 데모 모드는 `설정 → 데모 데이터 초기화`로 처음 상태로 되돌릴 수 있습니다.
- 서비스 워커(`sw.js`)는 **푸시 알림·홈 화면 배지 전용**입니다. 오프라인 캐시는 넣지 않았습니다. 업데이트가 바로 반영되도록 하기 위해서입니다.
- 문의·수정은 주호 님의 Pickle에게 말씀해 주세요.

## 9. 새 글 푸시 알림 (선택)

이 부분은 **쓰지 않아도 앱은 그대로 동작합니다.**
탭 배지(안 읽은 글 숫자)는 알림 설정 없이 언제나 동작하고,
푸시 알림은 아래 준비를 마친 뒤에 켜집니다.

### 9-A. 준비 순서

1. **구독 테이블 만들기** — Supabase → SQL Editor 에서 `push_schema.sql` 실행
2. **비밀값 넣기** — 이 폴더에서 아래 한 줄을 실행 (값은 `supabase/.env.push` 에 들어 있고, 이 파일은 깃에 올라가지 않습니다)
   ```bash
   supabase secrets set --env-file supabase/.env.push --project-ref ufppgvjgzbppxwnwhklk
   ```
   - `VAPID_PUBLIC_KEY` = `js/config.js` 의 값
   - `VAPID_PRIVATE_KEY` = `.vapid.json` 의 `privateKey` (이 컴퓨터에만 있는 값, 깃에 올리지 않음)
3. **함수 배포**
   ```bash
   supabase functions deploy send-push --no-verify-jwt --project-ref ufppgvjgzbppxwnwhklk
   ```
   (`--no-verify-jwt` 를 붙여야 Safari 가 보내는 단순 요청도 받습니다.)
4. **기기에서 켜기** — 아이폰은 Safari로 열고 **공유 → 홈 화면에 추가** 후,
   홈 화면 아이콘으로 앱을 열고 `⚙️ 설정 → 🔔 푸시 알림 & 배지 → 새 글 알림 켜기`

### 9-B. 동작 방식

- 글(톡·공지·일정·위시)을 올리면 `send-push` 함수가 **보낸 사람 기기를 뺀 나머지**에게 알림을 보냅니다.
- 알림과 함께 아이폰 홈 화면 아이콘에 숫자 배지가 붙고, 알림을 누르면 앱이 열리며 배지가 지워집니다.
- 만료된 구독(404/410)은 함수가 표에서 자동으로 지웁니다.
- 함수가 없거나 네트워크가 막혀도 글 저장은 그대로 진행됩니다(오류 표시 없음).

### 9-C. 키를 새로 만들고 싶다면

```bash
python3 - <<'EOF'
import json, base64
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization
priv = ec.generate_private_key(ec.SECP256R1()); n = priv.private_numbers()
b64u = lambda b: base64.urlsafe_b64encode(b).rstrip(b'=').decode()
pub = b'\x04' + n.public_numbers.x.to_bytes(32,'big') + n.public_numbers.y.to_bytes(32,'big')
json.dump({'publicKey': b64u(pub), 'privateKey': b64u(n.private_value.to_bytes(32,'big'))}, open('.vapid.json','w'), indent=2)
print(b64u(pub))
EOF
```
나온 공개키를 `js/config.js` 의 `VAPID_PUBLIC_KEY` 에 넣고, 개인키는 Supabase Secrets 에 넣습니다.
키를 바꾸면 기존 구독은 무효라서 각 기기에서 알림을 꺼다 켜야 합니다.
