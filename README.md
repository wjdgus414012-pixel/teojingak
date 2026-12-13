# 터진각 (Teojingak)

> **작은 계정, 터진 콘텐츠.**
> 인스타 릴스 · 유튜브 · 스레드에서 **팔로워 대비 조회수가 터진 레퍼런스**만 골라 보는 콘텐츠 레퍼런스 파인더.

빌드 과정 없는 순수 정적 웹앱입니다. `index.html`을 열면 바로 동작하고, Vercel·GitHub Pages·Netlify 어디에나 그대로 올릴 수 있습니다.

---

## 파일

| 파일 | 설명 |
| --- | --- |
| `index.html` | 화면 구조 (Pretendard CDN, 인라인 SVG 아이콘 스프라이트) |
| `styles.css` | 디자인 토큰·라이트/다크 테마·반응형 (데스크톱 테이블 / 모바일 카드) |
| `app.js` | 상태·검색·정렬·복사·보관함·CSV·Apify 연동 (의존성 없음, IIFE) |
| `og-image.png` | 공유 미리보기 이미지 1200×630 (`og:image`) |
| `README.md` | 이 문서 |
| `scripts/check_static.py` | HTML/JS/CSS 정적 검사 (ID·이벤트·SVG·CSS 변수·og 메타·og-image·공유 메뉴/스냅숏/보강 선택지) |
| `scripts/smoke_test.py` | Playwright 런타임 스모크 테스트 (데모·정렬·필터·CSV·테마·모바일·캐시·공유) |
| `scripts/live_mock_test.py` | Apify 응답 모의 테스트 (입력 스키마·보강 순서·캐시 복원) |
| `scripts/make_og_image.py` | `og-image.png` 재생성 (Pillow + Noto Sans KR) |

## 로컬 실행

```bash
cd projects/teojingak
python3 -m http.server 8000
# http://localhost:8000
```

`file://`로 열어도 데모는 동작하지만, Apify 호출·클립보드는 `http://localhost` 또는 HTTPS에서 가장 안정적입니다.

## 핵심 기능

