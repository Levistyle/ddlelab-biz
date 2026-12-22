(()=>{"use strict";
const ENABLED=true;
const PROJECT_URL="https://oovqaagiuezixwkvjdxe.supabase.co",KEY="sb_publishable_pVDklE3wpf-nvpQJ1ysYEQ_u24RxbnU";
const $=id=>document.getElementById(id),status=$("member-status");
const show=t=>{status.textContent=t;};
if(!ENABLED){show("회원 서비스 준비 중입니다. 아직 개인정보를 입력하거나 제출할 수 없습니다.");return;}
if(!window.supabase){show("인증 모듈을 불러오지 못했습니다.");return;}
const mode=document.body.dataset.memberMode;
if(mode==="register"){
 try{
  const saved=JSON.parse(localStorage.getItem("ddlelab-signup-profile")||"null");
  if(saved&&saved.expiresAt<=Date.now())localStorage.removeItem("ddlelab-signup-profile");
 }catch{}
}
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
const client=window.supabase.createClient(PROJECT_URL,KEY,{auth:{flowType:"pkce",storage:mode==="register"||mode==="reset"?localStorage:authStorage,persistSession:true,autoRefreshToken:mode!=="register",detectSessionInUrl:false,...(mode==="reset"?{storageKey:"ddlelab-recovery-v1",autoRefreshToken:false}:mode==="register"?{storageKey:"ddlelab-registration-v1"}:{})}});

const go=p=>location.replace(p);
const nextParam=safeNext();
const afterAuth=nextParam||"/mypage.html";
if(nextParam)for(const link of document.querySelectorAll('a[href="/login.html"],a[href="/register.html"]')){
 if(!link.getAttribute("href").includes("next="))link.href=link.getAttribute("href")+"?next="+encodeURIComponent(nextParam);
}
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
 const input=box.previousElementSibling.querySelector("input");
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
 const toggle=box.previousElementSibling.querySelector(".password-visibility");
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
const bind=(id,fn)=>{const f=$(id);if(!f)return;f.addEventListener("submit",async e=>{e.preventDefault();const fs=f.querySelector("fieldset");if(fs.disabled)return;const d=new FormData(f);const label=labelsBusy[id]||"처리 중";const restore=pending(f.querySelector("button[type=submit]"),label),done=loading(label);fs.disabled=true;try{await fn(d,f);}catch(error){show(messageFor(error));}finally{fs.disabled=false;restore();done();if(id==="profile-form")sync();}});};
const check=({error})=>{if(error)throw error;};
const pw=d=>{const p=String(d.get("password"));const hint=passwordHint(p,d.get("confirm"));if(hint)throw new PasswordInputError(hint);return p;};
const safe=async()=>{const r=await client.auth.getUser();return r.error?null:r.data.user;};
const sync=()=>{const f=$("profile-form")||$("register-form");if(!f)return;const active=f.elements.profile_agreed.checked;const opt=$("optional-profile");opt.hidden=!active;for(const el of opt.querySelectorAll("input,select"))el.disabled=!active;for(const [a,b] of [["gender","gender_other"],["occupation","occupation_other"],["job_function","job_function_other"],["affiliation","affiliation_other"],["interest-other-choice","interests_other"]]){const c=$(a),i=$(b),w=$(b+"-wrap");const on=active&&(c.type==="checkbox"?c.checked:c.value==="other");w.hidden=!on;i.disabled=!on;if(!on)i.value="";}};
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
  f.elements.title.value=item.title||"";
  f.elements.body.value=item.body||"";
  f.querySelector('[value="save"]').textContent=item.published?"수정 사항 저장":"초안 저장";
  $("publish").disabled=$("discard").disabled=!item.id||!!item.published;
 }
 async function refresh(){
  const items=await call("list");
  list.textContent="";
  for(const item of items){
   const b=document.createElement("button");
   b.type="button"; b.className="btn";
   b.textContent=(item.published?"발행 · ":"초안 · ")+item.title;
   b.onclick=()=>run(b,"불러오는 중",async()=>{if(canLeave())fill(await call("read",{id:item.id}));});
   list.append(b);
  }
 }
 const dirty=()=>f.elements.title.value!==(current.title||"")||f.elements.body.value!==(current.body||"");
 const canLeave=()=>!dirty()||confirm("저장하지 않은 내용을 버리시겠어요?");
 async function run(button,label,fn){
  if(busy)return;
  busy=true;$("studio").inert=true;const done=loading(label),restore=pending(button,label);
  try{await fn();}catch{show("처리 결과를 확인하지 못했습니다. 목록을 다시 불러와 확인해 주세요.");}
  finally{restore();$("discard").disabled=!current.id||!!current.published;if($("publish"))$("publish").disabled=!current.id;done();busy=false;$("studio").inert=false;}
 }
 $("new-post").onclick=()=>{if(!busy&&canLeave())fill();};
 f.onsubmit=e=>{
  e.preventDefault();
  const button=e.submitter||f.querySelector('[value="save"]');
  const editingPublished=!!current.published;
  run(button,({save:editingPublished?"수정 사항 저장 중":"초안 저장 중",discard:"삭제 중",publish:"발행 중"})[button.value]||"처리 중",async()=>{
   const op=e.submitter?.value||"save";
   if(op==="publish"&&dirty())return show("수정한 내용을 먼저 저장해 주세요.");
   if(op!=="save"&&!confirm(op==="publish"?"저장한 글을 공개하고 수신 동의자에게 발송을 예약할까요? 발행 후에는 수정할 수 없습니다.":"이 초안을 삭제할까요?"))return;
   const item=await call(op,{id:current.id,revision:current.revision,title:f.elements.title.value,body:f.elements.body.value});
   fill(op==="discard"?{}:item);
   show({save:editingPublished?"수정한 내용을 공개 글에 반영했습니다.":"초안을 저장했습니다.",publish:"발행했습니다. 메일 발송 결과는 별도로 확인하세요.",discard:"초안을 삭제했습니다."}[op]);
   await refresh();
  });
 };
 fill();const ready=loading("초안 목록을 불러오는 중입니다.");try{await refresh();$("studio").hidden=false;}finally{ready();}
}
async function feed(){
 const id=new URLSearchParams(location.search).get("id");
 const items=await call("feed",{id});
 show(items.length?"":id?"공개된 글을 찾을 수 없습니다.":"새 발행글이 없습니다.");
 for(const i of items){
  const a=document.createElement("a"),p=document.createElement("p");
  a.href="/issues.html?id="+encodeURIComponent(i.id);a.textContent=i.title;
  p.style.whiteSpace="pre-wrap";p.textContent=i.body||i.published.slice(0,10);
  $("issues").append(a,p);
 }
}

