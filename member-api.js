// Deploy as Supabase Edge Function member-api. No keys in the browser.
import {createClient} from "npm:@supabase/supabase-js@2.49.4";
const env = name => Deno.env.get(name);
const origin = "https://ddlelab.com";
const headers = {
 "Access-Control-Allow-Origin":origin,
 "Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info",
 "Access-Control-Allow-Methods":"OPTIONS, POST",
 "Cache-Control":"no-store"
};
const reply=(body,status=200)=>Response.json(body,{headers,status});
function client(key){
 return createClient(env("SUPABASE_URL"),env(key),{auth:{persistSession:false,autoRefreshToken:false}});
}
async function rpc(db,name,args){
 const {data,error}=await db.rpc("ddlelab_"+name,args);
 if(error) throw Error("RPC failed");
 return data;
}
async function drain(db){
 const key=env("BREVO_API_KEY"),sender=env("MAGAZINE_SENDER");
 if(!key || !sender || env("MAIL_ENABLED")!=="yes") throw Error("Mail disabled");
 for(let n=0;n<5;n++){
  const job=await rpc(db,"dispatch",{op:"claim"});
  if(!job) break;
  if(!job.issue) continue;
  let op="unknown";
  try {
   const response=await fetch("https://api.brevo.com/v3/smtp/email",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(4500),
    headers:{"api-key":key,"Content-Type":"application/json"},
    body:JSON.stringify({sender:{name:"뜰랩",email:sender},to:[{email:job.email}],
     subject:"[뜰랩] "+job.title.replace(/[\r\n]/g," "),
     textContent:job.title+"\n"+origin+"/issues.html?id="+job.issue+"\n\n수신 동의 철회 및 구독 관리 "+origin+"/mypage.html"})
   });
   if(response.status===201) op="sent";
  }catch{}
  await rpc(db,"dispatch",{op,target:job.issue,recipient:job.member});
  if(op!=="sent") break;
 }
}
const PUBLICATION_BUCKET="ddlelab-publications";
const fileTypes={
 pdf:"application/pdf",
 csv:"text/csv",
 tsv:"text/tab-separated-values",
 json:"application/json",
 xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
};
function youtubeId(value){
 try{
  const url=new URL(value);
  if(url.protocol!=="https:"||url.username||url.password||url.port)return null;
  const path=url.pathname.split("/").filter(Boolean);
  let id=null;
  if(url.hostname==="youtu.be"&&path.length===1)id=path[0];
  else if(["www.youtube.com","youtube.com","m.youtube.com"].includes(url.hostname)){
   if(url.pathname==="/watch")id=url.searchParams.get("v");
   else if(["shorts","live","embed"].includes(path[0])&&path.length===2)id=path[1];
  }
  return /^[a-zA-Z0-9_-]{11}$/.test(id||"")?id:null;
 }catch{return null;}
}
async function uploadPublicationFile(db,section,payload){
 const name=typeof payload.filename==="string"?payload.filename.trim():"";
 const ext=name.toLowerCase().split(".").pop();
 const allowed=section==="reports"?["pdf"]:["csv","tsv","xlsx","json"];
 if(!name||name.length>120||/[\\/\x00-\x1f]/.test(name)||!allowed.includes(ext)||
    typeof payload.file!=="string"||payload.file.length>6990510)
  return {error:reply({error:"지원하는 형식으로 5MB 이하 파일을 첨부해 주세요."},400)};
 let bytes;
 try{bytes=Uint8Array.from(atob(payload.file),c=>c.charCodeAt(0));}catch{return {error:reply({error:"파일을 읽지 못했습니다."},400)};}
 if(!bytes.length||bytes.length>5242880)return {error:reply({error:"5MB 이하의 비어 있지 않은 파일을 첨부해 주세요."},400)};
 if(ext==="pdf"&&String.fromCharCode(...bytes.slice(0,5))!=="%PDF-")return {error:reply({error:"PDF 형식이 올바르지 않습니다."},400)};
 if(ext==="xlsx"&&!(bytes[0]===80&&bytes[1]===75&&bytes[2]===3&&bytes[3]===4))return {error:reply({error:"엑셀 파일 형식이 올바르지 않습니다."},400)};
 if(["csv","tsv","json"].includes(ext)&&bytes.includes(0))return {error:reply({error:"텍스트로 저장한 데이터 파일을 첨부해 주세요."},400)};
 if(ext==="json"){
  try{JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}catch{return {error:reply({error:"유효한 UTF-8 JSON 파일을 첨부해 주세요."},400)};}
 }
 const file_path=crypto.randomUUID()+"."+ext;
 const uploaded=await db.storage.from(PUBLICATION_BUCKET).upload(file_path,bytes,{contentType:fileTypes[ext],upsert:false});
 if(uploaded.error)return {error:reply({error:"파일을 저장하지 못했습니다."},503)};
 return {file_path,filename:name};
}
async function publishContent(db,user,sid,payload){
 const {section}=payload;
 const title=typeof payload.title==="string"?payload.title.trim():"";
 const body=typeof payload.body==="string"?payload.body.trim():"";
 if(!["magazine","reports","datasets","courses"].includes(section)||!title||title.length>160||!body||body.length>20000)
  return reply({error:"제목과 내용을 확인해 주세요."},400);
 const entry={section,title,body};
 if(section==="courses"){
  entry.video_id=youtubeId(payload.youtube);
  if(!entry.video_id)return reply({error:"유튜브 영상 링크를 입력해 주세요."},400);
 }
 if(section==="reports"||section==="datasets"){
  const file=await uploadPublicationFile(db,section,payload);
  if(file.error)return file.error;
  entry.file_path=file.file_path;
  entry.filename=file.filename;
 }
 try{return reply(await rpc(db,"write_publication",{actor:user.id,sid,entry}),201);}
 catch(e){
  if(entry.file_path)await db.storage.from(PUBLICATION_BUCKET).remove([entry.file_path]);
  return reply({error:"게시물을 등록하지 못했습니다."},400);
 }
}
function publicationTarget(payload){
 const section=["reports","datasets","courses"].includes(payload.section)?payload.section:null;
 const id=typeof payload.id==="string"&&/^[0-9a-f-]{36}$/i.test(payload.id)?payload.id.toLowerCase():null;
 return {section,id};
}
async function publicationUpdate(db,user,sid,payload){
 const {section,id}=publicationTarget(payload);
 const title=typeof payload.title==="string"?payload.title.trim():"";
 const body=typeof payload.body==="string"?payload.body.trim():"";
 if(!section||!id||!title||title.length>160||!body||body.length>20000)
  return reply({error:"제목과 내용을 확인해 주세요."},400);
 const entry={id,section,title,body};
 if(section==="courses"){
  entry.video_id=youtubeId(payload.youtube);
  if(!entry.video_id)return reply({error:"유튜브 영상 링크를 입력해 주세요."},400);
 }
 if(section==="reports"||section==="datasets"){
  const hasFile=(payload.file!==undefined&&payload.file!==null&&payload.file!=="")||
   (payload.filename!==undefined&&payload.filename!==null&&payload.filename!=="");
  if(hasFile){
   let previous=null;
   try{
    const items=await rpc(db,"list_publications",{section_name:section});
    previous=Array.isArray(items)?items.find(item=>item&&item.id===id):null;
   }catch{return reply({error:"게시물을 확인하지 못했습니다."},503);}
   const file=await uploadPublicationFile(db,section,payload);
   if(file.error)return file.error;
   entry.file_path=file.file_path;
   entry.filename=file.filename;
   let saved;
   try{saved=await rpc(db,"update_publication",{actor:user.id,sid,entry});}
   catch{
    await db.storage.from(PUBLICATION_BUCKET).remove([file.file_path]);
    return reply({error:"게시물을 수정하지 못했습니다. 이미 삭제되었거나 찾을 수 없습니다."},400);
   }
   if(previous&&previous.file_path&&previous.file_path!==file.file_path)
    await db.storage.from(PUBLICATION_BUCKET).remove([previous.file_path]);
   return reply(saved);
  }
 }
 try{return reply(await rpc(db,"update_publication",{actor:user.id,sid,entry}));}
 catch{return reply({error:"게시물을 수정하지 못했습니다. 이미 삭제되었거나 찾을 수 없습니다."},400);}
}
async function publicationDelete(db,user,sid,payload){
 const {section,id}=publicationTarget(payload);
 if(!section||!id)return reply({error:"삭제할 게시물을 확인해 주세요."},400);
 let item;
 try{item=await rpc(db,"delete_publication",{actor:user.id,sid,target:id,section_name:section});}
 catch{return reply({error:"게시물을 찾지 못했거나 이미 삭제되었습니다."},404);}
 if(item&&item.file_path)await db.storage.from(PUBLICATION_BUCKET).remove([item.file_path]);
 return reply(item);
}

Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(req.method!=="POST")return reply({},403);
 try{
  const db=client("SUPABASE_SERVICE_ROLE_KEY");
  const {op,payload={}}=await req.json();
  if(env("MEMBER_ENABLED")!=="yes" && !["list","read","save","discard","publish_web","retract_web","feed","page_copy","save_page_copy","withdraw","publication_list","publication_access","publication_write","publication_update","publication_delete"].includes(op))return reply({},403);
  if(op==="drain"){
   const ticket=req.headers.get("x-worker");
   if(!ticket || !/^[0-9a-f-]{36}$/.test(ticket) ||
      (await rpc(db,"take_ticket",{candidate:ticket}))!==true)return reply({},403);
   await drain(db);
   return reply({});
  }
  if(req.headers.get("origin")!==origin)return reply({},403);
  if(op==="feed")return reply(await rpc(db,"feed",{target:payload.id||null}));
  if(op==="publication_list"){
   if(!["reports","datasets","courses"].includes(payload.section))return reply({},400);
   return reply(await rpc(db,"list_publications",{section_name:payload.section}));
  }
  if(op==="page_copy"){
   if(!Array.isArray(payload.paths)||payload.paths.length>100||payload.paths.some(path=>typeof path!=="string"||path.length>200))return reply({},400);
   const result=await rpc(db,"get_page_copy",{paths:payload.paths});
   return reply(result);
  }
  const token=req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if(!token)return reply({},401);
  const {data:{user},error}=await db.auth.getUser(token);
  if(error || !user?.email_confirmed_at)return reply({},401);
  if(op==="withdraw"){
   if(!payload.password || payload.confirm!=="회원 탈퇴")return reply({},400);
   const auth=client("SUPABASE_ANON_KEY").auth;
   const fresh=await auth.signInWithPassword({email:user.email,password:payload.password});
   if(fresh.error || fresh.data.user?.id!==user.id)return reply({},403);
   const {data:role,error:e}=await db.from("member_roles").select("role").eq("user_id",user.id).maybeSingle();
   if(e || role?.role==="admin"){await auth.signOut({scope:"local"});return reply({},403);}
   const removed=await db.auth.admin.deleteUser(user.id);
   if(removed.error){await auth.signOut({scope:"local"});return reply({},409);}
   return reply({removed:true});
  }
  const sid=JSON.parse(atob(token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))).session_id;
  if(["publication_access","publication_write","publication_update","publication_delete"].includes(op)){
   if(await rpc(db,"publication_admin",{actor:user.id,sid})!==true)return reply({},403);
   if(op==="publication_access")return reply({allowed:true});
   if(op==="publication_write")return publishContent(db,user,sid,payload);
   if(op==="publication_update")return publicationUpdate(db,user,sid,payload);
   return publicationDelete(db,user,sid,payload);
  }
  if(op==="save_page_copy"){
   const {data,error}=await db.rpc("ddlelab_save_page_copy",{
    actor:user.id,sid,target:payload.path,expected:payload.revision,edits:payload.changes,new_title:payload.title
   });
   if(error)return reply({},error.code==="40001"?409:error.code==="42501"?403:400);
   return reply(data);
  }
  const item=await rpc(db,"editor",{actor:user.id,sid,op,payload});
  if(op==="publish" && env("MAIL_ENABLED")==="yes")EdgeRuntime.waitUntil(drain(db));
  return reply(item);
 }catch{return reply({},400);}
});