1. **플랫폼 탭 3종** — 인스타 릴스(키워드·해시태그·계정) / 유튜브(쇼츠·롱폼·채널) / 스레드(키워드·계정).
2. **범용 프리셋 5종** — AI·자동화, 살림·자취, 운동·코칭, 직장·부업, 뷰티·패션. 플랫폼에 맞는 검색어를 채웁니다.
3. **2단 검색 패널** — 좌측 조건(지역·방식·검색어·기간·가져올 수), 우측 **예상 사용량**(비용·최대 수집 수·검색어 수·수집기)과 **Apify 잔여 크레딧 게이지**.
4. **키 없이 예시 먼저 보기** — 인스타 릴스·유튜브·스레드 각 5개 한국어 예시로 정렬·필터·복사·CSV를 체험. 예시는 검색 기록에 남지 않고, 저장·원본 열기 버튼은 잠겨 있어요.
5. **Apify API 키 모달** — 키는 `localStorage`에만 저장(서버 전송 없음), 연결 테스트, 무료 $5 크레딧 3단계 안내, 스레드 액터 교체는 **접힌 '고급 설정'** 안에만 둔다.
6. **실시간 수집** — Apify API v2 `run-sync-get-dataset-items`를 브라우저 `fetch`로 직접 호출(CORS `Access-Control-Allow-Origin: *` 확인).
7. **지표·정렬** — 팔로워 대비 배수(÷), 만 뷰당 댓글률, 조회·좋아요·댓글·길이·게시일. 정렬 5종 + 최소 배율 필터 + **소표본 제외** 토글. 조회수 3,000 미만은 **소표본**으로 회색 처리하고, 토글을 켜면 목록에서 아예 숨겨 배율순 상단이 소표본으로 도배되지 않아요. (필터로 0건이 되면 '필터 초기화'가 배율 필터와 소표본 제외를 함께 풀어 줍니다.)
8. **원클릭 복사** — 첫 줄 **훅 복사**, 지표·링크 포함 **요약 복사**, 원본 열기, 보관함 저장.
9. **기록·보관함·CSV** — 최근 검색 12건에 **결과 스냅숏**을 함께 저장하고, 보관함 100건, **UTF-8 BOM CSV**(엑셀 한글 깨짐 방지). 예시 데이터는 기록·보관함에 섞이지 않는다. 기록은 `결과 저장됨` / `결과 만료` 배지로 구분돼요.
10. **과금 보호 3종** — ① 검색 기록을 누르면 **저장된 결과가 있으면 크레딧 0원으로 그대로 복원**(없거나 만료면 조건만 채우고 유료 검색은 실행하지 않음), ② 마지막 실제 검색 결과를 `localStorage`에 저장해 **새로고침해도 크레딧이 날아가지 않음**, ③ 중지 버튼에 '화면 대기는 멈추지만 Apify 작업은 소액 과금될 수 있다'는 안내를 진행 배너와 툴팁에 표시.
11. **공유 메뉴 3종** — `공유`를 누르면 ① **결과 텍스트 복사**(주) ② **.txt 파일 다운로드** ③ **조건 링크 복사**가 열려요. 결과 텍스트는 `[터진각] 인스타 릴스 · 키워드 "AI 자동화" · 30일 · 10건 (2026. 12. 13. 17:50)` 헤더 아래 `1. @handle · 배수 12.4x · 조회 45,000 · 팔로워 3,620 (만뷰당 댓글 18.2)` / `   훅: "…"` / `   링크: …` 형식이라 카톡·메모장·피클에 바로 붙여넣을 수 있어요(모르는 값은 `—` 대신 **`미확인`**). `og:image` 미리보기(`og-image.png`, 1200×630)와 조건 링크(`?tab=&mode=&q=&days=&limit=&region=`)는 그대로 공존합니다. API 키는 URL에도 텍스트에도 절대 넣지 않습니다.
12. **라이트/다크 테마**, 콤팩트 히어로(첫 화면에 검색 패널), 키보드 접근성, 모바일 카드형.

## Apify 연동 상세

브라우저에서 아래 엔드포인트로 직접 POST 합니다.

```
POST https://api.apify.com/v2/acts/{actorId}/run-sync-get-dataset-items
     ?token={API_TOKEN}&timeout=180&format=json&clean=true
Content-Type: application/json
```

| 플랫폼 | 모드 | 액터 | 입력 핵심 |
| --- | --- | --- | --- |
| 릴스 | 키워드 | `apify~instagram-hashtag-scraper` | `hashtags: [키워드]`, `keywordSearch: true`, `resultsType: "reels"`, `resultsLimit` |
| 릴스 | 해시태그 | `apify~instagram-hashtag-scraper` | `hashtags: [태그]`, `keywordSearch: false`, `resultsType: "reels"` |
| 릴스 | 계정 | `apify~instagram-scraper` | `resultsType: "reels"`, `directUrls: [프로필 URL]`, `resultsLimit` |
| 릴스 | 팔로워 보강(선택) | `apify~instagram-scraper` | `resultsType: "details"`, **조회수 높은 순 상위 12·20명 또는 전체**의 프로필 URL, `resultsLimit: 1` |
| 유튜브 | 쇼츠 | `streamers~youtube-scraper` | `searchQueries`, `maxResults: 0`, `maxResultsShorts: N`, `maxResultStreams: 0` |
| 유튜브 | 롱폼 | `streamers~youtube-scraper` | `searchQueries`, `maxResults: N`, 쇼츠/스트림 0 |
| 유튜브 | 채널 | `streamers~youtube-scraper` | `startUrls: [{url}]`, `maxResults: N`, `sortVideosBy: "POPULAR"` |
| 스레드 | 키워드 | `apidojo~threads-scraper` → 실패 시 `deepmine~threads-scraper` | `searchQueries`, `searchType: "posts"`, `maxItemsPerInput`, `postedAfter`, `searchLanguage` |
| 스레드 | 계정 | 위와 동일 | `usernames`, `profileContent: ["profile","posts"]`, `maxItemsPerInput` |

