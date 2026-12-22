/**
 * 뜰랩 — 실무 사례 100 Quiz 응답·진행 저장 API (Cloudflare Worker, 무료 플랜)
 *
 * POST   /quiz/responses           → 문제 1개 제출 저장 (선택지 6점 + 한 줄 이유 4점 규칙 기반 = 문제당 30점)
 *                                    Authorization: Bearer <Supabase access token> 이 있으면 회원 진행(p:<uid>)도 갱신
 * GET    /quiz/progress            → 회원 진행 조회 [Authorization 필요]  { completed: { <problem_id>: {best,last,attempts,updatedAt} } }
 * POST   /quiz/progress/merge      → 비회원(로컬) 진행을 회원 계정으로 이전(최고점 기준 합치기) [Authorization 필요]
 * GET    /quiz/responses?limit=200 → 관리자: 저장된 응답 목록 (최신순) [X-Admin-Key]
 * DELETE /quiz/responses?id=<key>  → 관리자: 응답 1건 삭제 [X-Admin-Key]
 * DELETE /quiz/responses?test=1    → 관리자: [자동검증] 기록·진행 모두 삭제 [X-Admin-Key]
 * GET    /health                   → 상태 확인
 *
 * 바인딩: QUIZ (KV namespace, ddlelab-quiz) · 비밀값: ADMIN_KEY
 * 저장 키: r:<역순 타임스탬프>:<uuid> (응답, KV list 사전순=최신순) · p:<user_id> (회원 진행)
 * 수집 항목: 선택지·한 줄 이유·점수·시각·문제 ID·세션 UUID·선택지 내부 유형 태그·회원 ID(로그인 시)뿐이며
 * 이름·이메일·전화번호는 받지 않는다. IP는 레이트리밋 해시로만 잠시 쓰고 저장하지 않는다.
 * 회원 토큰은 Supabase /auth/v1/user 로 검증하며 저장하지 않는다.
 */

const ALLOWED_ORIGINS = [
  'https://ddlelab.com',
  'https://www.ddlelab.com',
  'https://levistyle.github.io',
];
const LOCAL_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;
const SUPABASE_URL = 'https://oovqaagiuezixwkvjdxe.supabase.co';
const SUPABASE_KEY = 'sb_publishable_pVDklE3wpf-nvpQJ1ysYEQ_u24RxbnU';

