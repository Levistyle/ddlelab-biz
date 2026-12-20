/* 뜰랩 비즈 · 취준생·이직자 포트폴리오 심층 자가진단
   모든 계산과 입력은 브라우저 안에서만 처리되며 어디에도 전송·저장되지 않습니다. */
(function () {
  "use strict";

  /* ---------------------------------------------------------
     1. 10개 평가 기준 (현직자 관점의 진단 기준)
     각 문항의 선택지는 1 / 4 / 7 / 10점 수준입니다.
     --------------------------------------------------------- */
  var CRITERIA = [
    {
      id: "fit",
      question: "지원하는 직무·산업과 프로젝트가 이어져 보이나요?",
      no: 1,
      name: "지원 직무·산업과의 연관성",
      short: "직무 연관성",
      tip: "서류 검토 기준에서는 첫 장에서 “우리 팀 일을 이 사람이 바로 할 수 있나”를 확인합니다. 분석 실력보다 먼저 보이는 항목입니다.",
      options: [
        { p: 10, label: "지원 직무·산업과 같은 문제를 다룬 프로젝트이고, 왜 이 주제를 골랐는지와 입사 후 어디에 쓸 수 있는지까지 첫 장에 적혀 있다." },
        { p: 7, label: "직무와 관련된 주제를 골랐고 선택 이유도 있지만, 지원 산업이나 회사와의 연결은 직접 설명하지 않았다." },
        { p: 4, label: "분석 주제는 좋지만 지원 직무와의 연결이 간접적이고, 선택 이유는 “관심이 있어서” 수준이다." },
        { p: 1, label: "유명 공공데이터나 튜토리얼 데이터를 그대로 썼고, 지원 직무와의 관련성이나 선택 이유가 없다." }
      ],
      steps: [
        "첫 장에 ‘이 프로젝트를 왜 골랐는지’를 3문장으로 넣으세요. 지원 직무에서 반복되는 업무 → 그 업무에서 판단해야 하는 것 → 그래서 이 데이터를 골랐다, 순서로 씁니다.",
        "프로젝트 마지막 장에 ‘입사 후 이 분석을 어디에 쓸 수 있는지’ 한 줄을 붙이세요. 읽는 사람이 스스로 연결하지 않아도 되게 만드는 것이 핵심입니다.",
        "지원 산업과 무관한 토이 프로젝트는 빼거나, 같은 분석을 지원 산업 데이터로 다시 돌린 버전으로 교체하세요."
      ],
      before: "서울시 상권 매출 데이터를 활용한 분석",
      after: "오픈 3개월 내 폐업률이 높은 카페 상권을 판단해 신규 입점 후보지 3곳을 좁히는 분석. 이커머스 그로스 직무에서 채널별 신규 고객 획득 비용을 비교하는 판단 구조와 같습니다."
    },
    {
      id: "problem",
      question: "무엇을 판단하려는 분석인지 첫 장에서 보이나요?",
      no: 2,
      name: "문제 정의의 명확성",
      short: "문제 정의",
      tip: "문제 정의가 없으면 뒤의 분석은 전부 “그래서 뭐?”가 됩니다. 면접에서 가장 먼저 파고드는 지점입니다.",
      options: [
        { p: 10, label: "첫 장에 ‘누구의 어떤 의사결정을 돕는 분석인지’가 한 문장으로 있고, 분석 질문 2~3개가 검증 가능한 형태로 제시되어 있다." },
        { p: 7, label: "해결하려는 문제는 있지만 분석 질문이 넓게 잡혀 있어, 결과가 나온 뒤에야 무엇을 밝힌 건지 정리된다." },
        { p: 4, label: "“매출 분석”, “고객 분석”처럼 주제만 있고, 무엇을 판단하려는 분석인지 문장으로 적혀 있지 않다." },
        { p: 1, label: "데이터에 있는 항목을 순서대로 분석했고, 문제 정의 장표 자체가 없다." }
      ],
      steps: [
        "분석을 시작하기 전에 ‘누가, 어떤 회의에서, 무엇을 정하려고 이 분석을 보는가’를 한 문장으로 쓰세요.",
        "그 문장을 검증 가능한 질문 2~3개로 쪼개세요. ‘~인가?’로 끝나고, 데이터로 예/아니오 또는 숫자로 답할 수 있어야 합니다.",
        "답이 나온 뒤 지워도 되는 질문은 덜어내고, 첫 장에는 남은 질문 3개만 두세요."
      ],
      before: "고객 데이터를 분석하여 매출 증대 방안을 도출",
      after: "재구매 고객이 만든 매출 비중이 신규 고객보다 큰가? / 재구매를 만드는 요인은 첫 구매 후 30일 안의 두 번째 구매인가? — 이 두 질문에 답하는 분석입니다."
    },
    {
      id: "metric",
      question: "지표와 판단 기준을 왜 그렇게 잡았는지 설명되어 있나요?",
      no: 3,
      name: "지표와 판단 기준의 타당성",
      short: "지표·기준",
      tip: "‘32%’라는 숫자는 기준이 없으면 아무 의미가 없습니다. 기준을 쓴 사람만 면접에서 그 숫자를 방어할 수 있습니다.",
      options: [
        { p: 10, label: "핵심 지표의 계산식, 분석 기간, 비교 집단, 기준값을 표로 밝히고 왜 그 기준을 택했는지 근거까지 붙였다." },
        { p: 7, label: "지표와 기간은 정리되어 있지만, 비교 집단이나 기준값의 근거가 약하다." },
        { p: 4, label: "지표는 있는데 기간·비교 기준이 없어서, 그 수치가 높은지 낮은지 판단할 수 없다." },
        { p: 1, label: "평균과 비율만 나열했고, 지표를 어떻게 정의했는지 어디에도 적혀 있지 않다." }
      ],
      steps: [
        "핵심 지표마다 계산식을 한 줄로 적으세요. (예: 재구매율 = 최근 12개월 내 2회 이상 구매 고객 수 ÷ 전체 구매 고객 수)",
        "비교 기준을 반드시 붙이세요. 전월, 전년 동월, 동일 업종 평균, 상위 20% 중 하나를 고르고 왜 그 기준인지 한 줄 붙입니다.",
        "분석 기간과 제외 조건(반품, 테스트 주문, 중복 계정)을 표 각주에 적으세요. 이 한 줄이 문서의 신뢰도를 크게 바꿉니다."
      ],
      before: "재구매율 32%로 낮은 편",
      after: "최근 12개월 2회 이상 구매 고객 비율 32% (반품·테스트 주문 제외, 동일 업종 평균 41%). 평균과의 9%p 차이는 신규 고객 비중이 높은 구조에서 발생했습니다."
    },
    {
      id: "logic",
      question: "분석 순서가 문제 정의를 따라가나요?",
      no: 4,
      name: "분석 과정의 논리성",
      short: "분석 논리",
      tip: "차트 개수가 아니라 ‘왜 이 순서로 봤는지’가 실력으로 보입니다. 면접 검토 기준에서도 장표 흐름을 그대로 질문으로 씁니다.",
      options: [
        { p: 10, label: "문제 정의와 분석 순서가 장표 흐름에서 그대로 이어지고, 모든 분석이 앞의 질문에 답하는 데 쓰인다. 중복 차트가 없다." },
        { p: 7, label: "분석 순서는 자연스럽지만, 문제 정의와 직접 연결되지 않는 분석이 1~2개 섞여 있다." },
        { p: 4, label: "분석은 많이 했는데 왜 이 순서인지 설명이 없고, 질문과 상관없는 차트가 여러 장 있다." },
        { p: 1, label: "데이터 컬럼 순서대로 분석하고 시각화했으며, 결론과 이어지지 않는다." }
      ],
      steps: [
        "장표 상단에 ‘이 장에서 답할 질문’ 한 줄을 붙이고, 그 질문에 답하지 않는 장표는 삭제하거나 부록으로 보내세요.",
        "분석 순서를 현상 확인 → 원인 후보 좁히기 → 검증 → 실행 제안 4단계로 정리하고, 각 장표가 어느 단계인지 표시하세요.",
        "같은 내용을 다른 각도로 보여주는 중복 차트는 하나만 남기세요. 장수가 줄면 논리가 오히려 선명해집니다."
      ],
      before: "월별 매출 → 연령별 매출 → 성별 매출 → 시간대별 매출 (4장)",
      after: "① 월별 매출이 실제로 줄었는가(현상) ② 줄어든 폭이 특정 연령·시간대에 몰려 있는가(원인 후보) ③ 그 구간의 객단가와 방문 빈도가 낮은가(검증) — 4장을 3장으로 합칩니다."
    },
    {
      id: "insight",
      question: "수치를 의미와 원인까지 해석했나요?",
      no: 5,
      name: "결과 해석의 깊이",
      short: "결과 해석",
      tip: "수치를 읽는 것과 의미를 판단하는 것은 다른 일입니다. 서류 검토 기준에서는 두 번째를 봅니다.",
      options: [
        { p: 10, label: "수치 → 의미 → 원인 가설 → 확인이 필요한 데이터를 구분해 쓰고, 확인된 사실과 추론이 문장에서 구분된다." },
        { p: 7, label: "“높다·낮다”를 넘어 의미까지 썼지만, 원인은 단정하거나 비어 있다." },
        { p: 4, label: "수치와 차트는 많은데 해석 문장이 한두 줄뿐이다." },
        { p: 1, label: "차트만 붙였고 해석이 없거나, 확인되지 않은 원인을 사실처럼 단정했다." }
      ],
      steps: [
        "결과마다 ‘사실 / 의미 / 판단 / 제안’ 4줄로 다시 쓰세요. 사실에는 데이터 근거를 붙이고, 의미부터는 해석이라는 것이 드러나게 씁니다.",
        "원인은 ‘가능한 가설’로 쓰고, 그 가설을 확인하려면 어떤 데이터가 더 필요한지 한 줄 붙이세요. 단정하면 면접에서 바로 반격당합니다.",
        "차트 옆에 결론 한 문장을 붙이세요. ‘20대 비중 46%’가 아니라 ‘20대가 매출은 만들지만 객단가는 낮다’입니다."
      ],
      before: "20대 여성 매출 비중 46%로 가장 높음",
      after: "20대 여성 매출 비중이 46%로 가장 높다(사실). 다만 이 집단의 객단가는 전체 평균보다 12% 낮아, 매출 기여에 비해 마진 기여는 낮다(데이터로 확인). 낮은 객단가의 원인은 가설이며, 프로모션 반응 데이터로 확인이 필요하다(추론)."
    },
    {
      id: "action",
      question: "분석 결과가 구체적인 실행으로 이어지나요?",
      no: 6,
      name: "비즈니스 실행 제안",
      short: "실행 제안",
      tip: "“마케팅 강화”는 누구나 쓸 수 있는 문장입니다. 서류 검토 기준에서는 ‘내일 출근하면 뭘 할지’가 보이는 제안을 찾습니다.",
      options: [
        { p: 10, label: "누구를 대상으로 무엇을 언제 어떤 채널로 실행하고, 어떤 지표로 성과를 확인할지까지 적혀 있으며 우선순위가 있다." },
        { p: 7, label: "실행 제안은 있지만 대상이나 시점이 넓고, 성과를 확인할 지표가 빠져 있다." },
        { p: 4, label: "“마케팅을 강화한다”, “프로모션을 진행한다”처럼 어느 회사에나 붙일 수 있는 문장이다." },
        { p: 1, label: "실행 제안이 없거나, 분석 결과와 무관한 제안이 붙어 있다." }
      ],
      steps: [
        "모든 제안을 ‘누구를 대상으로 / 어떤 상황에서 / 무엇을 실행하고 / 어떤 지표로 확인한다’ 4칸으로 다시 쓰세요. 네 칸이 다 차지 않으면 제안이 아니라 소망입니다.",
        "실행 우선순위를 붙이세요. 이번 달 1개, 다음 달 2개처럼 순서와 기간을 적으면 실무 감각이 드러납니다.",
        "성과 확인 지표와 측정 시점을 한 줄로 붙이세요. (예: 4주 뒤 재구매율, 비교 대상 2,000명)"
      ],
      before: "신규 고객 유입을 위한 마케팅을 강화한다",
      after: "첫 구매 후 30일 안에 재구매하지 않은 고객 1,200명에게 2주차에 두 번째 구매 쿠폰을 발송한다. 4주 뒤 발송군과 미발송군의 재구매율을 비교하고, 목표는 32%에서 38%다."
    },
    {
      id: "message",
      question: "앞부분에서 핵심 메시지가 잡히나요?",
      no: 7,
      name: "프로젝트 요약과 핵심 메시지",
      short: "요약·메시지",
      tip: "서류 검토 기준에서는 앞부분에 강점과 결론이 보이지 않으면 뒤의 분석까지 읽히기 어렵습니다.",
      options: [
        { p: 10, label: "프로젝트마다 1장 요약이 앞에 있고, 모든 장표 제목이 결론 문장이다." },
        { p: 7, label: "요약 장은 있지만 결론이 빠져 있고, 일부 장표 제목은 ‘매출 분석’ 같은 주제어에 머문다." },
        { p: 4, label: "프로젝트 배경 설명이 길고, 핵심 결과가 여러 장에 흩어져 있다." },
        { p: 1, label: "요약 없이 분석 화면부터 시작하고, 제목만 읽어서는 결론을 알 수 없다." }
      ],
      steps: [
        "프로젝트마다 1장 요약을 맨 앞에 두세요. 배경 / 문제 / 데이터 / 핵심 발견 3개 / 최종 판단 / 본인 기여, 6칸이면 충분합니다.",
        "모든 장표 제목을 결론 문장으로 바꾸세요. ‘매출 분석’ → ‘재구매 고객 12%가 매출의 절반을 만든다’.",
        "같은 결론이 여러 장에 흩어져 있으면 한 장으로 모으고, 나머지는 근거 장으로 내리세요."
      ],
      before: "2. 매출 분석 / 3. 고객 분석",
      after: "2. 매출은 늘었지만 재구매 고객 매출은 3분기 연속 줄었다 / 3. 줄어든 매출의 78%는 30일 안에 재구매하지 않은 고객에게서 발생했다"
    },
    {
      id: "contribution",
      question: "내가 무엇을 결정하고 했는지 보이나요?",
      no: 8,
      name: "본인 기여도와 역량 증명",
      short: "본인 기여",
      tip: "팀 프로젝트에서 ‘무엇을 했는지’가 없으면 평가는 팀 성과로 돌아갑니다. 본인의 판단이 보여야 점수가 됩니다.",
      options: [
        { p: 10, label: "팀 프로젝트라면 맡은 범위와 판단 지점이 장표마다 표시되어 있고, 전처리·기준 설정·해석에서 내린 결정이 문장으로 남아 있다." },
        { p: 7, label: "역할은 적혀 있지만 ‘분석 담당’ 수준이고, 어떤 판단을 했는지는 드러나지 않는다." },
        { p: 4, label: "사용한 툴과 기법만 나열되어 있고, 내가 무엇을 결정했는지 알 수 없다." },
        { p: 1, label: "팀 결과만 있고 본인 기여가 어디에도 적혀 있지 않다." }
      ],
      steps: [
        "팀 프로젝트 장표마다 ‘내가 결정한 것’을 표시하세요. 데이터 범위, 제외 조건, 지표 정의, 해석 중 최소 2개는 본인 몫이어야 합니다.",
        "사용 툴 목록은 지우고 ‘무엇을 위해 그 툴을 썼는지’로 바꾸세요. (예: SQL로 3개월 주문 로그 120만 건에서 재구매 코호트 추출)",
        "기여도 비율보다 판단 근거를 먼저 쓰세요. ‘전처리 40%’보다 ‘반품 데이터를 제외하기로 판단한 이유’가 훨씬 강합니다."
      ],
      before: "Python, SQL, Tableau 활용 / 팀 프로젝트에서 데이터 분석 담당",
      after: "3개월 주문 로그 120만 건에서 코호트 기준을 직접 정의(SQL). 반품·중복 계정 제외 기준을 팀에 제안해 확정했고, 그 결과 재구매율이 기존 집계보다 6%p 낮게 측정됨을 확인했습니다."
    },
    {
      id: "visual",
      question: "제목만 읽어도 결론이 보이나요?",
      no: 9,
      name: "문서의 가독성과 시각적 전달력",
      short: "가독성·전달력",
      tip: "디자인 점수는 화려함이 아니라 ‘제목만 읽어도 결론이 보이는가’입니다.",
      options: [
        { p: 10, label: "모든 장표 제목이 결론이고, 장표당 메시지 하나에 근거 차트 1~2개, 색·폰트·여백이 일관된다." },
        { p: 7, label: "전체적으로 읽기 쉽지만 일부 장표에 정보가 많고, 제목이 주제어에 머문다." },
        { p: 4, label: "글자가 작고 한 장에 표·차트·본문이 함께 있어 어디를 먼저 봐야 할지 모르겠다." },
        { p: 1, label: "차트가 장식처럼 붙어 있고, 색과 정렬이 장표마다 달라 읽기 어렵다." }
      ],
      steps: [
        "장표당 메시지 1개, 근거 차트 1~2개로 줄이세요. 나머지는 부록으로 옮깁니다.",
        "차트에서 불필요한 축·범례를 덜고, 강조할 막대 하나만 색을 남기세요. 색은 2~3개로 제한합니다.",
        "본문은 14pt 이상, 표는 5열 이내, 여백은 최소 1cm를 유지하세요. PDF로 바꾼 뒤 휴대폰 화면에서 한 번 더 확인합니다."
      ],
      before: "한 장에 표 2개, 차트 2개, 본문 6줄",
      after: "상단 한 줄 결론 → 좌측 차트 1개(강조 막대 1개) → 우측 해석 3줄 → 하단 확인 지표 1줄"
    },
    {
      id: "interview",
      question: "면접에서 이 문서만으로 답할 수 있나요?",
      no: 10,
      name: "면접 활용 가능성",
      short: "면접 활용",
      tip: "문서에 근거가 없으면 면접에서 말로 메워야 합니다. 그 순간 신뢰가 가장 많이 깎입니다.",
      options: [
        { p: 10, label: "기준 선택 이유, 분석의 한계, 다음에 할 분석까지 문서에 있어서 어떤 질문이 와도 문서 안에서 답을 찾을 수 있다." },
        { p: 7, label: "대부분 설명되어 있지만 한계나 보완 방향은 문서에 없어 말로 메워야 한다." },
        { p: 4, label: "결과 설명은 되지만, “왜 이 방법을 썼나”를 물으면 문서에 근거가 없다." },
        { p: 1, label: "숫자만 있어서 면접에서 설명할 근거를 문서에서 찾을 수 없다." }
      ],
      steps: [
        "장표마다 예상 질문 1개와 답을 메모하고, 그중 문서에 없는 답은 문서에 문장으로 넣으세요.",
        "‘이 분석의 한계와 다음에 할 분석’을 마지막 장에 붙이세요. 한계를 아는 지원자로 보입니다.",
        "기준을 왜 그렇게 잡았는지 각주로 남기세요. 면접 검토 기준에서 거의 항상 나오는 질문입니다."
      ],
      before: "면접에서 물어보면 설명할 수 있음(문서에는 없음)",
      after: "마지막 장: 한계 — 3개월 데이터로 계절성을 통제하지 못했습니다. 다음 단계 — 전년 동월 데이터를 확보해 계절 조정 후 재분석합니다."
    }
  ];

  var ROLES = ["데이터 분석가", "그로스·퍼포먼스 마케터", "서비스 기획·PM", "기타"];
  var CAREERS = ["신입", "중고신입", "경력"];

  function gradeOf(total) {
    if (total >= 90) return { band: "90~100점", label: "진단 기준에서 결론과 근거가 잘 갖춰진 수준", short: "최상위", desc: "지금 문서는 진단 기준에서 강점이 먼저 읽히는 구조입니다. 남은 일은 면접 질문에 문서 근거로 답하는 연습입니다." };
    if (total >= 80) return { band: "80~89점", label: "강점이 분명하지만 일부 보완이 필요한 수준", short: "강점이 분명한 수준", desc: "핵심은 갖춰져 있습니다. 아래에서 지적한 항목만 손보면 문서의 설득력이 크게 올라갑니다." };
    if (total >= 70) return { band: "70~79점", label: "기본 구조는 있으나 차별성이 부족한 수준", short: "기본 구조는 있는 수준", desc: "형식은 갖췄지만 직무와의 연결과 실행 제안이 약합니다. 이 두 곳이 문서의 차별 신호가 갈리는 지점입니다." };
    if (total >= 60) return { band: "60~69점", label: "분석 결과는 있으나 설득력이 부족한 수준", short: "설득력 보완이 필요한 수준", desc: "분석은 했지만 읽는 사람 입장의 설명이 빠져 있습니다. 문제 정의와 해석 문장을 다시 쓰는 것이 가장 빠른 길입니다." };
    return { band: "59점 이하", label: "전면적인 구조 수정이 필요한 수준", short: "구조 수정이 필요한 수준", desc: "지금 상태로 제출하면 분석 결과 모음으로 읽힙니다. 첫 장 구성부터 다시 잡고, 아래 처방 순서대로 손대는 편이 빠릅니다." };
  }

  /* ---------------------------------------------------------
     2. 요소 · 상태
     --------------------------------------------------------- */
  var el = {
    quiz: document.getElementById("pf-quiz"),
    body: document.getElementById("pf-body"),
    count: document.getElementById("pf-count"),
    topic: document.getElementById("pf-topic"),
    progress: document.getElementById("pf-progress"),
    bar: document.getElementById("pf-bar"),
    back: document.getElementById("pf-back"),
    next: document.getElementById("pf-next"),
    footnote: document.getElementById("pf-footnote"),
    result: document.getElementById("pf-result"),
    toast: document.getElementById("pf-toast")
  };

  var state = {
    step: 0, /* 0 = 지원자 정보, 1~10 = 문항, 11 = 결과 */
    info: { role: "", roleEtc: "", industry: "", career: "", tools: "", company: "", portfolio: "" },
    answers: {} /* id -> points */
  };

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  var toastTimer = null;
  function showToast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove("show"); }, 2400);
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        return new Promise(function (resolve, reject) {
          fallbackCopy(text) ? resolve() : reject(new Error("copy failed"));
        });
      });
    }
    return new Promise(function (resolve, reject) {
      fallbackCopy(text) ? resolve() : reject(new Error("copy failed"));
    });
  }

  function bindCopy(btn) {
    var text = btn.getAttribute("data-copy-text");
    if (text === null) {
      var t = document.getElementById(btn.getAttribute("data-copy-target") || "");
      text = t ? t.textContent : "";
    }
    var label = btn.getAttribute("data-label") || btn.textContent;
    btn.setAttribute("data-label", label);
    copyText(text).then(function () {
      btn.textContent = "복사됨 ✓";
      btn.classList.add("is-copied");
      showToast("클립보드에 복사했습니다.");
      setTimeout(function () { btn.textContent = label; btn.classList.remove("is-copied"); }, 2000);
    }).catch(function () {
      showToast("복사하지 못했습니다. 내용을 길게 눌러 직접 복사해 주세요.");
    });
  }

  /* ---------------------------------------------------------
     2-B. PDF 로컬 스캔 (선택 사항)
     파일은 브라우저 밖으로 나가지 않습니다. pdf.js는 필요할 때만 CDN에서 불러오고,
     불러오지 못하면 장표 수만 추정해 알려줍니다.
     --------------------------------------------------------- */
  var PDF_CDNS = [
    { js: "vendor/pdfjs/pdf.min.js", worker: "vendor/pdfjs/pdf.worker.min.js" },
    { js: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", worker: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js" },
    { js: "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js", worker: "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js" },
    { js: "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js", worker: "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js" }
  ];

  /* 단어가 문서에 있는지만 확인합니다. 내용의 질은 아래 AI 프롬프트·피드백에서 봅니다. */
  var SECTIONS = [
    { key: "problem", label: "문제 정의", kw: ["문제정의", "문제인식", "분석배경", "프로젝트배경", "해결하려는", "의사결정", "목적"], crit: "2번(문제 정의)" },
    { key: "hypo", label: "가설·검증", kw: ["가설", "검증", "검정", "유의", "a/b", "실험"], crit: "4번(분석 과정)" },
    { key: "metric", label: "지표·KPI", kw: ["kpi", "지표", "기준값", "측정", "비교기준"], crit: "3번(지표·기준)" },
    { key: "prep", label: "데이터 전처리", kw: ["전처리", "결측", "이상치", "정제", "코호트", "sql", "파이썬", "python"], crit: "8번(본인 기여)" },
    { key: "insight", label: "결과 해석", kw: ["해석", "원인", "시사점", "의미", "분석결과"], crit: "5번(결과 해석)" },
    { key: "action", label: "실행 제안", kw: ["실행", "제안", "개선안", "액션", "전략", "우선순위"], crit: "6번(실행 제안)" },
    { key: "limit", label: "한계·다음 단계", kw: ["한계", "보완", "추가분석", "다음단계", "향후"], crit: "10번(면접 활용)" },
    { key: "role", label: "본인 기여·역할", kw: ["기여", "역할", "담당", "수행", "내가"], crit: "8번(본인 기여)" }
  ];

  var pdfLoading = null;
  var scanState = { scan: null, status: "idle", file: null, msg: "" };

  function loadScriptOnce(src, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      var settled = false;
      var t = setTimeout(function () {
        if (settled) return;
        settled = true;
        s.parentNode && s.parentNode.removeChild(s);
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

  function readArrayBuffer(file) {
    if (file.arrayBuffer) return file.arrayBuffer();
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(new Error("read")); };
      fr.readAsArrayBuffer(file);
    });
  }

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

  function analysePages(texts, totalPages) {
    var lens = texts.map(function (t) { return String(t).replace(/\s+/g, "").length; });
    var sum = lens.reduce(function (a, b) { return a + b; }, 0);
    var avg = lens.length ? Math.round(sum / lens.length) : 0;
    var imagePages = lens.filter(function (n) { return n < 40; }).length;
    var compact = texts.join(" ").replace(/\s+/g, "").toLowerCase();

    var sections = SECTIONS.map(function (s) {
      var hits = 0;
      s.kw.forEach(function (k) {
        var kk = k.replace(/\s+/g, "").toLowerCase();
        if (!kk) return;
        var idx = 0;
        while ((idx = compact.indexOf(kk, idx)) > -1) { hits += 1; idx += kk.length; }
      });
      return { key: s.key, label: s.label, crit: s.crit, hits: hits, found: hits > 0 };
    });

    return {
      pages: totalPages,
      scanned: texts.length,
      avgChars: avg,
      imagePages: imagePages,
      textOk: avg >= 40 && imagePages <= texts.length * 0.7,
      sections: sections,
      foundCount: sections.filter(function (s) { return s.found; }).length
    };
  }

  function scanFile(file) {
    if (!file) return;
    var bufRef = null;
    scanState.file = { name: file.name, size: file.size };
    scanState.scan = null;
    scanState.status = "loading";
    scanState.msg = "";
    refreshScanUI();

    readArrayBuffer(file).then(function (buf) {
      bufRef = buf;
      return loadPdfLib().then(function (pdfjs) {
        return pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
      }).then(function (doc) {
        var n = Math.min(doc.numPages, 80);
        var jobs = [];
        for (var i = 1; i <= n; i++) {
          jobs.push(doc.getPage(i).then(function (page) { return page.getTextContent(); }).then(function (tc) {
            return tc.items.map(function (it) { return it.str || ""; }).join(" ");
          }));
        }
        return Promise.all(jobs).then(function (texts) {
          scanState.scan = analysePages(texts, doc.numPages);
          scanState.status = scanState.scan.textOk ? "done" : "image";
          refreshScanUI();
        });
      });
    }).catch(function (err) {
      /* pdf.js를 불러오지 못했을 때: 장표 수만 추정 */
      var pages = bufRef ? rawPageCount(bufRef) : 0;
      if (pages > 0) {
        scanState.scan = { pages: pages, scanned: 0, avgChars: 0, imagePages: 0, textOk: false, sections: [], foundCount: 0, rawOnly: true };
        scanState.status = "fallback";
      } else {
        scanState.scan = null;
        scanState.status = "error";
        scanState.msg = (err && err.name) === "PasswordException" ? "암호가 걸린 PDF는 읽을 수 없습니다." : "PDF를 읽지 못했습니다. 파일이 손상되었을 수 있습니다.";
      }
      refreshScanUI();
    });
  }

  function uploadHtml() {
    return '<div class="pf-upload">' +
      '<div class="pf-upload-head">' +
        '<span class="pf-label">PDF 포트폴리오 업로드 <span class="pf-opt">(선택 · 없어도 진단은 그대로 동작)</span></span>' +
      "</div>" +
      '<p class="pf-privacy"><b>서버·외부 전송 0%</b> 올리신 PDF는 내 브라우저 안에서만 읽히고 어디에도 저장되지 않습니다. 파일은 이 화면을 벗어나지 않으며, 새로고침하면 사라집니다.</p>' +
      '<label class="pf-drop">' +
        '<span class="pf-drop-icon" aria-hidden="true">PDF</span>' +
        '<span class="pf-drop-text"><strong>PDF 파일 선택</strong><span>올리면 장표 수·글자 밀도·빠진 섹션을 브라우저에서 바로 스캔합니다. 올리지 않아도 10개 문항 결과와 프롬프트는 그대로 나옵니다.</span></span>' +
        '<input type="file" class="pf-file" accept="application/pdf,.pdf" aria-label="PDF 포트폴리오 파일 선택">' +
      "</label>" +
      '<p class="pf-scan-status" role="status" aria-live="polite"></p>' +
      '<div class="pf-scan-mini" hidden></div>' +
      "</div>";
  }

  function fmtSize(b) { return b > 1024 * 1024 ? (b / 1024 / 1024).toFixed(1) + "MB" : Math.round(b / 1024) + "KB"; }

  function densityText(avg) {
    if (avg < 40) return { label: "매우 적음", cls: "is-bad", note: "글자가 거의 없습니다. 제목과 차트만 있고 설명이 빠졌거나, 이미지로 저장된 PDF일 수 있습니다." };
    if (avg < 150) return { label: "적음", cls: "is-mid", note: "장표당 글자가 적은 편입니다. 차트 아래 결론 한 줄과 해석 2~3줄을 붙이면 읽히는 문서가 됩니다." };
    if (avg <= 700) return { label: "적정", cls: "is-good", note: "장표당 정보량이 읽기 적정한 범위입니다. 제목만 읽어도 결론이 보이는지만 확인하세요." };
    return { label: "많음", cls: "is-low", note: "한 장에 글자가 많은 편입니다. 장표당 메시지 하나로 줄이고 설명은 각주나 부록으로 옮기세요." };
  }

  function pagesText(p) {
    if (p <= 6) return "장표가 6장 이하입니다. 프로젝트 1개 구성이라면 충분하지만, 지원 직무와 연결되는 프로젝트가 1개뿐이라면 2개까지 늘리는 편이 좋습니다.";
    if (p <= 20) return "참고 기준(프로젝트당 5~8장, 전체 20장 이내)에 들어옵니다. 앞 1~2장에 요약을 두면 충분합니다.";
    if (p <= 30) return "20장을 넘습니다. 서류 검토 기준에서는 20장을 넘으면 핵심이 묻히기 쉽습니다. 반복 장표를 부록으로 분리하고 앞 3장을 요약으로 쓰세요.";
    return "장표가 많습니다. 같은 결론을 반복하는 장표를 통합하고, 근거 장표는 부록으로 내리세요.";
  }

  function scanMiniText(s) {
    if (!s) return "";
    if (s.rawOnly) return s.pages + "장(추정) · 텍스트 분석은 생략";
    var d = densityText(s.avgChars);
    return s.pages + "장 · 평균 " + s.avgChars + "자/장(" + d.label + ") · 섹션 " + s.foundCount + "/" + s.sections.length + " 확인";
  }

  function statusText() {
    if (scanState.status === "loading") return "PDF를 브라우저에서 읽는 중입니다…";
    if (scanState.status === "loadingJs") return "PDF 분석 도구를 불러오는 중입니다…";
    if (scanState.status === "done" || scanState.status === "image") return scanFileLabel() + " · " + scanMiniText(scanState.scan);
    if (scanState.status === "fallback") return scanFileLabel() + " · PDF 분석 도구를 불러오지 못해 장표 수만 확인했습니다(" + scanState.scan.pages + "장 추정). 문항 결과는 그대로 반영됩니다.";
    if (scanState.status === "error") return scanState.msg || "PDF를 읽지 못했습니다.";
    return "";
  }

  function scanFileLabel() {
    return scanState.file ? "“" + scanState.file.name + "” (" + fmtSize(scanState.file.size) + ")" : "";
  }

  function mountUpload(container) {
    if (!container) return;
    container.innerHTML = uploadHtml();
    var compact = !!container.closest("#pf-scan-area");
    if (compact) {
      container.classList.add("is-compact");
      var privacy = container.querySelector(".pf-privacy");
      var mini = container.querySelector(".pf-scan-mini");
      var head = container.querySelector(".pf-upload-head");
      if (privacy) privacy.parentNode.removeChild(privacy);
      if (mini) mini.parentNode.removeChild(mini);
      if (head) head.parentNode.removeChild(head);
      var strong = container.querySelector(".pf-drop-text strong");
      if (strong) strong.textContent = "다른 PDF로 다시 스캔";
      var desc = container.querySelector(".pf-drop-text span");
      if (desc) desc.textContent = "파일은 서버로 전송되지 않고 브라우저에서만 읽힙니다.";
    }
    var input = container.querySelector(".pf-file");
    input.addEventListener("change", function () {
      var f = input.files && input.files[0];
      if (!f) return;
      if (f.size > 40 * 1024 * 1024) {
        scanState.status = "error";
        scanState.msg = "40MB가 넘는 파일은 브라우저에서 읽기 어렵습니다. 필요한 부분만 잘라서 올려주세요.";
        refreshScanUI();
        return;
      }
      scanFile(f);
    });
    applyScanStatus(container);
  }

  function applyScanStatus(root) {
    Array.prototype.forEach.call(root.querySelectorAll(".pf-scan-status"), function (n) {
      var t = statusText();
      n.textContent = t;
      n.hidden = !t;
      n.className = "pf-scan-status is-" + scanState.status;
    });
    Array.prototype.forEach.call(root.querySelectorAll(".pf-scan-mini"), function (n) {
      var s = scanState.scan;
      if (!s) { n.hidden = true; n.innerHTML = ""; return; }
      n.hidden = false;
      var miss = s.sections.filter(function (x) { return !x.found; });
      var html = '<p class="pf-mini-title">' + (s.rawOnly ? "장표 수" : "빠른 스캔 결과") + "</p>" +
        '<p class="pf-mini-stat">' + escapeHtml(scanMiniText(s)) + "</p>";
      if (s.textOk && miss.length) {
        html += '<p class="pf-mini-miss">문서에서 확인되지 않은 섹션: ' + miss.map(function (m) { return escapeHtml(m.label); }).join(", ") + "</p>";
      }
      n.innerHTML = html;
    });
  }

  function refreshScanUI() {
    applyScanStatus(document);
    renderScanArea();
  }

  function renderScanArea() {
    var area = document.getElementById("pf-scan-area");
    if (!area) return;
    var s = scanState.scan;

    if (scanState.status === "loading" || scanState.status === "loadingJs") {
      area.innerHTML = '<div class="pf-scan"><div class="pf-scan-head"><div><p class="eyebrow">PDF 구조 스캔</p><h3>올려주신 PDF를 브라우저에서 읽는 중입니다</h3></div></div>' +
        '<p class="pf-scan-line">파일은 서버로 전송되지 않습니다. 잠시만 기다려 주세요.</p><div class="analyzing-dots" aria-hidden="true"><span></span><span></span><span></span></div></div>';
      return;
    }

    if (!s) {
      area.innerHTML = '<div class="pf-scan">' +
        '<div class="pf-scan-head"><div><p class="eyebrow">PDF 구조 스캔 <span class="pf-opt">(선택)</span></p><h3>PDF를 올리면 장표 구조까지 함께 봅니다</h3></div></div>' +
        '<p class="pf-scan-line">올리지 않아도 위 진단 결과와 프롬프트는 그대로 쓸 수 있습니다. 올리면 장표 수, 페이지당 글자 밀도, 빠진 섹션을 브라우저 안에서만 확인해 여기에 표시합니다.</p>' +
        (scanState.status === "error" ? '<p class="pf-scan-err">' + escapeHtml(scanState.msg || "PDF를 읽지 못했습니다.") + "</p>" : "") +
        '<div class="pf-upload-slot"></div></div>';
      mountUpload(area.querySelector(".pf-upload-slot"));
      return;
    }

    if (s.rawOnly) {
      area.innerHTML = '<div class="pf-scan">' +
        '<div class="pf-scan-head"><div><p class="eyebrow">PDF 구조 스캔 결과</p><h3>장표 수만 확인했습니다</h3></div><span class="pf-scan-badge">서버 전송 0%</span></div>' +
        '<div class="pf-scan-stats"><div><span>장표 수(추정)</span><strong>' + s.pages + '장</strong><small>참고 기준 20장 이내</small></div></div>' +
        '<p class="pf-scan-line">PDF 분석 도구를 불러오지 못해 글자 밀도와 섹션 확인은 하지 못했습니다. 브라우저를 새로고침한 뒤 다시 올리거나, 파일 없이 위 진단 결과와 프롬프트를 그대로 쓰셔도 됩니다.</p>' +
        '<div class="pf-upload-slot"></div></div>';
      mountUpload(area.querySelector(".pf-upload-slot"));
      return;
    }

    var d = densityText(s.avgChars);
    var miss = s.sections.filter(function (x) { return !x.found; });
    var chips = s.sections.map(function (x) {
      return '<li class="pf-chip ' + (x.found ? "is-found" : "is-missing") + '"><span aria-hidden="true">' + (x.found ? "✓" : "!") + "</span>" + escapeHtml(x.label) + (x.found ? " <em>" + x.hits + "회</em>" : "") + "</li>";
    }).join("");

    var warn = "";
    if (s.textOk && miss.length) {
      warn = '<div class="pf-scan-warn"><p class="pf-scan-warn-title">확인되지 않은 섹션</p><ul>' +
        miss.map(function (m) { return "<li><b>" + escapeHtml(m.label) + "</b> 단어가 문서에서 확인되지 않았습니다. " + escapeHtml(m.crit) + " 항목의 점수가 낮아질 수 있습니다.</li>"; }).join("") +
        "</ul></div>";
    } else if (!s.textOk) {
      warn = '<div class="pf-scan-warn"><p class="pf-scan-warn-title">텍스트를 거의 읽지 못했습니다</p><ul><li>이미지로 저장된 PDF이거나 글꼴이 텍스트로 추출되지 않는 파일입니다. 슬라이드 이미지(PNG/JPG)를 함께 보내주시면 화면을 보고 진단합니다. 단어 검색 결과는 참고하지 마세요.</li></ul></div>';
    }

    area.innerHTML = '<div class="pf-scan">' +
      "<div class=\"pf-scan-head\"><div><p class=\"eyebrow\">PDF 구조 스캔 결과 · 브라우저 로컬</p><h3>" + escapeHtml(scanFileLabel()) + "</h3></div><span class=\"pf-scan-badge\">서버 전송 0%</span></div>" +
      '<div class="pf-scan-stats">' +
        '<div><span>장표 수</span><strong>' + s.pages + '장</strong><small>' + (s.pages <= 20 ? "참고 기준 이내" : "20장 초과") + "</small></div>" +
        '<div><span>페이지당 평균 글자</span><strong>' + s.avgChars + '자</strong><small class="' + d.cls + '">' + d.label + "</small></div>" +
        '<div><span>확인된 섹션</span><strong>' + s.foundCount + " / " + s.sections.length + '</strong><small>' + (miss.length ? miss.length + "개 미확인" : "모두 확인") + "</small></div>" +
      "</div>" +
      '<p class="pf-scan-line"><b>장표 수</b> ' + escapeHtml(pagesText(s.pages)) + "</p>" +
      '<p class="pf-scan-line"><b>글자 밀도</b> ' + escapeHtml(d.note) + (s.imagePages ? " 글자가 거의 없는 장표 " + s.imagePages + "장." : "") + "</p>" +
      '<ul class="pf-chips">' + chips + "</ul>" +
      warn +
      '<p class="pf-scan-note">이 스캔은 문서에 그 단어가 있는지만 확인합니다. 내용의 질이나 문장의 설득력은 판단하지 않으니, 정확한 진단은 위의 붙여넣기 즉시 진단이나 아래 AI 프롬프트로 확인하세요.</p>' +
      '<div class="pf-upload-slot"></div></div>';
    mountUpload(area.querySelector(".pf-upload-slot"));
  }

  /* ---------------------------------------------------------
     3. 지원자 정보 · 문항 렌더링
     --------------------------------------------------------- */
  function scrollToQuiz() {
    var top = el.quiz.getBoundingClientRect().top + window.pageYOffset - 90;
    window.scrollTo({ top: top, behavior: "smooth" });
  }

  function pillGroup(name, values, selected, etcValue) {
    var html = '<div class="pf-pills" role="group" aria-label="' + name + '">';
    values.forEach(function (v) {
      html += '<button type="button" class="pf-pill" data-pick="' + escapeHtml(v) + '" aria-pressed="' + (selected === v ? "true" : "false") + '">' + escapeHtml(v) + "</button>";
    });
    html += "</div>";
    if (values.indexOf("기타") > -1) {
      html += '<input type="text" class="pf-input pf-etc" id="pf-role-etc" placeholder="직무명을 적어 주세요 (예: 데이터 엔지니어)" value="' + escapeHtml(etcValue || "") + '"' + (selected === "기타" ? "" : " hidden") + ">";
    }
    return html;
  }

  function renderInfo() {
    var i = state.info;
    var html = '<div class="quiz-enter">';
    html += '<h3 class="quiz-question">먼저 지원 정보를 알려주세요</h3>';
    html += '<p class="quiz-hint">이 정보는 진단 결과와 AI 프롬프트의 [지원자 정보] 칸에 자동으로 들어갑니다. 브라우저 밖으로 나가지 않습니다.</p>';

    html += '<div class="pf-field"><span class="pf-label">희망 직무 <em>*</em></span>' + pillGroup("희망 직무", ROLES, i.role, i.roleEtc) + "</div>";
    html += '<div class="pf-field"><span class="pf-label">경력 구분 <em>*</em></span>' + pillGroup("경력 구분", CAREERS, i.career, "") + "</div>";
    html += '<div class="pf-row">' +
      '<label class="pf-field"><span class="pf-label">희망 산업 <span class="pf-opt">(선택)</span></span>' +
      '<input type="text" class="pf-input" id="pf-industry" placeholder="예: 이커머스, 금융, 유통, 공공" value="' + escapeHtml(i.industry) + '"></label>' +
      '<label class="pf-field"><span class="pf-label">주요 사용 툴 <span class="pf-opt">(선택)</span></span>' +
      '<input type="text" class="pf-input" id="pf-tools" placeholder="예: SQL, Python, Tableau, 엑셀" value="' + escapeHtml(i.tools) + '"></label>' +
      "</div>";

    html += '<details class="pf-more"><summary>선택 입력 — 프롬프트 정확도가 올라갑니다</summary><div class="pf-more-body">' +
      '<label class="pf-field"><span class="pf-label">지원 회사·공고 <span class="pf-opt">(선택)</span></span>' +
      '<input type="text" class="pf-input" id="pf-company" placeholder="예: OO커머스 데이터분석가 공고 (2026-12)" value="' + escapeHtml(i.company) + '"></label>' +
      '<label class="pf-field"><span class="pf-label">포트폴리오 구성 <span class="pf-opt">(선택)</span></span>' +
      '<input type="text" class="pf-input" id="pf-structure" placeholder="예: 프로젝트 3개 / 총 24장" value="' + escapeHtml(i.portfolio) + '"></label>' +
      "</div></details>";

    html += '<p class="pf-error" id="pf-error" role="alert" hidden></p>';
    html += '<div class="pf-upload-slot" id="pf-upload-box"></div>';
    html += "</div>";
    el.body.innerHTML = html;
    mountUpload(document.getElementById("pf-upload-box"));

    Array.prototype.forEach.call(el.body.querySelectorAll(".pf-pill"), function (btn) {
      btn.addEventListener("click", function () {
        var group = btn.parentNode.getAttribute("aria-label");
        Array.prototype.forEach.call(btn.parentNode.querySelectorAll(".pf-pill"), function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        if (group === "희망 직무") {
          state.info.role = btn.getAttribute("data-pick");
          var etc = document.getElementById("pf-role-etc");
          if (etc) etc.hidden = state.info.role !== "기타";
        } else {
          state.info.career = btn.getAttribute("data-pick");
        }
        var err = document.getElementById("pf-error");
        if (err) err.hidden = true;
      });
    });

    el.count.textContent = "지원자 정보";
    el.topic.textContent = "1 / 10 문항 전";
    el.progress.setAttribute("aria-valuenow", "0");
    el.bar.style.width = "0%";
    el.back.disabled = true;
    el.back.textContent = "← 이전";
    if (el.next) { el.next.hidden = false; el.next.textContent = "정보 입력하고 진단 시작"; }
    if (el.footnote) el.footnote.textContent = "필수 2개만 고르면 됩니다. 나머지는 비워도 됩니다.";
  }

  function readInfoInputs() {
    var g = function (id) { var n = document.getElementById(id); return n ? n.value.trim() : ""; };
    state.info.industry = g("pf-industry");
    state.info.tools = g("pf-tools");
    state.info.company = g("pf-company");
    state.info.portfolio = g("pf-structure");
    var etc = document.getElementById("pf-role-etc");
    if (etc) state.info.roleEtc = etc.value.trim();
  }

  function infoComplete() {
    if (!state.info.role) return "희망 직무를 골라 주세요.";
    if (state.info.role === "기타" && !state.info.roleEtc) return "기타를 고르셨다면 직무명을 적어 주세요.";
    if (!state.info.career) return "경력 구분을 골라 주세요.";
    return "";
  }

  function renderQuestion() {
    var q = CRITERIA[state.step - 1];
    var chosen = state.answers[q.id];
    var html = '<div class="quiz-enter">';
    html += '<p class="pf-qmeta">기준 ' + q.no + " · " + escapeHtml(q.name) + "</p>";
    html += '<h3 class="quiz-question">' + escapeHtml(q.question) + "</h3>";
    html += '<p class="pf-qsub">지금 문서에 가장 가까운 상태를 고르세요. 정답은 없습니다.</p>';
    html += '<p class="pf-tip"><b>왜 보나요</b> ' + escapeHtml(q.tip) + "</p>";
    html += '<div class="quiz-options" role="group" aria-label="' + escapeHtml(q.name) + '">';
    q.options.forEach(function (opt, i) {
      html += '<button type="button" class="option" data-p="' + opt.p + '" aria-pressed="' + (chosen === opt.p ? "true" : "false") + '">' +
        '<span class="option-letter" aria-hidden="true">' + String.fromCharCode(65 + i) + "</span>" +
        '<span class="option-text">' + escapeHtml(opt.label) + "</span>" +
        '<span class="option-check" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>' +
        "</button>";
    });
    html += "</div></div>";
    el.body.innerHTML = html;

    el.count.textContent = state.step + " / " + CRITERIA.length;
    el.topic.textContent = q.name;
    if (el.next) el.next.hidden = true;
    var pct = Math.round((state.step / CRITERIA.length) * 100);
    el.progress.setAttribute("aria-valuenow", String(pct));
    el.bar.style.width = pct + "%";
    el.back.disabled = false;

    Array.prototype.forEach.call(el.body.querySelectorAll(".option"), function (btn) {
      btn.addEventListener("click", function () {
        Array.prototype.forEach.call(el.body.querySelectorAll(".option"), function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        state.answers[q.id] = parseInt(btn.getAttribute("data-p"), 10);
        setTimeout(function () {
          if (state.step < CRITERIA.length) {
            state.step += 1;
            renderQuestion();
            scrollToQuiz();
          } else {
            renderAnalyzing();
          }
        }, 230);
      });
    });
  }

  function renderAnalyzing() {
    el.body.innerHTML = '<div class="quiz-enter analyzing"><p class="quiz-question">10개 기준을 합산하고 있습니다</p>' +
      '<p class="quiz-hint">가장 약한 3개 항목과 개선 처방, AI 프롬프트를 준비하는 중입니다.</p>' +
      '<div class="analyzing-dots" aria-hidden="true"><span></span><span></span><span></span></div></div>';
    el.count.textContent = CRITERIA.length + " / " + CRITERIA.length;
    el.topic.textContent = "결과 정리";
    el.progress.setAttribute("aria-valuenow", "100");
    el.bar.style.width = "100%";
    el.back.disabled = true;
    if (el.next) el.next.hidden = true;
    setTimeout(function () { renderResult(); }, 850);
  }

  /* ---------------------------------------------------------
     4. 결과 계산 · 화면
     --------------------------------------------------------- */
  function computeResult() {
    var rows = CRITERIA.map(function (c) {
      var p = state.answers[c.id];
      if (typeof p !== "number") p = 0;
      return { c: c, p: p };
    });
    var total = rows.reduce(function (s, r) { return s + r.p; }, 0);
    var sorted = rows.slice().sort(function (a, b) { return a.p - b.p || a.c.no - b.c.no; });
    return { rows: rows, total: total, grade: gradeOf(total), weakest: sorted.slice(0, 3) };
  }

  function roleLabel() {
    if (state.info.role === "기타" && state.info.roleEtc) return state.info.roleEtc;
    return state.info.role;
  }

  function statusOf(p) {
    if (p >= 10) return { text: "충분", cls: "is-good" };
    if (p >= 7) return { text: "보완 여지", cls: "is-mid" };
    if (p >= 4) return { text: "우선 보완", cls: "is-low" };
    return { text: "먼저 수정", cls: "is-bad" };
  }

  function buildPrompts() {
    var i = state.info;
    var lines = [
      "· 지원 직무 : " + roleLabel(),
      "· 희망 산업 : " + (i.industry || "미기재"),
      "· 경력 구분 (신입 / 중고신입 / 경력) : " + i.career,
      "· 주요 사용 툴 : " + (i.tools || "미기재"),
      "· 지원 회사·공고 (선택) : " + (i.company || "미기재"),
      "· 포트폴리오 구성 (프로젝트 수 / 총 장수, 선택) : " + (i.portfolio || "미기재")
    ].join("\n");

    var head = "[지원자 정보]\n" + lines + "\n\n※ 비어 있는 항목은 \"미기재\"로 둡니다. 미기재 항목은 짐작해서 채우지 말고, 확인된 범위 안에서만 평가합니다.\n\n";

    var P = window.DD_PORTFOLIO_PROMPTS || { body1: "", body2: "" };
    return {
      one: head + P.body1,
      two: P.body2
    };
  }

  /* 결과 화면의 '피드백 상품 보기' 버튼은 이 페이지에 섹션이 있으면 그리로,
     없으면 포트폴리오 진단 페이지의 피드백 섹션으로 보냅니다. */
  function feedbackHref() {
    if (document.getElementById("feedback")) return "#feedback";
    if (document.getElementById("pf-feedback")) return "#pf-feedback";
    return "portfolio.html#feedback";
  }

  /* 취약 항목에 맞춰 실무 보고서 사례를 이어서 보게 합니다.
     두 사례 모두 가상 데이터·연습용 CSV·5단계 AI 프롬프트를 무료로 엽니다. */
  var PRACTICE = [
    {
      key: "case02",
      chip: "실무 보고서 · 사례 2호",
      href: "reports/case-02-local-store.html",
      csv: "files/case-02-local-store-sample.csv",
      csvLabel: "연습용 CSV 943행",
      title: "배달 별점은 올랐는데 왜 재주문이 줄었을까?",
      desc: "동네 식당 주문 943건·리뷰 260건으로 문제 정의, 채널 실마진, 3~4점 리뷰 유형, 첫 주문 코호트까지 같은 순서로 계산한 보고서입니다.",
      tags: ["problem", "message", "visual", "contribution", "interview", "fit"],
      why: "목차 흐름과 문장 구조를 그대로 따라 쓰기 좋습니다"
    },
    {
      key: "case01",
      chip: "실무 보고서 · 사례 1호",
      href: "reports/case-01-ecommerce.html",
      csv: "files/case01-ecommerce-practice-data.csv",
      csvLabel: "연습용 CSV 3,000행",
      title: "할인 행사로 매출은 올랐는데, 왜 단골은 떠났을까?",
      desc: "매출 +17.9% 뒤에 공헌이익 -15.7%, 60일 재구매율 14.1%. 고객 구성·재구매 시점·공헌이익 세 기준으로 같은 3개월을 다시 읽은 보고서입니다.",
      tags: ["metric", "insight", "action", "logic"],
      why: "지표 정의와 비교 기준, 공헌이익 계산을 직접 따라 해 볼 수 있습니다"
    }
  ];

  function practiceHtml(weakest) {
    var weakIds = weakest.map(function (row) { return row.c.id; });
    var scored = PRACTICE.map(function (item) {
      var hit = item.tags.filter(function (t) { return weakIds.indexOf(t) !== -1; });
      var names = weakest.filter(function (row) { return hit.indexOf(row.c.id) !== -1; })
        .map(function (row) { return row.c.short; });
      return { item: item, hit: hit.length, names: names };
    }).sort(function (a, b) { return b.hit - a.hit; });

    var cards = scored.map(function (s, idx) {
      var it = s.item;
      var why = s.names.length
        ? '<div class="pf-practice-why"><b>' + escapeHtml(s.names.join(" · ")) + '</b> 항목을 보완할 때 ' + escapeHtml(it.why) + '.</div>'
        : '<div class="pf-practice-why">진단 점수가 고른 편이라면 ' + escapeHtml(it.why) + '.</div>';
      return '<article class="pf-practice-card' + (idx === 0 && s.hit > 0 ? " is-first" : "") + '">' +
        (idx === 0 && s.hit > 0 ? '<span class="pf-practice-badge">먼저 볼 사례</span>' : "") +
        '<p class="pf-practice-chip">' + escapeHtml(it.chip) + "</p>" +
        '<h4><a href="' + it.href + '">' + escapeHtml(it.title) + "</a></h4>" +
        '<p class="pf-practice-desc">' + escapeHtml(it.desc) + "</p>" +
        why +
        '<div class="pf-practice-links">' +
          '<a class="is-primary" href="' + it.href + '">보고서 보기</a>' +
          '<a href="' + it.csv + '" download>' + escapeHtml(it.csvLabel) + ' 내려받기</a>' +
        "</div>" +
        "</article>";
    }).join("");

    return '<div class="pf-practice">' +
      "<h3>취약 항목을 실제 데이터로 연습하기</h3>" +
      "<p>고칠 곳을 알았으면 같은 항목을 실제 숫자로 한 번 계산해 보는 편이 빠릅니다. 아래 두 사례는 모두 가상 데이터로 만든 무료 보고서이고, 표의 숫자를 그대로 재현하는 연습용 CSV와 단계별 AI 프롬프트가 함께 있습니다. 이번 진단에서 낮게 나온 항목에 맞춰 순서를 정했습니다.</p>" +
      '<div class="pf-practice-grid">' + cards + "</div>" +
    "</div>";
  }

  function renderResult() {
    var r = computeResult();
    var prompts = buildPrompts();
    var fbHref = feedbackHref();
    var C = 2 * Math.PI * 68;
    var offset = C * (1 - r.total / 100);
    var ringClass = r.total >= 80 ? "is-high" : r.total >= 60 ? "is-mid" : "is-low";
    var infoLine = [roleLabel(), state.info.career, state.info.industry || "산업 미기재", state.info.tools || "툴 미기재"].join(" · ");

    var bars = r.rows.map(function (row) {
      var st = statusOf(row.p);
      return '<li><div class="result-bar-head"><span>' + row.c.no + ". " + escapeHtml(row.c.name) + ' <em class="pf-status ' + st.cls + '">' + st.text + "</em></span><em>" + row.p + " / 10</em></div>" +
        '<div class="bar"><i style="width:' + row.p * 10 + '%"></i></div></li>';
    }).join("");

    var top3 = r.weakest.map(function (row, idx) {
      var chosen = null;
      for (var k = 0; k < row.c.options.length; k++) if (row.c.options[k].p === row.p) chosen = row.c.options[k];
      return '<article class="pf-fix">' +
        '<div class="pf-fix-head"><span class="pf-fix-rank">' + (idx + 1) + "</span>" +
        "<div><h4>" + row.c.no + ". " + escapeHtml(row.c.name) + "</h4>" +
        '<p class="pf-fix-score">현재 ' + row.p + "점 / 10점 · " + (chosen ? escapeHtml(chosen.label) : "미선택") + "</p></div></div>" +
        '<ol class="pf-fix-steps">' + row.c.steps.map(function (s) { return "<li>" + escapeHtml(s) + "</li>"; }).join("") + "</ol>" +
        '<div class="pf-example"><p class="pf-example-label">수정 예시</p>' +
        '<p class="pf-example-row"><span>전</span>' + escapeHtml(row.c.before) + "</p>" +
        '<p class="pf-example-row is-after"><span>후</span>' + escapeHtml(row.c.after) + "</p></div>" +
        "</article>";
    }).join("");

    el.result.innerHTML =
      '<div class="result-card">' +
        '<div class="result-head">' +
          '<div class="result-score">' +
            '<div class="score-ring ' + ringClass + '">' +
              '<svg viewBox="0 0 160 160" role="img" aria-label="종합 점수 ' + r.total + '점">' +
                '<circle cx="80" cy="80" r="68" fill="none" stroke="#eaf0ec" stroke-width="12"/>' +
                '<circle class="ring-fg" cx="80" cy="80" r="68" fill="none" stroke-width="12" stroke-linecap="round" ' +
                  'stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" transform="rotate(-90 80 80)"/>' +
              "</svg>" +
              '<div class="score-value"><strong>' + r.total + "</strong><span>/ 100</span></div>" +
            "</div>" +
            '<span class="result-badge">' + escapeHtml(r.grade.band) + "</span>" +
          "</div>" +
          '<div class="result-summary">' +
            '<p class="eyebrow">자가진단 결과 · 10개 항목 기준</p>' +
            "<h2>진단 기준 <em>" + r.total + "점</em>입니다</h2>" +
            '<p class="pf-grade">평가 등급 · ' + escapeHtml(r.grade.label) + "</p>" +
            '<p class="result-desc">' + escapeHtml(r.grade.desc) + "</p>" +
            '<ul class="result-bars">' + bars + "</ul>" +
          "</div>" +
        "</div>" +

        '<div class="result-actions">' +
          "<h3>가장 먼저 손댈 TOP 3</h3>" +
          "<p>선택하신 답변에서 점수가 가장 낮은 3개 항목입니다. 위에서부터 순서대로 고치면 서류에서 읽히는 인상이 가장 크게 바뀝니다.</p>" +
          '<div class="pf-fix-list">' + top3 + "</div>" +
          '<p class="pf-info-line">진단 기준: ' + escapeHtml(infoLine) + "</p>" +
        "</div>" +

        practiceHtml(r.weakest) +

        '<div class="pf-scan-area" id="pf-scan-area"></div>' +

        '<div class="prompt-block">' +
          '<div class="prompt-head"><div><h3>맞춤 AI 진단 프롬프트</h3>' +
          "<p>위에서 고르신 직무·산업·경력·툴이 [지원자 정보]에 자동으로 채워져 있습니다. 1차를 붙여넣고 포트폴리오 파일을 첨부한 뒤, 같은 대화에서 2차를 이어서 붙여넣으세요.</p></div></div>" +
          '<div class="pf-tabs" role="tablist" aria-label="프롬프트 선택">' +
            '<button type="button" class="pf-tab" role="tab" id="pf-tab-1" aria-selected="true" aria-controls="pf-panel-1" data-tab="1">1차 · 종합 진단</button>' +
            '<button type="button" class="pf-tab" role="tab" id="pf-tab-2" aria-selected="false" aria-controls="pf-panel-2" data-tab="2">2차 · 장표 리뉴얼·면접 질문</button>' +
          "</div>" +
          '<div class="pf-panel" role="tabpanel" id="pf-panel-1" aria-labelledby="pf-tab-1">' +
            '<div class="prompt-panel"><pre class="prompt-text" id="pf-prompt-1">' + escapeHtml(prompts.one) + "</pre>" +
            '<div class="prompt-byline"><span>1차 · 종합 진단 + 10개 항목 평가 + 수정 우선순위</span>' +
            '<button type="button" class="copy-btn copy-btn-light" data-copy-target="pf-prompt-1">프롬프트 복사</button></div></div>' +
          "</div>" +
          '<div class="pf-panel" role="tabpanel" id="pf-panel-2" aria-labelledby="pf-tab-2" hidden>' +
            '<div class="prompt-panel"><pre class="prompt-text" id="pf-prompt-2">' + escapeHtml(prompts.two) + "</pre>" +
            '<div class="prompt-byline"><span>2차 · 1차 답변을 받은 같은 대화에서 이어서 붙여넣으세요</span>' +
            '<button type="button" class="copy-btn copy-btn-light" data-copy-target="pf-prompt-2">프롬프트 복사</button></div></div>' +
          "</div>" +
          '<p class="prompt-privacy">포트폴리오에 회사명·고객사명·개인정보가 있으면 지우고 보내세요. 슬라이드 이미지(PNG/JPG)를 함께 첨부하면 9번 시각 전달력 항목까지 실제로 평가됩니다.</p>' +
        "</div>" +

        '<div class="result-cta">' +
          "<h3>점수보다 중요한 건, 고친 뒤 얼마나 달라지는지입니다</h3>" +
          "<p>이 진단은 전부 무료입니다. 본문을 붙여넣는 즉시 진단을 쓰면 어느 페이지의 어느 문장이 왜 약한지, 고친 문장 예시와 면접 압박 질문까지 바로 받을 수 있습니다.</p>" +
          '<div class="cta-row">' +
            '<a class="btn btn-primary" href="#pf-start">붙여넣기로 더 정확히 진단</a>' +
            '<a class="btn btn-ghost" href="#pf-comments">써 본 소감 댓글로 남기기</a>' +
          "</div>" +
          '<div class="restart-wrap"><button type="button" class="btn btn-text" id="pf-restart">답변 수정하기</button> ' +
          '<button type="button" class="btn btn-text" id="pf-reset">처음부터 다시 진단</button></div>' +
        "</div>" +
      "</div>";

    /* 결과 표시 */
    el.quiz.hidden = true;
    el.result.hidden = false;

    /* GA4: 자가진단 완료 이벤트 */
    try {
      document.dispatchEvent(new CustomEvent("ddlelab:diagnosis_complete", {
        detail: { diagnosis_type: "포트폴리오 10개 기준 자가진단", result_type: r.grade.band, score: r.total }
      }));
    } catch (err) {}

    refreshScanUI();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        el.result.querySelector(".ring-fg").style.strokeDashoffset = offset.toFixed(1);
      });
    });

    /* 탭 */
    Array.prototype.forEach.call(el.result.querySelectorAll(".pf-tab"), function (tab) {
      tab.addEventListener("click", function () {
        var n = tab.getAttribute("data-tab");
        Array.prototype.forEach.call(el.result.querySelectorAll(".pf-tab"), function (t) {
          t.setAttribute("aria-selected", t === tab ? "true" : "false");
        });
        Array.prototype.forEach.call(el.result.querySelectorAll(".pf-panel"), function (p) {
          p.hidden = p.id !== "pf-panel-" + n;
        });
      });
    });

    /* 복사 */
    Array.prototype.forEach.call(el.result.querySelectorAll(".copy-btn"), function (btn) {
      btn.addEventListener("click", function () { bindCopy(btn); });
    });

    /* 다시 */
    document.getElementById("pf-restart").addEventListener("click", function () {
      el.result.hidden = true;
      el.result.innerHTML = "";
      el.quiz.hidden = false;
      state.step = 0;
      renderInfo();
      scrollToQuiz();
    });
    document.getElementById("pf-reset").addEventListener("click", function () {
      state.answers = {};
      state.info = { role: "", roleEtc: "", industry: "", career: "", tools: "", company: "", portfolio: "" };
      scanState.scan = null;
      scanState.status = "idle";
      scanState.file = null;
      scanState.msg = "";
      el.result.hidden = true;
      el.result.innerHTML = "";
      el.quiz.hidden = false;
      state.step = 0;
      renderInfo();
      scrollToQuiz();
    });

    el.result.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------------------------------------------------------
     5. 시작 · 이전
     --------------------------------------------------------- */
  function next() {
    if (state.step === 0) {
      readInfoInputs();
      var msg = infoComplete();
      if (msg) {
        var err = document.getElementById("pf-error");
        if (err) { err.textContent = msg; err.hidden = false; }
        return;
      }
      state.step = 1;
      renderQuestion();
      scrollToQuiz();
      return;
    }
    if (state.step < CRITERIA.length) {
      state.step += 1;
      renderQuestion();
      scrollToQuiz();
    }
  }

  el.back.addEventListener("click", function () {
    if (state.step <= 1) {
      state.step = 0;
      renderInfo();
    } else {
      state.step -= 1;
      renderQuestion();
    }
    scrollToQuiz();
  });

  document.addEventListener("keydown", function (e) {
    if (state.step !== 0) return;
    if (e.key === "Enter" && document.activeElement && document.activeElement.classList.contains("pf-input")) {
      next();
    }
  });

  if (el.next) el.next.addEventListener("click", next);

  /* 문의 카드의 이메일 복사 등 페이지 정적 복사 버튼
     메인(index.html)처럼 app.js가 같이 도는 페이지에서는 두 번 묶이지 않도록 표시를 남깁니다. */
  Array.prototype.forEach.call(document.querySelectorAll(".copy-btn[data-copy-text]"), function (btn) {
    if (btn.getAttribute("data-copy-bound")) return;
    btn.setAttribute("data-copy-bound", "1");
    btn.addEventListener("click", function () { bindCopy(btn); });
  });

  /* 스크롤 등장 애니메이션 (index.html의 app.js 없이도 동작하도록) */
  (function initReveal() {
    var targets = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(targets, function (t) { t.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    Array.prototype.forEach.call(targets, function (t) { io.observe(t); });
    setTimeout(function () {
      Array.prototype.forEach.call(targets, function (t) { t.classList.add("in"); });
    }, 1400);
  })();

  renderInfo();
})();
