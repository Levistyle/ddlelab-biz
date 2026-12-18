(async()=>{
 "use strict";
 const write=document.querySelector(".publication-write"),panel=document.querySelector(".publication-panel");
 const list=document.querySelector(".publication-list");
 if(!write||!panel||!list)return;
 const section=write.dataset.section;
 const endpoint="https://oovqaagiuezixwkvjdxe.supabase.co";
 const note=list.querySelector(".publication-list-status"),grid=list.querySelector(".da-grid");
 const form=panel.querySelector("form"),status=panel.querySelector("[role=status]");
 const submit=form.querySelector('button[type=submit]'),cancel=form.querySelector("[data-cancel]");
 const element=(tag,value,className)=>{
  const node=document.createElement(tag);
  if(value)node.textContent=value;
  if(className)node.className=className;
  return node;
 };
 async function request(op,payload={},token){
  const headers={"Content-Type":"application/json"};
  if(token)headers.Authorization="Bearer "+token;
  const response=await fetch(endpoint+"/functions/v1/member-api",{method:"POST",headers,body:JSON.stringify({op,payload})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(data.error||(response.status===401||response.status===403?"관리자 로그인을 다시 확인해 주세요.":"요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요."));
  return data;
 }
 function render(items){
  const children=[];
  for(const item of items){
   const card=element("article",null,"da-card"),link=element("a",null,"btn btn-primary");
   if(section==="magazine"){
    link.textContent="글 읽기";
    link.href="/issues.html?id="+encodeURIComponent(item.id);
   }else if(section==="courses"){
    if(!/^[A-Za-z0-9_-]{11}$/.test(item.video_id||""))continue;
    link.href="https://www.youtube.com/watch?v="+item.video_id;
    link.textContent="유튜브에서 보기";link.target="_blank";link.rel="noopener";
   }else{
    if(!/^[0-9a-f-]{36}\.(pdf|csv|xlsx|tsv|json)$/.test(item.file_path||""))continue;
    const url=endpoint+"/storage/v1/object/public/ddlelab-publications/"+item.file_path;
    link.href=section==="reports"?url:url+"?download="+encodeURIComponent(item.filename);
    link.textContent=section==="reports"?"PDF 열기":"데이터 내려받기";
    if(section==="reports"){link.target="_blank";link.rel="noopener";}
   }
   card.append(element("h3",item.title),element("p",item.body),link);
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
    note.textContent="새로 등록된 글을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.";
    list.hidden=false;
   }
  }
 }
 void reload();
 let auth;
 try{
  if(!sessionStorage.getItem("sb-oovqaagiuezixwkvjdxe-auth-token"))return;
  if(!window.supabase){
   await new Promise((resolve,reject)=>{
    const script=element("script");
    script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js";
    script.onload=resolve;script.onerror=reject;document.head.append(script);
   });
  }
  const publishableKey="sb_publishable_pVDklE3wpf-nvpQJ1ysYEQ_u24RxbnU";
  auth=window.supabase.createClient(endpoint,publishableKey,{auth:{
   storage:sessionStorage,persistSession:true,detectSessionInUrl:false
  }}).auth;
  const {data,error}=await auth.getSession();
  if(error||!data.session||!(await request("publication_access",{},data.session.access_token)).allowed)return;
 }catch{return;}
 write.hidden=false;
 write.onclick=()=>{
  panel.hidden=false;write.setAttribute("aria-expanded","true");
  panel.scrollIntoView({block:"start"});form.elements.title.focus();
 };
 cancel.onclick=()=>{
  panel.hidden=true;write.setAttribute("aria-expanded","false");write.focus();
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
  const payload={section,title:String(data.get("title")||"").trim(),body:String(data.get("body")||"").trim()};
  if(!payload.title||!payload.body){status.textContent="제목과 내용을 입력해 주세요.";return;}
  if(section==="courses")payload.youtube=String(data.get("youtube")||"").trim();
  const file=data.get("file");
  if((section==="reports"||section==="datasets")&&(!file?.size||file.size>5*1024*1024)){
   status.textContent="비어 있지 않은 5MB 이하 파일을 첨부해 주세요.";return;
  }
  submit.disabled=cancel.disabled=true;status.textContent="등록 중입니다…";
  try{
   if(section==="reports"||section==="datasets"){
    payload.filename=file.name;payload.file=await readFile(file);
   }
   const {data:sessionData,error}=await auth.getSession();
   if(error||!sessionData.session)throw Error("관리자 로그인을 다시 확인해 주세요.");
   await request("publication_write",payload,sessionData.session.access_token);
   form.reset();status.textContent="등록했습니다. 아래 목록에서 확인할 수 있습니다.";
   await reload();
  }catch(error){status.textContent=error.message||"등록하지 못했습니다.";}
  finally{submit.disabled=cancel.disabled=false;}
 };
})();
