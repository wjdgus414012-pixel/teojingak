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
| `README.md` | 이 문서 |
| `scripts/check_static.py` | HTML/JS/CSS 정적 검사 (ID·이벤트·SVG·CSS 변수) |
| `scripts/smoke_test.py` | Playwright 런타임 스모크 테스트 (데모·정렬·필터·CSV·테마·모바일) |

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
7. **지표·정렬** — 팔로워 대비 배수(÷), 만 뷰당 댓글률, 조회·좋아요·댓글·길이·게시일. 정렬 5종 + 최소 배율 필터. 조회수 3,000 미만은 **소표본**으로 회색 처리해 만뷰당 댓글이 튀어 보이지 않게 했어요.
8. **원클릭 복사** — 첫 줄 **훅 복사**, 지표·링크 포함 **요약 복사**, 원본 열기, 보관함 저장.
9. **기록·보관함·CSV** — 최근 검색 12건(다시 찾기·삭제), 보관함 100건, **UTF-8 BOM CSV**(엑셀 한글 깨짐 방지). 예시 데이터는 기록·보관함에 섞이지 않는다.
10. **라이트/다크 테마**, 콤팩트 히어로(첫 화면에 검색 패널), 키보드 접근성, 모바일 카드형.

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
| 릴스 | 팔로워 보강(선택) | `apify~instagram-scraper` | `resultsType: "details"`, 작성자 프로필 URL(최대 12명), `resultsLimit: 1` |
| 유튜브 | 쇼츠 | `streamers~youtube-scraper` | `searchQueries`, `maxResults: 0`, `maxResultsShorts: N`, `maxResultStreams: 0` |
| 유튜브 | 롱폼 | `streamers~youtube-scraper` | `searchQueries`, `maxResults: N`, 쇼츠/스트림 0 |
| 유튜브 | 채널 | `streamers~youtube-scraper` | `startUrls: [{url}]`, `maxResults: N`, `sortVideosBy: "POPULAR"` |
| 스레드 | 키워드 | `apidojo~threads-scraper` → 실패 시 `deepmine~threads-scraper` | `searchQueries`, `searchType: "posts"`, `maxItemsPerInput`, `postedAfter`, `searchLanguage` |
| 스레드 | 계정 | 위와 동일 | `usernames`, `profileContent: ["profile","posts"]`, `maxItemsPerInput` |

- **스레드 기본 액터 `apidojo~threads-scraper`는 2026-12-13 기준 Apify에서 404(비공개/삭제)** 입니다. 그래서 404일 때 `deepmine~threads-scraper`로 자동 전환하고, 화면에 어떤 액터로 수집했는지 표시합니다. 다른 액터를 쓰려면 키 모달 → **고급**에서 `소유자~액터명`을 넣으세요.
- **조회수는 `videoPlayCount`를 우선** 사용하고(`videoViewCount`·`igPlayCount` 폴백), 팔로워는 `followersCount`·`ownerFollowersCount`·`authorFollowerCount`·`numberOfSubscribers` 등 여러 필드를 순서대로 확인합니다.
- 해시태그/키워드 결과에는 작성자 팔로워 수가 없어서, **팔로워 수까지 확인하기**(기본 ON)를 켜면 작성자 프로필을 한 번 더 조회해 배수를 채웁니다. 실패해도 결과는 그대로 나오고 배수만 `—`로 표시됩니다.
- **검색 지역**은 스레드의 `searchLanguage`(국내=ko, 해외=en)로만 적용됩니다. 릴스·유튜브 액터에는 지역 필터가 없어서 검색어로 좁혀야 합니다.
- **잔여 크레딧**: `GET https://api.apify.com/v2/users/me/limits` → `limits.maxMonthlyUsageUsd - current.monthlyUsageUsd`.
- **연결 테스트**: `GET https://api.apify.com/v2/users/me` (username·plan 확인).

### 예상 비용 계산

| 액터 | 단가(1건) |
| --- | --- |
| `apify/instagram-hashtag-scraper` | $0.0019 (from $1.90/1,000) |
| `apify/instagram-scraper` | $0.0015 (from $1.50/1,000) |
| `streamers/youtube-scraper` | $0.0024 (from $2.40/1,000) |
| `deepmine/threads-scraper` | $0.0013 (보수적 추정) |
| `apidojo/threads-scraper`(기본 표기) | $0.0023 (보수적 추정) |

`최대 수집 수 = 검색어 수 × 가져올 수`, `예상 비용 = 최대 수집 수 × 단가 + 팔로워 보강 비용`. 검색 버튼 위 배지와 우측 카드에 같은 값이 표시되며, **잔여 크레딧보다 예상 비용이 크면 검색을 막고 안내**합니다.

### 검색어 입력 규칙