- **스레드 기본 액터 `apidojo~threads-scraper`는 2026-12-13 기준 Apify에서 404(비공개/삭제)** 입니다. 그래서 404일 때 `deepmine~threads-scraper`로 자동 전환하고, 화면에 어떤 액터로 수집했는지 표시합니다. 다른 액터를 쓰려면 키 모달 → **고급**에서 `소유자~액터명`을 넣으세요.
- **조회수는 `videoPlayCount`를 우선** 사용하고(`videoViewCount`·`igPlayCount` 폴백), 팔로워는 `followersCount`·`ownerFollowersCount`·`authorFollowerCount`·`numberOfSubscribers` 등 여러 필드를 순서대로 확인합니다.
- 해시태그/키워드 결과에는 작성자 팔로워 수가 없어서, **팔로워 수까지 확인하기**(기본 ON)를 켜면 작성자 프로필을 한 번 더 조회해 배수를 채웁니다. **12명 (절약) / 20명 (기본) / 전체** 중에서 고를 수 있고(기본 20명, `teojingak.prefs`에 저장), 앞쪽 순서가 아니라 **조회수 높은 영상의 작성자부터** 채웁니다. 여전히 비어 있는 항목이 있으면 결과 상단 카운트 옆에 **`배수 미확인 N개`** 배지와 툴팁으로 알려 줍니다(배율 필터에서는 빠짐). 실패해도 결과는 그대로 나오고 배수만 `—`로 표시됩니다.
- **검색 지역**은 스레드의 `searchLanguage`(국내=ko, 해외=en)로만 적용됩니다. 릴스·유튜브 액터에는 지역 필터가 없어서 검색어로 좁혀야 합니다.
- **잔여 크레딧**: `GET https://api.apify.com/v2/users/me/limits` → `limits.maxMonthlyUsageUsd - current.monthlyUsageUsd`.
- **연결 테스트**: `GET https://api.apify.com/v2/users/me` (username·plan 확인).

### 돈 새는 곳 막기

- **검색 기록 클릭 = 무료 복원**. 기록에는 조건과 함께 **경량 결과 스냅숏**(표시 필드만, 캡션 220자 컷, API 키 없음)이 들어 있어요. 스냅숏이 있으면 **크레딧 0원으로 그 때 결과 목록까지** 되살아나고, 결과 상단에 `방금 전 · N시간 전 · 12. 13. 17:50 검색 결과 (저장됨)` 배지가 붙어요. 없거나 만료된 기록은 예전처럼 조건만 채우고 `레퍼런스 찾기`로 재검색합니다. 실제 유료 검색은 항상 사용자가 버튼을 눌러야 시작됩니다.
- **스냅숏 용량 관리** — 기록 12건에 스냅숏을 함께 저장하되, 전체가 약 2.5MB를 넘거나 `QuotaExceededError`가 나면 **가장 오래된 기록의 스냅숏만 비우고 조건 기록은 유지**하며 `결과 만료`로 표시합니다. 저장에 실패해도 앱이 죽지 않고 기존 기록을 지우지 않아요.
- **마지막 검색 결과 캐시** — 실제 검색(데모 제외)이 성공하면 결과 목록과 조건·시각·액터를 `localStorage`(`teojingak.lastResult`)에 저장합니다. 새로고침·재방문 시 같은 조건이면 결과가 그대로 되살아나고, 결과 상단에 `방금 전 검색 결과 (저장됨)` 같은 안내가 붙어요. 빈 결과는 저장하지 않고, 예시 데이터는 캐시에 들어가지 않습니다.
- **중지 버튼**은 브라우저가 응답을 기다리는 것만 멈춥니다. Apify에서 이미 시작된 액터 실행은 그대로 진행되어 소액 과금될 수 있어요 — 진행 배너와 버튼 툴팁, 중지 토스트에 같은 안내를 표시합니다.