const SHAPES = {"coupang-logistics-forecast":{"data":5,"analysis":5,"decision":6},"musinsa-data-platform":{"data":5,"analysis":5,"decision":6},"oliveyoung-todaydream":{"data":5,"analysis":5,"decision":6},"cvs-cu-trend-grade":{"data":5,"analysis":5,"decision":6},"gs25-sangkwon-rank":{"data":5,"analysis":5,"decision":6},"lottehimart-csat-sales":{"data":5,"analysis":5,"decision":6},"starbucks-korea-siren-order":{"data":5,"analysis":5,"decision":6},"baemin1-fee-design":{"data":5,"analysis":5,"decision":6},"amorepacific-sulwhasoo-live":{"data":5,"analysis":5,"decision":6},"webtoon-ai-curator":{"data":5,"analysis":5,"decision":6},"weverse-fandom-data":{"data":5,"analysis":5,"decision":6},"tving-kbo-conversion":{"data":5,"analysis":5,"decision":6},"bestie-song-rebound":{"data":5,"analysis":5,"decision":6},"nexon-probability-items":{"data":5,"analysis":5,"decision":6},"daangn-ml-feed":{"data":5,"analysis":5,"decision":6},"toss-fds-safety":{"data":5,"analysis":5,"decision":6},"ohou-grid-feed-test":{"data":5,"analysis":5,"decision":6},"kakaomobility-taxi-demand":{"data":5,"analysis":5,"decision":6},"socar-data-product":{"data":5,"analysis":5,"decision":6},"yanolja-b2b-data":{"data":5,"analysis":5,"decision":6},"koreanair-asiana-merger":{"data":5,"analysis":5,"decision":6},"elevenst-profit-mix":{"data":5,"analysis":5,"decision":6},"ryeode-santamon-aa-test":{"data":5,"analysis":5,"decision":6},"incheon-airport-bigdata":{"data":5,"analysis":5,"decision":6},"ex-way-home-time-median":{"data":5,"analysis":5,"decision":6},"seoul-ttareungyi-rebalance":{"data":5,"analysis":5,"decision":6},"forest-fire-risk-forecast":{"data":5,"analysis":5,"decision":6},"kma-nowalpha":{"data":5,"analysis":5,"decision":6},"tada-ride-regulation":{"data":5,"analysis":5,"decision":6},"kakao-pangyo-dc":{"data":5,"analysis":5,"decision":6},"tmon-wemakpayout":{"data":5,"analysis":5,"decision":6},"homeplus-rehab":{"data":5,"analysis":5,"decision":6},"watcha-ott-shift":{"data":5,"analysis":5,"decision":6},"amazon-go-cashless":{"data":5,"analysis":5,"decision":6},"target-pregnancy-privacy":{"data":5,"analysis":5,"decision":6},"zara-rfid-stock":{"data":5,"analysis":5,"decision":6},"blockbuster-rental":{"data":5,"analysis":5,"decision":6},"dominos-pizza-turnaround":{"data":5,"analysis":5,"decision":6},"new-coke-classic":{"data":5,"analysis":5,"decision":6},"starbucks-mobile-rewards":{"data":5,"analysis":5,"decision":6},"wendys-dynamic-pricing":{"data":5,"analysis":5,"decision":6},"netflix-prize-rmse":{"data":5,"analysis":5,"decision":6},"netflix-qwikster":{"data":5,"analysis":5,"decision":6},"quibi-short-run":{"data":5,"analysis":5,"decision":6},"spotify-discover-weekly":{"data":5,"analysis":5,"decision":6},"youtube-watch-time":{"data":5,"analysis":5,"decision":6},"uk-alevel-algorithm":{"data":5,"analysis":5,"decision":6},"australia-robodebt":{"data":5,"analysis":5,"decision":6},"uk-post-office-horizon":{"data":5,"analysis":5,"decision":6},"london-oyster-card":{"data":5,"analysis":5,"decision":6},"nyc-congestion-pricing":{"data":5,"analysis":5,"decision":6},"singapore-tracetogether":{"data":5,"analysis":5,"decision":6},"knight-capital-order":{"data":5,"analysis":5,"decision":6},"wells-fargo-cross-sell":{"data":5,"analysis":5,"decision":6},"credit-suisse-archegos":{"data":5,"analysis":5,"decision":6},"silicon-valley-bank":{"data":5,"analysis":5,"decision":6},"upstart-alt-credit":{"data":5,"analysis":5,"decision":6},"equifax-dispute":{"data":5,"analysis":5,"decision":6},"mabitac-loan-reminders":{"data":5,"analysis":5,"decision":6},"indonesia-islamic-bank":{"data":5,"analysis":5,"decision":6},"kaiser-sepsis-alert":{"data":5,"analysis":5,"decision":6},"wellspan-sepsis":{"data":5,"analysis":5,"decision":6},"nottingham-patient-flow":{"data":5,"analysis":5,"decision":6},"rwanda-raisers":{"data":5,"analysis":5,"decision":6},"barts-appointment-text":{"data":5,"analysis":5,"decision":6},"us-health-algorithm-bias":{"data":5,"analysis":5,"decision":6},"sweden-masai-screening":{"data":5,"analysis":5,"decision":6},"leggett-platt-tpm":{"data":5,"analysis":5,"decision":6},"boeing-737max":{"data":5,"analysis":5,"decision":6},"envirotech-automation":{"data":5,"analysis":5,"decision":6},"vinton-steel-factors":{"data":5,"analysis":5,"decision":6},"detroit-diesel-platinum":{"data":5,"analysis":5,"decision":6},"viatris-india-quality":{"data":5,"analysis":5,"decision":6},"nortec-quimica":{"data":5,"analysis":5,"decision":6},"amman-pharma":{"data":5,"analysis":5,"decision":6},"itutorgroup-age":{"data":5,"analysis":5,"decision":6},"tripcom-hybrid":{"data":5,"analysis":5,"decision":6},"pole-emploi-anon-cv":{"data":5,"analysis":5,"decision":6},"walmart-night-shift":{"data":5,"analysis":5,"decision":6},"tanzania-promotion":{"data":5,"analysis":5,"decision":6},"india-data-entry-contract":{"data":5,"analysis":5,"decision":6},"shahi-exports-training":{"data":5,"analysis":5,"decision":6},"us-callback-audit":{"data":5,"analysis":5,"decision":6},"realpage-screening":{"data":5,"analysis":5,"decision":6},"appfolio-screening":{"data":5,"analysis":5,"decision":6},"rentgrow-screening":{"data":5,"analysis":5,"decision":6},"meta-housing-ads":{"data":5,"analysis":5,"decision":6},"seattle-move-to-opportunity":{"data":5,"analysis":5,"decision":6},"mid-devon-housing":{"data":5,"analysis":5,"decision":6},"york-council-heating":{"data":5,"analysis":5,"decision":6},"els-hk-index-mis-selling":{"data":5,"analysis":5,"decision":6},"samsung-sec-bonus-shares":{"data":5,"analysis":5,"decision":6},"kakaobank-score":{"data":5,"analysis":5,"decision":6},"119-er-retransfer":{"data":5,"analysis":5,"decision":6},"seoul-hospital-noshow":{"data":5,"analysis":5,"decision":6},"samsung-medical-center-falls":{"data":5,"analysis":5,"decision":6},"galaxy-note7-battery":{"data":5,"analysis":5,"decision":6},"posco-sinter-ai":{"data":5,"analysis":5,"decision":6},"kb-bank-hiring-gender":{"data":5,"analysis":5,"decision":6},"fourlink-flex-work":{"data":5,"analysis":5,"decision":6}};
const SCORES = {"coupang-logistics-forecast":{"data":{"A":4,"B":3,"C":6,"D":2,"E":4},"analysis":{"A":4,"B":6,"C":5,"D":5,"E":3},"decision":{"A":3,"B":2,"C":3,"D":4,"E":4,"F":6}},"musinsa-data-platform":{"data":{"A":4,"B":6,"C":5,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":4,"D":2,"E":6},"decision":{"A":6,"B":5,"C":3,"D":2,"E":3,"F":5}},"oliveyoung-todaydream":{"data":{"A":4,"B":3,"C":4,"D":6,"E":3},"analysis":{"A":6,"B":4,"C":3,"D":2,"E":5},"decision":{"A":2,"B":3,"C":2,"D":4,"E":2,"F":6}},"cvs-cu-trend-grade":{"data":{"A":4,"B":5,"C":2,"D":3,"E":6},"analysis":{"A":4,"B":4,"C":6,"D":3,"E":5},"decision":{"A":2,"B":6,"C":3,"D":3,"E":4,"F":4}},"gs25-sangkwon-rank":{"data":{"A":6,"B":4,"C":3,"D":4,"E":3},"analysis":{"A":5,"B":4,"C":4,"D":6,"E":2},"decision":{"A":4,"B":3,"C":1,"D":2,"E":4,"F":6}},"lottehimart-csat-sales":{"data":{"A":3,"B":3,"C":6,"D":4,"E":4},"analysis":{"A":4,"B":5,"C":3,"D":4,"E":6},"decision":{"A":3,"B":3,"C":2,"D":6,"E":2,"F":5}},"starbucks-korea-siren-order":{"data":{"A":4,"B":6,"C":4,"D":3,"E":4},"analysis":{"A":6,"B":5,"C":4,"D":2,"E":5},"decision":{"A":5,"B":4,"C":1,"D":2,"E":3,"F":6}},"baemin1-fee-design":{"data":{"A":4,"B":5,"C":4,"D":6,"E":3},"analysis":{"A":5,"B":6,"C":4,"D":3,"E":5},"decision":{"A":2,"B":3,"C":6,"D":4,"E":2,"F":3}},"amorepacific-sulwhasoo-live":{"data":{"A":4,"B":3,"C":4,"D":3,"E":6},"analysis":{"A":5,"B":4,"C":6,"D":3,"E":2},"decision":{"A":5,"B":4,"C":2,"D":2,"E":4,"F":6}},"webtoon-ai-curator":{"data":{"A":6,"B":5,"C":4,"D":3,"E":3},"analysis":{"A":5,"B":4,"C":4,"D":6,"E":2},"decision":{"A":3,"B":4,"C":5,"D":2,"E":6,"F":1}},"weverse-fandom-data":{"data":{"A":3,"B":6,"C":4,"D":4,"E":3},"analysis":{"A":5,"B":5,"C":6,"D":4,"E":2},"decision":{"A":4,"B":3,"C":4,"D":1,"E":2,"F":6}},"tving-kbo-conversion":{"data":{"A":6,"B":4,"C":3,"D":3,"E":3},"analysis":{"A":4,"B":5,"C":5,"D":6,"E":3},"decision":{"A":2,"B":3,"C":3,"D":4,"E":6,"F":2}},"bestie-song-rebound":{"data":{"A":4,"B":5,"C":5,"D":3,"E":6},"analysis":{"A":4,"B":6,"C":5,"D":2,"E":4},"decision":{"A":4,"B":3,"C":4,"D":4,"E":3,"F":6}},"nexon-probability-items":{"data":{"A":4,"B":3,"C":3,"D":6,"E":3},"analysis":{"A":6,"B":4,"C":5,"D":2,"E":3},"decision":{"A":1,"B":2,"C":6,"D":1,"E":4,"F":3}},"daangn-ml-feed":{"data":{"A":4,"B":5,"C":6,"D":3,"E":3},"analysis":{"A":4,"B":4,"C":4,"D":3,"E":6},"decision":{"A":2,"B":3,"C":2,"D":2,"E":3,"F":6}},"toss-fds-safety":{"data":{"A":6,"B":4,"C":3,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":6,"D":3,"E":4},"decision":{"A":3,"B":6,"C":2,"D":2,"E":3,"F":2}},"ohou-grid-feed-test":{"data":{"A":4,"B":5,"C":3,"D":3,"E":6},"analysis":{"A":5,"B":4,"C":4,"D":6,"E":2},"decision":{"A":5,"B":2,"C":4,"D":2,"E":3,"F":6}},"kakaomobility-taxi-demand":{"data":{"A":4,"B":6,"C":4,"D":3,"E":3},"analysis":{"A":6,"B":5,"C":4,"D":3,"E":4},"decision":{"A":3,"B":4,"C":2,"D":2,"E":4,"F":6}},"socar-data-product":{"data":{"A":4,"B":3,"C":3,"D":6,"E":4},"analysis":{"A":5,"B":6,"C":4,"D":3,"E":4},"decision":{"A":6,"B":5,"C":3,"D":2,"E":2,"F":5}},"yanolja-b2b-data":{"data":{"A":4,"B":3,"C":6,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":3,"D":4,"E":6},"decision":{"A":5,"B":3,"C":1,"D":6,"E":4,"F":3}},"koreanair-asiana-merger":{"data":{"A":4,"B":4,"C":6,"D":3,"E":4},"analysis":{"A":5,"B":6,"C":4,"D":3,"E":3},"decision":{"A":2,"B":4,"C":1,"D":3,"E":4,"F":6}},"elevenst-profit-mix":{"data":{"A":6,"B":4,"C":3,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":3,"D":6,"E":4},"decision":{"A":2,"B":1,"C":4,"D":2,"E":6,"F":3}},"ryeode-santamon-aa-test":{"data":{"A":5,"B":6,"C":3,"D":3,"E":3},"analysis":{"A":5,"B":4,"C":4,"D":3,"E":6},"decision":{"A":6,"B":1,"C":4,"D":3,"E":3,"F":5}},"incheon-airport-bigdata":{"data":{"A":6,"B":4,"C":3,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":6,"D":4,"E":4},"decision":{"A":4,"B":3,"C":2,"D":1,"E":4,"F":6}},"ex-way-home-time-median":{"data":{"A":4,"B":3,"C":6,"D":3,"E":3},"analysis":{"A":5,"B":6,"C":4,"D":4,"E":3},"decision":{"A":3,"B":2,"C":4,"D":3,"E":2,"F":6}},"seoul-ttareungyi-rebalance":{"data":{"A":6,"B":4,"C":3,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":4,"D":6,"E":5},"decision":{"A":3,"B":1,"C":3,"D":6,"E":2,"F":4}},"forest-fire-risk-forecast":{"data":{"A":4,"B":3,"C":4,"D":6,"E":3},"analysis":{"A":5,"B":4,"C":5,"D":3,"E":6},"decision":{"A":4,"B":2,"C":1,"D":3,"E":3,"F":6}},"kma-nowalpha":{"data":{"A":4,"B":3,"C":4,"D":6,"E":3},"analysis":{"A":6,"B":5,"C":4,"D":3,"E":4},"decision":{"A":2,"B":2,"C":6,"D":4,"E":2,"F":3}},"tada-ride-regulation":{"data":{"A":4,"B":6,"C":4,"D":3,"E":3},"analysis":{"A":5,"B":4,"C":3,"D":4,"E":6},"decision":{"A":2,"B":2,"C":3,"D":5,"E":3,"F":6}},"kakao-pangyo-dc":{"data":{"A":4,"B":3,"C":3,"D":3,"E":6},"analysis":{"A":5,"B":4,"C":6,"D":2,"E":4},"decision":{"A":4,"B":6,"C":2,"D":2,"E":2,"F":4}},"tmon-wemakpayout":{"data":{"A":6,"B":3,"C":3,"D":4,"E":4},"analysis":{"A":5,"B":4,"C":5,"D":6,"E":4},"decision":{"A":1,"B":2,"C":3,"D":1,"E":3,"F":6}},"homeplus-rehab":{"data":{"A":4,"B":3,"C":6,"D":3,"E":4},"analysis":{"A":6,"B":4,"C":5,"D":4,"E":3},"decision":{"A":2,"B":6,"C":4,"D":1,"E":2,"F":3}},"watcha-ott-shift":{"data":{"A":5,"B":4,"C":3,"D":4,"E":6},"analysis":{"A":4,"B":5,"C":6,"D":3,"E":3},"decision":{"A":3,"B":4,"C":4,"D":3,"E":5,"F":6}},"amazon-go-cashless":{"data":{"A":4,"B":6,"C":4,"D":3,"E":4},"analysis":{"A":4,"B":5,"C":3,"D":4,"E":6},"decision":{"A":2,"B":3,"C":5,"D":6,"E":3,"F":3}},"target-pregnancy-privacy":{"data":{"A":4,"B":3,"C":3,"D":6,"E":4},"analysis":{"A":5,"B":6,"C":4,"D":3,"E":4},"decision":{"A":2,"B":2,"C":3,"D":4,"E":3,"F":6}},"zara-rfid-stock":{"data":{"A":6,"B":3,"C":3,"D":4,"E":4},"analysis":{"A":5,"B":4,"C":3,"D":6,"E":5},"decision":{"A":4,"B":2,"C":6,"D":1,"E":3,"F":4}},"blockbuster-rental":{"data":{"A":4,"B":4,"C":6,"D":3,"E":4},"analysis":{"A":6,"B":4,"C":4,"D":4,"E":5},"decision":{"A":2,"B":3,"C":3,"D":4,"E":5,"F":6}},"dominos-pizza-turnaround":{"data":{"A":4,"B":4,"C":4,"D":3,"E":6},"analysis":{"A":4,"B":5,"C":6,"D":2,"E":4},"decision":{"A":6,"B":4,"C":2,"D":4,"E":2,"F":3}},"new-coke-classic":{"data":{"A":4,"B":6,"C":4,"D":3,"E":3},"analysis":{"A":4,"B":4,"C":3,"D":5,"E":6},"decision":{"A":2,"B":3,"C":1,"D":3,"E":4,"F":6}},"starbucks-mobile-rewards":{"data":{"A":5,"B":4,"C":3,"D":6,"E":3},"analysis":{"A":5,"B":6,"C":4,"D":3,"E":4},"decision":{"A":4,"B":2,"C":3,"D":1,"E":6,"F":4}},"wendys-dynamic-pricing":{"data":{"A":5,"B":3,"C":6,"D":3,"E":4},"analysis":{"A":6,"B":5,"C":4,"D":3,"E":5},"decision":{"A":2,"B":3,"C":3,"D":5,"E":3,"F":6}},"netflix-prize-rmse":{"data":{"A":6,"B":5,"C":3,"D":4,"E":2},"analysis":{"A":5,"B":4,"C":5,"D":6,"E":2},"decision":{"A":3,"B":6,"C":3,"D":2,"E":2,"F":4}},"netflix-qwikster":{"data":{"A":5,"B":4,"C":3,"D":6,"E":3},"analysis":{"A":5,"B":6,"C":4,"D":3,"E":3},"decision":{"A":4,"B":5,"C":3,"D":2,"E":3,"F":6}},"quibi-short-run":{"data":{"A":4,"B":6,"C":4,"D":3,"E":3},"analysis":{"A":5,"B":4,"C":4,"D":3,"E":6},"decision":{"A":2,"B":3,"C":6,"D":3,"E":4,"F":3}},"spotify-discover-weekly":{"data":{"A":5,"B":4,"C":3,"D":3,"E":6},"analysis":{"A":5,"B":5,"C":6,"D":3,"E":4},"decision":{"A":4,"B":2,"C":2,"D":3,"E":4,"F":6}},"youtube-watch-time":{"data":{"A":4,"B":3,"C":6,"D":3,"E":3},"analysis":{"A":6,"B":5,"C":4,"D":3,"E":5},"decision":{"A":3,"B":4,"C":2,"D":6,"E":2,"F":5}},"uk-alevel-algorithm":{"data":{"A":6,"B":4,"C":3,"D":3,"E":2},"analysis":{"A":5,"B":4,"C":4,"D":6,"E":2},"decision":{"A":3,"B":5,"C":4,"D":2,"E":2,"F":6}},"australia-robodebt":{"data":{"A":5,"B":5,"C":3,"D":6,"E":3},"analysis":{"A":5,"B":6,"C":5,"D":3,"E":5},"decision":{"A":1,"B":2,"C":2,"D":4,"E":6,"F":4}},"uk-post-office-horizon":{"data":{"A":5,"B":6,"C":3,"D":4,"E":3},"analysis":{"A":4,"B":4,"C":4,"D":2,"E":6},"decision":{"A":1,"B":2,"C":5,"D":4,"E":2,"F":6}},"london-oyster-card":{"data":{"A":4,"B":4,"C":4,"D":3,"E":6},"analysis":{"A":5,"B":5,"C":6,"D":3,"E":4},"decision":{"A":6,"B":4,"C":3,"D":2,"E":1,"F":4}},"nyc-congestion-pricing":{"data":{"A":6,"B":3,"C":3,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":3,"D":6,"E":3},"decision":{"A":4,"B":3,"C":4,"D":2,"E":1,"F":6}},"singapore-tracetogether":{"data":{"A":4,"B":6,"C":4,"D":3,"E":3},"analysis":{"A":5,"B":4,"C":4,"D":3,"E":6},"decision":{"A":2,"B":3,"C":6,"D":2,"E":3,"F":2}},"knight-capital-order":{"data":{"A":4,"B":3,"C":6,"D":3,"E":4},"analysis":{"A":6,"B":4,"C":5,"D":3,"E":4},"decision":{"A":1,"B":2,"C":4,"D":2,"E":3,"F":6}},"wells-fargo-cross-sell":{"data":{"A":4,"B":4,"C":3,"D":6,"E":3},"analysis":{"A":5,"B":6,"C":4,"D":3,"E":4},"decision":{"A":1,"B":2,"C":4,"D":2,"E":6,"F":5}},"credit-suisse-archegos":{"data":{"A":3,"B":4,"C":4,"D":3,"E":6},"analysis":{"A":5,"B":4,"C":6,"D":3,"E":2},"decision":{"A":1,"B":2,"C":3,"D":2,"E":4,"F":6}},"silicon-valley-bank":{"data":{"A":6,"B":4,"C":4,"D":3,"E":3},"analysis":{"A":5,"B":4,"C":4,"D":6,"E":2},"decision":{"A":2,"B":6,"C":3,"D":2,"E":3,"F":4}},"upstart-alt-credit":{"data":{"A":4,"B":6,"C":3,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":4,"D":3,"E":6},"decision":{"A":2,"B":3,"C":3,"D":6,"E":2,"F":4}},"equifax-dispute":{"data":{"A":4,"B":4,"C":6,"D":3,"E":3},"analysis":{"A":6,"B":4,"C":5,"D":3,"E":4},"decision":{"A":2,"B":2,"C":2,"D":2,"E":2,"F":6}},"mabitac-loan-reminders":{"data":{"A":4,"B":3,"C":3,"D":6,"E":4},"analysis":{"A":5,"B":6,"C":4,"D":3,"E":5},"decision":{"A":2,"B":2,"C":2,"D":3,"E":4,"F":6}},"indonesia-islamic-bank":{"data":{"A":4,"B":3,"C":3,"D":3,"E":6},"analysis":{"A":5,"B":4,"C":6,"D":3,"E":5},"decision":{"A":6,"B":4,"C":5,"D":3,"E":2,"F":2}},"kaiser-sepsis-alert":{"data":{"A":6,"B":3,"C":3,"D":4,"E":3},"analysis":{"A":5,"B":4,"C":3,"D":6,"E":4},"decision":{"A":3,"B":1,"C":2,"D":1,"E":4,"F":6}},"wellspan-sepsis":{"data":{"A":3,"B":6,"C":4,"D":4,"E":3},"analysis":{"A":5,"B":4,"C":3,"D":5,"E":6},"decision":{"A":2,"B":1,"C":6,"D":3,"E":2,"F":4}},"nottingham-patient-flow":{"data":{"A":3,"B":3,"C":6,"D":4,"E":4},"analysis":{"A":6,"B":5,"C":4,"D":3,"E":4},"decision":{"A":2,"B":1,"C":4,"D":2,"E":2,"F":6}},"rwanda-raisers":{"data":{"A":4,"B":4,"C":3,"D":6,"E":3},"analysis":{"A":5,"B":6,"C":4,"D":3,"E":5},"decision":{"A":2,"B":2,"C":4,"D":2,"E":6,"F":4}},"barts-appointment-text":{"data":{"A":3,"B":3,"C":3,"D":4,"E":6},"analysis":{"A":5,"B":4,"C":6,"D":3,"E":4},"decision":{"A":2,"B":2,"C":4,"D":2,"E":1,"F":6}},"us-health-algorithm-bias":{"data":{"A":6,"B":3,"C":3,"D":4,"E":4},"analysis":{"A":5,"B":4,"C":3,"D":6,"E":4},"decision":{"A":1,"B":6,"C":2,"D":4,"E":2,"F":3}},"sweden-masai-screening":{"data":{"A":4,"B":6,"C":3,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":4,"D":3,"E":6},"decision":{"A":2,"B":2,"C":2,"D":4,"E":1,"F":6}},"leggett-platt-tpm":{"data":{"A":3,"B":3,"C":6,"D":4,"E":4},"analysis":{"A":6,"B":4,"C":5,"D":3,"E":4},"decision":{"A":2,"B":1,"C":5,"D":6,"E":2,"F":3}},"boeing-737max":{"data":{"A":3,"B":4,"C":4,"D":6,"E":4},"analysis":{"A":5,"B":6,"C":4,"D":3,"E":4},"decision":{"A":1,"B":1,"C":3,"D":2,"E":3,"F":6}},"envirotech-automation":{"data":{"A":3,"B":3,"C":3,"D":4,"E":6},"analysis":{"A":5,"B":4,"C":6,"D":3,"E":4},"decision":{"A":6,"B":2,"C":4,"D":2,"E":1,"F":4}},"vinton-steel-factors":{"data":{"A":6,"B":3,"C":3,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":5,"D":6,"E":4},"decision":{"A":2,"B":2,"C":2,"D":3,"E":4,"F":6}},"detroit-diesel-platinum":{"data":{"A":4,"B":6,"C":3,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":4,"D":3,"E":6},"decision":{"A":2,"B":1,"C":6,"D":2,"E":2,"F":3}},"viatris-india-quality":{"data":{"A":4,"B":3,"C":6,"D":3,"E":4},"analysis":{"A":6,"B":5,"C":5,"D":3,"E":4},"decision":{"A":1,"B":2,"C":3,"D":3,"E":4,"F":6}},"nortec-quimica":{"data":{"A":4,"B":3,"C":3,"D":6,"E":4},"analysis":{"A":5,"B":6,"C":4,"D":3,"E":4},"decision":{"A":1,"B":2,"C":3,"D":3,"E":6,"F":1}},"amman-pharma":{"data":{"A":4,"B":3,"C":3,"D":4,"E":6},"analysis":{"A":5,"B":4,"C":6,"D":3,"E":4},"decision":{"A":1,"B":1,"C":2,"D":3,"E":3,"F":6}},"itutorgroup-age":{"data":{"A":6,"B":3,"C":3,"D":4,"E":3},"analysis":{"A":5,"B":4,"C":5,"D":6,"E":3},"decision":{"A":1,"B":6,"C":1,"D":3,"E":3,"F":4}},"tripcom-hybrid":{"data":{"A":4,"B":6,"C":4,"D":3,"E":3},"analysis":{"A":5,"B":4,"C":4,"D":3,"E":6},"decision":{"A":4,"B":2,"C":2,"D":1,"E":4,"F":6}},"pole-emploi-anon-cv":{"data":{"A":4,"B":3,"C":6,"D":3,"E":3},"analysis":{"A":6,"B":4,"C":4,"D":3,"E":4},"decision":{"A":2,"B":3,"C":2,"D":6,"E":3,"F":3}},"walmart-night-shift":{"data":{"A":3,"B":4,"C":3,"D":6,"E":3},"analysis":{"A":5,"B":6,"C":5,"D":3,"E":4},"decision":{"A":1,"B":1,"C":3,"D":2,"E":5,"F":6}},"tanzania-promotion":{"data":{"A":4,"B":3,"C":3,"D":3,"E":6},"analysis":{"A":5,"B":4,"C":6,"D":3,"E":5},"decision":{"A":6,"B":2,"C":3,"D":2,"E":3,"F":4}},"india-data-entry-contract":{"data":{"A":6,"B":3,"C":3,"D":4,"E":3},"analysis":{"A":5,"B":4,"C":4,"D":6,"E":5},"decision":{"A":1,"B":2,"C":2,"D":1,"E":3,"F":6}},"shahi-exports-training":{"data":{"A":3,"B":6,"C":3,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":4,"D":3,"E":6},"decision":{"A":2,"B":1,"C":6,"D":4,"E":2,"F":3}},"us-callback-audit":{"data":{"A":3,"B":4,"C":6,"D":3,"E":3},"analysis":{"A":6,"B":3,"C":4,"D":2,"E":4},"decision":{"A":2,"B":3,"C":2,"D":1,"E":3,"F":6}},"realpage-screening":{"data":{"A":4,"B":3,"C":3,"D":6,"E":3},"analysis":{"A":5,"B":6,"C":5,"D":3,"E":4},"decision":{"A":1,"B":3,"C":3,"D":3,"E":6,"F":2}},"appfolio-screening":{"data":{"A":4,"B":3,"C":3,"D":3,"E":6},"analysis":{"A":5,"B":4,"C":6,"D":3,"E":5},"decision":{"A":1,"B":1,"C":3,"D":3,"E":4,"F":6}},"rentgrow-screening":{"data":{"A":6,"B":3,"C":3,"D":3,"E":3},"analysis":{"A":5,"B":4,"C":4,"D":6,"E":4},"decision":{"A":2,"B":6,"C":1,"D":3,"E":2,"F":3}},"meta-housing-ads":{"data":{"A":4,"B":6,"C":3,"D":3,"E":3},"analysis":{"A":5,"B":4,"C":4,"D":3,"E":6},"decision":{"A":2,"B":2,"C":4,"D":1,"E":3,"F":6}},"seattle-move-to-opportunity":{"data":{"A":4,"B":4,"C":6,"D":3,"E":3},"analysis":{"A":6,"B":4,"C":5,"D":3,"E":5},"decision":{"A":2,"B":3,"C":4,"D":6,"E":1,"F":2}},"mid-devon-housing":{"data":{"A":4,"B":4,"C":3,"D":6,"E":3},"analysis":{"A":5,"B":6,"C":5,"D":3,"E":4},"decision":{"A":4,"B":3,"C":2,"D":1,"E":2,"F":6}},"york-council-heating":{"data":{"A":4,"B":3,"C":4,"D":3,"E":6},"analysis":{"A":5,"B":4,"C":6,"D":3,"E":5},"decision":{"A":6,"B":3,"C":2,"D":2,"E":3,"F":1}},"els-hk-index-mis-selling":{"data":{"A":6,"B":4,"C":4,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":4,"D":6,"E":4},"decision":{"A":1,"B":4,"C":3,"D":4,"E":2,"F":6}},"samsung-sec-bonus-shares":{"data":{"A":3,"B":6,"C":3,"D":3,"E":3},"analysis":{"A":5,"B":4,"C":4,"D":3,"E":6},"decision":{"A":2,"B":2,"C":6,"D":4,"E":3,"F":2}},"kakaobank-score":{"data":{"A":4,"B":3,"C":6,"D":3,"E":3},"analysis":{"A":6,"B":4,"C":5,"D":3,"E":5},"decision":{"A":2,"B":2,"C":1,"D":4,"E":3,"F":6}},"119-er-retransfer":{"data":{"A":4,"B":3,"C":3,"D":6,"E":3},"analysis":{"A":3,"B":6,"C":4,"D":3,"E":4},"decision":{"A":1,"B":2,"C":4,"D":3,"E":6,"F":3}},"seoul-hospital-noshow":{"data":{"A":3,"B":3,"C":3,"D":3,"E":6},"analysis":{"A":5,"B":4,"C":6,"D":3,"E":5},"decision":{"A":2,"B":2,"C":4,"D":1,"E":2,"F":6}},"samsung-medical-center-falls":{"data":{"A":6,"B":4,"C":3,"D":3,"E":4},"analysis":{"A":5,"B":4,"C":4,"D":6,"E":5},"decision":{"A":2,"B":6,"C":3,"D":4,"E":1,"F":2}},"galaxy-note7-battery":{"data":{"A":3,"B":6,"C":3,"D":4,"E":3},"analysis":{"A":5,"B":4,"C":5,"D":3,"E":6},"decision":{"A":1,"B":2,"C":3,"D":3,"E":2,"F":6}},"posco-sinter-ai":{"data":{"A":4,"B":3,"C":6,"D":3,"E":3},"analysis":{"A":6,"B":5,"C":5,"D":3,"E":4},"decision":{"A":3,"B":4,"C":2,"D":6,"E":1,"F":2}},"kb-bank-hiring-gender":{"data":{"A":4,"B":3,"C":3,"D":6,"E":3},"analysis":{"A":5,"B":6,"C":4,"D":3,"E":2},"decision":{"A":1,"B":2,"C":1,"D":3,"E":2,"F":6}},"fourlink-flex-work":{"data":{"A":4,"B":3,"C":4,"D":3,"E":6},"analysis":{"A":5,"B":4,"C":6,"D":3,"E":4},"decision":{"A":6,"B":3,"C":2,"D":4,"E":2,"F":2}}};
const TYPES = {"coupang-logistics-forecast":{"data":{"A":"내부 운영","B":"고객 행동","C":"기술·시스템","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"원인 가설 검증","C":"전후·집단 비교","D":"실험 설계","E":"예측"},"decision":{"A":"확대","B":"축소·중단","C":"보류하고 추가 확인","D":"리스크·규제 우선","E":"수익성 우선","F":"작게 실험 후 결정"}},"musinsa-data-platform":{"data":{"A":"내부 운영","B":"현장·정성","C":"고객 행동","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"작게 실험 후 결정","C":"보류하고 추가 확인","D":"축소·중단","E":"수익성 우선","F":"리스크·규제 우선"}},"oliveyoung-todaydream":{"data":{"A":"고객 행동","B":"외부·시장","C":"비용·재무","D":"내부 운영","E":"현장·정성"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"수익성 우선","B":"확대","C":"보류하고 추가 확인","D":"작게 실험 후 결정","E":"축소·중단","F":"고객 경험 우선"}},"cvs-cu-trend-grade":{"data":{"A":"고객 행동","B":"내부 운영","C":"외부·시장","D":"비용·재무","E":"기술·시스템"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"작게 실험 후 결정","C":"보류하고 추가 확인","D":"축소·중단","E":"고객 경험 우선","F":"수익성 우선"}},"gs25-sangkwon-rank":{"data":{"A":"내부 운영","B":"외부·시장","C":"현장·정성","D":"고객 행동","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"실험 설계","E":"예측"},"decision":{"A":"확대","B":"수익성 우선","C":"축소·중단","D":"보류하고 추가 확인","E":"작게 실험 후 결정","F":"고객 경험 우선"}},"lottehimart-csat-sales":{"data":{"A":"현장·정성","B":"외부·시장","C":"내부 운영","D":"고객 행동","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"원인 가설 검증","C":"예측","D":"실험 설계","E":"전후·집단 비교"},"decision":{"A":"확대","B":"고객 경험 우선","C":"보류하고 추가 확인","D":"수익성 우선","E":"축소·중단","F":"작게 실험 후 결정"}},"starbucks-korea-siren-order":{"data":{"A":"내부 운영","B":"고객 행동","C":"현장·정성","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"고객 경험 우선","C":"축소·중단","D":"보류하고 추가 확인","E":"수익성 우선","F":"작게 실험 후 결정"}},"baemin1-fee-design":{"data":{"A":"고객 행동","B":"내부 운영","C":"현장·정성","D":"비용·재무","E":"외부·시장"},"analysis":{"A":"쪼개보기","B":"원인 가설 검증","C":"전후·집단 비교","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"축소·중단","C":"수익성 우선","D":"고객 경험 우선","E":"보류하고 추가 확인","F":"리스크·규제 우선"}},"amorepacific-sulwhasoo-live":{"data":{"A":"고객 행동","B":"현장·정성","C":"외부·시장","D":"비용·재무","E":"내부 운영"},"analysis":{"A":"쪼개보기","B":"실험 설계","C":"전후·집단 비교","D":"원인 가설 검증","E":"예측"},"decision":{"A":"확대","B":"수익성 우선","C":"축소·중단","D":"보류하고 추가 확인","E":"작게 실험 후 결정","F":"고객 경험 우선"}},"webtoon-ai-curator":{"data":{"A":"내부 운영","B":"기술·시스템","C":"고객 행동","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"실험 설계","E":"예측"},"decision":{"A":"보류하고 추가 확인","B":"고객 경험 우선","C":"작게 실험 후 결정","D":"리스크·규제 우선","E":"확대","F":"축소·중단"}},"weverse-fandom-data":{"data":{"A":"외부·시장","B":"고객 행동","C":"내부 운영","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"군집·분류","B":"실험 설계","C":"쪼개보기","D":"원인 가설 검증","E":"예측"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"축소·중단","E":"보류하고 추가 확인","F":"고객 경험 우선"}},"tving-kbo-conversion":{"data":{"A":"내부 운영","B":"고객 행동","C":"현장·정성","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"예측","B":"쪼개보기","C":"원인 가설 검증","D":"전후·집단 비교","E":"실험 설계"},"decision":{"A":"축소·중단","B":"보류하고 추가 확인","C":"수익성 우선","D":"확대","E":"고객 경험 우선","F":"리스크·규제 우선"}},"bestie-song-rebound":{"data":{"A":"외부·시장","B":"고객 행동","C":"기술·시스템","D":"비용·재무","E":"현장·정성"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"리스크·규제 우선","F":"고객 경험 우선"}},"nexon-probability-items":{"data":{"A":"현장·정성","B":"비용·재무","C":"외부·시장","D":"내부 운영","E":"고객 행동"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"수익성 우선","B":"보류하고 추가 확인","C":"리스크·규제 우선","D":"축소·중단","E":"고객 경험 우선","F":"작게 실험 후 결정"}},"daangn-ml-feed":{"data":{"A":"비용·재무","B":"내부 운영","C":"기술·시스템","D":"외부·시장","E":"현장·정성"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"축소·중단","D":"보류하고 추가 확인","E":"리스크·규제 우선","F":"고객 경험 우선"}},"toss-fds-safety":{"data":{"A":"기술·시스템","B":"고객 행동","C":"현장·정성","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"실험 설계","D":"예측","E":"원인 가설 검증"},"decision":{"A":"리스크·규제 우선","B":"고객 경험 우선","C":"수익성 우선","D":"축소·중단","E":"작게 실험 후 결정","F":"보류하고 추가 확인"}},"ohou-grid-feed-test":{"data":{"A":"내부 운영","B":"기술·시스템","C":"외부·시장","D":"현장·정성","E":"고객 행동"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"실험 설계","E":"예측"},"decision":{"A":"확대","B":"축소·중단","C":"작게 실험 후 결정","D":"수익성 우선","E":"보류하고 추가 확인","F":"고객 경험 우선"}},"kakaomobility-taxi-demand":{"data":{"A":"고객 행동","B":"내부 운영","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"리스크·규제 우선","B":"수익성 우선","C":"보류하고 추가 확인","D":"축소·중단","E":"작게 실험 후 결정","F":"고객 경험 우선"}},"socar-data-product":{"data":{"A":"외부·시장","B":"고객 행동","C":"현장·정성","D":"내부 운영","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"작게 실험 후 결정","C":"수익성 우선","D":"보류하고 추가 확인","E":"축소·중단","F":"고객 경험 우선"}},"yanolja-b2b-data":{"data":{"A":"고객 행동","B":"외부·시장","C":"내부 운영","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"원인 가설 검증","C":"예측","D":"실험 설계","E":"전후·집단 비교"},"decision":{"A":"확대","B":"보류하고 추가 확인","C":"축소·중단","D":"수익성 우선","E":"고객 경험 우선","F":"리스크·규제 우선"}},"koreanair-asiana-merger":{"data":{"A":"고객 행동","B":"내부 운영","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"축소·중단","D":"보류하고 추가 확인","E":"고객 경험 우선","F":"리스크·규제 우선"}},"elevenst-profit-mix":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"원인 가설 검증","C":"예측","D":"전후·집단 비교","E":"실험 설계"},"decision":{"A":"확대","B":"축소·중단","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"수익성 우선","F":"고객 경험 우선"}},"ryeode-santamon-aa-test":{"data":{"A":"기술·시스템","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"축소·중단","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"수익성 우선","F":"고객 경험 우선"}},"incheon-airport-bigdata":{"data":{"A":"내부 운영","B":"외부·시장","C":"현장·정성","D":"비용·재무","E":"고객 행동"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"작게 실험 후 결정","B":"수익성 우선","C":"보류하고 추가 확인","D":"축소·중단","E":"리스크·규제 우선","F":"확대"}},"ex-way-home-time-median":{"data":{"A":"외부·시장","B":"고객 행동","C":"내부 운영","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"리스크·규제 우선","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"축소·중단","F":"고객 경험 우선"}},"seoul-ttareungyi-rebalance":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"축소·중단","C":"수익성 우선","D":"작게 실험 후 결정","E":"보류하고 추가 확인","F":"고객 경험 우선"}},"forest-fire-risk-forecast":{"data":{"A":"내부 운영","B":"현장·정성","C":"고객 행동","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"실험 설계","D":"예측","E":"원인 가설 검증"},"decision":{"A":"확대","B":"수익성 우선","C":"축소·중단","D":"보류하고 추가 확인","E":"고객 경험 우선","F":"리스크·규제 우선"}},"kma-nowalpha":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"기술·시스템","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"축소·중단","C":"리스크·규제 우선","D":"작게 실험 후 결정","E":"수익성 우선","F":"보류하고 추가 확인"}},"tada-ride-regulation":{"data":{"A":"외부·시장","B":"내부 운영","C":"고객 행동","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"원인 가설 검증","C":"예측","D":"실험 설계","E":"전후·집단 비교"},"decision":{"A":"확대","B":"수익성 우선","C":"축소·중단","D":"작게 실험 후 결정","E":"보류하고 추가 확인","F":"리스크·규제 우선"}},"kakao-pangyo-dc":{"data":{"A":"고객 행동","B":"비용·재무","C":"외부·시장","D":"현장·정성","E":"기술·시스템"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"리스크·규제 우선","C":"보류하고 추가 확인","D":"수익성 우선","E":"축소·중단","F":"고객 경험 우선"}},"tmon-wemakpayout":{"data":{"A":"내부 운영","B":"현장·정성","C":"외부·시장","D":"고객 행동","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"수익성 우선","B":"확대","C":"축소·중단","D":"보류하고 추가 확인","E":"작게 실험 후 결정","F":"리스크·규제 우선"}},"homeplus-rehab":{"data":{"A":"고객 행동","B":"외부·시장","C":"내부 운영","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"보류하고 추가 확인","B":"리스크·규제 우선","C":"수익성 우선","D":"확대","E":"축소·중단","F":"고객 경험 우선"}},"watcha-ott-shift":{"data":{"A":"내부 운영","B":"외부·시장","C":"현장·정성","D":"비용·재무","E":"고객 행동"},"analysis":{"A":"전후·집단 비교","B":"원인 가설 검증","C":"쪼개보기","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"축소·중단","F":"고객 경험 우선"}},"amazon-go-cashless":{"data":{"A":"내부 운영","B":"기술·시스템","C":"고객 행동","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"전후·집단 비교","B":"원인 가설 검증","C":"예측","D":"실험 설계","E":"쪼개보기"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"축소·중단","E":"보류하고 추가 확인","F":"고객 경험 우선"}},"target-pregnancy-privacy":{"data":{"A":"고객 행동","B":"외부·시장","C":"현장·정성","D":"내부 운영","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"축소·중단","D":"작게 실험 후 결정","E":"보류하고 추가 확인","F":"리스크·규제 우선"}},"zara-rfid-stock":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"원인 가설 검증","C":"예측","D":"전후·집단 비교","E":"실험 설계"},"decision":{"A":"작게 실험 후 결정","B":"보류하고 추가 확인","C":"확대","D":"축소·중단","E":"수익성 우선","F":"고객 경험 우선"}},"blockbuster-rental":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"보류하고 추가 확인","D":"고객 경험 우선","E":"작게 실험 후 결정","F":"축소·중단"}},"dominos-pizza-turnaround":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"비용·재무","E":"현장·정성"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"고객 경험 우선","B":"작게 실험 후 결정","C":"수익성 우선","D":"축소·중단","E":"보류하고 추가 확인","F":"확대"}},"new-coke-classic":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"예측","D":"실험 설계","E":"원인 가설 검증"},"decision":{"A":"확대","B":"수익성 우선","C":"축소·중단","D":"보류하고 추가 확인","E":"고객 경험 우선","F":"작게 실험 후 결정"}},"starbucks-mobile-rewards":{"data":{"A":"내부 운영","B":"기술·시스템","C":"외부·시장","D":"고객 행동","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"작게 실험 후 결정","B":"보류하고 추가 확인","C":"수익성 우선","D":"축소·중단","E":"확대","F":"고객 경험 우선"}},"wendys-dynamic-pricing":{"data":{"A":"내부 운영","B":"현장·정성","C":"외부·시장","D":"비용·재무","E":"고객 행동"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"수익성 우선","B":"축소·중단","C":"보류하고 추가 확인","D":"작게 실험 후 결정","E":"확대","F":"고객 경험 우선"}},"netflix-prize-rmse":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"기술·시스템","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"실험 설계","C":"원인 가설 검증","D":"전후·집단 비교","E":"예측"},"decision":{"A":"확대","B":"고객 경험 우선","C":"축소·중단","D":"보류하고 추가 확인","E":"작게 실험 후 결정","F":"리스크·규제 우선"}},"netflix-qwikster":{"data":{"A":"내부 운영","B":"현장·정성","C":"외부·시장","D":"고객 행동","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"수익성 우선","B":"작게 실험 후 결정","C":"확대","D":"보류하고 추가 확인","E":"축소·중단","F":"고객 경험 우선"}},"quibi-short-run":{"data":{"A":"비용·재무","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"기술·시스템"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"보류하고 추가 확인","B":"고객 경험 우선","C":"작게 실험 후 결정","D":"축소·중단","E":"수익성 우선","F":"확대"}},"spotify-discover-weekly":{"data":{"A":"내부 운영","B":"현장·정성","C":"외부·시장","D":"비용·재무","E":"고객 행동"},"analysis":{"A":"전후·집단 비교","B":"쪼개보기","C":"실험 설계","D":"예측","E":"원인 가설 검증"},"decision":{"A":"작게 실험 후 결정","B":"보류하고 추가 확인","C":"축소·중단","D":"리스크·규제 우선","E":"고객 경험 우선","F":"확대"}},"youtube-watch-time":{"data":{"A":"내부 운영","B":"현장·정성","C":"고객 행동","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"전후·집단 비교","B":"쪼개보기","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"리스크·규제 우선","B":"작게 실험 후 결정","C":"보류하고 추가 확인","D":"확대","E":"수익성 우선","F":"고객 경험 우선"}},"uk-alevel-algorithm":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"실험 설계","C":"원인 가설 검증","D":"전후·집단 비교","E":"예측"},"decision":{"A":"보류하고 추가 확인","B":"리스크·규제 우선","C":"작게 실험 후 결정","D":"확대","E":"축소·중단","F":"고객 경험 우선"}},"australia-robodebt":{"data":{"A":"기술·시스템","B":"고객 행동","C":"외부·시장","D":"내부 운영","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"보류하고 추가 확인","D":"축소·중단","E":"작게 실험 후 결정","F":"고객 경험 우선"}},"uk-post-office-horizon":{"data":{"A":"기술·시스템","B":"내부 운영","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"실험 설계","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"쪼개보기"},"decision":{"A":"축소·중단","B":"확대","C":"고객 경험 우선","D":"보류하고 추가 확인","E":"수익성 우선","F":"리스크·규제 우선"}},"london-oyster-card":{"data":{"A":"내부 운영","B":"비용·재무","C":"현장·정성","D":"외부·시장","E":"기술·시스템"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"작게 실험 후 결정","C":"수익성 우선","D":"보류하고 추가 확인","E":"축소·중단","F":"고객 경험 우선"}},"nyc-congestion-pricing":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"원인 가설 검증","C":"예측","D":"전후·집단 비교","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"축소·중단","F":"리스크·규제 우선"}},"singapore-tracetogether":{"data":{"A":"현장·정성","B":"기술·시스템","C":"고객 행동","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"실험 설계","C":"원인 가설 검증","D":"예측","E":"전후·집단 비교"},"decision":{"A":"확대","B":"고객 경험 우선","C":"리스크·규제 우선","D":"보류하고 추가 확인","E":"축소·중단","F":"수익성 우선"}},"knight-capital-order":{"data":{"A":"내부 운영","B":"고객 행동","C":"기술·시스템","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"축소·중단","F":"리스크·규제 우선"}},"wells-fargo-cross-sell":{"data":{"A":"내부 운영","B":"현장·정성","C":"외부·시장","D":"고객 행동","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"리스크·규제 우선","F":"고객 경험 우선"}},"credit-suisse-archegos":{"data":{"A":"고객 행동","B":"기술·시스템","C":"외부·시장","D":"현장·정성","E":"내부 운영"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"축소·중단","F":"리스크·규제 우선"}},"silicon-valley-bank":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"리스크·규제 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"축소·중단","F":"수익성 우선"}},"upstart-alt-credit":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"보류하고 추가 확인","D":"작게 실험 후 결정","E":"축소·중단","F":"리스크·규제 우선"}},"equifax-dispute":{"data":{"A":"고객 행동","B":"기술·시스템","C":"내부 운영","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"보류하고 추가 확인","D":"축소·중단","E":"작게 실험 후 결정","F":"리스크·규제 우선"}},"mabitac-loan-reminders":{"data":{"A":"고객 행동","B":"현장·정성","C":"외부·시장","D":"내부 운영","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"축소·중단","D":"보류하고 추가 확인","E":"고객 경험 우선","F":"작게 실험 후 결정"}},"indonesia-islamic-bank":{"data":{"A":"고객 행동","B":"기술·시스템","C":"외부·시장","D":"현장·정성","E":"내부 운영"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"고객 경험 우선","B":"리스크·규제 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"수익성 우선","F":"축소·중단"}},"kaiser-sepsis-alert":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"원인 가설 검증","C":"예측","D":"전후·집단 비교","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"보류하고 추가 확인","D":"축소·중단","E":"작게 실험 후 결정","F":"리스크·규제 우선"}},"wellspan-sepsis":{"data":{"A":"고객 행동","B":"내부 운영","C":"기술·시스템","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"원인 가설 검증","C":"예측","D":"실험 설계","E":"전후·집단 비교"},"decision":{"A":"확대","B":"수익성 우선","C":"고객 경험 우선","D":"보류하고 추가 확인","E":"축소·중단","F":"리스크·규제 우선"}},"nottingham-patient-flow":{"data":{"A":"고객 행동","B":"외부·시장","C":"내부 운영","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"축소·중단","F":"고객 경험 우선"}},"rwanda-raisers":{"data":{"A":"내부 운영","B":"기술·시스템","C":"외부·시장","D":"고객 행동","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"고객 경험 우선","F":"리스크·규제 우선"}},"barts-appointment-text":{"data":{"A":"고객 행동","B":"현장·정성","C":"외부·시장","D":"기술·시스템","E":"내부 운영"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"실험 설계","D":"예측","E":"원인 가설 검증"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"축소·중단","F":"고객 경험 우선"}},"us-health-algorithm-bias":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"원인 가설 검증","C":"예측","D":"전후·집단 비교","E":"실험 설계"},"decision":{"A":"확대","B":"리스크·규제 우선","C":"수익성 우선","D":"작게 실험 후 결정","E":"보류하고 추가 확인","F":"축소·중단"}},"sweden-masai-screening":{"data":{"A":"내부 운영","B":"기술·시스템","C":"고객 행동","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"고객 경험 우선","D":"작게 실험 후 결정","E":"축소·중단","F":"보류하고 추가 확인"}},"leggett-platt-tpm":{"data":{"A":"고객 행동","B":"외부·시장","C":"내부 운영","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"축소·중단","C":"작게 실험 후 결정","D":"수익성 우선","E":"보류하고 추가 확인","F":"리스크·규제 우선"}},"boeing-737max":{"data":{"A":"고객 행동","B":"내부 운영","C":"외부·시장","D":"기술·시스템","E":"현장·정성"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"축소·중단","F":"리스크·규제 우선"}},"envirotech-automation":{"data":{"A":"고객 행동","B":"현장·정성","C":"외부·시장","D":"비용·재무","E":"내부 운영"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"축소·중단","F":"리스크·규제 우선"}},"vinton-steel-factors":{"data":{"A":"내부 운영","B":"현장·정성","C":"외부·시장","D":"고객 행동","E":"비용·재무"},"analysis":{"A":"실험 설계","B":"전후·집단 비교","C":"원인 가설 검증","D":"쪼개보기","E":"예측"},"decision":{"A":"보류하고 추가 확인","B":"축소·중단","C":"수익성 우선","D":"확대","E":"작게 실험 후 결정","F":"리스크·규제 우선"}},"detroit-diesel-platinum":{"data":{"A":"비용·재무","B":"내부 운영","C":"고객 행동","D":"외부·시장","E":"기술·시스템"},"analysis":{"A":"쪼개보기","B":"실험 설계","C":"원인 가설 검증","D":"예측","E":"전후·집단 비교"},"decision":{"A":"확대","B":"수익성 우선","C":"작게 실험 후 결정","D":"보류하고 추가 확인","E":"축소·중단","F":"리스크·규제 우선"}},"viatris-india-quality":{"data":{"A":"내부 운영","B":"고객 행동","C":"기술·시스템","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"수익성 우선","B":"확대","C":"보류하고 추가 확인","D":"작게 실험 후 결정","E":"고객 경험 우선","F":"리스크·규제 우선"}},"nortec-quimica":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"기술·시스템","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"수익성 우선","B":"축소·중단","C":"보류하고 추가 확인","D":"작게 실험 후 결정","E":"리스크·규제 우선","F":"확대"}},"amman-pharma":{"data":{"A":"기술·시스템","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"내부 운영"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"수익성 우선","C":"보류하고 추가 확인","D":"작게 실험 후 결정","E":"축소·중단","F":"리스크·규제 우선"}},"itutorgroup-age":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"예측","C":"원인 가설 검증","D":"전후·집단 비교","E":"실험 설계"},"decision":{"A":"보류하고 추가 확인","B":"리스크·규제 우선","C":"축소·중단","D":"작게 실험 후 결정","E":"확대","F":"고객 경험 우선"}},"tripcom-hybrid":{"data":{"A":"기술·시스템","B":"내부 운영","C":"고객 행동","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"작게 실험 후 결정","B":"보류하고 추가 확인","C":"수익성 우선","D":"축소·중단","E":"고객 경험 우선","F":"확대"}},"pole-emploi-anon-cv":{"data":{"A":"현장·정성","B":"고객 행동","C":"내부 운영","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"축소·중단","C":"보류하고 추가 확인","D":"리스크·규제 우선","E":"고객 경험 우선","F":"수익성 우선"}},"walmart-night-shift":{"data":{"A":"고객 행동","B":"기술·시스템","C":"외부·시장","D":"내부 운영","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"보류하고 추가 확인","B":"축소·중단","C":"작게 실험 후 결정","D":"수익성 우선","E":"고객 경험 우선","F":"리스크·규제 우선"}},"tanzania-promotion":{"data":{"A":"현장·정성","B":"고객 행동","C":"비용·재무","D":"외부·시장","E":"내부 운영"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"리스크·규제 우선","B":"보류하고 추가 확인","C":"축소·중단","D":"수익성 우선","E":"고객 경험 우선","F":"작게 실험 후 결정"}},"india-data-entry-contract":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"예측","C":"원인 가설 검증","D":"전후·집단 비교","E":"실험 설계"},"decision":{"A":"수익성 우선","B":"보류하고 추가 확인","C":"확대","D":"축소·중단","E":"고객 경험 우선","F":"리스크·규제 우선"}},"shahi-exports-training":{"data":{"A":"비용·재무","B":"내부 운영","C":"고객 행동","D":"외부·시장","E":"현장·정성"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"축소·중단","C":"고객 경험 우선","D":"작게 실험 후 결정","E":"보류하고 추가 확인","F":"수익성 우선"}},"us-callback-audit":{"data":{"A":"현장·정성","B":"고객 행동","C":"내부 운영","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"예측","C":"원인 가설 검증","D":"전후·집단 비교","E":"실험 설계"},"decision":{"A":"보류하고 추가 확인","B":"고객 경험 우선","C":"축소·중단","D":"수익성 우선","E":"확대","F":"리스크·규제 우선"}},"realpage-screening":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"기술·시스템","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"축소·중단","C":"고객 경험 우선","D":"작게 실험 후 결정","E":"리스크·규제 우선","F":"수익성 우선"}},"appfolio-screening":{"data":{"A":"내부 운영","B":"고객 행동","C":"외부·시장","D":"비용·재무","E":"기술·시스템"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"보류하고 추가 확인","B":"수익성 우선","C":"고객 경험 우선","D":"작게 실험 후 결정","E":"축소·중단","F":"리스크·규제 우선"}},"rentgrow-screening":{"data":{"A":"내부 운영","B":"현장·정성","C":"외부·시장","D":"비용·재무","E":"고객 행동"},"analysis":{"A":"예측","B":"전후·집단 비교","C":"원인 가설 검증","D":"쪼개보기","E":"실험 설계"},"decision":{"A":"보류하고 추가 확인","B":"리스크·규제 우선","C":"수익성 우선","D":"작게 실험 후 결정","E":"축소·중단","F":"고객 경험 우선"}},"meta-housing-ads":{"data":{"A":"내부 운영","B":"기술·시스템","C":"고객 행동","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"실험 설계","C":"원인 가설 검증","D":"예측","E":"전후·집단 비교"},"decision":{"A":"보류하고 추가 확인","B":"수익성 우선","C":"작게 실험 후 결정","D":"축소·중단","E":"확대","F":"리스크·규제 우선"}},"seattle-move-to-opportunity":{"data":{"A":"비용·재무","B":"현장·정성","C":"내부 운영","D":"외부·시장","E":"고객 행동"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"축소·중단","B":"수익성 우선","C":"작게 실험 후 결정","D":"고객 경험 우선","E":"보류하고 추가 확인","F":"확대"}},"mid-devon-housing":{"data":{"A":"고객 행동","B":"기술·시스템","C":"외부·시장","D":"내부 운영","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"작게 실험 후 결정","B":"고객 경험 우선","C":"보류하고 추가 확인","D":"축소·중단","E":"확대","F":"리스크·규제 우선"}},"york-council-heating":{"data":{"A":"고객 행동","B":"비용·재무","C":"현장·정성","D":"외부·시장","E":"내부 운영"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"작게 실험 후 결정","C":"보류하고 추가 확인","D":"축소·중단","E":"고객 경험 우선","F":"수익성 우선"}},"els-hk-index-mis-selling":{"data":{"A":"고객 행동","B":"비용·재무","C":"내부 운영","D":"외부·시장","E":"현장·정성"},"analysis":{"A":"군집·분류","B":"전후·집단 비교","C":"원인 가설 검증","D":"쪼개보기","E":"실험 설계"},"decision":{"A":"수익성 우선","B":"축소·중단","C":"작게 실험 후 결정","D":"고객 경험 우선","E":"보류하고 추가 확인","F":"리스크·규제 우선"}},"samsung-sec-bonus-shares":{"data":{"A":"고객 행동","B":"내부 운영","C":"외부·시장","D":"현장·정성","E":"비용·재무"},"analysis":{"A":"예측","B":"전후·집단 비교","C":"원인 가설 검증","D":"실험 설계","E":"쪼개보기"},"decision":{"A":"보류하고 추가 확인","B":"고객 경험 우선","C":"리스크·규제 우선","D":"축소·중단","E":"작게 실험 후 결정","F":"확대"}},"kakaobank-score":{"data":{"A":"내부 운영","B":"현장·정성","C":"고객 행동","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"보류하고 추가 확인","C":"축소·중단","D":"작게 실험 후 결정","E":"수익성 우선","F":"리스크·규제 우선"}},"119-er-retransfer":{"data":{"A":"비용·재무","B":"현장·정성","C":"외부·시장","D":"내부 운영","E":"고객 행동"},"analysis":{"A":"전후·집단 비교","B":"쪼개보기","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"보류하고 추가 확인","B":"확대","C":"작게 실험 후 결정","D":"축소·중단","E":"리스크·규제 우선","F":"고객 경험 우선"}},"seoul-hospital-noshow":{"data":{"A":"고객 행동","B":"기술·시스템","C":"외부·시장","D":"현장·정성","E":"내부 운영"},"analysis":{"A":"원인 가설 검증","B":"전후·집단 비교","C":"쪼개보기","D":"예측","E":"실험 설계"},"decision":{"A":"보류하고 추가 확인","B":"수익성 우선","C":"작게 실험 후 결정","D":"축소·중단","E":"확대","F":"고객 경험 우선"}},"samsung-medical-center-falls":{"data":{"A":"내부 운영","B":"현장·정성","C":"고객 행동","D":"외부·시장","E":"기술·시스템"},"analysis":{"A":"쪼개보기","B":"예측","C":"원인 가설 검증","D":"전후·집단 비교","E":"실험 설계"},"decision":{"A":"보류하고 추가 확인","B":"리스크·규제 우선","C":"확대","D":"작게 실험 후 결정","E":"축소·중단","F":"수익성 우선"}},"galaxy-note7-battery":{"data":{"A":"고객 행동","B":"기술·시스템","C":"외부·시장","D":"비용·재무","E":"현장·정성"},"analysis":{"A":"실험 설계","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"쪼개보기"},"decision":{"A":"수익성 우선","B":"보류하고 추가 확인","C":"작게 실험 후 결정","D":"축소·중단","E":"확대","F":"리스크·규제 우선"}},"posco-sinter-ai":{"data":{"A":"현장·정성","B":"고객 행동","C":"내부 운영","D":"외부·시장","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"보류하고 추가 확인","B":"작게 실험 후 결정","C":"확대","D":"리스크·규제 우선","E":"축소·중단","F":"수익성 우선"}},"kb-bank-hiring-gender":{"data":{"A":"기술·시스템","B":"현장·정성","C":"외부·시장","D":"내부 운영","E":"비용·재무"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"보류하고 추가 확인","B":"확대","C":"수익성 우선","D":"작게 실험 후 결정","E":"축소·중단","F":"리스크·규제 우선"}},"fourlink-flex-work":{"data":{"A":"기술·시스템","B":"현장·정성","C":"고객 행동","D":"외부·시장","E":"내부 운영"},"analysis":{"A":"쪼개보기","B":"전후·집단 비교","C":"원인 가설 검증","D":"예측","E":"실험 설계"},"decision":{"A":"확대","B":"작게 실험 후 결정","C":"보류하고 추가 확인","D":"고객 경험 우선","E":"수익성 우선","F":"축소·중단"}}};
const PROBLEM_ORDER = Object.keys(SHAPES);
const PROBLEM_INDEX = Object.fromEntries(PROBLEM_ORDER.map((id, i) => [id, i + 1]));
const QUESTION_ORDER = ['data', 'analysis', 'decision'];
const SESSION_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BODY = 8192;
const MAX_REASON = 200;
const MAX_REASON_SCORE = 4;
const MAX_PROBLEM_SCORE = 30;
const RATE_LIMIT_PER_MINUTE = 30;
const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 500;

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowed =
    ALLOWED_ORIGINS.includes(origin) || LOCAL_ORIGIN_RE.test(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Key, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function originAllowed(origin) {
  if (!origin) return true; // Origin 없는 요청(curl 등)은 허용. 관리자 API는 키로, 회원 API는 토큰으로 막는다.
  return ALLOWED_ORIGINS.includes(origin) || LOCAL_ORIGIN_RE.test(origin);
}

function json(body, status, request, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...corsHeaders(request),
      ...extra,
    },
  });
}

