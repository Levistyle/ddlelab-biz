/* =========================================================
   뜰랩 비즈 · 데이터 분석 포트폴리오 즉시 진단 (현직자 관점)
   · 붙여넣은 본문 / PDF / 링크를 한 번 제출하면 바로 결과
   · 페이지(구간)·문장 단위 근거, Before → After 고친 문장, 면접 압박 질문
   · 모든 분석은 브라우저 안에서만 실행합니다. 서버 전송·저장 없음.
   · 진단 점수는 글자로 확인할 수 있는 범위만 반영한 참고값입니다.
   ========================================================= */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") {
    window.DD_PD_ENGINE = api;
    if (typeof document !== "undefined") api.mount();
  }
})(this, function () {
  "use strict";

  /* ---------------------------------------------------------
     1. 기준 · 정규식
     --------------------------------------------------------- */
  /* ---------------------------------------------------------
     현직 데이터 분석가·채용 실무자 관점 기준
     --------------------------------------------------------- */
  var CRITERIA = [
    { no: 1, name: "지원 직무·산업과의 연관성", short: "직무 연관성",
      lens: "현직자는 첫 장에서 ‘이 사람이 우리 팀 일을 바로 할 수 있나’를 봅니다. 데이터 선택 이유와 산업 맥락이 없으면 튜토리얼 과제물로 읽힙니다." },
    { no: 2, name: "문제 정의의 명확성", short: "문제 정의",
      lens: "현직자는 ‘누가, 어떤 회의에서, 무엇을 정하는 분석인가’를 찾습니다. 결정과 KPI에 붙지 않은 문제 정의는 ‘그래서 뭐?’로 끝납니다." },
    { no: 3, name: "지표와 판단 기준의 타당성", short: "지표·기준",
      lens: "현직자는 숫자를 보기 전에 정의(분자·분모·제외), 기간, 비교 기준(전월·전년·업종 평균·대조군)을 확인합니다. 기준 없는 수치는 주장에 끌려다닙니다." },
    { no: 4, name: "분석 과정의 논리성", short: "분석 논리",
      lens: "현직자는 문제 → 가설 → 검증 → 결론이 이어지는지, 데이터 출처와 전처리 기준이 재현 가능한지 봅니다." },
    { no: 5, name: "결과 해석의 깊이", short: "결과 해석",
      lens: "현직자는 사실과 추론, 상관과 인과를 구분했는지 봅니다. 확인되지 않은 원인을 단정하면 면접에서 가장 먼저 반격당합니다." },
    { no: 6, name: "비즈니스 실행 제안", short: "실행 제안",
      lens: "현직자는 ‘내일 출근하면 무엇을 할지’가 보이는 제안을 찾습니다. 대상·시점·실행·확인 지표와 비즈니스 임팩트가 숫자로 이어져야 실행입니다." },
    { no: 7, name: "프로젝트 요약과 핵심 메시지", short: "요약·메시지",
      lens: "현직자는 3~5분 안에 훑습니다. 첫 장 요약과 결론형 장표 제목이 없으면 뒤의 분석은 읽히지 않습니다." },
    { no: 8, name: "본인 기여도와 역량 증명", short: "본인 기여",
      lens: "현직자는 툴 목록이 아니라 본인이 내린 결정(제외 기준·지표 정의·가설·해석)을 봅니다. 팀 성과만 보이면 평가할 근거가 없습니다." },
    { no: 9, name: "문서의 가독성과 시각적 전달력", short: "가독성",
      lens: "현직자는 제목만 읽어도 결론이 보이는지, 차트가 메시지를 뒷받침하는 근거인지 봅니다. 화려함은 점수가 아닙니다." },
    { no: 10, name: "면접 활용 가능성", short: "면접 활용",
      lens: "현직 면접관은 문서 안에 선택 이유·한계·가정·검증 근거가 있는지 봅니다. 문서에 없는 답은 말로 메워야 하고, 그 순간 신뢰가 깎입니다." }
  ];

  var RE = {
    num: /(\d[\d,.]*\s*(?:%|％|퍼센트|%p|p\b|pt|건|명|개|원|만\s*원|억|천\s*원|배|위|점|일|주|개월|년|시간|회|분기))|(\d[\d,]{2,})/,
    pct: /(\d[\d,.]*\s*(?:%|％|퍼센트|%p))/,
    base: /(대비|비교|중위|평균|전월|전년|동월|동기|전주|전일|상위\s*\d|하위\s*\d|업계\s*평균|업종\s*평균|경쟁사|벤치마크|목표치|예상치|직전|지난해|작년|평년|격차|보다\s*\d)/,
    control: /(대조군|통제군|비교군|대조\s*집단|비교\s*집단|베이스라인|baseline|홀드아웃|holdout|무작위\s*배정|무작위\s*할당)/i,
    prePost: /(도입\s*전|적용\s*전|개선\s*전|실행\s*전|전후|이전\s*대비|이후\s*대비|직전\s*대비|직후|전\s*대비|후\s*대비)/,
    period: /(20\d\d|20\d\d년|\d{1,2}\s*월|\d+\s*(?:개월|주|일|시간|분기|년|개년)|최근\s*\d+|지난\s*\d+|당월|이번\s*달|지난\s*달|상반기|하반기|분기별|월별|주별|일별)/,
    volume: /(\d[\d,]*\s*(?:건|명|행|개|개사|개점|회|세션|주문|계정|가구|리뷰|고객))/,
    metricDef: /(정의|계산식|산식|분자|분모|집계\s*기준|측정\s*기준|계산\s*방법|÷|나누)/,
    rate: /(율|률|비율|점유|전환|재구매|유지|이탈)/,
    why: /(왜|이유|근거|택한|선정한|고른|판단했|정한\s*이유|기준으로\s*삼|선택한\s*이유)/,
    cause: /(원인|때문|영향|요인|가설|배경|추정|비롯|기인|가능성)/,
    infer: /(추정|가설|확인\s*필요|가능성|로\s*보|것으로\s*보|검증이\s*필요|단정할\s*수|상관)/,
    inferWord: /(추정|가설|확인\s*필요|확인이?\s*필요|가능성|것으로\s*보|검증이?\s*필요|단정할\s*수|상관관계|상관이며|상관으로|인과로\s*보려면|가정|전제)/,
    impact: /(공헌이익|영업이익|이익|마진|비용|절감|전환율|재구매율|재구매|유지율|리텐션|객단가|ROAS|ROI|CAC|LTV|재방문|이탈률|클릭률|CTR|CVR|구매\s*빈도|구매\s*전환|매출액|단축|절감액|매출\s*증가|매출\s*감소|매출\s*기여)/i,
    action: /(실행|적용|도입|전환|발송|캠페인|프로모션|개선안|제안|액션|우선순위|실험|테스트|운영안|리뉴얼|기획|배포|운영|개편|전개)/,
    actionProp: /(우선순위|제안|실행|도입|전환|발송|캠페인|프로모션|개선안|개편|리뉴얼|적용|운영|실험|테스트|배포|기획|액션|시행|권고)/,
    actionVerb: /(합니다|한다|하겠습니다|할\s*것입니다|할\s*예정|예정입니다|계획입니다|제안합니다|제안한다|필요합니다|필요하다|권장합니다|권장한다|고려해야|적용합니다|적용한다|진행합니다|진행한다|운영합니다|운영한다|발송합니다|발송한다|제공합니다|제공한다|시행합니다|시행한다|목표로\s*합니다|줄입니다|높입니다|낮춥니다)/,
    proposalBlock: /(때문|원인|배경|정의|사용\s*데이터|제외했|분석했습니다|발생|나타났|확인했|돕습니다|사용했습니다|수집했습니다|추출했습니다|제외했습니다)/,
    target: /(고객|회원|사용자|구매자|방문자|타깃|대상|세그먼트|층|집단|상권|점포|매장|구독자|팔로워|상품군|고객군)/,
    timing: /(이번\s*(?:달|주|분기)|다음\s*(?:달|주|분기)|즉시|당월|내일|익일|\d+\s*(?:일|주|개월)\s*(?:내|뒤|후|안))|(상반기|하반기)|(첫째\s*주|둘째\s*주|셋째\s*주|첫날|다음\s*날)/,
    kpi: /(재구매율|재방문율|재구매\s*간격|전환율|유지율|리텐션|객단가|구매\s*빈도|ROAS|ROI|CAC|LTV|공헌이익|영업이익|클릭률|CTR|CVR|이탈률|조회수|목표\s*수치|성과\s*지표|KPI|재구매|매출\s*비중|구매\s*전환)/i,
    limit: /(한계|보완|다음\s*단계|추가\s*분석|향후|가정|전제|통제하지|통제\s*못|아쉬운\s*점|제약|한계점|교란|편향|계절성|외부\s*요인|일반화|대표성)/,
    contrib: /(내가|제가|본인이|직접\s*(?:정의|설계|작성|구축|분석|계산|추출|만들|정리|판단|맡)|담당|수행|결정했|결정한|설계했|정의했|정의한|제안했|확정|작성했|구축했|만들었|판단했|선택했|맡아|주도|맡았|직접\s*세|세웠)/,
    tool: /(sql|python|파이썬|엑셀|excel|tableau|태블로|power\s*bi|pandas|numpy|scikit|sklearn|spss|sas|looker|ga4|구글\s*애널리틱스|빅쿼리|bigquery|kaggle|캐글|r\s*studio)/i,
    toolPurpose: /(추출|집계|전처리|정의|계산|구축|작성|처리|분석|시각화|확인|불러|내려|쿼리|모델링|학습|파이프라인|자동화|함수|코드|스크립트|제외|결합|조인|집계했|분석했|계산했|정리했)/,
    vague: /(다양한|여러\s*가지|많은|상당한|좋은|긍정적|부정적|효과적|효율적|강화|활성화|노력|최선|중요하|필요하|것으로\s*보인다|라고\s*할\s*수\s*있|의미가\s*있|큰\s*도움이|성장할\s*수|유의미)/,
    feeling: /(느꼈|느낀|배웠|배운|깨달았다|성장했|뿌듯|아쉬웠|아쉽|재미있|흥미|좋았|즐거|힘들었|감사했|감사합니다|보람)/,
    chart: /(차트|그래프|도표|시각화|막대|선\s*그래프|히트맵|산점도|파이\s*차트|워드클라우드)/,
    problem: /(문제|과제|질문|의사결정|판단|검증|가설|목적|배경|해결하려|궁금했|알고\s*싶|정하기\s*위해|판단하기\s*위해)/,
    question: /(\?\s*$)|(인가\s*[?？]?\s*$)|(는가\s*[?？]?\s*$)|(일까\s*[?？]?\s*$)/,
    summary: /(요약|한\s*줄|핵심|결론|takeaway|summary|TL;DR|한눈에)/i,
    jobMatch: /(지원|채용|직무|포지션|공고|역량|회사|산업|업계|현업|실무|조직)/,
    team: /(팀|협업|프로젝트|공모전|부트캠프|스터디)/,
    seq: /(먼저|다음으로|이후|마지막으로|1차|2차|3차|1순위|2순위|3순위|단계|그다음)/,
    prep: /(제외|정제|전처리|결측|이상치|중복|코호트|표본|모집단|필터)/,
    datasrc: /(공공데이터|공공\s*데이터|포털|자사몰|자사\s*몰|주문\s*로그|결제\s*로그|방문\s*로그|앱\s*로그|로그\s*\d|리뷰|설문|API|크롤링|스크래핑|다운로드|제공받|제공한|출처|데이터셋|CSV|엑셀\s*파일|DB|테이블)/i,
    tutorial: /(타이타닉|titanic|붓꽃|iris\s*(?:dataset|data|csv|분류|예측)|아이리스\s*(?:데이터|분류|예측)|와인\s*(?:데이터|분류|예측)|wine\s*(?:dataset|quality)|당뇨\s*(?:예측|분류|데이터셋)|diabetes\s*(?:dataset|predict)|보스턴\s*집값|boston\s*housing|캘리포니아\s*집값|mnist|손글씨\s*분류|imdb\s*(?:리뷰|데이터)|telco\s*(?:고객|이탈))/i,
    modelMetric: /(정확도|accuracy|auc|roc|f1|정밀도|precision|재현율|recall|rmse|mae|r2|r\^2)/i,
    modelGuard: /(베이스라인|기준\s*모델|다수\s*클래스|랜덤|무작위\s*추측|교차\s*검증|k-?fold|과적합|불균형|정밀도|재현율|precision|recall|confusion|오분류|임계값|threshold)/i,
    corrWord: /(상관|상관관계|상관계수)/,
    corrClaim: /(영향을?\s*(?:준|미친|미치|끼친|끼치)|원인|때문|이므로|이기\s*때문|높아|낮아|비례|반비례|양의\s*상관|음의\s*상관|커질수록|작아질수록)/,
    corrGuard: /(상관관계이며|상관이며|상관관계로|상관일\s*뿐|인과로\s*보려면|인과가\s*아니|인과로\s*단정|확인\s*필요|가설|검증이\s*필요|단정할\s*수|다만)/,
    statWord: /(유의미하게|유의하게|통계적으로\s*유의|유의미한\s*차이|유의한\s*차이)/,
    statGuard: /(p\s*값|p-?value|유의수준|검정|t-?test|t\s*검정|카이|anova|회귀|신뢰구간|표본\s*수|검정력)/i,
    boiler: /(인사이트를?\s*(?:도출|얻)|의미\s*있는\s*결과|다양한\s*분석을?\s*통해|시사점을?\s*(?:도출|제시)|추가\s*분석이?\s*필요|깊이\s*있는\s*분석을?\s*통해|분석\s*역량을?\s*성장)/,
    decision: /(의사결정|정하기\s*위해|정하려|판단하기\s*위해|판단하려|결정을?\s*돕|결정에\s*쓰|우선순위를?\s*정|무엇을\s*정하는|무엇을\s*정할|정해야\s*하는)/,
    timingDecision: /(매주|매월|매달|분기|월간|주간|회의|보고서|리포트|캠페인|예산)/,
    impactWord: /(공헌이익|영업이익|이익|마진|비용|절감|전환율|재구매율|재구매|유지율|리텐션|객단가|ROAS|ROI|CAC|LTV|재방문|이탈률|클릭률|CTR|CVR|구매\s*전환|매출액|단축|매출\s*증가|매출\s*감소|매출\s*기여)/i,
    alt: /(반대\s*해석|대안|다른\s*설명|교란|통제하지|통제\s*변수|외부\s*요인|계절성|역인과|역방향|가정|전제|다른\s*가능성)/,
    priority: /(우선순위|1순위|2순위|3순위|단계별|이번\s*달|다음\s*달|먼저\s*실행|우선\s*적용|첫째\s*주|둘째\s*주)/,
    feasible: /(예산|인력|리소스|제약|비용\s*한도|권한|파일럿|우선\s*적용|소규모|절반|한도|시간\s*내)/,
    nextStep: /(다음\s*단계|후속|향후|재검증|재분석|이어서|추가로\s*확인|확인하겠|진행하겠|검증하겠|분석하겠)/,
    verify: /(검증|확인\s*필요|확인이?\s*필요|실험|재측정|재검증|확인할\s*데이터|데이터가?\s*더|확인하겠|검정|표본\s*크기|검정력)/,
    interview: /(예상\s*질문|면접|질문에\s*답)/,
    meaning: /(의미|시사점|해석|판단|근거|원인|추정|가능성|가설)/,
    domain: /(이커머스|커머스|유통|금융|은행|카드|보험|공공|정부|상권|배달|외식|식당|카페|헬스케어|병원|의료|콘텐츠|플랫폼|앱|웹|서비스|제조|물류|교육|구독|광고|마케팅|SaaS|쇼핑몰|자사몰|주문\s*로그|리뷰)/i,
    titleNoun: /(분석|현황|결과|개요|데이터|전처리|모델링|시각화|리포트|보고서|요약|결론|제안|인사이트|배경|목적|방법|프로세스|성과|매출|고객|리뷰|재구매|전환|광고|상권|프로모션|대시보드|지표|기획|전략|문제|정의|탐색|eda|EDA)\s*$/,
    titleVerb: /(다\.|했다|한다|입니다|습니다|였다|된다|늘었|줄었|낮다|높다|확인|나타났|보였다|정했다|맡았다|없다|발송|목표)/
  };

  function reset(re) { return new RegExp(re.source, re.flags.replace(/g/g, "")); }
  function has(re, t) { return reset(re).test(t); }
  function count(re, t, cap) {
    var m = String(t).match(new RegExp(re.source, "g" + (re.ignoreCase ? "i" : "")));
    var n = m ? m.length : 0;
    return cap && n > cap ? cap : n;
  }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function stripEnd(s) { return String(s).replace(/[\s.。·…]+$/, ""); }
  function short(s, n) { s = String(s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) + "…" : s; }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* ---------------------------------------------------------
     문서 쪼개기: 페이지 · 구간 · 문장
     --------------------------------------------------------- */
  function splitPages(text) {
    var t = String(text).replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ");
    var pages = t.split(/\f/);
    if (pages.length > 1) return pages;
    var byMarker = t.split(/\n(?=\s*(?:-{3,}|={3,}|_{3,})\s*$|\s*\[?\s*(?:p|page|슬라이드|slide)\s*\.?\s*\d{1,3}\s*\]?\s*[:\-)]?)/im);
    if (byMarker.length >= 3) return byMarker;
    return [t];
  }

  function splitSentences(text) {
    var out = [];
    String(text).split(/\n+/).forEach(function (line) {
      var l = line.replace(/\s+/g, " ").trim();
      if (!l) return;
      /* 18.9%, 74.2% 같은 소수점이 문장을 자르지 않도록 잠시 보호합니다. */
      var safe = l.replace(/(\d)\.(\d)/g, "$1\u0001$2");
      var m = safe.match(/[^.!?。]+[.!?。](?=\s|$)|[^.!?。]+$/g) || [safe];
      m.forEach(function (s) {
        s = s.replace(/\u0001/g, ".").replace(/^[\-–•·▪◦ㅇ●▶■◆※\*\s]+/, "").trim();
        if (s.length >= 6) out.push(s);
      });
    });
    return out;
  }

  function makeBlocks(pages) {
    var blocks = [];
    var multiPage = pages.length > 1;
    pages.forEach(function (ptext, pi) {
      var paras = String(ptext).split(/\n{2,}/);
      if (paras.length < 2) {
        var lines = String(ptext).split(/\n/);
        paras = [];
        var buf = [];
        lines.forEach(function (ln) {
          var l = ln.trim();
          if (!l) return;
          if (/^[#■▶●◆◦▪ㅇ\-–*\d]{1,3}[.)\s]/.test(l) || l.length <= 34) {
            if (buf.length) { paras.push(buf.join("\n")); buf = []; }
            paras.push(l);
          } else {
            buf.push(l);
            if (buf.join(" ").length > 380) { paras.push(buf.join("\n")); buf = []; }
          }
        });
        if (buf.length) paras.push(buf.join("\n"));
      }
      paras.forEach(function (p) {
        var txt = p.replace(/[ \t]+/g, " ").trim();
        if (!txt || txt.length < 12) return;
        var sents = splitSentences(txt);
        if (!sents.length) return;
        var chunks = [];
        if (sents.length > 8) {
          for (var i = 0; i < sents.length; i += 6) chunks.push(sents.slice(i, i + 6));
        } else {
          chunks.push(sents);
        }
        var head = String(p).split("\n")[0].replace(/^[#■▶●◆◦▪ㅇ\-–*\d.)\s]+/, "").trim();
        var label = head && head.length <= 44 && !/[.!?。]$/.test(head) ? head : "";
        chunks.forEach(function (ch) {
          var first = ch[0] || "";
          blocks.push({
            index: blocks.length,
            page: multiPage ? pi + 1 : 0,
            title: label || short(first, 26),
            hasHeading: !!label,
            text: ch.join(" "),
            sentences: ch
          });
        });
      });
    });
    return mergeHeadings(blocks);
  }

  /* 제목만 있는 줄은 다음 구간의 제목으로 붙입니다(내용이 숫자를 포함한 줄은 그대로 둠). */
  function mergeHeadings(blocks) {
    var out = [];
    var pending = null;
    blocks.forEach(function (b) {
      var headingLike = b.sentences.length === 1 && b.text.length <= 46 && !/[.!?。%\d]/.test(b.text) &&
        !/(다|음|함|됨|였|했|니다|었다|된다|한다)$/.test(b.text) && !RE.titleVerb.test(b.text);
      if (headingLike) {
        pending = b;
        return;
      }
      if (pending) { b.title = pending.text; b.hasHeading = true; pending = null; }
      out.push(b);
    });
    if (pending) out.push(pending);
    out.forEach(function (b, i) { b.index = i; });
    return out;
  }

  function statsOf(blocks, sentences) {
    var lens = sentences.map(function (s) { return s.s.length; });
    var sum = lens.reduce(function (a, b) { return a + b; }, 0);
    var long = lens.filter(function (n) { return n > 110; }).length;
    var withNum = sentences.filter(function (s) { return has(RE.num, s.s); }).length;
    return {
      chars: blocks.reduce(function (a, b) { return a + b.text.length; }, 0),
      blocks: blocks.length,
      sentences: sentences.length,
      avgLen: sentences.length ? Math.round(sum / sentences.length) : 0,
      longSentences: long,
      withNum: withNum,
      numRatio: sentences.length ? withNum / sentences.length : 0
    };
  }

  /* ---------------------------------------------------------
     점수: 현직자 관점 체크 신호 + 지적 벌점
     --------------------------------------------------------- */
  function gradeOf(total) {
    if (total >= 90) return { band: "90~100점", label: "현직자 눈에도 결론과 근거가 바로 잡히는 수준", short: "최상위" };
    if (total >= 80) return { band: "80~89점", label: "강점이 분명하지만 비교 기준·한계 보완이 필요한 수준", short: "강점 분명" };
    if (total >= 70) return { band: "70~79점", label: "기본 구조는 있으나 의사결정·임팩트 연결이 약한 수준", short: "기본 구조" };
    if (total >= 60) return { band: "60~69점", label: "분석 결과는 있으나 현직자 설득력이 부족한 수준", short: "설득력 보완" };
    return { band: "59점 이하", label: "현직자 1차 훑기에서 바로 걸리는 수준", short: "구조 수정" };
  }

  /* 지적(issue)에 따라 항목 점수를 깎아, 점수와 리포트가 어긋나지 않게 합니다. */
  var PENALTY = {
    nobase: 1.0, nocause: 0.8, vagueaction: 1.5, vague: 0.5, feeling: 0.7,
    toolonly: 1.4, causal: 1.2, corrclaim: 1.3, statclaim: 0.8, chartonly: 0.5,
    longsent: 0.4, titleonly: 1.0, boilerplate: 1.0, tutorial: 2.0,
    noproblem: 2.5, nometricdef: 2.0, nodatasrc: 1.5, noaction: 2.0, nocontrol: 1.5,
    nocontrib: 2.0, nolimit: 1.5, nosummary: 1.2, jobsignal: 1.5,
    noimpact: 1.5, nobaselinemodel: 1.5
  };

  function scoreDoc(doc, issues) {
    var raw = {};
    var tgt = {};
    (doc.checks || []).forEach(function (c) {
      raw[c.crit] = (raw[c.crit] || 0) + c.got;
      tgt[c.crit] = (tgt[c.crit] || 0) + c.weight;
    });
    var pen = {};
    (issues || []).forEach(function (i) {
      var k = i.crit;
      pen[k] = pen[k] || {};
      pen[k][i.rule] = (pen[k][i.rule] || 0) + 1;
    });

    return CRITERIA.map(function (c) {
      var r = tgt[c.no] ? clamp(raw[c.no] / tgt[c.no], 0, 1) : 0;
      var p = clamp(Math.round(1 + 9 * r), 1, 10);
      var total = 0;
      var rules = pen[c.no] || {};
      Object.keys(rules).forEach(function (rule) {
        total += Math.min(2, rules[rule]) * (PENALTY[rule] || 0.6);
      });
      total = Math.min(total, 3.5);
      p = clamp(p - Math.round(total), 1, 10);
      return { no: c.no, name: c.name, short: c.short, p: p, raw: Math.round(r * 100) / 100, penalty: Math.round(total * 100) / 100 };
    });
  }

  function titleCount(blocks) {
    return blocks.filter(function (b) { return b.title && b.title.length <= 44 && !/[.!?。]$/.test(b.title); }).length;
  }
  function countTitleConclusions(blocks) {
    var n = 0;
    blocks.forEach(function (b) {
      if (!b.hasHeading) return;
      var tt = b.title || "";
      if (RE.titleVerb.test(tt) || /(정하기|찾기|줄이기|높이기|낮추기|만들기|세우기|막기|좁히기|발송|목표|낮다|높다)$/.test(tt)) n++;
    });
    return Math.min(3, n);
  }
  function toolWithPurpose(doc) {
    var n = 0;
    doc.sentences.forEach(function (s) {
      if (has(RE.tool, s.s) && has(RE.toolPurpose, s.s)) n++;
    });
    return Math.min(3, n);
  }
  function isActionProposal(s) {
    if (!has(RE.actionProp, s) || !has(RE.actionVerb, s)) return false;
    if (has(RE.proposalBlock, s)) return false;
    if (/(상관|상관관계|인과|가설|추정|가능성|검증이?\s*필요|실험\s*이?\s*필요)/.test(s)) return false;
    if (/(검정|유의수준|표본\s*크기|검정력|신뢰구간)/.test(s)) return false;
    if (/(발송군|발송\s*로그|발송\s*대상)/.test(s) && !/(발송합니다|발송한다|발송하겠|발송할\s*것)/.test(s)) return false;
    return true;
  }

  function firstSentenceBy(doc, re) {
    for (var i = 0; i < doc.sentences.length; i++) {
      if (has(re, doc.sentences[i].s)) return doc.sentences[i].s;
    }
    return "";
  }
  function firstSentenceWithBoth(doc, re1, re2) {
    for (var i = 0; i < doc.sentences.length; i++) {
      var s = doc.sentences[i].s;
      if (has(re1, s) && has(re2, s)) return s;
    }
    return "";
  }
  function someSentence(doc, fn) {
    for (var i = 0; i < doc.sentences.length; i++) if (fn(doc.sentences[i].s)) return true;
    return false;
  }
  function bestImpactSentence(doc) {
    var best = "", bestScore = 0;
    for (var i = 0; i < doc.sentences.length; i++) {
      var s = doc.sentences[i].s;
      if (!has(RE.impactWord, s) || !has(RE.num, s)) continue;
      var sc = 1 + (/(예상|증가|감소|절감|목표|효과|올리는)/.test(s) ? 2 : 0) + (/(공헌이익|영업이익|매출액|비용|절감|이익|마진|ROAS|ROI|LTV)/.test(s) ? 3 : 1);
      if (sc > bestScore) { best = s; bestScore = sc; }
    }
    return best;
  }
  function firstBaselineSentence(doc) {
    for (var i = 0; i < doc.sentences.length; i++) {
      var s = doc.sentences[i].s;
      if (has(RE.control, s)) return s;
      if (has(RE.base, s) && has(RE.num, s) && !/(평균으로|평균값|결측치?를?\s*평균|비교하기\s*위해)/.test(s)) return s;
    }
    return "";
  }
  function firstLimitSentence(doc) {
    for (var i = 0; i < doc.sentences.length; i++) {
      var s = doc.sentences[i].s;
      if (has(RE.limit, s) && !/추가\s*분석이?\s*필요/.test(s)) return s;
    }
    return "";
  }

  /* ---------------------------------------------------------
     현직자 관점 신호 수집
     --------------------------------------------------------- */
  function collectSignals(doc) {
    var t = doc.text.toLowerCase();
    var st = doc.stats;
    var info = doc.info || {};
    var b = doc.blocks;
    var roleWords = String(info.roleLabel || "").split(/[\s·,\/]+/).filter(function (w) { return w.length > 1; });
    var roleWordHit = false;
    roleWords.forEach(function (w) { if (t.indexOf(w.toLowerCase()) > -1) roleWordHit = true; });
    var industryHit = !!(info.industry && t.indexOf(String(info.industry).toLowerCase()) > -1);
    var jobMatchHit = count(RE.jobMatch, t, 99) >= 1;

    var qCnt = doc.sentences.filter(function (x) { return has(RE.question, x.s); }).length;
    var baselineCnt = 0;
    doc.sentences.forEach(function (x) {
      var sb = x.s;
      if (has(RE.control, sb)) baselineCnt += 1;
      if (has(RE.base, sb) && has(RE.num, sb)) {
        if (/(평균으로|평균값|결측치?를?\s*평균|비교하기\s*위해)/.test(sb)) return;
        baselineCnt += count(RE.base, sb, 3);
      }
    });
    var whyCnt = count(RE.why, t, 99);
    var periodHit = count(RE.period, t, 99) >= 1;
    var volumeHit = count(RE.volume, t, 99) >= 1 || has(/\d[\d,]{3,}\s*(?:건|명|행|개)/, t);
    var datasrcHit = has(RE.datasrc, t);
    var metricDefHit = has(RE.metricDef, t) || has(/(분자|분모|계산식|산식|정의\s*[:=]|정의합니다|정의했|나누어|나눈)/, t);
    var controlHit = has(RE.control, t);
    var prePostHit = has(RE.prePost, t);

    var tutorialHit = someSentence(doc, function (s) {
      return has(RE.tutorial, s) && has(/(데이터|분석|예측|분류|모델|머신러닝|프로젝트|csv|데이터셋|생존|학습)/i, s);
    });
    var decisionHit = has(RE.decision, t);
    var kpiLinkHit = has(RE.kpi, t) || count(RE.impactWord, t, 99) >= 1;
    var timingHit = has(RE.timing, t) || (has(RE.timingDecision, t) && has(/\d/, t));
    var problemHit = has(RE.problem, t) || qCnt >= 1;
    var questionHit = qCnt >= 1;
    var sampleHit = volumeHit;
    var hasModelMetric = has(RE.modelMetric, t) && has(/\d/, t);
    var modelGuardHit = has(RE.modelGuard, t);
    var seqHit = has(RE.seq, t);
    var hypoHit = count(/(가설|검증|실험|a\/b|ab\s*테스트|대조군|통제군|검정|유의수준|표본\s*크기|검정력)/gi, t, 99) >= 1;
    var causeHit = count(RE.cause, t, 99) >= 1;
    var inferHit = has(RE.inferWord, t);
    var meaningHit = count(RE.meaning, t, 99) >= 1;
    var altHit = has(RE.alt, t);
    var actionHit = someSentence(doc, isActionProposal);
    var targetHit = someSentence(doc, function (s) { return has(RE.target, s) && (has(RE.num, s) || /대상|세그먼트|고객군|상품군/.test(s)); });
    var kpiHit = has(RE.kpi, t);
    var priorityHit = has(RE.priority, t);
    var impactHit = !!bestImpactSentence(doc);
    var impactWordHit = has(RE.impactWord, t);
    var feasibleHit = has(RE.feasible, t);
    var headBlob = b.slice(0, 2).map(function (x) { return x.text; }).join(" ");
    var summaryHit = has(RE.summary, t) || (has(/(정하기|판단|결정|목적|의사결정)/, headBlob) && has(RE.num, headBlob));
    var titleConclusion = countTitleConclusions(b);
    var titleCnt = titleCount(b);
    var firstNumSummary = !!(b[0] && (has(RE.num, b[0].text) || has(RE.summary, b[0].text)));
    var contribCnt = count(RE.contrib, t, 99);
    var toolPurposeCnt = toolWithPurpose(doc);
    var teamRoleHit = has(RE.team, t) && has(/(역할|담당|맡)/, t);
    var decisionDetailHit = has(/(기준을?\s*(?:직접\s*)?(?:정의|정했|설정|세웠)|제외\s*기준|제외했|제외했습니다|계산식을?\s*(?:정의|정했)|가설을?\s*(?:세웠|정했|검증)|담당했|주도했|제안해\s*확정|직접\s*정의)/, t);
    var reproHit = has(/(재현|파이프라인|자동화|스크립트|함수|쿼리\s*문|쿼리를?\s*작성|sql\s*(?:로|로는|을|로\s*\d)|파이썬\s*(?:로|을\s*사용|코드))/i, t);
    var limitHit = someSentence(doc, function (x) { return has(RE.limit, x) && !/추가\s*분석이?\s*필요/.test(x); });
    var nextHit = has(RE.nextStep, t);
    var verifyHit = has(RE.verify, t);
    var interviewHit = has(RE.interview, t);
    var domainHit = has(RE.domain, t) || datasrcHit;
    var whyHit = whyCnt >= 1;
    var toolListHit = count(RE.tool, t, 99) >= 1;

    return {
      t: t, info: info, qCnt: qCnt, baselineCnt: baselineCnt, controlHit: controlHit, prePostHit: prePostHit,
      whyCnt: whyCnt, whyHit: whyHit, periodHit: periodHit, volumeHit: volumeHit, sampleHit: sampleHit,
      datasrcHit: datasrcHit, metricDefHit: metricDefHit, tutorialHit: tutorialHit, decisionHit: decisionHit,
      kpiLinkHit: kpiLinkHit, timingHit: timingHit, problemHit: problemHit, questionHit: questionHit,
      hasModelMetric: hasModelMetric, modelGuardHit: modelGuardHit, seqHit: seqHit, hypoHit: hypoHit,
      causeHit: causeHit, inferHit: inferHit, meaningHit: meaningHit, altHit: altHit, actionHit: actionHit,
      targetHit: targetHit, kpiHit: kpiHit, priorityHit: priorityHit, impactHit: impactHit,
      impactWordHit: impactWordHit, feasibleHit: feasibleHit, summaryHit: summaryHit,
      titleConclusion: titleConclusion, titleCnt: titleCnt, firstNumSummary: firstNumSummary,
      contribCnt: contribCnt, toolPurposeCnt: toolPurposeCnt, teamRoleHit: teamRoleHit,
      decisionDetailHit: decisionDetailHit, reproHit: reproHit, limitHit: limitHit, nextHit: nextHit,
      verifyHit: verifyHit, interviewHit: interviewHit, domainHit: domainHit, toolListHit: toolListHit,
      roleHit: roleWordHit || industryHit || jobMatchHit, industryHit: industryHit, withNum: st.withNum,
      numRatio: st.numRatio, chartOnlyCnt: 0, toolOnlyCnt: 0, causalIssueCnt: 0, corrIssueCnt: 0,
      vagueActionCnt: 0
    };
  }

  function buildChecks(doc, sig) {
    var checks = [];
    function add(crit, id, label, weight, got) {
      got = typeof got === "boolean" ? (got ? weight : 0) : Math.max(0, Math.min(weight, got));
      checks.push({ crit: crit, id: id, label: label, weight: weight, got: got });
    }
    // 1. 지원 직무·산업과의 연관성
    add(1, "role", "지원 직무·산업 연결", 1.0, sig.roleHit);
    add(1, "why", "주제 선택 이유", 1.0, sig.whyHit);
    add(1, "domain", "산업·도메인 맥락", 1.0, sig.domainHit);
    add(1, "nontutorial", "실무·차별화 데이터(튜토리얼 아님)", 1.2, !sig.tutorialHit);
    add(1, "decision", "의사결정과 연결", 1.0, sig.decisionHit);
    // 2. 문제 정의의 명확성
    add(2, "problem", "문제·목적 진술", 1.0, sig.problemHit);
    add(2, "decision", "누가 무엇을 정하는가", 1.5, sig.decisionHit);
    add(2, "question", "검증 가능한 질문", 1.0, sig.questionHit);
    add(2, "kpi", "KPI·지표 연결", 1.5, sig.kpiLinkHit);
    add(2, "timing", "결정 시점·주기", 0.5, sig.timingHit);
    // 3. 지표와 판단 기준의 타당성
    add(3, "metricDef", "지표 정의(분자·분모·제외)", 1.5, sig.metricDefHit);
    add(3, "baseline", "비교 기준·대조군", 1.5, sig.baselineCnt >= 2);
    add(3, "period", "분석 기간", 1.0, sig.periodHit);
    add(3, "sample", "데이터 규모·표본", 1.0, sig.sampleHit);
    add(3, "whyBase", "기준 선택 이유", 0.75, sig.whyHit);
    add(3, "modelBase", "모델 성능 기준선", 0.75, !sig.hasModelMetric || sig.modelGuardHit);
    // 4. 분석 과정의 논리성
    add(4, "seq", "분석 순서·단계", 0.75, sig.seqHit);
    add(4, "hypo", "가설·검증 설계", 1.0, sig.hypoHit);
    add(4, "datasrc", "데이터 출처·전처리 기준", 1.0, sig.datasrcHit);
    add(4, "cause", "원인 후보 좁히기", 0.75, sig.causeHit);
    add(4, "repro", "재현·자동화 근거", 0.75, sig.reproHit);
    add(4, "chart", "결론 있는 차트", 0.5, sig.chartOnlyCnt === 0);
    // 5. 결과 해석의 깊이
    add(5, "cause", "원인·배경 해석", 1.0, sig.causeHit);
    add(5, "infer", "사실과 추론 구분", 1.5, sig.inferHit);
    add(5, "meaning", "의미·판단", 1.0, sig.meaningHit);
    add(5, "num", "수치 근거 비율", 1.0, sig.numRatio >= 0.3);
    add(5, "noCausal", "상관·인과 구분", 1.0, sig.causalIssueCnt === 0 && sig.corrIssueCnt === 0);
    add(5, "alt", "대안 해석·통제 변수", 0.5, sig.altHit);
    // 6. 비즈니스 실행 제안
    add(6, "action", "실행 제안", 1.0, sig.actionHit);
    add(6, "target", "대상 세그먼트·규모", 1.0, sig.targetHit);
    add(6, "timing", "실행 시점", 1.0, sig.timingHit);
    add(6, "kpi", "성과 확인 지표", 1.0, sig.kpiHit);
    add(6, "priority", "우선순위", 0.75, sig.priorityHit);
    add(6, "impact", "비즈니스 임팩트 번역", 1.25, sig.impactHit);
    add(6, "feasible", "예산·제약 고려", 0.5, sig.feasibleHit);
    // 7. 프로젝트 요약과 핵심 메시지
    add(7, "summary", "요약·핵심 메시지", 1.0, sig.summaryHit);
    add(7, "length", "분량 적정(2~30구간)", 0.5, doc.blocks.length >= 2 && doc.blocks.length <= 30);
    add(7, "titleConclusion", "결론형 제목", 1.5, sig.titleConclusion >= 1);
    add(7, "titleCount", "구간 제목", 0.5, sig.titleCnt >= 2);
    add(7, "first", "첫 구간에 요약·수치", 0.5, sig.firstNumSummary);
    // 8. 본인 기여도와 역량 증명
    add(8, "contrib", "본인이 내린 결정·기여", 2.0, sig.contribCnt >= 1);
    add(8, "toolPurpose", "툴을 목적과 함께", 1.0, sig.toolPurposeCnt >= 1);
    add(8, "teamRole", "팀 역할 구분", 0.5, sig.teamRoleHit || !has(RE.team, sig.t));
    add(8, "decisionDetail", "제외·정의·가설을 직접", 0.75, sig.decisionDetailHit);
    add(8, "noToolList", "툴 나열만 아님", 0.75, sig.toolOnlyCnt === 0);
    // 9. 문서의 가독성과 시각적 전달력
    var st = doc.stats;
    var longRatio = st.sentences ? st.longSentences / st.sentences : 0;
    add(9, "avgLen", "문장 길이 적정", 2.0, st.avgLen <= 60 ? 2.0 : st.avgLen <= 90 ? 1.0 : 0);
    add(9, "longSent", "긴 문장 비율", 1.5, longRatio < 0.15 ? 1.5 : longRatio < 0.3 ? 0.8 : 0);
    add(9, "blocks", "구간 수 적정", 1.0, doc.blocks.length >= 3 && doc.blocks.length <= 30);
    add(9, "giant", "과밀 구간 없음", 1.0, !doc.blocks.some(function (x) { return x.text.length > 700; }));
    add(9, "titles", "구간 제목 있음", 1.0, titleCount(doc.blocks) >= 2);
    // 10. 면접 활용 가능성
    add(10, "limit", "한계·제약·가정", 1.5, sig.limitHit);
    add(10, "next", "다음 단계", 1.0, sig.nextHit);
    add(10, "why", "선택 이유", 1.0, sig.whyHit);
    add(10, "question", "스스로 던진 질문·가설", 0.75, sig.questionHit || sig.hypoHit);
    add(10, "verify", "검증 계획·추가 데이터", 0.75, sig.verifyHit);
    add(10, "prep", "예상 질문·면접 대비", 0.5, sig.interviewHit);
    return checks;
  }

  /* ---------------------------------------------------------
     현직자가 가점하는 포인트
     --------------------------------------------------------- */
  var POSITIVE_DEFS = [
    { id: "decision", label: "의사결정·KPI 연결", crit: 2,
      re: /(정하기\s*위해|판단하기\s*위해|우선순위를?\s*정|의사결정을?\s*돕|결정을?\s*돕|정해야\s*하는)/,
      comment: "현직자는 ‘누가 무엇을 정하는 분석인가’를 먼저 봅니다. 이 문서는 그 질문에 답하고 있습니다." },
    { id: "baseline", label: "비교 기준·대조군", crit: 3,
      re: /(대비|전년|전월|업종\s*평균|업계\s*평균|대조군|비교군|베이스라인|상위\s*\d|하위\s*\d)/,
      comment: "숫자에 기준이 붙어 있어 좋은지 나쁜지 문서 안에서 판단할 수 있습니다." },
    { id: "metricDef", label: "지표 정의(분자·분모·제외)", crit: 3,
      re: /(정의|계산식|산식|분자|분모|÷|제외했|제외했습니다)/,
      comment: "같은 ‘재구매율’도 정의가 다르면 숫자가 달라집니다. 면접 방어의 핵심입니다." },
    { id: "datasrc", label: "데이터 출처·기간·규모", crit: 4,
      re: /(20\d\d|주문\s*로그|결제\s*로그|자사몰|공공데이터|포털|설문|크롤링|건|명)/,
      comment: "현직자는 숫자를 보기 전에 무엇을 언제 몇 건으로 봤는지 확인합니다." },
    { id: "infer", label: "사실과 추론 구분", crit: 5,
      re: /(추정|가설|확인\s*필요|가능성|상관관계|것으로\s*보|검증이\s*필요|단정할\s*수)/,
      comment: "확인된 사실과 추정을 나눠 쓴 문서는 면접에서 신뢰를 얻습니다." },
    { id: "hypo", label: "가설·검증 설계", crit: 4,
      re: /(가설|검증|대조군|a\/b|실험|검정|유의수준|표본\s*크기|검정력)/i,
      comment: "가설을 세우고 어떻게 검증했는지가 보이면 분석가의 사고가 드러납니다." },
    { id: "action", label: "실행 제안(대상·시점·지표)", crit: 6,
      re: /(우선순위|발송합니다|발송한다|도입|전환|적용|캠페인|프로모션|실행합니다|진행합니다)/,
      comment: "현직자는 ‘내일 출근하면 무엇을 할지’가 보이는 제안을 찾습니다." },
    { id: "impact", label: "비즈니스 임팩트 번역", crit: 6,
      re: /(공헌이익|영업이익|비용|절감|전환율|재구매율|유지율|객단가|ROAS|ROI|단축|매출액|매출\s*증가|매출\s*감소)/i,
      comment: "결과가 매출·비용·전환·유지 중 무엇을 바꾸는지 숫자로 이어졌습니다." },
    { id: "limit", label: "한계·다음 단계", crit: 10,
      re: /(한계|제약|통제하지|통제\s*못|교란|계절성|가정|전제)/,
      comment: "한계를 먼저 말하는 지원자는 현직 면접에서 가장 신뢰를 얻습니다." },
    { id: "contrib", label: "본인이 내린 결정", crit: 8,
      re: /(제가|내가|직접\s*(?:정의|설계|작성|구축|분석|계산|추출|만들|정리|판단|맡)|제안해\s*확정|담당했|주도했)/,
      comment: "툴 목록이 아니라 판단 지점이 보여 기여도를 평가할 수 있습니다." },
    { id: "title", label: "결론형 장표 제목", crit: 7,
      re: RE.titleVerb,
      comment: "제목만 읽어도 결론이 보이면 3~5분 훑기에서 살아남습니다." },
    { id: "nontutorial", label: "도메인·실무 데이터", crit: 1,
      re: /(자사몰|주문\s*로그|결제|리뷰|상권|공공데이터|포털|크롤링|설문|API|앱\s*로그)/i,
      comment: "뻔한 공개 예제가 아닌 실무 데이터를 다뤄 현직자의 눈에 차별화됩니다." }
  ];

  function buildPositives(doc) {
    var out = [];
    POSITIVE_DEFS.forEach(function (p) {
      var ev = "";
      if (p.id === "title") {
        for (var i = 0; i < doc.blocks.length; i++) {
          if (!doc.blocks[i].hasHeading) continue;
          var tt = doc.blocks[i].title || "";
          if ((RE.titleVerb.test(tt) || /(정하기|찾기|줄이기|높이기|낮추기|만들기|세우기|막기|좁히기|발송|목표|낮다|높다|높았다|낮았다|늘었다|줄었다|맡았다|없다)$/.test(tt)) && tt.length >= 8) { ev = tt; break; }
        }
      } else if (p.id === "action") {
        for (var j = 0; j < doc.sentences.length; j++) {
          var sa = doc.sentences[j].s;
          if (isActionProposal(sa) || (has(RE.actionProp, sa) && has(RE.num, sa) && /(발송|도입|전환|적용|실행).*(합니다|한다|하겠|예정)/.test(sa))) { ev = sa; break; }
        }
      } else if (p.id === "impact") {
        ev = bestImpactSentence(doc);
      } else if (p.id === "datasrc") {
        for (var m = 0; m < doc.sentences.length; m++) {
          var sd = doc.sentences[m].s;
          if (has(RE.datasrc, sd) && (has(RE.num, sd) || has(RE.period, sd))) { ev = sd; break; }
        }
      } else {
        ev = firstSentenceBy(doc, p.re);
      }
      if (ev) out.push({ id: p.id, label: p.label, crit: p.crit, comment: p.comment, evidence: ev });
    });
    return out;
  }

  /* ---------------------------------------------------------
     지적 만들기: 근거·현직자 시선·실무 설득력·Before→After
     --------------------------------------------------------- */
  var RULE = {
    nobase: { label: "비교 기준 없는 수치", crit: 3, weight: 6, tone: "weak" },
    nocause: { label: "원인·의미 없는 수치", crit: 5, weight: 5, tone: "weak" },
    vagueaction: { label: "‘강화한다’ 수준의 실행 제안", crit: 6, weight: 6, tone: "weak" },
    vague: { label: "모호어로 뭉갠 문장", crit: 5, weight: 3, tone: "deduct" },
    feeling: { label: "감상·회고 문장", crit: 5, weight: 3, tone: "deduct" },
    toolonly: { label: "툴 나열만 있는 문장", crit: 8, weight: 4, tone: "deduct" },
    causal: { label: "확인 없이 단정한 인과", crit: 5, weight: 4, tone: "deduct" },
    corrclaim: { label: "상관을 인과로 이어 붙인 해석", crit: 5, weight: 4, tone: "deduct" },
    statclaim: { label: "검정 없는 ‘유의미’ 표현", crit: 5, weight: 3, tone: "deduct" },
    chartonly: { label: "결론 없는 차트", crit: 9, weight: 2, tone: "deduct" },
    longsent: { label: "한 문장에 여러 메시지", crit: 9, weight: 2, tone: "deduct" },
    boilerplate: { label: "분석 보고서 상투 문장", crit: 2, weight: 3, tone: "deduct" },
    tutorial: { label: "튜토리얼·공개 예제 데이터", crit: 1, weight: 8, tone: "deduct" },
    titleonly: { label: "결론 없는 장표 제목", crit: 7, weight: 5, tone: "deduct" },
    noproblem: { label: "문제 정의 문장 없음", crit: 2, weight: 7, tone: "absence" },
    nometricdef: { label: "정의 없는 비율·지표", crit: 3, weight: 6, tone: "absence" },
    nodatasrc: { label: "데이터 출처·기간·규모 없음", crit: 3, weight: 5, tone: "absence" },
    nocontrol: { label: "문서 전체에 비교 기준 없음", crit: 3, weight: 6, tone: "absence" },
    noaction: { label: "실행 제안 없음", crit: 6, weight: 6, tone: "absence" },
    noimpact: { label: "비즈니스 임팩트 번역 없음", crit: 6, weight: 5, tone: "absence" },
    nobaselinemodel: { label: "모델 성능 기준선 없음", crit: 3, weight: 5, tone: "absence" },
    nocontrib: { label: "본인 판단이 보이지 않음", crit: 8, weight: 6, tone: "absence" },
    nolimit: { label: "한계·다음 단계 없음", crit: 10, weight: 5, tone: "absence" },
    nosummary: { label: "요약 장 없음", crit: 7, weight: 4, tone: "absence" },
    jobsignal: { label: "지원 직무와의 연결 없음", crit: 1, weight: 4, tone: "absence" }
  };
  var TONE_LABEL = { deduct: "감점 신호", weak: "약점", absence: "누락" };

  var VAGUE_MODEL = {
    "다양한": "최근 3개월 2회 이상 구매한 30~40대 고객 1,200명",
    "여러": "채널 3개(앱 푸시·문자·쿠폰 배너)",
    "많은": "전체의 62%(3,400건)",
    "상당한": "전월 대비 +18%p",
    "좋은": "재구매율 32%→38%",
    "긍정적": "리뷰 평점 4.6(1,200건)",
    "부정적": "환불률 4.1%(직전 4주)",
    "효과적": "4주 뒤 재구매율 +6%p",
    "효율적": "광고 ROAS 3.2(업종 평균 2.1)",
    "강화": "이번 달 두 번째 구매 쿠폰 1,200건 발송",
    "활성화": "30일 미방문 고객 800명에게 앱 푸시 2회",
    "노력": "담당자·시점·실행 내용·확인 지표 4칸으로 나눠 쓰기",
    "최선": "이번 달 실행 1개, 다음 달 2개로 우선순위 정하기",
    "중요하": "이탈 1%p가 월 매출 00만 원이라는 근거 붙이기",
    "필요하": "왜 필요한지 지표로: 00이 00만큼 달라집니다",
    "유의미": "통계적으로 유의미한지 p값·표본 수 함께 적기"
  };

  function mkIssue(rule, block, quote, why, fix, after, lens) {
    var m = RULE[rule];
    var crit = CRITERIA[m.crit - 1];
    return {
      rule: rule,
      label: m.label,
      weight: m.weight,
      crit: m.crit,
      critName: crit ? crit.name : "",
      tone: m.tone || "weak",
      toneLabel: TONE_LABEL[m.tone] || "약점",
      block: block ? block.index : -1,
      page: block ? block.page : 0,
      blockTitle: block ? block.title : "",
      quote: quote,
      why: why,
      lens: lens || (crit ? crit.lens : ""),
      fix: fix,
      before: quote,
      after: after
    };
  }

  function blockHead(b) {
    return (b.page ? "p." + b.page + " · " : "") + short(b.title || "구간 " + (b.index + 1), 28);
  }

  function sentenceIssues(f, block, ctx) {
    ctx = ctx || {};
    var out = [];
    var q = f.raw;
    var detail = blockHead(block);

    if (has(RE.tutorial, f.lower) && has(/(데이터|분석|예측|분류|모델|머신러닝|프로젝트|csv|데이터셋|생존|학습)/i, f.lower)) {
      out.push(mkIssue("tutorial", block, q,
        "타이타닉·붓꽃·와인·당뇨·보스턴 집값처럼 누구나 한 번씩 거쳐 간 공개 예제는 현직자가 서류에서 수십 번 본 데이터입니다. 지원 직무와의 연결 이유가 없으면 ‘복사한 과제물’로 읽힙니다. (" + detail + ")",
        "같은 분석을 지원 산업의 원천 데이터(자사몰 주문 로그, 공공데이터 포털 원본, 상권 데이터 등)로 다시 돌리고, 왜 그 데이터를 골랐는지 첫 장에 한 문장 넣으세요.",
        "‘타이타닉 데이터를 분석했다’ 대신 ‘지원 직무와 같은 [이커머스 첫 구매 이탈] 문제를 [자사몰 주문 로그 3개월 12만 건]으로 분석했다. 공개 예제가 아니라 정제되지 않은 원천 데이터를 직접 정리했다는 점이 차별점입니다.’",
        "현직자는 같은 데이터를 반복해서 봅니다. 데이터 선택 이유가 없으면 실력이 아니라 과제물로 읽힙니다."));
    }

    var methodish = !f.pct && /(수집|추출|크롤링|불러|전처리|정제|집계|결측|이상치|형태소|사용했|분석했|로\s*분석)/.test(f.lower);

    if (!ctx.baselineOk && f.num && f.pct && !f.base && !f.period && !f.control) {
      out.push(mkIssue("nobase", block, q,
        "비율(%)만 있고 무엇과 비교한 값인지, 어느 기간인지가 없습니다. 현직자는 이 숫자를 보고 ‘높은 편인가?’를 먼저 묻고 판단을 멈춥니다. (" + detail + ")",
        "같은 문장 끝에 비교 대상(전월·전년 동월·업종 평균·상위 20%·대조군)과 분석 기간을 붙이세요. 그 기준을 고른 이유도 한 줄 붙이면 면접 방어가 됩니다.",
        stripEnd(q) + ". 동일 업종 평균 [00%] 대비 [±00%p]이고, 기간은 [20XX.XX~20XX.XX], 제외 기준은 [반품·테스트 주문]입니다.",
        "기준 없는 수치는 현직자에게 정보가 아니라 배경 그림입니다."));
    } else if (!ctx.baselineOk && !methodish && f.num && !f.base && !f.cause && !f.control) {
      out.push(mkIssue("nobase", block, q,
        "숫자만 있고 비교 기준이 없습니다. 현직자는 이 수치를 보고 ‘우리 회사 기준으로 큰가?’를 판단할 수 없어 근거로 쓰지 않습니다. (" + detail + ")",
        "전월·전년 동월·업종 평균·상위 20%·대조군 중 하나를 골라 같은 문장에 붙이고, 기간과 제외 조건을 각주로 남기세요.",
        stripEnd(q) + ". 비교 기준은 [전월 대비/업종 평균], 기간은 [20XX.XX~20XX.XX]이며 [반품·테스트 주문]은 제외했습니다.",
        "기준 없는 숫자는 현직 면접에서 ‘그래서 큰 건가요?’라는 첫 질문으로 무너집니다."));
    }

    if (!ctx.causeOk && !methodish && f.num && !f.cause && !f.infer && !has(/(목표|제안|실행|계획)/, f.lower) && !ctx.impactOk) {
      out.push(mkIssue("nocause", block, q,
        "수치를 제시했지만 그 숫자가 무엇을 의미하는지, 왜 그렇게 나왔는지가 없습니다. 현직자에게는 결과를 나열한 집계표로 읽힙니다. (" + detail + ")",
        "결과마다 ‘사실 → 의미 → 원인 가설 → 확인할 데이터’ 네 줄로 다시 쓰세요. 확인되지 않은 원인은 가설로 남깁니다.",
        stripEnd(q) + ". 매출 기여는 큰데 객단가가 전체 평균보다 [00%] 낮아 마진 기여는 작습니다. 낮은 원인은 [가설]로 보며, [프로모션 반응] 데이터로 확인이 필요합니다.",
        "현직자는 수치 다음에 ‘그래서 무엇이 달라지나’를 찾습니다. 의미 없는 수치는 판단 근거가 되지 못합니다."));
    }

    var concreteAction = f.num && (has(RE.timing, f.lower) || has(RE.kpi, f.lower) || has(RE.impactWord, f.lower));
    var priorityLine = /(우선순위|순위|단계|계획|일정)/.test(f.lower) || f.len < 22;
    if (!priorityLine && !has(RE.contrib, f.lower) && isActionProposal(f.lower) && !concreteAction && !(has(RE.timing, f.lower) && has(RE.kpi, f.lower))) {
      out.push(mkIssue("vagueaction", block, q,
        "실행 제안이 있지만 대상·시점·확인 지표가 없어 어느 회사에나 붙일 수 있는 문장입니다. 현직자는 ‘내일 출근하면 뭘 할지’가 보이는 제안을 찾습니다. (" + detail + ")",
        "모든 제안을 ‘누구를 대상으로 / 언제 / 무엇을 / 어떤 지표로 확인’ 네 칸으로 다시 쓰세요. 네 칸이 다 차지 않으면 제안이 아니라 소망입니다.",
        "대상은 [30일 안에 재구매하지 않은 고객 1,200명], 실행은 [이번 달 두 번째 구매 쿠폰 발송], 확인 지표는 [4주 뒤 재구매율 32%→38%]입니다. 우선순위는 [쿠폰 → 앱 푸시] 순입니다.",
        "현직자에게 ‘강화한다’는 소망으로 읽힙니다. 대상·시점·지표가 있는 문장만 실행 제안으로 인정됩니다."));
    }

    var vagueHit = f.lower.match(RE.vague);
    if (vagueHit && !f.num && !/(다만|하지만|그러나|상관|인과|가설|검증|통제|추정|가능성)/.test(f.lower)) {
      var v = vagueHit[0];
      var model = VAGUE_MODEL[v] || "[조건을 붙인 집단·수치]";
      out.push(mkIssue("vague", block, q,
        "‘" + v + "’ 같은 표현은 판단을 대신해 주지 않습니다. 현직자는 이 단어에서 바로 ‘구체적으로 얼마인가요?’를 묻습니다. (" + detail + ")",
        "모호한 말을 조건과 수치로 바꾸세요. 사람이면 조건·규모, 효과면 지표·변화량, 계획이면 대상·시점입니다.",
        "‘" + v + "’ → " + model + ". 예: “" + v + " 고객” 대신 “" + model + "을 대상으로 봤습니다.”",
        "‘다양한’, ‘많은’ 같은 표현은 현직자에게 규모를 모르는 수식어로 읽힙니다."));
    }

    if (has(RE.feeling, f.lower) && !f.num) {
      out.push(mkIssue("feeling", block, q,
        "느낀 점·배운 점은 지원자의 태도를 보여주지만 현직 평가의 점수는 되지 않습니다. 이 문장이 차지한 자리는 판단 근거로 바꾸는 편이 이득입니다. (" + detail + ")",
        "감상은 한 줄로 줄이고, 같은 자리에 ‘무엇을 결정했고 결과가 어떻게 달라졌는지’를 넣으세요.",
        "“" + short(stripEnd(q), 40) + "” 대신 → “[지표]가 [수치]만큼 달라졌고, 원인은 [00]으로 판단했습니다. 다음에는 [00]을 먼저 확인하겠습니다.”",
        "현직자는 감상 문장을 넘기고 본인이 내린 결정을 찾습니다."));
    }

    if (has(RE.tool, f.lower) && !has(RE.contrib, f.lower) && !has(RE.toolPurpose, f.lower)) {
      out.push(mkIssue("toolonly", block, q,
        "툴 이름만 나열되어 있습니다. 현직자에게 툴 목록은 역량 증명이 아니라 준비물 목록입니다. 무엇을 위해 그 툴을 썼는지가 빠지면 기여도가 보이지 않습니다. (" + detail + ")",
        "툴 이름을 ‘무엇을 위해 어떻게 썼는지’로 바꾸세요. 데이터 규모와 본인이 정한 기준을 함께 적습니다.",
        "SQL로 [3개월 주문 로그 120만 건]에서 [코호트 기준]을 추출하고, [반품·중복 계정] 제외 기준을 직접 정의했습니다. Python으로 [재구매 간격]을 계산해 [세그먼트 4개]로 나눴습니다.",
        "툴 나열은 비전공자·주니어 포트폴리오에서 가장 흔한 감점 신호입니다."));
    }

    if (has(/(때문에|때문이다|때문입니다|로\s*인해|로\s*인하여|덕분에)/, f.lower) && !f.infer && !methodish && !/(목표|가설|추정|가능성|아니)/.test(f.lower)) {
      out.push(mkIssue("causal", block, q,
        "확인된 상관을 인과로 단정했습니다. 현직 면접관이 가장 좋아하는 반격 지점이고, 이 문장 하나로 분석의 신뢰가 깎입니다. (" + detail + ")",
        "인과로 단정하지 말고 ‘상관은 확인, 인과는 가설’로 나눠 쓰세요. 확인에 필요한 데이터를 한 줄 붙이면 오히려 강해집니다.",
        stripEnd(q) + ". 다만 이는 상관관계로 확인된 내용이고, 인과로 보려면 [00 지표]를 [00 기간]으로 비교하거나 대조군 실험으로 확인해야 합니다.",
        "현직 면접관은 ‘그게 인과인가요, 상관인가요?’를 바로 묻습니다. 단정한 문장은 첫 반격에서 무너집니다."));
    }

    if (has(RE.corrWord, f.lower) && has(RE.corrClaim, f.lower) && !has(RE.corrGuard, f.lower)) {
      out.push(mkIssue("corrclaim", block, q,
        "상관관계를 인과나 예측으로 이어 붙였습니다. 현직자는 상관계수 하나로 원인을 말하면 과잉 해석으로 봅니다. (" + detail + ")",
        "‘상관이 관찰됐다 → 원인 후보는 A·B다 → 어느 쪽인지는 [실험·추가 데이터]로 확인한다’ 순서로 다시 쓰세요.",
        stripEnd(q) + ". 이 결과는 상관관계이며, 원인으로 보려면 [통제 변수]를 배제한 [대조군 실험]이 필요합니다.",
        "현직자는 상관을 인과로 바꿔 말하는 지원자를 ‘통제 변수를 모른다’고 판단합니다."));
    }

    if (has(RE.statWord, f.lower) && !has(RE.statGuard, f.lower)) {
      out.push(mkIssue("statclaim", block, q,
        "검정 근거 없이 ‘유의미’라고 썼습니다. 현직자는 p값·표본 수·검정 방법을 바로 확인합니다. (" + detail + ")",
        "‘유의미’ 대신 검정 방법, p값, 표본 수, 효과 크기를 숫자로 적으세요. 검정하지 않았다면 ‘차이가 관찰됐다’로만 쓰세요.",
        stripEnd(q) + ". [발송군 14,600명·대조군 14,600명], 4주 뒤 [재구매율 38.1% vs 21.4%], 두 비율 차이 검정 p=[0.00], 95% 신뢰구간 [00~00]%p였습니다.",
        "현직자는 ‘유의미’라는 단어보다 숫자로 된 검정 결과를 믿습니다."));
    }

    if (has(RE.chart, f.lower) && !f.num && !has(RE.cause, f.lower)) {
      out.push(mkIssue("chartonly", block, q,
        "차트를 언급했지만 그 차트에서 무엇을 결론지었는지가 없습니다. 현직자에게 차트가 장식으로 읽히는 지점입니다. (" + detail + ")",
        "차트 제목을 결론 문장으로 바꾸고, 차트는 그 결론의 근거로만 남기세요.",
        "‘[지표]는 [수치]로 [비교 대상]보다 [±00]이다’라는 한 문장을 차트 제목으로 올리고, 차트는 아래에 근거로 둡니다.",
        "결론이 없는 차트는 현직자 기억에 남지 않습니다."));
    }

    if (has(RE.boiler, f.lower) && !has(/(목표|제안|실행)/, f.lower)) {
      out.push(mkIssue("boilerplate", block, q,
        "‘인사이트를 도출’, ‘추가 분석이 필요’ 같은 문장은 분석 내용이 아니라 보고서 상투구입니다. 현직자는 이 문장에서 읽기를 멈춥니다. (" + detail + ")",
        "상투구를 지우고, 그 자리에 확인된 사실 한 문장과 다음에 확인할 데이터 한 문장을 넣으세요.",
        "‘인사이트를 도출했다’ 대신 → ‘30일 재구매율은 24.8%로 업종 평균 31.0%보다 6.2%p 낮았고, 다음 단계로 30일 미재구매 고객의 리뷰 텍스트 12,000건을 분석합니다.’",
        "상투구는 실질이 비어 있다는 신호로 읽힙니다."));
    }

    if (f.len > 130) {
      out.push(mkIssue("longsent", block, short(q, 90),
        "한 문장에 결론·근거·해석이 섞여 있습니다(" + f.len + "자). 현직자는 3~5분 훑기에서 다시 읽지 않습니다. (" + detail + ")",
        "결론 → 근거 수치 → 해석·제안 세 문장으로 나누세요. 한 문장에는 한 메시지만 남깁니다.",
        "[결론 한 문장]. 근거는 [수치]([기간], [비교 기준])입니다. 그래서 [대상]에게 [실행]을 [시점]에 적용하고 [지표]로 확인합니다.",
        "긴 문장은 결론이 어디 있는지 숨깁니다."));
    }

    return out;
  }

  function titleIssue(block) {
    if (!block.title || !block.hasHeading) return null;
    var title = String(block.title || "").replace(/^\d+[.)\s]*/, "").trim();
    if (!title || title.length > 26) return null;
    if (/^(프로젝트|project|과제|주제|발표|portfolio|포트폴리오)\s*\d*/i.test(title)) return null;
    if (!RE.titleNoun.test(title)) return null;
    if (RE.titleVerb.test(title)) return null;
    return mkIssue("titleonly", block, "‘" + title + "’",
      "장표 제목이 주제어입니다. 현직자는 첫 1~2분 동안 제목만 훑으며 결론을 찾습니다. 제목이 결론을 말하지 않으면 그 장은 넘어갑니다.",
      "제목을 결론 문장으로 바꾸세요. ‘무엇을 분석했다’가 아니라 ‘무엇을 확인했다’입니다.",
      "‘" + title + "’ → ‘" + title.replace(RE.titleNoun, "").trim() + "에서 [결론 한 문장]을 확인했다’ (예: ‘매출 분석’ → ‘매출은 늘었지만 재구매 고객 매출은 3분기 연속 줄었다’)",
      "현직자는 제목만 읽어도 결론이 잡히는 문서를 높게 평가합니다.");
  }

  function firstRealSentence(doc) {
    for (var i = 0; i < doc.sentences.length; i++) {
      var s = doc.sentences[i].s;
      if (s.length >= 24 && /[.!?。]$/.test(s)) return s;
    }
    for (var j = 0; j < doc.sentences.length; j++) {
      if (doc.sentences[j].s.length >= 16) return doc.sentences[j].s;
    }
    return doc.sentences[0] ? doc.sentences[0].s : "";
  }

  function collectIssues(doc) {
    var t = doc.text.toLowerCase();
    var sig = doc.signals || {};
    var blockIssues = [];
    var all = [];

    var ctx = {
      baselineOk: count(RE.base, t, 99) + count(RE.control, t, 99) >= 4,
      causeOk: count(RE.cause, t, 99) >= 3 && has(RE.inferWord, t),
      controlOk: has(RE.control, t),
      impactOk: someSentence(doc, function (s) { return has(RE.impactWord, s) && has(RE.num, s); })
    };
    doc.blocks.forEach(function (b) {
      var list = [];
      var ti = titleIssue(b);
      if (ti) list.push(ti);
      var perRule = {};
      splitSentences(b.text).forEach(function (s) {
        var f = {
          raw: s,
          lower: s.toLowerCase(),
          len: s.length,
          num: has(RE.num, s),
          pct: has(RE.pct, s),
          base: has(RE.base, s) || has(RE.control, s),
          period: has(RE.period, s),
          cause: has(RE.cause, s),
          infer: has(RE.inferWord, s),
          control: has(RE.control, s)
        };
        sentenceIssues(f, b, ctx).forEach(function (i) {
          perRule[i.rule] = (perRule[i.rule] || 0) + 1;
          if (perRule[i.rule] > 2) return;
          list.push(i);
        });
      });
      list.sort(function (a, b2) { return b2.weight - a.weight; });
      blockIssues[b.index] = list.slice(0, 6);
      all = all.concat(list.slice(0, 6));
    });

    /* 지적별 개수 집계: 점수 신호와 1차 훑기에 반영 */
    var ruleCnt = {};
    all.forEach(function (i) { ruleCnt[i.rule] = (ruleCnt[i.rule] || 0) + 1; });
    sig.toolOnlyCnt = ruleCnt.toolonly || 0;
    sig.chartOnlyCnt = ruleCnt.chartonly || 0;
    sig.causalIssueCnt = ruleCnt.causal || 0;
    sig.corrIssueCnt = ruleCnt.corrclaim || 0;
    sig.vagueActionCnt = ruleCnt.vagueaction || 0;
    sig.tutorialIssueCnt = ruleCnt.tutorial || 0;
    sig.titleOnlyCnt = ruleCnt.titleonly || 0;

    var docIssues = [];
    var questions = doc.sentences.filter(function (s) { return has(RE.question, s.s); });
    var first = firstRealSentence(doc);
    var last = doc.sentences.length ? doc.sentences[doc.sentences.length - 1].s : "";

    if (!has(RE.problem, t) && questions.length < 1) {
      docIssues.push(mkIssue("noproblem", null, short(first, 70),
        "문서 어디에도 ‘무엇을 판단하려는 분석인지’를 밝힌 문장이 없습니다. 현직자는 이 문서를 읽으며 ‘그래서 뭐?’에서 멈춥니다.",
        "첫 장에 누가·어떤 회의에서·어떤 KPI를 정하려는지 한 문장을 넣고, 검증 가능한 질문 2~3개를 붙이세요.",
        "이 문서는 [지원 직무의 누가]가 [어떤 회의]에서 [무엇을 결정]할 때 쓰는 분석입니다. 확인할 질문은 ① [질문1] ② [질문2] ③ [질문3]입니다.",
        "현직자는 첫 장에서 ‘누가 무엇을 정하는 분석인가’를 찾습니다. 그 문장이 없으면 뒤의 분석은 판단 근거가 되지 못합니다."));
    }

    var rateHits = count(RE.rate, t, 9);
    if (rateHits >= 3 && !has(RE.metricDef, t) && !has(/(분자|분모|계산식|산식|정의\s*[:=]|정의합니다|정의했|나누어|나눈)/, t)) {
      var rateSent = (doc.sentences.filter(function (s) { return has(RE.rate, s.s); })[0] || {}).s || first;
      docIssues.push(mkIssue("nometricdef", null, short(rateSent, 70),
        "비율·지표를 여러 번 쓰셨지만 분자·분모·기간·제외 조건이 문서에 없습니다. 같은 ‘재구매율’도 정의가 다르면 숫자가 달라지고, 현직 면접관의 첫 질문에서 방어할 근거가 없습니다.",
        "핵심 지표마다 계산식 한 줄, 기간, 제외 조건을 표 각주에 적으세요. 세 줄이면 문서의 신뢰도가 달라집니다.",
        stripEnd(short(rateSent, 60)) + ". 정의: [분자] ÷ [분모], 기간 [최근 12개월], 제외 [반품·테스트 주문·중복 계정].",
        "현직자는 숫자보다 정의를 먼저 확인합니다. 정의가 없는 지표는 면접에서 되돌아옵니다."));
    }

    if (sig.withNum >= 2 && !sig.periodHit && !sig.sampleHit) {
      docIssues.push(mkIssue("nodatasrc", null, short(first, 70),
        "수치는 있는데 분석 기간·데이터 규모·출처가 없습니다. 현직자는 숫자를 보기 전에 ‘무엇을 언제 몇 건으로 봤는가’를 확인합니다.",
        "첫 장이나 데이터 장표에 「출처 · 기간 · 규모(건/명) · 제외 조건」을 한 줄로 넣으세요. 데이터 표본이 작으면 작다고 적는 편이 신뢰를 줍니다.",
        "데이터: [자사몰 주문 로그], [2026.01~2026.09], [총 1,248,000건], 제외 [반품·취소·테스트 주문·중복 계정]. 분석 대상은 [첫 구매 고객 84,200명]입니다.",
        "현직자는 출처와 기간을 먼저 봅니다. 기간·규모가 없는 수치는 검증할 수 없는 주장으로 남습니다."));
    }

    if (sig.withNum >= 2 && sig.baselineCnt === 0) {
      docIssues.push(mkIssue("nocontrol", null, short(first, 70),
        "문서 전체에 비교 기준(전월·전년·업종 평균·대조군·베이스라인)이 하나도 없습니다. 현직자는 기준 없는 수치를 결과가 아니라 현황으로만 읽습니다.",
        "핵심 수치마다 비교 대상을 하나씩 붙이세요. 외부 기준이 없으면 내부 과거 기간이나 대조군을 기준으로 삼고, 그 이유를 한 줄 적습니다.",
        "예: ‘재구매율 24.8%(전년 동기 26.4% 대비 1.6%p 하락, 업종 평균 31.0%)’, ‘쿠폰 발송군 38.1% vs 미발송 대조군 21.4%’.",
        "비교 기준이 없으면 좋은 성과도 현직자에게는 ‘운이 좋았다’로 보입니다."));
    }

    if (!sig.actionHit) {
      docIssues.push(mkIssue("noaction", null, short(last, 70),
        "분석 결과는 있는데 ‘그래서 무엇을 할 것인가’가 문서에 없습니다. 현직자에게 실행 제안은 분석 실력만큼 무게가 있습니다.",
        "마지막 장에 실행 제안 2~3개를 넣고, 각각 대상·시점·채널·확인 지표를 붙이세요.",
        "대상 [30일 안에 재구매하지 않은 고객 1,200명]에게 [이번 달] [두 번째 구매 쿠폰]을 발송하고, [4주 뒤 재구매율 32%→38%]로 확인합니다. 우선순위는 ① [쿠폰] ② [앱 푸시]입니다.",
        "현직자는 ‘내일 출근하면 무엇을 할지’가 보이는 지원자를 찾습니다. 실행 제안이 없으면 분석은 보고서로 끝납니다."));
    }

    if (!sig.impactHit && sig.withNum >= 2 && sig.actionHit) {
      docIssues.push(mkIssue("noimpact", null, short(first, 70),
        "결과 수치는 있지만 매출·비용·전환·유지 같은 비즈니스 변화로 번역된 숫자가 없습니다. 현직자는 ‘그래서 돈·고객·비용이 어떻게 달라지나’를 묻습니다.",
        "핵심 결과마다 ‘이 변화가 어떤 KPI를 얼마나 움직이는가’를 한 문장으로 붙이세요. 추정이면 계산 가정과 함께 추정이라고 밝히세요.",
        "예: ‘30일 재구매율 24.8%→30.0%(+5.2%p)면 첫 구매 고객 63,300명 기준 추가 재구매 3,300명, 예상 공헌이익 증가 [4,300만 원]입니다.’",
        "분석 결과가 비즈니스 수치로 번역되지 않으면 현직자에게는 ‘그래서 뭐?’로 남습니다."));
    }

    if (sig.hasModelMetric && !sig.modelGuardHit) {
      docIssues.push(mkIssue("nobaselinemodel", null, short(firstSentenceBy(doc, RE.modelMetric) || first, 70),
        "모델 성능 지표가 있지만 기준선 모델·클래스 불균형·정밀도·재현율 같은 판단 근거가 없습니다. 현직자는 정확도 숫자 하나로 모델을 평가하지 않습니다.",
        "비교한 기준선 모델(다수 클래스 예측, 로지스틱 회귀 등)과 정밀도·재현율·혼동 행렬, 오분류 비용을 함께 적으세요.",
        "예: ‘랜덤포레스트 정확도 82%는 다수 클래스 예측 기준선 61%보다 21%p 높지만, 이탈 고객 재현율은 48%에 그쳐 [오분류 비용]을 고려하면 [임계값 조정]이 필요합니다.’",
        "현직자는 정확도 하나가 아니라 기준선 대비 개선폭과 오분류 비용을 봅니다."));
    }

    if (!has(RE.contrib, t)) {
      docIssues.push(mkIssue("nocontrib", null, short(first, 70),
        "문서에 ‘내가 무엇을 결정했는지’가 한 번도 나오지 않습니다. 현직자에게는 팀 성과로 읽혀 지원자의 판단을 평가할 수 없습니다.",
        "전처리·기준 설정·해석 중 최소 두 곳에 본인이 내린 결정과 이유를 문장으로 남기세요.",
        "3개월 주문 로그 [120만 건]에서 [코호트 기준]을 직접 정의(SQL)했고, [반품·중복 계정] 제외 기준을 팀에 제안해 확정했습니다. 그 결과 재구매율이 기존 집계보다 [6%p] 낮게 측정되는 것을 확인했습니다.",
        "현직자는 툴이 아니라 본인이 내린 결정을 봅니다. 결정이 없으면 기여도를 채점할 수 없습니다."));
    }

    if (!sig.limitHit) {
      docIssues.push(mkIssue("nolimit", null, short(last, 70),
        "한계와 다음 단계가 없습니다. 현직 면접관은 ‘이 분석의 한계는 무엇인가요?’를 거의 반드시 묻고, 문서에 답이 없으면 그 자리에서 처음 생각하는 지원자로 보입니다.",
        "마지막 장에 ‘한계 / 다음 단계’ 두 줄을 넣으세요. 한계는 데이터·기간·방법에서 찾으면 됩니다.",
        "한계: [3개월] 데이터로 [계절성]을 통제하지 못했습니다. 다음 단계: [전년 동월] 데이터를 확보해 계절 조정 후 재분석하고, [코호트 기준]을 [00]으로 바꿔 확인하겠습니다.",
        "한계를 먼저 말하는 지원자를 현직 면접관은 신뢰합니다. 한계가 없는 분석은 자기 검증을 안 한 분석으로 보입니다."));
    }

    if (doc.blocks.length >= 3 && !sig.summaryHit) {
      docIssues.push(mkIssue("nosummary", null, short(first, 70),
        "요약 장이 없습니다. 현직자는 보통 3~5분 안에 훑기 때문에 첫 장에서 목적·결과·제안이 잡히지 않으면 뒤는 읽지 않습니다.",
        "프로젝트마다 1장 요약을 맨 앞에 두세요. 배경·문제·데이터·핵심 발견 3개·최종 판단·본인 기여, 여섯 칸이면 충분합니다.",
        "1장 요약: 배경 1줄 / 문제 1줄 / 데이터([기간], [규모]) / 핵심 발견 3개 / 최종 판단 / 본인 기여. 이 여섯 칸으로 첫 장을 채웁니다.",
        "현직자는 요약 장이 없으면 결론을 찾느라 문서를 접게 됩니다."));
    }

    if (!has(RE.jobMatch, t) && !sig.roleHit) {
      docIssues.push(mkIssue("jobsignal", null, short(first, 70),
        "지원 직무·산업과 이 프로젝트를 잇는 문장이 없습니다. 현직자는 첫 장에서 ‘우리 일을 바로 할 수 있나’를 먼저 봅니다.",
        "첫 장에 ‘지원 직무에서 반복되는 업무 → 그 업무에서 판단하는 것 → 그래서 이 데이터를 골랐다’ 세 문장을 넣으세요.",
        "이커머스 그로스 직무에서 매주 채널별 신규 고객 획득 비용을 비교하는 일을 한다면, 이 분석은 [채널별 CAC]를 같은 기준으로 비교하는 판단 구조를 보여줍니다.",
        "현직자는 ‘우리 회사 일을 이 사람이 바로 할 수 있나’를 첫 장에서 확인합니다."));
    }

    docIssues.forEach(function (i) {
      if (/^(noproblem|nocontrib|nolimit|nosummary|noaction|jobsignal|nodatasrc|nocontrol|noimpact|nobaselinemodel)$/.test(i.rule)) { i.quote = ""; i.before = ""; }
    });
    docIssues.sort(function (a, b) { return b.weight - a.weight; });
    docIssues = docIssues.slice(0, 6);

    /* 페이지·구간별 가점 포인트 */
    var blockPositives = {};
    doc.blocks.forEach(function (b, bi) {
      var labels = [];
      POSITIVE_DEFS.forEach(function (p) {
        if (p.id === "title" || p.id === "nontutorial") return;
        for (var si = 0; si < b.sentences.length; si++) {
          if (has(p.re, b.sentences[si])) { labels.push(p.label); break; }
        }
      });
      blockPositives[bi] = labels.slice(0, 3);
    });

    /* Before → After: 규칙별로 가장 강한 것 하나씩 */
    var byRule = {};
    docIssues.concat(all).forEach(function (i) {
      if (!byRule[i.rule] || byRule[i.rule].weight < i.weight) byRule[i.rule] = i;
    });
    var rewrites = Object.keys(byRule).map(function (k) { return byRule[k]; });
    rewrites.sort(function (a, b) { return b.weight - a.weight; });
    rewrites = rewrites.slice(0, 6);

    return { docIssues: docIssues, blockIssues: blockIssues, blockPositives: blockPositives, allIssues: all, rewrites: rewrites };
  }

  /* ---------------------------------------------------------
     현직자 1차 훑기 6가지
     --------------------------------------------------------- */
  function buildViewpoints(doc) {
    var s = doc.signals || {};
    var issues = (doc.docIssues || []).concat(doc.allIssues || []);
    function issueCount(rules) {
      return issues.filter(function (i) { return rules.indexOf(i.rule) > -1; }).length;
    }
    function firstQuote(rules) {
      for (var k = 0; k < issues.length; k++) if (rules.indexOf(issues[k].rule) > -1 && issues[k].quote) return issues[k].quote;
      return "";
    }
    var out = [];

    // 1. 문제 정의 → KPI·의사결정
    var p1 = (s.decisionHit ? 1 : 0) + (s.kpiLinkHit ? 1 : 0);
    out.push({
      id: "problemKpi", short: "문제→KPI",
      title: "문제 정의가 KPI·의사결정으로 이어지는가",
      status: p1 >= 2 ? "pass" : p1 >= 1 || s.problemHit ? "partial" : "fail",
      comment: p1 >= 2
        ? "‘누가 무엇을 정하는 분석인가’와 어떤 KPI에 걸리는지가 보입니다. 현직자는 첫 장에서 이 연결을 찾습니다."
        : p1 === 1
          ? "문제는 보이지만 어떤 의사결정·KPI로 이어지는지가 약합니다. ‘이 분석으로 누가 무엇을 정하는가’를 첫 장에 붙이세요."
          : "분석 목적이 ‘인사이트 도출’ 수준입니다. 현직자는 ‘그래서 무엇을 정하는데?’에서 멈춥니다.",
      evidence: firstSentenceBy(doc, RE.decision) || firstSentenceBy(doc, RE.problem) || firstRealSentence(doc)
    });

    // 2. 비교 기준
    var b = s.baselineCnt || 0;
    out.push({
      id: "baseline", short: "비교 기준",
      title: "비교 기준(베이스라인·대조군·전후)이 있는가",
      status: (b >= 2 || s.controlHit) ? "pass" : (b === 1 || s.prePostHit) ? "partial" : "fail",
      comment: (b >= 2 || s.controlHit)
        ? "숫자가 좋은지 나쁜지 판단할 비교 기준이 문서 안에 있습니다. 현직자는 이 기준으로 성과의 크기를 가늠합니다."
        : (b === 1 || s.prePostHit)
          ? "비교 기준이 일부만 있습니다. 핵심 수치마다 기준을 붙여야 현직자 면접에서 방어됩니다."
          : "기준 없는 수치는 현직자에게 정보가 아니라 배경 그림입니다. 전월·전년·업종 평균·대조군 중 하나를 붙이세요.",
      evidence: firstBaselineSentence(doc) || firstSentenceBy(doc, RE.prePost) || ""
    });

    // 3. 사실과 추론, 상관과 인과
    var causalCnt = issueCount(["causal", "corrclaim"]);
    var st3 = s.inferHit && causalCnt === 0 ? "pass" : ((s.inferHit && causalCnt <= 1) || causalCnt === 0 ? (s.causeHit || s.meaningHit ? "partial" : "fail") : "fail");
    if (causalCnt >= 2) st3 = "fail";
    out.push({
      id: "factInfer", short: "사실·추론",
      title: "사실과 추론, 상관과 인과를 구분했는가",
      status: st3,
      comment: st3 === "pass"
        ? "확인된 사실과 추정을 나눠 쓴 문서는 현직 면접에서 신뢰를 얻습니다."
        : st3 === "partial"
          ? "일부 수치가 원인으로 단정됐거나 추론 구분이 약합니다. 현직 면접관은 ‘인과인가요, 상관인가요?’를 바로 묻습니다."
          : "원인을 단정했는데 이를 뒷받침할 검증이 없습니다. 현직 면접에서 가장 먼저 반격당하는 지점입니다.",
      evidence: firstQuote(["causal", "corrclaim"]) || firstSentenceBy(doc, RE.inferWord) || ""
    });

    // 4. 실행 제안
    var ac = (s.actionHit ? 1 : 0) + (s.targetHit ? 1 : 0) + (s.timingHit ? 1 : 0) + (s.kpiHit ? 1 : 0);
    var st4 = ac >= 4 ? "pass" : ac >= 2 ? "partial" : "fail";
    out.push({
      id: "action", short: "실행 4요소",
      title: "누가 무엇을 언제, 어떤 지표로 확인하는가",
      status: st4,
      comment: st4 === "pass"
        ? "대상·시점·실행·확인 지표가 한 쌍으로 있습니다. 현직자가 ‘내일 출근하면 할 일’로 읽습니다."
        : st4 === "partial"
          ? "제안은 있지만 대상·시점·확인 지표 중 빠진 칸이 있습니다. 네 칸을 다 채워야 실행 제안으로 인정됩니다."
          : "‘노력해야 합니다’ 수준의 제안은 현직자에게 소망으로 읽힙니다.",
      evidence: (function () {
        for (var ai = 0; ai < doc.sentences.length; ai++) {
          var as = doc.sentences[ai].s;
          if (isActionProposal(as) && has(RE.num, as)) return as;
        }
        return firstQuote(["vagueaction", "noaction"]) || firstSentenceBy(doc, /(우선순위를?\s*정|발송합니다|발송한다|도입|전환|적용|캠페인|프로모션|실행합니다|실행한다)/) || "";
      })()
    });

    // 5. 비즈니스 임팩트
    var st5 = s.impactHit ? "pass" : (s.impactWordHit || s.kpiHit ? "partial" : "fail");
    out.push({
      id: "impact", short: "임팩트",
      title: "결과가 비즈니스 임팩트로 번역됐는가",
      status: st5,
      comment: st5 === "pass"
        ? "분석 결과가 매출·비용·전환·유지 같은 비즈니스 숫자로 이어져 있습니다. 현직자는 이 번역을 가장 무겁게 봅니다."
        : st5 === "partial"
          ? "비즈니스 용어는 있지만 숫자로 연결된 임팩트가 약합니다. ‘이 변화가 어떤 KPI를 얼마나 움직이는가’를 붙이세요."
          : "분석 결과가 비즈니스 수치로 연결되지 않아 현직자에게 ‘그래서 뭐?’로 남습니다.",
      evidence: bestImpactSentence(doc) || firstSentenceWithBoth(doc, RE.kpi, RE.num) || ""
    });

    // 6. 한계·가정·검증
    var st6 = (s.limitHit && (s.nextHit || s.verifyHit)) ? "pass" : (s.limitHit || s.verifyHit || s.altHit) ? "partial" : "fail";
    out.push({
      id: "limit", short: "한계·검증",
      title: "한계·가정·검증 근거를 밝혔는가",
      status: st6,
      comment: st6 === "pass"
        ? "한계와 다음 검증까지 문서에 있습니다. 한계를 먼저 말할 수 있는 지원자는 현직 면접에서 가장 신뢰를 얻습니다."
        : st6 === "partial"
          ? "한계나 검증 언급은 있지만 다음 단계로 이어지지 않았습니다. ‘그래서 다음에 무엇을 확인할 것인가’를 붙이세요."
          : "한계가 없는 분석은 현직자에게 ‘자기 분석을 비판적으로 보지 못했다’로 읽힙니다.",
      evidence: firstLimitSentence(doc) || firstSentenceBy(doc, RE.verify) || ""
    });

    var label = { pass: "통과", partial: "보완 필요", fail: "누락" };
    out.forEach(function (v) { v.statusLabel = label[v.status]; });
    return out;
  }

  /* ---------------------------------------------------------
     면접 압박 질문: 현직 면접관 스타일 + 꼬리질문
     --------------------------------------------------------- */
  function buildQuestions(doc) {
    var map = {};
    (doc.docIssues || []).concat(doc.allIssues || []).forEach(function (i) { if (!map[i.rule]) map[i.rule] = i; });
    var info = doc.info || {};
    var role = info.roleLabel || "지원 직무";
    var t = doc.text.toLowerCase();
    var qs = [];

    function add(text, intent, points, evidence, followups, kind) {
      qs.push({
        text: text,
        intent: intent,
        points: points || [],
        evidence: evidence || "",
        followups: followups || [],
        kind: kind || "허점 파고들기"
      });
    }
    function dupQ(text) {
      return qs.some(function (q) { return q.text === text; });
    }

    if (map.tutorial) {
      add("‘" + short(map.tutorial.quote, 28) + "’. 이 공개 예제를 고른 이유가 있나요? 지원 직무 데이터로 같은 분석을 한다면 무엇을 먼저 바꾸시겠습니까?",
        "현직자는 같은 공개 예제를 수십 번 봤습니다. 데이터 선택 기준과 직무 연결을 봅니다.",
        ["튜토리얼 대신 지원 산업 데이터를 고른 이유", "같은 분석을 실데이터로 옮길 때 바뀌는 전처리·기준", "원천 데이터를 직접 다뤄 본 경험"],
        map.tutorial.quote,
        ["지원 회사 데이터가 있다면 어떤 테이블부터 보겠습니까?", "정제되지 않은 원천 데이터를 다뤄 본 경험은?", "이 예제에서 배운 것을 실무에 어떻게 옮기겠습니까?"],
        "선택 근거");
    }

    if (map.nobase || map.nocontrol) {
      var nb = map.nobase || map.nocontrol;
      add("‘" + short(nb.quote || "핵심 수치", 24) + "’. 이 수치가 높은지 낮은지 판단할 기준은 무엇이었나요? 업종 평균이나 전년 대비는 확인해 보셨습니까?",
        "숫자를 읽고 판단까지 갔는지 봅니다. 기준 없는 수치는 현직 면접에서 가장 먼저 무너집니다.",
        ["비교 집단(전월·전년 동월·업종 평균·상위 20%·대조군)과 그 기준을 고른 이유", "분석 기간과 제외 조건(반품·중복 계정·테스트 주문)", "기준이 없을 때의 대안(내부 과거 데이터로 기준 만들기)"],
        nb.quote,
        ["그 기준을 고른 이유는 무엇입니까?", "업종 평균을 구할 수 없었다면 무엇과 비교하셨겠습니까?", "기간이나 제외 조건을 바꾸면 결론이 달라집니까?"]);
    }

    if (map.causal || map.corrclaim) {
      var cc = map.causal || map.corrclaim;
      add("‘" + short(cc.quote, 26) + "’. 이건 상관관계인가요, 인과관계인가요? 인과라고 보는 근거가 있다면 무엇입니까?",
        "상관을 인과로 바꿔 말하지 않는지 봅니다. 현직 면접관이 가장 자주 던지는 반격 질문입니다.",
        ["상관과 인과를 구분한 설명", "통제한 변수와 배제하지 못한 교란 변수", "인과를 확인할 실험·추가 데이터"],
        cc.quote,
        ["역방향 가능성(예: 결과가 원인일 가능성)은 배제했습니까?", "통제하지 못한 교란 변수는 무엇입니까?", "인과를 확인하려면 어떤 실험이나 데이터가 더 필요합니까?"]);
    }

    if (map.statclaim) {
      add("‘유의미하다’고 쓰셨는데, 검정 방법과 p값, 표본 수는 무엇이었나요?",
        "통계 용어를 습관적으로 쓰는지, 검정 결과를 이해하는지 봅니다.",
        ["검정 방법과 유의수준", "p값·효과 크기·신뢰구간", "표본 수와 검정 전제(독립성·정규성)"],
        map.statclaim.quote,
        ["효과 크기와 신뢰구간은 얼마입니까?", "표본을 바꾸면 결론이 유지됩니까?", "검정 전제가 깨지면 어떤 대안 검정을 쓰겠습니까?"],
        "검증 근거");
    }

    if (map.nometricdef) {
      add("‘" + short(map.nometricdef.quote, 22) + "’. 이 지표의 분모는 무엇이고, 반품이나 중복 계정은 어떻게 처리하셨나요?",
        "지표 정의를 본인이 세웠는지 봅니다. 남이 만든 대시보드를 읽은 사람과 직접 정의한 사람이 여기서 갈립니다.",
        ["분자·분모 정의와 계산식", "기간·제외 조건·중복 처리", "정의를 바꾸면 결론이 달라지는지 검증한 결과"],
        map.nometricdef.quote,
        ["정의를 바꾸면 결론이 달라집니까?", "이 정의를 고른 이유는 무엇입니까?", "다른 팀이 쓰는 같은 이름의 지표와 정의가 같습니까?"],
        "지표 정의");
    }

    if (map.toolonly || map.nocontrib) {
      add("툴은 나열되어 있는데, 이 판단 중 본인이 결정한 것은 무엇입니까?",
        "기여도와 판단의 깊이를 봅니다. 툴 나열로 답하면 점수가 되지 않습니다.",
        ["본인이 정한 기준·제외 조건·지표 정의 2가지", "팀에서 의견이 갈렸던 지점과 설득 과정", "본인 판단이 결과를 어떻게 바꿨는지"],
        map.nocontrib ? map.nocontrib.quote : (map.toolonly ? map.toolonly.quote : ""),
        ["본인이 정한 제외 기준이나 가설은 무엇이었습니까?", "SQL·Python으로 직접 짠 부분은 어디까지입니까?", "그 기준을 바꾸면 수치가 어떻게 변합니까?"],
        "본인 기여");
    }

    if (map.vagueaction || map.noaction) {
      add("그래서 다음 주 월요일에 무엇을 하시겠습니까? 예산이 없다면요?",
        "실행 제안이 현실적인지 봅니다. ‘마케팅 강화’로 답하면 여기서 끝납니다.",
        ["대상 세그먼트와 규모(명/건)", "채널·시점·실행 내용", "성과 확인 지표와 측정 시점(예: 4주 뒤 재구매율)"],
        map.vagueaction ? map.vagueaction.quote : (map.noaction ? map.noaction.quote : ""),
        ["대상 고객 규모는 몇 명입니까?", "어떤 채널과 문구로 실행합니까?", "효과가 없으면 언제, 무엇을 보고 중단하시겠습니까?"],
        "실행 가능성");
    }

    if (map.noimpact) {
      add("이 결과가 매출·비용·전환율 중 무엇을 얼마나 바꿉니까? 숫자로 계산해 보셨나요?",
        "분석 결과를 비즈니스 언어로 번역할 수 있는지 봅니다. 현직자는 여기서 지원자의 실무 감각을 판단합니다.",
        ["영향을 받는 KPI와 변화량", "계산에 쓴 가정과 근거", "임팩트가 가장 큰 세그먼트"],
        map.noimpact.quote,
        ["그 금액은 어떻게 계산했습니까?", "가장 먼저 실행할 하나만 고른다면 무엇입니까?", "측정하지 못한 효과는 무엇입니까?"],
        "비즈니스 임팩트");
    }

    if (map.nolimit) {
      add("이 분석의 가장 큰 한계는 무엇이고, 데이터가 하나 더 있었다면 무엇을 보시겠습니까?",
        "자기 분석의 경계를 아는지 봅니다. 한계를 먼저 말하는 지원자는 현직 면접에서 신뢰를 얻습니다.",
        ["통제하지 못한 요인(기간·계절성·표본)", "결론이 뒤집힐 조건", "다음 분석으로 이어지는 한 단계"],
        map.nolimit.quote,
        ["결론이 뒤집힐 조건은 무엇입니까?", "가정 중 가장 자신 없는 것은 무엇입니까?", "다음 분석으로 이어지는 한 단계는 무엇입니까?"],
        "한계·자기 검증");
    }

    if (map.nodatasrc) {
      add("이 데이터는 어디서, 언제부터 언제까지, 몇 건을 봤습니까? 제외한 데이터는 무엇입니까?",
        "데이터를 정확히 이해하고 다뤘는지 봅니다. 출처와 기간을 모르는 지원자는 실무에서 분석을 신뢰받지 못합니다.",
        ["데이터 출처와 수집 기간", "전체 건수와 분석 대상 표본", "제외·결측 처리 기준"],
        map.nodatasrc.quote,
        ["표본이 전체를 대표합니까?", "결측·이상치는 어떻게 처리했습니까?", "같은 기간 데이터를 다시 뽑으면 같은 결과가 나옵니까?"],
        "데이터 이해");
    }

    if (map.nobaselinemodel) {
      add("정확도(AUC) 숫자가 좋아 보이는데, 기준선 모델 대비 얼마나 좋은가요? 클래스 불균형은 어떻게 처리했습니까?",
        "모델 성능을 절대 숫자로만 보지 않는지, 기준선과 오분류 비용을 이해하는지 봅니다.",
        ["비교한 기준선 모델과 개선폭", "정밀도·재현율과 클래스 불균형 처리", "오분류 비용이 큰 방향과 임계값 선택"],
        firstSentenceBy(doc, RE.modelMetric) || "",
        ["왜 그 모델을 골랐습니까?", "정밀도와 재현율은 각각 얼마입니까?", "오분류 비용이 큰 쪽은 어디입니까?"],
        "모델 판단");
    }

    if (map.noproblem || map.jobsignal) {
      add("이 프로젝트를 왜 시작하셨고, 어떤 회의에서 어떤 결정을 돕는 분석이었나요?",
        "분석이 업무·의사결정과 연결되는지 봅니다. 포트폴리오가 결과물 모음으로 읽히는 지원자에게 가장 먼저 나오는 질문입니다.",
        ["의사결정 주체·상황(누가, 어떤 회의에서)", "검증 가능한 질문 2~3개", "지원 직무에서 같은 판단을 어디에 쓰는지"],
        map.noproblem ? map.noproblem.quote : (map.jobsignal ? map.jobsignal.quote : ""),
        ["그 결정을 지금 내려야 하는 이유는 무엇입니까?", "지원 직무에서 같은 판단을 어디에 씁니까?", "이 데이터로 답할 수 없는 질문은 무엇입니까?"],
        "문제 정의");
    }

    if ((map.nosummary || map.titleonly) && qs.length < 4) {
      add("첫 장과 장표 제목만 읽고 이 프로젝트의 결론을 말할 수 있습니까? 이 장표의 제목을 결론 한 문장으로 바꾸면 무엇입니까?",
        "3~5분 훑기에서 결론이 잡히는 문서인지 봅니다. 현직자는 제목만 읽고 읽을지를 결정합니다.",
        ["첫 장 요약의 핵심 결론 3줄", "장표 제목을 결론 문장으로 바꾼 예", "가장 중요한 발견 하나"],
        map.titleonly ? map.titleonly.quote : (map.nosummary ? map.nosummary.quote : ""),
        ["채용 담당자가 30초 안에 봐야 할 세 문장은 무엇입니까?", "가장 중요한 발견 하나만 남긴다면 무엇입니까?", "이 장을 빼면 어떤 논리가 끊깁니까?"],
        "요약·메시지");
    }

    /* 문서에 나온 기법에 붙는 질문 */
    if (qs.length < 5 && /(a\/b|ab\s*테스트|실험군|대조군|홀드아웃)/i.test(t)) {
      add("실험 기간과 표본 크기는 어떻게 정했나요? 중간에 결과를 보고 중단하지 않은 이유는요?",
        "실험 설계를 이해하고 있는지 봅니다. 표본 크기를 감으로 정한 지원자는 여기서 갈립니다.",
        ["최소 표본 크기 계산 근거", "실험 기간과 외부 요인 통제", "중간 확인 금지와 판정 기준"],
        firstSentenceBy(doc, /(a\/b|실험|대조군|표본)/i) || "",
        ["최소 검출 효과는 얼마로 잡았습니까?", "실험 기간에 행사나 계절성은 없었습니까?", "결과가 목표에 못 미치면 다음 수는 무엇입니까?"],
        "실험 설계");
    } else if (qs.length < 5 && /(회귀|랜덤포레스트|xgboost|lightgbm|머신러닝|모델링|정확도|auc|f1)/i.test(t)) {
      add("왜 그 모델을 골랐고, 성능 지표로 그것을 고른 이유는 무엇인가요?",
        "모델 선택이 문제 정의와 맞는지 봅니다.",
        ["비교한 대안 모델과 기준선(baseline)", "지표 선택 이유(불균형·비용)", "실무에서 그 성능이 충분한 근거"],
        firstSentenceBy(doc, /(회귀|랜덤포레스트|xgboost|lightgbm|머신러닝|모델링|정확도|auc|f1)/i) || "",
        ["다른 모델과 성능을 비교한 표가 있습니까?", "이 모델을 실무에 배포하면 어떤 비용·속도 문제가 있습니까?", "설명 가능성이 필요한 업무라면 어떻게 대응하시겠습니까?"],
        "모델 선택");
    } else if (qs.length < 5 && /(코호트|리텐션|유지율|재구매)/.test(t)) {
      add("코호트 기준일은 왜 그렇게 잡았나요? 기준을 바꾸면 결론이 달라지나요?",
        "지표 설계의 민감도를 이해하는지 봅니다.",
        ["코호트 기준과 기간 설정 이유", "기준 변경 시 수치 변화", "의사결정에 미치는 영향"],
        firstSentenceBy(doc, /(코호트|리텐션|유지율|재구매)/) || "",
        ["30일 대신 60일로 잡으면 재구매율은 어떻게 바뀝니까?", "첫 구매 기준과 가입 기준 중 왜 그것을 골랐습니까?", "코호트 나이가 다른 집단을 비교할 때는 어떻게 보정합니까?"],
        "지표 설계");
    }

    /* 여유가 있으면 현직자 관점의 대안·한계 질문으로 5개 채움 */
    var fillers = [
      {
        text: "이 분석에서 내린 판단 중 가장 자신 있는 것과 가장 자신 없는 것을 하나씩 말씀해 주세요. 그 이유도 함께요.",
        intent: "자기 분석을 메타인지하는지 봅니다. 현직자는 강점보다 약점을 정확히 아는 지원자를 신뢰합니다.",
        points: ["가장 자신 있는 판단과 근거 수치", "가장 자신 없는 판단과 그 이유", "그 불확실성을 줄이려는 다음 확인"],
        followups: ["가장 자신 없는 부분을 지금 바로 보완한다면 무엇을 먼저 하시겠습니까?", "면접관이 그 약점을 반대로 물으면 어떻게 답하시겠습니까?", "그 판단을 팀원이 반대하면 어떻게 설득하시겠습니까?"],
        kind: "메타 판단"
      },
      {
        text: "같은 문제를 다른 방법으로 풀었다면 무엇이었을까요? 왜 이 방법을 골랐습니까?",
        intent: "대안을 비교하고 방법을 선택한 근거가 있는지 봅니다.",
        points: ["비교한 대안 분석 방법", "이 방법을 고른 기준(기간·비용·정확도)", "버린 대안의 약점"],
        followups: ["그 대안과 결과가 달라지면 무엇을 믿으시겠습니까?", "시간이 절반이었다면 어떤 방법을 쓰겠습니까?", "모델·분석 기법이 아니라 문제 정의를 바꾼다면 어떻게 바꾸시겠습니까?"],
        kind: "대안·선택 근거"
      },
      {
        text: "이 분석을 우리 팀에서 내일 바로 쓴다면 어디까지 그대로 쓸 수 있고, 무엇을 다시 해야 합니까?",
        intent: "실무 적용 한계를 스스로 아는지 봅니다. 분석이 회사 데이터·조직 제약에서 어떻게 달라지는지가 핵심입니다.",
        points: ["그대로 쓸 수 있는 부분과 다시 해야 할 부분", "회사 데이터 스키마·권한에서 달라질 지점", "재현·자동화 방법"],
        followups: ["우리 회사 데이터의 기준일이 다르면 수치가 어떻게 바뀝니까?", "권한 때문에 받을 수 없는 데이터는 어떻게 대신 보겠습니까?", "분석을 자동화해 매주 돌리려면 무엇이 필요합니까?"],
        kind: "실무 적용 한계"
      },
      {
        text: "이 결과에 반대하는 사람이 있다면 어떤 반론을 하겠습니까? 그 반론에 어떻게 답하시겠습니까?",
        intent: "반대 해석과 교란 요인을 생각했는지 봅니다.",
        points: ["가장 강한 반론 하나", "반론을 확인할 데이터", "그래도 결론이 유지되는 조건"],
        followups: ["그 반론이 맞다면 제안은 어떻게 바뀝니까?", "어떤 결과가 나오면 자신의 결론을 버리시겠습니까?", "반론을 확인할 가장 싼 방법은 무엇입니까?"],
        kind: "반론·교란 요인"
      },
      {
        text: "예산이 절반이라면 제안 중 무엇을 먼저 하고, 무엇을 포기하시겠습니까?",
        intent: "우선순위와 실무 판단을 봅니다. 현직자는 제안의 순서와 포기 기준을 봅니다.",
        points: ["1순위 실행과 그 이유", "포기할 제안과 조건", "효과를 가장 싸게 확인하는 방법"],
        followups: ["가장 적은 비용으로 확인할 수 있는 선행 지표는 무엇입니까?", "우선순위를 가르는 기준은 무엇입니까?", "포기한 제안을 다시 꺼낼 조건은 무엇입니까?"],
        kind: "우선순위·제약"
      },
      {
        text: "이 프로젝트에서 숫자 하나만 기억하게 하려면 어떤 숫자를 고르시겠습니까? 그 숫자가 나온 정의와 한계도 함께 설명해 주세요.",
        intent: "핵심 지표를 고르고 방어할 수 있는지 봅니다.",
        points: ["대표 숫자 하나", "그 숫자의 정의·기간·비교 기준", "그 숫자가 가지는 한계"],
        followups: ["그 숫자를 반대할 사람의 질문 첫 마디는 무엇일까요?", "그 숫자로 무엇을 결정할 수 있습니까?", "다른 팀이 같은 숫자를 다르게 계산하면 어떻게 맞추시겠습니까?"],
        kind: "핵심 지표 방어"
      }
    ];
    var fi = 0;
    while (qs.length < 5 && fi < fillers.length) {
      var f = fillers[fi++];
      add(f.text, f.intent, f.points, "", f.followups, f.kind);
    }

    return qs.slice(0, 5);
  }

  /* ---------------------------------------------------------
     6. 링크 점검 (CORS 제약 안내 + 구조·플랫폼 팁)
     --------------------------------------------------------- */
  function checkUrl(raw) {
    var items = [];
    var tips = [];
    var url;
    try { url = new URL(String(raw).trim()); }
    catch (e) { return { ok: false, items: [{ ok: false, label: "주소 형식", note: "http:// 또는 https://로 시작하는 전체 주소를 넣어 주세요." }], tips: [], platform: "" }; }

    var host = url.hostname.replace(/^www\./, "");
    var platform = "";
    var platformTips = {
      "notion.site": "노션은 ‘웹에 게시(Publish)’ 상태여야 다른 사람이 열 수 있습니다. 공유 → 웹에 게시 → 링크 복사로 만든 주소를 쓰세요. 표·토글로 접어 둔 내용은 화면에서 복사해 이 도구에 붙여넣으면 본문까지 진단합니다.",
      "notion.so": "노션 페이지는 공개 설정이 ‘웹에 게시’여야 열립니다. 링크 권한을 확인하고, 접힌 토글 안의 내용은 복사해 붙여넣어 주세요.",
      "github.io": "README 첫 화면에 결론 3줄(무엇을 확인했고, 어떻게 확인했고, 그래서 무엇을 제안하는지)을 넣으세요. 노트북 파일만 있으면 채용 담당자는 열지 않습니다.",
      "github.com": "저장소 첫 화면의 README가 곧 표지입니다. 실행 방법보다 결론과 지표를 먼저 쓰세요.",
      "brunch.co.kr": "브런치 글은 모바일에서 열어 첫 화면에 결론이 보이는지 확인하세요. 이미지 안에만 있는 표는 검색도 복사도 되지 않습니다.",
      "tistory.com": "티스토리는 모바일 스킨에서 표가 잘리는 경우가 많습니다. 지원용으로는 PDF 한 장을 함께 두는 편이 안전합니다.",
      "velog.io": "벨로그는 코드 중심으로 읽힙니다. 글 첫머리에 문제 정의와 결론을 먼저 두세요.",
      "figma.com": "피그마는 ‘보기(view)’ 권한으로 공유해야 열립니다. 발표 순서대로 프레임을 정렬하고, 첫 프레임에 요약을 두세요.",
      "docs.google.com": "구글 문서·시트는 ‘링크가 있는 모든 사용자 보기’가 아니면 채용 담당자가 열 수 없습니다. 권한을 확인하거나 PDF로 내려 업로드하세요.",
      "drive.google.com": "드라이브 링크는 권한 요청 화면이 뜨면 열리지 않는 것과 같습니다. PDF로 내려받아 이 화면에 업로드하면 본문까지 진단합니다.",
      "canva.com": "캔바는 ‘보기’ 링크로 공유하고, PDF로 내려 업로드하면 문장 단위 진단까지 됩니다."
    };
    Object.keys(platformTips).forEach(function (k) {
      if (host === k || host.slice(-(k.length + 1)) === "." + k) { platform = k; tips.push(platformTips[k]); }
    });
    if (!platform) {
      tips.push("직접 만든 페이지라면 로그인 없이 열리는지 시크릿 창에서 확인하세요. 열리지 않으면 채용 담당자에게도 열리지 않습니다.");
    }

    items.push({ ok: url.protocol === "https:", label: "https 주소", note: url.protocol === "https:" ? "보안 연결 주소입니다." : "http 주소는 브라우저가 경고를 띄울 수 있습니다. https로 바꿔 주세요." });

    var pathDepth = url.pathname.split("/").filter(Boolean).length;
    items.push({
      ok: pathDepth <= 3,
      label: "주소 길이·깊이",
      note: pathDepth <= 3 ? "짧은 주소라 공유와 기억에 불리하지 않습니다." : "주소가 깊습니다. 채용 담당자가 열었을 때 첫 화면이 어디인지 헷갈릴 수 있으니 첫 페이지 주소를 쓰세요."
    });

    var noise = [];
    url.searchParams.forEach(function (v, k) { if (/^(utm_|fbclid|gclid|ref|source|share)/i.test(k)) noise.push(k); });
    items.push({
      ok: noise.length === 0,
      label: "추적 파라미터",
      note: noise.length ? noise.join(", ") + " 같은 파라미터가 붙어 있습니다. 지우면 주소가 짧아지고 복사했을 때 깔끔합니다." : "불필요한 파라미터가 없습니다."
    });

    if (/^(bit\.ly|url\.kr|me2\.do|t\.co|han\.gl)$/.test(host)) {
      items.push({ ok: false, label: "단축 주소", note: "단축 주소는 어디로 연결되는지 보이지 않아 클릭률이 떨어집니다. 원래 주소를 쓰세요." });
    }
    if (/\.(pdf)$/i.test(url.pathname)) {
      items.push({ ok: true, label: "PDF 링크", note: "PDF라면 아래 ‘PDF 업로드’로 올리는 편이 정확합니다. 문장 단위 진단까지 됩니다." });
    }
    if (/(\d{2,3}[-.]?\d{3,4}[-.]?\d{4})/.test(url.pathname + url.search)) {
      items.push({ ok: false, label: "개인정보 의심", note: "주소에 전화번호로 보이는 숫자가 있습니다. 지원용 링크에는 개인 연락처를 넣지 마세요." });
    }
    items.push({ ok: true, label: "공개 여부", note: "브라우저에서는 링크 내용을 직접 열어 볼 수 없습니다(보안 정책). 시크릿 창에서 로그아웃 상태로 열리는지 한 번 확인해 주세요." });

    return { ok: true, items: items, tips: tips, platform: platform, url: url.href };
  }

  /* ---------------------------------------------------------
     7. 종합 분석
     --------------------------------------------------------- */
  function analyze(text, opts) {
    opts = opts || {};
    var raw = String(text || "").replace(/\r\n?/g, "\n");
    if (raw.length > 60000) raw = raw.slice(0, 60000);
    var pages = splitPages(raw);
    var blocks = makeBlocks(pages);
    var sentences = [];
    blocks.forEach(function (b) {
      b.sentences.forEach(function (s) { sentences.push({ s: s, block: b.index }); });
    });
    var doc = {
      text: raw,
      pages: pages.length,
      blocks: blocks,
      sentences: sentences,
      stats: statsOf(blocks, sentences),
      info: opts.info || {},
      mode: opts.mode || "text",
      url: opts.url || "",
      hasText: raw.replace(/\s/g, "").length >= 100
    };
    doc.signals = collectSignals(doc);
    var res = collectIssues(doc);
    doc.docIssues = res.docIssues;
    doc.blockIssues = res.blockIssues;
    doc.blockPositives = res.blockPositives;
    doc.allIssues = res.allIssues;
    doc.rewrites = res.rewrites;
    doc.checks = buildChecks(doc, doc.signals);
    doc.positives = buildPositives(doc);
    doc.scored = scoreDoc(doc, res.docIssues.concat(res.allIssues || []));
    doc.total = doc.scored.reduce(function (a, c) { return a + c.p; }, 0);
    doc.grade = gradeOf(doc.total);
    doc.viewpoints = buildViewpoints(doc);
    doc.questions = buildQuestions(doc);
    doc.link = doc.url ? checkUrl(doc.url) : null;
    return doc;
  }

  var PDF_CDNS = [
    { js: "vendor/pdfjs/pdf.min.js", worker: "vendor/pdfjs/pdf.worker.min.js" },
    { js: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", worker: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js" },
    { js: "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js", worker: "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js" },
    { js: "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js", worker: "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js" }
  ];
  var pdfLoading = null;

  return {
    CRITERIA: CRITERIA,
    analyze: analyze,
    checkUrl: checkUrl,
    gradeOf: gradeOf,
    mount: mount
  };

  /* =========================================================
     UI (브라우저에서만)
     ========================================================= */
  function mount() {
    var app = document.getElementById("pd-app");
    if (!app) return;

    var slot = app.querySelector("[data-pd-form-slot]");
    var out = document.getElementById("pd-result");
    if (!slot || !out) return;

    var SAMPLE = [
      "프로젝트 1. 타이타닉 생존자 예측 분석",
      "데이터 분석을 통해 인사이트를 도출하고자 타이타닉 데이터를 분석했습니다. 다양한 알고리즘을 비교하기 위해 여러 가지 분석을 진행했습니다.",
      "데이터 전처리 및 모델링",
      "결측치를 평균으로 대체하고 이상치를 제거했습니다. Python, pandas, scikit-learn, Tableau를 사용했습니다. 랜덤포레스트 모델의 정확도는 82%로 높게 나타났습니다.",
      "분석 결과",
      "남성 생존율은 18.9%, 여성 생존율은 74.2%로 여성의 생존율이 훨씬 높았습니다. 1등석 승객의 생존율은 63%로 가장 높았습니다. 이는 여성과 1등석 승객에게 구조 우선순위가 있었기 때문입니다.",
      "시각화 차트",
      "연령별 생존율 차트, 객실 등급별 생존율 차트, 성별 생존율 차트를 만들었습니다.",
      "실행 제안",
      "다양한 분석 결과를 바탕으로 고객 만족도를 강화하고 마케팅을 활성화하기 위해 노력해야 합니다. 추가 분석이 필요합니다.",
      "느낀 점",
      "이번 프로젝트를 통해 데이터 분석의 중요성을 많이 배웠고, 분석 역량이 성장했다고 느꼈습니다."
    ].join("\n\n");

    slot.innerHTML =
      '<form class="pd-form" novalidate>' +
        '<div class="pd-tabs" role="tablist" aria-label="입력 방법">' +
          '<button type="button" class="pd-tab is-active" data-pd-tab="text" role="tab" aria-selected="true">본문 붙여넣기</button>' +
          '<button type="button" class="pd-tab" data-pd-tab="link" role="tab" aria-selected="false">링크</button>' +
          '<button type="button" class="pd-tab" data-pd-tab="pdf" role="tab" aria-selected="false">PDF 업로드</button>' +
        '</div>' +

        '<div class="pd-pane" data-pd-pane="text">' +
          '<label class="pd-field">' +
            '<span class="pd-label">포트폴리오 본문 <em>*</em></span>' +
            '<textarea class="pd-textarea" data-pd-text rows="9" placeholder="노션·PPT·PDF에서 본문을 그대로 복사해 붙여넣으세요.&#10;장표 제목, 분석 배경, 결과, 해석, 제안이 들어 있으면 페이지·문장 단위로 짚어 드립니다.&#10;&#10;예) 문제 정의 / 사용 데이터 / 분석 방법 / 결과 / 해석 / 제안 / 본인 역할"></textarea>' +
          '</label>' +
          '<div class="pd-row">' +
            '<span class="pd-counter"><b data-pd-counter>0</b>자 · <span data-pd-size>0</span></span>' +
            '<button type="button" class="pd-sample" data-pd-sample>예시 문서로 먼저 체험하기</button>' +
          '</div>' +
        '</div>' +

        '<div class="pd-pane" data-pd-pane="link" hidden>' +
          '<label class="pd-field">' +
            '<span class="pd-label">포트폴리오 · 노션 · 깃허브 링크</span>' +
            '<input type="url" class="pd-input" data-pd-url placeholder="https://... (노션 페이지, 깃허브, 블로그, PDF 주소)">' +
          '</label>' +
          '<p class="pd-note">브라우저 보안 정책 때문에 링크 안의 글을 직접 읽어 오지는 못합니다. 대신 주소 구조·공개 설정·플랫폼별 함정을 점검하고, 아래 본문 칸에 제목과 요약을 넣으면 문서 진단까지 함께 나옵니다.</p>' +
          '<label class="pd-field">' +
            '<span class="pd-label">링크에 있는 제목·요약·핵심 결과 <span class="pd-opt">(붙여넣으면 정확도가 올라갑니다)</span></span>' +
            '<textarea class="pd-textarea" data-pd-linktext rows="5" placeholder="예) 프로젝트명, 문제 정의, 사용 데이터, 핵심 결과 3개, 실행 제안, 본인 역할"></textarea>' +
          '</label>' +
        '</div>' +

        '<div class="pd-pane" data-pd-pane="pdf" hidden>' +
          '<label class="pd-drop">' +
            '<span class="pd-drop-icon" aria-hidden="true">PDF</span>' +
            '<span class="pd-drop-text"><strong>포트폴리오 PDF 선택</strong><span>파일은 서버로 전송되지 않고 브라우저 안에서만 읽힙니다. 페이지별로 나눠 진단합니다.</span></span>' +
            '<input type="file" class="pd-file" data-pd-file accept="application/pdf,.pdf" aria-label="포트폴리오 PDF 선택">' +
          '</label>' +
          '<p class="pd-note pd-pdfstatus" data-pd-pdfstatus role="status" aria-live="polite"></p>' +
        '</div>' +

        '<details class="pd-extra">' +
          '<summary>지원 정보 넣기 <span class="pd-opt">(선택 · 면접 질문이 내 직무에 맞게 바뀝니다)</span></summary>' +
          '<div class="pd-extra-body">' +
            '<div class="pd-row3">' +
              '<label class="pd-field"><span class="pd-label">희망 직무</span><input type="text" class="pd-input" data-pd-role placeholder="예: 데이터 분석가, 그로스 마케터"></label>' +
              '<label class="pd-field"><span class="pd-label">희망 산업</span><input type="text" class="pd-input" data-pd-industry placeholder="예: 이커머스, 금융"></label>' +
              '<label class="pd-field"><span class="pd-label">경력 구분</span><input type="text" class="pd-input" data-pd-career placeholder="예: 신입, 경력 3년"></label>' +
            '</div>' +
          '</div>' +
        '</details>' +

        '<p class="pd-privacy"><b>서버 전송 0%</b> 입력한 본문·PDF는 이 브라우저 안에서만 분석되고 어디에도 저장되지 않습니다. 새로고침하면 사라집니다.</p>' +
        '<p class="pd-error" data-pd-error role="alert" hidden></p>' +
        '<div class="pd-submit">' +
          '<button type="submit" class="btn btn-primary btn-lg pd-go" data-pd-go>무료로 바로 진단하기</button>' +
          '<span class="pd-submit-note">점수 · 페이지별 지적 · 고친 문장 예시 · 면접 질문까지 전부 무료</span>' +
        '</div>' +
      '</form>';

    var form = slot.querySelector("form");
    var textEl = form.querySelector("[data-pd-text]");
    var urlEl = form.querySelector("[data-pd-url]");
    var linkTextEl = form.querySelector("[data-pd-linktext]");
    var fileEl = form.querySelector("[data-pd-file]");
    var errEl = form.querySelector("[data-pd-error]");
    var pdfStatusEl = form.querySelector("[data-pd-pdfstatus]");
    var counterEl = form.querySelector("[data-pd-counter]");
    var sizeEl = form.querySelector("[data-pd-size]");
    var goBtn = form.querySelector("[data-pd-go]");
    var pdf = { text: "", pages: 0, name: "", status: "idle" };

    /* 탭 전환 */
    Array.prototype.forEach.call(form.querySelectorAll(".pd-tab"), function (tab) {
      tab.addEventListener("click", function () {
        var key = tab.getAttribute("data-pd-tab");
        Array.prototype.forEach.call(form.querySelectorAll(".pd-tab"), function (t) {
          t.classList.toggle("is-active", t === tab);
          t.setAttribute("aria-selected", t === tab ? "true" : "false");
        });
        Array.prototype.forEach.call(form.querySelectorAll(".pd-pane"), function (p) {
          p.hidden = p.getAttribute("data-pd-pane") !== key;
        });
        if (key === "text" && !textEl.value) textEl.focus();
      });
    });

    /* 글자 수 */
    function updateCount() {
      var n = (textEl.value || "").replace(/\s/g, "").length;
      if (counterEl) counterEl.textContent = String(n);
      if (sizeEl) {
        sizeEl.textContent = n === 0 ? "아직 비어 있음" : n < 100 ? "조금 더 붙여넣어 주세요" : n < 1000 ? "짧은 문서" : n < 6000 ? "진단 적정 분량" : "긴 문서";
      }
    }
    textEl.addEventListener("input", function () { updateCount(); hideError(); });
    if (linkTextEl) linkTextEl.addEventListener("input", hideError);
    updateCount();

    function showError(msg) {
      if (!errEl) return;
      errEl.textContent = msg;
      errEl.hidden = false;
    }
    function hideError() { if (errEl) errEl.hidden = true; }

    /* 예시 */
    var sampleBtn = form.querySelector("[data-pd-sample]");
    if (sampleBtn) {
      sampleBtn.addEventListener("click", function () {
        var pane = form.querySelector('[data-pd-pane="text"]');
        if (pane) pane.hidden = false;
        Array.prototype.forEach.call(form.querySelectorAll(".pd-tab"), function (t) {
          t.classList.toggle("is-active", t.getAttribute("data-pd-tab") === "text");
        });
        textEl.value = SAMPLE;
        updateCount();
        hideError();
        textEl.focus();
        showToast("예시 문서를 채웠습니다. 그대로 진단해 보세요.");
      });
    }

    /* PDF */
    if (fileEl) {
      fileEl.addEventListener("change", function () {
        var f = fileEl.files && fileEl.files[0];
        if (!f) return;
        if (f.size > 20 * 1024 * 1024) {
          pdfStatusEl.textContent = "20MB가 넘는 파일은 읽기 어렵습니다. 필요한 부분만 잘라 올려 주세요.";
          return;
        }
        pdf = { text: "", pages: 0, name: f.name, status: "loading", pagesGuess: 0 };
        pdfStatusEl.textContent = "PDF를 브라우저에서 읽는 중입니다…";
        readAsBuffer(f).then(function (buf) {
          pdf.pagesGuess = rawPageCount(buf);
          return extractPdf(buf);
        }).then(function (res) {
          pdf.text = res.text;
          pdf.pages = res.pages;
          pdf.status = "done";
          var chars = res.text.replace(/\s/g, "").length;
          pdfStatusEl.textContent = "“" + f.name + "” · " + res.pages + "장 · " + chars + "자 확인. 아래 버튼을 누르면 페이지별로 진단합니다.";
          if (chars < 120) {
            pdfStatusEl.textContent = "“" + f.name + "” · " + res.pages + "장 · 글자를 거의 읽지 못했습니다. 이미지로 저장된 PDF라면 본문을 복사해 붙여넣어 주세요.";
          }
        }).catch(function (e) {
          try { window.PD_LAST_PDF_ERR = (e && e.name ? e.name + ":" : "") + (e && e.message) + " | lib=" + (typeof window.pdfjsLib) + " | guess=" + pdf.pagesGuess + " | " + ((e && e.stack) || "").replace(/\n/g, " <- ").slice(0, 400); } catch (e2) {}
          if (e && e.message === "password") {
            pdf.status = "error";
            pdfStatusEl.textContent = "암호가 걸린 PDF는 읽을 수 없습니다. 암호를 풀어 다시 올려 주세요.";
            return;
          }
          if (pdf.pagesGuess > 0) {
            pdf.status = "fallback";
            pdfStatusEl.textContent = "“" + f.name + "” · " + pdf.pagesGuess + "장(추정)까지만 확인했습니다. 이 브라우저에서 PDF 분석 도구를 불러오지 못했습니다. 본문을 복사해 붙여넣으면 같은 진단이 가능합니다.";
          } else {
            pdf.status = "error";
            pdfStatusEl.textContent = "PDF를 읽지 못했습니다. 본문을 복사해 붙여넣으면 같은 진단이 가능합니다.";
          }
        });
      });
    }

    /* 제출 */
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var info = {
        roleLabel: (form.querySelector("[data-pd-role]").value || "").trim(),
        industry: (form.querySelector("[data-pd-industry]").value || "").trim(),
        career: (form.querySelector("[data-pd-career]").value || "").trim()
      };
      var text = (textEl.value || "").trim();
      var linkText = linkTextEl ? (linkTextEl.value || "").trim() : "";
      var url = (urlEl.value || "").trim();
      var body = text;
      var mode = "text";
      if (pdf.status === "done" && pdf.text && pdf.text.replace(/\s/g, "").length > body.replace(/\s/g, "").length) {
        body = pdf.text;
        mode = "pdf";
      }
      if (!body && linkText) body = linkText;

      if (!body && !url) {
        showError("본문을 붙여넣거나 링크를 넣어 주세요. 3분이면 됩니다.");
        var t1 = form.querySelector(".pd-tab.is-active");
        if (t1) t1.focus();
        return;
      }
      if (body && body.replace(/\s/g, "").length < 100) {
        showError("본문이 너무 짧아 문장을 짚어 드리기 어렵습니다. 100자 이상(장표 2~3장 분량)을 붙여넣거나 ‘예시 문서로 체험하기’를 눌러 보세요.");
        return;
      }
      if (pdf.status === "loading") {
        showError("PDF를 아직 읽는 중입니다. 조금만 기다렸다 다시 눌러 주세요.");
        return;
      }
      if (pdf.status === "fallback" && !body) {
        showError("이 브라우저에서는 PDF 본문을 읽지 못했습니다. PDF를 연 뒤 본문을 전체 선택해 복사해서 붙여넣어 주세요. 같은 진단이 나옵니다.");
        return;
      }

      hideError();
      goBtn.disabled = true;
      goBtn.textContent = "진단하는 중…";
      out.hidden = false;
      out.innerHTML = '<div class="result-card pd-analyzing"><p class="pd-analyzing-title">현직자 기준으로 페이지와 문장을 확인하고 있습니다</p>' +
        '<p class="pd-analyzing-desc">문제→KPI 연결 · 비교 기준 · 사실과 추론 구분 · 실행 제안 · 비즈니스 임팩트 · 한계를 순서대로 봅니다.</p>' +
        '<div class="analyzing-dots" aria-hidden="true"><span></span><span></span><span></span></div></div>';
      out.scrollIntoView({ behavior: "smooth", block: "start" });

      setTimeout(function () {
        var doc;
        try {
          doc = analyze(body, { info: info, mode: mode, url: url });
        } catch (err) {
          out.innerHTML = '<div class="result-card"><p>진단 중 문제가 생겼습니다. 본문을 조금 줄여 다시 시도해 주세요.</p></div>';
          goBtn.disabled = false;
          goBtn.textContent = "무료로 바로 진단하기";
          return;
        }
        doc.rawText = body;
        out.innerHTML = renderResult(doc, body);
        goBtn.disabled = false;
        goBtn.textContent = "무료로 바로 진단하기";
        bindResult(out, doc);
        try {
          document.dispatchEvent(new CustomEvent("ddlelab:diagnosis_complete", {
            detail: {
              diagnosis_type: "포트폴리오 즉시 진단(" + (mode === "pdf" ? "PDF" : mode === "link" ? "링크" : "붙여넣기") + ")",
              result_type: doc.grade.band,
              score: doc.total
            }
          }));
        } catch (e2) {}
      }, 520);
    });

    /* 10문항 모드 */
    Array.prototype.forEach.call(app.querySelectorAll("[data-pd-mode]"), function (btn) {
      btn.addEventListener("click", function () {
        var mode = btn.getAttribute("data-pd-mode");
        Array.prototype.forEach.call(app.querySelectorAll("[data-pd-mode]"), function (b) {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });
        var quiz = document.getElementById("pf-quiz-start");
        if (mode === "quiz" && quiz) {
          quiz.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          app.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });

    /* 토스트 */
    function showToast(msg) {
      var t = document.getElementById("pd-toast");
      if (!t) {
        t = document.createElement("div");
        t.id = "pd-toast";
        t.className = "pd-toast";
        t.setAttribute("role", "status");
        document.body.appendChild(t);
      }
      t.textContent = msg;
      t.classList.add("show");
      clearTimeout(showToast._t);
      showToast._t = setTimeout(function () { t.classList.remove("show"); }, 2600);
    }
    mount.showToast = showToast;
  }

  /* ---------------------------------------------------------
     PDF 텍스트 추출 (pdf.js · 실패 시 안내)
     --------------------------------------------------------- */

  function loadScriptOnce(src, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      var settled = false;
      var t = setTimeout(function () {
        if (settled) return;
        settled = true;
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(new Error("timeout"));
      }, timeoutMs || 9000);
      s.src = src;
      s.async = true;
      s.onload = function () { if (settled) return; settled = true; clearTimeout(t); resolve(); };
      s.onerror = function () { if (settled) return; settled = true; clearTimeout(t); reject(new Error("load")); };
      document.head.appendChild(s);
    });
  }

  function loadPdfLib() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfLoading) return pdfLoading;
    var i = 0;
    function attempt() {
      if (i >= PDF_CDNS.length) return Promise.reject(new Error("cdn"));
      var c = PDF_CDNS[i++];
      return loadScriptOnce(c.js).then(function () {
        if (!window.pdfjsLib) throw new Error("global");
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = c.worker;
        return window.pdfjsLib;
      }).catch(function () { return attempt(); });
    }
    pdfLoading = attempt();
    return pdfLoading;
  }

  function readAsBuffer(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("read")); };
      reader.onload = function () { resolve(reader.result); };
      reader.readAsArrayBuffer(file);
    });
  }

  /* PDF 안의 /Type /Page 개수만 세는 대체 확인 (pdf.js 실패 시) */
  function rawPageCount(buf) {
    try {
      var bytes = new Uint8Array(buf);
      var chunk = 1024 * 1024;
      var latin = "";
      for (var o = 0; o < bytes.length && o < chunk * 24; o += chunk) {
        latin += String.fromCharCode.apply(null, bytes.subarray(o, Math.min(o + chunk, bytes.length)));
      }
      var m = latin.match(/\/Type\s*\/Page[^s]/g);
      return m ? m.length : 0;
    } catch (e) { return 0; }
  }

  function extractPdf(buf) {
    var work = new Promise(function (resolve, reject) {
      var data = new Uint8Array(buf);
      loadPdfLib().then(function (pdfjs) {
        return pdfjs.getDocument({ data: data, isEvalSupported: false }).promise;
      }).then(function (doc) {
        var n = Math.min(doc.numPages, 80);
        var jobs = [];
        for (var i = 1; i <= n; i++) {
          jobs.push(doc.getPage(i).then(function (page) { return page.getTextContent(); }).then(function (tc) {
            return tc.items.map(function (it) { return it.str || ""; }).join(" ");
          }));
        }
        return Promise.all(jobs).then(function (texts) {
          resolve({ text: texts.join("\f"), pages: doc.numPages });
        });
      }).catch(function (err) {
        if (err && err.name === "PasswordException") reject(new Error("password"));
        else reject(err || new Error("parse"));
      });
    });
    /* 브라우저가 pdf.js를 못 불러오면 영원히 기다리지 않도록 상한을 둡니다 */
    var timer = new Promise(function (_, reject) {
      setTimeout(function () { reject(new Error("timeout")); }, 30000);
    });
    return Promise.race([work, timer]);
  }

  /* =========================================================
     결과 화면
     ========================================================= */
  function renderResult(doc, body) {
    if (!doc.hasText) return renderLinkOnly(doc);
    if (!doc.blocks.length) {
      return '<div class="result-card pd-result-card"><div class="pd-linkhead">' +
        '<p class="eyebrow">진단 결과</p><h2>진단할 문장을 찾지 못했습니다</h2>' +
        '<p>본문이 표·이미지 안에만 있거나 너무 짧습니다. 노션·PPT에서 텍스트를 전체 선택해 복사해 붙여넣거나, PDF로 내려 업로드해 주세요.</p>' +
        '<div class="pd-free-actions"><a class="btn btn-primary" href="#pd-top">다시 입력하기</a></div></div></div>';
    }

    var total = doc.total;
    var grade = doc.grade;
    var C = 2 * Math.PI * 68;
    var offset = C * (1 - total / 100);
    var ringClass = total >= 80 ? "is-high" : total >= 60 ? "is-mid" : "is-low";
    var st = doc.stats;
    var info = doc.info || {};
    var infoLine = [info.roleLabel, info.career, info.industry].filter(Boolean).join(" · ") || "지원 정보 미입력";

    var bars = doc.scored.map(function (c) {
      var cls = c.p >= 8 ? "is-good" : c.p >= 6 ? "is-mid" : "is-low";
      return '<li><div class="result-bar-head"><span>' + c.no + ". " + esc(c.name) + ' <em class="pf-status ' + cls + '">' + c.p + "</em></span><em>" + c.p + " / 10</em></div>" +
        '<div class="bar"><i style="width:' + c.p * 10 + '%"></i></div></li>';
    }).join("");

    /* 현직자 1차 훑기 6가지 */
    var checksHtml = (doc.viewpoints || []).map(function (v) {
      return '<li class="pd-check is-' + v.status + '">' +
        '<span class="pd-check-badge">' + esc(v.statusLabel) + "</span>" +
        '<div class="pd-check-body">' +
          '<p class="pd-check-title">' + esc(v.title) + "</p>" +
          '<p class="pd-check-lens">' + esc(v.comment) + "</p>" +
          (v.evidence ? '<p class="pd-check-ev"><b>문서에서</b>“' + esc(short(v.evidence, 110)) + '”</p>' : "") +
        "</div></li>";
    }).join("");

    /* 현직자가 가점한 지점 */
    var posList = (doc.positives || []).slice(0, 6);
    var posHtml = posList.length ? posList.map(function (p) {
      return '<li class="pd-plus"><b>' + esc(p.label) + "</b><span>" + esc(p.comment) + "</span>" +
        (p.evidence ? '<em>“' + esc(short(p.evidence, 90)) + '”</em>' : "") + "</li>";
    }).join("") : '<li class="pd-none">현직자가 가점할 만한 신호를 찾지 못했습니다. 먼저 비교 기준·지표 정의·실행 제안 중 하나를 넣어 보세요.</li>';

    /* 현직자가 먼저 거르는 감점 신호 */
    var deductMap = {};
    (doc.docIssues || []).concat(doc.allIssues || []).forEach(function (i) {
      if ((i.tone === "deduct" || i.tone === "weak") && !deductMap[i.rule]) deductMap[i.rule] = i;
    });
    var deductList = Object.keys(deductMap).map(function (k) { return deductMap[k]; })
      .sort(function (a, b) { return b.weight - a.weight; }).slice(0, 5);
    var deductHtml = deductList.length ? deductList.map(function (i) {
      return '<li><b>' + esc(i.label) + "</b><span>" + esc(short(i.quote || i.lens, 86)) + "</span></li>";
    }).join("") : '<li class="pd-none">뚜렷한 감점 신호는 찾지 못했습니다.</li>';

    /* 문서 전체 지적 */
    var docCards = doc.docIssues.map(function (i) {
      return '<article class="pd-card">' +
        '<div class="pd-card-head"><span class="pd-badge">기준 ' + i.crit + " · " + esc(CRITERIA[i.crit - 1].short) + '</span><span class="pd-flag is-' + i.tone + '">' + esc(i.toneLabel) + '</span><span class="pd-card-title">' + esc(i.label) + "</span></div>" +
        (i.quote ? '<p class="pd-quote"><b>문서에서</b>“' + esc(i.quote) + "”</p>" : '<p class="pd-quote is-absence"><b>문서에서</b><em>이 내용을 담은 문장이 없습니다</em></p>') +
        '<p class="pd-lens"><b>현직자 시선</b>' + esc(i.lens) + "</p>" +
        '<p class="pd-why"><b>왜 약한가</b>' + esc(i.why) + "</p>" +
        '<p class="pd-fix"><b>실무 설득력 높이기</b>' + esc(i.fix) + "</p>" +
        "</article>";
    }).join("");

    /* 페이지·구간별 */
    var shownBlocks = doc.blocks.slice(0, 24);
    var pageCards = shownBlocks.map(function (b) {
      var list = (doc.blockIssues[b.index] || []);
      var sents = b.sentences.length;
      var nums = b.sentences.filter(function (s) { return has(RE.num, s); }).length;
      var flags = list.slice(0, 3).map(function (i) {
        return '<li><b>' + esc(i.label) + '</b>“' + esc(short(i.quote, 90)) + '” <span>' + esc(short(i.lens, 96)) + "</span></li>";
      }).join("");
      if (!flags) {
        flags = '<li class="is-ok"><b>지적 없음</b>이 구간에서는 현직자 눈에 걸리는 문장을 찾지 못했습니다. 제목이 결론인지, 수치에 비교 기준이 붙었는지만 한 번 더 보세요.</li>';
      }
      var plus = (doc.blockPositives && doc.blockPositives[b.index]) || [];
      var plusHtml = plus.length ? '<p class="pd-page-plus"><b>현직자 가점</b>' + plus.map(esc).join(" · ") + "</p>" : "";
      return '<article class="pd-page">' +
        '<header class="pd-page-head"><span class="pd-page-no">' + (b.page ? "p." + b.page : "구간 " + (b.index + 1)) + "</span>" +
        '<h4>“' + esc(short(b.title || "제목 없음", 34)) + '”</h4>' +
        '<span class="pd-page-meta">문장 ' + sents + " · 수치 " + nums + " · 지적 " + list.length + "건</span></header>" +
        plusHtml +
        '<ul class="pd-flags">' + flags + "</ul>" +
        "</article>";
    }).join("");

    /* Before → After */
    var rewrites = doc.rewrites.slice();
    if (rewrites.length < 3) rewrites = rewrites.concat(genericRewrites(doc, 3 - rewrites.length));
    var rwCards = rewrites.slice(0, 6).map(function (i) {
      return '<article class="pd-rw">' +
        '<div class="pd-rw-head"><span class="pd-badge">기준 ' + i.crit + " · " + esc(CRITERIA[i.crit - 1].short) + "</span>" +
        '<span class="pd-rw-label">' + esc(i.label) + "</span></div>" +
        '<div class="pd-ba">' +
          (i.before
            ? '<p class="pd-ba-before"><span>Before</span>“' + esc(short(i.before, 150)) + "”</p>"
            : '<p class="pd-ba-before is-missing"><span>Before</span><em>문서에 이 내용을 담은 문장이 없습니다</em></p>') +
          '<p class="pd-ba-after"><span>After</span>“' + esc(short(i.after, 260)) + "”</p>" +
        "</div></article>";
    }).join("");

    /* 면접 질문 */
    var qCards = doc.questions.map(function (q, i) {
      return '<article class="pd-q">' +
        '<div class="pd-q-head"><p class="pd-q-no">압박 질문 ' + (i + 1) + '</p><span class="pd-q-kind">' + esc(q.kind || "허점 파고들기") + "</span></div>" +
        "<h4>" + esc(q.text) + "</h4>" +
        '<p class="pd-q-intent"><b>현직 면접관의 출제 의도</b>' + esc(q.intent) + "</p>" +
        '<ul class="pd-q-points">' + q.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" +
        (q.evidence ? '<p class="pd-q-ev"><b>문서 근거</b>“' + esc(short(q.evidence, 90)) + "”</p>" : "") +
        (q.followups && q.followups.length ? '<div class="pd-q-follow"><b>이어지는 꼬리질문</b><ul>' + q.followups.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul></div>" : "") +
        "</article>";
    }).join("");

    var linkBlock = "";
    if (doc.link && doc.link.ok) {
      linkBlock = '<div class="pd-block pd-block-link">' +
        '<h3 class="pd-h3">함께 넣은 링크 점검</h3>' +
        '<ul class="pd-link-list">' + doc.link.items.map(function (it) {
          return '<li class="' + (it.ok ? "is-ok" : "is-warn") + '"><b>' + (it.ok ? "확인" : "주의") + "</b>" + esc(it.label) + " · " + esc(it.note) + "</li>";
        }).join("") + "</ul>" +
        doc.link.tips.map(function (tip) { return '<p class="pd-tip">' + esc(tip) + "</p>"; }).join("") +
        "</div>";
    }

    return '<div class="result-card pd-result-card">' +
      '<div class="result-head">' +
        '<div class="result-score">' +
          '<div class="score-ring ' + ringClass + '">' +
            '<svg viewBox="0 0 160 160" role="img" aria-label="진단 점수 ' + total + '점">' +
              '<circle cx="80" cy="80" r="68" fill="none" stroke="#eaf0ec" stroke-width="12"/>' +
              '<circle class="ring-fg" cx="80" cy="80" r="68" fill="none" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" transform="rotate(-90 80 80)"/>' +
            "</svg>" +
            '<div class="score-value"><strong>' + total + "</strong><span>/ 100</span></div>" +
          "</div>" +
          '<span class="result-badge">' + esc(grade.band) + "</span>" +
        "</div>" +
        '<div class="result-summary">' +
          '<p class="eyebrow">현직자 관점 즉시 진단 · 글자로 확인 가능한 범위</p>' +
          "<h2>지금 문서는 현직자 기준 <em>" + total + "점</em> 수준입니다</h2>" +
          '<p class="pf-grade">' + esc(grade.label) + "</p>" +
          '<p class="result-desc">' + esc(verdictOf(doc)) + "</p>" +
          '<ul class="result-bars">' + bars + "</ul>" +
        "</div>" +
      "</div>" +

      '<div class="pd-meta">' +
        '<span>본문 ' + doc.text.replace(/\s/g, "").length.toLocaleString() + "자</span>" +
        '<span>' + (doc.pages > 1 ? doc.pages + "페이지" : "1개 문서") + " · " + st.blocks + "구간</span>" +
        '<span>문장 ' + st.sentences + "개 · 수치 문장 " + Math.round(st.numRatio * 100) + "%</span>" +
        '<span>진단 기준: ' + esc(infoLine) + "</span>" +
        '<button type="button" class="pd-copy" data-pd-copy>결과 요약 복사</button>' +
      "</div>" +

      '<div class="pd-block pd-incumbent">' +
        '<h3 class="pd-h3">현직자 1차 훑기 <span class="pd-h3-sub">서류 평가자·실무 면접관이 처음 1~2분에 확인하는 6가지</span></h3>' +
        '<p class="pd-block-desc">점수보다 먼저, 현직 데이터 분석가와 채용 담당자가 이 문서를 훑을 때 어디서 멈추고 어디에 신뢰를 얻는지 정리했습니다. 통과·보완 필요·누락과 근거 문장을 함께 보세요.</p>' +
        '<ul class="pd-checks">' + checksHtml + "</ul>" +
        '<div class="pd-plus-grid">' +
          '<div class="pd-plus-box is-plus"><h4>현직자가 가점한 지점</h4><ul class="pd-plus-list">' + posHtml + "</ul></div>" +
          '<div class="pd-plus-box is-minus"><h4>현직자가 먼저 거르는 감점 신호</h4><ul class="pd-minus-list">' + deductHtml + "</ul></div>" +
        "</div>" +
      "</div>" +

      '<div class="pd-block">' +
        '<h3 class="pd-h3">문서 전체에서 먼저 고칠 것</h3>' +
        '<p class="pd-block-desc">문서에 아예 없는 요소는 뒤의 분석이 아무리 좋아도 점수로 이어지지 않습니다. 위에서부터 손대면 서류에서 읽히는 인상이 가장 크게 바뀝니다.</p>' +
        '<div class="pd-cards">' + (docCards || '<p class="pd-none">문서 전체 단위로 걸리는 큰 누락은 찾지 못했습니다. 아래 페이지별 지적을 보세요.</p>') + "</div>" +
      "</div>" +

      '<div class="pd-block">' +
        '<h3 class="pd-h3">페이지·구간별 근거 리포트</h3>' +
        '<p class="pd-block-desc">어느 구간의 어느 문장이 왜 약한지, 현직자 눈에는 어떻게 읽히는지입니다. 인용된 문장을 그대로 찾아 고치면 됩니다.</p>' +
        '<div class="pd-pages">' + pageCards + (doc.blocks.length > shownBlocks.length ? '<p class="pd-note">문서가 길어 앞 ' + shownBlocks.length + '개 구간까지만 표시했습니다. 나머지는 같은 기준으로 직접 확인해 보세요.</p>' : "") + "</div>" +
      "</div>" +

      '<div class="pd-block">' +
        '<h3 class="pd-h3">고친 문장 예시 <span class="pd-h3-sub">Before → After</span></h3>' +
        '<p class="pd-block-desc">[ ] 안은 지원자 데이터로 채우는 자리입니다. 문장 구조를 그대로 가져다 쓰면 됩니다.</p>' +
        '<div class="pd-rws">' + (rwCards || '<p class="pd-none">고칠 문장을 찾지 못했습니다. 본문을 조금 더 붙여넣어 보세요.</p>') + "</div>" +
      "</div>" +

      '<div class="pd-block">' +
        '<h3 class="pd-h3">이 문서로 나올 면접 압박 질문 ' + doc.questions.length + "개</h3>" +
        '<p class="pd-block-desc">문서에 적힌 수치·지표·기법과 이 문서의 구체적 허점을 파고드는 현직 면접관 스타일 질문입니다. 답변 포인트와 이어지는 꼬리질문까지 준비해 두면 같은 질문이 와도 흔들리지 않습니다.</p>' +
        '<div class="pd-qs">' + qCards + "</div>" +
      "</div>" +

      linkBlock +

      promptBlock(doc) +

      '<div class="pd-free">' +
        '<p class="pd-free-tag">전부 무료</p>' +
        "<h3>점수부터 면접 질문까지, 잠금 없이 다 열어 두었습니다</h3>" +
        "<p>이 진단은 유입과 반응을 먼저 모으는 단계라 유료 상품이 없습니다. 대신 <b>써 보신 소감(좋은 점, 아쉬운 점, 더 있었으면 하는 기능)</b>을 아래 댓글로 남겨 주세요. 실제 의견을 반영해 개선하고 있습니다.</p>" +
        '<div class="pd-free-actions">' +
          '<a class="btn btn-primary" href="#pf-comments">댓글로 소감 남기기</a>' +
          '<a class="btn btn-ghost" href="#pd-top">다른 문서로 다시 진단</a>' +
        "</div>" +
      "</div>" +
    "</div>";
  }

  function renderLinkOnly(doc) {
    var link = doc.link;
    var items = link && link.ok ? link.items : [];
    var tips = link && link.ok ? link.tips : [];
    var role = (doc.info && doc.info.roleLabel) || "지원 직무";
    var qs = [
      { text: "이 링크를 처음 연 사람이 30초 안에 무엇을 알 수 있습니까?", intent: "첫 화면의 정보 구조를 스스로 점검하게 합니다.", points: ["첫 화면에 결론 3줄이 있는지", "프로젝트 수와 지원 직무 연결", "읽는 데 걸리는 시간(3~5분)"], followups: ["첫 화면에서 가장 먼저 보이는 숫자는 무엇입니까?", "프로젝트가 3개라면 어느 것을 먼저 보여주시겠습니까?", "채용 담당자가 30초 뒤 기억할 한 문장은 무엇입니까?"], evidence: "" },
      { text: "링크를 연 채용 담당자가 “이 사람이 " + role + " 일을 바로 할 수 있나?”를 어디서 확인합니까?", intent: "직무 연결 문장의 위치를 확인합니다.", points: ["첫 장의 직무 연결 문장", "사용 데이터와 지표", "실행 제안의 구체성"], followups: ["지원 직무에서 반복되는 업무가 첫 장에 보입니까?", "이 프로젝트가 아니라 다른 프로젝트를 먼저 보여줘야 한다면 왜입니까?", "실무에서 그대로 쓸 수 있는 부분은 어디입니까?"], evidence: "" },
      { text: "이 링크에서 가장 약한 장표는 무엇이고, 왜 약합니까?", intent: "자기 문서를 비판적으로 읽는지 봅니다.", points: ["지적할 장표 1개와 이유", "어떤 기준을 못 채웠는지", "어떻게 바꿀지"], followups: ["그 장표의 제목을 결론 문장으로 바꾸면 무엇입니까?", "그 장표를 빼면 어떤 논리가 끊깁니까?", "그 장표를 5분 안에 고친다면 어디부터 손대시겠습니까?"], evidence: "" },
      { text: "링크가 열리지 않으면 무엇을 대신 보내시겠습니까?", intent: "제출 환경을 점검합니다.", points: ["PDF 사본 준비", "권한 없는 사람도 열리는지 확인", "모바일 화면 확인"], followups: ["PDF로 내렸을 때 표나 차트가 깨지지 않았습니까?", "모바일 화면에서 첫 장 요약이 한눈에 들어옵니까?", "권한 요청 화면이 뜨면 무엇을 먼저 고치시겠습니까?"], evidence: "" }
    ];
    var list = items.map(function (it) {
      return '<li class="' + (it.ok ? "is-ok" : "is-warn") + '"><b>' + (it.ok ? "확인" : "주의") + "</b>" + esc(it.label) + " · " + esc(it.note) + "</li>";
    }).join("");
    var qhtml = qs.map(function (q, i) {
      return '<article class="pd-q"><div class="pd-q-head"><p class="pd-q-no">압박 질문 ' + (i + 1) + '</p><span class="pd-q-kind">링크 점검</span></div><h4>' + esc(q.text) + "</h4>" +
        '<p class="pd-q-intent"><b>현직 면접관의 출제 의도</b>' + esc(q.intent) + "</p>" +
        '<ul class="pd-q-points">' + q.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" +
        '<div class="pd-q-follow"><b>이어지는 꼬리질문</b><ul>' + q.followups.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul></div></article>";
    }).join("");

    return '<div class="result-card pd-result-card">' +
      '<div class="pd-linkhead">' +
        '<p class="eyebrow">링크 점검 결과</p>' +
        "<h2>링크로는 문서 안의 글을 읽을 수 없습니다</h2>" +
        "<p>브라우저 보안 정책(CORS) 때문에 다른 사이트의 본문을 이 도구가 직접 가져올 수 없습니다. 대신 주소 구조·공개 설정·플랫폼별 함정을 점검했습니다. <b>본문을 붙여넣거나 PDF를 올리면</b> 점수·페이지별 지적·고친 문장·면접 질문까지 바로 나옵니다.</p>" +
      "</div>" +
      '<div class="pd-block"><h3 class="pd-h3">링크 점검</h3><ul class="pd-link-list">' + (list || '<li>점검할 주소가 없습니다.</li>') + "</ul>" +
      tips.map(function (t) { return '<p class="pd-tip">' + esc(t) + "</p>"; }).join("") + "</div>" +
      '<div class="pd-block"><h3 class="pd-h3">링크만 보고 지금 확인할 질문</h3><div class="pd-qs">' + qhtml + "</div></div>" +
      '<div class="pd-free"><p class="pd-free-tag">다음 한 단계</p><h3>본문을 붙여넣으면 문서 진단이 바로 나옵니다</h3>' +
        "<p>노션 페이지는 본문을 전체 선택해 복사하면 됩니다. PPT·PDF는 PDF로 내려 아래 ‘PDF 업로드’에 올리면 페이지별로 짚어 드립니다.</p>" +
        '<div class="pd-free-actions"><a class="btn btn-primary" href="#pd-top">본문 붙여넣으러 가기</a><a class="btn btn-ghost" href="#pf-comments">의견 남기기</a></div></div>' +
      "</div>";
  }

  function genericRewrites(doc, n) {
    var info = doc.info || {};
    var role = info.roleLabel || "지원 직무";
    var out = [];
    out.push({
      rule: "generic-problem", label: "문제 정의 첫 문장", crit: 2, before: "데이터를 분석하여 매출 증대 방안을 도출",
      after: "재구매 고객이 만든 매출 비중이 신규 고객보다 큰가? 재구매를 만드는 요인은 첫 구매 후 30일 안의 두 번째 구매인가? 이 두 질문에 답하는 분석입니다."
    });
    out.push({
      rule: "generic-title", label: "장표 제목", crit: 7, before: "매출 분석",
      after: "매출은 늘었지만 재구매 고객 매출은 3분기 연속 줄었다. 줄어든 매출의 78%는 30일 안에 재구매하지 않은 고객에게서 발생했습니다."
    });
    out.push({
      rule: "generic-action", label: "실행 제안", crit: 6, before: "신규 고객 유입을 위한 마케팅을 강화한다",
      after: "첫 구매 후 30일 안에 재구매하지 않은 고객 1,200명에게 2주차에 두 번째 구매 쿠폰을 발송합니다. 4주 뒤 발송군과 미발송군의 재구매율을 비교하고, 목표는 32%에서 38%입니다."
    });
    out.push({
      rule: "generic-job", label: role + "와의 연결", crit: 1, before: "서울시 상권 매출 데이터를 활용한 분석",
      after: "오픈 3개월 내 폐업률이 높은 상권을 판단해 입점 후보지 3곳을 좁히는 분석입니다. " + role + "에서 채널별 신규 고객 획득 비용을 비교하는 판단 구조와 같습니다."
    });
    return out.slice(0, n);
  }

  function verdictOf(doc) {
    var vp = doc.viewpoints || [];
    var fail = null, partial = null, pass = [];
    vp.forEach(function (v) {
      if (v.status === "fail" && !fail) fail = v;
      if (v.status === "partial" && !partial) partial = v;
      if (v.status === "pass") pass.push(v);
    });
    var pos = (doc.positives || [])[0];
    var first = fail || partial;
    if (first && pos) return "현직자 눈에 먼저 걸리는 곳은 ‘" + first.short + "’이고, 가점할 지점은 ‘" + pos.label + "’입니다. 아래 1차 훑기와 페이지별 근거를 순서대로 확인하세요.";
    if (first) return "현직자 눈에 먼저 걸리는 곳은 ‘" + first.short + "’입니다. 아래 1차 훑기에서 근거 문장과 고치는 법을 확인하세요.";
    if (pos) return "현직자 1차 훑기 6가지를 모두 통과했습니다. 가장 강한 가점 지점은 ‘" + pos.label + "’입니다. 남은 일은 면접 꼬리질문에 문서 근거로 답하는 것입니다.";
    return "문장 단위로 큰 문제는 찾지 못했습니다. 남은 일은 제목을 결론으로 바꾸고 면접 질문에 답을 준비하는 것입니다.";
  }

  function headlineOf(doc) {
    var top = doc.docIssues.slice(0, 2).map(function (i) { return i.label; });
    var sIssues = (doc.allIssues || []).slice(0, 3).map(function (i) { return i.label; });
    var uniq = [];
    top.concat(sIssues).forEach(function (l) { if (l && uniq.indexOf(l) === -1) uniq.push(l); });
    if (!uniq.length) return "문장 단위로 큰 문제는 찾지 못했습니다. 남은 일은 제목을 결론으로 바꾸고 면접 질문에 답을 준비하는 것입니다.";
    return "가장 먼저 손댈 곳은 ‘" + uniq.slice(0, 3).join("’, ‘") + "’입니다. 아래에서 근거 문장과 고친 예시를 그대로 확인하세요.";
  }

  function promptBlock(doc) {
    var info = doc.info || {};
    var P = (typeof window !== "undefined" && window.DD_PORTFOLIO_PROMPTS) || { body1: "", body2: "" };
    var head = "[지원자 정보]\n" +
      "· 지원 직무 : " + (info.roleLabel || "미기재") + "\n" +
      "· 희망 산업 : " + (info.industry || "미기재") + "\n" +
      "· 경력 구분 (신입 / 중고신입 / 경력) : " + (info.career || "미기재") + "\n\n" +
      "※ 비어 있는 항목은 \"미기재\"로 둡니다. 미기재 항목은 짐작해서 채우지 말고, 확인된 범위 안에서만 평가합니다.\n\n";
    var bodyForThird = (doc.rawText || doc.text || "").replace(/\f/g, "\n").slice(0, 6000);
    var third = head +
      "아래 [내 포트폴리오 본문]을 읽고, 실제 면접에서 나올 압박 질문 10개를 만들어 주세요.\n" +
      "각 질문마다 ① 출제 의도 ② 답변에 반드시 들어가야 할 포인트 3개 ③ 문서에서 근거가 부족한 부분 ④ 모범 답변 뼈대(3문장)를 적어 주세요.\n" +
      "질문은 문제 정의 · 지표 기준 · 결과 해석 · 실행 제안 · 본인 기여 · 한계 순서로 고르게 뽑고, 문서에 실제로 적힌 수치와 문장을 인용해 물어보세요.\n" +
      "문서에 없는 내용은 지어내지 말고 \"확인할 수 없음\"으로 표시하세요.\n\n[내 포트폴리오 본문]\n" + bodyForThird +
      (bodyForThird.length >= 6000 ? "\n\n(본문이 길어 앞부분만 넣었습니다. 나머지는 직접 이어 붙여 주세요.)" : "");

    var tabs =
      '<div class="pf-tabs" role="tablist" aria-label="프롬프트 선택">' +
        '<button type="button" class="pf-tab" role="tab" aria-selected="true" data-pd-ptab="1" id="pd-ptab-1" aria-controls="pd-ppanel-1">1차 · 10개 기준 종합 진단</button>' +
        '<button type="button" class="pf-tab" role="tab" aria-selected="false" data-pd-ptab="2" id="pd-ptab-2" aria-controls="pd-ppanel-2">2차 · 장표 리뉴얼</button>' +
        '<button type="button" class="pf-tab" role="tab" aria-selected="false" data-pd-ptab="3" id="pd-ptab-3" aria-controls="pd-ppanel-3">3차 · 면접 압박 질문 10개</button>' +
      "</div>" +
      '<div class="pf-panel" role="tabpanel" id="pd-ppanel-1" aria-labelledby="pd-ptab-1">' +
        '<div class="prompt-panel"><pre class="prompt-text" id="pd-prompt-1">' + esc(head + P.body1) + "</pre>" +
        '<div class="prompt-byline"><span>1차 · 종합 진단 + 항목별 평가 + 수정 우선순위</span><button type="button" class="copy-btn copy-btn-light" data-copy-target="pd-prompt-1">프롬프트 복사</button></div></div>' +
      "</div>" +
      '<div class="pf-panel" role="tabpanel" id="pd-ppanel-2" aria-labelledby="pd-ptab-2" hidden>' +
        '<div class="prompt-panel"><pre class="prompt-text" id="pd-prompt-2">' + esc(P.body2) + "</pre>" +
        '<div class="prompt-byline"><span>2차 · 1차 답변을 받은 같은 대화에서 이어서 붙여넣으세요</span><button type="button" class="copy-btn copy-btn-light" data-copy-target="pd-prompt-2">프롬프트 복사</button></div></div>' +
      "</div>" +
      '<div class="pf-panel" role="tabpanel" id="pd-ppanel-3" aria-labelledby="pd-ptab-3" hidden>' +
        '<div class="prompt-panel"><pre class="prompt-text" id="pd-prompt-3">' + esc(third) + "</pre>" +
        '<div class="prompt-byline"><span>3차 · 붙여넣은 본문으로 면접 질문 10개 + 답변 뼈대</span><button type="button" class="copy-btn copy-btn-light" data-copy-target="pd-prompt-3">프롬프트 복사</button></div></div>' +
      "</div>";

    return '<div class="pd-block pd-prompt-block">' +
      "<h3 class=\"pd-h3\">AI에 붙여넣는 심층 진단 프롬프트</h3>" +
      "<p class=\"pd-block-desc\">여기 나온 결과보다 더 깊게 보려면 1차 → 2차 → 3차 순서로 붙여넣으세요. 1·2차는 포트폴리오 파일을 첨부하고, 3차는 본문이 이미 들어 있습니다.</p>" +
      tabs +
      '<p class="prompt-privacy">회사명·고객사명·개인정보가 있으면 지우고 붙여넣으세요. 슬라이드 이미지(PNG/JPG)를 함께 첨부하면 9번 시각 전달력 항목까지 실제로 평가됩니다.</p>' +
      "</div>";
  }

  function bindResult(out, doc) {
    Array.prototype.forEach.call(out.querySelectorAll("[data-pd-ptab]"), function (tab) {
      tab.addEventListener("click", function () {
        var n = tab.getAttribute("data-pd-ptab");
        Array.prototype.forEach.call(out.querySelectorAll("[data-pd-ptab]"), function (t) {
          t.setAttribute("aria-selected", t === tab ? "true" : "false");
        });
        Array.prototype.forEach.call(out.querySelectorAll(".pf-panel"), function (p) {
          p.hidden = p.id !== "pd-ppanel-" + n;
        });
      });
    });

    Array.prototype.forEach.call(out.querySelectorAll(".copy-btn"), function (btn) {
      btn.addEventListener("click", function () { copyInto(btn); });
    });

    var copyBtn = out.querySelector("[data-pd-copy]");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        copyInto(copyBtn, summaryText(doc));
      });
    }
  }

  function summaryText(doc) {
    var lines = [];
    lines.push("[뜰랩 · 현직자 관점 포트폴리오 즉시 진단]");
    lines.push("점수: " + doc.total + "/100 (" + doc.grade.label + ")");
    lines.push("");
    lines.push("■ 현직자 1차 훑기 6가지");
    (doc.viewpoints || []).forEach(function (v, n) {
      lines.push((n + 1) + ". " + v.title + " : " + v.statusLabel);
    });
    lines.push("");
    lines.push("■ 현직자가 가점한 지점");
    (doc.positives || []).slice(0, 6).forEach(function (p, n) {
      lines.push((n + 1) + ". " + p.label + (p.evidence ? " : “" + short(p.evidence, 80) + "”" : ""));
    });
    lines.push("");
    lines.push("■ 문서 전체에서 먼저 고칠 것");
    doc.docIssues.forEach(function (i, n) {
      lines.push((n + 1) + ". " + i.label + " : " + i.fix);
    });
    lines.push("");
    lines.push("■ 항목별 점수");
    doc.scored.forEach(function (c) { lines.push(c.no + ". " + c.name + " : " + c.p + "/10"); });
    lines.push("");
    lines.push("■ 고친 문장 예시");
    doc.rewrites.slice(0, 3).forEach(function (i, n) {
      lines.push((n + 1) + ". " + i.label);
      lines.push("   Before: " + i.before);
      lines.push("   After : " + i.after);
    });
    lines.push("");
    lines.push("■ 면접 압박 질문과 꼬리질문");
    doc.questions.forEach(function (q, n) {
      lines.push((n + 1) + ". " + q.text);
      (q.followups || []).forEach(function (f) { lines.push("   ↳ " + f); });
    });
    lines.push("");
    lines.push("진단: https://ddlelab.com/portfolio.html");
    return lines.join("\n");
  }

  function copyInto(btn, textOverride) {
    var text = textOverride;
    if (!text) {
      var id = btn.getAttribute("data-copy-target");
      var node = id ? document.getElementById(id) : null;
      text = node ? node.textContent : "";
    }
    var done = function () {
      var label = btn.getAttribute("data-label") || btn.textContent;
      btn.setAttribute("data-label", label);
      btn.textContent = "복사됨 ✓";
      setTimeout(function () { btn.textContent = label; }, 2000);
      if (mount.showToast) mount.showToast("클립보드에 복사했습니다.");
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) {
        if (mount.showToast) mount.showToast("복사하지 못했습니다. 길게 눌러 직접 복사해 주세요.");
      }
      document.body.removeChild(ta);
    }
  }
});
