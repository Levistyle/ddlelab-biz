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
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(req.method!=="POST")return reply({},403);
 try{
  const db=client("SUPABASE_SERVICE_ROLE_KEY");
  const {op,payload={}}=await req.json();
  if(env("MEMBER_ENABLED")!=="yes" && !["list","read","save","discard","publish_web","retract_web","feed"].includes(op))return reply({},403);
  if(op==="drain"){
   const ticket=req.headers.get("x-worker");
   if(!ticket || !/^[0-9a-f-]{36}$/.test(ticket) ||
      (await rpc(db,"take_ticket",{candidate:ticket}))!==true)return reply({},403);
   await drain(db);
   return reply({});
  }
  if(req.headers.get("origin")!==origin)return reply({},403);
  if(op==="feed")return reply(await rpc(db,"feed",{target:payload.id||null}));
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
  const item=await rpc(db,"editor",{actor:user.id,sid,op,payload});
  if(op==="publish" && env("MAIL_ENABLED")==="yes")EdgeRuntime.waitUntil(drain(db));
  return reply(item);
 }catch{return reply({},400);}
});
