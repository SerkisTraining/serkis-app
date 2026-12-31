// Prova di planSet / visibilità cliente con fogli e Notion finti: node tools/test_plan.js
const fs=require("fs"),vm=require("vm"),path=require("path");
const src=fs.readFileSync(path.join(__dirname,"../backend/Code.gs"),"utf8");
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log("NO  "+m)}else console.log("ok  "+m)};
function world(today){
  const files={},cache={};let gidN=100;const notion={};
  function Sheet(name,v,ss){this.n=name;this.v=v;this.g=gidN++;this.ss=ss}
  Sheet.prototype={getName(){return this.n},setName(x){this.n=x;return this},getSheetId(){return this.g},getLastRow(){return this.v.length},getLastColumn(){return Math.max(0,...this.v.map(r=>r.length))},deleteRow(i){this.v.splice(i-1,1)},
    getRange(r,c,nr=1,nc=1){const S=this;if(typeof r==="string")return{setNumberFormat(){return this}};return{getDisplayValues:()=>Array.from({length:nr},(_,i)=>Array.from({length:nc},(_,j)=>String((S.v[r-1+i]||[])[c-1+j]??""))),getDisplayValue(){return this.getDisplayValues()[0][0]},getValues(){return this.getDisplayValues()},
      setNumberFormat(){return this},setValue(x){return this.setValues([[x]])},setValues(m){m.forEach((row,i)=>{while(S.v.length<r+i)S.v.push([]);row.forEach((x,j)=>{const R=S.v[r-1+i];while(R.length<c+j)R.push("");R[c-1+j]=String(x)})});return this},
      getRichTextValues:()=>Array.from({length:nr},()=>Array.from({length:nc},()=>null)),getFormulas:()=>Array.from({length:nr},()=>Array(nc).fill("")),getNotes:()=>Array.from({length:nr},()=>Array(nc).fill(""))}}};
  const SS=id=>({getId:()=>id,getName:()=>id,getUrl:()=>"u/"+id,getSheets:()=>files[id],getSheetByName:n=>files[id].find(s=>s.n===n)||null,insertSheet(n){const s=new Sheet(n,[]);files[id].push(s);return s}});
  const C={console,Logger:{log(){}},Session:{getEffectiveUser:()=>({getEmail:()=>"x"})},MailApp:{sendEmail(){}},
    SpreadsheetApp:{openById(id){if(!files[id])throw new Error("file "+id);return SS(id)},flush(){}},DriveApp:{getFileById:id=>({getDateCreated:()=>new Date(files[id].created||0)})},
    CacheService:{getScriptCache:()=>({get:k=>cache[k]||null,put(k,v){cache[k]=v},remove(k){delete cache[k]},removeAll(L){L.forEach(k=>delete cache[k])}})},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},PropertiesService:{getScriptProperties:()=>({getProperty:()=>"k"})},
    Utilities:{formatDate:(d,z,f)=>{const p=n=>String(n).padStart(2,"0");return f==="yyyy-MM-dd"?d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()):p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()},getUuid:()=>"a".repeat(32)}};
  vm.createContext(C);vm.runInContext(src+`
;todayIso_=function(){return "${today}"};
notion_=function(p,m,b){const id=p.split("/").pop(),P=__N[id];if(m==="patch"){const q=b.properties;if(q["Data inizio"])P.start=q["Data inizio"].date.start;if(q["Durata scheda"])P.dur=q["Durata scheda"].select.name;return{code:200,json:{}}}
 return{code:200,json:{properties:{"Nome Cognome":{type:"title",title:[{plain_text:"Mario Prova"}]},"Training Program":{type:"url",url:P.link},"Data inizio":{type:"date",date:{start:P.start}},"Durata scheda":{type:"select",select:{name:P.dur}}}}}};
cellLinks_=function(){return{}};this.api={planSet_,draftSet_,clientSheet_,CLIENT_ACTIONS,NID:CONFIG.NOTES_ID,CL_COLS,BZ_COLS,PS_COLS,athletes_};`.replace(/__N/g,"NN"),Object.assign(C,{NN:notion}));
  const A=C.api;files[A.NID]=[new Sheet("Note",[["id"]])];
  const tab=(id,name,start,weeks,fb)=>{const it=s=>s.split("-").reverse().join("/");const s=new Sheet(name,[["SERKISTRAINING"],["Mario Prova","","",weeks+" settimane   ·   "+(start?it(start)+" - fine":"data inizio DA DEFINIRE")],[],["G1","ESERCIZIO","SCHEMA E REST","NOTE","FEEDBACK"],["1","Panca","4x6 70kg","",fb||""]]);(files[id]=files[id]||[]).push(s);return s};
  const TK="t".repeat(28);
  const client=()=>{const s=new Sheet("Clienti",[A.CL_COLS,[TK,"at","Mario Prova","si","si","no"]]);files[A.NID].push(s)};client();
  const draft=(id,sh,start,weeks,pub,ps,pd)=>{let b=files[A.NID].find(s=>s.n==="Bozze");if(!b){b=new Sheet("Bozze",[A.BZ_COLS]);files[A.NID].push(b)}b.v.push(["at","Mario Prova",id,String(sh.g),sh.n,"scheda",start,String(weeks),"x","","",pub?"x":"",ps||"",pd||""]);return b};
  return{A,files,notion,tab,draft,head:s=>s.v[1][3],load:()=>A.CLIENT_ACTIONS.c_load({token:TK}),save:o=>A.CLIENT_ACTIONS.c_save(Object.assign({token:TK},o)),link:id=>"https://docs.google.com/spreadsheets/d/"+id+"/edit",Sheet};
}
const F="F".repeat(30),G="G".repeat(30);
{ // 1 · aggiungo una settimana, nessuna scheda dopo
  const W=world("2026-12-30"),s=W.tab(F,"S1","2026-12-07",5,"S1  │  ok\nS4  │  RPE 8 (duro) · tecnica pulita");W.notion.at={start:"2026-12-07",dur:"5 set",link:W.link(F)};
  const r=W.A.planSet_({athleteId:"at",src:"coach",sheetId:F,gid:String(s.g),start:"2026-12-07",weeks:6});
  ok(/^6 settimane.*07\/12\/2026 - 17\/01\/2027/.test(W.head(s)),"1 intestazione: "+W.head(s));ok(W.notion.at.dur==="6 set"&&W.notion.at.start==="2026-12-07","1 Notion 6 set");
  ok(W.load().dur===6,"1 il cliente vede 6 settimane");ok(/S4 .*RPE 8/.test(s.v[4][4]),"1 feedback intatti")}
{ // 2 · settimana in più con scheda nuova già visibile: si sposta, il cliente la può aprire subito
  const W=world("2026-12-30"),n=W.tab(F,"Nuova","2027-01-11",6),s=W.tab(F,"S1","2026-12-07",5);W.notion.at={start:"2027-01-11",dur:"6 set",link:W.link(F)};const b=W.draft(F,n,"2027-01-11",6,true,"2026-12-07","5 set");
  let d=W.load();ok(d.sheet.tab==="S1"&&d.next.start==="2027-01-11"&&d.next.sheet&&d.next.sheet.tab==="Nuova","2 cliente: in corso S1, nuova apribile prima dell'inizio");
  const r=W.A.planSet_({athleteId:"at",src:"coach",sheetId:F,gid:String(s.g),start:"2026-12-07",weeks:6});d=W.load();
  ok(d.dur===6&&d.next.start==="2027-01-18","2 la nuova slitta al 18/01, in corso di 6: "+d.dur+" "+d.next.start);ok(W.notion.at.start==="2027-01-18"&&/18\/01\/2027/.test(W.head(n)),"2 Notion e foglio della nuova allineati");
  ok(b.v[1][6]==="2027-01-18"&&b.v[1][13]==="6","2 registro Bozze allineato");
  ok(W.save({sheetId:F,tab:"Nuova",row:5,col:5,week:1,text:"RPE 7 (medio) · tecnica pulita"}).ok===true,"2 il cliente può compilare la nuova prima dell'inizio");
  W.A.planSet_({athleteId:"at",src:"coach",sheetId:F,gid:String(s.g),start:"2026-12-07",weeks:5});ok(W.load().next.start==="2027-01-11","2 tolgo la settimana: torna all'11/01");
  W.A.draftSet_({sheetId:F,gid:String(n.g),publish:false});d=W.load();ok(!d.next&&W.notion.at.start==="2026-12-07","2 nascondo: il cliente non la vede più, Notion torna alla scheda in corso")}
{ // 3 · bozza nascosta: si sposta ma resta nascosta
  const W=world("2026-12-30"),n=W.tab(F,"Nuova","2027-01-11",6),s=W.tab(F,"S1","2026-12-07",5);W.notion.at={start:"2026-12-07",dur:"5 set",link:W.link(F)};W.draft(F,n,"2027-01-11",6,false);
  W.A.planSet_({athleteId:"at",src:"coach",sheetId:F,gid:String(s.g),start:"2026-12-14",weeks:5});
  ok(/18\/01\/2027/.test(W.head(n))&&W.notion.at.start==="2026-12-14"&&!W.load().next,"3 bozza spostata e ancora nascosta");
  W.A.draftSet_({sheetId:F,gid:String(n.g),publish:true});const d=W.load();ok(W.notion.at.start==="2027-01-18"&&d.next.sheet&&d.start==="2026-12-14","3 mostrata: usa la data nuova, il cliente la vede subito")}
{ // 4 · scheda nuova in un altro file
  const W=world("2026-12-30"),s=W.tab(F,"S1","2026-12-07",5),n=W.tab(G,"Due","2027-01-11",6);W.files[F].created=1;W.files[G].created=2e12;W.notion.at={start:"2027-01-11",dur:"6 set",link:W.link(F)+" "+W.link(G)};
  W.files[W.A.NID].push(new W.Sheet("Passaggi",[W.A.PS_COLS,["x","at","Mario Prova",F,String(s.g),"2026-12-07","5",G,"2027-01-11","6"]]));
  W.A.planSet_({athleteId:"at",src:"coach",sheetId:F,gid:String(s.g),start:"2026-12-07",weeks:6});let d=W.load();
  ok(d.sheet.tab==="S1"&&d.dur===6&&d.next.start==="2027-01-18"&&!d.next.sheet,"4 file diverso: slitta, non apribile finché non la mostri: "+d.dur+" "+(d.next&&d.next.start));
  W.A.draftSet_({sheetId:G,gid:String(n.g),athleteId:"at",publish:true});d=W.load();ok(d.next&&d.next.sheet&&d.next.sheet.tab==="Due","4 mostrata: il cliente la apre")}
{ // 5 · cambio inizio della sola scheda nuova; data da definire
  const W=world("2026-12-30"),n=W.tab(F,"Nuova",null,6),s=W.tab(F,"S1","2026-11-23",5);W.notion.at={start:"2026-11-23",dur:"5 set",link:W.link(F)};
  W.A.planSet_({athleteId:"at",src:"coach",sheetId:F,gid:String(n.g),start:"2027-01-04",weeks:6});ok(/04\/01\/2027/.test(W.head(n))&&/23\/11\/2026/.test(W.head(s)),"5 scritta la data su DA DEFINIRE, la vecchia non cambia");ok(W.notion.at.start==="2027-01-04","5 Notion")}
{ // 6 · anno sbagliato in un foglio vecchio (28/09/2926): non è una scheda futura e non finisce in Notion
  const W=world("2026-12-31"),s=W.tab(F,"S2","2026-11-16",6),v=W.tab(F,"Vecchia","2926-09-28",6);W.notion.at={start:"2026-11-16",dur:"9 set",link:W.link(F)};
  const h=W.head(v),r=W.A.planSet_({athleteId:"at",src:"coach",sheetId:F,gid:String(s.g),start:"2026-11-23",weeks:9,oldStart:"2026-11-16",oldWeeks:9});
  ok(W.notion.at.start==="2026-11-23"&&W.notion.at.dur==="9 set"&&!r.moved.length&&W.head(v)===h,"6 anno impossibile ignorato: Notion "+W.notion.at.start);ok(!W.load().next,"6 il cliente non vede schede inventate")}
{ // 7 · Notion dice 8 settimane, il foglio 6: rimandando di una settimana la successiva si sposta di 7 giorni, non di 21
  const W=world("2026-12-31"),n=W.tab(F,"Nuova","2027-01-11",6),s=W.tab(F,"S1","2026-11-16",6);W.notion.at={start:"2026-11-16",dur:"8 set",link:W.link(F)};W.draft(F,n,"2027-01-11",6,false);
  W.A.planSet_({athleteId:"at",src:"coach",sheetId:F,gid:String(s.g),start:"2026-11-23",weeks:8,oldStart:"2026-11-16",oldWeeks:8});
  ok(/18\/01\/2027/.test(W.head(n)),"7 la successiva slitta di 7 giorni: "+W.head(n));ok(/^8 settimane.*23\/11\/2026/.test(W.head(s))&&W.notion.at.start==="2026-11-23","7 foglio e Notion riallineati")}
{ // 8 · template con durata e data in celle separate, e foglio MODELLO senza data (caso reale del 31/12/2026)
  const W=world("2026-12-31"),m=W.tab(F,"MODELLO",null,6),s=W.tab(F,"P2","2026-11-16",6);m.v[1][3]="6 settimane";s.v[1][3]="6 settimane";s.v[1][4]="16/11/2026";W.notion.at={start:"2026-11-09",dur:"8 set",link:W.link(F)};
  ok(W.load().sheet.tab==="P2","8 il MODELLO non si apre mai");
  const r=W.A.planSet_({athleteId:"at",src:"coach",sheetId:F,gid:String(s.g),start:"2026-12-07",weeks:7,oldStart:"2026-11-09",oldWeeks:8}),d=W.load();
  ok(r.header&&s.v[1][3]==="7 settimane"&&s.v[1][4]==="07/12/2026","8 celle separate aggiornate: "+s.v[1][3]+" "+s.v[1][4]);ok(d.sheet.tab==="P2"&&d.start==="2026-12-07"&&d.dur===7,"8 cliente: "+d.sheet.tab+" "+d.start)}
{ // 9 · "DATA:" e "DURATA SCHEDA:"; durata senza data
  const W=world("2026-12-31"),s=W.tab(F,"P1","2026-10-01",6);s.v[1][3]="DATA: 01/10/2026";s.v[1][4]="DURATA SCHEDA: 6 settimane";W.notion.at={start:"2026-10-01",dur:"6 set",link:W.link(F)};
  W.A.planSet_({athleteId:"at",src:"coach",sheetId:F,gid:String(s.g),start:"2026-12-07",weeks:5});ok(s.v[1][3]==="DATA: 07/12/2026"&&s.v[1][4]==="DURATA SCHEDA: 5 settimane","9 "+s.v[1][3]+" | "+s.v[1][4]);
  const X=world("2026-12-31"),q=X.tab(F,"P1","2026-11-23",6);q.v[1][3]="6 settimane";X.notion.at={start:"2026-11-23",dur:"7 set",link:X.link(F)};X.A.planSet_({athleteId:"at",src:"coach",sheetId:F,gid:String(q.g),start:"2026-11-30",weeks:6});ok(/^6 settimane.*30\/11\/2026 - 10\/01\/2027/.test(q.v[1][3]),"9 senza data: "+q.v[1][3])}
console.log(fails?fails+" PROVE FALLITE":"TUTTO OK");process.exit(fails?1:0);