async function init(){
if(mode==="feed")return feed();
if(mode==="stats"){const u=await safe();if(!u){go("/login.html");return;}const load=async()=>{const restore=pending($("stats-refresh"),"새로고침 중"),done=loading("회원 통계를 불러오는 중입니다.");$("stats-kpi").textContent="";$("stats-groups").textContent="";$("stats-monthly").textContent="";try{const r=await client.rpc("member_statistics");check(r);renderStats(r.data);$("stats-panel").hidden=false;show("관리자 인증 완료");}catch{$("stats-panel").hidden=true;show("관리자 권한이 없거나 인증이 만료되었습니다.");}finally{restore();done();}};$("stats-refresh").addEventListener("click",load);await load();if(!$("stats-panel").hidden)await editor();return;}
if(mode==="invite"){
 const params=new URLSearchParams(location.search);
 const fragment=new URLSearchParams(location.hash.slice(1));
 const hash=params.get("token_hash");
 const access=fragment.get("access_token"),refresh=fragment.get("refresh_token");
 history.replaceState(null,"",location.pathname);
 const legacy=fragment.get("type")==="invite" && access && refresh;
 if(!hash&&!legacy){show("초대 링크를 다시 열거나 비밀번호 재설정을 이용해 주세요.");return;}
 show("본인이 요청한 초대인지 확인한 뒤 계속해 주세요.");
 const approve=$("accept-invite");
 approve.hidden=false;
 approve.onclick=async()=>{
  approve.disabled=true;
  try{
   if(await safe()){show("기존 계정에서 로그아웃한 뒤 초대 링크를 다시 열어 주세요.");return;}
   if(!hash){
    const verified=await client.auth.getUser(access);
    check(verified);
    if(!verified.data.user?.invited_at)throw Error("Not invited");
   }
   const r=hash?await client.auth.verifyOtp({token_hash:hash,type:"invite"}):
    await client.auth.setSession({access_token:access,refresh_token:refresh});
   check(r);
   if(!r.data.session||!r.data.user?.email)throw Error("Invalid invite");
   approve.hidden=true;
   show(r.data.user.email+" 계정이 본인의 이메일일 때만 비밀번호를 설정해 주세요.");
   setEnabled("invite-form",true);
   bind("invite-form",async(d,f)=>{
    const u=await safe();
    if(u?.id!==r.data.user.id)throw Error("Session changed");
    check(await client.auth.updateUser({password:pw(d)}));f.reset();go("/mypage.html");
   });
  }catch{show("초대가 만료되었거나 확인되지 않았습니다. 새 초대를 요청해 주세요.");}
 };
 return;
}
if(mode==="login"){
 if(sessionStorage.getItem("ddlelab-password-updated")==="1"){
  sessionStorage.removeItem("ddlelab-password-updated");
  history.replaceState(null,"",location.pathname);
  await client.auth.signOut({scope:"local"});
  show("비밀번호가 변경됐습니다. 새 비밀번호로 로그인해 주세요.");
 }
 if(await safe()){go(afterAuth);return;}setEnabled("login-form",true);bind("login-form",async d=>{check(await client.auth.signInWithPassword({email:String(d.get("email")),password:String(d.get("password"))}));go(afterAuth);});}
if(mode==="register"){
 const form=$("register-form");
 setEnabled("register-form",true);
 form.addEventListener("change",sync);
 sync();
 bind("register-form",async(d,f)=>{
  if(!d.has("age")||!d.has("privacy")||!d.has("overseas"))throw Error("consent");
  const agreed=d.has("profile_agreed");
  const profile={};
  if(agreed){
   for(const key of ["gender","gender_other","age_group","occupation","occupation_other","job_function","job_function_other","affiliation","affiliation_other","interests_other"]){
    profile[key]=String(d.get(key)||"").trim();
   }
   profile.interests=d.getAll("interests");
  }
  const result=await client.auth.signUp({email:String(d.get("email")).trim(),password:pw(d),options:{
   emailRedirectTo:location.origin+"/login.html"+(nextParam?"?next="+encodeURIComponent(nextParam):""),
   data:{signup_privacy_version:"2026-12-18",signup_privacy_agreed:true,signup_overseas_agreed:true,signup_age_confirmed:true}
  }});
  check(result);
  const id=result.data.user?.id;
  let saved=false;
  if(id&&result.data.user.identities?.length){
   try{
    const payload={p_profile:profile,p_age_confirmed:true,p_privacy:true,p_profile_agreed:agreed,p_newsletter:d.has("newsletter")};
    localStorage.setItem("ddlelab-signup-profile",JSON.stringify({id,expiresAt:Date.now()+24*60*60*1000,payload}));
    saved=true;
   }catch{}
  }
  f.reset();
  sync();
  show(saved?"가입을 신청한 브라우저에서 인증 메일 링크를 열어 주세요.":"가입을 신청한 브라우저에서 인증 메일 링크를 열어 주세요. 선택 정보는 로그인 후 마이페이지에서도 등록할 수 있습니다.");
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
if(mode==="profile"){const u=await safe();if(!u){go("/login.html");return;}const [a,b,c]=await Promise.all(["member_profiles","member_consents","member_roles"].map(t=>client.from(t).select("*").eq("user_id",u.id).maybeSingle()));check(a);check(b);check(c);$("member-email").textContent=u.email||"";$("member-role").textContent=c.data?.role==="admin"?"관리자":"일반 회원";$("member-admin-link").hidden=c.data?.role!=="admin";const f=$("profile-form");for(const [k,v] of Object.entries(a.data||{})){const el=f.elements.namedItem(k);if(k==="interests"){for(const cb of f.querySelectorAll('[name="interests"]'))cb.checked=(v||[]).includes(cb.value);}else if(el&&typeof v==="string")el.value=v;}f.elements.age.checked=!!b.data?.age_14_or_over;f.elements.privacy.checked=!!b.data?.privacy_agreed;f.elements.profile_agreed.checked=!!b.data?.profile_agreed;f.elements.newsletter.checked=!!b.data?.newsletter_agreed;$("profile-panel").hidden=false;setEnabled("profile-form",true);f.addEventListener("change",sync);sync();if(c.data?.role!=="admin"){
 $("withdraw-form").hidden=false;
 setEnabled("withdraw-form",true);
 bind("withdraw-form",async(d,f)=>{
  if(d.get("confirm")!=="회원 탈퇴"||!confirm("회원 정보와 구독 내역을 삭제합니다. 계속하시겠어요?"))return;
  try{
   const result=await call("withdraw",{password:d.get("password"),confirm:d.get("confirm")});
   if(result.removed){await client.auth.signOut({scope:"local"});go("/login.html");}
  }finally{f.reset();}
 });
}
$("logout").disabled=false;$("logout").addEventListener("click",async()=>{const restore=pending($("logout"),"로그아웃 중");try{check(await client.auth.signOut());go("/login.html");}catch{show("로그아웃에 실패했습니다.");}finally{restore();}});bind("profile-form",async d=>{const p={};for(const k of ["gender","gender_other","age_group","occupation","occupation_other","job_function","job_function_other","affiliation","affiliation_other","interests_other"])p[k]=String(d.get(k)||"");p.interests=d.getAll("interests");check(await client.rpc("save_member_profile",{p_profile:p,p_age_confirmed:d.has("age"),p_privacy:d.has("privacy"),p_profile_agreed:d.has("profile_agreed"),p_newsletter:d.has("newsletter")}));if(!d.has("profile_agreed"))for(const el of $("optional-profile").querySelectorAll("input,select")){if(el.type==="checkbox")el.checked=false;else el.value="";}sync();show("회원 정보가 저장되었습니다.");});}
}
client.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"&&["profile","stats"].includes(mode)){document.body.textContent="";go("/login.html");return;}});
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
const initialized=loading("인증 상태를 확인하고 있습니다.");init().catch(()=>show("회원 정보를 불러오지 못했습니다.")).finally(initialized);
})();