- 검색어는 **모든 모드에서 쉼표(,)와 줄바꿈만** 구분자로 씁니다. 공백으로는 나누지 않아요. (예전에는 해시태그·계정 모드에서 `"AI 자동화"`가 2개로 세어져 예상 비용이 부풀었습니다.)
- **해시태그** 모드: 앞 `#`과 내부 공백을 정리해 한 덩어리 태그로 처리합니다. (`"AI 자동화"` → `AI자동화`)
- **계정** 모드: 쉼표 단위로 `@`만 떼어 냅니다. 공백이 남아 있으면 입력창 아래에 `계정 아이디(@handle)를 입력해 주세요` 안내 배지가 뜨고, 그 상태로는 검색을 시작하지 않습니다.
- **지역(전체/국내/해외)** 토글은 **스레드 탭에서만** 켜집니다. 릴스·유튜브는 액터에 지역 필터가 없어 비활성화되고 `릴스·유튜브는 검색어 언어로 구분돼요` 안내가 붙어요.

## 지표 정의

- **배수** = `조회수 ÷ 팔로워(구독자)` — 작은 계정이 얼마나 터졌는지. 3배↑ 터진 편, 10배↑ 저장할 각, 30배↑ 포맷을 뜯어볼 레퍼런스.
- **만 뷰당 댓글** = `댓글 ÷ 조회수 × 10,000` — 반응(대화) 밀도. 조회수 3,000 미만은 **소표본**으로 보고 주황 강조 없이 회색 점선으로 표시합니다(툴팁에 이유 설명).
- **길이** — 초 단위를 `m:ss`로. 유튜브 ISO 8601(`PT1M30S`)도 파싱.
- **게시일** — 상대 표기(오늘/어제/N일 전) + 툴팁에 절대 날짜.

## API 키 · 개인정보

- 키는 **이 브라우저의 `localStorage`(`teojingak.apifyKey`)에만** 저장됩니다. 서버·분석 도구로 보내지 않습니다.
- 모든 요청은 `https://api.apify.com`으로만 나가며, 키는 Apify 규격상 쿼리 파라미터(`token=`)로 전달됩니다. 공용 PC에서는 **저장된 키 삭제**를 눌러 주세요.
- 검색 기록·보관함도 `localStorage`에만 저장됩니다. 브라우저 데이터를 지우면 함께 사라집니다.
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
# 1) 정적 검사 (ID·이벤트·SVG·CSS 변수·태그 균형)
python3 scripts/check_static.py

# 2) 런타임 스모크 (Playwright 필요)
LD_LIBRARY_PATH=/workspace/.chromelibs/usr/lib/x86_64-linux-gnu \
  python3 scripts/smoke_test.py

# 3) 라이브 경로 모의 테스트 (실제 Apify 크레딧 소모 없음)
LD_LIBRARY_PATH=/workspace/.chromelibs/usr/lib/x86_64-linux-gnu \
  python3 scripts/live_mock_test.py
```

스모크 테스트는 데모 5건, 배율/조회수 정렬, 배율 필터(0건 안내·초기화 포함), 클립보드, CSV(BOM), 다크 테마, 플랫폼 전환, 모달 ESC, 스레드 폴백 표기, 키 저장/삭제, 모바일 카드, 1366×768 첫 화면, 콘솔 오류 0건과 함께 — 검색어 쉼표 분리, 예시 기록·보관함 비오염, 지역 토글 비활성, 계정 검색어 경고, 데스크톱(1200·1280·1440·1920px) 가로 스크롤 0, 820px 이하 카드 전환, 소표본 만뷰당 댓글 회색 처리, 고급 설정 접힘, 키 없을 때 삭제 버튼 숨김을 확인합니다.

라이브 모의 테스트는 `api.apify.com` 응답을 가로채 **액터 입력 스키마**, `videoPlayCount` 우선 파싱(조회수 왜곡 방지), 팔로워 보강, 유튜브 쇼츠 필터, 스레드 `apidojo→deepmine` 폴백, 401 오류 배너, 잔여 크레딧 초과 차단, 실제 결과의 기록·보관함 저장과 다시 찾기를 검증합니다. 실제 토큰 없이 돌아가며 크레딧을 쓰지 않습니다.

스크린샷은 `browser/teojingak/`에 저장됩니다.

## 한계·주의

- Apify 액터의 출력 스키마는 예고 없이 바뀔 수 있습니다. 파서는 여러 필드명을 폴백으로 지원하지만, 새 필드가 생기면 `normalize*` 함수만 손보면 됩니다.
- 해시태그 피드는 전체 게시물이 아니라 Instagram이 보여주는 **표본**입니다. 무료 플랜은 첫 페이지만 반환될 수 있습니다.
- 스레드는 액터에 따라 조회수·작성자 팔로워 제공 여부가 다릅니다. 없으면 `—`로 표시됩니다.
- 예상 비용은 무료 플랜 공개 단가 기준 추정치이며 실제 청구와 소액 차이가 날 수 있습니다.
- Instagram·YouTube·Threads·Apify와 제휴 관계가 없는 개인 도구입니다. 수집한 데이터의 이용 책임은 사용자에게 있습니다.

---

made by **프로불편러** [@pro.bulpyeon](https://www.threads.com/@pro.bulpyeon)
