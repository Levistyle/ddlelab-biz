(async()=>{
"use strict";
const path=location.pathname;
const search=new URLSearchParams(location.search);
const menuPaths=["/free-reports.html","/data-library.html","/online-courses.html","/solutions.html","/education.html","/consulting.html","/contact.html","/store.html"];
const menuPage=menuPaths.includes(path);
const magazinePage=path==="/magazine.html";
const listPage=magazinePage||path==="/issues.html"&&!search.has("id");
const issueId=path==="/issues.html"?search.get("id"):null;
const about=path==="/about.html";
const articlePath=/^\/(magazine|guides|reports)\/[a-z0-9-]+\.html$/;
const staticPage=about||articlePath.test(path)&&!!document.querySelector("#article");
const heroPage=magazinePage||menuPage;
if(!listPage&&!issueId&&!staticPage&&!menuPage)return;
const url="https://oovqaagiuezixwkvjdxe.supabase.co";
const key="sb_publishable_pVDklE3wpf-nvpQJ1ysYEQ_u24RxbnU";
const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
function button(label,primary=false){
 const control=el("button",label);
 control.type="button";
 control.className=primary?"btn btn-primary":"btn";
 return control;
}
async function api(op,payload={},access){
 const headers={"Content-Type":"application/json"};
 if(access)headers.Authorization="Bearer "+access;
 const response=await fetch(url+"/functions/v1/member-api",{method:"POST",headers,body:JSON.stringify({op,payload}),cache:"no-store"});
 if(!response.ok)throw Object.assign(new Error("저장 요청을 처리하지 못했습니다."),{status:response.status});
 return response.json();
}
/* 로그인 세션은 localStorage에 둔다. 예전 sessionStorage 세션이 있으면 한 번 옮겨 온다. */
const authTokenKey="sb-oovqaagiuezixwkvjdxe-auth-token";
const authStorage={
 getItem(k){try{const v=localStorage.getItem(k);if(v!=null)return v;const legacy=sessionStorage.getItem(k);if(legacy!=null){localStorage.setItem(k,legacy);sessionStorage.removeItem(k);return legacy;}return null;}catch{try{return sessionStorage.getItem(k);}catch{return null;}}},
 setItem(k,v){try{localStorage.setItem(k,v);}catch{try{sessionStorage.setItem(k,v);}catch{}}try{sessionStorage.removeItem(k);}catch{}},
 removeItem(k){try{localStorage.removeItem(k);}catch{}try{sessionStorage.removeItem(k);}catch{}}
};
async function editorClient(){
 try{
  if(!authStorage.getItem(authTokenKey))return null;
  if(!window.supabase){
   await new Promise((resolve,reject)=>{
    const script=el("script");
    script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js";
    script.onload=resolve;script.onerror=reject;document.head.append(script);
   });
  }
  const client=window.supabase.createClient(url,key,{auth:{flowType:"pkce",storage:authStorage,persistSession:true,detectSessionInUrl:false}});
  const allowed=await client.rpc("member_statistics");
  return allowed.error?null:client;
 }catch{return null;}
}
async function saveWith(client,op,payload){
 const {data,error}=await client.auth.getSession();
 if(error||!data.session)throw Object.assign(new Error(),{status:401});
 return api(op,payload,data.session.access_token);
}
function failure(error){
 if(error.status===409)return "다른 곳에서 먼저 저장했습니다. 수정 내용을 복사해 둔 뒤 페이지를 새로고침해 주세요.";
 if(error.status===401||error.status===403)return "관리자 로그인을 다시 확인한 뒤 시도해 주세요.";
 return "저장하지 못했습니다. 입력량과 연결 상태를 확인한 뒤 다시 시도해 주세요.";
}
function makeBar(title){
 const bar=el("div");bar.className="content-tools";
 const action=button(title,true),cancel=button("취소"),status=el("span");
 cancel.hidden=true;cancel.className+=" content-cancel";
 status.setAttribute("role","status");bar.append(action,cancel,status);
 return {bar,action,cancel,status};
}
function editLink(href){
 const link=el("a","수정");
 link.className="btn content-edit-link";
 link.href=href+(href.includes("?")?"&":"?")+"edit=1";
 return link;
}
function startFromLink(action){
 if(new URLSearchParams(location.search).get("edit")!=="1")return;
 action.click();action.scrollIntoView({block:"center"});
 const clean=new URL(location.href);clean.searchParams.delete("edit");
 history.replaceState(null,"",clean);
}
const admin=editorClient();
if(magazinePage){
 const cards=Array.from(document.querySelectorAll(".mag-card,.mag-feature"));
 const links=cards.map(card=>[card,card.querySelector("h2 a,h3 a")]).filter(([,link])=>link&&articlePath.test(link.pathname));
 try{
  const texts=await api("page_copy",{paths:[...new Set(links.map(([,link])=>link.pathname))]});
  for(const [,link] of links){
   const title=texts[link.pathname]?.title;
   if(title){const badge=link.querySelector(".mag-series-inline");link.textContent="";if(badge)link.append(badge," ");link.append(title);}
  }
 }catch{}
 if(await admin)for(const [card,link] of links)(card.querySelector(".mag-card-foot,.mag-feature-body")||card).append(editLink(link.pathname));
}else if(listPage){
 if(await admin){
  const root=document.querySelector("#issues");
  const addLinks=()=>{
   for(const heading of root.querySelectorAll("h2")){
    const link=heading.querySelector("a");
    if(!heading.querySelector(".content-edit-link")&&link)heading.append(" ",editLink(link.pathname+link.search));
   }
  };
  new MutationObserver(addLinks).observe(root,{childList:true,subtree:true});addLinks();
 }
 return;
}

if(issueId){
 const client=await admin;
 if(!client||!/^[0-9a-f-]{36}$/i.test(issueId))return;
 let item;
 try{item=await saveWith(client,"read",{id:issueId});}catch{return;}
 if(!item.published)return;
 const {bar,action,cancel,status}=makeBar("이 글 수정");
 const root=document.querySelector("#issues");
 root.before(bar);
 let form=null;
 action.onclick=()=>{
  if(form)return;
  form=el("form");form.className="content-edit-form";
  const title=el("input"),body=el("textarea"),titleLabel=el("label","제목"),bodyLabel=el("label","본문");
  title.value=item.title;title.maxLength=160;title.required=true;
  body.value=item.body;body.rows=14;body.maxLength=50000;body.required=true;
  titleLabel.append(title);bodyLabel.append(body);
  const save=button("변경사항 저장",true);save.type="submit";
  form.append(titleLabel,bodyLabel,save);bar.after(form);
  cancel.hidden=false;action.disabled=true;title.focus();
  cancel.onclick=()=>{form.remove();form=null;cancel.hidden=true;action.disabled=false;action.focus();};
  form.onsubmit=async event=>{
   event.preventDefault();save.disabled=cancel.disabled=true;status.textContent="저장 중…";
   try{
    await saveWith(client,"save",{id:item.id,revision:item.revision,title:title.value,body:body.value});
    location.reload();
   }catch(error){status.textContent=failure(error);save.disabled=cancel.disabled=false;}
  };
 };
 startFromLink(action);
 return;
}

const main=document.querySelector("main");
if(!main)return;
const titleNode=main.querySelector("h1");
const blocks=about?main.querySelectorAll("h1,h2,h3,p,li"):heroPage?main.querySelectorAll(".section-intro h1,.section-intro .sol-hero-lead,.mag-hero h1,.mag-hero .mag-lead,.mp-hero h1,.mp-hero > .wrap > p:not(.da-label),.page-hero h1,.page-hero .lead"):main.querySelectorAll(".page-hero h1,.page-hero .lead,#article h2,#article h3,#article h4,#article p,#article li,#article blockquote,#article th,#article td,#article figcaption");
const fields=[];
const visited=new Set();
for(const block of blocks){
 const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode;
  if(visited.has(node)||!node.data.trim()||node.parentElement.closest("script,style,pre,code,button,textarea"))continue;
  visited.add(node);
  let original=node.data;
  if(heroPage){
   original=original.replace(/\s+/g," ").trim();
   if(!original)continue;
   node.data=original;
  }
  fields.push({node,original,block,span:null});
 }
}
let documentCopy=null;
try{
 documentCopy=(await api("page_copy",{paths:[path]}))[path]||{revision:0,changes:{}};
 for(const [index,value] of Object.entries(documentCopy.changes)){
  const field=fields[index];
  if(field&&field.original===value.from)field.node.data=value.to;
 }
 if(documentCopy.title&&!heroPage)document.title=documentCopy.title+" | 뜰랩";
}catch{}
const client=await admin;
if(!client||!documentCopy||!fields.length)return;
const editLabel=about?"소개 수정":heroPage?"안내 문구 수정":"이 글 수정";
const {bar,action,cancel,status}=makeBar(editLabel);
main.before(bar);
let editing=false;
const initial=()=>fields.forEach(field=>{
 if(field.span){field.span.replaceWith(field.node);field.span=null;}
});
action.onclick=async()=>{
 if(!editing){
  const first=fields.find(field=>field.block===titleNode)||fields[0];
  for(const field of fields){
   const span=el("span",field.node.data);span.className="content-fragment";
   span.setAttribute("contenteditable","plaintext-only");
   if(span.contentEditable!=="plaintext-only")span.contentEditable="true";
   span.addEventListener("paste",event=>{
    event.preventDefault();
    document.execCommand("insertText",false,event.clipboardData.getData("text/plain"));
   });
   span.addEventListener("drop",event=>event.preventDefault());
   field.changed=false;
   span.addEventListener("input",()=>{field.changed=true;});
   field.span=span;field.node.replaceWith(span);
  }
  action.textContent="변경사항 저장";cancel.hidden=false;editing=true;
  status.textContent="강조된 문구를 눌러 수정한 뒤 저장하세요.";
  first.span.focus();
  return;
 }
 const changes={...documentCopy.changes};
 fields.forEach((field,index)=>{
  const previous=changes[index];
  if(!field.changed||previous&&previous.from!==field.original)return;
  const value=field.span.innerText;
  if(value===field.original)delete changes[index];
  else changes[index]={from:field.original,to:value};
 });
 const title=titleNode?.innerText.replace(/\s+/g," ").trim()||"";
 if(!title){status.textContent="제목을 입력해 주세요.";return;}
 action.disabled=cancel.disabled=true;status.textContent="저장 중…";
 try{
  documentCopy=await saveWith(client,"save_page_copy",{path,revision:documentCopy.revision,changes,title});
  fields.forEach((field,index)=>{
   if(changes[index]?.from===field.original)field.node.data=changes[index].to;
   else field.node.data=field.original;
  });
  initial();editing=false;cancel.hidden=true;action.textContent=editLabel;
  if(!heroPage)document.title=title+" | 뜰랩";status.textContent="저장했습니다.";
 }catch(error){status.textContent=failure(error);}
 finally{action.disabled=cancel.disabled=false;}
};
cancel.onclick=()=>{
 initial();editing=false;cancel.hidden=true;action.textContent=editLabel;status.textContent="변경을 취소했습니다.";action.focus();
};
startFromLink(action);
})().catch(()=>{});
