"use strict";
const $=x=>document.getElementById(x);
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let customList=[];try{customList=JSON.parse(localStorage.getItem("wireplan_custom")||"[]");if(!Array.isArray(customList))customList=[];}catch(e){customList=[];}
let models={};
function buildModels(){
 models=Object.fromEntries(Object.entries(CATALOG.models).map(([k,m])=>[k,{...m,title:m.manufacturer+" "+m.model_id}]));
 customList.forEach((c,i)=>{models["c"+i]={manufacturer:c.manufacturer,model_id:c.model_id,title:c.manufacturer+" "+c.model_id,device_type:c.device_type,gangs:null,in_stock:true,spec:null,sources:c.url?[{kind:"user",label:"ลิงก์ที่ผู้ใช้ใส่",url:c.url}]:[],verification_status:"pending",terminals:[],rear_view:null,revision:1,reviewer:null,verified_date:null};});
}
buildModels();
const wantType=()=>task==="socket"?"outlet":task==="two"?"sw_2way":task==="brk"?"breaker":"sw_1way";
const brandRank=["Panasonic","Schneider","HACO","BTicino"];
const modelLabel=m=>m.model_id+(m.amps?" "+m.amps+"A "+m.poles+"P":"")+(m.gangs?" ("+m.gangs+" ช่อง)":"")+(m.in_stock===false?" – สินค้าหมด":"");
function modelDoc(m){
 if(!m||!window.CATALOG.docs)return null;
 const raw=String(m.model_id).trim().replace(/\s+/g,"_"),cands=[raw,raw.replace(/_(WH|BK|GY)$/,"")];
 const doc=window.CATALOG.docs.find(d=>d.manufacturer===m.manufacturer&&d.covers.some(c=>cands.includes(c)));
 return doc?{doc,sch:(doc.schematic&&doc.schematic[m.device_type])||null}:null;
}
function docHtml(m){
 const dc=modelDoc(m);if(!dc)return "";
 let s="";
 if(dc.sch)s+='<p style="margin:4px 0"><b>ชื่อขั้วตามผังของผู้ผลิต</b> (ยังไม่ใช่ตำแหน่งรูบนตัวจริง):</p><ul style="margin:2px 0 6px;padding-left:20px">'+dc.sch.labels.map(x=>"<li><b>"+esc(x[0])+"</b> = "+esc(x[1])+"</li>").join("")+(dc.sch.pairing?"<li>"+esc(dc.sch.pairing)+"</li>":"")+"</ul>";
 s+='<p style="margin:4px 0"><b>ข้อมูลจากเอกสารผู้ผลิต</b> (อ่านเมื่อ '+esc(dc.doc.read_date)+'):</p><ul style="margin:2px 0 6px;padding-left:20px">'+dc.doc.facts.map(f=>"<li>"+esc(f)+"</li>").join("")+"</ul>";
 return s;
}
function srcList(m){const dc=modelDoc(m);return dc?[{kind:"manufacturer",label:dc.doc.label,url:dc.doc.url},...m.sources.filter(s=>s.url!==dc.doc.url)]:m.sources;}
function fillBrands(){
 const t=wantType(),set=[...new Set(Object.values(models).filter(m=>m.device_type===t).map(m=>m.manufacturer))];
 set.sort((x,y)=>{const i=brandRank.indexOf(x),j=brandRank.indexOf(y);return (i<0?99:i)-(j<0?99:j)||x.localeCompare(y);});
 const cur=$("brand").value;
 $("brand").innerHTML='<option value="">ไม่ทราบยี่ห้อ / ผังทั่วไป</option>'+set.map(b=>'<option value="'+esc(b)+'">'+esc(b)+'</option>').join("");
 $("brand").value=set.includes(cur)?cur:"";
 fillModels();
}
function fillModels(){
 const t=wantType(),b=$("brand").value,cur=$("model").value;
 const list=Object.entries(models).filter(([k,m])=>m.device_type===t&&m.manufacturer===b);
 $("model").innerHTML='<option value="">ไม่ทราบรุ่น / ผังทั่วไป</option>'+list.map(([k,m])=>'<option value="'+esc(k)+'">'+esc(modelLabel(m))+'</option>').join("");
 $("model").disabled=!b;
 $("model").value=list.some(([k])=>k===cur)?cur:"";
}
const origins={junction:"กล่องพักสาย / จุดแยกสาย",socket:"วงจรปลั๊กเดิม (คงปลั๊กเดิม)",breaker:"วงจรหลังเบรกเกอร์"};
const tasks=[{title:"หลอดไฟ 1 ดวง + สวิตช์",desc:"สวิตช์ทางเดียว",id:"one"},{title:"สวิตช์เดียว หลายหลอด",desc:"หลอดไฟต่อขนาน",id:"many"},{title:"สวิตช์ 2 ทาง (เปิด-ปิดจาก 2 จุด)",desc:"สวิตช์สองตัวคุมหลอดเดียว",id:"two"},{title:"เพิ่มปลั๊กไฟ",desc:"เต้ารับมีสายดิน",id:"socket"},{title:"ใส่เบรกเกอร์ลูกย่อยเพิ่ม",desc:"งานในตู้เบรกเกอร์ ควรให้ช่าง",id:"brk"}];
let task="one",qty=2;
const l="#96562e",n="#2188ce",pe="#28984b",yellow="#f4cf3a",ink="#18312f";
const txt=(x,y,t,size=13,fill=ink,extra="")=>'<text x="'+x+'" y="'+y+'" font-family="system-ui,sans-serif" font-size="'+size+'" fill="'+fill+'" '+extra+'>'+esc(t)+'</text>';
const line=(d,c,w=4,dash="")=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
const dot=(x,y,c)=>'<circle cx="'+x+'" cy="'+y+'" r="4.5" fill="'+c+'"/>';
const ground=(x,y)=>line("M"+x+" "+y+" V"+(y+7)+" M"+(x-10)+" "+(y+7)+" H"+(x+10)+" M"+(x-7)+" "+(y+11)+" H"+(x+7)+" M"+(x-3)+" "+(y+15)+" H"+(x+3),pe,2);
const pel=(d)=>line(d,pe,5)+line(d,yellow,5,"6 8");
function icon(t){if(t==="brk")return '<svg viewBox="0 0 56 48" aria-hidden="true"><rect x="16" y="5" width="24" height="38" rx="4" fill="white" stroke="#54796a" stroke-width="2"/><rect x="23" y="12" width="10" height="14" rx="2" fill="#54796a"/></svg>';if(t==="two")return '<svg viewBox="0 0 56 48" aria-hidden="true"><rect x="3" y="12" width="20" height="26" rx="4" fill="white" stroke="#54796a" stroke-width="2"/><rect x="33" y="12" width="20" height="26" rx="4" fill="white" stroke="#54796a" stroke-width="2"/><path d="M23 20h10M23 30h10" stroke="#54796a" stroke-width="2"/></svg>';let x=t==="socket"?'<rect x="11" y="7" width="34" height="36" rx="5" fill="white" stroke="#54796a" stroke-width="2"/><rect x="18" y="14" width="5" height="12" rx="2" fill="#54796a"/><rect x="33" y="14" width="5" height="12" rx="2" fill="#54796a"/><circle cx="28" cy="34" r="4" fill="#54796a"/>':'<circle cx="31" cy="19" r="13" fill="#ffe4a0" stroke="#b88b3f" stroke-width="2"/><path d="M26 31v7h10v-7 M26 42h10" stroke="#54796a" stroke-width="3" fill="none"/>'+(t==="many"?'<circle cx="11" cy="14" r="7" fill="#ffe4a0" stroke="#b88b3f"/>':"");return '<svg viewBox="0 0 56 48" aria-hidden="true">'+x+'</svg>';}
// Product silhouettes are illustrative, never physical terminal maps.
function device(type,x,y,w,h){
 const art={
 socket:'<rect x="12" y="5" width="76" height="90" rx="8" fill="#c2c8c6"/><rect x="10" y="3" width="76" height="90" rx="8" fill="#fefefe" stroke="#9da9a5" stroke-width="1.5"/><rect x="21" y="14" width="54" height="67" rx="8" fill="#f0f2f1" stroke="#c5ccca"/><rect x="32" y="28" width="7" height="21" rx="3" fill="#3e4946"/><rect x="57" y="28" width="7" height="21" rx="3" fill="#3e4946"/><path d="M43 59 Q48 53 53 59 V65 H43Z" fill="#3e4946"/>',
 switch:'<rect x="12" y="5" width="76" height="90" rx="8" fill="#abb8b4"/><rect x="9" y="3" width="76" height="90" rx="8" fill="#fff" stroke="#a7b2af" stroke-width="1.5"/><rect x="19" y="13" width="56" height="69" rx="4" fill="#e3e8e5" stroke="#9da9a5"/><path d="M23 18H71V44L23 49Z" fill="#fff" stroke="#c0c8c5"/><path d="M23 49L71 44V75H23Z" fill="#d5ddda"/><path d="M23 49L71 44" stroke="#a1afaa" stroke-width="1.5"/>',
 lamp:'<path d="M30 64C30 57 15 48 15 30C15 11 31 4 50 4C69 4 85 11 85 30C85 48 70 57 70 64Z" fill="#fff6d6" stroke="#caa768" stroke-width="2"/><path d="M21 26C27 14 41 11 50 12" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/><path d="M30 64H70V73L65 78H35L30 73Z" fill="#e5e8e6" stroke="#a4afaa"/><rect x="35" y="77" width="30" height="16" rx="3" fill="#abb6b1" stroke="#7a8a82"/><path d="M36 81H64M36 86H64M36 91H64" stroke="#e8ecea" stroke-width="2"/><rect x="43" y="93" width="14" height="4" rx="2" fill="#6f7d76"/>',
 breaker:'<rect x="25" y="3" width="50" height="94" rx="5" fill="#fff" stroke="#a7b2af" stroke-width="2"/><rect x="30" y="8" width="40" height="12" rx="2" fill="#ecf0ee"/><rect x="34" y="31" width="32" height="39" rx="4" fill="#f0f2f1" stroke="#b2bfba"/><rect x="39" y="40" width="22" height="22" rx="3" fill="#324b43"/><path d="M42 44H58" stroke="#a6d1be" stroke-width="3"/><rect x="30" y="80" width="40" height="10" rx="2" fill="#ecf0ee"/>',
 junction:'<rect x="8" y="12" width="84" height="77" rx="5" fill="#b9c6c0"/><rect x="5" y="8" width="84" height="77" rx="5" fill="#edf2ee" stroke="#9dadA4" stroke-width="2"/><rect x="14" y="17" width="66" height="59" rx="4" fill="#fff" stroke="#c1ccc6"/><circle cx="12" cy="15" r="3" fill="#7f8d85"/><circle cx="82" cy="78" r="3" fill="#7f8d85"/><rect x="30" y="32" width="34" height="28" rx="3" fill="#e0e9e1" stroke="#b5c4ba"/><path d="M36 38H58M36 46H58M36 54H58" stroke="#83998d" stroke-width="2"/>'
 };
 return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 100 100" aria-hidden="true">'+art[type]+'</svg>';
}
const centered=(x,y,t,size=13,fill=ink,bold=false)=>txt(x,y,t,size,fill,'text-anchor="middle"'+(bold?' font-weight="700"':''));
const panel=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="9" fill="#f6f8f7" stroke="#bfcfc6"/>';
const endpoint=(x,y,t,c)=>'<rect x="'+(x-17)+'" y="'+(y-11)+'" width="34" height="22" rx="5" fill="white" stroke="'+c+'" stroke-width="1.5"/>'+centered(x,y+4,t,12,c,true);
// ผังด้านหลังรุ่น: วาดตำแหน่งขั้วเฉพาะรุ่นที่ verified ในไฟล์ catalog.js เท่านั้น
const isVerified=m=>!!m&&m.verification_status==="verified"&&Array.isArray(m.terminals)&&m.terminals.length>0&&!!m.rear_view&&!!m.reviewer&&!!m.verified_date;
const roleColor={L_in:l,L_out:l,N:n,PE:pe,unused:"#9aa7a1"};
function rearHeight(m){return isVerified(m)?m.rear_view.h+60:133;}
function rearDiagram(key){
 const m=models[key];
 const dc0=modelDoc(m);
 if(!isVerified(m)&&dc0&&dc0.sch){
  const L=dc0.sch.labels;
  return panel(15,105,370,119)+txt(28,128,"ด้านหลังสวิตช์ • "+m.manufacturer+" "+m.model_id,14,ink,'font-weight="700"')+
   txt(28,150,"ผู้ผลิตระบุชื่อขั้ว (ไม่ใช่ตำแหน่งรู): "+L.map(x=>x[0]).join(" · "),13,"#1d6b3c",'font-weight="700"')+
   txt(28,170,L.length===2?"COM = ไฟเข้า · L = ไฟออกไปหลอด":"COM ร่วม · L1/L2 = สายคู่ระหว่างสวิตช์",12,l)+
   txt(28,190,"ปอกสาย 13 มม. แบบ push-in ใช้สายแข็งเท่านั้น (ตามผู้ผลิต)",12,n)+
   txt(28,209,"ตำแหน่งรูจริง: ยังไม่มีภาพด้านหลัง ดูตัวอักษรบนตัวสวิตช์",11,"#855900");
 }
 if(!isVerified(m)){
  return panel(15,105,370,119)+txt(28,128,"ด้านหลัง"+(m.device_type==="outlet"?"เต้ารับ":m.device_type==="breaker"?"เบรกเกอร์":"สวิตช์")+" • "+m.manufacturer+" "+m.model_id,14,ink,'font-weight="700"')+
   txt(28,150,"ยังไม่มีผังขั้วที่ยืนยัน → ไม่วาดตำแหน่งรู",13,"#855900",'font-weight="700"')+
   txt(28,170,m.device_type==="breaker"?"ขั้วไฟเข้า/ไฟออก ดูตัวอักษรบนตัวเบรกเกอร์ ห้ามเดา":m.device_type==="sw_2way"?"แสดงวงจรทั่วไป: 1 ขั้วร่วม + 2 ขั้วทางเลือก":"แสดงวงจรทั่วไป: L เข้า → สวิตช์ → L ไปหลอด",12,l)+
   txt(28,190,m.device_type==="breaker"?(m.poles===2?"2 โพล: ต่อทั้ง L และ N ผ่านเบรกเกอร์ ตามที่ช่างกำหนด":"1 โพล: N และดินไม่ผ่านเบรกเกอร์ (เข้าบาร์ N / บาร์ดิน)"):"N ไม่เข้าสวิตช์ในแบบนี้",12,n)+
   txt(28,209,"ต้องตรวจฉลากขั้วและคู่มือรุ่นจริงก่อน",11,"#526761");
 }
 const v=m.rear_view,ox=15+(370-v.w)/2,oy=135;
 let b=panel(15,105,370,v.h+60)+txt(27,126,"ด้านหลัง "+m.manufacturer+" "+m.model_id,15,ink,'font-weight="700"')+
  '<rect x="'+ox+'" y="'+oy+'" width="'+v.w+'" height="'+v.h+'" rx="9" fill="#e9efec" stroke="#7f968c" stroke-width="2"/>';
 for(const t of m.terminals){
  const c=roleColor[t.role]||ink,x=ox+t.x,y=oy+t.y;
  b+='<circle cx="'+x+'" cy="'+y+'" r="12" fill="white" stroke="'+c+'" stroke-width="3"/>'+centered(x,y+4,t.role==="unused"?"×":t.role.replace("_in","").replace("_out","").replace("PE","⏚"),11,c,true)+txt(x+17,y+4,t.label,12,c,'font-weight="700"');
 }
 return b+txt(27,oy+v.h+22,"ผังขั้วยืนยันแล้ว • ตรวจโดย "+m.reviewer+" • "+m.verified_date,11,"#1d6b3c",'font-weight="700"')+txt(27,oy+v.h+38,"ยังต้องเทียบกับตัวอุปกรณ์จริงก่อนต่อสายทุกครั้ง",11,"#855900");
}

