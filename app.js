
"use strict";
const DB="IsmailAtelierLocal",STORE="main";let db,data,page="home",storageReady=false;
const $=x=>document.getElementById(x),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const today=()=>{let d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const fmt=n=>new Intl.NumberFormat("ar-EG",{maximumFractionDigits:2}).format(+n||0)+" ج.م";
const dt=s=>s?new Date(s+"T12:00:00").toLocaleDateString("ar-EG"):"—";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fresh=()=>({version:4,settings:{name:"Ismail",phone:"",address:"",openingCash:0,openingBank:0,invoiceTerms:"يرجى الالتزام بمواعيد الاستلام والإرجاع والمحافظة على الفستان."},dresses:[],clients:[],bookings:[],payments:[],expenses:[],extraIncome:[],audit:[]});
function migrate(x){let d={...fresh(),...(x||{})};for(let k of ["dresses","clients","bookings","payments","expenses","extraIncome","audit","contactTemplates"])if(!Array.isArray(d[k]))d[k]=[];d.settings={...fresh().settings,...(d.settings||{})};d.dresses=d.dresses.map(x=>({...x,images:Array.isArray(x.images)?x.images:(x.image?[x.image]:[]),fabric:Number(x.fabric)||0,buy:Number(x.buy)||0,rent:Number(x.rent)||0,workmanship:Math.max(0,(Number(x.buy)||0)-(Number(x.fabric)||0))}));d.bookings=d.bookings.map(b=>({...b,paymentStatus:b.paymentStatus||"",returnCheck:b.returnCheck||"",extraCharges:Array.isArray(b.extraCharges)?b.extraCharges:[]}));let seq=Math.max(0,Number.isSafeInteger(Number(d.bookingSequence))?Number(d.bookingSequence):0);for(const b of d.bookings){let m=/^H(\d+)$/.exec(String(b.number||""));if(m)seq=Math.max(seq,Number(m[1]));}let missing=d.bookings.filter(b=>!/^H\d+$/.test(String(b.number||""))).sort((a,b)=>String(a.createdAt||"").localeCompare(String(b.createdAt||""))||String(a.id||"").localeCompare(String(b.id||"")));for(const b of missing){seq++;b.number="H"+String(seq).padStart(3,"0");}d.bookingSequence=seq;d.version=4;return d}
function openDB(){return new Promise((res,rej)=>{let r=indexedDB.open(DB,4);r.onupgradeneeded=()=>{let x=r.result;if(!x.objectStoreNames.contains(STORE))x.createObjectStore(STORE)};r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();res(r.result)};r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error("قاعدة البيانات مفتوحة في تبويب آخر"))})}
function getDB(){return new Promise((res,rej)=>{let r=db.transaction(STORE).objectStore(STORE).get("data");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function save(){if(!db||!storageReady)throw new Error("التخزين المحلي غير جاهز؛ لم يتم حفظ التعديل");return new Promise((res,rej)=>{let t;try{t=db.transaction(STORE,"readwrite",{durability:"strict"})}catch(_){t=db.transaction(STORE,"readwrite")}t.objectStore(STORE).put(data,"data");t.oncomplete=()=>{res(true);if(!window.__atelierSuppressCloudSync)queueCloudSync()};t.onerror=()=>rej(t.error||new Error("فشل الحفظ"));t.onabort=()=>rej(t.error||new Error("تم إلغاء الحفظ"))})}
function log(action,kind,id){data.audit.unshift({action,kind,id,at:new Date().toISOString()});}
async function start(){try{db=await openDB();try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(_){}let x=await getDB();if(x){data=migrate(x);storageReady=true;await save()}else{let legacy=null;for(const k of ["ismail_local_backup","ismail_atelier_v2","ismail_atelier_v3"]){try{let raw=localStorage.getItem(k);if(raw){legacy=JSON.parse(raw);if(legacy)break}}catch(_){}}data=migrate(legacy);storageReady=true;await save();if(legacy){for(const k of ["ismail_local_backup","ismail_atelier_v2","ismail_atelier_v3"]){try{localStorage.removeItem(k)}catch(_){}}}}if("serviceWorker" in navigator && location.protocol.startsWith("http")){navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(reg=>reg.update()).catch(()=>{})}}catch(e){storageReady=false;data=migrate(null);alert("تعذر فتح قاعدة البيانات المحلية. لم يتم تفعيل وضع حفظ وهمي؛ لا تدخل بيانات قبل حل مشكلة التخزين. حدّث الصفحة أو افتحها من Safari عبر HTTPS.")}$("brand").textContent=data.settings.name||"Ismail";render()}
function modal(s){$("dialog").innerHTML='<button type="button" class="modal-x alt" aria-label="إغلاق" onclick="closeModal()">×</button>'+s;$("modal").classList.add("show")}function closeModal(){ $("modal").classList.remove("show")}document.addEventListener("keydown",e=>{if(e.key==="Escape" && $("modal").classList.contains("show"))closeModal()});
$("modal").addEventListener("click",e=>{if(e.target===$("modal"))closeModal()});
$("nav").onclick=e=>{let b=e.target.closest("[data-p]");if(b){page=b.dataset.p;render()}};
function header(t){return `<div class="row" style="justify-content:space-between"><h2>${t}</h2><input class="search" style="max-width:240px" placeholder="بحث..." oninput="searchAll(this.value)"></div>`}
function render(){document.querySelectorAll("[data-p]").forEach(b=>b.classList.toggle("on",b.dataset.p===(page==="calendar"?"bookings":page)));let f={home, dresses,bookings,calendar,clients,money,extra:extraIncomePage,reports,settings,contactWhatsapp}[page];$("app").innerHTML=f()}
function totalPaid(b){return data.payments.filter(p=>p.bookingId===b.id&&(p.type==="دفعة"||p.type==="استرداد")).reduce((sum,p)=>sum+(p.type==="استرداد"?-1:1)*(+p.amount||0),0)}
function insuranceReceived(b){return data.payments.filter(p=>p.bookingId===b.id&&p.type==="استلام تأمين").reduce((s,p)=>s+(+p.amount||0),0)}
function insuranceRefunded(b){return data.payments.filter(p=>p.bookingId===b.id&&p.type==="رد تأمين").reduce((s,p)=>s+(+p.amount||0),0)}
function insuranceBalance(b){return Math.max(0,insuranceReceived(b)-insuranceRefunded(b))}
async function recordInsuranceReceipt(id){let b=data.bookings.find(x=>x.id===id);if(!b)return;let amount=Math.max(0,(+b.security||0)-insuranceReceived(b));if(amount<=0){alert("التأمين مسجل بالكامل بالفعل");return}if(!confirm("تسجيل استلام تأمين بقيمة "+fmt(amount)+"؟"))return;data.payments.unshift({id:uid(),bookingId:id,amount,type:"استلام تأمين",method:"نقدي",date:today(),note:"تسجيل تأمين سابق"});log("استلام تأمين","حجز",id);await save();bookingView(id)}
function remaining(b){return (+b.rent||0)+(Array.isArray(b.extraCharges)?b.extraCharges.reduce((s,x)=>s+(+x.amount||0),0):0)-totalPaid(b)}
let smartAlertTab="prep";
function setSmartAlertTab(tab){smartAlertTab=tab;page="home";render()}
function home(){
let bs=data.bookings.filter(b=>b.status!=="ملغي"),t=today();
const tomorrow=()=>{let d=new Date();d.setDate(d.getDate()+1);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")},tm=tomorrow();
const groups={prep:[],delivery:[],outside:[],balance:[],latePrep:[],lateDelivery:[],lateReturn:[]};
const isReturned=b=>["تم الإرجاع","مكتمل"].includes(b.status);
const daysLate=date=>Math.max(1,Math.floor((new Date(t+"T00:00:00")-new Date(date+"T00:00:00"))/86400000));
for(const b of bs){
 const due=Math.max(0,remaining(b)),returned=isReturned(b),delivered=!!b.deliveredAt||b.status==="تم التسليم للعميلة"||returned;
 const prepDate=String(b.prep||"").slice(0,10),deliveryDate=String(b.delivery||"").slice(0,10),returnDate=String(b.returnDate||"").slice(0,10);
 if(prepDate===tm&&!b.prepDone&&!delivered)groups.prep.push({b,title:"تجهيز الأتيليه غدًا",detail:"موعد تجهيز الفستان غدًا",level:"مهم",icon:"🟡"});
 if(deliveryDate===t&&!b.deliveredAt&&!delivered)groups.delivery.push({b,title:"موعد التسليم اليوم",detail:"موعد تسليم الفستان للعميلة اليوم",level:"عاجل",icon:"🔴"});
 if(delivered&&!returned)groups.outside.push({b,title:"الفستان خارج الأتيليه — متأجر",detail:"الفستان مسجل أنه خارج الأتيليه. يختفي التنبيه عند تسجيل الإرجاع.",level:"مهم",icon:"🚪"});
 if(due>0)groups.balance.push({b,title:"باقي فلوس",detail:"المبلغ المتبقي: "+fmt(due),level:"مهم",icon:"💰"});
 if(prepDate&&prepDate<t&&!b.prepDone&&!delivered)groups.latePrep.push({b,title:"تجهيز متأخر عن موعده",detail:"ميعاد التجهيز عدى من "+daysLate(prepDate)+" يوم ولسه ما اتسجلش إنه تم.",level:"عاجل",icon:"🔴"});
 if(deliveryDate&&deliveryDate<t&&!delivered&&!returned)groups.lateDelivery.push({b,title:"استلام العميلة متأخر عن موعده",detail:"ميعاد التسليم للعميلة عدى من "+daysLate(deliveryDate)+" يوم ولسه ما اتسجلش التسليم.",level:"عاجل",icon:"🔴"});
 if(returnDate&&returnDate<t&&delivered&&!returned)groups.lateReturn.push({b,title:"إرجاع الفستان متأخر عن موعده",detail:"ميعاد رجوع الفستان عدى من "+daysLate(returnDate)+" يوم والفستان لسه برّه.",level:"عاجل",icon:"🔴"});
}
const tabs=[["prep","🟡 تجهيز بكرة"],["delivery","🔴 تسليم اليوم"],["latePrep","⏰ تجهيز متأخر"],["lateDelivery","⏰ تسليم متأخر"],["lateReturn","🔴 إرجاع متأخر"],["outside","🚪 خارج الأتيليه"],["balance","💰 باقي فلوس"]];
const counts=Object.fromEntries(tabs.map(([k])=>[k,groups[k].length]));
let tabHtml=tabs.map(([k,label])=>`<button class="${smartAlertTab===k?"":"alt"}" style="border-radius:20px;white-space:nowrap" onclick="setSmartAlertTab('${k}')">${label} <span class="pill">${counts[k]}</span></button>`).join("");
let alertHtml=groups[smartAlertTab].map(a=>{let b=a.b,d=data.dresses.find(x=>x.id===b.dressId),img=b.dressImage||d?.image||(d?.images||[])[0]||"";return `<div class="alert smart-alert" style="border-right:4px solid ${a.level==="عاجل"?"#a33d43":"#c5a46d"};display:flex;gap:10px;align-items:center" onclick="bookingView('${b.id}')">${img?`<img src="${img}" alt="${esc(b.dressName||"صورة الفستان")}" style="width:76px;height:96px;object-fit:cover;border-radius:7px;flex-shrink:0">`:`<div class="dress-no-photo" style="width:76px;height:96px;display:grid;place-items:center;flex-shrink:0">لا توجد صورة</div>`}<div style="min-width:0"><b>${a.icon} ${esc(a.title)} — ${esc(b.number||"")}</b><div>${esc(b.client)} — ${esc(b.dressName||d?.name||"الفستان")} (${esc(b.dressCode||d?.code||"")})</div><small>${esc(a.detail)}</small><div><small>التجهيز: ${esc(dt(b.prep))} | التسليم: ${esc(dt(b.delivery))} | الرجوع: ${esc(dt(b.returnDate))}</small></div><div><small>الإيجار: ${fmt(b.rent)} | المتبقي: ${fmt(remaining(b))}</small></div></div></div>`}).join("");
let received=data.payments.filter(p=>p.type!=="استرداد"&&p.type!=="رد تأمين").reduce((s,p)=>s+(+p.amount||0),0)+(data.extraIncome||[]).reduce((s,x)=>s+(+x.received||0),0),spent=data.expenses.reduce((s,e)=>s+(+e.amount||0),0);
return header("الرئيسية")+`<div class="grid">${stat("عدد الفساتين",data.dresses.filter(d=>!d.archived).length)}${stat("الحجوزات النشطة",bs.length)}${stat("المقبوضات",fmt(received))}${stat("المصروفات",fmt(spent))}${stat("المتبقي",fmt(bs.reduce((s,b)=>s+Math.max(0,remaining(b)),0)))}${stat("صافي الحركة",fmt(received-spent))}</div><section class="panel"><h3>التنبيهات الذكية <span class="pill">تنبيه واحد مع تبويبات تفاعلية</span></h3><div class="row" style="gap:8px;flex-wrap:wrap">${tabHtml}</div>${alertHtml||'<div class="empty">لا توجد تنبيهات في التبويب ده حاليًا</div>'}</section><div class="row"><button onclick="dressForm()">إضافة فستان</button><button onclick="bookingForm()">حجز جديد</button><button onclick="clientForm()">إضافة عميلة</button></div>`}

function stat(a,b){let target=a.includes("فساتين")?"dresses":a.includes("حجوزات")||a.includes("المتبقي")||a.includes("مستحقات")?"bookings":a.includes("عميلات")?"clients":"money";return `<div class="card clickable" role="button" tabindex="0" onclick="page='${target}';render()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();page='${target}';render()}"><div class="muted">${a}</div><div class="num">${b}</div><div class="stat-hint">عرض التفاصيل ←</div></div>`}
function dressStatus(d){if(["صيانة","تحت التجهيز","غير متاح","في المغسلة","تلف"].includes(d.status))return d.status;let t=today(),b=data.bookings.find(b=>b.dressId===d.id&&b.status!=="ملغي"&&b.delivery<=t&&b.returnDate>=t&&b.status!=="مكتمل"&&b.status!=="تم الإرجاع");return b?"محجوز": "متاح"}
function dresses(){return header("الفساتين")+`<div class="row"><button onclick="dressForm()">إضافة فستان</button><button class="alt" onclick="print()">طباعة الجرد</button></div><div class="dress-list">${data.dresses.filter(d=>!d.archived).map(d=>`<article class="dress-card"><div class="dress-photo">${d.image?`<img src="${d.image}" alt="${esc(d.name)}">`:'<div class="dress-no-photo">لا توجد صورة</div>'}</div><div class="dress-info"><div class="dress-title"><h3>${esc(d.name||"فستان")}</h3><span class="dress-code">${esc(d.code)}</span></div><div class="dress-details"><div><small>المقاس</small><b>${esc(d.size||"—")}</b></div><div><small>اللون</small><b>${esc(d.color||"—")}</b></div><div><small>الإيجار</small><b>${fmt(d.rent)}</b></div><div><small>الحالة</small><b>${esc(dressStatus(d))}</b></div></div><div class="dress-actions"><button onclick="dressForm('${d.id}')">تعديل</button><button class="alt" onclick="dressView('${d.id}')">التفاصيل</button><button class="gold" onclick="bookingForm('','${d.id}')">حجز</button></div></div></article>`).join("")||'<div class="empty">لا توجد فساتين</div>'}</div>`}
function dressForm(id){let d=data.dresses.find(x=>x.id===id)||{id:"",code:"F-"+uid(),name:"",size:"",color:"",buy:0,rent:0,fabric:0,status:"متاح",notes:"",accessories:"",image:"",images:[]};modal(`<h3>${id?"تعديل فستان":"إضافة فستان"}</h3><form id="df" class="formgrid"><input type="hidden" name="id" value="${esc(d.id)}">${field("اسم الفستان","name",d.name,true)}${field("الكود الثابت","code",d.code,true)}${field("المقاس","size",d.size)}${field("اللون","color",d.color)}${field("إجمالي تكلفة الفستان (قماش + مصنعية)","buy",d.buy,"number")}${field("سعر الإيجار","rent",d.rent,"number")} ${field("سعر القماش","fabric",d.fabric,"number")}<div class="field"><label>المصنعية (تحسب تلقائياً)</label><input value="${fmt(Math.max(0,(+d.buy||0)-(+d.fabric||0)))}" disabled></div><div class="field"><label>الحالة</label><select name="status">${["متاح","في المغسلة","تحت التجهيز","صيانة","غير متاح"].map(s=>`<option ${d.status===s?"selected":""}>${s}</option>`)}</select></div><div class="field wide"><label>صورة الفستان</label><input type="file" name="image" accept="image/*" multiple><small class="muted">يفضل صورة صغيرة لتوفير مساحة الهاتف.</small></div><div class="field wide"><label>ملحقات الفستان</label><input name="accessories" type="text" value="${esc(d.accessories||"")}" placeholder="مثال: طرحة، شنطة، جوانتي"><small class="muted">اكتب الملحقات المصاحبة للفستان، وافصل بينها بفاصلة.</small></div><div class="field wide"><label>ملاحظات</label><textarea name="notes">${esc(d.notes)}</textarea></div><div class="wide row"><button>حفظ</button><button type="button" class="alt" onclick="closeModal()">إلغاء</button></div></form>`);$("df").onsubmit=async e=>{e.preventDefault();let f=e.target,v=new FormData(f),old=data.dresses.find(x=>x.id===d.id),img=old?.image||"";let prices=["buy","rent","fabric"].map(k=>Number(v.get(k)));if(prices.some(n=>!Number.isFinite(n)||n<0)){alert("تأكد من إدخال أسعار صحيحة وغير سالبة");return}let files=[...(f.image.files||[])],imgs=old?.images?.slice()||((old?.image||d.image)?[old?.image||d.image]:[]);if(files.length){try{for(const file of files){if(imgs.length>=5)break;imgs.push(await imageData(file))}}catch(err){alert(err.message||"تعذر تجهيز الصورة");return}}img=imgs[0]||img;let o={...d,id:d.id||uid(),images:imgs,image:img,workmanship:Math.max(0,(+v.get("buy")||0)-(+v.get("fabric")||0)),name:v.get("name").trim(),code:v.get("code").trim(),size:v.get("size"),color:v.get("color"),buy:+v.get("buy"),rent:+v.get("rent"),fabric:+v.get("fabric"),status:v.get("status"),notes:v.get("notes"),accessories:(v.get("accessories")||"").trim(),image:img};if(old)data.dresses[data.dresses.indexOf(old)]=o;else data.dresses.unshift(o);log("حفظ","فستان",o.id);await save();closeModal();render()}}
function field(label,name,value,required=false,type="text"){return `<div class="field"><label>${label}</label><input name="${name}" type="${type}" value="${esc(value)}" ${required?"required":""} ${type==="number"?'min="0" step="0.01"':""}></div>`}
function imageData(file){return new Promise((res,rej)=>{if(!file||!file.type||!file.type.startsWith("image/"))return rej(new Error("الملف المختار ليس صورة"));if(file.size>12*1024*1024)return rej(new Error("حجم الصورة أكبر من 12 ميجابايت؛ اختر صورة أصغر"));let r=new FileReader();r.onerror=()=>rej(new Error("تعذرت قراءة الصورة"));r.onload=()=>{let im=new Image();im.onload=()=>{try{let c=document.createElement("canvas"),s=Math.min(1,1200/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));let ctx=c.getContext("2d");if(!ctx)throw new Error("تعذر تجهيز الصورة");ctx.drawImage(im,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",.78))}catch(e){rej(e)}};im.onerror=()=>rej(new Error("صيغة الصورة غير مدعومة أو الصورة تالفة"));im.src=r.result};r.readAsDataURL(file)})}
function dressView(id){let d=data.dresses.find(x=>x.id===id),history=data.bookings.filter(b=>b.dressId===id);modal(`<h3>${esc(d.name)}</h3><div class="row">${(d.images?.length?d.images:[d.image]).filter(Boolean).map(src=>`<img src="${src}" style="width:110px;height:130px;object-fit:cover;border-radius:8px">`).join("")}</div><p>الكود: ${esc(d.code)}</p><p>المقاس: ${esc(d.size)} — اللون: ${esc(d.color)}</p><p>الإيجار: ${fmt(d.rent)}</p><p>سعر القماش: ${fmt(d.fabric)} — المصنعية: ${fmt(Math.max(0,(+d.buy||0)-(+d.fabric||0)))}</p><p>إجمالي تكلفة الفستان: ${fmt(d.buy)}</p>${String(d.accessories||"").trim()?`<p><b>ملحقات الفستان:</b> ${esc(d.accessories)}</p>`:""}<p>عدد مرات الحجز: ${history.length}</p><h4>سجل التأجير</h4>${history.map(b=>`<div class="alert">${esc(b.number)} — ${esc(b.client)} — ${dt(b.delivery)} — ${esc(b.status)}</div>`).join("")||"لا يوجد سجل تأجير بعد"}<p>${esc(d.notes)}</p><button onclick="closeModal();dressForm('${id}')">تعديل</button> <button class="alt" onclick="archiveDress('${id}')">أرشفة</button>`)}
async function archiveDress(id){if(!confirm("أرشفة الفستان؟ ستظل حجوزاته محفوظة."))return;let d=data.dresses.find(x=>x.id===id);d.archived=true;log("أرشفة","فستان",id);await save();closeModal();render()}
function bookings(){return header("الحجوزات")+`<div class="row"><button onclick="bookingForm()">حجز جديد</button><button class="alt" onclick="page='calendar';render()">تقويم الحجوزات</button></div><div>${data.bookings.map(b=>`<article class="booking-card"><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1;min-width:0"><h3>حجز ${esc(b.number)} — ${esc(b.client)}</h3></div>${(()=>{let d=data.dresses.find(x=>x.id===b.dressId);let src=d&&(d.images?.[0]||d.image);return src?`<img src="${src}" alt="صورة الفستان" style="width:88px;height:112px;object-fit:cover;border-radius:10px;flex:0 0 88px">`:""})()}</div><div class="booking-meta"><span>الفستان: ${esc(b.dressName||"—")}</span><span>الحالة: ${esc(b.status||"—")}</span><span>التسليم: ${dt(b.delivery)}</span><span>الإرجاع: ${dt(b.returnDate)}</span><span>الإيجار: ${fmt(b.rent)}</span><span>المتبقي: ${fmt(remaining(b))}</span></div><div class="booking-actions"><button type="button" onclick="bookingView('${b.id}')">فتح تفاصيل الحجز</button><button type="button" class="alt" onclick="bookingForm('${b.id}')">تعديل</button></div></article>`).join("")||'<div class="empty">لا توجد حجوزات حتى الآن</div>'}</div>`}
let calendarCursor=new Date(new Date().getFullYear(),new Date().getMonth(),1);
function shiftCalendarMonth(delta){calendarCursor=new Date(calendarCursor.getFullYear(),calendarCursor.getMonth()+delta,1);render()}
function calendar(){
 let y=calendarCursor.getFullYear(),m=calendarCursor.getMonth(),first=new Date(y,m,1),last=new Date(y,m+1,0),
     offset=(first.getDay()+6)%7,days=["الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت","الأحد"],
     monthTitle=first.toLocaleDateString("ar-EG",{month:"long",year:"numeric"}),events={};
 const add=(date,type,b)=>{if(!date)return;(events[date]||(events[date]=[])).push({type,b})};
 for(const b of data.bookings.filter(x=>x.status!=="ملغي")){
   add(b.prep,"تجهيز الأتيليه",b);add(b.delivery,"تسليم العميلة",b);add(b.returnDate,"إرجاع الفستان",b);
 }
 let cells="";
 for(let i=0;i<offset;i++)cells+='<div class="calendar-day empty"></div>';
 for(let day=1;day<=last.getDate();day++){
   let date=[y,String(m+1).padStart(2,"0"),String(day).padStart(2,"0")].join("-"),ev=events[date]||[];
   cells+=`<div class="calendar-day"><b class="calendar-date">${day}</b>${ev.map(e=>`<button class="calendar-event ${e.type==="تجهيز الأتيليه"?"prep":e.type==="تسليم العميلة"?"delivery":"return"}" onclick="bookingView('${e.b.id}')" title="${esc(e.b.number+" — "+e.b.client+" — "+e.type)}"><span>${e.type==="تجهيز الأتيليه"?"تجهيز":e.type==="تسليم العميلة"?"تسليم":"إرجاع"}</span> ${esc(e.b.number||"")}</button>`).join("")}</div>`;
 }
 let total=Object.values(events).flat().filter(e=>{let d=e.b;return [d.prep,d.delivery,d.returnDate].some(x=>x&&x.startsWith(`${y}-${String(m+1).padStart(2,"0")}-`))}).length;
 return header("تقويم الحجوزات")+`<div class="panel"><div class="row" style="justify-content:space-between;align-items:center"><button class="alt" onclick="shiftCalendarMonth(-1)">الشهر السابق</button><h3 style="margin:0">${monthTitle}</h3><button class="alt" onclick="shiftCalendarMonth(1)">الشهر التالي</button></div><div class="calendar-grid calendar-head">${days.map(d=>`<div>${d}</div>`).join("")}</div><div class="calendar-grid">${cells}</div><p class="muted">عدد المواعيد الظاهرة في الشهر: ${total}. اضغط على أي موعد لفتح الحجز.</p><div class="row"><span class="calendar-key prep-key">تجهيز الأتيليه</span><span class="calendar-key delivery-key">تسليم العميلة</span><span class="calendar-key return-key">إرجاع الفستان</span></div></div><div class="panel"><button class="alt" onclick="page='bookings';render()">العودة للحجوزات</button></div>`;
}
function fillBookingClient(id){let c=data.clients.find(x=>x.id===id);if(!c)return;let f=$("bf");f.elements.client.value=c.name||"";f.elements.phone.value=c.phone||""}
function bookingForm(id,presetDressId){let b=data.bookings.find(x=>x.id===id)||{id:"",number:"",client:"",phone:"",dressId:presetDressId||"",prep:"",delivery:"",returnDate:"",rent:0,security:0,status:"جديد",notes:""};if(!id&&presetDressId){let preset=data.dresses.find(x=>x.id===presetDressId);if(preset)b.rent=+preset.rent||0;}modal(`<h3>${id?"تعديل الحجز":"حجز جديد"}</h3><form id="bf" class="formgrid"><div class="field"><label>اختيار عميلة مسجلة</label><select name="clientId" onchange="fillBookingClient(this.value)"><option value="">عميلة جديدة / إدخال يدوي</option>${data.clients.map(c=>`<option value="${c.id}" ${c.phone&&c.phone===b.phone?"selected":""}>${esc(c.name)} — ${esc(c.phone)}</option>`).join("")}</select></div><div class="field"><label>اسم العميلة</label><input name="client" required value="${esc(b.client)}"></div>${field("رقم الهاتف","phone",b.phone)}<div class="field"><label>الفستان</label><select name="dressId" required><option value="">اختاري</option>${data.dresses.filter(d=>!d.archived).map(d=>`<option value="${d.id}" ${d.id===b.dressId?"selected":""}>${esc(d.code)} — ${esc(d.name)}</option>`).join("")}</select></div>${field("استلام الأتيليه للتجهيز","prep",b.prep,false,"date")}${field("تسليم للعميلة","delivery",b.delivery,true,"date")}${field("موعد الإرجاع","returnDate",b.returnDate,true,"date")}${field("سعر الإيجار المتفق عليه","rent",b.rent,false,"number")}${field("التأمين المسترد","security",b.security,false,"number")}${id?`<div class="field"><label>العربون المسجل عند إنشاء الحجز</label><input value="${fmt(b.deposit||0)}" disabled><small class="muted">لتعديل المبلغ بعد إنشاء الحجز استخدم تسجيل دفعة أو استرداد حتى تظل حركة الخزنة صحيحة.</small></div>`:field("العربون المدفوع الآن","deposit",b.deposit||0,false,"number")}<div class="field"><label>الحالة</label><select name="status">${["جديد","مؤكد","جاري التجهيز","تم التسليم للعميلة","تم الإرجاع","تحت الفحص","مكتمل","ملغي"].map(s=>`<option ${s===b.status?"selected":""}>${s}</option>`)}</select></div><div class="field wide"><label>ملاحظات</label><textarea name="notes">${esc(b.notes)}</textarea></div><div class="wide"><button>حفظ الحجز</button> <button type="button" class="alt" onclick="closeModal()">إلغاء</button></div></form>`);$("bf").onsubmit=async e=>{e.preventDefault();let v=new FormData(e.target),d=data.dresses.find(x=>x.id===v.get("dressId"));if(!d){alert("اختاري فستاناً صحيحاً");return}if(v.get("returnDate")<v.get("delivery")){alert("تاريخ الإرجاع لا يسبق التسليم");return}if(+v.get("rent")<0||+v.get("security")<0||(+v.get("deposit")||0)<0||(+v.get("deposit")||0)>+v.get("rent")){alert("القيم المالية لا يمكن أن تكون سالبة");return}let conflict=data.bookings.find(x=>x.id!==b.id&&x.dressId===d.id&&!["ملغي","تم الإرجاع","مكتمل"].includes(x.status)&&v.get("delivery")<=x.returnDate&&v.get("returnDate")>=x.delivery);if(["صيانة","في المغسلة","تلف","غير متاح"].includes(d.status)){alert("الفستان حالته الحالية لا تسمح بالحجز؛ راجع حالته أولاً");return}if(conflict){alert("الفستان محجوز في هذه الفترة");return}let isNewBooking=!b.id;if(isNewBooking){let maxNo=Math.max(0,Number(data.bookingSequence)||0,...data.bookings.map(x=>{let m=/^H(\d+)$/.exec(String(x.number||""));return m?Number(m[1]):0}));data.bookingSequence=maxNo+1;}let o={...b,id:b.id||uid(),number:isNewBooking?"H"+String(data.bookingSequence).padStart(3,"0"):b.number,clientId:v.get("clientId")||b.clientId||"",client:v.get("client"),phone:v.get("phone"),dressId:d.id,dressName:d.name,dressCode:d.code,dressImage:b.dressImage||d.image||"",dressAccessories:b.dressAccessories!==undefined?b.dressAccessories:(d.accessories||""),prep:v.get("prep"),delivery:v.get("delivery"),returnDate:v.get("returnDate"),rent:+v.get("rent"),security:+v.get("security"),deposit:id?(+b.deposit||0):(+v.get("deposit")||0),status:v.get("status"),deliveredAt:v.get("status")==="تم التسليم للعميلة"?(b.deliveredAt||new Date().toISOString()):b.deliveredAt||"",notes:v.get("notes"),createdAt:b.createdAt||new Date().toISOString()};let old=data.bookings.find(x=>x.id===b.id);if(old)data.bookings[data.bookings.indexOf(old)]=o;else{data.bookings.unshift(o);if(o.deposit>0)data.payments.unshift({id:uid(),bookingId:o.id,amount:o.deposit,type:"دفعة",method:"نقدي",date:today(),note:"عربون الحجز"});if(o.security>0)data.payments.unshift({id:uid(),bookingId:o.id,amount:o.security,type:"استلام تأمين",method:"نقدي",date:today(),note:"استلام تأمين الحجز"})}let customer=data.clients.find(c=>o.phone&&c.phone===o.phone);if(customer){customer.name=o.client}else data.clients.unshift({id:uid(),name:o.client,phone:o.phone,notes:""});log("حفظ","حجز",o.id);await save();closeModal();render()}}
function bookingView(id){let b=data.bookings.find(x=>x.id===id);if(!b)return;let prepared=!!b.prepDone,delivered=!!b.deliveredAt||b.status==="تم التسليم للعميلة"||["تم الإرجاع","مكتمل"].includes(b.status),returned=b.status==="تم الإرجاع"||b.status==="مكتمل";modal(`<h3>الحجز ${esc(b.number)}</h3><section class="panel"><h4>بيانات الحجز</h4><p>العميلة: ${esc(b.client)} — ${esc(b.phone)}</p><p>الفستان: ${esc(b.dressName)} (${esc(b.dressCode)})</p><p>تجهيز الأتيليه: ${dt(b.prep)} | التسليم للعميلة: ${dt(b.delivery)} | الإرجاع: ${dt(b.returnDate)}</p><p>الإيجار: ${fmt(b.rent)} | التأمين المحدد: ${fmt(b.security)} | المدفوع: ${fmt(totalPaid(b))} | المتبقي: ${fmt(remaining(b))}</p><p><b>حركة التأمين:</b> المستلم ${fmt(insuranceReceived(b))} | المردود ${fmt(insuranceRefunded(b))} | المتبقي للرد ${fmt(insuranceBalance(b))}</p><p>الحالة: ${esc(b.status)}</p>${b.cancelInfo?`<p><b>تفاصيل الإلغاء:</b> ${esc(b.cancelInfo.date)} — العربون: ${esc(b.cancelInfo.depositRefunded?"تم استرداده":"لم يتم استرداده")} — التأمين: ${esc(b.cancelInfo.securityRefunded?"تم استرداده":"لم يتم استرداده")}</p>`:""}<p>${esc(b.notes)}</p></section><section class="panel"><h4>متابعة مراحل الحجز</h4><div class="booking-actions">${b.status!=="ملغي"&&!prepared?`<button class="alt" onclick="markBookingStep('${id}','prep')">تم التجهيز</button>`:`<button class="alt" disabled>${prepared?"✓ تم التجهيز":"ملغي"}</button>`}${b.status!=="ملغي"&&!delivered?`<button onclick="markBookingStep('${id}','delivery')">تم التسليم للعميلة</button>`:`<button disabled>${delivered?"✓ تم التسليم للعميلة":"ملغي"}</button>`}${!returned&&b.status!=="ملغي"?`<button class="alt" onclick="returnCheckForm('${id}')">فحص الإرجاع ورد التأمين</button>`:`<button class="alt" disabled>✓ تم الإرجاع</button>`}</div><small class="muted">كل إجراء يُسجّل بشكل مستقل، وفحص الإرجاع الحالي هو المسؤول عن تسجيل رجوع الفستان وحركة رد التأمين.</small></section><div class="row">${b.status!=="ملغي"?`<button class="danger" onclick="cancelBookingForm('${id}')">إلغاء الحجز</button>`:""}<button class="alt" onclick="recordInsuranceReceipt('${id}')">تسجيل استلام التأمين</button><button onclick="closeModal();bookingForm('${id}')">تعديل البيانات</button><button onclick="closeModal();paymentForm('${id}')">تسجيل دفعة</button><button class="gold" onclick="invoice('${id}')">فاتورة</button><button class="alt" onclick="whatsAppBooking('${id}')">واتساب</button><button class="alt" onclick="whatsAppBalanceReminder('${id}')">تذكير بالمبلغ المتبقي</button><button class="alt" onclick="whatsAppLateReturnReminder('${id}')">تذكير بتأخير الإرجاع</button></div>`)}
async function markBookingStep(id,step){let b=data.bookings.find(x=>x.id===id);if(!b||b.status==="ملغي")return;if(step==="prep"){if(b.prepDone)return;b.prepDone=true;b.prepCompletedAt=today();log("تأكيد تجهيز الفستان","حجز",id)}else if(step==="delivery"){if(b.deliveredAt||b.status==="تم التسليم للعميلة")return;b.deliveredAt=today();b.status="تم التسليم للعميلة";log("تسليم الفستان للعميلة","حجز",id)}await save();bookingView(id);render()}
function cancelBookingForm(id){
 let b=data.bookings.find(x=>x.id===id);if(!b||b.status==="ملغي")return;
 let depositRefund=Math.min(Math.max(0,+b.deposit||0),Math.max(0,totalPaid(b)));
 let securityRefund=insuranceBalance(b);
 modal(`<h3>إلغاء الحجز ${esc(b.number)}</h3>
 <p>اختَر بشكل مستقل ما إذا كنت سترد العربون والتأمين للعميلة.</p>
 <div class="field"><label>العربون المدفوع (${fmt(depositRefund)})</label><select name="depositChoice" id="cancelDeposit"><option value="no">إلغاء بدون استرداد العربون</option><option value="yes">إلغاء مع استرداد العربون</option></select></div>
 <div class="field"><label>التأمين المستلم والمتبقي (${fmt(securityRefund)})</label><select name="securityChoice" id="cancelSecurity"><option value="no">إلغاء بدون استرداد التأمين</option><option value="yes">إلغاء مع استرداد التأمين</option></select></div>
 <p class="muted">أي مبلغ تختار استرداده سيُسجل كحركة استرداد ويُخصم من الخزنة. المبالغ غير المستردة ستظل ضمن رصيد الخزنة.</p>
 <div class="row"><button class="danger" onclick="confirmCancelBooking('${id}')">تأكيد إلغاء الحجز</button><button class="alt" onclick="closeModal()">رجوع</button></div>`);
}
async function confirmCancelBooking(id){
 let b=data.bookings.find(x=>x.id===id);if(!b||b.status==="ملغي")return;
 let depositChoice=$("cancelDeposit")?.value==="yes";
 let securityChoice=$("cancelSecurity")?.value==="yes";
 let depositAmount=Math.min(Math.max(0,+b.deposit||0),Math.max(0,totalPaid(b)));
 let securityAmount=insuranceBalance(b);
 if(depositChoice&&depositAmount>0)data.payments.unshift({id:uid(),bookingId:id,amount:depositAmount,type:"استرداد",method:"نقدي",date:today(),note:"استرداد العربون عند إلغاء الحجز"});
 if(securityChoice&&securityAmount>0)data.payments.unshift({id:uid(),bookingId:id,amount:securityAmount,type:"رد تأمين",method:"نقدي",date:today(),note:"استرداد التأمين عند إلغاء الحجز"});
 b.status="ملغي";
 b.cancelInfo={date:today(),depositRefunded:depositChoice&&depositAmount>0,depositRefundAmount:depositChoice?depositAmount:0,securityRefunded:securityChoice&&securityAmount>0,securityRefundAmount:securityChoice?securityAmount:0};
 log("إلغاء الحجز","حجز",id);
 await save();closeModal();render();
}
function normalizeEgyptMobile(value){
 const map={"٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9","۰":"0","۱":"1","۲":"2","۳":"3","۴":"4","۵":"5","۶":"6","۷":"7","۸":"8","۹":"9"};
 let raw=String(value||"").replace(/[٠-٩۰-۹]/g,ch=>map[ch]||ch);
 let n=raw.replace(/\D/g,"");
 if(n.startsWith("0020")) n=n.slice(4);
 else if(n.startsWith("20")) n=n.slice(2);
 if(n.startsWith("0")) n=n.slice(1);
 if(/^(10|11|12|15)\d{8}$/.test(n)) return "20"+n;
 return "";
}
function openBookingWhatsApp(b,msg){
 const n=normalizeEgyptMobile(b.phone);
 if(!b.phone){alert("أضيفي رقم هاتف العميلة أولاً");return}
 if(!n){alert("رقم الهاتف غير صحيح. أدخلي رقم موبايل مصري مكوّن من 11 رقمًا، مثل 01012345678.");return}
 const url=`https://wa.me/${n}?text=${encodeURIComponent(msg)}`;
 const win=window.open(url,"_blank","noopener,noreferrer");
 if(!win) location.href=url;
}function whatsAppBooking(id){let b=data.bookings.find(x=>x.id===id);if(!b)return;openBookingWhatsApp(b,`السلام عليكم\n${b.client}،\n\nبخصوص حجزك رقم ${b.number} في Ismail Atelier.`)}function whatsAppBalanceReminder(id){let b=data.bookings.find(x=>x.id===id);if(!b)return;let amount=Math.max(0,remaining(b));if(amount<=0){alert("لا يوجد مبلغ متبقٍ على هذا الحجز");return}openBookingWhatsApp(b,`السلام عليكم أستاذة ${b.client}،\nنذكركم بأن المبلغ المتبقي من حجزكم في Ismail Atelier هو ${fmt(amount)}.\nشكرًا لحضرتك 🌷`)}function whatsAppLateReturnReminder(id){let b=data.bookings.find(x=>x.id===id);if(!b)return;let closed=["تم الإرجاع","مكتمل","ملغي"].includes(b.status);if(!b.returnDate||b.returnDate>=today()||closed){alert("لا يوجد تأخير مسجل في إرجاع هذا الفستان");return}openBookingWhatsApp(b,`السلام عليكم أستاذة ${b.client}،\nنذكركم بأن موعد إرجاع الفستان رقم ${b.dressCode||""} الخاص بحجزكم رقم ${b.number} في Ismail Atelier قد انتهى.\nبرجاء التواصل معنا لتنسيق موعد الإرجاع.\nشكرًا لحضرتك.`)}
function returnCheckForm(id){let b=data.bookings.find(x=>x.id===id);let balance=insuranceBalance(b);modal(`<h3>فحص الفستان ورد التأمين</h3><p>التأمين المستلم: ${fmt(insuranceReceived(b))} — سبق رده: ${fmt(insuranceRefunded(b))} — المتبقي: ${fmt(balance)}</p><form id="rf"><div class="field"><label>حالة الفستان</label><select name="check"><option>سليم</option><option>في المغسلة</option><option>صيانة</option><option>تلف</option></select></div>${field("غرامة تأخير أو تلف (إن وجدت)","charge",0,false,"number")}${field("سبب المبلغ الإضافي","reason","")}<div class="field"><label>مبلغ التأمين المراد رده الآن</label><input name="refund" type="number" min="0" max="${balance}" step="0.01" value="${balance}" required><small class="muted">لا يمكن رد أكثر من التأمين المتبقي.</small></div><div class="field"><label>طريقة رد التأمين</label><select name="method"><option>نقدي</option><option>تحويل</option><option>بطاقة</option></select></div><div class="field"><label><input type="checkbox" name="skipRefund"> تأجيل رد التأمين الآن</label></div><button>حفظ الفحص والحركة المالية</button></form>`);$("rf").onsubmit=async e=>{e.preventDefault();let v=new FormData(e.target),d=data.dresses.find(x=>x.id===b.dressId),charge=Math.max(0,+v.get("charge")||0),refund=v.get("skipRefund")?0:Math.max(0,+v.get("refund")||0);if(refund>insuranceBalance(b)){alert("مبلغ الرد أكبر من التأمين المتبقي");return}if(charge>0){b.extraCharges=Array.isArray(b.extraCharges)?b.extraCharges:[];b.extraCharges.push({amount:charge,reason:v.get("reason")||"",date:today()})}b.returnCheck=v.get("check");b.status="تم الإرجاع";if(refund>0)data.payments.unshift({id:uid(),bookingId:id,amount:refund,type:"رد تأمين",method:v.get("method"),date:today(),note:"رد تأمين عند إرجاع الفستان"});if(d)d.status=b.returnCheck==="سليم"?"متاح":b.returnCheck;log(refund>0?"فحص إرجاع ورد تأمين":"فحص إرجاع","حجز",id);await save();closeModal();render()}}

// قسم مستقل للتواصل والتسويق عبر واتساب — لا يغيّر أدوات التذكير الموجودة.
let contactSelected=new Set();
function contactWhatsapp(){
 const q=window.contactSearch||"";
 const selected=[...contactSelected].filter(id=>data.clients.some(c=>c.id===id));
 const templates=Array.isArray(data.contactTemplates)?data.contactTemplates:[];
 const found=data.clients.filter(c=>(String(c.name||"")+" "+String(c.phone||"")).toLowerCase().includes(q.toLowerCase()));
 return header("التواصل والواتساب")+`
 <div class="panel">
  <div class="row" style="justify-content:space-between">
   <div><h3 style="margin:0">إدارة التواصل مع العميلات</h3><p class="muted">القسم مستقل عن أزرار واتساب والتذكيرات الحالية. اختر العميلات ثم جهّز رسالة.</p></div>
   <span class="pill">إجمالي العميلات: ${data.clients.length}</span>
  </div>
  <div class="formgrid">
   <div class="field"><label>بحث بالاسم أو رقم الهاتف</label><input id="contactSearch" value="${esc(q)}" placeholder="اكتب اسم العميلة أو الرقم..." oninput="window.contactSearch=this.value;render()"></div>
   <div class="field"><label>اختيار سريع</label><div class="row"><button class="alt" onclick="contactSelectVisible(true)">تحديد النتائج</button><button class="alt" onclick="contactSelectVisible(false)">إلغاء تحديد النتائج</button><button class="alt" onclick="contactSelected.clear();render()">إلغاء الكل</button></div></div>
  </div>
  <p><b>المحدد حاليًا: ${selected.length}</b></p>
  <div style="max-height:330px;overflow:auto">
   ${found.map(c=>`<label class="row" style="padding:10px;border-bottom:1px solid var(--line);justify-content:space-between">
    <span style="display:flex;align-items:center;gap:9px"><input type="checkbox" ${contactSelected.has(c.id)?"checked":""} onchange="contactToggle('${c.id}',this.checked)"><span><b>${esc(c.name||"عميلة بدون اسم")}</b><br><small class="muted">${esc(c.phone||"لا يوجد رقم")}</small></span></span>
    <button type="button" class="alt" onclick="contactOpenOne('${c.id}')">رسالة فردية</button>
   </label>`).join("")||'<div class="empty">لا توجد نتائج مطابقة.</div>'}
  </div>
 </div>
 <div class="panel">
  <h3>كتابة الرسالة أو العرض</h3>
  <div class="field"><label>قالب جاهز</label><select id="contactTemplate" onchange="contactUseTemplate(this.value)"><option value="">— اختر قالبًا —</option>${templates.map((t,i)=>`<option value="${i}">${esc(t.title)}</option>`).join("")}</select></div>
  <div class="field"><label>نص الرسالة</label><textarea id="contactMessage" rows="5" placeholder="اكتب رسالة العرض أو التواصل هنا..."></textarea></div>
  <div class="row"><button onclick="contactSaveTemplate()">حفظ كرسالة جاهزة</button><button class="gold" onclick="contactPrepareSelected()">تجهيز رسائل للمحدد (${selected.length})</button></div>
  <p class="muted">يفتح واتساب بزنس برسالة مُعبّأة لكل عميلة على حدة؛ اضغط إرسال داخل واتساب. الإرسال الجماعي التلقائي غير متاح من واجهة التطبيق العادية.</p>
  <div id="contactPrepared"></div>
 </div>
 <div class="panel"><h3>الرسائل الجاهزة</h3>${templates.map((t,i)=>`<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:8px"><span><b>${esc(t.title)}</b><br><small class="muted">${esc(t.message)}</small></span><button class="danger" onclick="contactDeleteTemplate(${i})">حذف</button></div>`).join("")||'<p class="muted">لا توجد قوالب محفوظة بعد.</p>'}</div>`;
}
function contactToggle(id,checked){if(checked)contactSelected.add(id);else contactSelected.delete(id);render()}
function contactSelectVisible(checked){const q=window.contactSearch||"";data.clients.filter(c=>(String(c.name||"")+" "+String(c.phone||"")).toLowerCase().includes(q.toLowerCase())).forEach(c=>checked?contactSelected.add(c.id):contactSelected.delete(c.id));render()}
function contactPhone(phone){
 let n=String(phone||"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/\D/g,"");
 if(n.startsWith("0020"))n=n.slice(4);else if(n.startsWith("20"))n=n.slice(2);
 if(n.startsWith("0"))n=n.slice(1);
 return /^(10|11|12|15)\d{8}$/.test(n)?"20"+n:"";
}
function contactOpenOne(id){
 const c=data.clients.find(x=>x.id===id);if(!c)return;
 const n=contactPhone(c.phone);if(!n){alert("رقم العميلة غير صالح. يلزم رقم موبايل مصري مثل 01012345678.");return}
 const msg=String($("contactMessage")?.value||"");
 const url="https://wa.me/"+n+"?text="+encodeURIComponent(msg);
 const win=window.open(url,"_blank","noopener,noreferrer");if(!win)location.href=url;
}
function contactPrepareSelected(){
 const ids=[...contactSelected].filter(id=>data.clients.some(c=>c.id===id));
 const msg=String($("contactMessage")?.value||"").trim();
 if(!ids.length){alert("حدد عميلة واحدة على الأقل أولًا.");return}
 if(!msg){alert("اكتب الرسالة أولًا.");return}
 const valid=ids.map(id=>data.clients.find(c=>c.id===id)).filter(c=>contactPhone(c.phone));
 const invalid=ids.length-valid.length;
 const box=$("contactPrepared");
 if(!valid.length){alert("لا توجد أرقام موبايل مصرية صالحة ضمن الاختيار.");return}
 box.innerHTML=`<h4>روابط الرسائل الجاهزة (${valid.length})</h4>${valid.map(c=>`<div class="row" style="justify-content:space-between;padding:7px;border-bottom:1px solid var(--line)"><span>${esc(c.name)} — ${esc(c.phone)}</span><button onclick="contactOpenOne('${c.id}')">فتح واتساب وإرسال</button></div>`).join("")}${invalid?`<p class="alert">تم تجاهل ${invalid} رقم غير صالح.</p>`:""}<p class="muted">افتح كل محادثة واضغط إرسال داخل واتساب بزنس.</p>`;
}
function contactUseTemplate(value){if(value==="")return;const t=data.contactTemplates[Number(value)];if(t&&$("contactMessage"))$("contactMessage").value=t.message}
async function contactSaveTemplate(){
 const title=prompt("اسم الرسالة الجاهزة:");if(!title||!title.trim())return;
 const message=String($("contactMessage")?.value||"").trim();if(!message){alert("اكتب نص الرسالة أولًا.");return}
 data.contactTemplates.unshift({id:uid(),title:title.trim(),message});await save();render();alert("تم حفظ الرسالة الجاهزة.");
}
async function contactDeleteTemplate(i){if(!confirm("حذف الرسالة الجاهزة؟"))return;data.contactTemplates.splice(i,1);await save();render()}
function clients(){return header("العميلات")+`<div class="row"><button onclick="clientForm()">＋ إضافة عميلة</button></div><div class="client-grid">${data.clients.map(c=>{let count=data.bookings.filter(b=>b.clientId===c.id||(c.phone&&b.phone===c.phone)).length;return `<article class="client-card"><h3>${esc(c.name||"عميلة بدون اسم")}</h3><div class="client-meta"><div>📞 ${esc(c.phone||"لا يوجد رقم هاتف")}</div><div>📝 ${esc(c.notes||"لا توجد ملاحظات")}</div></div><span class="client-count">عدد الحجوزات: ${count}</span><div class="client-actions"><button onclick="clientView('${c.id}')">فتح الملف</button><button class="alt" onclick="clientForm('${c.id}')">تعديل البيانات</button></div></article>`}).join("")||'<div class="panel empty">لا توجد عميلات مسجلات حتى الآن</div>'}</div>`}
function clientView(id){let c=data.clients.find(x=>x.id===id),bs=data.bookings.filter(b=>b.clientId===id||(c.phone&&b.phone===c.phone));modal(`<h3>${esc(c.name)}</h3><p>الهاتف: ${esc(c.phone||"—")}</p><p>ملاحظات: ${esc(c.notes||"—")}</p><h4>سجل الحجوزات</h4>${bs.map(b=>`<div class="alert">${esc(b.number)} — ${esc(b.dressName)} — ${dt(b.delivery)} — المتبقي ${fmt(remaining(b))}<button onclick="closeModal();bookingView('${b.id}')">فتح</button><button class="alt" onclick="whatsAppBalanceReminder('${b.id}')">تذكير بالمتبقي</button><button class="alt" onclick="whatsAppLateReturnReminder('${b.id}')">تذكير بتأخير الإرجاع</button></div>`).join("")||"لا توجد حجوزات"}<button onclick="closeModal();clientForm('${id}')">تعديل بيانات العميلة</button>`)}
function clientForm(id){let c=data.clients.find(x=>x.id===id)||{id:"",name:"",phone:"",notes:""};modal(`<h3>${id?"تعديل عميلة":"إضافة عميلة"}</h3><form id="cf">${field("اسم العميلة","name",c.name,true)}${field("رقم الهاتف","phone",c.phone)}<div class="field"><label>ملاحظات</label><textarea name="notes">${esc(c.notes||"")}</textarea></div><button>حفظ</button></form>`);$("cf").onsubmit=async e=>{e.preventDefault();let v=new FormData(e.target),o={...c,name:v.get("name"),phone:v.get("phone"),notes:v.get("notes")};if(c.id)data.clients[data.clients.findIndex(x=>x.id===c.id)]=o;else data.clients.unshift({...o,id:uid()});log("حفظ","عميلة",o.id);await save();closeModal();render()}}
function paymentForm(id){let b=data.bookings.find(x=>x.id===id);modal(`<h3>تسجيل حركة مالية</h3><p>المتبقي الحالي: ${fmt(remaining(b))}</p><form id="pf">${field("المبلغ","amount","",true,"number")}<div class="field"><label>نوع الحركة</label><select name="type"><option>دفعة</option><option>استرداد</option></select></div><div class="field"><label>طريقة الدفع</label><select name="method"><option>نقدي</option><option>تحويل</option><option>بطاقة</option></select></div>${field("التاريخ","date",today(),true,"date")}<button>حفظ الحركة</button></form>`);$("pf").onsubmit=async e=>{e.preventDefault();let v=new FormData(e.target),amount=+v.get("amount");if(amount<=0){alert("أدخل مبلغًا صحيحًا");return}if(v.get("type")==="استرداد"&&amount>Math.max(0,totalPaid(b))){alert("قيمة الاسترداد أكبر من صافي المبلغ المحصل من هذا الحجز");return}if(v.get("type")==="دفعة"&&amount>Math.max(0,remaining(b))){if(!confirm("المبلغ أكبر من المتبقي. هل تريد الاستمرار؟"))return}data.payments.unshift({id:uid(),bookingId:id,amount,type:v.get("type"),method:v.get("method"),date:v.get("date"),createdAt:new Date().toISOString()});log(v.get("type"),"حركة مالية",id);await save();closeModal();render()}}
function paymentFlow(method){return data.payments.filter(p=>p.method===method).reduce((s,p)=>s+(["استرداد","رد تأمين"].includes(p.type)?-1:1)*(+p.amount||0),0)+(data.extraIncome||[]).filter(x=>x.method===method).reduce((s,x)=>s+(+x.received||0),0)}
function expenseFlow(method){return data.expenses.filter(e=>e.method===method).reduce((s,e)=>s+(+e.amount||0),0)}

function accountStat(label,value){return `<div class="card clickable account-stat" role="button" tabindex="0" onclick="showAccountDetail('${label}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();showAccountDetail('${label}')}"><div class="muted">${label}</div><div class="num">${value}</div><div class="stat-hint">اضغط لعرض تفاصيل الحركة ←</div></div>`}
function showAccountDetail(label){
 if(label==="الدخل الإضافي"){showExtraIncomeDetail("all");return}
 let rows=[],heads=["التاريخ","البيان","رقم الحجز","المبلغ","الطريقة"];
 const payments=data.payments, expenses=data.expenses;
 if(label==="الدخل الإضافي") rows=(data.extraIncome||[]).map(x=>[dt(x.date),x.type+" — "+x.reason,x.client||"—",fmt(x.received),x.method||"—"]);
 else if(label==="إجمالي المقبوض") rows=[...payments.filter(p=>["دفعة","استلام تأمين"].includes(p.type)).map(p=>[dt(p.date),p.type,data.bookings.find(b=>b.id===p.bookingId)?.number||"—",fmt(p.amount),p.method||"—"]),...(data.extraIncome||[]).map(x=>[dt(x.date),"دخل إضافي: "+x.reason,"—",fmt(x.received),x.method||"—"])];
 else if(label==="إجمالي المسترد") rows=payments.filter(p=>["استرداد","رد تأمين"].includes(p.type)).map(p=>[dt(p.date),p.type,data.bookings.find(b=>b.id===p.bookingId)?.number||"—",fmt(p.amount),p.method||"—"]);
 else if(label==="تأمينات مستلمة") rows=payments.filter(p=>p.type==="استلام تأمين").map(p=>[dt(p.date),"استلام تأمين",data.bookings.find(b=>b.id===p.bookingId)?.number||"—",fmt(p.amount),p.method||"—"]);
 else if(label==="تأمينات محتفظ بها") rows=data.bookings.map(b=>({b,balance:insuranceBalance(b)})).filter(x=>x.balance>0).map(x=>["—","تأمين متبقٍ",x.b.number||"—",fmt(x.balance),"—"]);
 else if(label==="تأمينات مردودة") rows=payments.filter(p=>p.type==="رد تأمين").map(p=>[dt(p.date),"رد تأمين",data.bookings.find(b=>b.id===p.bookingId)?.number||"—",fmt(p.amount),p.method||"—"]);
 else if(label==="المصروفات") rows=expenses.map(x=>[dt(x.date),x.title+" ("+(x.category||"أخرى")+")","—",fmt(x.amount),x.method||"—"]);
 else if(label==="رصيد الخزنة"||label==="رصيد البنك"){
  let method=label==="رصيد الخزنة"?"نقدي":null;
  rows=payments.filter(p=>method?p.method===method:["تحويل","بطاقة"].includes(p.method)).map(p=>[dt(p.date),p.type,data.bookings.find(b=>b.id===p.bookingId)?.number||"—",( ["استرداد","رد تأمين"].includes(p.type)?"−":"+")+fmt(p.amount),p.method||"—"]);
  rows.push(...(data.extraIncome||[]).filter(x=>method?x.method===method:["تحويل","بطاقة"].includes(x.method)).map(x=>[dt(x.date),"دخل إضافي: "+x.reason,"—","+"+fmt(x.received),x.method||"—"]));
  rows.push(...expenses.filter(x=>method?x.method===method:["تحويل","بطاقة"].includes(x.method)).map(x=>[dt(x.date),"مصروف: "+x.title,"—","−"+fmt(x.amount),x.method||"—"]));
 }
 else if(label==="تكلفة القماش") rows=data.dresses.filter(d=>+d.fabric>0).map(d=>["—",d.name||"فستان",d.code||"—",fmt(d.fabric),"—"]);
 else if(label==="إجمالي تكلفة الفساتين") rows=data.dresses.filter(d=>+d.buy>0).map(d=>["—",d.name||"فستان",d.code||"—",fmt(d.buy),"—"]);
 else if(label==="مستحقات الحجوزات") rows=data.bookings.filter(b=>b.status!=="ملغي"&&remaining(b)>0).map(b=>[dt(b.delivery),b.client,b.number,fmt(remaining(b)),"—"]);
 let body=rows.length?`<div class="tablewrap"><table><tr>${heads.map(h=>`<th>${h}</th>`).join("")}</tr>${rows.map(r=>`<tr>${r.map(v=>`<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</table></div>`:`<div class="notice">لا توجد حركات مسجلة في هذا البند حالياً.</div>`;
 modal(`<h3>تفاصيل ${esc(label)}</h3><p class="muted">عدد الحركات: ${rows.length}</p>${body}<div class="row"><button class="alt" onclick="closeModal()">إغلاق</button></div>`);
}
function money(){let cash=(+data.settings.openingCash||0)+paymentFlow("نقدي")-expenseFlow("نقدي"),bank=(+data.settings.openingBank||0)+paymentFlow("تحويل")+paymentFlow("بطاقة")-expenseFlow("تحويل")-expenseFlow("بطاقة");let fabric=data.dresses.reduce((s,d)=>s+(+d.fabric||0),0),assets=data.dresses.reduce((s,d)=>s+(+d.buy||0),0),due=data.bookings.filter(b=>b.status!=="ملغي").reduce((s,b)=>s+Math.max(0,remaining(b)),0);return header("الحسابات والخزنة")+`<div class="row"><button onclick="expenseForm()">إضافة مصروف</button><button class="alt" onclick="page='reports';render()">التقارير والفلاتر</button><button class="alt" onclick="printHTML('<h2>ملخص الحسابات</h2>'+document.querySelector('.grid').innerHTML)">طباعة الملخص</button></div><div class="grid">${accountStat("إجمالي المقبوض",fmt((data.payments.filter(p=>["دفعة","استلام تأمين"].includes(p.type)).reduce((s,p)=>s+(+p.amount||0),0)+(data.extraIncome||[]).reduce((s,x)=>s+(+x.received||0),0))))}${accountStat("الدخل الإضافي",fmt((data.extraIncome||[]).reduce((s,x)=>s+(+x.received||0),0)))}${accountStat("إجمالي المسترد",fmt(data.payments.filter(p=>["استرداد","رد تأمين"].includes(p.type)).reduce((s,p)=>s+(+p.amount||0),0)))}${accountStat("تأمينات مستلمة",fmt(data.payments.filter(p=>p.type==="استلام تأمين").reduce((s,p)=>s+(+p.amount||0),0)))}${accountStat("تأمينات مردودة",fmt(data.payments.filter(p=>p.type==="رد تأمين").reduce((s,p)=>s+(+p.amount||0),0)))}${accountStat("تأمينات محتفظ بها",fmt(data.bookings.reduce((sum,b)=>sum+insuranceBalance(b),0)))}${accountStat("المصروفات",fmt(data.expenses.reduce((s,e)=>s+(+e.amount||0),0)))}${accountStat("رصيد الخزنة",fmt(cash))}${accountStat("رصيد البنك",fmt(bank))}${accountStat("تكلفة القماش",fmt(fabric))}${accountStat("إجمالي تكلفة الفساتين",fmt(assets))}${accountStat("مستحقات الحجوزات",fmt(due))}</div><div class="panel"><h3>الحركات المالية</h3><div class="tablewrap"><table><tr><th>التاريخ</th><th>الحركة</th><th>الحجز</th><th>المبلغ</th><th>الطريقة</th><th>إيصال</th></tr>${data.payments.map(p=>`<tr><td>${dt(p.date)}</td><td>${esc(p.type)}</td><td>${esc(data.bookings.find(b=>b.id===p.bookingId)?.number||"—")}</td><td>${fmt(p.amount)}</td><td>${esc(p.method)}</td><td><button class="alt" onclick="receipt('${p.id}')">طباعة</button></td></tr>`).join("")||'<tr><td colspan="6">لا توجد حركات</td></tr>'}</table></div></div><div class="panel"><h3>المصروفات</h3><div class="tablewrap"><table><tr><th>التاريخ</th><th>البيان</th><th>التصنيف</th><th>المبلغ</th><th>طريقة الدفع</th><th>إجراءات</th></tr>${data.expenses.map(x=>`<tr><td>${dt(x.date)}</td><td>${esc(x.title)}</td><td>${esc(x.category||"أخرى")}</td><td>${fmt(x.amount)}</td><td>${esc(x.method)}</td><td><button onclick="expenseForm('${x.id}')">تعديل</button> <button class="danger" onclick="deleteExpense('${x.id}')">حذف</button></td></tr>`).join("")||'<tr><td colspan="6">لا توجد مصروفات</td></tr>'}</table></div></div>`}
function expenseForm(id){let x=data.expenses.find(e=>e.id===id)||{id:"",title:"",category:"أخرى",amount:"",date:today(),method:"نقدي",notes:""};modal(`<h3>${id?"تعديل مصروف":"مصروف جديد"}</h3><form id="ef">${field("بيان المصروف","title",x.title,true)}<div class="field"><label>التصنيف</label><select name="category">${["إيجار","كهرباء ومياه","صيانة","مغسلة","مستلزمات","تشغيل","أخرى"].map(v=>`<option ${v===x.category?"selected":""}>${v}</option>`).join("")}</select></div>${field("المبلغ","amount",x.amount,true,"number")}${field("التاريخ","date",x.date,true,"date")}<div class="field"><label>طريقة الدفع</label><select name="method">${["نقدي","تحويل","بطاقة"].map(v=>`<option ${v===x.method?"selected":""}>${v}</option>`).join("")}</select></div><div class="field wide"><label>ملاحظات</label><textarea name="notes">${esc(x.notes||"")}</textarea></div><button>حفظ</button></form>`);$("ef").onsubmit=async e=>{e.preventDefault();let v=new FormData(e.target),amount=+v.get("amount");if(amount<=0){alert("أدخل مبلغاً صحيحاً");return}let o={...x,id:x.id||uid(),title:v.get("title"),category:v.get("category"),amount,date:v.get("date"),method:v.get("method"),notes:v.get("notes")};if(x.id)data.expenses[data.expenses.findIndex(z=>z.id===x.id)]=o;else data.expenses.unshift(o);log(x.id?"تعديل مصروف":"إضافة مصروف","حسابات",o.id);await save();closeModal();render()}}
async function deleteExpense(id){if(!confirm("حذف المصروف نهائياً؟"))return;data.expenses=data.expenses.filter(x=>x.id!==id);log("حذف مصروف","حسابات",id);await save();render()}
function extraIncomeStat(label,value,filter){
 return `<div class="card clickable" role="button" tabindex="0" onclick="showExtraIncomeDetail('${filter}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();showExtraIncomeDetail('${filter}')}"><div class="muted">${label}</div><div class="num">${value}</div><div class="stat-hint">عرض التفاصيل ←</div></div>`;
}
function showExtraIncomeDetail(filter){
 let list=data.extraIncome||[];
 let rows=list.filter(x=>{
  let amount=+x.amount||0,received=+x.received||0,due=Math.max(0,amount-received);
  if(filter==="received")return received>0;
  if(filter==="due")return due>0;
  return true;
 });
 let title=filter==="received"?"العمليات المحصلة":filter==="due"?"العمليات المتبقي عليها مبالغ":filter==="count"?"كل عمليات الدخل الإضافي":"كل عمليات الدخل الإضافي";
 let body=rows.length?`<div class="tablewrap extra-income-details"><table><tr><th>التاريخ</th><th>نوع الدخل</th><th>السبب / التفاصيل</th><th>العميلة</th><th>الإجمالي</th><th>المحصل</th><th>المتبقي</th><th>طريقة التحصيل</th><th>ملاحظات</th></tr>${rows.map(x=>`<tr><td>${esc(dt(x.date))}</td><td>${esc(x.type||"—")}</td><td>${esc(x.reason||"—")}</td><td>${esc(x.client||"—")}</td><td>${fmt(x.amount)}</td><td>${fmt(x.received)}</td><td>${fmt(Math.max(0,(+x.amount||0)-(+x.received||0)))}</td><td>${esc(x.method||"—")}</td><td>${esc(x.notes||"—")}</td></tr>`).join("")}</table></div>`:`<div class="notice">لا توجد عمليات مطابقة لهذا البند حالياً.</div>`;
 modal(`<h3>${title}</h3><p class="muted">عدد العمليات: ${rows.length}</p>${body}<div class="row"><button class="alt" onclick="closeModal()">إغلاق</button></div>`);
}
function extraIncomePage(){
 let list=data.extraIncome||[],total=list.reduce((s,x)=>s+(+x.amount||0),0),received=list.reduce((s,x)=>s+(+x.received||0),0),due=list.reduce((s,x)=>s+Math.max(0,(+x.amount||0)-(+x.received||0)),0);
 return header("الدخل الإضافي")+`<div class="row"><button onclick="extraIncomeForm()">＋ تسجيل دخل إضافي</button><button class="alt" onclick="printHTML('<h2>جرد الدخل الإضافي</h2>'+document.getElementById('extraIncomeTable').outerHTML)">طباعة الجرد</button></div><div class="grid">${extraIncomeStat("إجمالي قيمة الشغل",fmt(total),"all")}${extraIncomeStat("المحصل",fmt(received),"received")}${extraIncomeStat("المتبقي",fmt(due),"due")}${extraIncomeStat("عدد العمليات",list.length,"count")}</div><div class="panel"><h3>جرد الدخل الإضافي</h3><div class="tablewrap" id="extraIncomeTable"><table><tr><th>التاريخ</th><th>نوع الدخل</th><th>السبب / التفاصيل</th><th>العميلة</th><th>الإجمالي</th><th>المحصل</th><th>المتبقي</th><th>الطريقة</th><th>إجراءات</th></tr>${list.map(x=>`<tr><td>${dt(x.date)}</td><td>${esc(x.type)}</td><td>${esc(x.reason)}</td><td>${esc(x.client||"—")}</td><td>${fmt(x.amount)}</td><td>${fmt(x.received)}</td><td>${fmt(Math.max(0,(+x.amount||0)-(+x.received||0)))}</td><td>${esc(x.method||"—")}</td><td><button class="alt" onclick="extraIncomeForm('${x.id}')">تعديل</button> <button class="danger" onclick="deleteExtraIncome('${x.id}')">حذف</button></td></tr>`).join("")||'<tr><td colspan="9">لا توجد عمليات دخل إضافي مسجلة</td></tr>'}</table></div></div>`;
}
function extraIncomeForm(id){
 let x=(data.extraIncome||[]).find(z=>z.id===id)||{id:"",type:"تفصيل",reason:"",client:"",date:today(),amount:"",received:"",method:"نقدي",notes:""};
 modal(`<h3>${id?"تعديل دخل إضافي":"تسجيل دخل إضافي"}</h3><form id="xif"><div class="field"><label>نوع الدخل</label><select name="type">${["تفصيل","بيع","تصبيطات وتعديلات","أخرى"].map(v=>`<option ${v===x.type?"selected":""}>${v}</option>`).join("")}</select></div>${field("سبب الدخل / تفاصيل الشغل","reason",x.reason,true)}${field("اسم العميلة (اختياري)","client",x.client)}${field("التاريخ","date",x.date,true,"date")}${field("إجمالي قيمة الشغل","amount",x.amount,true,"number")}${field("المبلغ المحصل الآن","received",x.received,true,"number")}<div class="field"><label>طريقة التحصيل</label><select name="method">${["نقدي","تحويل","بطاقة"].map(v=>`<option ${v===x.method?"selected":""}>${v}</option>`).join("")}</select></div><div class="field wide"><label>ملاحظات</label><textarea name="notes">${esc(x.notes||"")}</textarea></div><button>حفظ العملية</button></form>`);
 $("xif").onsubmit=async e=>{e.preventDefault();let v=new FormData(e.target),amount=+v.get("amount"),received=+v.get("received");if(!(amount>0)||received<0||received>amount){alert("تأكد من قيمة الشغل والمبلغ المحصل؛ المحصل لا يمكن أن يتجاوز الإجمالي");return}let o={...x,id:x.id||uid(),type:v.get("type"),reason:v.get("reason").trim(),client:v.get("client").trim(),date:v.get("date"),amount,received,method:v.get("method"),notes:v.get("notes")};if(!o.reason){alert("اكتب سبب الدخل أو تفاصيل الشغل");return}if(x.id)data.extraIncome[data.extraIncome.findIndex(z=>z.id===x.id)]=o;else data.extraIncome.unshift(o);log(x.id?"تعديل دخل إضافي":"إضافة دخل إضافي","دخل إضافي",o.id);await save();closeModal();render()};
}
async function deleteExtraIncome(id){if(!confirm("حذف عملية الدخل الإضافي؟ سيتم تحديث رصيد الخزنة بعد الحذف."))return;data.extraIncome=(data.extraIncome||[]).filter(x=>x.id!==id);log("حذف دخل إضافي","دخل إضافي",id);await save();render()}
function reports(){let from=today().slice(0,8)+"01",to=today();return header("التقارير")+`<div class="panel"><form id="reportFilter" class="formgrid" onsubmit="event.preventDefault();reportResults(this.from.value,this.to.value)">${field("من تاريخ","from",from,true,"date")}${field("إلى تاريخ","to",to,true,"date")}<button class="wide">عرض التقرير</button></form></div><div id="reportResults">${reportResultsHtml(from,to)}</div>`}
function reportResultsHtml(from,to){
 let bs=data.bookings.filter(b=>b.delivery>=from&&b.delivery<=to&&b.status!=="ملغي"),
 ps=data.payments.filter(p=>p.date>=from&&p.date<=to),
 xs=(data.extraIncome||[]).filter(x=>x.date>=from&&x.date<=to),
 es=data.expenses.filter(x=>x.date>=from&&x.date<=to);
 let rentReceived=ps.filter(p=>p.type==="دفعة").reduce((s,p)=>s+(+p.amount||0),0),
 rentRefund=ps.filter(p=>p.type==="استرداد").reduce((s,p)=>s+(+p.amount||0),0),
 securityReceived=ps.filter(p=>p.type==="استلام تأمين").reduce((s,p)=>s+(+p.amount||0),0),
 securityRefund=ps.filter(p=>p.type==="رد تأمين").reduce((s,p)=>s+(+p.amount||0),0),
 extra=xs.reduce((s,x)=>s+(+x.received||0),0),spent=es.reduce((s,x)=>s+(+x.amount||0),0),
 cashIn=rentReceived+securityReceived+extra,cashOut=rentRefund+securityRefund+spent,
 dressRows=data.dresses.filter(d=>!d.archived).map(d=>{
   let dbs=data.bookings.filter(b=>b.dressId===d.id&&b.status!=="ملغي"),
       collected=dbs.reduce((sum,b)=>sum+Math.max(0,totalPaid(b)),0),
       rentals=dbs.filter(b=>!!b.deliveredAt||["تم التسليم للعميلة","تم الإرجاع","مكتمل"].includes(b.status)).length,
       contracted=dbs.reduce((sum,b)=>sum+(+b.rent||0),0),
       outstanding=dbs.reduce((sum,b)=>sum+Math.max(0,remaining(b)),0),
       cost=+d.buy||0;
   return {d,count:dbs.length,collected,contracted,outstanding,cost,afterCost:collected-cost};
 }).sort((a,b)=>b.afterCost-a.afterCost);
 let profitTable=dressRows.length?`<div class="tablewrap"><table><tr><th>الفستان</th><th>مرات التأجير</th><th>إيجار متعاقد عليه</th><th>إيجار محصل</th><th>متبقي</th><th>تكلفة الشراء</th><th>العائد بعد الشراء</th></tr>${dressRows.map(x=>`<tr><td>${esc(x.d.code||"—")} — ${esc(x.d.name||"فستان")}</td><td>${x.count}</td><td>${fmt(x.contracted)}</td><td>${fmt(x.collected)}</td><td>${fmt(x.outstanding)}</td><td>${fmt(x.cost)}</td><td><b>${fmt(x.afterCost)}</b></td></tr>`).join("")}</table></div>`:`<div class="notice">لا توجد فساتين مسجلة لحساب العائد.</div>`;
 return `<div class="muted">الفترة: ${dt(from)} إلى ${dt(to)} — مؤشرات الحركات حسب تاريخ تسجيل الحركة، والحجوزات حسب تاريخ التسليم</div>
 <div class="grid">${stat("عدد الحجوزات",bs.length)}${stat("قيمة الإيجارات للحجوزات",fmt(bs.reduce((sum,b)=>sum+(+b.rent||0),0)))}${stat("تحصيل الإيجار",fmt(rentReceived))}${stat("استرداد الإيجار",fmt(rentRefund))}${stat("تأمينات مستلمة",fmt(securityReceived))}${stat("تأمينات مردودة",fmt(securityRefund))}${stat("دخل إضافي",fmt(extra))}${stat("المصروفات",fmt(spent))}${stat("إجمالي الداخل للخزنة/البنك",fmt(cashIn))}${stat("إجمالي الخارج",fmt(cashOut))}${stat("صافي التدفق النقدي",fmt(cashIn-cashOut))}${stat("المتبقي على الحجوزات",fmt(bs.reduce((sum,b)=>sum+Math.max(0,remaining(b)),0)))}</div>
 <div class="notice">التأمين يظهر ضمن حركة النقد الداخل والخارج، لكنه ليس إيراد إيجارًا ولا ربحًا. صافي التدفق النقدي يشمل استلام التأمين وردّه.</div>
 <div class="panel"><h3>ربحية الفساتين (تراكمي)</h3><p class="muted">العائد بعد تكلفة الشراء = إجمالي دفعات الإيجار الصافية المسجلة على حجوزات الفستان − تكلفة شرائه. لا يشمل المصروفات العامة أو الصيانة غير المرتبطة بفستان محدد، ولا يُعد صافي ربح محاسبيًا كاملًا.</p>${profitTable}</div>
 <div class="panel"><h3>الحجوزات في الفترة</h3>${bs.map(b=>`<div class="alert">${esc(b.number)} — ${esc(b.client)} — ${esc(b.dressName)} — ${fmt(b.rent)}</div>`).join("")||"لا توجد حجوزات في الفترة"}</div>`;
}
function reportResults(from,to){$("reportResults").innerHTML=reportResultsHtml(from,to)}
function settings(){return header("الإعدادات")+`<div class="panel"><h3>المزامنة السحابية — Cloudflare D1</h3>
<p class="muted">الحفظ المحلي يفضل شغال زي ما هو. أدخل رابط الـWorker ومفتاح المزامنة، وبعدها استخدم تنزيل من السحابة أو رفع بيانات الجهاز.</p>
<form id="syncConfigForm">
<div class="field wide"><label>رابط Worker</label><input name="endpoint" type="url" required value="https://ismail-atelier-api.zcd87k6mh9.workers.dev"></div>
<div class="field wide"><label>مفتاح المزامنة (Token)</label><input name="token" type="password" required autocomplete="off" placeholder="أدخل المفتاح الذي ستضبطه في Cloudflare"></div>
<button>حفظ إعدادات المزامنة</button>
</form>
<div class="row" style="margin-top:12px;gap:10px">
<button type="button" class="gold" id="syncUploadBtn">رفع بيانات هذا الجهاز للسحابة</button>
<button type="button" class="alt" id="syncDownloadBtn">تنزيل البيانات من السحابة لهذا الجهاز</button>
</div>
<div class="notice" style="margin-top:12px">تنبيه: الرفع يستبدل نسخة السحابة بالبيانات الموجودة على هذا الجهاز. التنزيل يستبدل بيانات هذا الجهاز بنسخة السحابة. خذ نسخة احتياطية قبل أي عملية.</div>
</div><div class="panel"><h3>حفظ واستعادة البيانات</h3><div class="row"><button class="gold" onclick="backup()">الاحتفاظ بنسخة احتياطية</button><button class="alt" onclick="document.getElementById('restore').click()">استعادة البيانات</button><input hidden id="restore" type="file" accept=".json" onchange="restoreData(event)"></div></div><div class="panel"><form id="sf">${field("اسم الأتيليه","name",data.settings.name,true)}${field("رقم الهاتف","phone",data.settings.phone)}${field("العنوان","address",data.settings.address)}${field("رصيد افتتاحي للخزنة","openingCash",data.settings.openingCash,false,"number")}${field("رصيد افتتاحي للبنك","openingBank",data.settings.openingBank,false,"number")}<div class="field wide"><label>شروط الفاتورة</label><textarea name="invoiceTerms">${esc(data.settings.invoiceTerms||"")}</textarea></div><button>حفظ الإعدادات</button></form></div><div class="panel"><h3>كلمة مرور حذف البيانات</h3><p class="muted">كلمة المرور محلية على هذا الجهاز لتأكيد مسح بيانات التشغيل.</p><form id="passForm"><div class="field"><label>كلمة المرور الجديدة</label><input name="newPass" type="password" required minlength="4"></div><div class="field"><label>تأكيد كلمة المرور</label><input name="confirmPass" type="password" required minlength="4"></div><button>حفظ كلمة المرور</button></form></div><div class="panel"><h3>مسح بيانات التشغيل</h3><p class="muted">سيتم تنزيل نسخة احتياطية أولاً، ثم حذف الفساتين والحجوزات والعميلات والحركات المالية، مع الاحتفاظ بإعدادات الأتيليه وكلمة المرور.</p><button class="danger" onclick="clearOperationalData()">مسح كل بيانات التشغيل</button></div><div class="notice">كل البيانات محفوظة داخل المتصفح على هذا الجهاز. إذا مسحت بيانات المتصفح أو حذفت بيانات الموقع فقد تفقد البيانات؛ احتفظ بنسخة احتياطية دورية.</div><div class="panel"><h3>سجل التعديلات الأخير</h3>${data.audit.slice(0,30).map(a=>`<div class="alert">${esc(a.action)} — ${esc(a.kind)} — ${new Date(a.at).toLocaleString("ar-EG")}</div>`).join("")||"لا يوجد سجل بعد"}</div>`}
$("app").addEventListener("submit",async e=>{if(e.target.id==="passForm"){e.preventDefault();let v=new FormData(e.target),a=v.get("newPass"),b=v.get("confirmPass");if(a.length<4||a!==b){alert("كلمة المرور يجب ألا تقل عن 4 أحرف ويجب أن يتطابق التأكيد.");return}data.settings.clearPassword=a;await save();alert("تم حفظ كلمة المرور.");e.target.reset()}if(e.target.id==="sf"){e.preventDefault();let v=new FormData(e.target);data.settings={...data.settings,name:v.get("name"),phone:v.get("phone"),address:v.get("address"),openingCash:+v.get("openingCash")||0,openingBank:+v.get("openingBank")||0,invoiceTerms:v.get("invoiceTerms")||""};$("brand").textContent=data.settings.name;await save();alert("تم حفظ الإعدادات")}})

const SYNC_CONFIG_KEY="ismail_atelier_cloud_sync_v1";
function readSyncConfig(){try{return JSON.parse(localStorage.getItem(SYNC_CONFIG_KEY)||"{}")}catch(_){return {}}}
async function cloudSyncRequest(method,payload){
 const cfg=readSyncConfig(); if(!cfg.endpoint||!cfg.token)throw new Error("احفظ رابط الـWorker ومفتاح المزامنة أولاً من الإعدادات.");
 const endpoint=cfg.endpoint.replace(/\/+$/,"")+"/sync";
 const response=await fetch(endpoint,{method,headers:{"Authorization":"Bearer "+cfg.token,"Content-Type":"application/json"},cache:"no-store",...(method==="PUT"?{body:JSON.stringify({data:payload})}:{})});
 let result={};try{result=await response.json()}catch(_){}
 if(!response.ok)throw new Error(result.error||("فشل الاتصال بالسحابة (HTTP "+response.status+")"));
 return result;
}
$("app").addEventListener("submit",e=>{
 if(e.target.id==="syncConfigForm"){
  e.preventDefault();const f=new FormData(e.target),endpoint=String(f.get("endpoint")||"").trim().replace(/\/+$/,""),token=String(f.get("token")||"").trim();
  if(!endpoint.startsWith("https://")){alert("رابط الـWorker لازم يبدأ بـ HTTPS.");return}
  if(!token){alert("أدخل مفتاح المزامنة.");return}
  localStorage.setItem(SYNC_CONFIG_KEY,JSON.stringify({endpoint,token}));alert("تم حفظ إعدادات المزامنة. سيتم فحص السحابة ورفع التعديلات تلقائيًا بعد الحفظ المحلي عند توفر الإنترنت.");
 }
});
$("app").addEventListener("click",async e=>{
 const btn=e.target.closest("#syncUploadBtn,#syncDownloadBtn");if(!btn)return;
 if(btn.id==="syncUploadBtn"){
  if(!confirm("سيتم رفع بيانات هذا الجهاز واستبدال نسخة السحابة بها. هل أخذت نسخة احتياطية؟"))return;
  btn.disabled=true;try{const r=await cloudSyncRequest("PUT",data);alert("تم رفع بيانات الأتيليه للسحابة بنجاح. آخر تحديث: "+(r.updatedAt||"تم الآن"));}catch(err){alert("تعذر الرفع: "+err.message)}finally{btn.disabled=false}
 }else{
  if(!confirm("سيتم استبدال البيانات الموجودة على هذا الجهاز بالبيانات السحابية. خذ نسخة احتياطية أولاً. هل تريد المتابعة؟"))return;
  btn.disabled=true;try{const r=await cloudSyncRequest("GET");if(!r.data||typeof r.data!=="object")throw new Error("السحابة لا تحتوي على بيانات صحيحة.");window.__atelierSuppressCloudSync=true;try{data=migrate(r.data);await save()}finally{window.__atelierSuppressCloudSync=false}render();alert("تم تنزيل البيانات السحابية وحفظها على هذا الجهاز. آخر تحديث: "+(r.updatedAt||"غير محدد"));}catch(err){alert("تعذر التنزيل: "+err.message)}finally{btn.disabled=false}
 }
});
let cloudSyncTimer=null,cloudSyncBusy=false,cloudSyncPending=false;
function queueCloudSync(){
 const cfg=readSyncConfig();if(!cfg.endpoint||!cfg.token)return;
 clearTimeout(cloudSyncTimer);cloudSyncTimer=setTimeout(runAutomaticCloudSync,1800);
}
async function runAutomaticCloudSync(){
 if(cloudSyncBusy){cloudSyncPending=true;return}
 const cfg=readSyncConfig();if(!cfg.endpoint||!cfg.token)return;
 cloudSyncBusy=true;cloudSyncPending=false;
 try{await cloudSyncRequest("PUT",data);}
 catch(err){console.warn("Automatic cloud sync failed:",err);try{if(!window.__atelierAutoSyncErrorShown){window.__atelierAutoSyncErrorShown=true;alert("تعذر رفع التعديلات تلقائيًا للسحابة: "+(err.message||"خطأ اتصال")+". بياناتك ما زالت محفوظة محليًا.")}}catch(_){}}
 finally{cloudSyncBusy=false;if(cloudSyncPending){cloudSyncPending=false;queueCloudSync()}}
}
async function initializeCloudSyncSafely(){
 const cfg=readSyncConfig();if(!cfg.endpoint||!cfg.token)return;
 try{
  const remote=await cloudSyncRequest("GET");
  const hasLocal=Array.isArray(data.dresses)&&data.dresses.length||Array.isArray(data.bookings)&&data.bookings.length||Array.isArray(data.clients)&&data.clients.length;
  if(remote.data&&typeof remote.data==="object"){
   if(!hasLocal){window.__atelierSuppressCloudSync=true;try{data=migrate(remote.data);await save();render()}finally{window.__atelierSuppressCloudSync=false}}
   else console.info("Cloud data exists; local data preserved on startup to prevent overwrite.");
  }else if(hasLocal){queueCloudSync();}
 }catch(err){console.warn("Initial cloud sync check failed:",err)}
}
function clearOperationalData(){let pass=prompt("أدخل كلمة مرور الحذف");if(pass===null)return;if(!data.settings.clearPassword){alert("عيّن كلمة مرور الحذف أولاً من الإعدادات.");return}if(pass!==data.settings.clearPassword){alert("كلمة المرور غير صحيحة.");return}if(!confirm("تأكيد أخير: سيتم حذف كل بيانات التشغيل. هل تريد المتابعة؟"))return;backup();let keep={...data.settings};data={...fresh(),settings:keep};save().then(()=>{alert("تم مسح بيانات التشغيل بعد تنزيل النسخة الاحتياطية.");page="home";render()}).catch(e=>alert("تعذر الحفظ: "+e.message))}
function invoiceMarkup(b){
 const accessories=String(b.dressAccessories||data.dresses.find(d=>d.id===b.dressId)?.accessories||"").trim();
 return `<div dir="rtl" style="font-family:Tahoma,Arial;padding:22px;color:#30272a;background:#fffaf5;max-width:820px;margin:auto;border:2px solid #542b38;border-radius:18px;box-sizing:border-box">
 <div style="background:#542b38;color:#fff8ed;padding:18px 22px;border-radius:13px;display:flex;justify-content:space-between;align-items:center;gap:15px"><div><div style="font-size:30px;font-weight:bold">${esc(data.settings.name)}</div><div style="font-size:14px;color:#ead8c7">إيجار فساتين سهرة</div></div><div style="text-align:left"><div style="font-size:25px;font-weight:bold">فاتورة حجز</div><div>رقم الحجز: ${esc(b.number)}</div><div>التاريخ: ${dt(today())}</div></div></div>
 <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:16px;margin-top:17px;align-items:start">
 <div style="border:2px solid #c5a46d;border-radius:14px;padding:8px;background:#fff;height:440px;display:flex;align-items:center;justify-content:center;overflow:hidden">${b.dressImage?`<img src="${b.dressImage}" style="width:100%;height:100%;object-fit:contain">`:`<div style="color:#8b7770">لا توجد صورة للفستان</div>`}</div>
 <div>
 ${[['بيانات الفستان',`كود الفستان: ${esc(b.dressCode||'—')}<br>اسم الفستان: ${esc(b.dressName||'—')}${accessories?`<br>الملحقات: ${esc(accessories)}`:''}`],['بيانات العميلة',`اسم العميلة: ${esc(b.client||'—')}<br>رقم الهاتف: ${esc(b.phone||'—')}`],['تفاصيل الإيجار',`موعد الاستلام: ${dt(b.delivery)}<br>موعد الإرجاع: ${dt(b.returnDate)}<br>سعر الإيجار: ${fmt(b.rent)}<br>قيمة التأمين: ${fmt(b.security)}<br>إجمالي المدفوع: ${fmt(totalPaid(b))}<br><b>المتبقي: ${fmt(remaining(b))}</b>`]].map(([h,v])=>`<div style="border:1px solid #b99a8d;border-radius:12px;margin-bottom:12px;overflow:hidden"><div style="background:#6a293b;color:white;padding:9px 13px;font-weight:bold">${h}</div><div style="padding:12px 14px;line-height:1.9">${v}</div></div>`).join('')}
 </div></div>
 <div style="border:1px solid #b99a8d;border-radius:12px;margin-top:4px;overflow:hidden"><div style="background:#6a293b;color:white;padding:9px 13px;font-weight:bold">ملاحظات وشروط الإيجار</div><div style="padding:12px 16px;line-height:1.8">${b.notes?`ملاحظات الحجز: ${esc(b.notes)}<br>`:''}${esc(data.settings.invoiceTerms||'')}</div></div>
 </div>`;
}
function invoice(id){let b=data.bookings.find(x=>x.id===id);if(!b)return;modal(`<h3>فاتورة الحجز ${esc(b.number)}</h3><div id="invoicePreview">${invoiceMarkup(b)}</div><div class="row noprint"><button onclick="invoicePDF('${id}')">حفظ الفاتورة PDF</button><button class="gold" onclick="invoiceJPG('${id}')">حفظ الفاتورة JPG</button><button onclick="invoiceShare('${id}','pdf')">مشاركة PDF</button><button class="alt" onclick="invoiceShare('${id}','jpg')">مشاركة صورة</button><button class="alt" onclick="closeModal();whatsAppBooking('${id}')">فتح واتساب</button></div><p class="muted">الفاتورة لا تعرض تكلفة القماش أو المصنعية أو عدد مرات التأجير. اختر مشاركة PDF أو صورة ثم اختر واتساب من قائمة المشاركة.</p>`)}
function invoiceCanvas(b){
 return (async()=>{
  let im=null;
  if(b.dressImage){im=await new Promise(resolve=>{let image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=b.dressImage})}
  const W=1200,H=1690,c=document.createElement("canvas");c.width=W;c.height=H;
  const ctx=c.getContext("2d"),accessoryText=String(b.dressAccessories||data.dresses.find(d=>d.id===b.dressId)?.accessories||"").trim();
  ctx.fillStyle="#fffaf5";ctx.fillRect(0,0,W,H);ctx.strokeStyle="#542b38";ctx.lineWidth=7;ctx.strokeRect(22,22,W-44,H-44);
  function rounded(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.stroke()}}
  function txt(t,x,y,size=29,bold=false,color="#30272a",align="right"){ctx.font=`${bold?"bold ":""}${size}px Tahoma,Arial`;ctx.fillStyle=color;ctx.textAlign=align;ctx.direction="rtl";ctx.fillText(String(t??""),x,y)}
  function section(x,y,w,title,rows){
   const lineH=47,h=58+rows.length*lineH;rounded(x,y,w,h,18,"#fffdfb","#b99a8d");rounded(x,y,w,58,16,"#6a293b");
   txt(title,x+w-22,y+39,30,true,"#fff8ed");
   rows.forEach((r,i)=>{let yy=y+91+i*lineH;txt(r,x+w-20,yy,26,i===rows.length-1&&title==="تفاصيل الإيجار"?"bold":false);if(i<rows.length-1){ctx.strokeStyle="#eaded6";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+18,yy+16);ctx.lineTo(x+w-18,yy+16);ctx.stroke()}})
   return h;
  }
  rounded(42,42,W-84,174,25,"#542b38");
  txt(data.settings.name||"Ismail Atelier",W-82,112,54,true,"#fff3e4");
  txt("إيجار فساتين سهرة",W-82,160,27,false,"#ead8c7");
  txt("فاتورة حجز",105,103,40,true,"#fff3e4","left");
  txt("رقم الحجز: "+(b.number||"—"),105,151,25,true,"#fff3e4","left");
  txt("التاريخ: "+dt(today()),105,190,23,false,"#fff3e4","left");
  const imageX=55,imageY=250,imageW=465,imageH=900;
  rounded(imageX,imageY,imageW,imageH,22,"#ffffff","#c5a46d");
  if(im){let scale=Math.min((imageW-28)/im.width,(imageH-28)/im.height),iw=im.width*scale,ih=im.height*scale;ctx.drawImage(im,imageX+(imageW-iw)/2,imageY+(imageH-ih)/2,iw,ih)}
  else txt("لا توجد صورة للفستان",imageX+imageW/2,imageY+imageH/2,28,false,"#8b7770","center");
  let x=555,w=590,y=250;
  y+=section(x,y,w,"بيانات الفستان",["كود الفستان: "+(b.dressCode||"—"),"اسم الفستان: "+(b.dressName||"—"),...(accessoryText?["الملحقات: "+accessoryText]:[])] )+18;
  y+=section(x,y,w,"بيانات العميلة",["اسم العميلة: "+(b.client||"—"),"رقم الهاتف: "+(b.phone||"—")])+18;
  y+=section(x,y,w,"تفاصيل الإيجار",["موعد الاستلام: "+dt(b.delivery),"موعد الإرجاع: "+dt(b.returnDate),"سعر الإيجار: "+fmt(b.rent),"قيمة التأمين: "+fmt(b.security),"إجمالي المدفوع: "+fmt(totalPaid(b)),"المتبقي: "+fmt(remaining(b))]);
  let bottom=1180;rounded(55,bottom,W-110,445,20,"#fffdfb","#b99a8d");rounded(55,bottom,W-110,65,18,"#6a293b");
  txt("ملاحظات وشروط الإيجار",W-85,bottom+43,31,true,"#fff8ed");
  let content=[...(b.notes?["ملاحظات الحجز: "+b.notes]:[]),...(String(data.settings.invoiceTerms||"").trim()?["الشروط: "+data.settings.invoiceTerms]:[])].join("  •  ");
  ctx.font="26px Tahoma,Arial";ctx.fillStyle="#30272a";ctx.textAlign="right";ctx.direction="rtl";
  let words=content.split(/\s+/),row="",yy=bottom+112, maxWidth=W-170;
  for(const word of words){let test=row?row+" "+word:word;if(ctx.measureText(test).width>maxWidth&&row){ctx.fillText(row,W-85,yy);yy+=48;row=word}else row=test;if(yy>bottom+390)break}
  if(row&&yy<=bottom+390)ctx.fillText(row,W-85,yy);
  return c;
 })();
}
function canvasBlob(canvas,type="image/jpeg",quality=.92){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("تعذر تجهيز ملف الفاتورة")),type,quality))}
function downloadBlob(blob,name){let url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
async function invoiceJPG(id){let b=data.bookings.find(x=>x.id===id);if(!b)return;try{let c=await invoiceCanvas(b),blob=await canvasBlob(c,"image/jpeg",.86);downloadBlob(blob,"Invoice-"+(b.number||"booking")+".jpg")}catch(e){alert(e.message||"تعذر حفظ صورة الفاتورة")}}
async function invoicePDF(id){let b=data.bookings.find(x=>x.id===id);if(!b)return;try{let c=await invoiceCanvas(b),jpg=await canvasBlob(c,"image/jpeg",.86),pdf=await jpegToPDF(jpg,c.width,c.height);downloadBlob(pdf,"Invoice-"+(b.number||"booking")+".pdf")}catch(e){alert(e.message||"تعذر إنشاء ملف PDF")}}
async function jpegToPDF(jpeg,width,height){
 let data=new Uint8Array(await jpeg.arrayBuffer()),pageW=595.28,pageH=841.89,scale=Math.min(pageW/width,pageH/height),drawW=width*scale,drawH=height*scale,left=(pageW-drawW)/2,bottom=(pageH-drawH)/2;
 const enc=s=>new TextEncoder().encode(s),chunks=[],offsets=[0];let length=0;
 const push=a=>{chunks.push(a);length+=a.length};
 const obj=(n,parts)=>{offsets[n]=length;push(enc(n+" 0 obj\n"));for(const part of parts)push(typeof part==="string"?enc(part):part);push(enc("\nendobj\n"))};
 push(enc("%PDF-1.4\n"));
 obj(1,["<< /Type /Catalog /Pages 2 0 R >>"]);
 obj(2,["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"]);
 obj(3,[`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`]);
 obj(4,[`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${data.length} >>\nstream\n`,data,"\nendstream"]);
 let content=`q\n${drawW} 0 0 ${drawH} ${left} ${bottom} cm\n/Im0 Do\nQ\n`;
 obj(5,[`<< /Length ${enc(content).length} >>\nstream\n${content}endstream`]);
 let xref=length;push(enc("xref\n0 6\n0000000000 65535 f \n"));for(let i=1;i<=5;i++)push(enc(String(offsets[i]).padStart(10,"0")+" 00000 n \n"));push(enc(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`));
 return new Blob(chunks,{type:"application/pdf"});
}
async function invoiceShare(id,format){
 let b=data.bookings.find(x=>x.id===id);if(!b)return;
 try{
  let canvas=await invoiceCanvas(b),blob=format==="pdf"?await jpegToPDF(await canvasBlob(canvas),canvas.width,canvas.height):await canvasBlob(canvas);
  let ext=format==="pdf"?"pdf":"jpg",file=new File([blob],`Invoice-${b.number||"booking"}.${ext}`,{type:format==="pdf"?"application/pdf":"image/jpeg"});
  if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
   await navigator.share({files:[file],title:"فاتورة Ismail Atelier",text:`فاتورة الحجز رقم ${b.number} — ${b.client}`});
  }else{
   downloadBlob(blob,file.name);
   alert("تم حفظ الفاتورة. مشاركة الملفات غير مدعومة في هذا المتصفح؛ افتح واتساب وأرفق الملف المحفوظ من المحادثة.");
  }
 }catch(e){if(e&&e.name==="AbortError")return;alert(e.message||"تعذرت مشاركة الفاتورة. جرّب حفظها ثم إرفاقها في واتساب.")}
}
function receipt(id){let p=data.payments.find(x=>x.id===id),b=data.bookings.find(x=>x.id===p.bookingId);printHTML(`<div dir="rtl" style="font-family:Tahoma;padding:25px"><h1>${esc(data.settings.name)}</h1><h2>إيصال ${esc(p.type)}</h2><p>التاريخ: ${dt(p.date)}</p><p>العميلة: ${esc(b?.client)}</p><p>رقم الحجز: ${esc(b?.number)}</p><h2>المبلغ: ${fmt(p.amount)}</h2><p>طريقة الدفع: ${esc(p.method)}</p><p>المتبقي بعد الحركة: ${fmt(b?remaining(b):0)}</p></div>`)}
function printHTML(html){let w=window.open("","_blank");if(!w){alert("اسمح بالنوافذ المنبثقة للطباعة");return}w.document.write("<html lang='ar' dir='rtl'><head><meta charset='UTF-8'><title>طباعة</title></head><body>"+html+"</body></html>");w.document.close();w.focus();setTimeout(()=>w.print(),400)}
function openSearchResult(type,id){const target={dress:"dresses",client:"clients",booking:"bookings"}[type];if(!target)return;page=target;render();setTimeout(()=>{if(type==="dress")dressView(id);else if(type==="client")clientView(id);else bookingView(id)},0)}
function searchAll(q){let box=$("searchbox");if(box)box.remove();if(!q.trim())return;const digits=s=>String(s||"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d));let term=digits(q.trim()).toLowerCase(),hits=[];const dateParts=v=>{let s=digits(v).trim();let m=s.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?$/);if(m)return {day:m[1].padStart(2,"0"),month:m[2].padStart(2,"0"),year:m[3]||""};m=s.match(/^(\d{1,2})(\d{2})$/);if(m)return {day:m[1].padStart(2,"0"),month:m[2].padStart(2,"0"),year:""};return null};const wanted=dateParts(term);const matchesDelivery=v=>{let s=digits(v).trim();if(!s)return false;let iso=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/),p=iso?{year:iso[1],month:iso[2].padStart(2,"0"),day:iso[3].padStart(2,"0")}:dateParts(s);if(!p||!wanted)return false;return p.day===wanted.day&&p.month===wanted.month&&(!wanted.year||p.year===wanted.year)};data.dresses.filter(x=>(x.name+" "+x.code+" "+(x.color||"")).toLowerCase().includes(term)).forEach(x=>hits.push({type:"dress",id:x.id,label:"فستان: "+x.name+" ("+x.code+") — اللون: "+(x.color||"—")}));data.clients.filter(x=>(x.name+" "+x.phone).toLowerCase().includes(term)).forEach(x=>hits.push({type:"client",id:x.id,label:"عميلة: "+x.name+" "+x.phone}));data.bookings.filter(x=>{let created=String(x.createdAt||"").slice(0,10),createdAlt=created.split("-").reverse().join("/");return (x.client+" "+x.dressName+" "+x.number).toLowerCase().includes(term)||created.includes(term)||createdAlt.includes(term)||matchesDelivery(x.delivery)}).forEach(x=>hits.push({type:"booking",id:x.id,label:"حجز: "+x.number+" — "+x.client+" — موعد خروج الفستان: "+dt(x.delivery)}));let el=document.createElement("div");el.id="searchbox";el.className="panel";el.innerHTML=hits.length?hits.map(h=>{let b=h.type==="booking"?data.bookings.find(x=>x.id===h.id):null,d=h.type==="dress"?data.dresses.find(x=>x.id===h.id):b?data.dresses.find(x=>x.id===b.dressId):null,img=h.type==="dress"?(d?.image||(d?.images||[])[0]||""):(b?.dressImage||d?.image||(d?.images||[])[0]||"");return `<button class="alt" style="display:flex;align-items:center;gap:10px;width:100%;text-align:right;margin:5px 0" onclick='openSearchResult("${h.type}",${JSON.stringify(h.id)})'>${img?`<img src="${img}" style="width:54px;height:68px;object-fit:cover;border-radius:6px;flex-shrink:0">`:""}<span>${esc(h.label)}</span></button>`}).join(""):"لا توجد نتائج";$("app").prepend(el)}function tomorrow(){let d=new Date();d.setDate(d.getDate()+1);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
function backup(){let blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="Ismail-Backup-"+today()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}
function restoreData(e){let f=e.target.files[0];if(!f)return;if(!confirm("الاستعادة ستستبدل البيانات الحالية. خذ نسخة احتياطية أولًا. هل تريد المتابعة؟")){e.target.value="";return}let r=new FileReader();r.onload=async()=>{let previous=data;try{let x=JSON.parse(r.result);if(!x||typeof x!=="object"||!Array.isArray(x.dresses)||!Array.isArray(x.bookings)||!Array.isArray(x.clients)||!Array.isArray(x.payments)||!Array.isArray(x.expenses))throw Error("ملف غير صالح");data=migrate(x);await save();alert("تمت الاستعادة بنجاح");render()}catch(err){data=previous;alert(err&&err.message?("تعذرت الاستعادة: "+err.message):"ملف النسخة الاحتياطية غير صالح");render()}finally{e.target.value=""}};r.onerror=()=>{alert("تعذرت قراءة ملف النسخة الاحتياطية");e.target.value=""};r.readAsText(f)}
function printInventory(){printHTML("<h2>جرد الفساتين</h2>"+data.dresses.map(d=>`<p>${esc(d.code)} — ${esc(d.name)} — ${esc(d.size)} — ${esc(d.status)}</p>`).join(""))}
function printDress(id){let d=data.dresses.find(x=>x.id===id);printHTML(`<h2>${esc(d.name)}</h2><p>${esc(d.code)} — ${esc(d.size)} — ${esc(d.color)}</p><p>سعر الإيجار: ${fmt(d.rent)}</p>${d.image?`<img src="${d.image}" style="max-width:250px">`:""}`)}
window.addEventListener("unhandledrejection",e=>{e.preventDefault();alert("لم يتم حفظ التعديل بسبب خطأ في قاعدة البيانات. صدّر نسخة احتياطية بعد التأكد من سلامة البيانات.")});
start().then(()=>initializeCloudSyncSafely());

$("moreNav").onclick=()=>{const aside=document.querySelector(".layout>aside");aside.classList.toggle("more-open");$("moreNav").textContent=aside.classList.contains("more-open")?"✕ إخفاء الأقسام":"☰ أقسام إضافية"};
