(async()=>{
 "use strict";
 const write=document.querySelector(".publication-write"),panel=document.querySelector(".publication-panel");
 const list=document.querySelector(".publication-list");
 if(!write||!panel||!list)return;
 const section=write.dataset.section;
 const catalog=section!=="magazine";
 const endpoint="https://oovqaagiuezixwkvjdxe.supabase.co";
 const note=list.querySelector(".publication-list-status"),grid=list.querySelector(".da-grid");
 const form=panel.querySelector("form"),status=panel.querySelector("[role=status]");
 const submit=form.querySelector('button[type=submit]'),cancel=form.querySelector("[data-cancel]");
 const heading=document.getElementById("publication-title");
 const headingText=heading?heading.textContent:"",submitText=submit.textContent;
 const fileInput=form.querySelector('input[name="file"]');
 const element=(tag,value,className)=>{
  const node=document.createElement(tag);
  if(value)node.textContent=value;
  if(className)node.className=className;
  return node;
 };
 const authTokenKey="sb-oovqaagiuezixwkvjdxe-auth-token";
 const authStorage={
  getItem(k){try{const v=localStorage.getItem(k);if(v!=null)return v;const legacy=sessionStorage.getItem(k);if(legacy!=null){localStorage.setItem(k,legacy);sessionStorage.removeItem(k);return legacy;}return null;}catch{try{return sessionStorage.getItem(k);}catch{return null;}}},
  setItem(k,v){try{localStorage.setItem(k,v);}catch{try{sessionStorage.setItem(k,v);}catch{}}try{sessionStorage.removeItem(k);}catch{}},
  removeItem(k){try{localStorage.removeItem(k);}catch{}try{sessionStorage.removeItem(k);}catch{}}
 };
 const hint=element("small","파일을 바꾸지 않으려면 비워 두세요. 새 파일을 고르면 기존 파일이 교체됩니다.","publication-edit-hint");
 hint.hidden=true;
 if(fileInput){
  const fileNote=fileInput.closest("label")?.nextElementSibling;
  if(fileNote&&fileNote.tagName==="SMALL")fileNote.after(hint);
  else form.insertBefore(hint,submit.closest(".da-actions")||status);
 }
 // 무료보고서: 정적 SEO 상세 페이지가 있는 보고서는 그 페이지로, 나머지는 free-reports.html?id= 고유 상세 화면으로 엽니다.
 const reportPages={
  "a45aa877-ec67-4c80-a855-35b582010ba4":"/reports/coupang-ssg-gmarket-kurly-market-analysis.html",
  "0fcdd99e-f377-4b11-9d4d-6ba994f82e72":"/reports/disaster-relief-consumption-analysis.html",
  "8922bf74-5cbf-4de6-856a-11beafbf281b":"/reports/baemin-review-perception-analysis.html",
  "7668bb01-dfdf-4342-9f4b-b463aaae5b73":"/reports/mcmorning-bigdata-analysis.html",
  "915d6309-8a36-4a4c-9870-bd118f4cc15b":"/reports/shopping-encyclopedia-trend-analysis.html",
  "58a3bdee-8650-4177-9c8b-1073c917e69a":"/reports/korea-credit-card-market-analysis.html",
  "115db108-e0ab-4574-b111-f1650995c82c":"/reports/seolhwasoo-shopping-live-comment-analysis.html",
  "25ee4445-23be-4c80-b628-d70e46c90be2":"/reports/chuseok-trend-bigdata-analysis.html",
  "e161bab2-c902-4494-a738-c3650f8831a2":"/reports/naver-shopping-live-comment-analysis.html",
  "fdfd052b-59b8-41a4-a514-b1baebaeaf24":"/reports/hmr-trend-bigdata-analysis.html",
  "0cc1b907-6bf5-48f2-9b5f-eee011bdac9c":"/reports/seasonality-trend-bigdata-analysis.html",
  "05e07ae7-b3eb-4c89-ad01-f68b15b974a1":"/reports/travel-trend-bigdata-analysis.html",
  "495b8844-2d43-4b7b-9805-a97e570d47d8":"/reports/overseas-direct-purchase-shopping-trend-analysis.html",
  "749fcaa8-94b8-4d82-a542-e12a4a2e2250":"/reports/new-year-goal-bigdata-analysis.html",
  "c2a23482-510d-426d-8afb-19a8e72b4506":"/reports/app-review-analysis-case-study.html",
  "f8e147bc-821b-427a-945d-40825295b74f":"/reports/chuseok-gift-trend-bigdata-analysis.html",
  "0e451155-37cf-4c87-81fa-2c6496824c5a":"/reports/genesis-brand-status-bigdata-analysis.html",
  "6b88cc71-c71f-4083-8e6f-16da3fb72c9a":"/reports/dream-car-bigdata-analysis.html",
  "910556d8-44c2-4c4b-b59f-a589c4a0fd63":"/reports/first-car-purchase-bigdata-analysis.html",
  "83cffef5-e895-47ad-b554-6aecff265321":"/reports/bedroom-interior-bigdata-analysis.html",
  "95455a4f-28d0-49eb-ad40-f41082aa17bc":"/reports/living-room-interior-market-analysis.html",
  "5197cdb2-191a-442d-85d3-3f0e7ad27578":"/reports/rental-car-market-analysis.html",
  "c774bffd-d6f7-48f0-ae15-d688b5e7b698":"/reports/kids-room-furniture-trend-analysis.html",
  "4a5ea2f9-4f23-44fd-a240-a40539eb9475":"/reports/study-room-furniture-trend-analysis.html",
  "251cc189-1946-43ef-b785-42adc873333e":"/reports/maternity-interior-furniture-trend-analysis.html",
  "84dbdc00-f0c1-4fa9-ba9d-0f9cd5452c3f":"/reports/slam-dunk-success-factor-analysis.html",
  "5749f875-849b-4615-8201-a6a06a6bf668":"/reports/online-shopping-time-series-clustering-analysis.html",
  "7424ae77-4fb0-476d-bd58-24c3083a70a3":"/reports/recession-small-luxury-trend-analysis.html",
  "6b16ec43-478f-48a5-9f85-10280f61c8d2":"/reports/dawn-delivery-brand-switching-analysis.html",
  "7a26927d-5732-41ab-8cde-39db29b72acd":"/reports/gmarket-bigsmile-day-performance-analysis.html",
  "8c3e9d04-4bd6-4f7d-91ad-4650aa1c4c2a":"/reports/netflix-original-content-hit-pattern-analysis.html"
 };
 function reportPage(item){
  if(!item)return "";
  if(reportPages[String(item.id||"").toLowerCase()])return reportPages[String(item.id||"").toLowerCase()];
  const title=String(item.title||"").replace(/\s+/g," ");
  if(/쿠팡/.test(title)&&/SSG닷컴/.test(title)&&/마켓컬리/.test(title)&&/시장\s*동향/.test(title))return "/reports/coupang-ssg-gmarket-kurly-market-analysis.html";
  if(/재난지원금/.test(title)&&/소비\s*행태/.test(title))return "/reports/disaster-relief-consumption-analysis.html";
  if(/배달의\s*민족|배달의민족/.test(title)&&/인식\s*변화/.test(title))return "/reports/baemin-review-perception-analysis.html";
  if(/맥모닝/.test(title)&&/빅데이터|분석/.test(title))return "/reports/mcmorning-bigdata-analysis.html";
  if(/쇼핑백과/.test(title)&&/코로나|온라인\s*쇼핑|클릭/.test(title))return "/reports/shopping-encyclopedia-trend-analysis.html";
  if(/신용카드/.test(title)&&/시장\s*현황|카드사|이용금액/.test(title))return "/reports/korea-credit-card-market-analysis.html";
  if(/여행\s*트렌드|Travel\s*Trend/i.test(title)&&/여행지|방송/.test(title))return "/reports/travel-trend-bigdata-analysis.html";
  if(/해외\s*직구/.test(title)&&/온라인\s*쇼핑|트렌드/.test(title))return "/reports/overseas-direct-purchase-shopping-trend-analysis.html";
  if(/새해\s*목표/.test(title)&&/트렌드|지난\s*10년/.test(title))return "/reports/new-year-goal-bigdata-analysis.html";
  if(/앱\s*후기|어플\s*후기|앱\s*리뷰/.test(title)&&/분석\s*사례|플레이\s*스토어/.test(title))return "/reports/app-review-analysis-case-study.html";
  if(/시즌성|Seasonality/i.test(title)&&/트렌드|분석/.test(title))return "/reports/seasonality-trend-bigdata-analysis.html";
  if(/가정간편식|HMR/.test(title)&&/트렌드|간편식/.test(title))return "/reports/hmr-trend-bigdata-analysis.html";
  if(/네이버.*쇼핑\s*라이브/.test(title)&&/댓글|가이드/.test(title))return "/reports/naver-shopping-live-comment-analysis.html";
  if(/설화수|쇼핑라이브/.test(title)&&/댓글\s*분석|라이브쇼핑/.test(title))return "/reports/seolhwasoo-shopping-live-comment-analysis.html";
  if(/제네시스/.test(title)&&/브랜드\s*위상|Brand\s*Status/i.test(title))return "/reports/genesis-brand-status-bigdata-analysis.html";
  if(/드림\s*카|Dream\s*Car/i.test(title)&&/희망\s*인식|현실적/.test(title))return "/reports/dream-car-bigdata-analysis.html";
  if(/첫\s*차/.test(title)&&/구매\s*분석|수요자/.test(title))return "/reports/first-car-purchase-bigdata-analysis.html";
  if(/침실\s*인테리어/.test(title)&&/멀티존|Multi-?Zone|침실\s*가구/i.test(title))return "/reports/bedroom-interior-bigdata-analysis.html";
  if(/거실\s*인테리어/.test(title)&&/소파|1인용|시장\s*분석/.test(title))return "/reports/living-room-interior-market-analysis.html";
  if(/렌터카|렌트카/.test(title)&&/시장\s*분석|제주/.test(title))return "/reports/rental-car-market-analysis.html";
  if(/자녀\s*방|아이방|자녀방/.test(title)&&/가구|인테리어/.test(title))return "/reports/kids-room-furniture-trend-analysis.html";
  if(/서재/.test(title)&&/인테리어|복합\s*공간/.test(title))return "/reports/study-room-furniture-trend-analysis.html";
  if(/출산|아기\s*방|유아방/.test(title)&&/인테리어|가구/.test(title))return "/reports/maternity-interior-furniture-trend-analysis.html";
  if(/슬램덩크|SLAM\s*DUNK/i.test(title)&&/흥행|타겟|성공|분석/.test(title))return "/reports/slam-dunk-success-factor-analysis.html";
  if(/시계열\s*클러스터링|클러스터링/.test(title)&&/쇼핑|온라인|동향/.test(title))return "/reports/online-shopping-time-series-clustering-analysis.html";
  if(/스몰\s*럭셔리|작은\s*사치|립스틱\s*효과/.test(title)&&/불황|소비|트렌드/.test(title))return "/reports/recession-small-luxury-trend-analysis.html";
  if(/새벽\s*배송|샛별\s*배송|로켓\s*배송/.test(title)&&/브랜드|승자|전환|배송\s*키워드/.test(title))return "/reports/dawn-delivery-brand-switching-analysis.html";
  if(/빅\s*스마일\s*데이|빅스마일데이/.test(title)&&/G\s*마켓|지마켓|성과|할인/.test(title))return "/reports/gmarket-bigsmile-day-performance-analysis.html";
  if(/넷플릭스|넷플|OTT/.test(title)&&/오리지널|흥행|라이프사이클|검색\s*[·,]?\s*SNS/.test(title))return "/reports/netflix-original-content-hit-pattern-analysis.html";
  if(/추석\s*선물/.test(title)&&/추석선물|프리미엄|가성비/.test(title))return "/reports/chuseok-gift-trend-bigdata-analysis.html";
  if(/추석/.test(title)&&/언급량|추석\+여행/.test(title))return "/reports/chuseok-trend-bigdata-analysis.html";
  return "";
 }
 function detailHref(item){
  return reportPage(item)||"/free-reports.html?id="+encodeURIComponent(item.id);
 }
 const storageUrl=item=>endpoint+"/storage/v1/object/public/ddlelab-publications/"+item.file_path;
 const requestedId=section==="reports"?new URLSearchParams(location.search).get("id"):null;
 const viewId=requestedId&&/^[0-9a-f-]{36}$/i.test(requestedId)?requestedId.toLowerCase():"";
 let reportItems=[],detailSection=null;
 function summaryOf(body){
  const lines=String(body||"").split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!/^(\[[^\]]+\]|※|·|•|-|\d+[.)]|[①-⑨])/.test(line));
  let out="";
  for(const line of lines){
   const next=out?out+" "+line:line;
   if(out&&next.length>170)break;
   out=next;
   if(out.length>=70)break;
  }
  if(!out)out=String(body||"").replace(/\s+/g," ").trim();
  return out.length>190?out.slice(0,188).trimEnd()+"…":out;
 }
 let admin=false,editingId=null,deleting=false;
 async function request(op,payload={},token){
  const headers={"Content-Type":"application/json"};
  if(token)headers.Authorization="Bearer "+token;
  const response=await fetch(endpoint+"/functions/v1/member-api",{method:"POST",headers,body:JSON.stringify({op,payload})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok){
   const error=Error(data.error||"요청을 처리하지 못했습니다.");
   error.status=response.status;
   throw error;
  }
  return data;
 }
 function errorMessage(error,action){
  const code=error&&error.status;
  if(code===401)return "관리자 로그인을 다시 확인해 주세요.";
  if(code===403)return "관리자 권한을 확인하지 못했거나 기능이 아직 서버에 반영되지 않았습니다. 다시 로그인한 뒤 시도해 주세요.";
  if(code===404)return "이미 삭제되었거나 찾을 수 없는 게시물입니다.";
  if(code>=500)return "서버 오류로 "+action+"하지 못했습니다. 잠시 후 다시 시도해 주세요.";
  if(code===400)return error.message&&error.message!=="요청을 처리하지 못했습니다."?error.message:action+"하지 못했습니다. 기능이 아직 서버에 반영되지 않았을 수 있습니다. 잠시 후 다시 시도해 주세요.";
  return error&&error.message?error.message:"네트워크를 확인한 뒤 다시 시도해 주세요.";
 }
 function adminButtons(actions,item){
  if(!admin||section==="magazine")return;
  const edit=element("button","수정","btn btn-outline btn-sm publication-edit");
  edit.type="button";
  edit.onclick=()=>startEdit(item);
  const remove=element("button","삭제","btn btn-outline btn-sm publication-delete");
  remove.type="button";
  remove.onclick=()=>removeItem(item,remove);
  actions.append(edit,remove);
 }
 function cardTag(label){
  const top=element("div",null,"mag-card-top");
  top.append(element("span",label,"mag-tag"));
  return top;
 }
 function renderReports(items){
  reportItems=items;
  if(viewId){
   const found=items.find(item=>String(item.id||"").toLowerCase()===viewId);
   const page=found&&reportPage(found);
   if(page){location.replace(page);return;}
   renderReportDetail(found);
   return;
  }
  const children=[];
  for(const item of items){
   if(!/^[0-9a-f-]{36}\.(pdf|csv|xlsx|tsv|json)$/.test(item.file_path||""))continue;
   const href=detailHref(item),url=storageUrl(item);
   const card=element("article",null,"da-card mag-card da-report-card"),actions=element("div",null,"da-actions");
   const fullTitle=String(item.title||"");
   const pageCount=fullTitle.match(/\s*\((\d+)쪽\s+PDF\)\s*$/i);
   const [shortTitle,...subtitle]=fullTitle.replace(/\s*\(\d+쪽\s+PDF\)\s*$/i,"").split(" — ");
   const title=element("h3",null,"da-report-title"),titleLink=element("a",shortTitle);
   titleLink.href=href;
   title.append(titleLink);
   const view=element("a","내용 보기","btn btn-primary");
   view.href=href;
   const pdf=element("a","PDF 열기","btn btn-outline");
   pdf.href=url;pdf.target="_blank";pdf.rel="noopener";
   actions.append(view,pdf);
   adminButtons(actions,item);
   const summary=element("p",null,"mag-card-sum da-report-preview");
   const summaryLink=element("a",subtitle.join(" — ")||summaryOf(item.body));
   summaryLink.href=href;
   if(summaryLink.textContent)summary.append(summaryLink);
   card.append(cardTag(pageCount?"PDF · "+pageCount[1]+"쪽":"PDF 보고서"),title,summary,actions);
   children.push(card);
  }
  grid.replaceChildren(...children);
  note.textContent=children.length?"":note.dataset.empty||"";
  list.hidden=!children.length&&!note.textContent;
 }
 function ensureDetail(){
  if(detailSection)return detailSection;
  document.body.classList.add("publication-view-detail");
  detailSection=element("section",null,"da-section publication-detail");
  detailSection.id="publication-detail";
  detailSection.append(element("div",null,"da-wrap"));
  list.parentNode.insertBefore(detailSection,list);
  list.hidden=true;
  return detailSection;
 }
 function backLink(className){
  const back=element("a","← 무료보고서 목록으로",className||"publication-back-link");
  back.href="/free-reports.html";
  return back;
 }
 function renderReportDetail(item){
  const root=ensureDetail(),wrap=root.querySelector(".da-wrap");
  if(!item){
   document.title="무료보고서를 찾을 수 없습니다 | 뜰랩(ddlelab)";
   const box=element("article",null,"publication-detail-article");
   box.append(element("p","요청하신 무료보고서를 찾을 수 없습니다. 삭제되었거나 주소가 바뀌었을 수 있습니다.","publication-detail-missing"),backLink("btn btn-outline"));
   wrap.replaceChildren(box);
   return;
  }
  document.title=item.title+" | 뜰랩(ddlelab) 무료보고서";
  const article=element("article",null,"publication-detail-article");
  const heading=element("h1",item.title);
  heading.id="publication-detail-title";
  const actions=element("div",null,"da-actions da-report-actions");
  const pdf=element("a","PDF 열기","btn btn-primary");
  pdf.href=storageUrl(item);pdf.target="_blank";pdf.rel="noopener";
  actions.append(pdf,backLink("btn btn-outline"));
  adminButtons(actions,item);
  article.append(element("p","무료보고서","da-label"),heading,element("div",item.body,"publication-detail-body"),actions);
  wrap.replaceChildren(article);
  root.setAttribute("aria-labelledby","publication-detail-title");
 }
 function render(items){
  if(section==="reports"){renderReports(items);return;}
  const children=[];
  for(const item of items){
   const card=element("article",null,catalog?"da-card mag-card":"da-card mag-link-card"),actions=element("div",null,"da-actions"),link=element("a",null,"btn btn-primary");
   if(section==="magazine"){
    link.textContent="글 읽기";
    link.href="/issues.html?id="+encodeURIComponent(item.id);
   }else if(section==="courses"){
    if(!/^[A-Za-z0-9_-]{11}$/.test(item.video_id||""))continue;
    link.href="https://www.youtube.com/watch?v="+item.video_id;
    link.textContent="유튜브에서 보기";link.target="_blank";link.rel="noopener";
   }else{
    if(!/^[0-9a-f-]{36}\.(pdf|csv|xlsx|tsv|json)$/.test(item.file_path||""))continue;
    const url=storageUrl(item);
    link.href=section==="reports"?url:url+"?download="+encodeURIComponent(item.filename);
    link.textContent=section==="reports"?"PDF 열기":"데이터 내려받기";
    if(section==="reports"){link.target="_blank";link.rel="noopener";}
   }
   const title=element("h3",item.title);
   if(section==="magazine"){
    const titleLink=element("a",item.title,"mag-entry-link");
    titleLink.href=link.href;
    title.replaceChildren(titleLink);
    const read=element("span","글 읽기 →","mag-more");
    read.setAttribute("aria-hidden","true");
    actions.append(read);
   }else{
    actions.append(link);
   }
   adminButtons(actions,item);
   const summary=element("p",item.body,catalog?"mag-card-sum":null);
   if(section==="courses"){
    const titleLink=link.cloneNode();
    titleLink.removeAttribute("class");
    titleLink.textContent=item.title;
    title.replaceChildren(titleLink);
    const thumbnailLink = link.cloneNode();
    thumbnailLink.className = "publication-course-thumbnail";
    thumbnailLink.setAttribute("aria-label", item.title + " 유튜브에서 보기 (새 탭)");
    const thumbnail = document.createElement("img");
    thumbnail.alt = "";
    thumbnail.width = 320;
    thumbnail.height = 180;
    thumbnail.loading = "lazy";
    thumbnail.decoding = "async";
    thumbnail.addEventListener("error", () => thumbnailLink.remove(), { once: true });
    thumbnail.src = "https://i.ytimg.com/vi/" + item.video_id + "/mqdefault.jpg";
    thumbnailLink.append(thumbnail);
    card.append(thumbnailLink, cardTag("유튜브 강의"));
   }else if(section==="datasets"){
    card.append(cardTag("실습용 "+item.file_path.split(".").pop().toUpperCase()));
   }
   card.append(title,summary,actions);
   children.push(card);
  }
  grid.replaceChildren(...children);
  note.textContent=children.length?"":note.dataset.empty||"";
  list.hidden=!children.length&&!note.textContent;
 }
 async function reload(){
  try{
   const data=section==="magazine"?await request("feed"):await request("publication_list",{section});
   render(Array.isArray(data)?data:[]);
  }catch{
   if(section!=="magazine"){
    if(section==="reports"&&viewId){
     const root=ensureDetail();
     if(!root.querySelector(".publication-detail-article")){
      const box=element("article",null,"publication-detail-article");
      box.append(element("p","무료보고서를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.","publication-detail-missing"),backLink("btn btn-outline"));
      root.querySelector(".da-wrap").replaceChildren(box);
     }
    }else{
     note.textContent="새로 등록된 글을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.";
     list.hidden=false;
    }
   }
  }
 }
 void reload();
 let auth;
 try{
  if(!authStorage.getItem(authTokenKey))return;
  if(!window.supabase){
   await new Promise((resolve,reject)=>{
    const script=element("script");
    script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js";
    script.onload=resolve;script.onerror=reject;document.head.append(script);
   });
  }
  const publishableKey="sb_publishable_pVDklE3wpf-nvpQJ1ysYEQ_u24RxbnU";
  auth=window.supabase.createClient(endpoint,publishableKey,{auth:{
   storage:authStorage,persistSession:true,detectSessionInUrl:false
  }}).auth;
  const {data,error}=await auth.getSession();
  if(error||!data.session||!(await request("publication_access",{},data.session.access_token)).allowed)return;
 }catch{return;}
 admin=true;
 if(section!=="magazine")await reload();
 write.hidden=false;
 function setMode(item){
  editingId=item?item.id:null;
  const editing=!!item;
  if(heading)heading.textContent=editing?headingText.replace(/글쓰기\s*$/,"수정하기"):headingText;
  submit.textContent=editing?"수정 내용 저장":submitText;
  if(fileInput){fileInput.required=!editing;hint.hidden=!editing;}
  form.elements.title.value=item?(item.title||""):"";
  form.elements.body.value=item?(item.body||""):"";
  if(form.elements.youtube)form.elements.youtube.value=item&&item.video_id?"https://www.youtube.com/watch?v="+item.video_id:"";
  status.textContent="";
 }
 function openPanel(){
  panel.hidden=false;write.setAttribute("aria-expanded","true");
  panel.scrollIntoView({block:"start"});form.elements.title.focus();
 }
 function closePanel(){
  panel.hidden=true;write.setAttribute("aria-expanded","false");
  const title=detailSection&&detailSection.querySelector("#publication-detail-title");
  (title||write).focus({preventScroll:!!title});
 }
 function startEdit(item){
  if(!auth)return;
  form.reset();
  setMode(item);
  panel.hidden=false;write.setAttribute("aria-expanded","true");
  panel.scrollIntoView({block:"start"});form.elements.title.focus();
 }
 write.onclick=()=>{
  form.reset();
  setMode(null);
  openPanel();
 };
 cancel.onclick=()=>{
  form.reset();
  setMode(null);
  closePanel();
 };
 function readFile(file){
  return new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(String(reader.result).split(",",2)[1]);
   reader.onerror=()=>reject(Error("첨부 파일을 읽지 못했습니다."));
   reader.readAsDataURL(file);
  });
 }
 form.onsubmit=async event=>{
  event.preventDefault();
  if(submit.disabled)return;
  const data=new FormData(form);
  const editing=!!editingId;
  const payload={section,title:String(data.get("title")||"").trim(),body:String(data.get("body")||"").trim()};
  if(editing)payload.id=editingId;
  if(!payload.title||!payload.body){status.textContent="제목과 내용을 입력해 주세요.";return;}
  if(section==="courses")payload.youtube=String(data.get("youtube")||"").trim();
  const file=data.get("file");
  const hasFile=!!(file&&file.name);
  if(section==="reports"||section==="datasets"){
   if(!editing||hasFile){
    if(!hasFile||!file.size||file.size>5*1024*1024){
     status.textContent="비어 있지 않은 5MB 이하 파일을 첨부해 주세요.";return;
    }
    payload.filename=file.name;
    try{payload.file=await readFile(file);}catch(error){status.textContent=error.message||"첨부 파일을 읽지 못했습니다.";return;}
   }
  }
  submit.disabled=cancel.disabled=true;
  status.textContent=editing?"수정 내용을 저장하는 중입니다…":"등록 중입니다…";
  try{
   const {data:sessionData,error}=await auth.getSession();
   if(error||!sessionData.session){
    const loginError=Error("관리자 로그인을 다시 확인해 주세요.");
    loginError.status=401;
    throw loginError;
   }
   await request(editing?"publication_update":"publication_write",payload,sessionData.session.access_token);
   form.reset();
   if(editing){
    setMode(null);
    status.textContent="수정했습니다. 아래 목록에서 확인할 수 있습니다.";
   }else{
    status.textContent="등록했습니다. 아래 목록에서 확인할 수 있습니다.";
   }
   if(section==="reports"&&viewId&&!editing){location.href="/free-reports.html";return;}
   await reload();
   if(editing&&section==="reports"&&viewId)closePanel();
  }catch(error){status.textContent=errorMessage(error,editing?"수정":"등록");}
  finally{submit.disabled=cancel.disabled=false;}
 };
 async function removeItem(item,button){
  if(deleting)return;
  if(!confirm("이 게시물을 삭제할까요? 삭제하면 복구할 수 없습니다."))return;
  deleting=true;if(button)button.disabled=true;
  try{
   const {data:sessionData,error}=await auth.getSession();
   if(error||!sessionData.session){
    const loginError=Error("관리자 로그인을 다시 확인해 주세요.");
    loginError.status=401;
    throw loginError;
   }
   await request("publication_delete",{id:item.id,section},sessionData.session.access_token);
   if(editingId===item.id){form.reset();setMode(null);panel.hidden=true;write.setAttribute("aria-expanded","false");}
   if(section==="reports"&&viewId){location.href="/free-reports.html";return;}
   await reload();
   note.textContent="삭제했습니다.";
   list.hidden=false;
  }catch(error){
   note.textContent=errorMessage(error,"삭제");
   list.hidden=false;
  }finally{deleting=false;if(button)button.disabled=false;}
 }
})();
