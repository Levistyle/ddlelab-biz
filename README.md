# 뜰랩 비즈 — 소상공인 매출·리뷰 1분 무료 진단

소상공인·자영업자가 5문항으로 자기 가게의 매출·리뷰 관리 상태를 확인하고,
맞춤 액션 3가지와 AI 프롬프트를 받아 유료 상담·분석 대행으로 이어지는 **정적 웹사이트**입니다.
빌드 도구가 필요 없고, 폴더를 그대로 GitHub Pages나 Vercel에 올리면 동작합니다.

## 파일 구조

```
store-diagnosis/
├── index.html            # 전체 페이지 (히어로·진단·사례·서비스·가격 비교·산출물·FAQ·문의)
├── styles.css            # 디자인 (모바일·PC 반응형)
├── app.js                # 진단 로직, 결과 렌더링, 사례 모달, 복사 버튼
├── guides/
│   └── restaurant-cafe-review-profit.html  # 업종별 SEO 가이드 (음식점·카페)
├── data/
│   └── insights.js       # ★ 사례 데이터 (여기만 수정하면 사례 섹션이 갱신됨)
├── assets/
│   ├── favicon.svg
│   └── og-cover.png      # SNS 공유 이미지 (1200×630)
├── tools/
│   └── make_og.py        # OG 이미지 재생성 스크립트 (선택)
└── robots.txt
```

외부 라이브러리, CDN, 폰트 다운로드는 **없습니다**. 인터넷이 느리거나
오프라인에서도 레이아웃과 진단 기능이 그대로 동작합니다. 외부 연동은 두 가지뿐입니다 —
방문자 통계(Cloudflare Web Analytics, 쿠키리스)와 콘텐츠 댓글 API(Cloudflare Worker + KV).

## 콘텐츠 댓글

매거진·가이드·사례 보고서 하단에서 방문자가 **로그인 없이 닉네임(최대 20자)과 내용(최대 500자)** 만으로
댓글을 남깁니다. 이메일·전화번호 등 개인정보는 받지 않습니다.

- 프런트: `comments.js` + `styles.css`의 `.section-comments` 블록
- 서버: `worker/comments-worker.js` → `https://ddlelab-comments.pokoh.workers.dev` (Cloudflare 무료 플랜, KV `COMMENTS`)
- 페이지 추가 시: `<div class="comments" data-comments data-page="<슬러그>">` 블록과 `comments.js` 스크립트를 함께 넣습니다.
- 배포·운영 방법은 `worker/README.md` 참고.

## 로컬에서 확인

```bash
cd projects/store-diagnosis
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 접속
```

## 배포

### GitHub Pages

1. 이 폴더(`store-diagnosis`)의 파일을 저장소 루트(또는 `docs/`)에 올립니다.
2. 저장소 → Settings → Pages → Source에서 브랜치와 폴더(`/` 또는 `/docs`)를 지정합니다.
3. 배포 후 `https://<계정>.github.io/<저장소>/` 로 열립니다.
   - 하위 경로에 올라가도 되도록 모든 링크는 상대경로입니다.

### Vercel

1. New Project → 저장소 선택 → Framework Preset: **Other**.
2. Root Directory를 `store-diagnosis`(또는 저장소 루트)로 지정하고 빌드 명령 없이 배포합니다.

### 배포 후 한 가지

`index.html`의 `og:image`, `twitter:image`는 현재 상대경로입니다.
공유 미리보기가 확실히 뜨도록 배포 주소를 붙인 **절대 URL**로 바꿔 주세요.

```html
<meta property="og:image" content="https://내주소/assets/og-cover.png">
```

같은 이유로 검색엔진용 `canonical`과 `sitemap.xml`은 주소가 정해진 뒤에 추가하는 편이 좋습니다.

## 사례·인사이트 추가하기 (AI가 매일/매주 갱신하는 부분)

`data/insights.js`의 배열 **맨 앞**에 아래 형식의 객체를 추가하면 사이트에 바로 반영됩니다.
`index.html`이나 `app.js`는 고칠 필요가 없습니다.

```js
{
  id: "고유-슬러그",                    // 중복되지 않게
  category: "데이터 정리",              // "리뷰 분석", "매출 분석", 새 분류도 가능
  title: "카드에 보이는 제목",
  summary: "카드에 보이는 2~3줄 요약",
  date: "2026-12-06",                   // 정렬 기준 (최신이 위)
  readMinutes: 4,
  points: ["핵심 포인트 1", "핵심 포인트 2"],
  tip: "본문 아래 '실무 팁' 한 단락",
  body: ["본문 문단 1", "본문 문단 2", "..."]
}
```

작성 원칙

- 고객 이름·연락처·주소·카드 정보 등 개인정보를 쓰지 않습니다.
- 확인되지 않은 통계·수치를 만들지 않습니다. 사례는 "분석 방법과 판단 기준"으로 씁니다.
- 특정 업종·상황을 잡아 구체적으로 쓰고, 과장된 성과 표현("무조건 매출 상승")을 쓰지 않습니다.
- `points`는 3개, `body`는 4~5문단, `tip`은 실제 실행 순서가 보이게 씁니다.

## 자주 바꾸는 값

| 바꿀 것 | 위치 |
| --- | --- |
| 카카오톡 오픈채팅 링크 | `index.html` (헤더 없음, 서비스 카드 2곳, 문의, 푸터) + `app.js` (결과 CTA, 사례 모달) |
| 이메일 주소 | `index.html` (문의, 서비스 3번, 푸터) + `app.js` (결과 메일 링크) |
| 뜰랩 카페 링크 | `index.html` (문의, 푸터) |
| 가격 (20,000원 / 150,000원 / 50만~100만 원대) | `index.html` 서비스 섹션·가격 비교·JSON-LD(`offers`) + `app.js` 결과 CTA 문구 |
| 업종별 가이드 | `guides/` 새 HTML 추가 후 `index.html` 사례 섹션과 `sitemap.xml`에 링크 등록 |
| 진단 문항·점수 | `app.js` 상단 `QUESTIONS` (점수 합계 100 유지) |
| 진단 유형 이름·설명 | `app.js` `TYPES` |
| 개선 액션 문구 | `app.js` `DATA_ACTIONS` / `REVIEW_ACTIONS` / `SALES_ACTIONS` / `PAIN_ACTIONS` / `INDUSTRY_ACTIONS` |

## 개인정보 처리

- 진단 답변은 브라우저 메모리에서만 계산되며 서버로 전송·저장되지 않습니다.
- 쿠키, 로컬스토리지, 분석 스크립트를 사용하지 않습니다.
- 결과 프롬프트 영역에 "고객 개인정보를 지우고 붙여넣으세요" 안내를 고정 표시합니다.
