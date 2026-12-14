/* =========================================================
   뜰랩 비즈 — 데이터 분석 포트폴리오 즉시 진단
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
  var CRITERIA = [
    { no: 1, name: "지원 직무·산업과의 연관성", short: "직무 연관성" },
    { no: 2, name: "문제 정의의 명확성", short: "문제 정의" },
    { no: 3, name: "지표와 판단 기준의 타당성", short: "지표·기준" },
    { no: 4, name: "분석 과정의 논리성", short: "분석 논리" },
    { no: 5, name: "결과 해석의 깊이", short: "결과 해석" },
    { no: 6, name: "비즈니스 실행 제안", short: "실행 제안" },
    { no: 7, name: "프로젝트 요약과 핵심 메시지", short: "요약·메시지" },
    { no: 8, name: "본인 기여도와 역량 증명", short: "본인 기여" },
    { no: 9, name: "문서의 가독성과 시각적 전달력", short: "가독성" },
    { no: 10, name: "면접 활용 가능성", short: "면접 활용" }
  ];

  var RE = {
    num: /(\d[\d,.]*\s*(?:%|％|퍼센트|%p|p\b|pt|건|명|개|원|만\s*원|억|천\s*원|배|위|점|일|주|개월|년|시간|회|분기))|(\d[\d,]{2,})/,
    pct: /(\d[\d,.]*\s*(?:%|％|퍼센트|%p))/,
    base: /(대비|비교|중위|평균|전월|전년|동월|동기|전주|전일|상위\s*\d|하위\s*\d|업계\s*평균|업종\s*평균|경쟁사|벤치마크|목표치|예상치|직전|지난해|작년|평년|격차)/,
    period: /(20\d\d|\d{1,2}\s*월|\d+\s*(?:개월|주|일|시간|분기|년|개년)|최근\s*\d+|지난\s*\d+|당월|이번\s*달)/,
    metricDef: /(정의|계산식|산식|분자|분모|집계\s*기준|측정\s*기준|계산\s*방법|÷)/,
    rate: /(율|률|비율|점유)/,
    why: /(왜|이유|근거|택한|선정한|고른|판단했|정한\s*이유|기준으로\s*삼)/,
    cause: /(원인|때문|영향|요인|가설|배경|추정|비롯|기인)/,
    infer: /(추정|가설|확인\s*필요|가능성|로\s*보|것으로\s*보|검증이\s*필요|단정할\s*수|상관)/,
    action: /(실행|적용|도입|전환|발송|캠페인|프로모션|개선안|제안|액션|우선순위|실험|테스트|운영안|리뉴얼|기획|배포|운영|개편|전개)/,
    target: /(고객|회원|사용자|구매자|방문자|타깃|대상|세그먼트|층|집단|상권|점포|매장|구독자|팔로워)/,
    timing: /(이번\s*(?:달|주|분기)|다음\s*(?:달|주|분기)|즉시|당월|내일|익일|\d+\s*(?:일|주|개월)\s*(?:내|뒤|후|안))|(상반기|하반기)/,
    kpi: /(재구매율|재방문율|재구매\s*간격|전환율|유지율|리텐션|객단가|구매\s*빈도|ROAS|ROI|CAC|LTV|공헌이익|영업이익|클릭률|CTR|CVR|이탈률|조회수|목표\s*수치|성과\s*지표|KPI)/i,
    limit: /(한계|보완|다음\s*단계|추가\s*분석|향후|가정|전제|통제하지|아쉬운\s*점|제약|한계점)/,
    contrib: /(내가|제가|본인이|직접\s*(?:정의|설계|작성|구축|분석|계산|추출|만들|정리|판단)|담당|수행|결정했|결정한|설계했|정의했|정의한|제안했|확정|작성했|구축했|만들었|판단했|선택했|맡아|주도)/,
    tool: /(sql|python|파이썬|엑셀|excel|tableau|태블로|power\s*bi|pandas|numpy|scikit|sklearn|spss|sas|looker|ga4|구글\s*애널리틱스|빅쿼리|bigquery|kaggle|캐글|r\s*studio)/i,
    toolPurpose: /(로\s*(?:추출|집계|전처리|분석|시각화|계산|구축|확인)|을\s*(?:써|사용|활용)|에서\s*(?:추출|집계|불러|내려)|쿼리|모델링|학습|파이프라인)/,
    vague: /(다양한|여러\s*가지|많은|상당한|좋은|긍정적|부정적|효과적|효율적|강화|활성화|노력|최선|중요하|필요하|것으로\s*보인다|라고\s*할\s*수\s*있|의미가\s*있|큰\s*도움이|성장할\s*수|유의미)/,
    feeling: /(느꼈|느낀|배웠|배운|깨달았다|성장했|뿌듯|아쉬웠|아쉽|재미있|흥미|좋았|즐거|힘들었|감사했|감사합니다|보람)/,
    chart: /(차트|그래프|도표|시각화|막대|선\s*그래프|히트맵|산점도|파이\s*차트|워드클라우드)/,
    problem: /(문제|과제|질문|의사결정|판단|검증|가설|목적|배경|해결하려|궁금했|알고\s*싶)/,
    question: /(\?\s*$)/,
    summary: /(요약|한\s*줄|핵심|결론|takeaway|summary|TL;DR)/i,
    jobMatch: /(지원|채용|직무|포지션|공고|역량|회사|산업|업계|현업|실무|조직)/,
    team: /(팀|협업|프로젝트|공모전|부트캠프|스터디)/,
    seq: /(먼저|다음으로|이후|마지막으로|1차|2차|3차|단계|그다음)/,
    prep: /(제외|정제|전처리|결측|이상치|중복|코호트|표본|모집단|필터)/,
    titleNoun: /(분석|현황|결과|개요|데이터|전처리|모델링|시각화|리포트|보고서|요약|결론|제안|인사이트|배경|목적|방법|프로세스|성과|매출|고객|리뷰|재구매|전환|광고|상권|프로모션|대시보드|지표|기획|전략|문제|정의|탐색|eda|EDA)\s*$/,
    titleVerb: /(다\.|했다|한다|입니다|습니다|였다|된다|늘었|줄었|낮다|높다|확인|나타났|보였다)/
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
     2. 문서 쪼개기 — 페이지 · 구간 · 문장
     --------------------------------------------------------- */
  function splitPages(text) {
    var t = String(text).replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ");
    var pages = t.split(/\f/);
    if (pages.length > 1) return pages;
    /* 구분선·페이지 표기로 나눈 문서 */
    var byMarker = t.split(/\n(?=\s*(?:-{3,}|={3,}|_{3,})\s*$|\s*\[?\s*(?:p|page|슬라이드|slide)\s*\.?\s*\d{1,3}\s*\]?\s*[:\-)]?)/im);
    if (byMarker.length >= 3) return byMarker;
    return [t];
  }

  function splitSentences(text) {
    var out = [];
    String(text).split(/\n+/).forEach(function (line) {
      var l = line.replace(/\s+/g, " ").trim();
      if (!l) return;
      /* 24.3% 같은 소수점에서 문장이 끊기지 않도록 마침표 뒤에 공백이나 끝이 올 때만 자릅니다. */
      var m = l.match(/[^.!?。]+[.!?。](?=\s|$)|[^.!?。]+$/g) || [l];
      m.forEach(function (s) {
        s = s.replace(/^[\-–•·▪◦ㅇ●▶■◆※\*\s]+/, "").trim();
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
        /* 빈 줄이 없으면 줄 단위로 묶어 6문장 이하 블록 생성 */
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
        var label = head && head.length <= 40 && !/[.!?。]$/.test(head) ? head : "";
        chunks.forEach(function (ch) {
          var first = ch[0] || "";
          blocks.push({
            index: blocks.length,
            page: multiPage ? pi + 1 : 0,
            title: label || short(first, 26),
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
      var headingLike = b.sentences.length === 1 && b.text.length <= 42 && !/[.!?。%\d]/.test(b.text) &&
        !/(다|음|함|됨|였|했|니다|었다|된다|한다)$/.test(b.text) && !RE.titleVerb.test(b.text);
      if (headingLike) {
        pending = b; /* 연속된 제목 줄은 마지막 것을 다음 구간 제목으로 씁니다 */
        return;
      }
      if (pending) { b.title = pending.text; pending = null; }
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
     3. 점수 — 글자로 확인 가능한 근거만 반영
     --------------------------------------------------------- */
  function gradeOf(total) {
    if (total >= 90) return { band: "90~100점", label: "제출 경쟁력이 매우 높은 수준", short: "최상위" };
    if (total >= 80) return { band: "80~89점", label: "강점이 분명하지만 일부 보완이 필요한 수준", short: "강점 분명" };
    if (total >= 70) return { band: "70~79점", label: "기본 구조는 있으나 차별성이 부족한 수준", short: "기본 구조" };
    if (total >= 60) return { band: "60~69점", label: "분석 결과는 있으나 설득력이 부족한 수준", short: "설득력 보완" };
    return { band: "59점 이하", label: "전면적인 구조 수정이 필요한 수준", short: "구조 수정" };
  }

  /* 지적(issue)에 따라 항목 점수를 깎아, 점수와 리포트가 어긋나지 않게 합니다. */
  var PENALTY = {
    nobase: 1.0, nocause: 0.8, vagueaction: 1.5, vague: 0.6, feeling: 0.6,
    toolonly: 1.2, causal: 1.0, chartonly: 0.5, longsent: 0.4, titleonly: 1.0,
    noproblem: 2.5, nometricdef: 2.0, noaction: 2.0, nocontrib: 2.0,
    nolimit: 1.5, nosummary: 1.5, jobsignal: 1.5
  };

  function scoreDoc(doc, issues) {
    var b = doc.blocks;
    var t = doc.text.toLowerCase();
    var st = doc.stats;
    var info = doc.info || {};
    var q = doc.sentences.filter(function (s) { return has(RE.question, s.s); }).length;

    var roleHit = 0;
    var roleWords = String(info.roleLabel || "").split(/[\s·,\/]+/).filter(function (w) { return w.length > 1; });
    roleWords.forEach(function (w) { if (t.indexOf(w.toLowerCase()) > -1) roleHit = 1; });
    var industryHit = info.industry && t.indexOf(String(info.industry).toLowerCase()) > -1 ? 1 : 0;

    var raw = {};
    raw[1] = Math.min(2, count(RE.jobMatch, t, 2)) * 1.0 + roleHit * 1.5 + industryHit * 1.5 + Math.min(2, count(RE.why, t, 2)) * 0.75;
    raw[2] = Math.min(2, count(RE.problem, t, 2)) * 1.0 + Math.min(3, q) * 1.0 + (has(/(의사결정|판단)/, t) ? 1 : 0);
    raw[3] = Math.min(2, count(RE.metricDef, t, 2)) * 2.0 + Math.min(3, count(RE.base, t, 3)) * 0.75 + Math.min(2, count(RE.period, t, 2)) * 0.5 + Math.min(1, count(RE.why, t, 1)) * 1.0;
    raw[4] = Math.min(2, count(RE.seq, t, 2)) * 0.75 + Math.min(2, count(/가설|검증/g, t, 2)) * 1.0 + Math.min(2, count(RE.prep, t, 2)) * 0.75 + Math.min(2, count(RE.cause, t, 2)) * 0.75;
    raw[5] = Math.min(3, count(RE.cause, t, 3)) * 0.75 + (has(RE.infer, t) ? 0.75 : 0) + Math.min(2, count(/(의미|시사점|해석|판단|근거)/g, t, 2)) * 0.75 + Math.min(2, Math.round(st.numRatio * 4)) * 0.75;
    raw[6] = Math.min(2, count(RE.action, t, 2)) * 0.75 + Math.min(2, count(RE.target, t, 2)) * 0.5 + Math.min(2, count(RE.timing, t, 2)) * 1.0 + Math.min(2, count(RE.kpi, t, 2)) * 1.0 + (has(/(우선순위|1순위|먼저\s*실행)/, t) ? 1 : 0);
    raw[7] = Math.min(2, count(RE.summary, t, 2)) * 0.75 + (b.length >= 2 && b.length <= 30 ? 0.5 : 0) + countTitleConclusions(b) * 0.75 + (titleCount(b) >= 2 ? 0.5 : 0) + (b[0] && (has(RE.num, b[0].text) || has(RE.summary, b[0].text)) ? 0.5 : 0);
    raw[8] = Math.min(2, count(RE.contrib, t, 2)) * 1.5 + toolWithPurpose(doc) * 1.0 + (has(RE.team, t) && has(/(역할|담당|맡)/, t) ? 0.5 : 0);
    raw[9] = readableRaw(doc);
    raw[10] = (has(RE.limit, t) ? 2 : 0) + Math.min(1, count(RE.why, t, 1)) * 1.0 + Math.min(2, q) * 0.5 + (has(/(예상\s*질문|면접)/, t) ? 0.5 : 0);

    var TARGET = { 1: 4, 2: 4.5, 3: 6, 4: 5, 5: 5, 6: 5, 7: 3.5, 8: 3.5, 9: 8, 10: 3.5 };

    var pen = {};
    (issues || []).forEach(function (i) {
      var k = i.crit;
      pen[k] = pen[k] || {};
      pen[k][i.rule] = (pen[k][i.rule] || 0) + 1;
    });

    return CRITERIA.map(function (c) {
      var r = clamp(raw[c.no] / TARGET[c.no], 0, 1);
      var p = clamp(Math.round(2 + 7 * r), 1, 10);
      var total = 0;
      var rules = pen[c.no] || {};
      Object.keys(rules).forEach(function (rule) {
        total += Math.min(2, rules[rule]) * (PENALTY[rule] || 0.6);
      });
      total = Math.min(total, 3.5);
      p = clamp(p - Math.round(total), 1, 10);
      return { no: c.no, name: c.name, short: c.short, p: p, raw: Math.round(raw[c.no] * 100) / 100, penalty: Math.round(total * 100) / 100 };
    });
  }

  function titleCount(blocks) {
    return blocks.filter(function (b) { return b.title && b.title.length <= 40 && !/[.!?。]$/.test(b.title); }).length;
  }
  function countTitleConclusions(blocks) {
    var n = 0;
    blocks.forEach(function (b) {
      if (RE.titleVerb.test(b.title || "")) n++;
    });
    return Math.min(2, n);
  }
  function toolWithPurpose(doc) {
    var n = 0;
    doc.sentences.forEach(function (s) {
      if (has(RE.tool, s.s) && has(RE.toolPurpose, s.s)) n++;
    });
    return Math.min(2, n);
  }
  function readableRaw(doc) {
    var st = doc.stats, n = 0;
    if (st.avgLen <= 60) n += 2; else if (st.avgLen <= 90) n += 1;
    var longRatio = st.sentences ? st.longSentences / st.sentences : 0;
    if (longRatio < 0.15) n += 1.5; else if (longRatio < 0.3) n += 0.8;
    if (st.blocks >= 3 && st.blocks <= 30) n += 1;
    var giant = doc.blocks.filter(function (b) { return b.text.length > 700; }).length;
    if (!giant) n += 1;
    if (titleCount(doc.blocks) >= 2) n += 1;
    return n;
  }

  /* ---------------------------------------------------------
     4. 지적 만들기 — 규칙마다 근거·이유·고치는 법·Before→After
     --------------------------------------------------------- */
  var RULE = {
    nobase: { label: "비교 기준 없는 수치", crit: 3, weight: 6 },
    nocause: { label: "원인·의미 없는 수치", crit: 5, weight: 5 },
    vagueaction: { label: "‘강화한다’ 수준의 실행 제안", crit: 6, weight: 6 },
    vague: { label: "모호어로 뭉갠 문장", crit: 5, weight: 3 },
    feeling: { label: "감상·회고 문장", crit: 5, weight: 3 },
    toolonly: { label: "툴 나열만 있는 문장", crit: 8, weight: 4 },
    causal: { label: "확인 없이 단정한 인과", crit: 5, weight: 4 },
    chartonly: { label: "결론 없는 차트", crit: 9, weight: 2 },
    longsent: { label: "한 문장에 여러 메시지", crit: 9, weight: 2 },
    titleonly: { label: "결론 없는 장표 제목", crit: 7, weight: 5 },
    noproblem: { label: "문제 정의 문장 없음", crit: 2, weight: 7 },
    nometricdef: { label: "정의 없는 비율·지표", crit: 3, weight: 6 },
    noaction: { label: "실행 제안 없음", crit: 6, weight: 6 },
    nocontrib: { label: "본인 판단이 보이지 않음", crit: 8, weight: 6 },
    nolimit: { label: "한계·다음 단계 없음", crit: 10, weight: 5 },
    nosummary: { label: "요약 장 없음", crit: 7, weight: 4 },
    jobsignal: { label: "지원 직무와의 연결 없음", crit: 1, weight: 4 }
  };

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

  function mkIssue(rule, block, quote, why, fix, after) {
    var m = RULE[rule];
    var crit = CRITERIA[m.crit - 1];
    return {
      rule: rule,
      label: m.label,
      weight: m.weight,
      crit: m.crit,
      critName: crit ? crit.name : "",
      block: block ? block.index : -1,
      page: block ? block.page : 0,
      blockTitle: block ? block.title : "",
      quote: quote,
      why: why,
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

    /* 데이터 규모·방법 설명 문장(수집 3,200건 등)은 비교 기준이 필요한 결과 수치가 아닙니다. */
    var methodish = !f.pct && /(수집|추출|크롤링|불러|전처리|정제|집계|결측|이상치|형태소|使用|사용했|분석했|로\s*분석)/.test(f.lower);

    if (!ctx.baselineOk && f.num && f.pct && !f.base && !f.period) {
      out.push(mkIssue("nobase", block, q,
        "비율(%)만 있고 무엇과 비교한 값인지, 어느 기간인지가 없습니다. 읽는 사람은 이 숫자가 높은지 낮은지 판단할 수 없고, 면접에서는 “그게 높은 편인가요?”라는 첫 질문에서 막힙니다. (" + detail + ")",
        "같은 문장 끝에 비교 대상(전월·동월·업종 평균·상위 20%)과 분석 기간을 붙이세요. 그 기준을 고른 이유도 한 줄 붙이면 면접에서 방어가 됩니다.",
        stripEnd(q) + ". 동일 업종 평균 [00%] 대비 [±00%p]이고, 기간은 [20XX.XX~20XX.XX], 제외 기준은 [반품·테스트 주문]입니다."));
    } else if (!ctx.baselineOk && !methodish && f.num && !f.base && !f.cause) {
      out.push(mkIssue("nobase", block, q,
        "숫자만 있고 비교 기준이 없습니다. 기준이 없는 수치는 채용 담당자에게 “그래서 큰 건가?”로 읽힙니다. (" + detail + ")",
        "전월·전년 동월·업종 평균·상위 20% 중 하나를 골라 같은 문장에 붙이고, 기간과 제외 조건을 각주로 남기세요.",
        stripEnd(q) + ". 비교 기준은 [전월 대비/업종 평균], 기간은 [20XX.XX~20XX.XX]이며 [반품·테스트 주문]은 제외했습니다."));
    }

    if (!ctx.causeOk && !methodish && f.num && !f.cause && !f.infer && !has(/(목표|제안|실행|계획)/, f.lower)) {
      out.push(mkIssue("nocause", block, q,
        "수치를 제시했지만 그 숫자가 무엇을 의미하는지, 왜 그렇게 나왔는지가 없습니다. 결과를 나열한 문서로 읽히는 가장 흔한 지점입니다. (" + detail + ")",
        "결과마다 ‘사실 → 의미 → 원인 가설 → 확인할 데이터’ 네 줄로 다시 쓰세요. 확인되지 않은 원인은 가설로 남깁니다.",
        stripEnd(q) + ". 매출 기여는 큰데 객단가가 전체 평균보다 [00%] 낮아 마진 기여는 작습니다. 낮은 원인은 [가설]로 보며, [프로모션 반응] 데이터로 확인이 필요합니다."));
    }

    var concreteAction = f.num && (has(RE.timing, f.lower) || has(RE.kpi, f.lower));
    var priorityLine = /(우선순위|순위|단계|계획|일정)/.test(f.lower) || f.len < 22;
    if (!priorityLine && !has(RE.contrib, f.lower) && has(RE.action, f.lower) && !concreteAction && !(has(RE.timing, f.lower) && has(RE.kpi, f.lower))) {
      out.push(mkIssue("vagueaction", block, q,
        "실행 제안이 있지만 대상·시점·확인 지표가 없어 어느 회사에나 붙일 수 있는 문장입니다. 채용 담당자는 ‘내일 출근하면 뭘 할지’가 보이는 제안을 찾습니다. (" + detail + ")",
        "모든 제안을 ‘누구를 대상으로 / 언제 / 무엇을 / 어떤 지표로 확인’ 네 칸으로 다시 쓰세요. 네 칸이 다 차지 않으면 제안이 아니라 소망입니다.",
        "대상은 [30일 안에 재구매하지 않은 고객 1,200명], 실행은 [이번 달 두 번째 구매 쿠폰 발송], 확인 지표는 [4주 뒤 재구매율 32%→38%]입니다. 우선순위는 [쿠폰 → 앱 푸시] 순입니다."));
    }

    var vagueHit = f.lower.match(RE.vague);
    if (vagueHit && !f.num) {
      var v = vagueHit[0];
      var model = VAGUE_MODEL[v] || "[조건을 붙인 집단·수치]";
      out.push(mkIssue("vague", block, q,
        "‘" + v + "’ 같은 표현은 판단을 대신해 주지 않습니다. 읽는 사람이 스스로 규모를 상상해야 하고, 면접에서는 곧바로 “구체적으로 얼마인가요?”로 이어집니다. (" + detail + ")",
        "모호한 말을 조건과 수치로 바꾸세요. 사람이면 조건·규모, 효과면 지표·변화량, 계획이면 대상·시점입니다.",
        "‘" + v + "’ → " + model + ". 예: “" + v + " 고객” 대신 “" + model + "을 대상으로 봤습니다.”"));
    }

    if (has(RE.feeling, f.lower) && !f.num) {
      out.push(mkIssue("feeling", block, q,
        "느낀 점·배운 점은 지원자의 태도를 보여주지만 평가 항목의 점수는 되지 않습니다. 이 문장이 차지한 자리는 판단 근거로 바꾸는 편이 이득입니다. (" + detail + ")",
        "감상은 한 줄로 줄이고, 같은 자리에 ‘무엇을 결정했고 결과가 어떻게 달라졌는지’를 넣으세요.",
        "“" + short(stripEnd(q), 40) + "” 대신 → “[지표]가 [수치]만큼 달라졌고, 원인은 [00]으로 판단했습니다. 다음에는 [00]을 먼저 확인하겠습니다.”"));
    }

    if (has(RE.tool, f.lower) && !has(RE.contrib, f.lower) && !has(RE.toolPurpose, f.lower)) {
      out.push(mkIssue("toolonly", block, q,
        "툴 이름만 나열되어 있습니다. 툴 목록은 역량 증명이 아니라 준비물 목록입니다. 무엇을 위해 그 툴을 썼는지가 빠지면 기여도가 보이지 않습니다. (" + detail + ")",
        "툴 이름을 ‘무엇을 위해 어떻게 썼는지’로 바꾸세요. 데이터 규모와 본인이 정한 기준을 함께 적습니다.",
        "SQL로 [3개월 주문 로그 120만 건]에서 [코호트 기준]을 추출하고, [반품·중복 계정] 제외 기준을 직접 정의했습니다. Python으로 [재구매 간격]을 계산해 [세그먼트 4개]로 나눴습니다."));
    }

    if (has(/(때문에|로\s*인해|덕분에)/, f.lower) && f.num && !f.infer) {
      out.push(mkIssue("causal", block, q,
        "확인된 상관을 인과로 단정했습니다. 면접관이 가장 좋아하는 반격 지점이고, 이 문장 하나로 분석의 신뢰가 깎입니다. (" + detail + ")",
        "인과로 단정하지 말고 ‘상관은 확인, 인과는 가설’로 나눠 쓰세요. 확인에 필요한 데이터를 한 줄 붙이면 오히려 강해집니다.",
        stripEnd(q) + ". 다만 이는 상관관계로 확인된 내용이고, 인과로 보려면 [00 지표]를 [00 기간]으로 비교해 확인해야 합니다."));
    }

    if (has(RE.chart, f.lower) && !f.num && !has(RE.cause, f.lower)) {
      out.push(mkIssue("chartonly", block, q,
        "차트를 언급했지만 그 차트에서 무엇을 결론지었는지가 없습니다. 차트가 장식으로 읽히는 지점입니다. (" + detail + ")",
        "차트 제목을 결론 문장으로 바꾸고, 차트는 그 결론의 근거로만 남기세요.",
        "‘[지표]는 [수치]로 [비교 대상]보다 [±00]이다’ — 이 한 문장을 차트 제목으로 올리고, 차트는 아래에 근거로 둡니다."));
    }

    if (f.len > 130) {
      out.push(mkIssue("longsent", block, short(q, 90),
        "한 문장에 결론·근거·해석이 섞여 있습니다(" + f.len + "자). 읽는 사람이 두 번 읽어야 하고, 발표할 때도 말이 꼬입니다. (" + detail + ")",
        "결론 → 근거 수치 → 해석·제안 세 문장으로 나누세요. 한 문장에는 한 메시지만 남깁니다.",
        "[결론 한 문장]. 근거는 [수치]([기간], [비교 기준])입니다. 그래서 [대상]에게 [실행]을 [시점]에 적용하고 [지표]로 확인합니다."));
    }

    return out;
  }

  function titleIssue(block) {
    if (!block.title) return null;
    var title = String(block.title || "").replace(/^\d+[.)\s]*/, "").trim();
    if (!title || title.length > 26) return null;
    if (/^(프로젝트|project|과제|주제|발표|portfolio|포트폴리오)\s*\d*/i.test(title)) return null;
    if (!RE.titleNoun.test(title)) return null;
    if (RE.titleVerb.test(title)) return null;
    return mkIssue("titleonly", block, "‘" + title + "’",
      "장표 제목이 주제어입니다. 첫 1~2분 안에 훑는 문서에서 제목이 결론을 말하지 않으면, 그 장은 읽히지 않고 넘어갑니다.",
      "제목을 결론 문장으로 바꾸세요. ‘무엇을 분석했다’가 아니라 ‘무엇을 확인했다’입니다.",
      "‘" + title + "’ → ‘" + title.replace(RE.titleNoun, "").trim() + "에서 [결론 한 문장]을 확인했다’ (예: ‘매출 분석’ → ‘매출은 늘었지만 재구매 고객 매출은 3분기 연속 줄었다’)");
  }

  /* 제목 줄이 아니라 실제 문장(설명문)을 인용 대상으로 고릅니다. */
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
    var blockIssues = [];
    var all = [];

    var ctx = {
      baselineOk: count(RE.base, t, 99) >= 4,
      causeOk: count(RE.cause, t, 99) >= 3 && has(RE.infer, t)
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
          base: has(RE.base, s),
          period: has(RE.period, s),
          cause: has(RE.cause, s),
          infer: has(RE.infer, s)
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

    var docIssues = [];
    var questions = doc.sentences.filter(function (s) { return has(RE.question, s.s); });
    var first = firstRealSentence(doc);
    var last = doc.sentences.length ? doc.sentences[doc.sentences.length - 1].s : "";

    if (!has(RE.problem, t) && questions.length < 1) {
      docIssues.push(mkIssue("noproblem", null, short(first, 70),
        "문서 어디에도 ‘무엇을 판단하려는 분석인지’를 밝힌 문장이 없습니다. 이 상태로는 뒤의 분석이 모두 “그래서 뭐?”로 읽힙니다.",
        "첫 장에 누가·어떤 회의에서·무엇을 정하려는지 한 문장을 넣고, 검증 가능한 질문 2~3개를 붙이세요.",
        "이 문서는 [지원 직무의 누가]가 [어떤 회의]에서 [무엇을 결정]할 때 쓰는 분석입니다. 확인할 질문은 ① [질문1] ② [질문2] ③ [질문3]입니다."));
    }

    var rateHits = count(RE.rate, t, 9);
    if (rateHits >= 3 && !has(RE.metricDef, t)) {
      var rateSent = (doc.sentences.filter(function (s) { return has(RE.rate, s.s); })[0] || {}).s || first;
      docIssues.push(mkIssue("nometricdef", null, short(rateSent, 70),
        "비율·지표를 여러 번 쓰셨지만 분자·분모·기간·제외 조건이 문서에 없습니다. 같은 ‘재구매율’도 정의가 다르면 숫자가 달라지고, 면접에서 이 질문이 나오면 방어할 근거가 없습니다.",
        "핵심 지표마다 계산식 한 줄, 기간, 제외 조건을 표 각주에 적으세요. 세 줄이면 문서의 신뢰도가 달라집니다.",
        stripEnd(short(rateSent, 60)) + " — 정의: [분자] ÷ [분모], 기간 [최근 12개월], 제외 [반품·테스트 주문·중복 계정]."));
    }

    if (!has(RE.action, t)) {
      docIssues.push(mkIssue("noaction", null, short(last, 70),
        "분석 결과는 있는데 ‘그래서 무엇을 할 것인가’가 문서에 없습니다. 서류 평가에서 실행 제안은 분석 실력만큼 무게가 있습니다.",
        "마지막 장에 실행 제안 2~3개를 넣고, 각각 대상·시점·채널·확인 지표를 붙이세요.",
        "대상 [30일 안에 재구매하지 않은 고객 1,200명]에게 [이번 달] [두 번째 구매 쿠폰]을 발송하고, [4주 뒤 재구매율 32%→38%]로 확인합니다. 우선순위는 ① [쿠폰] ② [앱 푸시]입니다."));
    }

    if (!has(RE.contrib, t)) {
      docIssues.push(mkIssue("nocontrib", null, short(first, 70),
        "문서에 ‘내가 무엇을 결정했는지’가 한 번도 나오지 않습니다. 이대로면 팀 성과로 읽히고, 지원자의 판단은 평가되지 않습니다.",
        "전처리·기준 설정·해석 중 최소 두 곳에 본인이 내린 결정과 이유를 문장으로 남기세요.",
        "3개월 주문 로그 [120만 건]에서 [코호트 기준]을 직접 정의(SQL)했고, [반품·중복 계정] 제외 기준을 팀에 제안해 확정했습니다. 그 결과 재구매율이 기존 집계보다 [6%p] 낮게 측정되는 것을 확인했습니다."));
    }

    if (!has(RE.limit, t)) {
      docIssues.push(mkIssue("nolimit", null, short(last, 70),
        "한계와 다음 단계가 없습니다. 한계를 아는 지원자로 보이는 것과, 질문을 받고 그 자리에서 처음 생각하는 것은 평가가 다릅니다.",
        "마지막 장에 ‘한계 — / 다음 단계 —’ 두 줄을 넣으세요. 한계는 데이터와 방법에서 찾으면 됩니다.",
        "한계 — [3개월] 데이터로 [계절성]을 통제하지 못했습니다. 다음 단계 — [전년 동월] 데이터를 확보해 계절 조정 후 재분석하고, [코호트 기준]을 [00]으로 바꿔 확인하겠습니다."));
    }

    if (doc.blocks.length >= 3 && !has(RE.summary, t)) {
      docIssues.push(mkIssue("nosummary", null, short(first, 70),
        "요약 장이 없습니다. 채용 담당자는 보통 3~5분 안에 훑기 때문에, 첫 장에서 목적·결과·제안이 잡히지 않으면 뒤는 읽히지 않습니다.",
        "프로젝트마다 1장 요약을 맨 앞에 두세요. 배경·문제·데이터·핵심 발견 3개·최종 판단·본인 기여, 여섯 칸이면 충분합니다.",
        "1장 요약 — 배경 1줄 / 문제 1줄 / 데이터([기간], [규모]) / 핵심 발견 3개 / 최종 판단 / 본인 기여. 이 여섯 칸으로 첫 장을 채웁니다."));
    }

    if (!has(RE.jobMatch, t)) {
      docIssues.push(mkIssue("jobsignal", null, short(first, 70),
        "지원 직무·산업과 이 프로젝트를 잇는 문장이 없습니다. 채용 담당자는 첫 장에서 ‘우리 일을 바로 할 수 있나’를 먼저 봅니다.",
        "첫 장에 ‘지원 직무에서 반복되는 업무 → 그 업무에서 판단하는 것 → 그래서 이 데이터를 골랐다’ 세 문장을 넣으세요.",
        "이커머스 그로스 직무에서 매주 채널별 신규 고객 획득 비용을 비교하는 일을 한다면, 이 분석은 [채널별 CAC]를 같은 기준으로 비교하는 판단 구조를 보여줍니다."));
    }

    docIssues.forEach(function (i) {
      if (/^(noproblem|nocontrib|nolimit|nosummary|noaction|jobsignal)$/.test(i.rule)) i.quote = "";
    });
    docIssues.sort(function (a, b) { return b.weight - a.weight; });
    docIssues = docIssues.slice(0, 5);

    /* Before → After: 규칙별로 가장 강한 것 하나씩 */
    var byRule = {};
    docIssues.concat(all).forEach(function (i) {
      if (!byRule[i.rule] || byRule[i.rule].weight < i.weight) byRule[i.rule] = i;
    });
    var rewrites = Object.keys(byRule).map(function (k) { return byRule[k]; });
    rewrites.sort(function (a, b) { return b.weight - a.weight; });
    rewrites = rewrites.slice(0, 6);

    return { docIssues: docIssues, blockIssues: blockIssues, allIssues: all, rewrites: rewrites };
  }

  /* ---------------------------------------------------------
     5. 면접 압박 질문
     --------------------------------------------------------- */
  function buildQuestions(doc) {
    var map = {};
    doc.docIssues.concat(doc.allIssues || []).forEach(function (i) { if (!map[i.rule]) map[i.rule] = i; });
    var info = doc.info || {};
    var role = info.roleLabel || "지원 직무";
    var t = doc.text.toLowerCase();
    var qs = [];

    function add(text, intent, points, evidence) {
      qs.push({ text: text, intent: intent, points: points, evidence: evidence || "" });
    }

    if (map.nobase) {
      add("‘" + short(map.nobase.quote, 24) + "’ — 이 수치가 높은지 낮은지 판단할 기준은 무엇이었나요? 업종 평균은 확인해 보셨습니까?",
        "숫자를 읽고 판단까지 갔는지 봅니다. 기준 없는 수치는 대개 이 질문에서 무너집니다.",
        ["비교 집단(전월·동월·업종 평균·상위 20%)과 그 기준을 고른 이유", "분석 기간과 제외 조건(반품·중복 계정·테스트 주문)", "기준이 없을 때의 대안(내부 과거 데이터로 기준 만들기)"],
        map.nobase.quote);
    } else {
      add("이 프로젝트에서 내린 결론 중, 숫자 하나로 방어할 수 있는 것은 무엇입니까?",
        "결론이 실제 데이터에 붙어 있는지 확인합니다.",
        ["결론 한 문장과 그 근거 수치", "비교 기준과 기간", "반대 해석이 가능한 지점과 반박 근거"],
        doc.sentences[0] ? doc.sentences[0].s : "");
    }

    if (map.noproblem || map.jobsignal) {
      add("이 프로젝트를 왜 시작하셨고, 어떤 회의에서 어떤 결정을 돕는 분석이었나요?",
        "분석이 업무·의사결정과 연결되는지 봅니다. 포트폴리오가 결과물 모음으로 읽히는 지원자에게 가장 먼저 나오는 질문입니다.",
        ["의사결정 주체·상황(누가, 어떤 회의에서)", "검증 가능한 질문 2~3개", "지원 직무에서 같은 판단을 어디에 쓰는지"],
        map.noproblem ? map.noproblem.quote : (map.jobsignal ? map.jobsignal.quote : ""));
    }

    if (map.nometricdef) {
      add("‘" + short(map.nometricdef.quote, 22) + "’ — 이 지표의 분모는 무엇이고, 반품이나 중복 계정은 어떻게 처리하셨나요?",
        "지표 정의를 본인이 세웠는지 봅니다. 남이 만든 대시보드를 읽은 사람과 직접 정의한 사람이 여기서 갈립니다.",
        ["분자·분모 정의와 계산식", "기간·제외 조건·중복 처리", "정의를 바꾸면 결론이 달라지는지 검증한 결과"],
        map.nometricdef.quote);
    }

    if (map.vagueaction || map.noaction) {
      add("그래서 다음 주 월요일에 무엇을 하시겠습니까? 예산이 없다면요?",
        "실행 제안이 현실적인지 봅니다. ‘마케팅 강화’로 답하면 여기서 끝납니다.",
        ["대상 세그먼트와 규모(명/건)", "채널·시점·실행 내용", "성과 확인 지표와 측정 시점(예: 4주 뒤 재구매율)"],
        map.vagueaction ? map.vagueaction.quote : (map.noaction ? map.noaction.quote : ""));
    }

    if (map.nocontrib || map.toolonly) {
      add("팀 프로젝트라고 하셨는데, 이 판단 중 본인이 결정한 것은 무엇입니까?",
        "기여도와 판단의 깊이를 봅니다. 툴 나열로 답하면 점수가 되지 않습니다.",
        ["본인이 정한 기준·제외 조건·해석 2가지", "팀에서 의견이 갈렸던 지점과 설득 과정", "본인 판단이 결과를 어떻게 바꿨는지"],
        map.nocontrib ? map.nocontrib.quote : (map.toolonly ? map.toolonly.quote : ""));
    }

    if (map.nolimit) {
      add("이 분석의 한계는 무엇이고, 데이터가 하나 더 있었다면 무엇을 보시겠습니까?",
        "자기 분석의 경계를 아는지 봅니다. 한계를 말할 수 있는 지원자는 면접에서 신뢰를 얻습니다.",
        ["통제하지 못한 요인(기간·계절성·표본)", "결론이 뒤집힐 조건", "다음 분석으로 이어지는 한 단계"],
        map.nolimit.quote);
    }

    /* 좋은 문서에도 반드시 나오는 압박 질문 — 정의·검증·한계 */
    var metricSent = "";
    doc.sentences.forEach(function (x) { if (!metricSent && /(율|률|비중|전환|객단가)/.test(x.s)) metricSent = x.s; });
    if (!map.nometricdef) {
      add("‘" + short(metricSent || "핵심 지표", 22) + "’의 분모와 제외 조건을 다시 설명해 주시겠어요? 정의를 바꾸면 결론이 달라집니까?",
        "지표를 직접 정의했는지, 정의에 따라 결론이 흔들린다는 것을 아는지 봅니다.",
        ["분자·분모와 계산식", "기간·제외 조건(반품·중복 계정)", "정의를 바꿨을 때 결론이 달라지는지 검증한 결과"],
        metricSent);
    }
    if (!map.vagueaction && !map.noaction) {
      add("제안하신 실행의 효과는 무엇으로 확인하시겠습니까? 대조군은 어떻게 두나요?",
        "실행과 측정을 한 쌍으로 생각하는지 봅니다.",
        ["확인 지표와 측정 시점", "대조군·비교군 설계", "효과가 없을 때의 다음 수"],
        "");
    }
    if (!map.nolimit) {
      add("이 분석의 한계와, 데이터가 하나 더 있었다면 무엇을 보시겠습니까?",
        "자기 분석의 경계를 아는지 봅니다. 한계를 먼저 말하는 지원자는 신뢰를 얻습니다.",
        ["통제하지 못한 요인(기간·계절성·표본)", "결론이 뒤집힐 조건", "다음 분석으로 이어지는 한 단계"],
        "");
    }

    /* 문서에 나온 기법에 붙는 질문 */
    if (/(a\/b|ab\s*테스트|실험군|대조군|홀드아웃)/i.test(t)) {
      add("실험 기간과 표본 크기는 어떻게 정했나요? 중간에 결과를 보고 중단하지 않은 이유는요?",
        "실험 설계를 이해하고 있는지 봅니다.",
        ["최소 표본 크기 계산 근거", "실험 기간과 외부 요인 통제", "중간 확인 금지와 판정 기준"],
        "");
    } else if (/(회귀|랜덤포레스트|xgboost|lightgbm|머신러닝|모델링|정확도|auc|f1)/i.test(t)) {
      add("왜 그 모델을 골랐고, 성능 지표로 그것을 고른 이유는 무엇인가요?",
        "모델 선택이 문제 정의와 맞는지 봅니다.",
        ["비교한 대안 모델과 기준선(baseline)", "지표 선택 이유(불균형·비용)", "실무에서 그 성능이 충분한 근거"],
        "");
    } else if (/(코호트|리텐션|유지율|재구매)/.test(t)) {
      add("코호트 기준일은 왜 그렇게 잡았나요? 기준을 바꾸면 결론이 달라지나요?",
        "지표 설계의 민감도를 이해하는지 봅니다.",
        ["코호트 기준과 기간 설정 이유", "기준 변경 시 수치 변화", "의사결정에 미치는 영향"],
        "");
    } else if (/(sql|python|파이썬|pandas)/i.test(t)) {
      add("이 분석에서 SQL(또는 Python)로 직접 짠 부분은 어디까지이고, 가장 어려웠던 처리는 무엇이었나요?",
        "코드를 이해하고 쓰는지, 남의 코드를 돌린 것인지 봅니다.",
        ["직접 작성한 쿼리·함수의 역할", "데이터 정합성 확인 방법", "재현 가능한 형태로 남겼는지"],
        "");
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
    var res = collectIssues(doc);
    doc.docIssues = res.docIssues;
    doc.blockIssues = res.blockIssues;
    doc.allIssues = res.allIssues;
    doc.rewrites = res.rewrites;
    doc.scored = scoreDoc(doc, res.docIssues.concat(res.allIssues || []));
    doc.total = doc.scored.reduce(function (a, c) { return a + c.p; }, 0);
    doc.grade = gradeOf(doc.total);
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
      "프로젝트 1. 서울시 상권 매출 데이터 분석",
      "코로나 이후 외식업 매출이 감소해서 서울시 상권 매출 데이터를 분석했습니다. 다양한 업종과 세대를 비교했고, 다양한 요인을 확인하기 위해 여러 가지 분석을 진행했습니다.",
      "데이터 전처리",
      "결측치와 이상치를 제거하고 업종별·분기별 매출을 집계했습니다. Python과 Tableau를 사용했습니다.",
      "분석 결과",
      "20대 여성 매출 비중 46%로 가장 높음. 1인 가구가 많은 상권의 매출이 평균보다 높은 것으로 나타났습니다.",
      "2022년 3분기 매출은 전 분기보다 감소했는데, 이는 외식 물가 상승 때문에 소비가 줄어든 것으로 보입니다.",
      "서울시 상권 분석 차트",
      "실행 제안",
      "상권 활성화를 위해 다양한 마케팅을 강화하고, 고객 접근성을 개선하기 위해 노력해야 합니다.",
      "느낀 점",
      "이번 프로젝트를 통해 데이터를 직접 다뤄 보며 많이 배웠고, 분석 역량이 성장했다고 느꼈습니다."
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
      out.innerHTML = '<div class="result-card pd-analyzing"><p class="pd-analyzing-title">페이지와 문장을 나눠 확인하고 있습니다</p>' +
        '<p class="pd-analyzing-desc">문제 정의 · 지표 기준 · 해석 · 실행 제안 · 본인 기여를 순서대로 봅니다.</p>' +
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

    /* 문서 전체 지적 */
    var docCards = doc.docIssues.map(function (i) {
      return '<article class="pd-card">' +
        '<div class="pd-card-head"><span class="pd-badge">기준 ' + i.crit + " · " + esc(CRITERIA[i.crit - 1].short) + "</span><span class=\"pd-card-title\">" + esc(i.label) + "</span></div>" +
        (i.quote ? '<p class="pd-quote"><b>문서에서</b>“' + esc(i.quote) + "”</p>" : '<p class="pd-quote is-absence"><b>문서에서</b><em>이 내용을 담은 문장이 없습니다</em></p>') +
        '<p class="pd-why"><b>왜 약한가</b>' + esc(i.why) + "</p>" +
        '<p class="pd-fix"><b>어떻게 고치나</b>' + esc(i.fix) + "</p>" +
        "</article>";
    }).join("");

    /* 페이지·구간별 */
    var shownBlocks = doc.blocks.slice(0, 24);
    var pageCards = shownBlocks.map(function (b) {
      var list = (doc.blockIssues[b.index] || []);
      var sents = b.sentences.length;
      var nums = b.sentences.filter(function (s) { return has(RE.num, s); }).length;
      var flags = list.slice(0, 3).map(function (i) {
        return "<li><b>" + esc(i.label) + "</b>“" + esc(short(i.quote, 90)) + "” <span>" + esc(short(i.why, 78)) + "</span></li>";
      }).join("");
      if (!flags) {
        flags = '<li class="is-ok"><b>지적 없음</b>이 구간에서는 문장 단위로 걸리는 곳을 찾지 못했습니다. 제목이 결론인지, 수치에 기준이 있는지만 한 번 더 보세요.</li>';
      }
      return '<article class="pd-page">' +
        '<header class="pd-page-head"><span class="pd-page-no">' + (b.page ? "p." + b.page : "구간 " + (b.index + 1)) + "</span>" +
        '<h4>“' + esc(short(b.title || "제목 없음", 34)) + '”</h4>' +
        '<span class="pd-page-meta">문장 ' + sents + " · 수치 " + nums + " · 지적 " + list.length + "건</span></header>" +
        (flags ? '<ul class="pd-flags">' + flags + "</ul>" : "") +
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
          '<p class="pd-ba-before"><span>Before</span>“' + esc(short(i.before, 150)) + "”</p>" +
          '<p class="pd-ba-after"><span>After</span>“' + esc(short(i.after, 260)) + "”</p>" +
        "</div></article>";
    }).join("");

    /* 면접 질문 */
    var qCards = doc.questions.map(function (q, i) {
      return '<article class="pd-q">' +
        '<p class="pd-q-no">압박 질문 ' + (i + 1) + "</p>" +
        '<h4>' + esc(q.text) + "</h4>" +
        '<p class="pd-q-intent"><b>출제 의도</b>' + esc(q.intent) + "</p>" +
        '<ul class="pd-q-points">' + q.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" +
        (q.evidence ? '<p class="pd-q-ev"><b>문서 근거</b>“' + esc(short(q.evidence, 90)) + "”</p>" : "") +
        "</article>";
    }).join("");

    var linkBlock = "";
    if (doc.link && doc.link.ok) {
      linkBlock = '<div class="pd-block pd-block-link">' +
        '<h3 class="pd-h3">함께 넣은 링크 점검</h3>' +
        '<ul class="pd-link-list">' + doc.link.items.map(function (it) {
          return '<li class="' + (it.ok ? "is-ok" : "is-warn") + '"><b>' + (it.ok ? "확인" : "주의") + "</b>" + esc(it.label) + " — " + esc(it.note) + "</li>";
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
          '<p class="eyebrow">붙여넣은 문서 즉시 진단 · 글자로 확인 가능한 범위</p>' +
          "<h2>지금 문서는 <em>" + total + "점</em> 수준입니다</h2>" +
          '<p class="pf-grade">' + esc(grade.label) + "</p>" +
          '<p class="result-desc">' + esc(headlineOf(doc)) + "</p>" +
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

      '<div class="pd-block">' +
        '<h3 class="pd-h3">문서 전체에서 먼저 고칠 것</h3>' +
        '<p class="pd-block-desc">문서에 아예 없는 요소는 뒤의 분석이 아무리 좋아도 점수로 이어지지 않습니다. 위에서부터 손대면 서류에서 읽히는 인상이 가장 크게 바뀝니다.</p>' +
        '<div class="pd-cards">' + (docCards || '<p class="pd-none">문서 전체 단위로 걸리는 큰 누락은 찾지 못했습니다. 아래 페이지별 지적을 보세요.</p>') + "</div>" +
      "</div>" +

      '<div class="pd-block">' +
        '<h3 class="pd-h3">페이지·구간별 근거 리포트</h3>' +
        '<p class="pd-block-desc">어느 구간의 어느 문장이 왜 약한지입니다. 인용된 문장을 그대로 찾아 고치면 됩니다.</p>' +
        '<div class="pd-pages">' + pageCards + (doc.blocks.length > shownBlocks.length ? '<p class="pd-note">문서가 길어 앞 ' + shownBlocks.length + '개 구간까지만 표시했습니다. 나머지는 같은 기준으로 직접 확인해 보세요.</p>' : '') + "</div>" +
      "</div>" +

      '<div class="pd-block">' +
        '<h3 class="pd-h3">고친 문장 예시 <span class="pd-h3-sub">Before → After</span></h3>' +
        '<p class="pd-block-desc">[ ] 안은 지원자 데이터로 채우는 자리입니다. 문장 구조를 그대로 가져다 쓰면 됩니다.</p>' +
        '<div class="pd-rws">' + (rwCards || '<p class="pd-none">고칠 문장을 찾지 못했습니다. 본문을 조금 더 붙여넣어 보세요.</p>') + "</div>" +
      "</div>" +

      '<div class="pd-block">' +
        '<h3 class="pd-h3">이 문서로 나올 면접 압박 질문 ' + doc.questions.length + "개</h3>" +
        '<p class="pd-block-desc">문서에 적힌 수치·지표·기법에 맞춰 만들었습니다. 답을 문서 안에 넣어 두면 같은 질문이 와도 흔들리지 않습니다.</p>' +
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
      { text: "이 링크를 처음 연 사람이 30초 안에 무엇을 알 수 있습니까?", intent: "첫 화면의 정보 구조를 스스로 점검하게 합니다.", points: ["첫 화면에 결론 3줄이 있는지", "프로젝트 수와 지원 직무 연결", "읽는 데 걸리는 시간(3~5분)"], evidence: "" },
      { text: "링크를 연 채용 담당자가 “이 사람이 " + role + " 일을 바로 할 수 있나?”를 어디서 확인합니까?", intent: "직무 연결 문장의 위치를 확인합니다.", points: ["첫 장의 직무 연결 문장", "사용 데이터와 지표", "실행 제안의 구체성"], evidence: "" },
      { text: "이 링크에서 가장 약한 장표는 무엇이고, 왜 약합니까?", intent: "자기 문서를 비판적으로 읽는지 봅니다.", points: ["지적할 장표 1개와 이유", "어떤 기준을 못 채웠는지", "어떻게 바꿀지"], evidence: "" },
      { text: "링크가 열리지 않으면 무엇을 대신 보내시겠습니까?", intent: "제출 환경을 점검합니다.", points: ["PDF 사본 준비", "권한 없는 사람도 열리는지 확인", "모바일 화면 확인"], evidence: "" }
    ];
    var list = items.map(function (it) {
      return '<li class="' + (it.ok ? "is-ok" : "is-warn") + '"><b>' + (it.ok ? "확인" : "주의") + "</b>" + esc(it.label) + " — " + esc(it.note) + "</li>";
    }).join("");
    var qhtml = qs.map(function (q, i) {
      return '<article class="pd-q"><p class="pd-q-no">압박 질문 ' + (i + 1) + "</p><h4>" + esc(q.text) + "</h4>" +
        '<p class="pd-q-intent"><b>출제 의도</b>' + esc(q.intent) + "</p>" +
        '<ul class="pd-q-points">' + q.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul></article>";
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
      after: "재구매 고객이 만든 매출 비중이 신규 고객보다 큰가? 재구매를 만드는 요인은 첫 구매 후 30일 안의 두 번째 구매인가? — 이 두 질문에 답하는 분석입니다."
    });
    out.push({
      rule: "generic-title", label: "장표 제목", crit: 7, before: "매출 분석",
      after: "매출은 늘었지만 재구매 고객 매출은 3분기 연속 줄었다 — 줄어든 매출의 78%는 30일 안에 재구매하지 않은 고객에게서 발생했습니다."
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
    lines.push("[뜰랩 비즈 · 포트폴리오 즉시 진단]");
    lines.push("점수: " + doc.total + "/100 (" + doc.grade.label + ")");
    lines.push("");
    lines.push("■ 문서 전체에서 먼저 고칠 것");
    doc.docIssues.forEach(function (i, n) {
      lines.push((n + 1) + ". " + i.label + " — " + i.fix);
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
    lines.push("■ 면접 압박 질문");
    doc.questions.forEach(function (q, n) { lines.push((n + 1) + ". " + q.text); });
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
