(async()=>{
 const status=document.getElementById("member-status"),root=document.getElementById("issues");
 status.dataset.loading="true";
 try{
  const id=new URLSearchParams(location.search).get("id");
  if(id&&!/^[0-9a-f-]{36}$/i.test(id)){status.textContent="올바른 글 주소를 확인해 주세요.";return;}
  const response=await fetch("https://oovqaagiuezixwkvjdxe.supabase.co/functions/v1/member-api",{
   method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op:"feed",payload:{id}}),cache:"no-store"
  });
  if(!response.ok)throw Error();
  const items=await response.json();
  status.textContent=items.length?"":id?"공개된 글을 찾을 수 없습니다.":"아직 발행한 글이 없습니다. 기존 인사이트를 둘러보세요.";
  for(const i of items){
   const heading=document.createElement("h2"),title=document.createElement("a"),date=document.createElement("p");
   title.href="/issues.html?id="+encodeURIComponent(i.id);
   title.textContent=i.title;
   date.textContent=new Date(i.published).toLocaleDateString("ko-KR",{timeZone:"Asia/Seoul"});
   heading.append(title);root.append(heading,date);
   if(id){
    document.title=i.title+" | 뜰랩 매거진";
    const body=document.createElement("p");
    body.style.whiteSpace="pre-wrap";body.textContent=i.body;root.append(body);
   }
  }
 }catch{status.textContent="글을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";}
 finally{delete status.dataset.loading;}
})();
