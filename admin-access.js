(()=>{"use strict";
const PROJECT_URL="https://oovqaagiuezixwkvjdxe.supabase.co",KEY="sb_publishable_pVDklE3wpf-nvpQJ1ysYEQ_u24RxbnU";
const $=id=>document.getElementById(id),status=$("member-status");
const show=t=>{status.textContent=t;};
if(!window.supabase){show("인증 모듈을 불러오지 못했습니다.");return;}
const mode=document.body.dataset.memberMode;
/* 로그인 세션은 localStorage에 두어 새 탭·재방문에서도 유지한다. 예전 sessionStorage 세션이 있으면 한 번 옮겨 온다. */
const authStorage={
 getItem(k){
  try{
   const v=localStorage.getItem(k);
   if(v!=null)return v;
   const legacy=sessionStorage.getItem(k);
   if(legacy!=null){localStorage.setItem(k,legacy);sessionStorage.removeItem(k);return legacy;}
   return null;
  }catch{try{return sessionStorage.getItem(k);}catch{return null;}}
 },
 setItem(k,v){
  try{localStorage.setItem(k,v);}catch{try{sessionStorage.setItem(k,v);}catch{}}
  try{sessionStorage.removeItem(k);}catch{}
 },
 removeItem(k){
  try{localStorage.removeItem(k);}catch{}
  try{sessionStorage.removeItem(k);}catch{}
 }
};
/* ?next= 는 같은 출처의 상대 경로만 허용한다(//, \, 절대 URL, 로그인·가입 화면 자신은 거부). */
function safeNext(){
 try{
  const raw=String(new URLSearchParams(location.search).get("next")||"").trim();
  if(!raw||raw.length>512||raw[0]!=="/"||raw.startsWith("//")||raw.includes("\\")||/[\u0000-\u001f\u007f]/.test(raw))return "";
  const url=new URL(raw,location.origin);
  if(url.origin!==location.origin)return "";
  const path=url.pathname;
  if(path==="/login.html"||path==="/register.html"||path==="/reset-password.html")return "";
  return path+url.search+url.hash;
 }catch{return "";}
}
function keepNextInLinks(){
 const next=safeNext();
 if(!next)return;
 for(const link of document.querySelectorAll('a[href="/register.html"],a[href="/login.html"]')){
  const href=link.getAttribute("href");
  if(href.includes("next="))continue;
  link.href=href+"?next="+encodeURIComponent(next);
 }
}
const cleanAuthUrl=()=>{const next=safeNext();history.replaceState(null,"",location.pathname+(next?"?next="+encodeURIComponent(next):""));};
const client=window.supabase.createClient(PROJECT_URL,KEY,{auth:{flowType:"pkce",storage:mode==="reset"?localStorage:authStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,...(mode==="reset"?{storageKey:"ddlelab-recovery-v1",autoRefreshToken:false}:{})}});

function markAdmin(active){
 try{
  if(active){localStorage.setItem("ddle-admin-nav","active");sessionStorage.setItem("ddle-admin-nav","active");}
  else{localStorage.removeItem("ddle-admin-nav");sessionStorage.removeItem("ddle-admin-nav");}
 }catch{}
 window.dispatchEvent(new Event("ddle-account-change"));
}
const signupDraftKey="ddlelab-signup-profile";
const signupTtl=24*60*60*1000;
function readSignupDraft(){
 try{
  const raw=localStorage.getItem(signupDraftKey);
  if(!raw)return null;
  const saved=JSON.parse(raw);
  if(!saved||saved.expiresAt<=Date.now()){localStorage.removeItem(signupDraftKey);return null;}
  return saved;
 }catch{return null;}
}
async function applySignupDraft(authenticatedClient,user){
 const saved=readSignupDraft();
 if(!user?.email_confirmed_at||saved?.id!==user.id)return null;
 const consent=await authenticatedClient.from("member_consents").select("user_id").eq("user_id",user.id).maybeSingle();
 if(consent.error)return false;
 if(!consent.data){
  const result=await authenticatedClient.rpc("save_member_profile",saved.payload);
  if(result.error)return false;
 }
 try{localStorage.removeItem(signupDraftKey);}catch{}
 return true;
}
readSignupDraft();
const go=p=>{if(p.startsWith("/login.html"))markAdmin(false);location.replace(p);};
const setEnabled=(id,b)=>{const f=$(id);if(f)f.querySelector("fieldset").disabled=!b;};
function passwordHint(p,confirm){
 const missing=[];
 if(Array.from(p).length<8)missing.push("8자 이상");
 if(!/[A-Z]/.test(p))missing.push("영문 대문자");
 if(!/[a-z]/.test(p))missing.push("영문 소문자");
 if(!/[0-9]/.test(p))missing.push("숫자");
 if(!/[^A-Za-z0-9\s]/.test(p))missing.push("특수문자(!, @ 등)");
 if(missing.length)return "비밀번호에 필요한 조건은 "+missing.join(", ")+"입니다.";
 if(new TextEncoder().encode(p).length>72)return "비밀번호가 너무 깁니다. 영문 기준 최대 72자까지 입력할 수 있습니다.";
 if(p!==confirm)return "두 칸의 비밀번호가 다릅니다. 비밀번호 확인란을 다시 입력해 주세요.";
 return "";
}
function messageFor(error){
 if(error instanceof PasswordInputError)return error.message;
 switch(error?.code){
 case "same_password":return "이전과 다른 비밀번호를 입력해 주세요.";
 case "weak_password":return "서버의 비밀번호 조건을 충족하지 못했습니다. 더 긴 비밀번호를 사용해 주세요.";
 case "over_email_send_rate_limit":case "over_request_rate_limit":return "요청이 많습니다. 잠시 후 다시 시도해 주세요.";
 case "session_expired":case "session_not_found":case "reauthentication_needed":case "bad_jwt":return "인증이 만료됐습니다. 새 메일을 요청해 주세요.";
 }
 return "요청을 처리하지 못했습니다. 입력 내용과 인증 상태를 확인하고 다시 시도해 주세요.";
}
class PasswordInputError extends Error{}
const labelsBusy={"login-form":"로그인 중","reset-form":"비밀번호 저장 중","request-form":"메일 보내는 중","register-form":"가입 신청 중","invite-form":"비밀번호 저장 중","profile-form":"회원정보 저장 중","withdraw-form":"탈퇴 처리 중"};
function pending(button,message){
 const prev=button.textContent, disabled=button.disabled;
 button.disabled=true;
 button.setAttribute("aria-busy","true");
 button.textContent=message;
 return ()=>{button.textContent=prev;button.removeAttribute("aria-busy");button.disabled=disabled;};
}
function loading(message){
 status.setAttribute("data-loading","true");
 show(message);
 return ()=>{status.removeAttribute("data-loading");if(status.textContent===message)show("");};
}
for(const box of document.querySelectorAll(".password-rules[data-check]")){
 const entry=(box.closest(".login-password-help")||box).previousElementSibling;
 const input=entry?.querySelector("input");
 if(!input)continue;
 const updateRules=()=>{
  const password=input.value;
  const tests=[Array.from(password).length>=8&&new TextEncoder().encode(password).length<=72,/[A-Z]/.test(password),/[a-z]/.test(password),/[0-9]/.test(password),/[^A-Za-z0-9\s]/.test(password)];
  Array.from(box.children).forEach((rule,index)=>{
   rule.classList.toggle("met",tests[index]);
   rule.setAttribute("aria-label",rule.textContent+(tests[index]?", 충족":", 미충족"));
  });
 };
 input.addEventListener("input",updateRules);
 input.addEventListener("change",updateRules);
 input.addEventListener("focus",updateRules);
 window.addEventListener("pageshow",updateRules);
 updateRules();
 const toggle=entry.querySelector(".password-visibility");
 if(toggle){
  toggle.hidden=false;
  toggle.addEventListener("click",()=>{
   const visible=input.type==="password";
   const start=input.selectionStart,end=input.selectionEnd;
   input.type=visible?"text":"password";
   if(start!==null&&end!==null)input.setSelectionRange(start,end);
   toggle.textContent=visible?"비밀번호 숨기기":"비밀번호 보기";
  });
 }
}
const bind=(id,fn)=>{const f=$(id);if(!f)return;f.addEventListener("submit",async e=>{e.preventDefault();const fs=f.querySelector("fieldset");if(fs.disabled)return;const d=new FormData(f);const label=labelsBusy[id]||"처리 중";const restore=pending(f.querySelector("button[type=submit]"),label),done=loading(label);fs.disabled=true;try{await fn(d,f);}catch(error){show(messageFor(error));}finally{fs.disabled=false;restore();done();}});};
const check=({error})=>{if(error)throw error;};
const pw=d=>{const p=String(d.get("password"));const hint=passwordHint(p,d.get("confirm"));if(hint)throw new PasswordInputError(hint);return p;};
const safe=async()=>{const r=await client.auth.getUser();return r.error?null:r.data.user;};
const labels={"gender":{"":"선택하지 않음","male":"남성","female":"여성","other":"기타 (직접 입력)","undisclosed":"응답하지 않음"},"age_group":{"":"선택하지 않음","14~19세":"14~19세","20대":"20대","30대":"30대","40대":"40대","50대":"50대","60대 이상":"60대 이상","응답하지 않음":"응답하지 않음"},"occupation":{"":"선택하지 않음","student":"대학생·대학원생","jobseeker":"취업준비생","employee":"직장인","smallbiz":"소상공인·자영업자","freelancer":"프리랜서·1인 사업자","education":"교육·연구 종사자","other":"기타 (직접 입력)","undisclosed":"응답하지 않음"},"job_function":{"":"선택하지 않음","analytics":"데이터 분석·BI","datascience":"데이터 사이언스·AI·머신러닝","engineering":"개발·IT·데이터 엔지니어링","marketing":"마케팅·광고·브랜드","product":"서비스·상품 기획·PM","strategy":"경영전략·사업기획·컨설팅","research":"시장조사·리서치","sales":"영업·사업개발","design":"디자인·UX/UI","content":"콘텐츠·미디어","finance":"재무·회계","hr":"인사·총무·일반사무","education":"교육·연구","operations":"매장 운영·고객 서비스","manufacturing":"생산·품질·물류","none":"해당 직무 없음","other":"기타 (직접 입력)","undisclosed":"응답하지 않음"},"affiliation":{"":"선택하지 않음","large":"대기업·중견기업","sme":"중소기업","startup":"스타트업·벤처기업","public":"공공기관·정부·지자체","school":"학교·대학교","research":"연구기관","nonprofit":"협회·비영리단체","self":"개인사업체·1인 기업","none":"소속 없음","other":"기타 (직접 입력)","undisclosed":"응답하지 않음"},"interests":{"ai":"생성형 AI 활용","data":"데이터 분석·시각화","marketing":"브랜드·마케팅","customer":"고객·광고 데이터 분석","smallbiz":"소상공인 매장 운영","career":"취업·포트폴리오","automation":"업무 자동화","reports":"실무 보고서 작성","other":"기타 (직접 입력)"}},fields={"gender":"성별","age_group":"연령대","occupation":"현재 하는 일","job_function":"주요 직무","affiliation":"소속 유형","interests":"관심 분야"};
const label=(k,v)=>v===null?"미응답":labels[k]?.[v]||"기타";
const pct=(n,total)=>total? (100*n/total).toFixed(1)+"%":"0%";
function renderStats(data){
const total=Number(data.total)||0;const kpi=$("stats-kpi");kpi.textContent="";
for(const [name,value] of [["전체 회원",total+"명"],["이번 달 신규",data.new_this_month+"명"],["프로필 동의율",pct(data.profile,total)],["메일 수신 동의율",pct(data.newsletter,total)]]){const div=document.createElement("div"),p=document.createElement("p"),b=document.createElement("strong");p.textContent=name;b.textContent=value;div.append(p,b);kpi.append(div);}
const rows=[["항목","값","회원 수","전체 회원 대비 비율"]];
const addTable=(parent,title,items,key,denom)=>{const h=document.createElement("h3");h.textContent=title;parent.append(h);if(!items.length){const p=document.createElement("p");p.textContent="데이터 없음";parent.append(p);return;}const table=document.createElement("table"),head=table.createTHead().insertRow();for(const x of ["구분","회원 수","비율"]){const th=document.createElement("th");th.scope="col";th.textContent=x;head.append(th);}const body=table.createTBody();for(const [value,n] of items){const tr=body.insertRow();for(const x of [value,n+"명",pct(n,denom)])tr.insertCell().textContent=x;rows.push([title,value,n,pct(n,denom)]);}parent.append(table);};
const monthly=$("stats-monthly"),groups=$("stats-groups");monthly.textContent="";groups.textContent="";addTable(monthly,"월별 가입",data.monthly.map(r=>[r.period,r.n]),"monthly",total);
for(const k of Object.keys(fields)){const items=k==="interests"?data.interests:data.groups.filter(r=>r.field===k);addTable(groups,fields[k],items.map(r=>[label(k,r.val),r.n]),k,total);}
$("stats-export").onclick=()=>{const quote=v=>'"'+String(v).replace(/"/g,'""')+'"';const blob=new Blob(["\uFEFF"+rows.map(r=>r.map(quote).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="ddlelab-member-statistics.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
}
async function call(op,payload={}){
 const result=await client.functions.invoke("member-api",{body:{op,payload}});
 check(result);
 return result.data;
}
async function editor(){
 const f=$("editor"), list=$("drafts");
 let current={},busy=false;
 function fill(item={}){
  current=item;
  $("web-action").disabled=!item.id;
  $("web-action").textContent=item.published?"공개 취소 · 초안으로 전환":"홈페이지에 공개";
  $("live-issue").hidden=!item.published;
  $("live-issue").href="/issues.html?id="+encodeURIComponent(item.id||"");
  f.elements.title.value=item.title||"";
  f.elements.body.value=item.body||"";
  f.querySelector('[value="save"]').textContent=item.published?"수정 사항 저장":"초안 저장";
  $("discard").disabled=!item.id||!!item.published;
 }
 async function refresh(){
  const items=await call("list");
  list.textContent="";
  if(!items.length)list.textContent="작성한 글이 없습니다.";
  for(const item of items){
   const b=document.createElement("button");
   b.type="button"; b.className="btn";
   b.append(document.createTextNode(item.title));
   const badge=document.createElement("small");
   badge.className="admin-badge";
   badge.textContent=item.published?"발행":"초안";
   b.prepend(badge);
   b.onclick=()=>run(b,"불러오는 중",async()=>{if(canLeave())fill(await call("read",{id:item.id}));});
   list.append(b);
  }
 }
 const dirty=()=>f.elements.title.value!==(current.title||"")||f.elements.body.value!==(current.body||"");
 const canLeave=()=>!dirty()||confirm("저장하지 않은 내용을 버리시겠어요?");
 async function run(button,label,fn){
  if(busy)return;
  $("editor-result").textContent="";busy=true;$("studio").inert=true;const done=loading(label),restore=pending(button,label);
  try{await fn();}catch{show("처리 결과를 확인하지 못했습니다. 목록을 다시 불러와 확인해 주세요.");}
  finally{restore();$("editor-result").textContent=status.textContent===label?"":status.textContent;$("web-action").disabled=!current.id;$("web-action").textContent=current.published?"공개 취소 · 초안으로 전환":"홈페이지에 공개";$("discard").disabled=!current.id||!!current.published;if($("publish"))$("publish").disabled=!current.id;done();busy=false;$("studio").inert=false;}
 }
 $("web-action").onclick=()=>{
  if(busy||!current.id)return;
  if(dirty()){$("editor-result").textContent="수정한 내용을 먼저 저장해 주세요.";return;}
  const retract=!!current.published;
  if(!confirm(retract?"이 글을 홈페이지에서 내리고 초안으로 되돌릴까요?":"저장한 글을 홈페이지에 공개할까요? 이메일은 발송되지 않습니다."))return;
  run($("web-action"),retract?"공개 취소 중":"발행 중",async()=>{
   const item=await call(retract?"retract_web":"publish_web",{id:current.id,revision:current.revision});
   fill(item);
   show(retract?"초안으로 되돌렸습니다.":"홈페이지에 공개했습니다.");
   await refresh();
  });
 };
 $("new-post").onclick=()=>{if(!busy&&canLeave())fill();};
 f.onsubmit=e=>{
  e.preventDefault();
  const button=e.submitter||f.querySelector('[value="save"]');
  const editingPublished=!!current.published;
  run(button,({save:editingPublished?"수정 사항 저장 중":"초안 저장 중",discard:"삭제 중",publish:"발행 중"})[button.value]||"처리 중",async()=>{
   const op=e.submitter?.value||"save";
   if(!["save","discard"].includes(op))return;
   if(op!=="save"&&!confirm("이 초안을 삭제할까요?"))return;
   const item=await call(op,{id:current.id,revision:current.revision,title:f.elements.title.value,body:f.elements.body.value});
   fill(op==="discard"?{}:item);
   show({save:editingPublished?"수정한 내용을 공개 글에 반영했습니다.":"초안을 저장했습니다.",discard:"초안을 삭제했습니다."}[op]);
   await refresh();
  });
 };
 fill();const ready=loading("글 목록을 불러오는 중입니다.");try{await refresh();$("studio").hidden=false;}finally{ready();}
}
function initAdminSections(){
 const buttons=Array.from(document.querySelectorAll("[data-admin-section]"));
 if(!buttons.length)return;
 const select=section=>{
  $("admin-overview").hidden=section!=="overview";
  $("admin-content").hidden=section!=="content";
  for(const button of buttons)button.setAttribute("aria-pressed",String(button.dataset.adminSection===section));
 };
 for(const button of buttons)button.addEventListener("click",()=>select(button.dataset.adminSection));
 select("overview");
}
async function init(){

if(mode==="stats"){
 initAdminSections();
 $("logout").onclick=async()=>{
  const restore=pending($("logout"),"로그아웃 중");try{
  $("stats-panel").hidden=true;
  const r=await client.auth.signOut({scope:"local"});
  if(r.error){show("로그아웃을 완료하지 못했습니다. 다시 시도해 주세요.");return;}
  go("/login.html");
  }catch{show("로그아웃에 실패했습니다.");}finally{restore();}
 };
 const u=await safe();if(!u){go("/login.html");return;}const load=async()=>{const restore=pending($("stats-refresh"),"새로고침 중"),done=loading("회원 통계를 불러오는 중입니다.");$("stats-kpi").textContent="";$("stats-groups").textContent="";$("stats-monthly").textContent="";try{const r=await client.rpc("member_statistics");check(r);renderStats(r.data);$("stats-panel").hidden=false;markAdmin(true);show("관리자 인증 완료");}catch{markAdmin(false);$("stats-panel").hidden=true;show("관리자 권한이 없거나 인증이 만료되었습니다.");}finally{restore();done();}};$("stats-refresh").addEventListener("click",load);await load();if(!$("stats-panel").hidden){try{await editor();}catch{show("통계는 불러왔지만 초안 목록을 불러오지 못했습니다. 새로고침해 주세요.");}}return;}
if(mode==="login"){
 keepNextInLinks();
 const params=new URLSearchParams(location.search);
 const verificationCode=params.get("code");
 const authError=params.has("error")||location.hash.startsWith("#error=");
 if(verificationCode||authError){
  cleanAuthUrl();
  if(verificationCode){
   const signupClient=window.supabase.createClient(PROJECT_URL,KEY,{auth:{
    flowType:"pkce",storage:localStorage,storageKey:"ddlelab-registration-v1",persistSession:true,autoRefreshToken:false,detectSessionInUrl:false
   }});
   const signupAuth=signupClient.auth;
   const result=await signupAuth.exchangeCodeForSession(verificationCode);
   if(result.error)show("인증 링크를 확인하지 못했습니다. 가입을 신청한 브라우저에서 다시 열어 주세요.");
   else{
    const applied=await applySignupDraft(signupClient,result.data.user).catch(()=>false);
    await signupAuth.signOut({scope:"local"});
    show(applied===false?"이메일 인증이 완료됐습니다. 로그인하면 가입 때 선택한 정보를 다시 저장합니다.":"이메일 인증이 완료됐습니다. 가입한 이메일과 비밀번호로 로그인해 주세요.");
   }
  }else show("인증 링크를 확인하지 못했습니다. 만료된 경우 가입 화면에서 다시 요청해 주세요.");
 }
 async function openAccount(user){
  const role=await client.from("member_roles").select("role").eq("user_id",user.id).maybeSingle();
  check(role);
  const admin=role.data?.role==="admin";
  markAdmin(admin);
  if(!admin)await applySignupDraft(client,user).catch(()=>false);
  const next=safeNext();
  go(next||(admin?"/member-admin.html":"/mypage.html"));
 }
 if(sessionStorage.getItem("ddlelab-password-updated")==="1"){
  sessionStorage.removeItem("ddlelab-password-updated");
  cleanAuthUrl();
  await client.auth.signOut({scope:"local"});
  show("비밀번호가 변경됐습니다. 새 비밀번호로 로그인해 주세요.");
 }
 const user=await safe();
 if(user){await openAccount(user);return;}
 markAdmin(false);
 setEnabled("login-form",true);
 bind("login-form",async d=>{
  const result=await client.auth.signInWithPassword({email:String(d.get("email")).trim(),password:String(d.get("password"))});
  check(result);
  await openAccount(result.data.user);
 });
}
if(mode==="reset"){
 const params=new URLSearchParams(location.search);
 const code=params.get("code");
 const failed=params.has("error") || location.hash.includes("error=");
 history.replaceState(null,"",location.pathname);
 const retry="링크가 만료됐거나 요청한 브라우저와 다릅니다. 이 브라우저에서 새 메일을 요청해 주세요.";
 const request=()=>{
  setEnabled("request-form",true);
  bind("request-form",async(d,f)=>{
   check(await client.auth.resetPasswordForEmail(String(d.get("email")).trim(),{redirectTo:location.origin+"/reset-password.html"}));
   f.reset();
   show("등록된 계정이라면 재설정 메일이 발송됩니다. 이 브라우저에서 가장 최근 메일의 링크를 열어 주세요.");
  });
 };
 if(!code){request();if(failed)show(retry);return;}
 try{
  const r=await client.auth.exchangeCodeForSession(code);
  check(r);
  const owner=await safe();
  if(!owner?.id||!r.data.session||owner.id!==r.data.user?.id)throw Error("Invalid session");
  $("request-form").hidden=true;
  $("recovery-panel").hidden=false;
  setEnabled("reset-form",true);
  show("새 비밀번호를 입력해 주세요.");
  const form=$("reset-form");
  const feedback=document.createElement("p");
  feedback.setAttribute("role","status");
  feedback.id="password-feedback";
  form.querySelector("button").before(feedback);
  for(const input of form.querySelectorAll("input"))input.setAttribute("aria-describedby",[input.getAttribute("aria-describedby"),feedback.id].filter(Boolean).join(" "));
  form.addEventListener("input",()=>{
   const hint=passwordHint(form.elements.password.value,form.elements.confirm.value);
   feedback.textContent=hint||"두 비밀번호가 일치하고 입력 조건을 충족했습니다.";
   show("새 비밀번호를 입력해 주세요.");
  });
  bind("reset-form",async(d,f)=>{
   feedback.textContent="";
   const password=pw(d);
   const current=await safe();
   if(current?.id!==owner.id)throw new PasswordInputError("인증 상태가 바뀌었습니다. 새 메일을 요청해 주세요.");
   check(await client.auth.updateUser({password}));
   f.reset();
   $("recovery-panel").hidden=true;
   show("비밀번호가 변경됐습니다. 새 비밀번호로 다시 로그인해 주세요.");
   const result=await client.auth.signOut();
   if(result.error){show("비밀번호는 변경됐지만 모든 기기의 로그아웃을 확인하지 못했습니다.");return;}
   sessionStorage.setItem("ddlelab-password-updated","1");go("/login.html");
  });
 }catch{show(retry);request();}
 return;
}
}
client.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"&&["profile","stats"].includes(mode)){document.body.textContent="";go("/login.html");return;}});
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
const initialized=loading("인증 상태를 확인하고 있습니다.");init().catch(()=>show("회원 정보를 불러오지 못했습니다.")).finally(initialized);
})();