### 예상 비용 계산

| 액터 | 단가(1건) |
| --- | --- |
| `apify/instagram-hashtag-scraper` | $0.0019 (from $1.90/1,000) |
| `apify/instagram-scraper` | $0.0015 (from $1.50/1,000) |
| `streamers/youtube-scraper` | $0.0024 (from $2.40/1,000) |
| `deepmine/threads-scraper` | $0.0013 (보수적 추정) |
| `apidojo/threads-scraper`(기본 표기) | $0.0023 (보수적 추정) |

`최대 수집 수 = 검색어 수 × 가져올 수`, `예상 비용 = 최대 수집 수 × 단가 + 팔로워 보강 비용`. 팔로워 보강 비용은 고른 인원(12·20·전체)을 반영해요 — `전체`는 결과에 나올 수 있는 계정 수(최대 수집 수)를 상한으로 보수적으로 계산합니다. 검색 버튼 위 배지와 우측 카드에 같은 값이 표시되며, **잔여 크레딧보다 예상 비용이 크면 검색을 막고 안내**합니다.

### 검색어 입력 규칙

- 검색어는 **모든 모드에서 쉼표(,)와 줄바꿈만** 구분자로 씁니다. 공백으로는 나누지 않아요. (예전에는 해시태그·계정 모드에서 `"AI 자동화"`가 2개로 세어져 예상 비용이 부풀었습니다.)
- **해시태그** 모드: 앞 `#`과 내부 공백을 정리해 한 덩어리 태그로 처리합니다. (`"AI 자동화"` → `AI자동화`)
- **계정** 모드: 쉼표 단위로 `@`만 떼어 냅니다. 공백이 남아 있으면 입력창 아래에 `계정 아이디(@handle)를 입력해 주세요` 안내 배지가 뜨고, 그 상태로는 검색을 시작하지 않습니다.
- **지역(전체/국내/해외)** 토글은 **스레드 탭에서만** 켜집니다. 릴스·유튜브는 액터에 지역 필터가 없어 비활성화되고 `릴스·유튜브는 검색어 언어로 구분돼요` 안내가 붙어요.

## 지표 정의

- **배수** = `조회수 ÷ 팔로워(구독자)` — 작은 계정이 얼마나 터졌는지. 3배↑ 터진 편, 10배↑ 저장할 각, 30배↑ 포맷을 뜯어볼 레퍼런스.
- **만 뷰당 댓글** = `댓글 ÷ 조회수 × 10,000` — 반응(대화) 밀도. 조회수 3,000 미만은 **소표본**으로 보고 주황 강조 없이 회색 점선으로 표시합니다(툴팁에 이유 설명). 결과 툴바의 **소표본 제외**를 켜면 `views < 3,000` 항목을 목록에서 숨깁니다.
- **길이** — 초 단위를 `m:ss`로. 유튜브 ISO 8601(`PT1M30S`)도 파싱.
- **게시일** — 상대 표기(오늘/어제/N일 전) + 툴팁에 절대 날짜.

## 공유

- `index.html`의 `<head>`에 `og:type`·`og:title`·`og:description`·`og:url`·`og:image`·`twitter:card(summary_large_image)`가 들어 있고, 이미지는 `og-image.png`(1200×630, 크림 `#FBF7F1` + 오렌지 `#FF5A1F` + 다크 뱃지)입니다. 문구를 바꾸려면 `scripts/make_og_image.py`를 고쳐 다시 실행하세요.
  ```bash
  python3 scripts/make_og_image.py   # og-image.png 재생성
  ```
