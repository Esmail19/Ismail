export default {
 async fetch(request, env) {
  const origin=request.headers.get("Origin")||"";
  const allowedOrigin=env.APP_ORIGIN||"*";
  const corsOrigin=allowedOrigin==="*" ? "*" : (origin===allowedOrigin ? origin : allowedOrigin);
  const cors={
   "Access-Control-Allow-Origin":corsOrigin,
   "Access-Control-Allow-Methods":"GET, PUT, OPTIONS",
   "Access-Control-Allow-Headers":"Authorization, Content-Type",
   "Access-Control-Max-Age":"86400",
   "Vary":"Origin"
  };
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  const url=new URL(request.url);
  if(url.pathname==="/health" && request.method==="GET")return json({ok:true,service:"ismail-atelier-api"},200,cors);
  if(url.pathname!=="/sync")return json({error:"Not found"},404,cors);
  if(!env.SYNC_TOKEN)return json({error:"SYNC_TOKEN secret is not configured"},500,cors);
  const authorization=request.headers.get("Authorization")||"";
  if(authorization!=="Bearer "+env.SYNC_TOKEN)return json({error:"Unauthorized"},401,cors);
  if(!env.ATELIER_DB)return json({error:"ATELIER_DB D1 binding is not configured"},500,cors);
  try{
   if(request.method==="GET"){
    const row=await env.ATELIER_DB.prepare("SELECT payload, updated_at FROM atelier_state WHERE id = ?").bind("main").first();
    if(!row)return json({data:null,updatedAt:null},200,cors);
    return json({data:JSON.parse(row.payload),updatedAt:row.updated_at},200,cors);
   }
   if(request.method==="PUT"){
    const body=await request.json();
    if(!body||!body.data||typeof body.data!=="object"||Array.isArray(body.data))return json({error:"Invalid data payload"},400,cors);
    const payload=JSON.stringify(body.data);
    if(payload.length>10_000_000)return json({error:"Payload too large (limit 10 MB)"},413,cors);
    const updatedAt=new Date().toISOString();
    await env.ATELIER_DB.prepare("INSERT INTO atelier_state (id,payload,updated_at) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload, updated_at=excluded.updated_at").bind("main",payload,updatedAt).run();
    return json({ok:true,updatedAt},200,cors);
   }
   return json({error:"Method not allowed"},405,cors);
  }catch(error){return json({error:"Database operation failed: "+String(error&&error.message||error)},500,cors)}
 }
};
function json(value,status,headers={}){return new Response(JSON.stringify(value),{status,headers:{...headers,"Content-Type":"application/json; charset=utf-8"}})}
