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
 const heading=document.getElementById("publication-title");
 const headingText=heading?heading.textContent:"",submitText=submit.textContent;
 const fileInput=form.querySelector('input[name="file"]');
 const element=(tag,value,className)=>{
  const node=document.createElement(tag);
  if(value)node.textContent=value;
  if(className)node.className=className;
  return node;
 };
 const hint=element("small","파일을 바꾸지 않으려면 비워 두세요. 새 파일을 고르면 기존 파일이 교체됩니다.","publication-edit-hint");
 hint.hidden=true;
 if(fileInput){
  const fileNote=fileInput.closest("label")?.nextElementSibling;
  if(fileNote&&fileNote.tagName==="SMALL")fileNote.after(hint);
  else form.insertBefore(hint,submit.closest(".da-actions")||status);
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
 function render(items){
  const children=[];
  for(const item of items){
   const card=element("article",null,"da-card"),actions=element("div",null,"da-actions"),link=element("a",null,"btn btn-primary");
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
   actions.append(link);
   if(admin&&section!=="magazine"){
    const edit=element("button","수정","btn btn-outline btn-sm publication-edit");
    edit.type="button";
    edit.onclick=()=>startEdit(item);
    const remove=element("button","삭제","btn btn-outline btn-sm publication-delete");
    remove.type="button";
    remove.onclick=()=>removeItem(item,remove);
    actions.append(edit,remove);
   }
   card.append(element("h3",item.title),element("p",item.body),actions);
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
  panel.hidden=true;write.setAttribute("aria-expanded","false");write.focus();
 }
 function startEdit(item){
  if(!auth)return;
  form.reset();
  setMode(item);
  openPanel();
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
   await reload();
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
   await reload();
   note.textContent="삭제했습니다.";
   list.hidden=false;
  }catch(error){
   note.textContent=errorMessage(error,"삭제");
   list.hidden=false;
  }finally{deleting=false;if(button)button.disabled=false;}
 }
})();