- 결과 툴바의 **공유** 버튼은 메뉴를 열어 ① **결과 텍스트 복사**(주) ② **.txt 다운로드** ③ **조건 링크 복사**를 고를 수 있습니다. ESC·바깥 클릭으로 닫히고, 모바일에서도 화면을 넘지 않아요.
  - 결과 텍스트 헤더: `[터진각] 인스타 릴스 · 키워드 "AI 자동화" · 30일 · 10건 (2026. 12. 13. 17:50)` (+ `(예시 데이터)`, 저장된 결과는 `· 저장된 결과`)
  - 각 항목: `1. @handle · 배수 12.4x · 조회 45,000 · 팔로워 3,620 (만뷰당 댓글 18.2)` / `   훅: "…"` / `   링크: https://…`
  - 팔로워·배수를 모르면 `—` 대신 **`미확인`**, 예시 데이터는 가짜 링크를 빼고 헤더에 `(예시 데이터)`를 붙입니다.
  - `.txt`는 `teojingak-YYYYMMDD-HHMM.txt`로 저장하고, 윈도우 메모장용 BOM을 붙입니다.
- 조건 링크는 `?tab=reels&mode=keyword&q=자취방 인테리어&days=30&limit=20&region=all` 형태입니다. 링크를 연 사람은 그 조건이 폼에 채워진 상태로 열리고, 검색은 본인이 `레퍼런스 찾기`로 실행합니다(상대방 크레딧 보호).
- **API 키는 쿼리스트링에 절대 들어가지 않습니다.** 공유 URL은 위 6개 파라미터만 새로 만듭니다.

## API 키 · 개인정보

- 키는 **이 브라우저의 `localStorage`(`teojingak.apifyKey`)에만** 저장됩니다. 서버·분석 도구로 보내지 않습니다.
- 모든 요청은 `https://api.apify.com`으로만 나가며, 키는 Apify 규격상 쿼리 파라미터(`token=`)로 전달됩니다. 공용 PC에서는 **저장된 키 삭제**를 눌러 주세요.
- 검색 기록·보관함·마지막 검색 결과 캐시(`teojingak.lastResult`)도 `localStorage`에만 저장됩니다. 브라우저 데이터를 지우면 함께 사라집니다.
- 예시 데이터는 실제 게시물이 아닌 데모용 가상 데이터입니다.

## 배포

빌드 명령 없이 정적 파일 그대로 배포합니다.

**Vercel**
1. GitHub `wjdgus414012-pixel/teojingak`에 이 폴더를 푸시.
2. Vercel → Add New → Project → 저장소 선택.
3. Framework Preset: **Other**, Build Command: 비움, Output Directory: `.` (저장소 루트에 파일을 두는 경우).
   - 저장소 루트가 모노레포라면 Root Directory를 `projects/teojingak`로 지정.

**GitHub Pages** — Settings → Pages → Branch `main` / root.

배포 후에는 HTTPS라 클립보드·localStorage가 모두 정상 동작합니다.

## 검증

```bash
# 1) 정적 검사 (ID·이벤트·SVG·CSS 변수·태그 균형·og 메타·og-image 1200x630)
python3 scripts/check_static.py

# 2) 런타임 스모크 (Playwright 필요)
LD_LIBRARY_PATH=/workspace/.chromelibs/usr/lib/x86_64-linux-gnu \
  python3 scripts/smoke_test.py

# 3) 라이브 경로 모의 테스트 (실제 Apify 크레딧 소모 없음)
LD_LIBRARY_PATH=/workspace/.chromelibs/usr/lib/x86_64-linux-gnu \
  python3 scripts/live_mock_test.py
```

