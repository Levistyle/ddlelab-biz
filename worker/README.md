# 뜰랩 비즈 댓글 API (Cloudflare Worker)

`ddlelab.com` 콘텐츠 페이지 하단 댓글 창의 서버입니다. 방문자 로그인 없이 **닉네임(최대 20자) + 내용(최대 500자)** 만 저장합니다.
이메일·전화번호 등 개인정보는 받지 않으며, 진단·계산기 입력값은 이 서버로 보내지 않습니다.

## 구성

- Worker: `ddlelab-comments` (무료 플랜, 계정 `pokoh@naver.com` / `f53bb915ac86e0dbd0ee2cc37c5b3fab`)
- 주소: `https://ddlelab-comments.pokoh.workers.dev`
- KV namespace: `COMMENTS` = `ddlelab-comments` (`bb5d68fa2fa94f97a0303966a29ee16a`)
- 코드: `worker/comments-worker.js`, 배포 메타데이터: `worker/metadata.json`
- 프런트: 저장소 루트 `comments.js` + `styles.css`의 `.section-comments` 블록, 각 콘텐츠 페이지의 `<section class="section section-comments" data-page="...">`

## API

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| GET | `/comments?page=<slug>&limit=50` | 해당 페이지 댓글 목록(최신순, 기본 20·최대 50) |
| POST | `/comments` | `{ page, nickname, content, client, website }` 저장 → 201 `{ ok, comment }`, 같은 글에 다른 브라우저가 쓴 닉네임이면 409 `{ error: "nickname_taken" }` |
| OPTIONS | `/comments` | CORS preflight |

- `page` 슬러그: 저장소 기준 경로에서 `.html`을 뺀 값 (예: `magazine/store-sales-drop-diagnosis`)
- 닉네임 중복: 글마다 닉네임 색인 키 `k:<page>:<소문자 닉네임>`을 두고, 이미 색인이 있으면 409 `nickname_taken`. `client`(화면이 만든 임의 브라우저 식별자)가 색인의 값과 같은 댓글은 본인 것이므로 통과한다. 화면(`comments.js`)도 불러온 목록을 같은 기준(대소문자·공백 무시)으로 비교해 입력 중·제출 직전에 먼저 안내한다. KV list가 최종 일관성이라 색인 키로 판정한다.
- 저장 키: `c:<page>:<역순 타임스탬프>:<id>` → KV list의 사전순이 곧 최신순
- 스팸 방지: 허니팟(`website`), 같은 IP 15초 간격·분당 3건, 링크 3개 이상 거부, 본문 4KB 제한, Origin 허용 목록(`ddlelab.com`, `www.ddlelab.com`, `levistyle.github.io`, `localhost`)
- 화면 출력은 `comments.js`가 `textContent`로만 그립니다(HTML 해석 없음 → 스크립트 삽입 불가)

## 배포·수정 방법

Node/wrangler 없이 Cloudflare API로 올립니다. API 토큰은 vault의 `CLOUDFLARE_API_TOKEN`(Workers Scripts:Edit, Workers KV Storage:Edit, 만료 2027-12-13)을 그대로 씁니다.

```sh
cd ddlelab-biz/worker
curl -s -X PUT \
  "https://api.cloudflare.com/client/v4/accounts/f53bb915ac86e0dbd0ee2cc37c5b3fab/workers/scripts/ddlelab-comments" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -F "metadata=@metadata.json;type=application/json" \
  -F "comments-worker.js=@comments-worker.js;type=application/javascript+module"
```

workers.dev 주소가 꺼져 있으면 한 번 켭니다.

```sh
curl -s -X POST \
  "https://api.cloudflare.com/client/v4/accounts/f53bb915ac86e0dbd0ee2cc37c5b3fab/workers/scripts/ddlelab-comments/subdomain" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/json" \
  --data '{"enabled":true,"previews_enabled":false}'
```

## 운영 메모

- 무료 한도: Workers 10만 요청/일, KV 1,000 쓰기/일 → 댓글 1건당 쓰기 3회(댓글 1 + 레이트리밋 2)로 하루 300건 이상 여유. 유료 옵션은 켜지 않습니다.
- KV 목록은 최종 일관성이라 등록 직후 GET 목록에 늦게 나타날 수 있습니다. 그래서 위젯은 POST 응답의 댓글을 즉시 목록 맨 위에 붙입니다.
- 댓글 삭제(스팸 정리): KV 키를 직접 지웁니다. 색인 키(`k:<page>:<소문자 닉네임>`)도 함께 지워야 그 닉네임이 다시 열립니다.
  `curl -X DELETE ".../storage/kv/namespaces/bb5d68fa2fa94f97a0303966a29ee16a/values/<key>" -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN"`
- 새 콘텐츠 페이지를 만들 때: `<section class="section section-comments">` 블록을 본문 끝·문의 섹션 앞에 넣고 `data-page`에 슬러그를 적고, `</body>` 앞에 `<script src="../comments.js" defer></script>`를 추가합니다.