function fail(code, message, status, request) {
  return json({ ok: false, error: code, message }, status, request);
}

function normalizeText(value, { max = 500, keepNewlines = false } = {}) {
  let text = String(value == null ? '' : value).normalize('NFC');
  text = text.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g, '');
  if (keepNewlines) {
    text = text.replace(/\r\n?/g, '\n');
    text = text.replace(/[^\P{C}\n]/gu, '');
    text = text.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n');
  } else {
    text = text.replace(/\s+/g, ' ');
    text = text.replace(/[^\P{C}]/gu, '');
  }
  text = text.trim();
  return [...text].slice(0, max).join('');
}

async function sha256Hex(value) {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function invertedStamp(ms) {
  return String(9999999999999 - ms).padStart(13, '0');
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let diff = 0;
  for (let i = 0; i < ea.length; i += 1) diff |= ea[i] ^ eb[i];
  return diff === 0;
}

function isAdmin(request, env) {
  const key = request.headers.get('X-Admin-Key') || '';
  return Boolean(env.ADMIN_KEY) && safeEqual(key, env.ADMIN_KEY);
}


/**
 * Authorization: Bearer <Supabase access token> 이 있으면 Supabase /auth/v1/user 로 검증한다.
 * 반환: null(토큰 없음) · { invalid: true }(토큰 무효) · { id }(검증된 회원)
 */
async function readUser(request) {
  const header = request.headers.get('Authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: 'GET',
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${match[1]}` },
      cache: 'no-store',
    });
    if (!res.ok) return { invalid: true };
    const user = await res.json();
    return user && typeof user.id === 'string' && user.id ? { id: user.id } : { invalid: true };
  } catch (err) {
    return { invalid: true };
  }
}

function clampInt(value, min, max) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return null;
  if (n < min || n > max) return null;
  return n;
}

function sanitizeCompleted(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const pid of Object.keys(raw)) {
    if (!SHAPES[pid]) continue;
    const item = raw[pid];
    if (!item || typeof item !== 'object') continue;
    const best = clampInt(item.best, 0, MAX_PROBLEM_SCORE);
    const last = clampInt(item.last, 0, MAX_PROBLEM_SCORE);
    if (best == null || last == null) continue;
    const attempts = clampInt(item.attempts == null ? 1 : item.attempts, 1, 500) || 1;
    out[pid] = { best: Math.max(best, last), last, attempts, updatedAt: new Date().toISOString() };
  }
  return out;
}

async function readProgress(env, uid) {
  const value = await env.QUIZ.get(`p:${uid}`, 'json');
  if (!value || typeof value !== 'object' || typeof value.completed !== 'object') {
    return { completed: {}, updated_at: null, is_test: false };
  }
  return { completed: value.completed || {}, updated_at: value.updated_at || null, is_test: Boolean(value.is_test) };
}

async function writeProgress(env, uid, progress) {
  await env.QUIZ.put(`p:${uid}`, JSON.stringify(progress));
}

function recordFromKey(value) {
  if (!value || typeof value !== 'object' || typeof value.session_id !== 'string') return null;
  return value;
}

async function listResponses(env, { limit, cursor, problemId }) {
  const listed = await env.QUIZ.list({ prefix: 'r:', limit, cursor: cursor || undefined });
  const rows = await Promise.all(
    listed.keys.map(async (key) => {
      const value = await env.QUIZ.get(key.name, 'json');
      const record = recordFromKey(value);
      if (!record) return null;
      return { key: key.name, ...record };
    }),
  );
  let responses = rows.filter(Boolean);
  if (problemId) responses = responses.filter((r) => r.problem_id === problemId);
  return {
    responses,
    cursor: listed.list_complete ? null : listed.cursor || null,
    list_complete: Boolean(listed.list_complete),
  };
}

async function rateLimit(request, env) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const ipHash = (await sha256Hex(ip + '|ddlelab-quiz')).slice(0, 24);
  const minute = Math.floor(Date.now() / 60000);
  const rateKey = `rl:${ipHash}:${minute}`;
  const count = Number((await env.QUIZ.get(rateKey)) || 0);
  if (count >= RATE_LIMIT_PER_MINUTE) return false;
  await env.QUIZ.put(rateKey, String(count + 1), { expirationTtl: 120 });
  return true;
}

async function handlePost(request, env) {
  const origin = request.headers.get('Origin');
  if (origin && !originAllowed(origin)) {
    return fail('origin', '허용되지 않은 요청입니다.', 403, request);
  }

  let payload;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return fail('too_large', '요청이 너무 큽니다.', 413, request);
    payload = JSON.parse(text);
  } catch {
    return fail('bad_json', '요청 형식을 읽을 수 없습니다.', 400, request);
  }
  if (!payload || typeof payload !== 'object') {
    return fail('bad_json', '요청 형식을 읽을 수 없습니다.', 400, request);
  }

  // 허니팟: 봇이 채우는 숨김 필드. 값이 있으면 저장하지 않고 성공한 것처럼 응답한다.
  if (payload.website != null && String(payload.website).trim() !== '') {
    return json({ ok: true, skipped: true }, 201, request);
  }

  const user = await readUser(request);
  if (user && user.invalid) {
    return fail('unauthorized', '로그인 인증이 만료됐습니다. 다시 로그인해 주세요.', 401, request);
  }

  if (!(await rateLimit(request, env))) {
    return fail('too_many', '요청이 너무 잦습니다. 잠시 뒤 다시 시도해 주세요.', 429, request);
  }

  const sessionId = String(payload.session_id || '').trim();
  if (!SESSION_RE.test(sessionId)) {
    return fail('session', '세션 값이 올바르지 않습니다.', 400, request);
  }

  const problemId = String(payload.problem_id || '').trim();
  const shape = SHAPES[problemId];
  if (!shape) return fail('problem', '문제 값이 올바르지 않습니다.', 400, request);

  const rawAnswers = Array.isArray(payload.answers) ? payload.answers : null;
  if (!rawAnswers || rawAnswers.length !== 3) {
    return fail('answers', '답안 3개가 필요합니다.', 400, request);
  }

  const answers = [];
  for (let i = 0; i < QUESTION_ORDER.length; i += 1) {
    const qid = QUESTION_ORDER[i];
    const item = rawAnswers[i];
    if (!item || typeof item !== 'object' || item.q !== qid) {
      return fail('answers', '답안 형식이 올바르지 않습니다.', 400, request);
    }
    const choice = String(item.choice || '').trim().toUpperCase();
    const allowedLetters = shape[qid];
    if (!/^[A-F]$/.test(choice) || choice.charCodeAt(0) - 65 >= allowedLetters) {
      return fail('choice', '선택지 값이 올바르지 않습니다.', 400, request);
    }
    const reason = normalizeText(item.reason, { max: MAX_REASON });
    if (!reason) return fail('reason', '한 줄 이유를 입력해 주세요.', 400, request);
    const reasonScore = clampInt(item.reason_score == null ? 0 : item.reason_score, 0, MAX_REASON_SCORE);
    if (reasonScore == null) return fail('score', '이유 점수 값이 올바르지 않습니다.', 400, request);
    const letterScore = SCORES[problemId][qid][choice];
    if (typeof letterScore !== 'number') {
      return fail('choice', '선택지 값이 올바르지 않습니다.', 400, request);
    }
    const type = (TYPES[problemId] && TYPES[problemId][qid] && TYPES[problemId][qid][choice]) || '';
    answers.push({
      q: qid,
      choice,
      type,
      choice_score: letterScore,
      reason_score: reasonScore,
      score: letterScore + reasonScore,
      reason,
    });
  }

  const score = answers.reduce((sum, a) => sum + a.score, 0);
  if (score > MAX_PROBLEM_SCORE) {
    return fail('score', '점수 합이 올바르지 않습니다.', 400, request);
  }

  const clientAt = typeof payload.client_at === 'string' ? payload.client_at.slice(0, 40) : null;
  const createdAt = new Date();
  const now = createdAt.getTime();
  const id = crypto.randomUUID();
  const isTest = payload.is_test === true || answers.some((a) => a.reason.includes('[자동검증]'));
  const record = {
    id,
    session_id: sessionId,
    problem_id: problemId,
    problem_index: PROBLEM_INDEX[problemId] || 0,
    answers,
    score,
    max_score: MAX_PROBLEM_SCORE,
    member: Boolean(user && user.id),
    member_id: user && user.id ? user.id : null,
    created_at: createdAt.toISOString(),
    client_at: clientAt,
    is_test: isTest,
  };
  const key = `r:${invertedStamp(now)}:${id}`;
  await env.QUIZ.put(key, JSON.stringify(record));

  let completed = null;
  if (user && user.id) {
    const progress = await readProgress(env, user.id);
    const prev = progress.completed[problemId] || { best: 0, last: 0, attempts: 0 };
    progress.completed[problemId] = {
      best: Math.max(Number(prev.best) || 0, score),
      last: score,
      attempts: (Number(prev.attempts) || 0) + 1,
      updatedAt: record.created_at,
    };
    progress.is_test = Boolean(progress.is_test || isTest);
    progress.updated_at = record.created_at;
    await writeProgress(env, user.id, progress);
    completed = progress.completed;
  }

  return json({ ok: true, id, key, score, max_score: MAX_PROBLEM_SCORE, created_at: record.created_at, completed }, 201, request);
}

async function handleProgressGet(request, env) {
  const origin = request.headers.get('Origin');
  if (origin && !originAllowed(origin)) return fail('origin', '허용되지 않은 요청입니다.', 403, request);
  const user = await readUser(request);
  if (!user) return fail('unauthorized', '로그인이 필요합니다.', 401, request);
  if (user.invalid) return fail('unauthorized', '로그인 인증이 만료됐습니다. 다시 로그인해 주세요.', 401, request);
  const progress = await readProgress(env, user.id);
  return json({ ok: true, completed: progress.completed, updated_at: progress.updated_at }, 200, request);
}

async function handleProgressMerge(request, env) {
  const origin = request.headers.get('Origin');
  if (origin && !originAllowed(origin)) return fail('origin', '허용되지 않은 요청입니다.', 403, request);
  const user = await readUser(request);
  if (!user) return fail('unauthorized', '로그인이 필요합니다.', 401, request);
  if (user.invalid) return fail('unauthorized', '로그인 인증이 만료됐습니다. 다시 로그인해 주세요.', 401, request);
  if (!(await rateLimit(request, env))) {
    return fail('too_many', '요청이 너무 잦습니다. 잠시 뒤 다시 시도해 주세요.', 429, request);
  }
  let payload;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return fail('too_large', '요청이 너무 큽니다.', 413, request);
    payload = JSON.parse(text);
  } catch {
    return fail('bad_json', '요청 형식을 읽을 수 없습니다.', 400, request);
  }
  const incoming = sanitizeCompleted(payload && payload.completed);
  const progress = await readProgress(env, user.id);
  const now = new Date().toISOString();
  for (const pid of Object.keys(incoming)) {
    const prev = progress.completed[pid];
    const item = incoming[pid];
    if (!prev) {
      progress.completed[pid] = { ...item, updatedAt: now };
    } else {
      progress.completed[pid] = {
        best: Math.max(Number(prev.best) || 0, item.best),
        last: Number(prev.last) || 0,
        attempts: (Number(prev.attempts) || 0) + 1,
        updatedAt: now,
      };
    }
  }
  if (payload && payload.is_test === true) progress.is_test = true;
  progress.updated_at = now;
  await writeProgress(env, user.id, progress);
  return json({ ok: true, completed: progress.completed }, 200, request);
}

async function handleList(request, env, url) {
  if (!isAdmin(request, env)) return fail('unauthorized', '관리자 키가 필요합니다.', 401, request);
  const rawLimit = Number(url.searchParams.get('limit'));
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.max(1, Math.floor(rawLimit)), MAX_LIMIT) : DEFAULT_LIMIT;
  const problemId = url.searchParams.get('problem_id') || '';
  if (problemId && !SHAPES[problemId]) {
    return fail('problem', '문제 값이 올바르지 않습니다.', 400, request);
  }
  const cursor = url.searchParams.get('cursor') || '';
  const listed = await listResponses(env, { limit, cursor: cursor || null, problemId: problemId || null });
  return json({ ok: true, count: listed.responses.length, responses: listed.responses, cursor: listed.cursor, list_complete: listed.list_complete }, 200, request);
}

async function handleDelete(request, env, url) {
  if (!isAdmin(request, env)) return fail('unauthorized', '관리자 키가 필요합니다.', 401, request);
  const testMode = url.searchParams.get('test');
  if (testMode === '1') {
    let deleted = 0;
    let deletedProgress = 0;
    let cursor = null;
    for (let page = 0; page < 10; page += 1) {
      const listed = await env.QUIZ.list({ prefix: 'r:', limit: 500, cursor: cursor || undefined });
      const values = await Promise.all(
        listed.keys.map(async (key) => ({ key: key.name, value: await env.QUIZ.get(key.name, 'json') })),
      );
      const targets = values.filter(({ value }) => value && value.is_test === true);
      await Promise.all(targets.map(({ key }) => env.QUIZ.delete(key)));
      deleted += targets.length;
      if (listed.list_complete || !listed.cursor) break;
      cursor = listed.cursor;
    }
    let pcursor = null;
    for (let page = 0; page < 10; page += 1) {
      const listed = await env.QUIZ.list({ prefix: 'p:', limit: 500, cursor: pcursor || undefined });
      const values = await Promise.all(
        listed.keys.map(async (key) => ({ key: key.name, value: await env.QUIZ.get(key.name, 'json') })),
      );
      const targets = values.filter(({ value }) => value && value.is_test === true);
      await Promise.all(targets.map(({ key }) => env.QUIZ.delete(key)));
      deletedProgress += targets.length;
      if (listed.list_complete || !listed.cursor) break;
      pcursor = listed.cursor;
    }
    return json({ ok: true, deleted, deleted_progress: deletedProgress }, 200, request);
  }
  const id = (url.searchParams.get('id') || '').trim();
  if (!/^r:\d{13}:[0-9a-f-]{36}$/i.test(id)) {
    return fail('id', '삭제할 기록 값이 올바르지 않습니다.', 400, request);
  }
  await env.QUIZ.delete(id);
  return json({ ok: true, deleted: id }, 200, request);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }
    if (url.pathname === '/health' && request.method === 'GET') {
      return json({ ok: true, service: 'ddlelab-quiz', total: PROBLEM_ORDER.length, time: new Date().toISOString() }, 200, request);
    }
    if (url.pathname === '/quiz/responses') {
      if (request.method === 'POST') return handlePost(request, env);
      if (request.method === 'GET') return handleList(request, env, url);
      if (request.method === 'DELETE') return handleDelete(request, env, url);
      return fail('method', '허용되지 않은 메서드입니다.', 405, request);
    }
    if (url.pathname === '/quiz/progress') {
      if (request.method === 'GET') return handleProgressGet(request, env);
      return fail('method', '허용되지 않은 메서드입니다.', 405, request);
    }
    if (url.pathname === '/quiz/progress/merge') {
      if (request.method === 'POST') return handleProgressMerge(request, env);
      return fail('method', '허용되지 않은 메서드입니다.', 405, request);
    }
    return fail('not_found', '없는 경로입니다.', 404, request);
  },
};