스모크 테스트는 데모 5건, 배율/조회수 정렬, 배율 필터(0건 안내·초기화 포함), 클립보드, CSV(BOM), 다크 테마, 플랫폼 전환, 모달 ESC, 스레드 폴백 표기, 키 저장/삭제, 모바일 카드, 1366×768 첫 화면, 콘솔 오류 0건과 함께 — 검색어 쉼표 분리, 예시 기록·보관함 비오염, 지역 토글 비활성, 계정 검색어 경고, 데스크톱(1200·1280·1440·1920px) 가로 스크롤 0, 820px 이하 카드 전환, 소표본 만뷰당 댓글 회색 처리, 고급 설정 접힘, 키 없을 때 삭제 버튼 숨김을 확인합니다. 2차 보완으로 **og/twitter 메타 + og-image 실물 로드(1200×630), 중지 안내 문구·툴팁, 소표본 제외 토글(3/5건·0건·초기화), 조건 공유 링크 복사(키 미포함), 링크로 열었을 때 조건만 채워지고 검색은 실행되지 않음, 검색 기록 클릭 시 조건만 복원, 캐시 결과 자동 복원·`배수 미확인` 배지**를 추가로 검증합니다.

라이브 모의 테스트는 `api.apify.com` 응답을 가로채 **액터 입력 스키마**, `videoPlayCount` 우선 파싱(조회수 왜곡 방지), **팔로워 보강 인원 선택(기본 20명 = 작성자 15명 전부, 12명 = 조회수 높은 순 12명만, 전체 = 전부)·배수 미확인 배지**, 캐시 저장/복원(새로고침 시 액터 재호출 0회), 유튜브 쇼츠 필터, 스레드 `apidojo→deepmine` 폴백, 401 오류 배너, 잔여 크레딧 초과 차단, 실제 결과의 기록·보관함 저장, **결과 텍스트 복사 포맷(헤더·순위·훅·링크·`미확인`)**, **기록 4건 연속 검색 후 첫 기록을 크레딧 0원으로 복원(액터 재호출 0회)**, **저장 실패(QuotaExceededError) 시 조건 기록은 남고 `결과 만료`로 표시**를 검증합니다. 실제 토큰 없이 돌아가며 크레딧을 쓰지 않습니다.

3차 보완으로 스모크 테스트는 **공유 메뉴 열림/ESC·바깥 클릭 닫힘/3개 액션, 결과 텍스트 헤더 형식과 항목 포맷, `.txt` 파일명·본문 일치, `미확인` 표기, 팔로워 보강 기본 20명·12명/전체 선택에 따른 비용 변화·체크 해제 시 접힘·새로고침 유지, 기록의 `결과 저장됨`/`결과 만료` 배지, 기록 클릭 무료 복원(폼·목록·배지·토스트), 만료 기록은 조건만 + 다른 플랫폼 결과 정리, 모바일 공유 메뉴 화면 이탈 없음**까지 확인합니다.

스크린샷은 `browser/teojingak/`에 저장됩니다.

## 한계·주의

- 중지 버튼은 화면 대기만 멈춥니다. 이미 시작된 Apify 액터 작업은 서버에서 끝나며 소액 과금될 수 있습니다.
- 저장된 검색 결과는 그 시점 스냅숏입니다. 최신 수치가 필요하면 같은 조건으로 다시 검색하세요.
- Apify 액터의 출력 스키마는 예고 없이 바뀔 수 있습니다. 파서는 여러 필드명을 폴백으로 지원하지만, 새 필드가 생기면 `normalize*` 함수만 손보면 됩니다.
- 해시태그 피드는 전체 게시물이 아니라 Instagram이 보여주는 **표본**입니다. 무료 플랜은 첫 페이지만 반환될 수 있습니다.
- 스레드는 액터에 따라 조회수·작성자 팔로워 제공 여부가 다릅니다. 없으면 `—`로 표시됩니다.
- 예상 비용은 무료 플랜 공개 단가 기준 추정치이며 실제 청구와 소액 차이가 날 수 있습니다.
- Instagram·YouTube·Threads·Apify와 제휴 관계가 없는 개인 도구입니다. 수집한 데이터의 이용 책임은 사용자에게 있습니다.

---

made by **프로불편러** [@pro.bulpyeon](https://www.threads.com/@pro.bulpyeon)