function diagramAlt(){
 const m=models[$("model").value],key=$("model").value,brk=task==="brk",offset=m?rearHeight(m):0,sock=task==="socket",src=$("origin").value,H=brk?640:sock?(src==="breaker"?640:790):830,total=H+offset;
 let b='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="'+total*3+'" viewBox="0 0 400 '+total+'" role="img" aria-label="ภาพเส้นทางสายไฟ"><rect width="400" height="'+total+'" fill="white"/><rect width="400" height="48" fill="#123e3b"/>'+txt(15,21,"WirePlan",17,"white",'font-weight="800"')+txt(15,37,"ภาพแสดงเส้นทางสาย • ผังหลักการ",11,"#d9eee4");
 b+=txt(15,73,tasks.find(t=>t.id===task).title,17,ink,'font-weight="700"')+txt(15,91,(m?m.title:"ภาพอุปกรณ์ทั่วไป ไม่ระบุตำแหน่งรูจริง"),11,"#526761");
 if(offset)b+=rearDiagram(key);
 b+='<g transform="translate(0,'+offset+')">';
 const rd="#b3261e",tr=(d)=>line(d,l,4,"3 5"),d2=modelDoc(m),t1=d2&&d2.sch?"L1":"ทาง 1",t2=d2&&d2.sch?"L2":"ทาง 2";
 if(sock){
  const cx=[100,200,300],col=[l,n,pe],nm=["L","N","PE"],both=src==="socket";
  const pl=(d,i)=>i===2?pel(d):line(d,col[i],4);
  if(src==="breaker"){
   b+=panel(15,105,370,112)+device("breaker",24,115,70,76)+txt(104,139,"ตู้เบรกเกอร์",17,ink,'font-weight="700"')+txt(104,160,"ช่างไฟต่อสายใหม่ที่ตู้",12,"#526761");
   cx.forEach((x,i)=>{b+=endpoint(x,207,nm[i],col[i])+pl("M"+x+" 218V409",i);});
   b+=panel(15,409,370,120)+cx.map((x,i)=>endpoint(x,409,nm[i],col[i])).join("")+device("socket",24,432,70,76)+txt(115,470,"ปลั๊กใหม่",16,ink,'font-weight="700"');
   b+='<rect x="15" y="550" width="370" height="78" rx="9" fill="#fdecea" stroke="'+rd+'"/>'+txt(28,575,"ต่อจากเบรกเกอร์ ควรให้ช่างไฟทำ",15,rd,'font-weight="800"')+txt(28,595,"ภาพนี้ใช้คุยกับช่าง ไม่ใช่ขั้นตอนให้ลงมือเอง",12,rd)+txt(28,613,"ช่างจะเลือกเบรกเกอร์ ขนาดสาย และเครื่องตัดไฟรั่ว",11,rd);
  } else {
   b+=panel(15,105,370,112)+device(src,24,115,70,76)+txt(104,139,src==="socket"?"สายเดิมที่เข้าปลั๊กเดิม":"สายเดิมในกล่องพักสาย",15,ink,'font-weight="700"')+txt(104,160,src==="socket"?"ถอดออกจากปลั๊กเดิม แล้วนำมาเข้ากล่องต่อสายใหม่":"ใช้ข้อต่อในกล่องนี้ หรือกล่องเพิ่มถ้าแน่น",11,"#526761");
   cx.forEach((x,i)=>{b+=endpoint(x,207,nm[i],col[i])+pl("M"+x+" 218V290",i);});
   b+='<rect x="15" y="240" width="370" height="150" rx="9" fill="#fbfcfb" stroke="#7f968c" stroke-width="2" stroke-dasharray="7 5"/>'+txt(26,258,src==="socket"?"กล่องต่อสายใหม่ (ติดเพิ่มข้างปลั๊กเดิม ฝาเปิดได้)":"กล่องพักสาย (ข้อต่อเพิ่มในกล่อง)",12,ink,'font-weight="700"');
   cx.forEach((x,i)=>{b+='<rect x="'+(x-30)+'" y="290" width="60" height="26" rx="6" fill="white" stroke="'+col[i]+'" stroke-width="2"/>'+centered(x,307,"ข้อต่อ "+nm[i],11,col[i],true);});
   if(both){
    const ys=[340,352,364],lx=[45,100,155],rx=[235,290,345];
    cx.forEach((x,i)=>{b+=pl("M"+x+" 316V"+ys[i]+"H"+lx[i]+"V430",i)+pl("M"+x+" "+ys[i]+"H"+rx[i]+"V430",i);});
    b+=panel(15,430,175,125)+[0,1,2].map(i=>endpoint(lx[i],430,nm[i],col[i])).join("")+device("socket",24,453,62,62)+txt(94,473,"ปลั๊กเดิม",14,ink,'font-weight="700"')+txt(94,491,"สายสั้นจากข้อต่อ",10,"#526761")+txt(94,505,"กลับเข้าขั้วเดิม",10,"#526761");
    b+=panel(205,430,180,125)+[0,1,2].map(i=>endpoint(rx[i],430,nm[i],col[i])).join("")+device("socket",212,453,62,62)+txt(282,473,"ปลั๊กใหม่",14,ink,'font-weight="700"')+txt(282,491,"สายใหม่จากข้อต่อ",10,"#526761");
    b+=txt(15,590,"กล่องต่อสายใหม่คั่นก่อนเข้าปลั๊กทั้งสองตัว",10,"#526761")+txt(15,606,"ข้อต่อ 1 ชุดต่อสาย 1 เส้น (L, N, PE ใช้ข้อต่อแยกกัน)",10,"#526761")+txt(15,622,"ถ้ากล่องปลั๊กเดิมกว้างพอและเปิดดูได้ ต่อในกล่องเดิมได้ (§3.3.1)",10,"#526761");
   } else {
    cx.forEach((x,i)=>{b+=pl("M"+x+" 316V430",i);});
    b+=panel(15,430,370,125)+cx.map((x,i)=>endpoint(x,430,nm[i],col[i])).join("")+device("socket",24,453,70,76)+txt(115,491,"ปลั๊กใหม่",16,ink,'font-weight="700"')+txt(115,511,"สายใหม่จากข้อต่อในกล่อง",11,"#526761");
    b+=txt(15,590,"ต่อสายใหม่เข้าข้อต่อเดียวกับสายเดิม L กับ L, N กับ N, PE กับ PE",10,"#526761")+txt(15,622,"ปลั๊กใหม่ต้องมีสายดินครบ ถ้าในกล่องไม่มีสายดิน ให้หยุด",10,"#526761");
   }
   b+=txt(15,660,"ภาพอธิบายหลักการ ไม่ใช่ตำแหน่งรูต่อสายจริง ขั้วปลั๊กดูตามรุ่นจริง",11,"#855900",'font-weight="700"')+txt(15,678,"ให้ช่างตรวจ และยืนยันว่าตัดไฟแล้วก่อนแตะสาย",11,"#855900");
  }
 } else if(brk){
  b+=panel(15,105,370,70)+txt(28,130,"เมนเบรกเกอร์ / บัสบาร์ L",13,ink,'font-weight="700"')+txt(28,152,"ไฟเข้าตู้ (ต้นทางเบรกเกอร์)",11,"#526761")+endpoint(58,175,"L",l);
  b+=line("M58 186V250",l,5);
  b+=panel(15,250,170,150)+txt(28,275,"เบรกเกอร์ลูกย่อย",14,ink,'font-weight="700"')+txt(28,294,m?m.model_id+(m.amps?" "+m.amps+" A "+m.poles+" โพล":""):"(ยังไม่เลือกรุ่น)",12,"#526761")+'<rect x="60" y="305" width="60" height="70" rx="6" fill="white" stroke="#54796a" stroke-width="2"/><rect x="77" y="318" width="26" height="30" rx="4" fill="#54796a"/>'+endpoint(58,250,"L",l)+endpoint(58,400,"L",l);
  b+=line("M58 411V470",l,5)+txt(70,445,"L ไปวงจรใหม่",12,l,'font-weight="700"');
  b+=panel(200,105,185,70)+txt(212,130,"บาร์ N",15,n,'font-weight="700"')+txt(212,152,"สาย N ไม่ผ่านเบรกเกอร์ 1 โพล",11,"#526761");
  b+=line("M350 175V470",n,5)+panel(200,250,125,70)+txt(212,275,"บาร์ดิน (PE)",14,pe,'font-weight="700"')+txt(212,297,"ต่อดินวงจรใหม่",11,"#526761");
  b+=pel("M262 320V470")+panel(15,470,370,60)+txt(28,495,"วงจรใหม่: L จากเบรกเกอร์ + N จากบาร์ N + PE จากบาร์ดิน",12,ink,'font-weight="700"')+txt(28,515,"ขั้วและตำแหน่งยึดเบรกเกอร์ ขึ้นกับรุ่นตู้ ให้ช่างยืนยัน",11,"#526761");
  b+='<rect x="15" y="545" width="370" height="78" rx="9" fill="#fdecea" stroke="'+rd+'"/>'+txt(28,570,"งานในตู้เบรกเกอร์ ควรให้ช่างไฟทำ",15,rd,'font-weight="800"')+txt(28,590,"ภาพนี้ใช้คุยกับช่างเท่านั้น ไม่ใช่ขั้นตอนให้ลงมือเอง",12,rd)+txt(28,609,"ถ้า 2 โพล: ต่อทั้ง L และ N ผ่านเบรกเกอร์ ตามที่ช่างกำหนด",11,rd);
 } else {
  b+=panel(15,105,370,112)+device($("origin").value,24,115,70,76)+txt(104,139,"ต้นทางไฟ",17,ink,'font-weight="700"')+txt(104,160,origins[$("origin").value],12,"#526761");
  b+=endpoint(58,207,"L",l)+endpoint(236,207,"N",n)+endpoint(342,207,"PE",pe);
  b+=line("M58 218V275",l,5)+txt(70,250,"L ไฟเข้า",13,l,'font-weight="700"');
  b+=panel(17,255,179,130)+txt(112,285,"สวิตช์ตัวที่ 1",12,ink,'font-weight="700"')+endpoint(58,275,"COM",l)+'<circle cx="40" cy="355" r="5" fill="'+l+'"/><circle cx="100" cy="355" r="5" fill="'+l+'"/>'+txt(48,359,t1,11,l)+txt(108,359,t2,11,l);
  b+=line("M58 286V330",l,4)+line("M58 330L40 350",l,3)+line("M58 330L100 350",l,3,"2 4");
  b+=tr("M40 360V445")+tr("M100 360V445")+txt(118,398,"สายคู่ 2 เส้น",11,l,'font-weight="700"')+txt(118,413,"จับคู่ชื่อเดียวกัน",10,"#526761")+txt(118,426,"ต้องครบ 2 เส้น",10,"#526761");
  b+=panel(17,430,179,140)+txt(112,500,"สวิตช์ตัวที่ 2",12,ink,'font-weight="700"')+'<circle cx="40" cy="445" r="5" fill="'+l+'"/><circle cx="100" cy="445" r="5" fill="'+l+'"/>'+txt(48,449,t1,11,l)+txt(108,449,t2,11,l)+endpoint(58,545,"COM",l)+line("M58 534V490",l,4)+line("M58 490L40 460",l,3)+line("M58 490L100 460",l,3,"2 4");
  b+=line("M58 556V610",l,5,"8 5")+txt(70,590,"L หลังสวิตช์",12,l,'font-weight="700"');
  b+=line("M236 218V640",n,5)+pel("M342 218V640")+txt(246,274,"N ไม่ผ่านสวิตช์",11,n)+txt(353,275,"PE",12,pe,'font-weight="700"');
  b+=panel(15,610,370,130)+endpoint(58,610,"L",l)+endpoint(236,610,"N",n)+endpoint(342,610,"PE",pe)+device("lamp",27,626,101,101)+txt(137,663,"หลอดไฟ / โคมไฟ",17,ink,'font-weight="700"')+txt(137,686,"L และ N ไปยังขั้วโคม",12,"#526761")+txt(137,707,"PE เฉพาะโคมที่ต้องต่อสายดิน",11,pe);
  b+=txt(15,765,"ชื่อขั้วบนตัวจริงอาจเป็น COM, L, 1, 2 หรือสัญลักษณ์อื่น",11,"#855900",'font-weight="700"')+txt(15,783,"ดูตัวอักษรบนตัวสวิตช์/คู่มือในกล่อง ห้ามเดา",11,"#855900")+txt(15,801,"ให้ช่างตรวจขั้ว สาย และยืนยันว่าตัดแหล่งจ่ายแล้ว",11,"#855900");
 }
 return b+"</g></svg>";
}
function diagram(){
 if(task==="two"||task==="brk"||task==="socket")return diagramAlt();
 const source=$("origin").value,m=models[$("model").value],socket=task==="socket",many=task==="many",count=many?qty:1;
 const H=many?565+count*103:socket?600:740, key=$("model").value, offset=m?rearHeight(m):0, total=H+offset;
 let b='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="'+total*3+'" viewBox="0 0 400 '+total+'" role="img" aria-label="ภาพอุปกรณ์และเส้นทางสายไฟ L N PE"><rect width="400" height="'+total+'" fill="white"/><rect width="400" height="48" fill="#123e3b"/>'+txt(15,21,"WirePlan",17,"white",'font-weight="800"')+txt(15,37,"ภาพแสดงเส้นทางสาย • ผังหลักการ",11,"#d9eee4");
 b+=txt(15,73,tasks.find(t=>t.id===task).title+(many?" ("+count+" ดวง)":""),17,ink,'font-weight="700"')+txt(15,91,(m?m.title:"ภาพอุปกรณ์ทั่วไป ไม่ระบุตำแหน่งรูจริง"),11,"#526761");
 if(offset)b+=rearDiagram(key);
 b+='<g transform="translate(0,'+offset+')">';
 b+=panel(15,105,370,112)+device(source,24,115,70,76)+txt(104,139,"ต้นทางไฟ",17,ink,'font-weight="700"')+txt(104,160,origins[source],12,"#526761")+txt(104,179,"แสดงสายที่ยืนยันชนิดแล้ว",11,"#526761");
 const lx=58,nx=236,px=342,sy=207;
 b+=endpoint(lx,sy,"L",l)+endpoint(nx,sy,"N",n)+endpoint(px,sy,"PE",pe);
 if(socket){
  b+=line("M58 218V387",l,5)+line("M236 218V387",n,5)+pel("M342 218V387");
  b+=txt(70,254,"ไฟ L",13,l,'font-weight="700"')+txt(248,254,"N",13,n,'font-weight="700"')+txt(355,254,"PE",12,pe,'font-weight="700"');
  b+=txt(200,331,"เพิ่มจุดเต้ารับ",15,ink,'text-anchor="middle" font-weight="700"')+panel(15,387,370,99);
  b+=endpoint(lx,387,"L",l)+endpoint(nx,387,"N",n)+endpoint(px,387,"PE",pe)+device("socket",31,398,82,82)+txt(124,432,"เต้ารับใหม่",17,ink,'font-weight="700"')+txt(124,453,"ขั้วตามรุ่นจริง ไม่ใช่รูด้านหน้า",11,"#526761");
 } else {
  b+=line("M58 218V279",l,5)+txt(69,253,"L ไฟเข้า",13,l,'font-weight="700"');
  b+=line("M236 218V"+(many?474+(count-1)*103:494),n,5)+pel("M342 218V"+(many?474+(count-1)*103:494));
  b+=txt(246,274,"N",14,n,'font-weight="700"')+txt(246,292,"ไม่ผ่าน",11,n)+txt(246,308,"สวิตช์",11,n)+txt(353,275,"PE",12,pe,'font-weight="700"');
  b+=panel(17,279,179,130)+device("switch",91,297,74,83)+txt(109,393,"สวิตช์ทางเดียว",12,ink,'text-anchor="middle" font-weight="700"');
  b+=endpoint(58,279,"L",l)+line("M58 290V319",l,4)+dot(58,319,l)+line("M58 319L77 344",l,3)+dot(58,361,l)+line("M58 361V398",l,4)+endpoint(58,409,"L",l);
  b+=txt(68,305,"เข้า",11,l)+txt(68,379,"ออก",11,l);
  if(!many){
   b+=line("M58 420V494",l,5,"8 5")+txt(69,448,"L หลังสวิตช์",12,l,'font-weight="700"');
   b+=panel(15,494,370,130)+endpoint(lx,494,"L",l)+endpoint(nx,494,"N",n)+endpoint(px,494,"PE",pe)+device("lamp",27,510,101,101)+txt(137,547,"หลอดไฟ / โคมไฟ",17,ink,'font-weight="700"')+txt(137,570,"L และ N ไปยังขั้วโคม",12,"#526761")+txt(137,591,"PE เฉพาะโคมที่ต้องต่อสายดิน",11,pe);
  }else{
   const end=474+(count-1)*103;
   b+=line("M58 420V"+end,l,5,"8 5")+txt(69,448,"L หลังสวิตช์",12,l,'font-weight="700"');
   for(let i=0;i<count;i++){
    let y=474+i*103;
    b+=panel(82,y-12,136,86)+line("M58 "+y+"H82",l,4,"7 5")+dot(58,y,l)+line("M236 "+y+"H218",n,4)+dot(236,y,n)+pel("M342 "+y+"H302")+dot(342,y,pe);
    b+=endpoint(82,y,"L",l)+endpoint(218,y,"N",n)+device("lamp",101,y+8,52,52)+txt(160,y+32,String(i+1),14,ink,'font-weight="700"')+centered(281,y+4,"PE",12,pe,true)+txt(249,y+24,"โครงโคม",11,pe)+txt(249,y+40,"ถ้าต้องต่อดิน",10,pe);
   }
  }
 }
 const base=H-103;
 b+=panel(15,base,370,61)+line("M26 "+(base+12)+"H52",l,4)+txt(62,base+16,socket?"L น้ำตาล = สายไฟ":"L น้ำตาล / เส้นประ = หลังสวิตช์",11,l,'font-weight="700"')+line("M26 "+(base+29)+"H52",n,4)+txt(62,base+33,"N ฟ้า = นิวทรัล",11,n,'font-weight="700"')+pel("M26 "+(base+46)+"H52")+txt(62,base+50,"PE เขียว-เหลือง = สายดิน",11,pe,'font-weight="700"');
 b+=txt(15,base+78,"ภาพอุปกรณ์เพื่ออธิบาย ไม่ใช่ตำแหน่งรูต่อสายจริง",11,"#855900",'font-weight="700"')+txt(15,base+94,"ให้ช่างตรวจขั้ว พิกัด และยืนยันว่าตัดแหล่งจ่ายแล้ว",11,"#855900");
 return b+"</g></svg>";
}
function render(){
 const m=models[$("model").value],socket=task==="socket";$("tasks").innerHTML=tasks.map(t=>'<button class="choice '+(task===t.id?"selected":"")+'" data-task="'+t.id+'"><span class="icon">'+icon(t.id)+'</span><span>'+t.title+'</span><span class="tick">'+(task===t.id?"✓":"")+'</span></button>').join("");
 $("modellabel").textContent=socket?"ยี่ห้อ / รุ่นเต้ารับ (ไม่บังคับ)":task==="brk"?"ยี่ห้อ / รุ่นเบรกเกอร์ (ไม่บังคับ)":"ยี่ห้อ / รุ่นสวิตช์ (ไม่บังคับ)";$("origin").parentElement.classList.toggle("hidden",task==="brk");$("quantity").classList.toggle("hidden",task!=="many");$("qty").textContent=qty;
 $("modelstatus").textContent=m?(isVerified(m)?"ผังขั้วยืนยันแล้ว • ตรวจโดย "+m.reviewer:"ยังไม่ยืนยันตำแหน่งรูจริง • ดูผังทั่วไป"):"ใช้ผังหลักการทั่วไปได้ทันที";
 $("heading").textContent=tasks.find(t=>t.id===task).title;
 $("subtitle").textContent=task==="brk"?"งานในตู้เบรกเกอร์":origins[$("origin").value]+(task==="many"?" · "+qty+" ดวง":"");
 $("diagram").innerHTML=diagram();
 let arr=socket?[["l","L น้ำตาล","ต้นทาง → ขั้ว L ของเต้ารับ (ให้ช่างยืนยันขั้ว)"],["n","N ฟ้า","ต้นทาง → ขั้ว N ของเต้ารับ"],["pe","PE เขียว-เหลือง","ต้นทาง → ขั้วสายดินของเต้ารับ"]]:[["l","L น้ำตาล","ต้นทาง → ขั้วไฟเข้าของสวิตช์"] ,["l","L หลังสวิตช์ (เส้นประ)","ขั้วไฟออกของสวิตช์ → ขั้ว L ของหลอดไฟ"],["n","N ฟ้า","ต้นทาง → N ของหลอดไฟโดยตรง ไม่ผ่านสวิตช์"],["pe","PE เขียว-เหลือง","ต้นทาง → จุดต่อดินของโคมที่จำเป็นต้องมีสายดิน ห้ามรวมกับ N"]];
 if(task==="socket"&&$("origin").value!=="breaker")arr=[["l","L น้ำตาล","สายเดิม → ข้อต่อ L ในกล่อง → ปลั๊กใหม่ (และสายสั้นกลับปลั๊กเดิม)"],["n","N ฟ้า","สายเดิม → ข้อต่อ N ในกล่อง → ปลั๊กใหม่ (และสายสั้นกลับปลั๊กเดิม)"],["pe","PE เขียว-เหลือง","สายเดิม → ข้อต่อ PE ในกล่อง → ขั้วดินปลั๊กใหม่ ถ้าไม่มีสายดิน ให้หยุด"]];
 if(task==="two")arr=[["l","L น้ำตาล","ต้นทาง → ขั้วร่วมของสวิตช์ตัวที่ 1"],["l","สายคู่ (เส้นประ)","ขั้วทางเลือก 2 ขั้วของตัวที่ 1 → ขั้วทางเลือก 2 ขั้วของตัวที่ 2 (ชื่อเดียวกันต่อกัน เช่น L1–L1, L2–L2)"],["l","L หลังสวิตช์","ขั้วร่วมของตัวที่ 2 → ขั้ว L ของหลอดไฟ"],["n","N ฟ้า","ต้นทาง → N ของหลอดไฟโดยตรง ไม่ผ่านสวิตช์"],["pe","PE เขียว-เหลือง","ต้นทาง → จุดต่อดินของโคมที่ต้องมีสายดิน ห้ามรวมกับ N"]];
 if(task==="brk")arr=[["l","L น้ำตาล","บัสบาร์ L → เบรกเกอร์ลูกย่อย → วงจรใหม่"],["n","N ฟ้า","บาร์ N → วงจรใหม่ (ไม่ผ่านเบรกเกอร์ 1 โพล)"],["pe","PE เขียว-เหลือง","บาร์ดิน → วงจรใหม่"]];
 $("explain").innerHTML=arr.map((a,i)=>'<div class="wire-row"><span class="wire-num">'+(i+1)+'</span><div class="wire-chip '+a[0]+(a[1].includes("เส้นประ")?" switched":"")+'"></div><div><b>'+a[1]+'</b><span>'+a[2]+'</span></div></div>').join("");
 $("detail").innerHTML=detailHtml(socket,m);$("branchbox").classList.toggle("hidden",task==="brk");$("branch").innerHTML=branchHtml();renderLevel();renderSteps();
}
const kindName={manufacturer:"ผู้ผลิต",shop:"ร้านค้า",user:"ผู้ใช้ใส่เอง"};
function detailHtml(socket,m){
 if(!m&&socket)return '<b>เต้ารับ:</b> ระบุรุ่นและขั้วตามตัวจริง ไม่กำหนดรูจากภาพสัญลักษณ์ รุ่นในรายการยังไม่มีผังขั้วที่ยืนยัน';
 if(!m&&task==="brk")return '<b>เบรกเกอร์ลูกย่อย:</b> พิกัดแอมป์ ต้องเลือกให้เหมาะกับขนาดสายและโหลดของวงจรใหม่ ให้ช่างเป็นผู้เลือกและติดตั้ง';
 if(!m&&task==="two")return '<b>สวิตช์ 2 ทาง:</b> ตัวละ 3 ขั้ว คือ 1 ขั้วร่วม + 2 ขั้วทางเลือก ร้านบางแห่งเรียก "3 ทาง" ต้องดูผังขั้วจริงก่อน';
 if(!m)return '<b>สวิตช์ทั่วไป:</b> มีสองขั้วสำหรับ L เข้าและ L ออก สาย N ไม่เข้าสวิตช์ทางเดียวแบบธรรมดา ต้องตรวจผังขั้วจริงก่อน';
 return '<b>'+esc(m.title)+'</b><p style="margin:4px 0">'+esc(m.spec||"ยังไม่มีข้อมูลพิกัด (ดูที่ตัวอุปกรณ์/กล่อง)")+' · '+(isVerified(m)?"ผังขั้วยืนยันแล้ว":"สถานะ: รอตรวจ ยังไม่มีผังตำแหน่งรูที่ยืนยัน")+'</p>'+docHtml(m)+
  srcList(m).filter(s=>/^https?:\/\//.test(s.url)).map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.label)+' ('+(kindName[s.kind]||"อื่นๆ")+')</a>').join(" · ");
}
// ระดับงาน = ข้อเสนอเบื้องต้นของทีมพัฒนา ยังไม่ผ่านการตรวจโดยช่างที่มีคุณสมบัติ
function levelInfo(){
 const o=$("origin").value;
 if(task==="brk")return{c:"red",t:"ควรให้ช่างทำ",d:"งานเปิดตู้เบรกเกอร์และต่อวงจรใหม่ ใช้ภาพนี้และรายการด้านล่างเตรียมตัวคุยกับช่าง ไม่ควรลงมือเอง"};
 if(o==="breaker")return{c:"red",t:"ควรให้ช่างทำ",d:"งานที่ต้องเปิดตู้เบรกเกอร์หรือเดินวงจรใหม่ ใช้ภาพนี้คุยกับช่างได้ แต่ไม่ควรลงมือเอง"};
 if(task==="two")return{c:"amber",t:"ต้องระวัง",d:"ต้องมีสายระหว่างสวิตช์ 2 จุดครบ และแยกสายคู่ให้ถูก ถ้าสายเดิมไม่พอให้ช่างเดินสายใหม่"};
 if(task==="socket"||o==="socket")return{c:"amber",t:"ต้องระวัง",d:"ต้องมีสายดินจริง และต้องรู้ว่าวงจรเดิมรับโหลดได้เท่าไร ถ้าไม่แน่ใจให้ช่างตรวจก่อนจ่ายไฟ"};
 return{c:"green",t:"ทำเองได้ ถ้าทำตามขั้นปลอดภัย",d:"งานเพิ่มหลอดไฟและสวิตช์จากกล่องพักสายที่ตัดไฟได้"};
}
function renderLevel(){const L=levelInfo();$("level").className="level "+L.c;$("level").innerHTML="<b>"+L.t+"</b> — "+L.d;}
let gate=[0,0,0],done=[];
const gateText=["ปิดเบรกเกอร์ของวงจรนี้แล้ว และติดป้ายห้ามเปิด","วัดแล้ว ไม่มีไฟที่สายทุกเส้นที่จะแตะ (ลองเครื่องวัดกับของที่มีไฟก่อนด้วย)","สีสายที่เห็นตรงกับในภาพ (น้ำตาล = L, ฟ้า = N, เขียว-เหลือง = ดิน) ถ้าไม่ตรง ให้หยุดและเรียกช่าง"];
function stepList(){
 if(task==="brk"){const m=models[$("model").value];return ["เตรียมข้อมูลวงจรใหม่: ใช้ทำอะไร กำลังไฟรวมกี่วัตต์ ระยะสายกี่เมตร ขนาดและชนิดสายที่จะใช้","ถ่ายรูปตู้เบรกเกอร์ (ปิดฝา และเปิดฝาโดยช่าง) กับป้ายยี่ห้อ/รุ่นตู้ ส่งให้ช่าง","ให้ช่างเลือกพิกัดแอมป์และจำนวนโพล"+(m?" (รุ่นที่เลือก: "+m.model_id+(m.amps?" "+m.amps+" A "+m.poles+" โพล":"")+" ยังไม่ได้ตรวจกับเอกสารผู้ผลิต)":"")+" ให้เหมาะกับสายและตู้","ถามช่างว่ารุ่นนี้ใช้กับตู้เดิมได้ไหม (ตู้บางแบบใช้ได้เฉพาะเบรกเกอร์แบบ/ยี่ห้อที่กำหนด)","ถ้าวงจรไปห้องน้ำ ครัว ที่จอดรถ หรือชั้นล่าง ให้ช่างยืนยันเรื่องเครื่องตัดไฟรั่ว 30 mA","ให้ช่างติดตั้งและต่อสายในตู้ แล้วติดป้ายชื่อวงจรบนเบรกเกอร์","หลังช่างทำ: ถ่ายรูปตู้ที่เสร็จแล้วเก็บไว้ และถามช่างว่าเปิดใช้ได้เมื่อไหร่"];}
 const m=models[$("model").value],socket=task==="socket",many=task==="many";
 const dc=modelDoc(m),sch=dc&&dc.sch,model0=!isVerified(m)?[task==="two"?"สวิตช์ 2 ทางรุ่นนี้ยังไม่มีผังขั้วที่ยืนยัน: มี 3 ขั้ว (1 ขั้วร่วม + 2 ขั้วทางเลือก) ดูตัวหนังสือบนตัวสวิตช์หรือคู่มือในกล่อง ห้ามเดา":socket?"เต้ารับรุ่นนี้ยังไม่มีผังขั้วที่ยืนยัน: ดูตัวหนังสือ L / N / ขั้วดิน บนตัวจริงหรือคู่มือในกล่อง ห้ามเดา":"สวิตช์รุ่นนี้ยังไม่มีผังขั้วที่ยืนยัน: ดูตัวหนังสือบนขั้วจริงหรือคู่มือในกล่องว่าขั้วไหนคือ 'เข้า' และ 'ออก' ห้ามเดา"]:[];
 const model=sch?[task==="two"?"ผู้ผลิต ("+dc.doc.manufacturer+") ระบุ: L จากต้นทางเข้า COM ของตัวที่ 1, สายคู่ต่อ L1 กับ L1 และ L2 กับ L2, COM ของตัวที่ 2 ไปหลอด (ตำแหน่งรูจริงดูตัวอักษรบนตัวสวิตช์)":"ผู้ผลิต ("+dc.doc.manufacturer+") ระบุ: ต่อ L จากต้นทางเข้าขั้ว COM และต่อขั้ว L ไปหลอด (ตำแหน่งรูจริงดูตัวอักษรบนตัวสวิตช์)"]:model0;
 const body=task==="two"?[...model,"ต่อสาย L (น้ำตาล) จากต้นทาง เข้าขั้วร่วมของสวิตช์ตัวที่ 1 (ขั้วที่ไม่เหมือนอีก 2 ขั้ว ดูตัวหนังสือบนตัวสวิตช์ ห้ามเดา)","ต่อสายคู่ 2 เส้นระหว่างสวิตช์ จากขั้วทางเลือกทั้ง 2 ของตัวที่ 1 ไปขั้วทางเลือกทั้ง 2 ของตัวที่ 2 จับคู่ขั้วชื่อเดียวกัน (เช่น L1 กับ L1, L2 กับ L2 ตามผังผู้ผลิต Schneider ยี่ห้ออื่นให้ดูผังของรุ่นนั้น) ต้องครบ 2 เส้น ถ้าสายเดิมระหว่างสวิตช์มีไม่พอ ให้ช่างเดินสายใหม่","สีสายคู่ ต้องไม่ใช่ฟ้า (N) หรือเขียว-เหลือง (ดิน) และทำเครื่องหมายปลายสายให้รู้ว่าเส้นไหนคู่กัน","ต่อขั้วร่วมของสวิตช์ตัวที่ 2 ไปขั้ว L ของหลอด","ต่อสาย N (ฟ้า) จากต้นทางไปขั้ว N ของหลอดโดยตรง ไม่ผ่านสวิตช์","ถ้าโคมต้องต่อดิน: ต่อสายเขียว-เหลืองเข้าขั้วดินของโคม ห้ามรวมกับสาย N"]:socket?[...model,($("origin").value==="breaker"?"ให้ช่างไฟต่อวงจรที่ตู้เบรกเกอร์ ส่วนที่เหลือทำหลังช่างยืนยันว่าสายพร้อม":($("origin").value==="socket"?"ติดกล่องต่อสาย (ฝาเปิดดูได้) ใกล้ปลั๊กเดิม ถอดสายเดิมออกจากปลั๊กเดิม ต่อสายเดิม L, N, PE เข้าข้อต่อแยกชุดกัน แล้วต่อสายสั้นจากข้อต่อกลับเข้าปลั๊กเดิม":"เปิดกล่องพักสายเดิม (หรือติดกล่องเพิ่มถ้าแน่น) ต่อสายใหม่ L, N, PE เข้าข้อต่อเดียวกับสายเดิมแต่ละเส้น")),"ต่อสาย L (น้ำตาล) จากข้อต่อ L ในกล่อง เข้าขั้ว L ของเต้ารับใหม่","ต่อสาย N (ฟ้า) จากข้อต่อ N ในกล่อง เข้าขั้ว N ของเต้ารับใหม่","ต่อสาย PE (เขียว-เหลือง) จากข้อต่อ PE เข้าขั้วดินของเต้ารับ ถ้าต้นทางไม่มีสายดิน ห้ามต่อเต้ารับแบบมีขั้วดิน ให้เรียกช่าง","รวมวัตต์ของเครื่องใช้ที่จะเสียบ ต้องไม่เกินที่วงจรเดิมรับได้ ถ้าไม่ทราบ ให้ถามช่าง"]:
  [...model,"ต่อสาย L (น้ำตาล) จากต้นทาง เข้าขั้ว 'เข้า' ของสวิตช์","ต่อสายจากขั้ว 'ออก' ของสวิตช์ ไปขั้ว L ของ"+(many?"หลอดทุกดวง ("+qty+" ดวง ต่อขนานกัน)":"หลอด"),"ต่อสาย N (ฟ้า) จากต้นทาง ไปขั้ว N ของ"+(many?"หลอดทุกดวง":"หลอด")+"โดยตรง ไม่ผ่านสวิตช์","ถ้าโคมต้องต่อดิน: ต่อสายเขียว-เหลืองเข้าขั้วดินของโคม ห้ามต่อรวมกับสาย N"].concat(many?["รวมวัตต์หลอดทุกดวง ต้องไม่เกินพิกัดสวิตช์และวงจรเดิม ถ้าไม่ทราบ ให้ถามช่าง"]:[]);
 return body.concat(["เก็บปลายสายให้เรียบร้อย ไม่มีทองแดงโผล่นอกขั้ว แล้วปิดฝา","เปิดเบรกเกอร์ ทดสอบ ถ้าเบรกเกอร์ตัด มีกลิ่นไหม้ หรืออุปกรณ์ร้อน ให้ปิดเบรกเกอร์ทันทีและเรียกช่าง"]);
}
function renderSteps(){
 const brk=task==="brk",open=brk||gate.every(Boolean),st=stepList();
 $("steps").innerHTML=(brk?'':'<div class="gate"><b>ขั้นปลอดภัย (ต้องติ๊กครบก่อนถึงจะทำต่อ)</b>'+gateText.map((t,i)=>'<label class="chk"><input type="checkbox" data-gate="'+i+'" '+(gate[i]?"checked":"")+'><span>'+t+'</span></label>').join("")+'</div>')+
  '<fieldset class="steps" '+(open?"":"disabled")+'>'+(open?"":'<p class="locked">ติ๊กขั้นปลอดภัยให้ครบเพื่อเปิดขั้นตอน</p>')+st.map((t,i)=>'<label class="chk step"><input type="checkbox" data-step="'+i+'" '+(done[i]?"checked":"")+'><span><b>'+(i+1)+'.</b> '+esc(t)+'</span></label>').join("")+'</fieldset>';
}
function addCustom(){
 const b=$("cbrand").value.trim(),mo=$("cmodel").value.trim(),u=$("curl").value.trim();
 if(!b||!mo){toast("ใส่ยี่ห้อและรุ่นก่อน");return;}
 if(u&&!/^https?:\/\//.test(u)){toast("ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://");return;}
 customList.push({manufacturer:b.slice(0,40),model_id:mo.slice(0,60),device_type:wantType(),url:u.slice(0,300)});
 try{localStorage.setItem("wireplan_custom",JSON.stringify(customList));}catch(e){toast("เก็บในเครื่องไม่ได้ (ใช้ได้เฉพาะครั้งนี้)");}
 buildModels();fillBrands();$("brand").value=b.slice(0,40);fillModels();$("model").value="c"+(customList.length-1);
 $("cbrand").value=$("cmodel").value=$("curl").value="";$("addbox").open=false;render();toast("เพิ่มรุ่นแล้ว (เก็บในเครื่องนี้ ยังไม่ยืนยันขั้ว)");
}
const SRC={
 hb:'<a href="https://thaiyazaki-electricwire.co.th/images/downloadcatalog/_20240253132453Electrical%20Installation%20Book%20(EIT%20Standard%202564)%20Revise%202.pdf" target="_blank" rel="noopener">คู่มือไทย-ยาซากิ (อิง วสท. 2564)</a>',
 colors:'<a href="https://www.se.com/th/en/faqs/FA283236" target="_blank" rel="noopener">Schneider FAQ สีสาย มอก.11-2553</a> · <a href="https://th.rs-online.com/web/content/discovery/ideas-and-advice/cable-color-standards" target="_blank" rel="noopener">RS สีสายตามมาตรฐาน</a>',
 wago:'<a href="https://wago.com/au/installation-terminal-blocks-and-connectors/compact-splicing-connectors/p/221-415" target="_blank" rel="noopener">WAGO 221-415 (ตัวอย่างข้อต่อแบบคันโยก)</a>'
};
const HB="คู่มือการติดตั้งระบบไฟฟ้าอย่างมืออาชีพ (ลือชัย ทองนิล, ไทย-ยาซากิ, อิง วสท. 2564)";
const RULES=[
 ["การต่อสายต้องใช้อุปกรณ์ต่อที่เหมาะสม (หรือบัดกรี/เชื่อม) และปลายที่เปลือยต้องหุ้มฉนวนให้ทนแรงดันเท่าสาย","§1.5.1 หน้า 11"],
 ["ต่อสายได้เฉพาะในกล่องต่อสาย หรือกล่องเต้ารับ/สวิตช์ที่เปิดเข้าถึงได้ ห้ามต่อสายในท่อร้อยสาย","§3.3.1 หน้า 79"],
 ["จุดต่อสายต้องเปิดดูและเข้าถึงได้ตลอดเวลา ห้ามฝังปิดตาย","§3.3.5 หน้า 91, §3.3.6 หน้า 93"],
 ["ข้อต่อแบบ wire nut ใช้กับสายขนาดเท่ากัน และห้ามใช้กับสายทองแดงแบบอ่อน (เส้นฝอย)","รูป 1.10 หน้า 13"],
 ["ท่อร้อยสายต้องต่อดิน แต่ห้ามใช้ท่อแทนสายดิน และสายดินของวงจรเดียวกันให้เดินรวมกับสายของวงจรนั้น","หน้า 80, §3.3.5 หน้า 90"]
];
const common={
 tools:["คีมปอกสาย (ปอกตามความยาวที่ข้างตัวต่อ/ตัวสวิตช์ระบุ)","เครื่องวัดไฟ ใช้ยืนยันว่าไม่มีไฟ ทดสอบกับของที่มีไฟก่อนทุกครั้ง","ป้ายหรือเทปมาร์กปลายสาย"],
 conn:"ข้อต่อสายแบบมีฝาครอบ พิกัดแรงดัน/กระแสไม่ต่ำกว่าวงจร รับขนาดสายที่ใช้ได้ (ตัวอย่าง: WAGO 221-415 แบบคันโยก 5 ช่อง รับสายสูงสุด 4 ตร.มม. ตามหน้าผู้ผลิต) ไม่ใช้วิธีบิดสายแล้วพันเทปอย่างเดียว ถ้าใช้ wire nut ต้องสายขนาดเท่ากันและไม่ใช้กับสายอ่อน [ref รูป 1.10]",
 wire:"สายตาม มอก. 11-2553: L น้ำตาล, N ฟ้า, PE เขียว-เหลือง ขนาดสายให้ช่างกำหนดตามโหลดและเบรกเกอร์ ผมยังไม่มีตารางที่ตรวจแล้ว"
};
const branches={
 junction:{title:"ต่อแยกจากกล่องพักสาย / จุดแยกสายเดิม",
  mat:[common.wire,common.conn,"กล่องพักสายพร้อมฝา ถ้ากล่องเดิมแน่นหรือไม่มีฝา","ท่อหรือรางร้อยสายใหม่"].concat(common.tools),
  steps:["ปิดเบรกเกอร์วงจรนี้ ติดป้ายห้ามเปิด แล้ววัดว่าไม่มีไฟที่สายทุกเส้นในกล่อง","ถ่ายรูปกล่องก่อนแตะสาย","ระบุสาย L, N, PE เดิมจากสี ถ้าสีเป็นแบบเก่า (ดำ แดง ฯลฯ) หรือแยกไม่ได้ ให้หยุด","ร้อยสายใหม่ 3 เส้น (L, N, PE) เข้ากล่อง เหลือปลายพอต่อ (ห้ามต่อสายในท่อ [ref §3.3.1])","ใส่สายใหม่ L เข้าข้อต่อเดียวกับ L เดิม, N กับ N, PE กับ PE ห้ามปนสี ปลายเปลือยต้องไม่โผล่นอกข้อต่อ [ref §1.5.1]","ดึงสายแต่ละเส้นเบาๆ เช็กว่าไม่หลุดและไม่เห็นทองแดงโผล่","จัดสายเข้ากล่อง ปิดฝาแบบเปิดดูได้ ไม่ฉาบปิดทับ [ref §3.3.5] ติดป้ายว่ามีการต่อพ่วง","เปิดเบรกเกอร์ ทดสอบ ถ้าเบรกเกอร์ตัดหรืออุปกรณ์ร้อน ปิดทันที"],
  stop:["กล่องซ่อนอยู่ในฝ้า/ผนังปิดตาย หรือเข้าถึงไม่ได้ (จุดต่อสายต้องเข้าถึงได้ [ref §3.3.5])","ฉนวนกรอบ แตก เปลี่ยนสี มีรอยไหม้","สีสายไม่ตรงมาตรฐาน หรือแยกไม่ออกว่าเส้นไหนเป็น L","ไม่มีสายดินในกล่อง","ไม่รู้ขนาดสาย เบรกเกอร์ หรือโหลดรวมของวงจร","เปิดเบรกเกอร์แล้วตัดทันที"]},
 socket:{title:"ต่อแยกจากวงจรปลั๊ก / เต้ารับเดิม",
  mat:["ทุกอย่างเหมือนต่อจากกล่องพักสาย","สายสั้นสำหรับต่อเข้าขั้วเต้ารับ (หางหมู) ขนาดเท่าสายเดิม","เครื่องทดสอบเต้ารับ (ถ้ามี) ใช้ดูว่าสายดินต่ออยู่จริง"].concat(common.tools),
  steps:["ปิดเบรกเกอร์วงจรปลั๊กนั้น ติดป้าย แล้ววัดว่าไม่มีไฟที่เต้ารับ","ถอดเต้ารับเดิมออกจากกล่อง ถ่ายรูปสายที่ต่ออยู่ ดูว่ามี L, N, PE ครบและสีถูก","ไม่เสียบสายใหม่เพิ่มในขั้วเดียวกับสายเดิม (ขั้วส่วนใหญ่ออกแบบรับขั้วละ 1 เส้น ให้เช็กคู่มือรุ่นนั้น)","ติดกล่องต่อสายใหม่ (ฝาเปิดดูได้) ใกล้ปลั๊กเดิม หรือใช้กล่องปลั๊กเดิมถ้ากว้างพอ [ref §3.3.1] ต่อสายเดิมแต่ละเส้นเข้าข้อต่อ แล้วแยกสายสั้นจากข้อต่อไปขั้วเต้ารับเดิม อีกเส้นไปปลั๊กใหม่ (L, N, PE ใช้ข้อต่อแยกกัน)","เช็กว่าโหลดรวม (ปลั๊กเดิม + จุดใหม่) ไม่เกินเบรกเกอร์ ถ้าไม่แน่ใจให้ถามช่าง","เก็บสายเข้ากล่องโดยไม่พับ/ดันแรง ถ้ากล่องแน่นให้ใช้กล่องลึกขึ้นหรือเรียกช่าง","ติดเต้ารับกลับ เปิดเบรกเกอร์ ทดสอบด้วยเครื่องทดสอบเต้ารับ"],
  stop:["เต้ารับเดิมไม่มีสายดิน หรือขั้วดินไม่ได้ต่อจริง","วงจรเดิมมีเครื่องใช้กำลังสูง (เครื่องทำน้ำอุ่น แอร์ เตาไฟฟ้า ตู้แช่ในร้าน)","เต้ารับหรือฝาอุ่น มีรอยไหม้ เปลี่ยนสี","จุดเปียก (ห้องน้ำ ครัว นอกอาคาร) ที่ไม่มีเครื่องตัดไฟรั่ว 30 mA","กล่องแน่นจนใส่ข้อต่อไม่ได้ และไม่มีที่ติดกล่องเพิ่ม"]},
 breaker:{title:"ต่อจากเบรกเกอร์ในตู้",
  mat:["เบรกเกอร์ลูกย่อยที่ช่างยืนยันว่าเข้ากับตู้เดิม","สายและท่อตามที่ช่างกำหนด","ป้ายชื่อวงจร"],
  steps:["ให้ช่างไฟที่มีคุณสมบัติเป็นผู้ทำทั้งหมด","เตรียมข้อมูลให้ช่าง: อุปกรณ์ที่จะใช้ วัตต์รวม ระยะสาย","ให้ช่างเลือกแอมป์ โพล และสายเอง","ให้ช่างติดป้ายชื่อวงจรและถ่ายรูปตู้หลังเสร็จ"],
  stop:["งานนี้ไม่แนะนำให้ลงมือเอง"]}
};
function branchHtml(){
 const o=$("origin").value,b=branches[o];if(!b)return "";
 const ul=x=>'<ul style="margin:4px 0 10px;padding-left:20px">'+x.map(i=>"<li>"+esc(i)+"</li>").join("")+"</ul>";
 return '<b>'+esc(b.title)+'</b><p class="mini" style="margin:4px 0 8px">ข้อที่มี [ref] อ้างอิงจาก "'+HB+'" (ฉบับอ่านฟรีของผู้ผลิตสายไฟ ไม่ใช่ตัวมาตรฐาน วสท. เอง ตัวหนังสือมีตกหล่นบางส่วน) ข้ออื่นเป็นหลักทั่วไปที่ยังไม่มีแหล่ง และทั้งหมดยังไม่ผ่านช่างตรวจ</p>'+(o==="breaker"?"":'<b>หลักเกณฑ์ที่อ้างอิงได้</b><ul style="margin:4px 0 10px;padding-left:20px">'+RULES.map(r=>"<li>"+esc(r[0])+" <span class=\"mini\">[ref "+esc(r[1])+"]</span></li>").join("")+"</ul>")+'<b>วัสดุและเครื่องมือ</b>'+ul(b.mat)+'<b>ขั้นตอน</b><ol style="margin:4px 0 10px;padding-left:22px">'+b.steps.map(i=>"<li>"+esc(i)+"</li>").join("")+"</ol>"+'<div class="warning" style="margin:0 0 8px"><b>หยุดและเรียกช่าง ถ้า:</b>'+ul(b.stop)+"</div>"+'<p class="mini">อ้างอิง: '+SRC.hb+" · "+SRC.colors+" · "+SRC.wago+"</p>";
}
function toast(t){$("toast").textContent=t;$("toast").style.display="block";setTimeout(()=>$("toast").style.display="none",2500);}
function download(b,name){let u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);}
function png(){return new Promise((resolve,reject)=>{let svg=diagram(),u=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"})),im=new Image();im.onload=()=>{try{let c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext("2d").drawImage(im,0,0,c.width,c.height);c.toBlob(b=>{URL.revokeObjectURL(u);b?resolve(b):reject()},"image/png")}catch(e){URL.revokeObjectURL(u);reject(e)}};im.onerror=()=>{URL.revokeObjectURL(u);reject()};im.src=u;});}
async function output(share){try{let b=await png(),f=new File([b],"wireplan.png",{type:"image/png"});if(share&&navigator.canShare?.({files:[f]})){await navigator.share({files:[f],title:"WirePlan ผังหลักการ"});return;}download(b,"wireplan.png");toast(share?"บันทึกภาพแล้ว แนบใน LINE ได้":"บันทึกภาพ PNG แล้ว");}catch(e){if(e?.name!=="AbortError")toast("ส่งออกไม่สำเร็จ ลองอีกครั้ง");}}
$("tasks").onclick=e=>{let b=e.target.closest("[data-task]");if(b){task=b.dataset.task;gate=[0,0,0];done=[];fillBrands();render();}};
$("origin").onchange=()=>{gate=[0,0,0];done=[];render()};$("model").onchange=render;$("brand").onchange=()=>{fillModels();render();};$("addmodel").onclick=addCustom;$("minus").onclick=()=>{qty=Math.max(2,qty-1);render()};$("plus").onclick=()=>{qty=Math.min(12,qty+1);render()};$("steps").onchange=e=>{const t=e.target;if(t.dataset.gate!==undefined)gate[+t.dataset.gate]=t.checked?1:0;if(t.dataset.step!==undefined)done[+t.dataset.step]=t.checked;renderSteps();};$("view").onclick=()=>$("result").scrollIntoView({block:"start"});$("save").onclick=()=>output(false);$("share").onclick=()=>output(true);$("zoom").onclick=()=>{let d=document.createElement("div");d.className="zoom";d.innerHTML='<button class="secondary">ปิดภาพขยาย</button>'+diagram();d.querySelector("button").onclick=()=>d.remove();document.body.append(d);};fillBrands();render();