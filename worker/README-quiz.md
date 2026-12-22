# 뜰랩 데이터 분석 감각 퀴즈 API (Cloudflare Worker, 테스트 5문제)

`ddlelab.com/quiz.html`(테스트 5문제, noindex)이 제출한 익명 응답을 저장하고, 관리자 화면 `ddlelab.com/quiz-admin.html`이 이를 읽는다.
기존 댓글 Worker(`ddlelab-comments`)와 KV는 건드리지 않고 **별도 Worker·별도 KV**로 분리했다.

## 구성

- Worker: `ddlelab-quiz` (무료 플랜, 계정 `f53bb915ac86e0dbd0ee2cc37c5b3fab`)
- 주소: `https://ddlelab-quiz.pokoh.workers.dev`
- KV 네임스페이스: `QUIZ` = `ddlelab-quiz` (`b0600a0c89a94105827e912e3ad99747`)
- 비밀값: `ADMIN_KEY` (Cloudflare Worker secret. 값은 피클 볼트 `QUIZ_ADMIN_KEY`와 Tasks 77행 답장에만 있다)
- 코드: `worker/quiz-worker.js`, 배포 메타데이터: `worker/quiz-metadata.json`
- 프런트: 루트 `quiz.html` · `quiz.js` · `quiz.css` · `data/quiz-data.js`, 관리자 `quiz-admin.html` · `quiz-admin.js`

## API

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| POST | `/quiz/responses` | 문제 1개 제출 저장 → 201 `{ ok, id, key, score, created_at }` |
| GET | `/quiz/responses?limit=200&problem_id=&cursor=` | 관리자: 응답 목록(최신순) **[X-Admin-Key]** |
| DELETE | `/quiz/responses?id=<key>` | 관리자: 응답 1건 삭제 **[X-Admin-Key]** |
| DELETE | `/quiz/responses?test=1` | 관리자: `[자동검증]` 표시 기록 모두 삭제 **[X-Admin-Key]** |
| GET | `/health` | 상태 확인 |
| OPTIONS | `/quiz/responses` | CORS preflight |

- 저장 키: `r:<역순 타임스탬프>:<uuid>` → KV list 사전순 = 최신순.
- 저장 항목: 세션 UUID, 문제 ID, 문제 순번, 답안 3개(선택지·점수·선택지 내부 유형 태그·한 줄 이유), 합계 점수, 서버 시각(UTC ISO), 브라우저 시각, `is_test`.
  **이름·이메일·전화번호·IP 원본은 저장하지 않는다.** IP는 레이트리밋(분당 30회) 해시 키로만 120초 쓰고 버린다.
- `is_test`는 한 줄 이유에 `[자동검증]`이 들어 있거나 요청에 `is_test: true`가 있을 때 true.
- CORS 허용: `https://ddlelab.com`, `https://www.ddlelab.com`, `https://levistyle.github.io`, `http://localhost:*`.
- 무료 한도: KV 하루 쓰기 1,000회. 제출 1건당 쓰기 2회(응답 1 + 레이트리밋 1).

## 배포·수정

```sh
cd ddlelab-biz/worker
curl -s -X PUT \
  "https://api.cloudflare.com/client/v4/accounts/f53bb915ac86e0dbd0ee2cc37c5b3fab/workers/scripts/ddlelab-quiz" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -F "metadata=@quiz-metadata.json;type=application/json" \
  -F "quiz-worker.js=@quiz-worker.js;type=application/javascript+module"
```

`workers.dev` 주소가 꺼져 있으면 한 번 켠다.

```sh
curl -s -X POST \
  "https://api.cloudflare.com/client/v4/accounts/f53bb915ac86e0dbd0ee2cc37c5b3fab/workers/scripts/ddlelab-quiz/subdomain" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/json" \
  --data '{"enabled":true,"previews_enabled":false}'
```

비밀값 `ADMIN_KEY`는 Cloudflare 대시보드(또는 Workers Scripts Secrets API)에서 교체한다.

## 운영 메모

- 문항·선택지·점수는 `data/quiz-data.js`(정적)에 있고, 서버는 문제별 선택지 수만 알고 있다.
- `quiz.html`·`quiz-admin.html`은 둘 다 `<meta name="robots" content="noindex,nofollow">`이며 `index.html`·`magazine.html`·내비게이션·`sitemap.xml`·`rss.xml`·`llms.txt` 어디에도 링크하지 않는다.
- 관리자 화면에서 `[자동검증]` 기록만 골라 모두 지울 수 있다.
