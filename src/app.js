(function(){
"use strict";
const VERSION="3.9";
const NOTES_ID="1jzW0uELNty_8Dx0AWhwJXzg7YObm6Nr_fYbNlP0Z3mo";
const NOTES_URL="https://docs.google.com/spreadsheets/d/"+NOTES_ID+"/edit";
const DS_COACH="collection://264112d7-0f3d-80c1-9340-000bfe370a29";
const DS_VF="collection://800b8a16-6f27-4a04-984f-3f9e2ce7f640";
const DEFAULT_BACKEND="https://script.google.com/macros/s/AKfycbw3n7F9-MfjAbRasuj6DICyN_plOyC8MxJOcryWQ8uayT1CxiTFtDRiDg9gV7OdsUMv/exec";
const CRUSCOTTO_URL="https://claude.ai/artifact/5R9e198gvYnQpQsJW7d2K9";
const IN_CLAUDE=!!(window.claude&&typeof window.claude.use==="function");
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const store={
  get(k,d){try{const v=localStorage.getItem("serkis:"+k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem("serkis:"+k,JSON.stringify(v))}catch(e){}},
  del(k){try{localStorage.removeItem("serkis:"+k)}catch(e){}}
};
const ICON={
  ext:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>',
  link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20l1.4-4.2A8 8 0 1 1 8.6 19z"/></svg>',
  sheet:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  test:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/></svg>',
  notion:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 16V8l6 8V8"/></svg>',
  msg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  copy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="11" height="11" rx="1"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/></svg>'
};

/* ================= stato ================= */
const S={
  mode:IN_CLAUDE?"claude":"app",adapter:null,cfg:null,
  athletes:[],sheets:{},notes:[],notesState:"idle",notesErr:null,
  files:{},tests:{},bodies:{},hist:{},ai:{},alt:{},sessSel:{},pickTab:{},
  view:"oggi",calM:null,sel:null,tab:"panoramica",prev:"oggi",fbf:"tutti",todoAll:false,oggiTab:store.get("oggiTab","s"),oggiFbf:"tutto",menu:false,fbPrevSeen:null,
  filter:{sede:"all",stato:"attivi",focus:null,q:""},sort:"urgenza",
  load:{state:"idle",err:null,at:null},edit:null,editErr:null,saving:false,
  templates:null,tplErr:null,nSchema:null,nSchemaErr:null,nSchemaLoading:false,nuovo:null,created:null,creating:false,createErr:null,
  drafts:{},extra:{},nav:0,delArm:null,unlinkArm:false,setupErr:null,setupBusy:false,
  clients:{},gest:{},bozze:[],ftabs:{},oggiOwn:store.get("oggiOwn","tutti"),clientsState:"idle",clientOpen:false,clientBusy:false,fbLog:[],fbView:{mode:"week",week:null,day:0},pinned:{}
};
function applyTheme(t){document.documentElement.dataset.theme=t||"light";const m=document.querySelector('meta[name="theme-color"]');if(m)m.content="#131B2C"}
applyTheme(store.get("theme","light"));
function applyCols(){document.body.classList.toggle("cols-off",!!store.get("colsOff",false))}
function applyRail(){const m=!!store.get("railMini",true);document.body.classList.toggle("rail-mini",m);const b=document.querySelector(".rail-toggle");if(b){b.setAttribute("aria-label",m?"Apri la barra laterale":"Chiudi la barra laterale");b.setAttribute("aria-expanded",String(!m))}
  document.querySelectorAll(".tb").forEach(t=>{const l=t.querySelector("span:not(.pl)");if(l)t.title=m?l.textContent:""})}
document.addEventListener("DOMContentLoaded",()=>{applyRail();applyCols()});if(document.readyState!=="loading")setTimeout(()=>{applyRail();applyCols()},0);
(function(){const p=store.get("prefs",{});if(p.sede)S.filter.sede=p.sede;if(p.stato)S.filter.stato=p.stato;if(p.sort)S.sort=p.sort;if(p.tab)S.tab=p.tab})();
function savePrefs(){store.set("prefs",{sede:S.filter.sede,stato:S.filter.stato,sort:S.sort,tab:S.tab})}

/* ================= date ================= */
function pd(s){if(!s)return null;const m=String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);return m?new Date(+m[1],+m[2]-1,+m[3]):null}
function today(){const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())}
function addDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x}
const p2=n=>String(n).padStart(2,"0");
function fd(d){return d?p2(d.getDate())+"/"+p2(d.getMonth()+1):"—"}
function fdy(d){return d?fd(d)+"/"+d.getFullYear():"—"}
function iso(d){return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate())}
function parseIt(s){const m=String(s||"").match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);if(!m)return null;let y=+m[3];if(y<100)y+=2000;const d=new Date(y,+m[2]-1,+m[1]);return isNaN(d)?null:d}
function anyDate(s){if(!s)return null;s=String(s);if(/^\d{4}-\d{2}-\d{2}/.test(s)){const d=new Date(s);return isNaN(d)?pd(s):new Date(d.getFullYear(),d.getMonth(),d.getDate())}const a=parseIt(s);if(a)return a;const d=new Date(s);return isNaN(d)?null:new Date(d.getFullYear(),d.getMonth(),d.getDate())}
const GIORNI=["domenica","lunedì","martedì","mercoledì","giovedì","venerdì","sabato"];
const MESI=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
function weekInfo(start,dur){
  if(!start)return null;
  const days=Math.round((today()-start)/86400000);
  if(days<0)return{future:true,days,week:0,dur,end:dur?addDays(start,dur*7-1):null,scad:null};
  const week=Math.floor(days/7)+1,end=dur?addDays(start,dur*7-1):null;let scad=null;
  if(dur){
    if(week>dur)scad={level:"bad",label:"Scaduta da "+(days-dur*7+1)+" gg",rank:0};
    else if(week===dur)scad={level:"bad",label:"Ultima settimana",rank:1};
    else if(week===dur-1)scad={level:"warn",label:"Penultima settimana",rank:2};
  }
  return{week,dur,end,scad,days};
}

/* ================= atleti ================= */
function nid(u){const s=String(u||"").replace(/-/g,"");const m=s.match(/([0-9a-f]{32})/i);return m?m[1].toLowerCase():null}
function linksOf(v){
  if(v==null)return[];let s=typeof v==="string"?v:JSON.stringify(v);
  if(/%2F/i.test(s))s=s.replace(/[^"\s,\]\[]+/g,m=>{if(!/%[0-9A-F]{2}/i.test(m))return m;try{return decodeURIComponent(decodeURIComponent(m))}catch(e){try{return decodeURIComponent(m)}catch(x){return m}}});
  const out=[],re=/spreadsheets\/d\/([A-Za-z0-9_-]{20,})([^"\s,\]]*)/g;let m;
  while((m=re.exec(s))){const g=(m[2].match(/[#&?]gid=(\d+)/)||[])[1]||null;const ex=out.find(x=>x.id===m[1]);if(ex){if(g)ex.gid=g}else out.push({id:m[1],gid:g})}
  return out;
}
function sheetIdOf(v){const l=linksOf(v);return l.length?l[0].id:null}
function slugOf(n){return norm(n).replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"atleta"}
function sedeOf(tag,src){if(src==="vf")return"kineva";tag=String(tag||"");return /STENIKA/i.test(tag)?"stenika":/ONLINE|MESI/i.test(tag)?"online":"altro"}
function fromCoachRow(r){
  return{src:"coach",id:nid(r.url),name:String(r["Nome Cognome"]||"Senza nome").trim(),tag:String(r["Multi-select"]||""),
    status:r["Status programma"]||"—",start:r["date:Data inizio:start"]||null,dur:parseInt(r["Durata scheda"],10)||null,
    subStart:r["date:Inizio abbonamento:start"]||null,sheetLinks:linksOf(r["Training Program"]),
    notionUrl:r.url,analisiUrl:r["Analisi allenamento"]||null};
}
function fromVFRow(r){
  return{src:"vf",id:nid(r.url),name:String(r["Nome Cognome"]||"Senza nome").trim(),tag:"Kineva",status:r["Stato"]||"—",
    start:r["date:Inizio programma:start"]||null,dur:null,firstEval:r["date:Data prima valutazione:start"]||null,
    sheetLinks:linksOf(r["Scheda"]),valId:sheetIdOf(r["Valutazione"]),notionUrl:r.url,videoUrl:r["Cartella video Drive"]||null};
}
const SEDE={stenika:"Stenika",online:"Online",kineva:"Kineva",altro:"Da classificare"};
function finalize(list){
  const used={};
  return list.filter(a=>a&&a.id).map(a=>{
    if(!a.sheetLinks)a.sheetLinks=a.sheetId?[{id:a.sheetId,gid:a.sheetGid||null}]:[];
    if(!a.sheetId&&a.sheetLinks.length){const l=a.sheetLinks[a.sheetLinks.length-1];a.sheetId=l.id;a.sheetGid=l.gid}
    if(a.sheetId&&!a.sheetGid){const l=a.sheetLinks.find(x=>x.id===a.sheetId);if(l)a.sheetGid=l.gid}
    a.sede=sedeOf(a.tag,a.src);a.startD=pd(a.start);a.subD=pd(a.subStart);a.evalD=pd(a.firstEval);
    a.wk=weekInfo(a.startD,a.dur);a.active=a.status!=="Fine collaborazione";
    // scheda nuova già creata ma con inizio futuro: "run" è quella che l'atleta sta ancora facendo (dal backend)
    if(a.run&&a.run.start){a.runD=pd(a.run.start);a.runWk=weekInfo(a.runD,a.run.dur)}else{a.run=null;a.runWk=null}
    let s=slugOf(a.name);if(used[s])s+="-"+(a.src==="vf"?"kineva":++used[s]);used[s]=1;a.slug=s;
    a.ini=a.name.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase();
    return a;
  });
}
function linkIds(a){const ids=(a.sheetLinks||[]).map(l=>l.id);if(a.sheetId&&!ids.includes(a.sheetId))ids.push(a.sheetId);return ids}
const NOT_SCHEDA=/(foglio ore|modulo|anagrafica|trattament|massagg|fattura|\bore_|\bsergio\b|layout|\bprove\b|copia di|copy of)/;
function surname(n){const p=String(n).trim().split(/\s+/);return p[p.length-1]||n}
const byId=id=>S.athletes.find(a=>a.id===id);

/* ================= lettura fogli ================= */
// Riconosce: template Serkis (G1 · ESERCIZIO · SCHEMA E REST · NOTE · FEEDBACK S1–S6),
// schede vecchie (GIORNO N · ESERCIZIO - SERIE x REP/TEMPO con esercizio e schema nella stessa cella,
// feedback ➊–➏ anche su colonne senza intestazione, oppure colonne "Sett #N"), schede VF, test e valutazioni.
function isHdrCell(c){const u=String(c||"").trim().toUpperCase();return u==="VOCE"||(u.startsWith("ESERCIZIO")&&u.length<=40)}
function colKey(label){
  const u=label.toUpperCase().trim();
  if(u.startsWith("ESERCIZIO"))return /SERIE|REP|SCHEMA/.test(u)?"exs":"ex";
  if(u==="VOCE")return"ex";
  if(u.startsWith("SCHEMA")||/^(SET|SERIE)\s*[X×]\s*(REP|RIP)/.test(u))return"schema";if(u.startsWith("NOTE"))return"note";if(u.startsWith("FEEDBACK"))return"fb";
  if(/^SETT(IMANA)?\.?\s*#?\s*\d+$/.test(u))return"fb";
  if(u==="DATI CLIENTE")return"cli";if(u==="DA SEGNARE")return"seg";if(u==="N°"||u==="N")return"num";
  if(u.startsWith("PROTOCOLLO"))return"prot";if(u.startsWith("RISULTATO"))return"ris";if(u==="SERIE")return"serie";
  if(u.startsWith("RIP"))return"rip";if(u.startsWith("RECUPERO"))return"rec";if(u.startsWith("TIPOLOGIA"))return"tipo";
  return"x";
}
const MONO={schema:1,serie:1,rip:1,rec:1,ris:1,exs:1};
function slotTitle(t){const m=String(t).trim().match(/^(G|D|DAY|GIORNO|SEDUTA)\s*(\w+)$/i);if(!m)return t;const k=m[1].toUpperCase();return(k==="G"||k==="GIORNO"?"Giorno ":k==="SEDUTA"?"Seduta ":"Day ")+m[2]}
const METH=/^(?:\d+\s*[x×]?\s*)?(jump\s*set|super\s*set|superserie|giant\s*set|drop\s*set|circuito|e\d*["″'’′]?mom|amrap|ladder|cluster|ramping|tabata|blocco|accumulo|density|rest[\s-]*pause|rt\b|rxt\b|rest\b|recuper|poi fai|dopo |riscald|defatic|finisher|round\b)/i;
// blocchi a tempo o a giri (AMRAP, EMOM, circuiti): niente grafico dei kg
const BLOCK=/^(amrap|e\d*["″'’′]?mom|circuito|tabata|round\b|finisher|density|accumulo)/i;
function isNameLine(l){
  if(!l||l.length>48||/^[-–(•*➊-➓①-⑩❶-❿]/.test(l))return false;
  if(/\d\s*[x×]\s*\(?\d/.test(l)||/kg\b/i.test(l)||/\d+\s*["'″′]/.test(l)||METH.test(l))return false;
  return /^[A-ZÀ-Ü][A-ZÀ-Ü ]{2,}/.test(l);
}
function splitExercises(text){
  const out=[];let cur=null;
  String(text||"").split("\n").map(s=>s.trim()).forEach(l=>{
    if(!l)return;
    const m=l.match(/^([A-ZÀ-Ü][A-ZÀ-Ü0-9 '’.\/&+]{1,40}?)\s*:\s*(.+)$/);
    if(m&&!METH.test(m[1])){cur={name:m[1].trim(),plan:[m[2]]};out.push(cur);return}
    if(isNameLine(l)){cur={name:l,plan:[]};out.push(cur);return}
    if(!cur){cur={name:"",plan:[]};out.push(cur)}
    cur.plan.push(l);
  });
  return out.filter(e=>e.name||e.plan.length);
}
function exLabel(sec,it){
  if(sec.cols.some(c=>c.key==="exs")){const n=splitExercises(it.ex).map(e=>e.name).filter(Boolean);if(n.length)return n.join(" + ")}
  const ls=it.ex.split("\n").map(s=>s.trim()).filter(Boolean);if(ls[0]&&BLOCK.test(ls[0]))return ls[0];
  return ls.find(l=>!METH.test(l)&&l!=="+"&&!/^ss$/i.test(l))||ls[0]||it.ex;
}
function metaDate(rows){
  for(let r=0;r<Math.min(14,rows.length);r++){
    const row=rows[r];if(!row.some(c=>/training program|periodo|data\b/i.test(c)))continue;
    for(const c of row){const d=parseIt(c);if(d)return d}
  }
  for(let r=0;r<Math.min(14,rows.length);r++)for(const c of rows[r]){if(c.length<=40){const d=parseIt(c);if(d)return d}}
  return null;
}
function sanePlanDate(d){
  if(!d)return d;const hi=Date.now()+400*864e5;if(+d<=hi)return d;
  for(const k of[900,100,10,1]){const c=new Date(d);c.setFullYear(d.getFullYear()-k);if(+c<=hi&&c.getFullYear()>=2015)return c}
  return d;
}
function parseSheet(values){
  const rows=(values||[]).map(r=>(r||[]).map(c=>String(c==null?"":c)));
  const out={sections:[],meta:{},hasFeedback:false,kind:"altro"};
  for(let r=0;r<Math.min(12,rows.length);r++){
    rows[r].forEach((c,ci)=>{
      const t=c.trim(),u=t.toUpperCase();let m;
      if((m=t.match(/^Periodo:\s*(.+)$/i)))out.meta.periodo=m[1];
      else if((m=t.match(/^(?:Nome|Atleta|Atelta):\s*(.+)$/i)))out.meta.nome=m[1].trim();
      else if(u==="NOME"||u==="PERIODO"||u==="DATA"){const v=(rows[r].slice(ci+1).find(x=>x.trim())||"").trim();const k=u.toLowerCase();if(v&&!["NOME","PERIODO","DATA"].includes(v.toUpperCase()))out.meta[k]=v}
      else if(/^PROGRAMMA DI ALLENAMENTO\s*#?\s*\d+/i.test(t))out.meta.numero=t.replace(/^PROGRAMMA DI ALLENAMENTO\s*/i,"");
    });
  }
  out.meta.when=sanePlanDate(parseIt(out.meta.periodo)||parseIt(out.meta.data)||metaDate(rows));
  let i=0;
  while(i<rows.length){
    const row=rows[i];const exCol=row.findIndex(isHdrCell);
    if(exCol===-1){i++;continue}
    let slotCol=-1,title="";const cols=[];
    for(let c=0;c<row.length;c++){
      const t=row[c].trim();if(!t)continue;
      if(c<exCol&&/^(G|D|DAY|GIORNO|SEDUTA)?\s*\d{0,2}$/i.test(t)&&t.length<=8){slotCol=c;title=slotTitle(t);continue}
      const key=colKey(t);
      const adjacent=(row[c-1]||"").trim()||(row[c+1]||"").trim();
      if(key!=="x"||adjacent||c===exCol)cols.push({c,label:t,key,week:key==="fb"?((t.match(/(\d+)\s*$/)||[])[1]?+(t.match(/(\d+)\s*$/)[1]):null):null});
    }
    if(slotCol<0&&exCol>0&&!row[exCol-1].trim())slotCol=exCol-1;
    // template Simonkey: "GIORNO N" sta nella riga sotto le intestazioni
    if(!title){const nx=(rows[i+1]||[]).filter(x=>x.trim());if(nx.length===1&&/^(GIORNO|SEDUTA|DAY)\s*\d+$/i.test(nx[0].trim()))title="Giorno "+nx[0].trim().replace(/^\D+/,"")}
    if(!title){
      for(let j=i-1;j>=0&&j>=i-3;j--){const f=rows[j].find(x=>x.trim());if(!f)continue;const t=f.trim();
        if(t.length<=60&&!/^(NOME|DATA|PERIODO)\b/i.test(t)&&!t.includes(":")&&!/^[─—-]+/.test(t)&&!/^➍|giornata no/i.test(t)){title=t;break}}
    }
    const hdrRow=i+1,lo=Math.min(...cols.map(c=>c.c)),hi=Math.max(...cols.map(c=>c.c));
    // righe della sezione
    const secRows=[];let freeAfter=[];
    i++;
    while(i<rows.length){
      const rr=rows[i];
      if(!rr.slice(lo,hi+1).some(c=>c.trim())){
        let k=0;while(i+k<rows.length&&!(rows[i+k]||[]).slice(lo,hi+1).some(c=>String(c).trim()))k++;
        if(k>=3&&i+k<rows.length&&slotCol<0)for(let j=0;j<Math.min(k-1,12);j++)freeAfter.push(i+j);
        break;
      }
      if(rr.some(isHdrCell))break;
      if(/^(COME COMPILARE|METODI|▤|NOTA BENE|OSSERVAZIONI GENERALI|EMOM:|AMRAP:)/i.test((rr.find(c=>c.trim())||"").trim()))break;
      secRows.push(i);i++;
    }
    // colonne senza intestazione: prendono il tipo della colonna a sinistra (schema su più colonne, feedback ➍–➏ a destra di FEEDBACK)
    {const lastHdr=cols[cols.length-1];let maxC=hi;
      if(lastHdr&&lastHdr.key==="fb")secRows.forEach(r=>{rows[r].forEach((c,ci)=>{if(c.trim()&&ci>maxC&&ci<=hi+4)maxC=ci})});
      for(let c=lo+1;c<=maxC;c++){
        if(cols.some(x=>x.c===c)||(row[c]||"").trim()||!secRows.some(r=>(rows[r][c]||"").trim()))continue;
        const left=cols.filter(x=>x.c<c).sort((x,y)=>y.c-x.c)[0];if(!left)continue;
        if(left.key==="fb")cols.push({c,label:"FEEDBACK",key:"fb",week:null,extra:true});
        else if(left.key==="schema"||(left.key==="exs"&&c===left.c+1))cols.push({c,label:(left.key==="exs"?"SCHEMA":left.label.replace(/\s*\(\d+\)$/,""))+" (2)",key:"schema",extra:true});
      }
      cols.sort((x,y)=>x.c-y.c);
    }
    if(cols.some(x=>x.key==="prot")&&!cols.some(x=>x.key==="ris"))cols.forEach(x=>{if(x.key==="prot")x.key="schema"});
    const sec={title:title||"Sezione",hr:hdrRow,cols,slotCol,exCol,items:[],kind:"altro"};
    const keys=cols.map(c=>c.key);
    sec.kind=keys.includes("ris")?"test":(keys.includes("schema")||keys.includes("serie")||keys.includes("exs"))?"scheda":"altro";
    if(keys.includes("fb"))out.hasFeedback=true;
    const mk=r=>{const rr=rows[r]||[];const cells={};cols.forEach(col=>{cells[col.c]=rr[col.c]||""});const ex=(rr[exCol]||"").trim();
      const it={r:r+1,cells,ex,empty:!ex,slot:slotCol>=0?(rr[slotCol]||"").trim():""};
      it.fb=[];cols.filter(c=>c.key==="fb").forEach(c=>{const v=cells[c.c];if(!String(v).trim())return;
        if(c.week){const t=String(v).trim();it.fb.push({week:c.week,text:t,tone:tone(t)})}else it.fb.push(...splitFeedback(v))});
      it.fb.sort((a,b)=>(a.week||0)-(b.week||0));return it};
    secRows.forEach(r=>sec.items.push(mk(r)));
    freeAfter.forEach(r=>{const cells={};cols.forEach(col=>{cells[col.c]=""});sec.items.push({r:r+1,cells,ex:"",empty:true,slot:"",fb:[]})});
    out.sections.push(sec);
  }
  const kinds=out.sections.map(s=>s.kind);
  out.kind=kinds.includes("scheda")?"scheda":kinds.includes("test")?"test":kinds.length?"altro":"vuoto";
  return out;
}
function cellOf(sec,it,key){const c=sec.cols.find(x=>x.key===key);return c?(it.cells[c.c]||"").trim():""}
const RED=/(dolor|fastidi|infortun|\bmale\b|fa male|mal di|pain|hurt|injur|strapp|contrattur|infiamm|formicol)/i;
const YEL=/(tost|difficil|durissim|pesant|stanc|\bcott[oa]\b|troppo|non riesc|non (sono )?riuscit|saltat|\bhard\b|tough|bloccat|fatica alta|faticos|crampi|cedut|calant)/i;
const GRN=/(facil|\bbene\b|meglio|easy|good|\bok\b|\bfine\b|ottim|tranquill|sciolt|\btop\b)/i;
function tone(t){let s=String(t||"").replace(/non male/ig,"");
  // "fastidio 0/10" non è un dolore; da 1 a 3 è un fastidio lieve
  const pn=[...s.matchAll(/(?:fastidio|dolore)\s*(\d{1,2})\s*\/\s*10/gi)].map(m=>+m[1]);if(pn.length){const m=Math.max(...pn);if(m>=4)return"bad";s=s.replace(/(?:fastidio|dolore)\s*\d{1,2}\s*\/\s*10/gi,"");if(m>0&&!RED.test(s))return"warn"}if(RED.test(s))return"bad";if(YEL.test(s))return"warn";if(GRN.test(s))return"ok";return""}
const CIRC={"➊":1,"➋":2,"➌":3,"➍":4,"➎":5,"➏":6,"➐":7,"➑":8,"➒":9,"➓":10,"①":1,"②":2,"③":3,"④":4,"⑤":5,"⑥":6,"⑦":7,"⑧":8,"⑨":9,"⑩":10,"❶":1,"❷":2,"❸":3,"❹":4,"❺":5,"❻":6,"❼":7,"❽":8,"❾":9,"❿":10};
function splitFeedback(txt){
  txt=String(txt||"").replace(/[➊-➓①-⑩❶-❿]/g,c=>" W"+CIRC[c]+": ").replace(/(^|\n)(\s*S\s?\d{1,2})\s*│/g,"$1$2:");if(!txt.trim())return[];
  const re=/(^|[\s;,(|.])((?:week|wk|sett(?:imana)?\.?)\s*#?\s*(\d{1,2})\b\s*[-–—:.)]?|(?:w|s)\s?(\d{1,2})\s*[-–—:.)]|(\d{1,2})\s*°?\s*sett(?:imana|\.)?\b\s*[-–—:.)]?|(prima|seconda|terza|quarta|quinta|sesta|settima|ottava)\s+sett(?:imana)?\b\s*[-–—:.)]?)/gi;
  const ORD={prima:1,seconda:2,terza:3,quarta:4,quinta:5,sesta:6,settima:7,ottava:8};
  const marks=[];let m;
  while((m=re.exec(txt))){const w=+(m[3]||m[4]||m[5])||ORD[String(m[6]||"").toLowerCase()];if(w&&w<=12)marks.push({i:m.index+m[1].length,end:m.index+m[0].length,w})}
  if(!marks.length){const t=txt.trim();return[{week:null,text:t,tone:tone(t)}]}
  const res=[];const pre=txt.slice(0,marks[0].i).trim();if(pre)res.push({week:null,text:pre,tone:tone(pre)});
  marks.forEach((mk,k)=>{const b=k+1<marks.length?marks[k+1].i:txt.length;const t=txt.slice(mk.end,b).replace(/^[\s;,.|:\-–]+|[\s;,|]+$/g,"").trim();res.push({week:mk.w,text:t,tone:tone(t)})});
  return res;
}
function analyze(P){
  const weeks=new Set(),flags=[];
  P.sections.forEach(sec=>sec.items.forEach(it=>{if(it.empty)return;
    it.fb.forEach(f=>{if(f.week&&f.text)weeks.add(f.week);if(f.text&&(f.tone==="bad"||f.tone==="warn"))flags.push({ex:exLabel(sec,it),week:f.week,tone:f.tone,text:f.text})})}));
  return{lastFb:weeks.size?Math.max(...weeks):0,flags};
}
function kgOf(pt){
  const m=pt.match(/(?:\+|@)\s*(\d+(?:[.,]\d+)?)(?:\s*[\/\-–]\s*(\d+(?:[.,]\d+)?))?\s*kg/i)||pt.match(/(\d+(?:[.,]\d+)?)(?:\s*[\/\-–]\s*(\d+(?:[.,]\d+)?))?\s*kg/i);
  if(!m)return null;const a=parseFloat(m[1].replace(",",".")),b=m[2]?parseFloat(m[2].replace(",",".")):a;return Math.max(a,b);
}
function parsePlan(schema){
  const entries=[];let autoW=0;
  String(schema||"").split("\n").forEach(line=>{
    const parts=line.split("//").map(s=>s.trim()).filter(Boolean),found=[];
    parts.forEach((pt,pi)=>{
      if(/^(-?\s*rest|rxt|recupero)\b/i.test(pt))return;
      const wm=pt.match(/sett\.?\s*(\d{1,2})(?:\s*[-–\/]\s*(\d{1,2}))?/i);
      const body=pt.replace(/\(?\s*sett\.?\s*\d{1,2}(?:\s*[-–\/]\s*\d{1,2})?\s*\)?/i,"").trim();
      const srs=[...body.matchAll(/(\d{1,2})\s*(?:set|serie)?\s*[x×]\s*\(?\s*(\d{1,3})(?:\s*[-–\/]\s*(\d{1,3}))?/gi)];
      let sets=srs.reduce((a,x)=>a+(+x[1]),0),reps=srs.length?+srs[0][2]:0;
      if(!srs.length){const dm=body.match(/^(\d{1,2})(?:\s*-\s*(\d{1,2})){1,9}\b/);if(dm){const ns=dm[0].split("-").map(Number);sets=ns.length;reps=ns[0]}}
      if(!sets){const em=body.match(/E\d*["″'’′]?MOM\s*:?\s*(\d{1,2})\s*['’′]/i);if(em){sets=+em[1];const r=body.match(/[x×]\s*(\d{1,3})\s*rep/i)||body.match(/(\d{1,3})\s*rep/i);reps=r?+r[1]:0}}
      if(!sets){const g=body.match(/[x×]\s*(\d{1,2})(?:\s*[\/\-–]\s*(\d{1,2}))?\s*giri/i);if(g){sets=+(g[2]||g[1]);const cl=body.match(/\(\s*(\d{1,2}(?:\s*\+\s*\d{1,2})+)\s*\)/);reps=cl?cl[1].split("+").reduce((a,x)=>a+(+x),0):0}}
      const kg=kgOf(body);
      if(!sets&&kg==null)return;
      found.push({pi,w1:wm?+wm[1]:null,w2:wm?+(wm[2]||wm[1]):null,sets,reps,kg});
    });
    if(parts.length>1&&found.length&&found.every(e=>e.w1==null)){found.forEach(e=>{e.w1=e.w2=autoW+e.pi+1});autoW+=parts.length}
    entries.push(...found);
  });
  // carico scritto una sola volta (es. "+80 kg" e sotto "Sett. 1: 4 x 6"): vale per le righe senza kg
  const base=[...new Set(entries.filter(e=>!e.sets&&e.kg!=null).map(e=>e.kg))];
  if(base.length===1)entries.forEach(e=>{if(e.sets&&e.kg==null)e.kg=base[0]});
  return{entries};
}
function planUnits(sec,it){
  const scs=sec.cols.filter(c=>c.key==="schema"),exs=sec.cols.find(c=>c.key==="exs");
  if(scs.length){
    const texts=scs.map(c=>String(it.cells[c.c]||"")).filter(t=>t.trim());const out=[];
    texts.forEach(t=>{const parts=splitExercises(t),named=parts.filter(p=>p.name);
      if(named.length&&(texts.length>1||named.length>1||parts.length===1))named.forEach(p=>out.push({label:p.name,text:p.plan.join("\n")}));
      else{const f=t.split("\n").map(x=>x.trim()).find(Boolean)||"";out.push({label:texts.length>1&&f&&f.length<=48&&!parsePlan(f).entries.length?f:exLabel(sec,it),text:t})}});
    if(exs&&!out.length)return planUnits({cols:sec.cols.filter(c=>c.key!=="schema")},it);
    return out.length?out:[{label:exLabel(sec,it),text:""}];
  }
  const se=sec.cols.find(c=>c.key==="serie");
  if(se&&!exs){const ri=sec.cols.find(c=>c.key==="rip");const n=String(it.cells[se.c]||"").trim();return n?[{label:exLabel(sec,it),text:n+" x "+(ri?String(it.cells[ri.c]||"").trim():"")}]:[]}
  if(exs){const parts=splitExercises(it.cells[exs.c]);const named=parts.filter(p=>p.name);
    if(!named.length)return[{label:exLabel(sec,it),text:it.cells[exs.c]}];
    return named.map(p=>({label:p.name,text:p.plan.join("\n")}))}
  return[];
}
function planFor(P,D){
  const ex=[],skipped=[],weekly=Array.from({length:D},(_,i)=>({w:i+1,sets:0,ton:0}));
  P.sections.forEach(sec=>sec.items.forEach(it=>{if(it.empty)return;
    planUnits(sec,it).forEach(u=>{
      const pl=parsePlan(u.text);
      if(!pl.entries.length){skipped.push(u.label+" ("+sec.title+")");return}
      const perW=[];
      for(let w=1;w<=D;w++){
        const es=pl.entries.filter(e=>e.w1==null||(w>=e.w1&&w<=e.w2));
        if(!es.length){perW.push(null);continue}
        const sets=es.reduce((a,e)=>a+e.sets,0),ton=es.reduce((a,e)=>a+e.sets*e.reps*(e.kg||0),0),kgs=es.filter(e=>e.kg!=null).map(e=>e.kg);
        perW.push({sets,ton,kg:kgs.length?Math.max(...kgs):null});weekly[w-1].sets+=sets;weekly[w-1].ton+=ton;
      }
      ex.push({label:u.label,where:sec.title,perW,hasKg:!BLOCK.test(String(u.label).trim())&&perW.some(p=>p&&p.kg!=null)});
    })}));
  return{ex,weekly,skipped};
}
function maxWeek(P){let m=0;P.sections.forEach(s=>s.items.forEach(it=>{if(!it.empty)planUnits(s,it).forEach(u=>parsePlan(u.text).entries.forEach(e=>{if(e.w2)m=Math.max(m,e.w2)}))}));return m}
function hasPlan(P){return P.sections.some(s=>s.kind==="scheda"&&s.cols.some(c=>c.key==="schema"||c.key==="exs"||c.key==="serie"))}
// stesso esercizio con nomi diversi tra le schede: "Squat fermo 1\" in buca", "SQUAT BILANCIERE", "Squat tecnico" → squat
function exKey(label){
  let t=norm(String(label||"").split("\n")[0]).replace(/\(.*?\)/g," ");
  t=t.split(/\b(?:fermo|pausa|iso|discesa|salita|tempo|deadstop|con|per|da)\b|[0-9"'″′:@+]/)[0];
  return t.replace(/\b(bilanciere|manubri|manubrio|kb|kettlebell|tecnico|tecnica|alla|al|fronte|parallele|mono|in|loop|gialla|azzurra|arancione|rossa|verde|nera|viola|elastico|cubo|bw)\b/g," ").replace(/[^a-z0-9]+/g," ").trim();
}

function monthOfTab(n){n=norm(n);for(let i=0;i<12;i++)if(new RegExp("(^|[^a-z])"+MESI[i].slice(0,3)).test(n))return i;return /estate/.test(n)?6:null}
function numOfTab(n){const m=String(n).match(/#\s*0*(\d{1,2})|\b(?:scheda|programmazione|programma)\s*[-–]?\s*0*(\d{1,2})\b/i);return m?+(m[1]||m[2]):null}
// Date delle schede in un file: corregge anni sbagliati e stima quelle mancanti (mese nel nome del foglio, ordine dei fogli, date del file)
function inferDates(fm,items){
  const DAY=864e5,now=Date.now(),cr=fm.created?+new Date(fm.created):null,up=fm.updated?+new Date(fm.updated):null;
  const lo=cr?cr-150*DAY:now-6*365*DAY,hi=Math.max(up||0,now)+60*DAY;
  items.forEach(t=>{if(!t.when)return;const y=t.when.getFullYear();
    for(const k of[0,1,2,-1,-10,-100,-900]){const c=new Date(t.when);c.setFullYear(y+k);if(+c>=lo&&+c<=hi){if(k)t.fixed=true;t.when=c;return}}});
  if(up)items.forEach(t=>{if(t.when&&+t.when>up+45*DAY){t.when=null;t.fixed=true}});
  items.forEach(t=>{if(t.when)return;const mo=monthOfTab(t.name);if(mo==null)return;
    const ref=new Date(Math.min(up||now,now));for(let y=ref.getFullYear();y>=ref.getFullYear()-3;y--){const c=new Date(y,mo,1);if(+c<=hi&&+c>=lo){t.when=c;t.approx=true;return}}});
  const known=items.filter(t=>t.when).sort((x,y)=>x.idx-y.idx);let asc=true;
  if(known.length>=2&&+known[0].when!==+known[known.length-1].when)asc=+known[known.length-1].when>+known[0].when;
  else{const nb=items.filter(t=>t.num!=null).sort((x,y)=>x.idx-y.idx);if(nb.length>=2)asc=nb[nb.length-1].num>nb[0].num}
  const seq=items.slice().sort((x,y)=>asc?x.idx-y.idx:y.idx-x.idx),STEP=42*DAY;
  seq.forEach((t,i)=>{if(t.when)return;
    let p=-1,n=-1;for(let j=i-1;j>=0;j--)if(seq[j].when&&!seq[j].est){p=j;break}for(let j=i+1;j<seq.length;j++)if(seq[j].when){n=j;break}
    let v;
    if(p>=0&&n>=0)v=+seq[p].when+(+seq[n].when-+seq[p].when)*(i-p)/(n-p);
    else if(p>=0)v=Math.min(+seq[p].when+STEP*(i-p),Math.max(+seq[p].when+DAY*(i-p),up||now));
    else if(n>=0)v=Math.max(+seq[n].when-STEP*(n-i),cr||-Infinity);
    else if(cr&&up&&seq.length>1)v=cr+(up-cr)*i/(seq.length-1);
    else v=cr?cr+STEP*i:(up||now)-STEP*(seq.length-1-i);
    t.when=new Date(v);t.approx=true;t.est=true});
  return items;
}
/* ================= segnale ================= */
function coachSignal(id){const n=S.notes.find(x=>x.athleteId===id&&x.kind==="segnale");return n&&n.signal&&n.signal!=="auto"?n:null}
function shOf(a){return S.sheets[a.id]}
function autoSignal(a){
  if(!a.active)return{level:"none",reasons:["Collaborazione finita"]};
  if(!a.sheetId)return{level:"none",reasons:["Nessuna scheda collegata in Notion"]};
  const sh=shOf(a);
  if(!sh||sh.status==="loading"||sh.status==="queued")return{level:"none",reasons:["Leggo la scheda…"]};
  if(sh.status==="error")return{level:"none",reasons:["Non riesco a leggere la scheda"]};
  if(!sh.P.hasFeedback)return{level:"none",reasons:["La scheda non ha una colonna feedback"]};
  const an=sh.an,wk=a.wk?a.wk.week:0,done=Math.min(wk-1,a.dur||wk-1),reasons=[];let level="ok";
  const reds=an.flags.filter(f=>f.tone==="bad"),recent=reds.filter(f=>f.week==null||f.week>=Math.max(1,an.lastFb-1));
  if(recent.length){level="bad";reasons.push("Dolore o fastidio nel feedback: "+recent[0].ex+(recent[0].week?" (S"+recent[0].week+")":""))}
  else if(reds.length){level="warn";reasons.push("Fastidio citato in passato: "+reds[0].ex+(reds[0].week?" (S"+reds[0].week+")":""))}
  const hard=an.flags.filter(f=>f.tone==="warn"&&f.week&&f.week===an.lastFb);
  if(hard.length>=2){if(level==="ok")level="warn";reasons.push(hard.length+" esercizi faticosi in S"+an.lastFb+": "+hard.slice(0,3).map(f=>f.ex).join(", "))}
  if(done>=1){
    if(!an.lastFb){if(level==="ok")level="warn";reasons.push("Nessun feedback scritto in scheda")}
    else if(done-an.lastFb>=2){if(level==="ok")level="warn";reasons.push("Feedback fermo alla S"+an.lastFb+" (siamo alla S"+wk+")")}
    else if(done-an.lastFb===1)reasons.push("Manca ancora il feedback della S"+done);
  }
  const al=clientAlerts(a),wkNow=a.wk&&!a.wk.future?a.wk.week:99;
  al.filter(x=>x.kind==="hard").forEach(x=>{level="bad";reasons.unshift("Sempre al limite · "+x.text)});
  al.filter(x=>x.kind==="easy").forEach(x=>{if(level==="ok")level="warn";reasons.push("Sempre facile · "+x.text)});
  al.filter(x=>x.kind==="part"&&x.week>=wkNow-1).forEach(x=>{if(level==="ok")level="warn";reasons.push("Schema non chiuso · "+x.text)});
  al.filter(x=>x.kind==="skip"&&x.week>=wkNow-1).forEach(x=>{if(level==="ok")level="warn";reasons.push("Esercizio saltato · "+x.text)});
  if(!reasons.length)reasons.push(an.lastFb?"Feedback regolare fino alla S"+an.lastFb:"Scheda appena iniziata");
  return{level,reasons};
}
function skOf(sh){if(!sh||!sh.values)return null;if(!sh.SK){try{sh.SK=SK.parse(sh.values)}catch(e){sh.SK={days:[],nb:[],methods:{}}}}return sh.SK}
function clientAlerts(a){const sh=shOf(a);if(!sh||sh.status!=="ok")return[];const P=skOf(sh);if(!P||!P.days.length)return[];return SK.alerts(P,a.wk&&!a.wk.future?Math.max(a.wk.week,1):12)}
function lastSession(a){
  const L=S.fbLog.filter(x=>x.athleteId===a.id);if(!L.length)return null;
  const x=L.reduce((m,y)=>y.at>m.at?y:m,L[0]);const d=new Date(x.at);
  return{day:x.day,week:+x.week,date:isNaN(d)?null:d,text:(x.day||"Allenamento")+" · sett. "+x.week+(isNaN(d)?"":" · "+["dom","lun","mar","mer","gio","ven","sab"][d.getDay()]+" "+fd(d))};
}
function sessionDates(a,week){const out={};S.fbLog.filter(x=>x.athleteId===a.id&&+x.week===week).forEach(x=>{if(!out[x.day]||x.at>out[x.day])out[x.day]=x.at});return out}
function linkSig(a){return(a.sheetLinks||[]).map(l=>l.id+(l.gid?":"+l.gid:"")).join(",")}
function pinClient(a){
  const c=S.clients[a.id];if(!c||!S.adapter||!S.adapter.caps.client)return;
  const cs=curSheet(a);if(cs.loading||!cs.sh||cs.sh.status==="error")return;
  if(cs.where==="alt"&&(cs.alt.run||cs.alt.gid))return; // la scheda in corso la sceglie il backend in base alle date
  const id=cs.where==="alt"?cs.alt.id:cs.sh.id,tab=cs.sh.tab||"",sig=linkSig(a);
  if(!id||(c.pinSheet===id&&c.pinTab===tab&&c.pinSig===sig)||S.pinned[a.id]===id+tab+sig)return;
  S.pinned[a.id]=id+tab+sig;
  S.adapter.clientPin(a,id,tab,sig).then(()=>{c.pinSheet=id;c.pinTab=tab;c.pinSig=sig}).catch(()=>{delete S.pinned[a.id]});
}
function signalOf(a){const c=coachSignal(a.id);if(c)return{level:c.signal,reasons:[c.text||"Segnale impostato da te"],manual:true,date:c.createdAt};return autoSignal(a)}
const LV={ok:"Va bene",warn:"Da guardare",bad:"Attenzione",none:"Senza dati"};
const isTest=a=>a.status==="Mandare test/testare"||a.status==="Testando";
const isTodo=a=>a.status==="Da fare"||a.status==="In coda";
// Da fare: scheda finita o all'ultima settimana, avviso rosso, test, atleta nuovo. In arrivo: penultima settimana.
function bucket(a){
  if(!a.active)return"finiti";const sc=a.wk&&a.wk.scad,sg=signalOf(a).level;
  if((sc&&sc.rank<=1)||sg==="bad"||isTest(a)||isTodo(a))return"fare";
  if(sc&&sc.rank===2)return"arrivo";
  return"corso";
}
const BUCKET={fare:"Da fare",arrivo:"In arrivo · prossima settimana",corso:"In corso",finiti:"Collaborazione finita"};
function urgency(a){
  if(!a.active)return 20;let u=9;const sc=a.wk&&a.wk.scad,sg=signalOf(a).level;
  if(sc)u=Math.min(u,sc.rank===2?6:sc.rank);if(sg==="bad")u=Math.min(u,1.5);if(isTest(a))u=Math.min(u,3);if(isTodo(a))u=Math.min(u,4);if(sg==="warn")u=Math.min(u,7);return u;
}
function visible(){
  const f=S.filter,q=norm(f.q);
  const L=S.athletes.filter(a=>{
    if(f.sede!=="all"&&a.sede!==f.sede)return false;
    const st=f.stato;
    if(!f.focus){
      if(st==="attivi"&&!a.active)return false;if(st==="in-corso"&&a.status!=="In corso")return false;
      if(st==="da-fare"&&!isTodo(a))return false;if(st==="test"&&!isTest(a))return false;if(st==="finiti"&&a.active)return false;
    }else{
      if(!a.active)return false;
      if(f.focus==="schede"&&!(a.wk&&a.wk.scad))return false;
      if(f.focus==="test"&&!(isTest(a)||isTodo(a)))return false;
      if(f.focus==="guardare"&&!["warn","bad"].includes(signalOf(a).level))return false;
      if(f.focus==="kineva"&&a.sede!=="kineva")return false;
    }
    if(q&&!norm([a.name,SEDE[a.sede],a.tag,a.status].join(" ")).includes(q))return false;
    return true;
  });
  L.sort((x,y)=>{
    if(S.sort==="urgenza"){const d=urgency(x)-urgency(y);if(d)return d}
    if(S.sort==="fine"){const ex=x.wk&&x.wk.end?x.wk.end.getTime():Infinity,ey=y.wk&&y.wk.end?y.wk.end.getTime():Infinity;if(ex!==ey)return ex-ey}
    return x.name.localeCompare(y.name,"it");
  });
  return L;
}

/* ================= collegamento dati ================= */
function payloadOf(res){let p=res&&res.payload;if(typeof p==="string"){try{p=JSON.parse(p)}catch(e){}}return p}
function colL(c){let s="";c++;while(c>0){const m=(c-1)%26;s=String.fromCharCode(65+m)+s;c=Math.floor((c-1)/26)}return s}
function safeVal(v){v=String(v==null?"":v);if(/^[=+\-@]/.test(v)||/^[\d\s.,:\/\-]+$/.test(v.trim())&&v.trim())return"'"+v;return v}
function A1tab(t){return t?"'"+String(t).replace(/'/g,"''")+"'!":""}
const same=(a,b)=>String(a||"").replace(/\r/g,"").trim()===String(b||"").replace(/\r/g,"").trim();
function classifyTpl(t){
  if(/ANTEPRIMA|BOZZA|ARCHIVIO|EDITORIAL/i.test(t))return null;
  if(/TEST TEMPLATE.*ONLINE/i.test(t))return"test-online";
  if(/TEST TEMPLATE.*PRESENZA/i.test(t))return"test-presenza";
  if(/VALUTAZIONE/i.test(t))return"vf";
  if(/TRAINING TEMPLATE/i.test(t))return"scheda";
  return null;
}
function noteRow(n){return[n.id,n.createdAt,n.athleteId,n.athleteName,n.kind,n.week==null?"":String(n.week),n.signal||"",n.text||""]}
function rowNote(r,idx){const n={id:r[0],createdAt:r[1],athleteId:r[2],athleteName:r[3],kind:r[4],week:r[5]?parseInt(r[5],10)||null:null,signal:r[6]||null,text:(r[7]||"").replace(/^ (?=[=+\-@])/,""),row:idx+1};return n}

function scriptAdapter(cfg){
  async function call(action,payload,timeout){
    const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),timeout||60000);let res;
    try{res=await fetch(cfg.url,{method:"POST",body:JSON.stringify(Object.assign({key:cfg.key,action},payload||{})),headers:{"Content-Type":"text/plain;charset=utf-8"},redirect:"follow",signal:ctl.signal})}
    catch(e){throw{code:e&&e.name==="AbortError"?"timeout":"network",message:String(e&&e.message||e)}}
    finally{clearTimeout(t)}
    let j;try{j=await res.json()}catch(e){throw{code:"bad_response",message:"Il backend ha risposto in modo inatteso ("+res.status+")."}}
    if(j&&j.error)throw{code:j.code||"backend",message:j.error};
    return j;
  }
  return{
    kind:"script",batch:6,caps:{ai:false,notionWrite:true,client:true,set:true},
    ping:()=>call("ping",{},20000),
    athletes:async fresh=>(await call("athletes",{fresh})).athletes,
    sheets:async(ids,fresh,gids)=>(await call("sheets",{ids,fresh,gids:gids||{}})).sheets,
    sheet:async(id,tab,fresh,gid)=>{const g={};if(gid&&!tab)g[id]=gid;const r=(await call("sheets",{ids:[id],tab,fresh,gids:g})).sheets[id];if(!r||r.error)throw{code:"sheet",message:r?r.error:"File non trovato"};return r},
    tabs:async id=>{const r=(await call("sheets",{ids:[id]})).sheets[id];if(!r||r.error)throw{code:"sheet",message:r?r.error:"File non trovato"};return(r.tabs||[]).map((n,i)=>({name:n,gid:r.gids?String(r.gids[i]):null}))},
    files:async a=>(await call("files",{name:a.name,ids:linkIds(a)})).files,
    bundle:async(ids,o)=>(await call("bundle",Object.assign({ids},o||{}),120000)).files,
    page:async a=>(await call("page",{id:a.id})).text,
    update:(sheetId,tab,cells)=>call("update",{sheetId,tab,cells}),
    templates:async()=>(await call("templates")).templates,
    create:req=>call("create",req,120000),
    notes:async()=>(await call("notes")).notes,
    noteAdd:async n=>(await call("noteAdd",{note:n})).note,
    noteDel:n=>call("noteDel",{id:n.id}),
    clients:async()=>(await call("clients")).clients,
    clientsAll:()=>call("clients"),
    gestSet:(a,o)=>call("gestSet",Object.assign({athleteId:a.id,athleteName:a.name},o)),
    draftSet:o=>call("draftSet",o,60000),
    planSet:(a,o)=>call("planSet",Object.assign({athleteId:a.id,src:a.src},o),90000),
    fileTabs:async id=>call("fileTabs",{sheetId:id},60000),
    clientLink:async(a,create)=>(await call("clientLink",{athleteId:a.id,athleteName:a.name,create:!!create})).client,
    clientSet:async(token,o)=>(await call("clientSet",Object.assign({token},o))).client,
    clientPin:(a,sheetId,tab,sig)=>call("clientPin",{athleteId:a.id,sheetId,tab,sig}),
    fbLog:async since=>(await call("fbLog",{since})).log,
    notionSchema:()=>call("notionSchema",{},60000),
    athleteNew:req=>call("athleteNew",req,90000),
    clientTest:async(a,sheetId,tab,off)=>(await call("clientTest",{athleteId:a.id,athleteName:a.name,sheetId,tab,off:!!off})).client,
    athleteSet:(a,o)=>call("athleteSet",Object.assign({athleteId:a.id,athleteName:a.name,src:a.src},o),60000),
    dayMark:(a,o)=>call("dayMark",Object.assign({athleteId:a.id,athleteName:a.name},o))
  };
}
function claudeAdapter(mcp,sample){
  async function rd(srv,tool,input,fresh,stale){
    const cache=fresh?{refresh:true,staleTime:0,gcTime:86400000}:{staleTime:stale==null?120000:stale,gcTime:86400000};
    try{return payloadOf(await mcp.callTool(srv,tool,input,{cache}))}
    catch(e){if(e&&e.retryable){await sleep(Math.min(e.retryAfterMs||1500,8000)+Math.random()*600);return payloadOf(await mcp.callTool(srv,tool,input,{cache}))}throw e}
  }
  const wr=async(srv,tool,input)=>payloadOf(await mcp.callTool(srv,tool,input,{cache:false}));
  async function tabs(id){const m=await rd("Google Sheets","get_spreadsheet",{spreadsheetId:id,fields:["sheets.properties.title","sheets.properties.sheetId"]},false,600000);return((m&&m.sheets)||[]).map(s=>({name:s.properties.title,gid:String(s.properties.sheetId)}))}
  async function sheet(id,tab,fresh,gid){
    if(!tab&&gid){try{const t=(await tabs(id)).find(x=>x.gid===String(gid));if(t)tab=t.name}catch(e){}}
    const v=await rd("Google Sheets","get_values",{spreadsheetId:id,range:A1tab(tab)+"A1:L220"},fresh,60000);
    let t=String((v&&v.range)||"").split("!")[0];t=t.replace(/^'|'$/g,"").replace(/''/g,"'");
    return{id,tab:t||tab||"",values:(v&&v.values)||[],url:"https://docs.google.com/spreadsheets/d/"+id+"/edit"};
  }
  async function notesRead(){const v=await rd("Google Sheets","get_values",{spreadsheetId:NOTES_ID,range:"A1:H5000"},true);return((v&&v.values)||[]).map((r,i)=>i&&r&&r[0]?rowNote(r,i):null).filter(Boolean)}
  return{
    kind:"claude",batch:1,caps:{ai:!!sample,notionWrite:false},sample,
    athletes:async fresh=>{
      const c=await rd("Notion","notion-query-data-sources",{data:{mode:"rows",data_source_url:DS_COACH,limit:100}},fresh);
      let v=null;try{v=await rd("Notion","notion-query-data-sources",{data:{mode:"rows",data_source_url:DS_VF,limit:100}},fresh)}catch(e){}
      const list=((c&&c.results)||[]).map(fromCoachRow).concat(((v&&v.results)||[]).map(fromVFRow));
      await Promise.all(list.filter(a=>a.sheetLinks&&a.sheetLinks.length>1).map(async a=>{
        let best=null,bt=-1;
        for(const l of a.sheetLinks){try{const f=await rd("Google Drive","get_file_metadata",{fileId:l.id,excludeContentSnippets:true},false,86400000);const t=Date.parse(f&&f.createdTime)||0;if(t>bt){bt=t;best=l}}catch(e){}}
        if(best){a.sheetId=best.id;a.sheetGid=best.gid}
      }));
      return list;
    },
    sheets:async(ids,fresh,gids)=>{const out={};await Promise.all(ids.map(async id=>{try{out[id]=await sheet(id,null,fresh,gids&&gids[id])}catch(e){out[id]={error:errText(e,"Google Sheets"),code:e&&e.code}}}));return out},
    sheet,tabs,
    files:async a=>{
      const q="title contains '"+surname(a.name).replace(/'/g,"\\'")+"' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false";
      const p=await rd("Google Drive","search_files",{query:q,pageSize:40,excludeContentSnippets:true},false,300000);
      const out=((p&&p.files)||[]).map(f=>({id:f.id,title:f.title,url:f.viewUrl,updated:f.modifiedTime,created:f.createdTime,owner:f.owner}));
      for(const id of linkIds(a)){const ex=out.find(f=>f.id===id);if(ex){ex.linked=true;continue}
        try{const f=await rd("Google Drive","get_file_metadata",{fileId:id,excludeContentSnippets:true},false,86400000);if(f&&f.id&&!f.trashed&&/spreadsheet/.test(f.mimeType||""))out.push({id:f.id,title:f.title,url:f.viewUrl,updated:f.modifiedTime,created:f.createdTime,owner:f.owner,linked:true})}catch(e){}}
      return out;
    },
    bundle:async(ids,o)=>{
      const out=[],mt=(o&&o.maxTabs)||6,rg=o&&o.maxRows?"A1:L"+o.maxRows:"A1:J90";
      for(const id of ids){
        try{
          const meta=await rd("Google Sheets","get_spreadsheet",{spreadsheetId:id,fields:["properties.title","sheets.properties.title"]},false,300000);
          const tabs=((meta&&meta.sheets)||[]).map(s=>s.properties.title).slice(0,mt);
          const T=[];for(const t of tabs){const v=await rd("Google Sheets","get_values",{spreadsheetId:id,range:A1tab(t)+rg},false,120000);T.push({name:t,values:(v&&v.values)||[]})}
          out.push({id,title:(meta&&meta.properties&&meta.properties.title)||"",url:"https://docs.google.com/spreadsheets/d/"+id+"/edit",tabs:T});
        }catch(e){out.push({id,error:errText(e,"Google Sheets")})}
      }
      return out;
    },
    page:async a=>{const p=await rd("Notion","notion-fetch",{id:a.notionUrl},false,600000);return notionToText(p&&p.text?p.text:typeof p==="string"?p:"")},
    update:async(sheetId,tab,cells)=>{
      const pre=A1tab(tab),rows=[...new Set(cells.map(c=>c.r))],conflict=[];
      for(const r of rows){
        const v=await rd("Google Sheets","get_values",{spreadsheetId:sheetId,range:pre+"A"+r+":L"+r},true);
        const cur=((v&&v.values)||[[]])[0]||[];
        cells.filter(c=>c.r===r).forEach(c=>{if(!same(cur[c.c],c.old))conflict.push({r,c:c.c,cur:cur[c.c]||""})});
      }
      if(conflict.length)return{conflict};
      for(const c of cells)await wr("Google Sheets","update_values",{spreadsheetId:sheetId,range:pre+colL(c.c)+c.r,values:[[safeVal(c.value)]]});
      return{ok:true};
    },
    templates:async()=>{
      const p=await rd("Google Drive","search_files",{query:"title contains 'template' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false",pageSize:40,excludeContentSnippets:true},false,600000);
      return((p&&p.files)||[]).map(f=>({id:f.id,title:f.title,kind:classifyTpl(f.title)})).filter(t=>t.kind);
    },
    create:async req=>{
      const f=await wr("Google Drive","copy_file",{fileId:req.templateId,title:req.title});
      const id=f&&f.id;if(!id)throw{code:"tool_error",message:"Copia non riuscita"};
      try{
        const v=await rd("Google Sheets","get_values",{spreadsheetId:id,range:"A1:H8"},true);
        const vals=(v&&v.values)||[];const sets=fillPlan(vals,req);
        for(const s of sets)await wr("Google Sheets","update_values",{spreadsheetId:id,range:colL(s.c)+s.r,values:[[safeVal(s.value)]]});
      }catch(e){}
      return{id,url:"https://docs.google.com/spreadsheets/d/"+id+"/edit",notion:{skipped:true}};
    },
    notes:notesRead,
    noteAdd:async n=>{await wr("Google Sheets","append_values",{spreadsheetId:NOTES_ID,range:"A1",values:[noteRow(n).map((x,i)=>i===7&&/^[=+\-@]/.test(x)?" "+x:x)]});return n},
    noteDel:async n=>{const all=await notesRead();const f=all.find(x=>x.id===n.id);if(f)await wr("Google Sheets","batch_clear_values",{spreadsheetId:NOTES_ID,ranges:["A"+f.row+":H"+f.row]});return{ok:true}}
  };
}
function fillPlan(vals,req){
  const out=[],d=fdy(pd(req.startDate));
  for(let r=0;r<vals.length;r++)(vals[r]||[]).forEach((c,ci)=>{
    const u=String(c||"").trim().toUpperCase();
    if(u==="NOME")out.push({r:r+1,c:ci+1,value:req.name});
    if(u==="PERIODO"&&req.kind==="scheda")out.push({r:r+1,c:ci+1,value:(req.weeks||6)+" settimane - "+d});
    if(u==="DATA"&&req.kind!=="scheda")out.push({r:r+1,c:ci+1,value:d});
    if(String(c||"").trim()==="Nome Cognome")out.push({r:r+1,c:ci,value:req.name});
    if(/^N settimane/i.test(String(c||"").trim())&&req.kind==="scheda"){const w=+req.weeks||6;out.push({r:r+1,c:ci,value:w+" settimane   ·   "+d+" - "+fdy(addDays(pd(req.startDate),w*7-1))})}
  });
  return out;
}
function notionToText(t){
  let s=String(t||"");const m=s.match(/<content>([\s\S]*?)<\/content>/);if(m)s=m[1];
  s=s.replace(/<page url="[^"]*">\s*([\s\S]*?)\s*<\/page>/g,"↳ $1").replace(/<li>\s*/g,"• ").replace(/<\/li>/g,"\n").replace(/<br\s*\/?>/g,"\n").replace(/<p\s*\/>/g,"\n").replace(/<[^>]+>/g,"");
  s=s.replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g,"$1");
  return s.split("\n").map(x=>x.replace(/\s+$/,"")).join("\n").replace(/\n{3,}/g,"\n\n").trim();
}
function errText(e,srv){
  const c=e&&e.code;srv=(e&&e.server)||srv||"Il servizio";
  switch(c){
    case"needs_reauth":return srv+" va ricollegato: claude.ai → Impostazioni → Connettori.";
    case"server_not_connected":return srv+" non è collegato: aggiungilo da claude.ai → Impostazioni → Connettori.";
    case"selection_required":return"Hai più connettori "+srv+": scegli quale usare quando claude.ai te lo chiede.";
    case"not_in_manifest":return"L'accesso a "+srv+" per questa pagina è spento. Riattivalo dai permessi della pagina.";
    case"approval_required":return"Serve il tuo consenso per usare "+srv+".";
    case"server_unavailable":return srv+" non risponde in questo momento. Riprova tra poco.";
    case"network":return"Nessuna connessione con il backend. Controlla la rete e riprova.";
    case"timeout":return"Il backend ci sta mettendo troppo. Riprova tra poco.";
    case"auth":return"Chiave non valida: ricollega il dispositivo da Impostazioni.";
    case"tool_error":case"backend":case"sheet":return String(e.message||"Errore").slice(0,220);
    default:return(e&&e.message?String(e.message).slice(0,200):"Operazione non riuscita")+(c?" ("+c+")":"");
  }
}

/* ================= caricamento ================= */
let raf=0,pendingMain=false;
function renderSoon(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;render()})}
function cacheSave(){
  const sh={};Object.keys(S.sheets).forEach(k=>{const v=S.sheets[k];if(v&&v.status==="ok")sh[k]={id:v.id,tab:v.tab,values:v.values,url:v.url}});
  store.set("cache",{at:Date.now(),athletes:S.athletes.map(a=>({src:a.src,id:a.id,name:a.name,tag:a.tag,status:a.status,start:a.start,dur:a.dur,subStart:a.subStart,firstEval:a.firstEval,sheetId:a.sheetId,sheetGid:a.sheetGid,sheetLinks:a.sheetLinks,run:a.run||null,valId:a.valId,notionUrl:a.notionUrl,analisiUrl:a.analisiUrl,videoUrl:a.videoUrl})),sheets:sh,notes:S.notes});
}
function cacheLoad(){
  const c=store.get("cache",null);if(!c||!c.athletes)return;
  S.athletes=finalize(c.athletes);S.notes=c.notes||[];S.notesState=S.notes.length?"cached":"idle";
  Object.keys(c.sheets||{}).forEach(k=>setSheet(k,c.sheets[k]));
  S.load={state:"cached",err:null,at:new Date(c.at)};
}
function setSheet(aid,r){const P=parseSheet(r.values);const old=S.sheets[aid];S.sheets[aid]={status:"ok",id:r.id,tab:r.tab,tabs:r.tabs||(old&&old.id===r.id?old.tabs:null),values:r.values,url:r.url,P,an:analyze(P),picked:r.picked||null}}
// File con più schede su fogli diversi: la scheda attuale è il foglio più recente (data nel foglio, stimata se manca)
// Data di inizio scritta in intestazione (es. "6 settimane · 14/12/2026 - 24/01/2027" del template nuovo)
function headDate(v){for(const row of (v||[]).slice(0,12))for(const c of (row||[])){const m=String(c||"").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return new Date(+m[3],+m[2]-1,+m[1])}return null}
const resolving={};let resolveQ=Promise.resolve();
function resolveTab(a){
  const sh=S.sheets[a.id];if(!sh||sh.status!=="ok"||resolving[a.id+sh.id])return;
  // Il link in Notion indica un foglio preciso (gid): vale quello, senza indovinare dalle date
  if(a.sheetGid&&sh.id===a.sheetId&&!sh.picked)return;
  resolving[a.id+sh.id]=1;
  resolveQ=resolveQ.then(async()=>{
    try{
      let tabs=sh.tabs;if(!tabs&&S.adapter.tabs){try{tabs=(await S.adapter.tabs(sh.id)).map(t=>t.name)}catch(e){}}
      if(!tabs||tabs.length<2)return;
      const B=await S.adapter.bundle([sh.id],{maxTabs:12,maxRows:220});const b=B&&B.find(x=>x&&x.id===sh.id);if(!b||!b.tabs)return;
      const its=[];b.tabs.forEach((t,idx)=>{if(isHiddenDraft(sh.id,t.gid))return;try{const P=parseSheet(t.values);if(P.kind!=="scheda"||!hasPlan(P)||!P.sections.some(x=>x.items.some(i=>!i.empty)))return;its.push({idx,name:t.name,num:numOfTab(t.name),when:P.meta.when||headDate(t.values),values:t.values})}catch(e){}});
      if(its.length<2)return;
      const fl=S.files[a.id],fm=(fl&&fl.list&&fl.list.find(f=>f.id===sh.id))||{};
      inferDates({created:fm.created||b.created,updated:fm.updated||b.updated},its);
      const hidN=(S.bozze||[]).filter(d=>d.sheetId===sh.id&&!d.publishedAt).map(d=>d.tab),vis=its.filter(t=>!hidN.includes(t.name)),live=vis.filter(t=>+t.when<=Date.now()),base=live.length?live:vis.length?vis:its;
      const pool=base.filter(t=>!t.est).length?base.filter(t=>!t.est):base;
      const cur=its.find(t=>t.name===sh.tab),best=pool.slice().sort((x,y)=>(+y.when-+x.when)||(y.idx-x.idx))[0];
      if(!best||best.name===sh.tab||(cur&&base.includes(cur)&&!cur.est&&+cur.when>=+best.when))return;
      const now=S.sheets[a.id];if(!now||now.id!==sh.id)return;
      S.pickTab[a.id]=best.name;setSheet(a.id,{id:sh.id,tab:best.name,tabs,values:best.values,url:sh.url,picked:sh.tab});renderSoon();
    }catch(e){}
  });
}
async function loadAll(fresh){
  S.load.state="loading";renderSoon();for(const k in resolving)delete resolving[k];
  try{
    const list=await S.adapter.athletes(fresh);
    S.athletes=finalize(list);S.load={state:"ok",err:null,at:new Date()};
    route(true);renderSoon();
    loadNotes();
    loadClients();
    await scanSheets(fresh);
    cacheSave();
  }catch(e){S.load={state:"error",err:e,at:S.load.at};renderSoon()}
}
async function loadNotes(){
  if(!S.notes.length)S.notesState="loading";renderSoon();
  try{S.notes=(await S.adapter.notes()).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));S.notesState="ok";cacheSave()}
  catch(e){S.notesState="error";S.notesErr=e}
  renderSoon();
}
async function loadClients(){
  if(!S.adapter||!S.adapter.caps.client)return;
  S.clientsState="loading";
  try{
    const since=iso(addDays(today(),-120));
    const [all,lg]=await Promise.all([S.adapter.clientsAll?S.adapter.clientsAll():S.adapter.clients().then(c=>({clients:c})),S.adapter.fbLog(since).catch(()=>[])]);
    const cl=all.clients||[];
    S.clients={};cl.forEach(c=>{S.clients[c.athleteId]=c});S.fbLog=lg||[];S.clientsState="ok";
    S.gest={};(all.gest||[]).forEach(g=>{S.gest[g.athleteId]=g});S.bozze=all.drafts||[];
  }catch(e){S.clientsState="error"}
  renderSoon();
}
let scanning=false;
async function scanSheets(fresh){
  if(scanning&&!fresh)return;scanning=true;
  const sel=byId(S.sel);
  const list=S.athletes.filter(a=>a.sheetId&&a.active).sort((x,y)=>(y===sel)-(x===sel));
  const q=list.filter(a=>fresh||!S.sheets[a.id]||S.sheets[a.id].status!=="ok"||S.load.state!=="cached");
  q.forEach(a=>{if(!S.sheets[a.id]||S.sheets[a.id].status!=="ok")S.sheets[a.id]={status:"queued"}});
  const B=S.adapter.batch,chunks=[];for(let i=0;i<q.length;i+=B)chunks.push(q.slice(i,i+B));
  const worker=async()=>{while(chunks.length){const ch=chunks.shift();
    try{const g={};ch.forEach(a=>{if(a.sheetGid)g[a.sheetId]=a.sheetGid});const m=await S.adapter.sheets(ch.map(a=>a.sheetId),fresh,g);
      ch.forEach(a=>{const r=m[a.sheetId];if(r&&!r.error)setSheet(a.id,r);else if(!S.sheets[a.id]||S.sheets[a.id].status!=="ok")S.sheets[a.id]={status:"error",err:{code:r&&r.code||"sheet",message:r?r.error:"File non trovato"}}})}
    catch(e){ch.forEach(a=>{if(!S.sheets[a.id]||S.sheets[a.id].status!=="ok")S.sheets[a.id]={status:"error",err:e}})}
    renderSoon()}};
  await Promise.all([worker(),worker(),worker()]);
  scanning=false;renderSoon();
  S.athletes.forEach(a=>{const sh=S.sheets[a.id];if(sh&&sh.status==="ok"&&(sh.tabs?sh.tabs.length>1:S.adapter.kind==="claude"))resolveTab(a)});
}
// link in Notion a un file che non esiste più: mostra la scheda più recente trovata su Drive
function missingFallback(a,e){
  if(S.alt[a.id]||!/mancante|not found|non trovat|404|eliminat|given id|requested entity|unable to open|impossibile aprire/i.test(String(e&&(e.message||e))))return;
  ensureFiles(a).then(fl=>{const f=fl&&fl.list&&fl.list.find(x=>x.kind==="scheda"&&x.id!==a.sheetId);if(f&&!S.alt[a.id]){S.alt[a.id]={id:f.id,title:f.title,auto:true,why:"missing"};renderSoon()}});
}
async function loadOneSheet(a,fresh){
  if(!a.sheetId)return;if(!S.sheets[a.id]||S.sheets[a.id].status!=="ok")S.sheets[a.id]={status:"loading"};renderSoon();
  try{setSheet(a.id,await S.adapter.sheet(a.sheetId,S.pickTab[a.id]||null,fresh,S.pickTab[a.id]?null:a.sheetGid));resolveTab(a)}catch(e){if(!S.sheets[a.id]||S.sheets[a.id].status!=="ok")S.sheets[a.id]={status:"error",err:e};
    missingFallback(a,e)}
  renderSoon();
}
async function ensureFiles(a,fresh){
  if(S.files[a.id]&&!fresh&&S.files[a.id].status!=="error")return S.files[a.id];
  S.files[a.id]={status:"loading"};renderSoon();
  try{
    const raw=await S.adapter.files(a);
    const re=new RegExp("(^|[^a-z])"+norm(surname(a.name)).replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"([^a-z]|$)");
    const linked=S.notes.filter(n=>n.athleteId===a.id&&n.kind==="file").map(n=>({id:sheetIdOf(n.text),title:n.athleteName&&n.signal?("File collegato · "+n.signal):"File collegato",url:n.text,updated:n.createdAt,linked:true,lk:n.signal})).filter(f=>f.id);
    const seen=new Set();let list=[];
    (S.extra[a.id]||[]).concat(linked).concat(raw.filter(f=>f.linked||(re.test(norm(f.title))&&!classifyTpl(f.title)))).forEach(f=>{if(seen.has(f.id))return;seen.add(f.id);list.push(f)});
    list.forEach(f=>{f.kind=f.lk||( /\btest\b/i.test(f.title)?"test":/\bscheda\b/i.test(f.title)?"scheda":/valutazione|\bvf\b/i.test(f.title)?"vf":"scheda");f.current=f.id===a.sheetId||f.id===a.valId});
    list.sort((x,y)=>String(y.updated).localeCompare(String(x.updated)));
    S.files[a.id]={status:"ok",list};
  }catch(e){S.files[a.id]={status:"error",err:e}}
  renderSoon();return S.files[a.id];
}
async function ensureTests(a,fresh){
  if(S.tests[a.id]&&!fresh&&S.tests[a.id].status!=="error")return;
  S.tests[a.id]={status:"loading"};renderSoon();
  try{
    const fl=await ensureFiles(a,fresh);
    const ids=[];if(a.valId)ids.push(a.valId);
    if(fl.status==="ok")fl.list.filter(f=>f.kind==="test"||f.kind==="vf").slice(0,4).forEach(f=>{if(!ids.includes(f.id))ids.push(f.id)});
    if(!ids.length){S.tests[a.id]={status:"ok",sessions:[]};renderSoon();return}
    const files=await S.adapter.bundle(ids.slice(0,4));
    const meta={};if(fl.list)fl.list.forEach(f=>meta[f.id]=f);
    const sessions=[];
    files.forEach(f=>{if(f.error)return;(f.tabs||[]).forEach(t=>{
      const P=parseSheet(t.values);if(!P.sections.length)return;
      const date=parseIt(t.name)||parseIt(P.meta.data)||anyDate(f.updated||(meta[f.id]&&meta[f.id].updated));
      const dl=parseIt(t.name)?fdy(parseIt(t.name)):parseIt(P.meta.data)?fdy(parseIt(P.meta.data)):String(t.name).slice(0,24);
      sessions.push({dlabel:dl,key:f.id+"|"+t.name,fileId:f.id,title:f.title||(meta[f.id]&&meta[f.id].title)||"Test",url:f.url,tab:t.name,values:t.values,P,date,vf:f.id===a.valId||/valutazione|\bvf\b/i.test(f.title||"")});
    })});
    sessions.sort((x,y)=>(y.date?y.date.getTime():0)-(x.date?x.date.getTime():0));
    S.tests[a.id]={status:"ok",sessions,errors:files.filter(f=>f.error).length};
  }catch(e){S.tests[a.id]={status:"error",err:e}}
  renderSoon();
}
async function ensurePage(a,fresh){
  if(S.bodies[a.id]&&!fresh&&S.bodies[a.id].status!=="error")return;
  S.bodies[a.id]={status:"loading"};renderSoon();
  try{S.bodies[a.id]={status:"ok",text:await S.adapter.page(a)}}catch(e){S.bodies[a.id]={status:"error",err:e}}
  renderSoon();
}
async function ensureAlt(a){
  const alt=S.alt[a.id];if(!alt||alt.sh)return;
  alt.loading=true;renderSoon();
  try{const r=await S.adapter.sheet(alt.id,null,false,alt.gid||null);const P=parseSheet(r.values);alt.sh={status:"ok",id:r.id,tab:r.tab,values:r.values,url:r.url,P,an:analyze(P)}}
  catch(e){alt.sh={status:"error",err:e}}
  alt.loading=false;renderSoon();
}
async function loadHistory(a){
  const fl=await ensureFiles(a);if(fl.status!=="ok")return;
  const files=fl.list.filter(f=>f.kind==="scheda"&&(f.linked||!NOT_SCHEDA.test(norm(f.title)))).slice(0,8);
  const H=S.hist[a.id]={status:"loading",done:0,total:files.length,items:[]};renderSoon();
  const sigs=new Set();
  for(let k=0;k<files.length;k+=4){
    const chunk=files.slice(k,k+4);let B=[];
    try{B=await S.adapter.bundle(chunk.map(f=>f.id),{maxTabs:12,maxRows:220})}catch(e){}
    for(const f of chunk){
      const b=B.find(x=>x&&x.id===f.id);H.done++;
      if(!b||!b.tabs)continue;
      const its=[];
      b.tabs.forEach((t,idx)=>{
        try{const P=parseSheet(t.values);if(P.kind!=="scheda"||!hasPlan(P))return;
          const D=maxWeek(P)||6,pl=planFor(P,D);if(!pl.ex.length)return;
          its.push({idx,name:t.name,num:numOfTab(t.name),when:P.meta.when||null,pl,P})}catch(e){}
      });
      inferDates({created:f.created||b.created,updated:f.updated||b.updated},its);
      its.forEach(t=>{
        const sig=t.pl.ex.map(e=>e.label+":"+e.perW.map(p=>p?p.kg+"x"+p.sets:"-").join(",")).join("|");if(sigs.has(sig))return;sigs.add(sig);
        const nm=String(t.name||"").replace(/\|/g,"").trim();
        H.items.push({title:b.tabs.length>1&&nm?f.title+" · "+nm:f.title,date:t.when,approx:!!t.approx,fixed:!!t.fixed,pl:t.pl,url:f.url});
      });
      renderSoon();
    }
  }
  H.status="ok";renderSoon();
}

/* ================= azioni ================= */
async function saveEdit(){
  const e=S.edit;if(!e||S.saving)return;
  const cells=[];
  Object.keys(e.vals).forEach(c=>{const ci=+c;if(!same(e.vals[c],e.orig[c]))cells.push({r:e.r,c:ci,old:e.orig[c]||"",value:e.vals[c]})});
  if(!cells.length){S.edit=null;render();return}
  S.saving=true;S.editErr=null;render();
  try{
    const res=await S.adapter.update(e.sheetId,e.tab,cells);
    if(res&&res.conflict){S.editErr="Nel frattempo il file è cambiato (forse l'atleta ha scritto il feedback). Ho ricaricato la riga: ricontrolla e salva di nuovo.";
      res.conflict.forEach(k=>{e.orig[k.c]=k.cur});patchValues(e,res.conflict.map(k=>({r:k.r,c:k.c,value:k.cur})));}
    else{patchValues(e,cells);S.edit=null;toast("Salvato su Google Sheets")}
  }catch(err){S.editErr="Non salvato: "+errText(err,"Google Sheets")}
  S.saving=false;render();
}
function patchValues(e,cells){
  const apply=obj=>{if(!obj||!obj.values)return;cells.forEach(c=>{while(obj.values.length<c.r)obj.values.push([]);const row=obj.values[c.r-1];while(row.length<=c.c)row.push("");row[c.c]=c.value});obj.P=parseSheet(obj.values);if(obj.an!==undefined)obj.an=analyze(obj.P)};
  if(e.where==="current"){const sh=S.sheets[e.aid];apply(sh);cacheSave()}
  else if(e.where==="alt"){const al=S.alt[e.aid];if(al&&al.sh)apply(al.sh)}
  else if(e.where==="test"){const t=S.tests[e.aid];if(t&&t.sessions){const s=t.sessions.find(x=>x.key===e.skey);if(s)apply(s)}}
}
async function addNote(a,data){
  const n=Object.assign({id:"n"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),createdAt:new Date().toISOString(),athleteId:a.id,athleteName:a.name,kind:"nota",week:null,signal:"",text:""},data);
  S.notes.unshift(n);renderSoon();
  try{await S.adapter.noteAdd(n);cacheSave();return true}
  catch(e){S.notes=S.notes.filter(x=>x!==n);toast("Nota non salvata: "+errText(e,"Google Sheets"));renderSoon();return false}
}
async function delNote(id){
  const n=S.notes.find(x=>x.id===id);if(!n)return;S.notes=S.notes.filter(x=>x!==n);renderSoon();
  try{await S.adapter.noteDel(n);cacheSave()}catch(e){S.notes.unshift(n);toast("Non eliminata: "+errText(e,"Google Sheets"));renderSoon()}
}
async function ensureTemplates(){
  if(S.templates||S.tplLoading)return;S.tplLoading=true;renderSoon();
  try{S.templates=await S.adapter.templates();S.tplErr=null}catch(e){S.tplErr=e}
  S.tplLoading=false;renderSoon();
}
function nextMonday(){const d=today(),w=d.getDay();return w===1?d:addDays(d,(8-w)%7||7)}
function defaultTitle(n){
  const a=n.aid==="__new"?(n.nc&&n.nc.name.trim()?{name:n.nc.name.trim(),src:n.nc.db}:null):byId(n.aid);if(!a)return"";const d=fdy(pd(n.date));
  if(n.kind==="scheda")return a.src==="vf"?"SCHEDA VF – "+a.name:a.name+" — Scheda "+d;
  if(n.kind==="test-online")return a.name+" — Test online | Serkis";
  if(n.kind==="test-presenza")return a.name+" — Test in presenza | Serkis";
  return"VF – "+a.name;
}
function notionDefault(a,kind){if(!a)return false;if(kind==="vf")return!a.valId;if(kind!=="scheda")return false;return!a.sheetId||!!(a.wk&&a.wk.scad&&a.wk.scad.rank<=1)}
// 3.7 · file del cliente dove aggiungere il foglio nuovo (scheda: file della scheda attuale · test: ultimo file test)
function nuovoTarget(n){
  const a=n&&n.aid&&n.aid!=="__new"?byId(n.aid):null;if(!a)return null;
  if(n.kind==="scheda"&&a.sheetId&&a.src==="coach"){const F=S.ftabs[a.id];return{id:a.sheetId,title:F&&F.title||"il file della scheda attuale"}}
  if(/^test/.test(n.kind)){const c=S.clients[a.id];if(c&&c.testSheet)return{id:c.testSheet,title:"il file dei test"};
    const fl=S.files[a.id];const f=fl&&fl.list&&fl.list.find(x=>x.kind==="test");if(f)return{id:f.id,title:f.title}}
  return null;
}
function defaultTab(n){return n.kind==="scheda"?"Scheda dal "+fd(pd(n.date)):fdy(pd(n.date))}
function initNuovo(kind,aid){
  const a=byId(aid);
  S.nuovo={nc:null,kind:kind||"scheda",aid:aid||"",tpl:"",date:iso(kind&&kind!=="scheda"?today():nextMonday()),weeks:(a&&a.dur)||6,title:"",titleEdited:false,notion:notionDefault(a,kind||"scheda"),where:"same",tab:"",tabEdited:false};
  S.created=null;S.createErr=null;
  if(S.nuovo.kind==="cliente")ncStart(S.nuovo);
}
/* ---- nuovo cliente: riga in Notion con i campi scelti qui ---- */
async function ensureSchema(){
  if(S.nSchema||S.nSchemaLoading||!S.adapter||!S.adapter.notionSchema)return;S.nSchemaLoading=true;renderSoon();
  try{S.nSchema=await S.adapter.notionSchema();S.nSchemaErr=null}catch(e){S.nSchemaErr=e}
  S.nSchemaLoading=false;if(S.nuovo&&S.nuovo.nc)ncDefaults(S.nuovo);renderSoon();
}
function ncStart(n,db){n.nc={db:db||(n.kind==="vf"?"vf":"coach"),name:"",props:{},touched:{}};ncDefaults(n);ensureSchema()}
const NC_LABEL={"Multi-select":"Tipo / sede","Status programma":"Status programma"};
const NC_HIDE_OPT=/^(Not started|In progress|Done)$/;
// Campi che la scheda imposta già da sola quando la collega in Notion
function ncAuto(n){
  if(!n.nc)return[];const coach=n.nc.db==="coach";
  if(n.kind==="scheda")return coach?["Data inizio","Durata scheda"]:["Inizio programma","Scheda"];
  if(n.kind==="vf"&&!coach)return["Valutazione"];
  return[];
}
function ncFields(n){const L=(S.nSchema&&S.nSchema[n.nc.db])||[],auto=ncAuto(n),rk={status:0,select:1,multi_select:1,date:2,number:3,checkbox:3,url:4,email:4,phone_number:4,rich_text:5};
  return L.filter(f=>!auto.includes(f.name)&&f.name!=="Data fine precedente").sort((x,y)=>(rk[x.type]-rk[y.type]))}
function ncDefaults(n){
  const nc=n.nc;if(!nc||!S.nSchema)return;const L=S.nSchema[nc.db]||[],has=(f,o)=>{const x=L.find(z=>z.name===f);return x&&(!o||x.options.includes(o))};
  const set=(f,v)=>{if(!nc.touched[f]&&has(f,typeof v==="string"&&L.find(z=>z.name===f&&/select|status/.test(z.type))?v:null))nc.props[f]=v};
  if(nc.db==="coach"){
    set("Status programma",n.kind==="scheda"?"Da mandare":/^test/.test(n.kind)?"Mandare test/testare":"Da fare");
    set("Stato",n.kind==="scheda"?"In corso":"Da fare");
    if(has("Inizio abbonamento"))set("Inizio abbonamento",n.kind==="scheda"?n.date:iso(today()));
    if(/^test/.test(n.kind)&&has("Data prima valutazione"))set("Data prima valutazione",n.date);
    if(n.kind==="cliente"){if(has("Durata scheda","6 set"))set("Durata scheda","6 set")}
  }else{
    set("Stato","Da fare");
    if(has("Data prima valutazione"))set("Data prima valutazione",n.kind==="vf"?n.date:iso(today()));
  }
}
function ncPanel(n){
  const nc=n.nc,isK=n.kind==="cliente";
  let h=`<section class="ncard"><div class="nc-h"><b>${isK?"Dati del cliente in Notion":"Nuovo cliente"}</b><small>Creo la riga in Notion con questi campi${n.kind==="scheda"?" e ci collego la scheda":""}.</small></div>`;
  h+=`<div class="fld"><span>Database</span><div class="seg">${[["coach","Coaching"],["vf","Kineva · Valutazione funzionale"]].map(([k,l])=>`<button class="chip" type="button" data-ncdb="${k}" aria-pressed="${nc.db===k}">${l}</button>`).join("")}</div></div>`;
  h+=`<label class="fld"><span>Nome e cognome</span><input class="inp" id="nf-ncname" value="${esc(nc.name)}" placeholder="Es. Mario Rossi" autocomplete="off"></label>`;
  if(S.nSchemaLoading||(!S.nSchema&&!S.nSchemaErr))return h+`<span class="loading">Leggo i campi da Notion…</span></section>`;
  if(S.nSchemaErr)return h+`<span class="err-t">${/sconosciuta/i.test(String(S.nSchemaErr.message||""))?"Il backend va aggiornato per creare clienti.":esc(errText(S.nSchemaErr,"Notion"))}</span></section>`;
  if(S.nSchema[nc.db+"Err"])return h+`<span class="err-t">${esc(S.nSchema[nc.db+"Err"])}</span></section>`;
  ncFields(n).forEach(f=>{
    const lab=esc(NC_LABEL[f.name]||f.name),v=nc.props[f.name],id=`data-ncp="${esc(f.name)}"`;
    if(/select|status/.test(f.type)){
      const opts=f.options.filter(o=>!NC_HIDE_OPT.test(o)||f.options.every(x=>NC_HIDE_OPT.test(x)));
      const on=o=>f.type==="multi_select"?[].concat(v||[]).includes(o):v===o;
      h+=`<div class="fld"><span>${lab}</span>${opts.length<=8?`<div class="seg">${opts.map(o=>`<button class="chip" type="button" data-ncopt="${esc(f.name)}" data-v="${esc(o)}" aria-pressed="${on(o)}">${esc(o)}</button>`).join("")}</div>`:`<select ${id}><option value="">—</option>${opts.map(o=>`<option ${on(o)?"selected":""}>${esc(o)}</option>`).join("")}</select>`}</div>`;
    }else if(f.type==="date")h+=`<label class="fld"><span>${lab}</span><input class="inp" type="date" ${id} value="${esc(v||"")}"></label>`;
    else if(f.type==="checkbox")h+=`<label class="check"><input type="checkbox" ${id} ${v?"checked":""}><span>${lab}</span></label>`;
    else h+=`<label class="fld"><span>${lab}</span><input class="inp" ${id} type="${f.type==="number"?"number":"text"}" value="${esc(v==null?"":v)}" placeholder="${f.type==="url"?"Link (facoltativo)":"Facoltativo"}"></label>`;
  });
  const auto=ncAuto(n).filter(x=>(S.nSchema[nc.db]||[]).some(f=>f.name===x)||x==="Scheda");
  if(auto.length)h+=`<p class="hint">${esc(auto.join(", "))}: li compila la ${n.kind==="vf"?"valutazione":"scheda"} che crei qui sotto.</p>`;
  return h+`</section>`;
}
function ncPayload(n){const nc=n.nc,out={},names=new Set(ncFields(n).map(f=>f.name));
  Object.keys(nc.props).forEach(k=>{const v=nc.props[k];if(names.has(k)&&v!=null&&v!==""&&!(Array.isArray(v)&&!v.length))out[k]=v});return out}
async function newAthlete(n){
  const name=n.nc.name.trim();if(!name)throw{code:"input",message:"Scrivi nome e cognome del cliente."};
  const dup=S.athletes.find(x=>norm(x.name)===norm(name));
  if(dup&&!n.nc.dupOk){n.nc.dupOk=true;throw{code:"input",message:name+" esiste già in Notion. Premi di nuovo per crearlo comunque."}}
  S.creatingStep="Creo il cliente in Notion…";render();
  const r=await S.adapter.athleteNew({db:n.nc.db,name,props:ncPayload(n)});
  return r.athlete;
}
async function doCreate(){
  const n=S.nuovo;if(S.creating)return;
  if(n.kind==="cliente"){
    S.creating=true;S.createErr=null;render();
    try{const x=await newAthlete(n);S.created={kind:"cliente",aid:x.id,src:x.src,title:x.name,url:x.notionUrl};loadAll(true)}
    catch(e){S.createErr=e&&e.code==="input"?e.message:"Cliente non creato: "+errText(e,"Notion")}
    S.creating=false;S.creatingStep=null;render();return;
  }
  const isNew=n.aid==="__new";let a=isNew?null:byId(n.aid);if(!a&&!isNew)return;
  const tpls=(S.templates||[]).filter(t=>t.kind===n.kind);const tpl=tpls.find(t=>t.id===n.tpl)||pickTpl(tpls);
  if(!tpl){S.createErr="Nessun template trovato per questo tipo.";render();return}
  if(isNew&&!n.nc.name.trim()){S.createErr="Scrivi nome e cognome del cliente.";render();return}
  const title=(n.titleEdited?n.title:defaultTitle(n)).trim();if(!title){S.createErr="Scrivi un titolo.";render();return}
  S.creating=true;S.createErr=null;render();
  const kind=n.kind==="scheda"?"scheda":n.kind==="vf"?"vf":"test";
  if(isNew){
    try{a=await newAthlete(n);n.aid=a.id;n.nc=null}
    catch(e){S.createErr=e&&e.code==="input"?e.message:"Cliente non creato: "+errText(e,"Notion");S.creating=false;S.creatingStep=null;render();return}
  }
  const tg=!isNew&&n.where==="same"&&(kind==="scheda"||kind==="test")?nuovoTarget(n):null;
  const tabName=tg?((n.tabEdited?n.tab:defaultTab(n)).trim()||defaultTab(n)):"";
  S.creatingStep=tg?"Aggiungo il foglio nel file…":"Creo il file…";render();
  try{
    const res=await S.adapter.create({templateId:tpl.id,kind,title,name:a.name,startDate:n.date,weeks:+n.weeks||6,
      athleteId:a.id,src:a.src,intoId:tg?tg.id:null,tabName,setNotion:!tg&&S.adapter.caps.notionWrite&&(isNew||n.notion)&&(kind==="scheda"||kind==="vf")});
    S.created={id:res.id,url:res.url,title:tg?tabName:title,kind,aid:a.id,name:a.name,notion:res.notion||{},isNew,same:!!tg,fileTitle:tg?tg.title:"",gid:res.gid||null,draft:!!res.draft};
    if(res.draft)S.bozze=(S.bozze||[]).concat([res.draft]);
    if(tg){delete S.ftabs[a.id];delete S.tests[a.id];S.creating=false;S.creatingStep=null;render();return}
    (S.extra[a.id]=S.extra[a.id]||[]).unshift({id:res.id,title,url:res.url,updated:new Date().toISOString(),lk:kind==="test"?"test":kind});
    delete S.files[a.id];delete S.tests[a.id];
    if(isNew||(res.notion&&res.notion.ok)){loadAll(true)}
  }catch(e){S.createErr=(isNew?a.name+" è stato creato in Notion, ma il file no: ":"Non creato: ")+errText(e,"Google Drive")+(isNew?". Riprova: il cliente ora è nell'elenco.":"")}
  S.creating=false;S.creatingStep=null;render();
}
// Predefinito: il template nuovo (quello della scheda di Mattia Minischetti), poi il vecchio
function pickTpl(tpls){return tpls.find(t=>/template\s*b\b|giallo/i.test(t.title))||tpls.find(t=>/^Serkis Training Template$/i.test(t.title.trim()))||tpls[0]}
function tplLabel(t){return /template\s*b\b|giallo/i.test(t.title)?"Template nuovo (come Mattia Minischetti)":/^Serkis Training Template$/i.test(t.title.trim())?"Template vecchio":t.title}

/* ================= rendering ================= */
function render(){
  document.body.dataset.view=S.view;
  renderBar();renderSide();
  const ae=document.activeElement;
  if(ae&&$("#main").contains(ae)&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)&&S.view===S.lastView&&S.sel===S.lastSel){pendingMain=true;return}
  pendingMain=false;S.lastView=S.view;S.lastSel=S.sel;renderMain();
  const k=S.view+"|"+(S.sel||"");if(k!==S.animKey){S.animKey=k;anim($("#main"),"enter")}
}
const calm=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function anim(el,cls){if(typeof el==="string")el=document.querySelector(el);if(!el||calm())return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);const end=e=>{if(e.target!==el)return;el.classList.remove(cls);el.removeEventListener("animationend",end)};el.addEventListener("animationend",end)}
function renderBar(){
  const s=S.load,el=$("#sync");let t="";
  if(!S.adapter)t="";else if(s.state==="loading")t=S.athletes.length?"Aggiorno…":"Carico…";
  else if(s.state==="error")t=s.at?"Offline · dati delle "+p2(s.at.getHours())+":"+p2(s.at.getMinutes()):"Non collegato";
  else{const tot=S.athletes.filter(a=>a.sheetId&&a.active).length,ok=S.athletes.filter(a=>a.sheetId&&a.active&&S.sheets[a.id]&&["ok","error"].includes(S.sheets[a.id].status)).length;
    t=(ok<tot?"Schede "+ok+"/"+tot+" · ":"")+(s.at?"Agg. "+p2(s.at.getHours())+":"+p2(s.at.getMinutes()):"")}
  el.textContent=t;
  const rb=$("#refresh");rb.classList.toggle("spin",s.state==="loading"||scanning);rb.disabled=!S.adapter;
  ["oggi","calendario","atleti","nuovo","feedback","impostazioni"].forEach(k=>{const b=$("#tb-"+k);if(b)b.setAttribute("aria-current",S.view===k||(k==="atleti"&&S.view==="atleta"&&!["oggi","feedback","calendario"].includes(S.prev))||(k===S.prev&&S.view==="atleta"&&k!=="atleti")?"page":"false")});
  const nb=fbNewCount(),bd=$("#fbbadge");if(bd){bd.hidden=!nb;bd.textContent=nb>9?"9+":String(nb)}
  const sa=S.view==="atleta"?byId(S.sel):null;$("#crumb").textContent=sa?sa.name:"";
  $("#menubtn").hidden=!sa;
  renderSheet();
  $("#backlbl").textContent=S.view==="atleta"?"":"Indietro";
}
function avatar(a){const sg=signalOf(a).level;return`<span class="av" aria-hidden="true">${esc(a.ini)}<i class="${sg}"></i></span>`}
function rowSub(a){
  const b=[SEDE[a.sede]];
  if(a.wk){if(a.wk.future&&a.runWk&&!a.runWk.future)b.push("Sett. "+Math.min(a.runWk.week,a.run.dur||a.runWk.week)+(a.run.dur?"/"+a.run.dur:"")+" · nuova dal "+fd(a.startD));else if(a.wk.future)b.push("inizia il "+fd(a.startD));else if(a.dur)b.push("Sett. "+a.wk.week+"/"+a.dur+" · fino "+fd(a.wk.end));else b.push("Sett. "+a.wk.week+(a.src==="vf"?" protocollo":""))}
  else b.push("data inizio mancante");return b.join(" · ");
}
function statusPill(a){
  if(a.status==="In corso")return"";if(isTest(a))return`<span class="pill ink">Test</span>`;
  if(a.status==="Da fare")return`<span class="pill warn">Da fare</span>`;if(a.status==="In coda")return`<span class="pill">In coda</span>`;
  if(a.status==="Fine collaborazione")return`<span class="pill dim">Finita</span>`;return`<span class="pill">${esc(a.status)}</span>`;
}
const FOCUS={schede:"Schede da preparare",test:"Test e partenze",guardare:"Da guardare",kineva:"Kineva"};
function renderSide(){
  const opts=[["all","Tutti"],["stenika","Stenika"],["online","Online"],["kineva","Kineva"]];
  if(S.athletes.some(a=>a.sede==="altro"))opts.push(["altro","Da classificare"]);
  $("#sede").innerHTML=opts.map(([v,l])=>`<button class="chip" type="button" data-sede="${v}" aria-pressed="${S.filter.sede===v}">${l}</button>`).join("");
  $("#stato").value=S.filter.stato;$("#sort").value=S.sort;$("#stato").disabled=!!S.filter.focus;
  $("#focusbar").innerHTML=S.filter.focus?`<div class="focusbar"><span class="dot bad"></span>Filtro: ${FOCUS[S.filter.focus]}<button type="button" data-act="clear-focus">Togli</button></div>`:"";
  const el=$("#list"),foot=$("#listfoot");
  if(!S.adapter){el.innerHTML="";foot.textContent="";return}
  if(!S.athletes.length){
    el.innerHTML=S.load.state==="error"?`<div class="notice err">${esc(errText(S.load.err,S.mode==="claude"?"Notion":"Il backend"))}<br><button class="btn sm" type="button" data-act="reload">Riprova</button></div>`:`<p class="loading">Leggo gli atleti da Notion…</p>`;
    foot.textContent="";return;
  }
  const L=visible();
  const grouped=S.sort==="urgenza"&&!S.filter.focus&&!S.filter.q;
  const grpOf=a=>BUCKET[bucket(a)];
  let lastG="";
  el.innerHTML=L.length?L.map(a=>{
    let gh="";if(grouped){const g=grpOf(a);if(g!==lastG){lastG=g;gh=`<div class="grp"><span>${g}</span><span>${L.filter(x=>grpOf(x)===g).length}</span></div>`}}
    const sc=a.active&&a.wk&&a.wk.scad,sh=S.sheets[a.id],sg=a.active?signalOf(a):null;
    const flags=[sc?`<span class="pill ${sc.rank===2?"info":sc.level}">${esc(sc.rank===2?"Penultima":sc.label)}</span>`:sg&&sg.level==="bad"?`<span class="pill bad">Attenzione</span>`:sg&&sg.level==="warn"&&!sg.manual?`<span class="pill warn">Da guardare</span>`:"",statusPill(a),sh&&sh.status==="error"?`<span class="pill dim">Scheda?</span>`:""].join("");
    return gh+`<button class="row" type="button" data-id="${a.id}" aria-current="${S.sel===a.id&&S.view==="atleta"}">${avatar(a)}<span><span class="r-name">${esc(a.name)}</span><span class="r-sub">${esc(rowSub(a))}</span></span><span class="r-flags">${flags}</span></button>`;
  }).join(""):`<div class="empty">Nessun atleta con questi filtri.</div>`;
  foot.textContent=L.length+" su "+S.athletes.length+" atleti"+(S.load.state==="error"?" · ultimo aggiornamento non riuscito":"");
}
function renderMain(){
  const m=$("#main");
  if(!S.adapter){m.innerHTML=S.mode==="app"?viewSetup():`<p class="loading">Collego i connettori…</p>`;return}
  if(S.view==="atleta"){const a=byId(S.sel);m.innerHTML=a?viewAtleta(a):(S.athletes.length?`<div class="empty">Atleta non trovato.</div>`:`<p class="loading">Carico…</p>`);afterAtleta(a);return}
  if(S.view==="nuovo"){m.innerHTML=viewNuovo();return}
  if(S.view==="impostazioni"){m.innerHTML=viewImpostazioni();return}
  if(S.view==="feedback"){m.innerHTML=viewFeedback();return}
  if(S.view==="calendario"){m.innerHTML=viewCalendario();return}
  if(S.view==="atleti"){m.innerHTML=`<div class="pick"><p>Scegli un atleta dall'elenco.</p><p class="mut">Le cose da fare di oggi sono nella pagina <button class="lnk" type="button" data-go="oggi">Oggi</button>.</p></div>`;return}
  m.innerHTML=viewOggi();
}

/* ---- oggi ---- */
// Cose da fare: una riga per atleta, con il bottone giusto
// Test compilato dal link cliente, non ancora seguito da una scheda nuova
function testDoneOf(a){const c=S.clients[a.id];if(!c||!c.testDone)return null;const d=new Date(c.testDone);if(isNaN(d)||Date.now()-d>30*864e5)return null;
  const d0=new Date(d.getFullYear(),d.getMonth(),d.getDate());if(a.startD&&a.startD>=d0)return null;return d}
function testSentOf(a){const c=S.clients[a.id];return!!(c&&c.testSheet&&!c.testDone)}
/* ---- 3.6 · stato, settimane, giornate e test dall'app ---- */
const STATI_C=[["Da fare","Scheda da preparare","bad"],["In coda","In attesa di partire",""],["Da mandare","Scheda pronta da inviare","warn"],["Mandare test/testare","Settimana test","info"],["Testando","Sta facendo i test","info"],["In corso","Scheda in corso","ok"],["Fine collaborazione","Non più attivo",""]];
function statiOf(a){if(a.src!=="vf")return STATI_C;const seen=[...new Set(S.athletes.filter(x=>x.src==="vf"&&x.status&&x.status!=="—").map(x=>x.status))];return seen.map(v=>[v,"",""])}
function stCls(st){const x=STATI_C.find(y=>y[0]===st);return x?x[2]:""}
function refreshA(a){a.wk=weekInfo(a.startD,a.dur);a.active=a.status!=="Fine collaborazione"}
async function setAthlete(a,o,msg){
  if(!S.adapter||!S.adapter.caps.set){toast("Disponibile solo nell'app");return false}
  const prev={status:a.status,dur:a.dur};
  if(o.status)a.status=o.status;if(o.weeks)a.dur=o.weeks;refreshA(a);S.busySet=a.id;render();
  try{const r=await S.adapter.athleteSet(a,o);if(r&&r.client)S.clients[a.id]=Object.assign(S.clients[a.id]||{},r.client);toast(msg||"Salvato in Notion");return true}
  catch(e){a.status=prev.status;a.dur=prev.dur;refreshA(a);toast("Non riesco a salvare: "+errText(e));return false}
  finally{S.busySet=null;render()}
}
/* ---- 3.7 · Coaching e Kineva separati, gestione con Simo, bozze ---- */
let _vfSrc=null,_vfSet=new Set();
function vfNames(){if(_vfSrc!==S.athletes){_vfSrc=S.athletes;_vfSet=new Set(S.athletes.filter(x=>x.src==="vf").map(x=>norm(x.name).trim()))}return _vfSet}
// Kineva: le persone del database Kineva (anche quando la scheda arriva dal Coaching). Le segue solo Serkis.
function isKineva(a){return a.src==="vf"||/KINEVA/i.test(a.tag||"")||vfNames().has(norm(a.name).trim())}
function gestOf(a){return(S.gest&&S.gest[a.id])||null}
function shared(a){const g=gestOf(a);return!isKineva(a)&&!!g&&g.own==="simo"}
function ownBadge(a){if(isKineva(a)||S.clientsState!=="ok")return"";const g=gestOf(a);
  return shared(a)?`<span class="own sim">Con Simo${g.linkBy?" · link "+(g.linkBy==="simo"?"Simo":"mio"):""}</span>`:`<span class="own mine">Mia</span>`}
function toccaMe(a){const g=gestOf(a);return!shared(a)||g.linkBy!=="simo"}
function ownPass(a){const f=S.oggiOwn;if(f==="me")return toccaMe(a);if(f==="solo")return!shared(a);if(f==="simo")return shared(a);return true}
function bozzeOf(a){return(S.bozze||[]).filter(d=>d.athleteId===a.id)}
function openBozza(a){return bozzeOf(a).find(d=>!d.publishedAt)}
function isHiddenDraft(sheetId,gid){return(S.bozze||[]).some(d=>d.sheetId===sheetId&&String(d.gid)===String(gid)&&!d.publishedAt)}
function mondayOn(d){return addDays(d,-((d.getDay()+6)%7))}
async function ensureFtabs(a,fresh){
  if(!a.sheetId||!S.adapter||!S.adapter.fileTabs)return;const k=a.id,cur=S.ftabs[k];
  if(cur&&!fresh&&(cur.status==="loading"||cur.status==="ok"&&cur.id===a.sheetId))return;
  S.ftabs[k]={status:"loading",id:a.sheetId};renderSoon();
  try{const r=await S.adapter.fileTabs(a.sheetId);S.ftabs[k]=Object.assign({status:"ok"},r)}catch(e){S.ftabs[k]={status:"error",id:a.sheetId,err:e}}
  renderSoon();
}
// Schede per il lunedì dopo: chi è all'ultima settimana (decidi tu), test da mandare, schede da mandare
function lunedi(){
  // Data della scheda nuova: lunedì dopo la fine della scheda; se in mezzo c'è la settimana di test, il lunedì dopo ancora
  const nm=nextMonday(),mon=d=>addDays(d,-((d.getDay()+6)%7)),mx=d=>d<nm?nm:d;
  const dueOf=a=>a.wk&&a.wk.end?mon(addDays(a.wk.end,1)):nm;
  const dec=[],mt=[],ms=[];
  S.athletes.filter(a=>a.active).forEach(a=>{
    const sc=a.wk&&a.wk.scad,last=!!(sc&&sc.rank<=1),due=dueOf(a),td=testDoneOf(a),sent=testSentOf(a);
    const tw=a.status==="Testando"||isTest(a)&&sent||isTodo(a)&&(sent||td);
    if(tw){const d=mx(td?nm:addDays(due,7)),inTest=due<=today()||a.status==="Testando";
      ms.push({a,d,tag:td?"Test fatti":inTest?"Settimana test":"Test dal "+fd(due),tl:"info",t:(td?"Test compilati il "+fd(td):inTest?"Sta facendo i test":"Test mandati · li fa dal "+fd(due))+" · scheda per lunedì "+fd(d),undo:isTodo(a)&&last&&!td&&!sent});return}
    if(isTest(a)){mt.push({a,d:mx(due),tag:last?"Ultima sett.":"Test",tl:"warn",t:last?"Finisce "+fd(a.wk.end)+" · test da lunedì "+fd(mx(due)):"Status: test da fare",undo:last});return}
    if(isTodo(a)){const d=mx(due);ms.push({a,d,tag:last?"Ultima sett.":a.status,tl:last?"warn":"",t:(last?"Finisce "+fd(a.wk.end)+" · ":"")+"scheda per lunedì "+fd(d),undo:last});return}
    if(last&&a.status==="In corso")dec.push({a,d:mx(due),tag:"Da decidere",tl:"warn",t:(sc.rank===0?"Scheda finita il ":"Ultima settimana · finisce ")+fd(a.wk.end)});
  });
  const by=(x,y)=>(x.d-y.d)||x.a.name.localeCompare(y.a.name,"it");
  return{dec:dec.sort(by),mt:mt.sort(by),ms:ms.sort(by),nm};
}
function lunItem(x,kind){
  const set=S.adapter&&S.adapter.caps.set,busy=S.busySet===x.a.id?"disabled":"";
  let btn="";
  if(kind==="dec")btn=set?`<span class="lu-b"><button class="mini" type="button" data-dec="test" data-aid="${x.a.id}" ${busy}>Manda test</button><button class="mini pri" type="button" data-dec="nuova" data-aid="${x.a.id}" ${busy}>Scheda nuova</button></span>`:`<button class="mini" type="button" data-id="${x.a.id}">Apri</button>`;
  else if(kind==="mt")btn=`<button class="mini pri" type="button" data-new="${testNew(x.a)}" data-aid="${x.a.id}">Prepara test</button>`;
  else btn=`<button class="mini pri" type="button" data-new="scheda" data-aid="${x.a.id}" data-ndate="${iso(x.d||nextMonday())}">Prepara</button>`;
  const undo=x.undo&&set?`<button class="mini lu-u" type="button" data-dec="undo" data-aid="${x.a.id}" title="Annulla la scelta" aria-label="Annulla la scelta" ${busy}>↺</button>`:"";
  const bz=openBozza(x.a);
  return`<div class="bi"><button class="who" type="button" data-id="${x.a.id}"><b>${esc(x.a.name)}</b><span class="bi-tags">${x.tag?`<span class="pill ${x.tl}">${esc(x.tag)}</span>`:""}${bz?`<span class="pill">Bozza</span>`:""}${ownBadge(x.a)}</span><small>${esc(x.t)}</small></button>${undo}${btn}</div>`;
}
function testNew(a){return a.sede==="stenika"?"test-presenza":a.src==="vf"?"vf":"test-online"}
// Oggi diviso in due: Schede (cosa preparare) e Feedback (cosa guardare)
function boardItems(){
  const fare=[],arrivo=[],attesa=[],guarda=[];
  S.athletes.filter(a=>a.active).forEach(a=>{
    const sc=a.wk&&a.wk.scad,sg=signalOf(a);
    if(sc&&sc.rank<=1)fare.push({a,u:sc.rank,ty:"scheda",lv:"bad",t:sc.rank===0?"Scheda finita il "+fd(a.wk.end):"Ultima settimana · finisce "+GIORNI[a.wk.end.getDay()].slice(0,3)+" "+fd(a.wk.end),btn:`<button class="mini pri" type="button" data-new="scheda" data-aid="${a.id}">Prepara</button>`});
    else if(testDoneOf(a))fare.push({a,u:2.5,ty:"test",lv:"warn",t:"Test compilato il "+fd(testDoneOf(a))+" · prepara la scheda",btn:`<button class="mini pri" type="button" data-id="${a.id}" data-jtab="test">Risultati</button>`});
    else if(isTest(a)&&testSentOf(a))attesa.push({a,u:0,ty:"wait",lv:"",t:"Test mandato · aspetto i risultati"});
    else if(isTest(a))fare.push({a,u:3,ty:"test",lv:"warn",t:"Test da fare · "+SEDE[a.sede],btn:`<button class="mini pri" type="button" data-new="${testNew(a)}" data-aid="${a.id}">Test</button>`});
    else if(isTodo(a))fare.push({a,u:4,ty:"scheda",lv:"",t:a.status+" · "+SEDE[a.sede],btn:`<button class="mini" type="button" data-id="${a.id}">Apri</button>`});
    if(sc&&sc.rank===2)arrivo.push({a,u:+a.wk.end,ty:"cal",lv:"info",t:"Penultima · finisce "+GIORNI[a.wk.end.getDay()].slice(0,3)+" "+fd(a.wk.end)});
    if(sg.level==="bad"||sg.level==="warn"){const at=alertAt(a,sg.reasons[0]);guarda.push({a,u:sg.level==="bad"?0:1,ty:"alert",lv:sg.level,date:at?arrOf(at):"",chips:[[sg.reasons[0],sg.level]].concat(/dolor|fastidio/i.test(sg.reasons.join(" "))?[]:[]),t:sg.reasons.length>1?sg.reasons.slice(1,3).join(" · "):"",btn:`<button class="mini" type="button" data-id="${a.id}" data-jtab="feedback">Guarda</button>`})}
  });
  const by=(x,y)=>x.u-y.u||x.a.name.localeCompare(y.a.name,"it");
  return{fare:fare.sort(by),arrivo:arrivo.sort(by),attesa:attesa.sort(by),guarda:guarda.sort(by)};
}
// per la barra e il riepilogo
function todoList(){return boardItems().fare}
const OI={
  scheda:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  test:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/></svg>',
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  wait:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/></svg>',
  fb:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>'
};
function bItem(x){if(x.chips)return`<div class="bi gi"><span class="oi ${x.lv||""}" aria-hidden="true">${OI[x.ty]||""}</span><button class="who" type="button" data-id="${x.a.id}"${x.jtab?` data-jtab="${x.jtab}"`:""}><span class="gi-h"><b>${esc(x.a.name)}${x.isNew?`<i class="onew" aria-label="nuovo"></i>`:""}</b>${x.date?`<span class="gi-d">${esc(x.date)}</span>`:""}</span><span class="gi-c">${x.chips.map(c=>`<span class="${c[1]}">${esc(c[0])}</span>`).join("")}</span>${x.t?`<small>${esc(x.t)}</small>`:""}</button>${x.btn||""}</div>`;
  return`<div class="bi"><span class="oi ${x.lv||""}" aria-hidden="true">${OI[x.ty]||""}</span><button class="who" type="button" data-id="${x.a.id}"${x.jtab?` data-jtab="${x.jtab}"`:""}><b>${esc(x.a.name)}${x.isNew?`<i class="onew" aria-label="nuovo"></i>`:""}</b><small>${esc(x.t)}</small></button>${x.btn||""}</div>`}
function oSub(label,n){return`<div class="osub"><span>${label}</span><span>${n}</span></div>`}
function oList(items,empty){return items.length?`<div class="olist">${items.map(bItem).join("")}</div>`:`<p class="oempty">${empty}</p>`}
function viewOggi(){
  const d=today(),act=S.athletes.filter(a=>a.active);
  const scanned=S.athletes.filter(a=>a.sheetId&&a.active).every(a=>S.sheets[a.id]&&["ok","error"].includes(S.sheets[a.id].status));
  const head=`<div class="o-head"><h1>${GIORNI[d.getDay()].replace(/^./,c=>c.toUpperCase())} ${d.getDate()} ${MESI[d.getMonth()]}</h1>${scanned?"":`<span class="mut">leggo le schede…</span>`}</div>`;
  if(!S.athletes.length)return head+(S.load.state==="error"?`<div class="notice err">${esc(errText(S.load.err,S.mode==="claude"?"Notion":"Il backend"))}<br><button class="btn sm" type="button" data-act="reload">Riprova</button></div>`:`<p class="loading">Leggo atleti e schede…</p>`);
  
  const G0=fbRows(),nImp=G0.see.filter(r=>r.lv===2).length,nSee=G0.see.length;
  const max=S.todoAll?99:8,tab=S.oggiTab==="f"?"f":"s",ff=S.oggiFbf||"tutto";
  const ic=k=>`<span class="oh-ic" aria-hidden="true">${OI[k]}</span>`;
  let h=head;
  const LU=lunedi(),nmD=addDays(mondayOn(today()),7),nm=fd(nmD),nx=addDays(nmD,7);
  const all=[].concat(LU.dec.map(x=>[x,"dec"]),LU.mt.map(x=>[x,"mt"]),LU.ms.map(x=>[x,"ms"])).filter(([x])=>ownPass(x.a));
  const now=all.filter(([x])=>+x.d<=+nmD),later=all.filter(([x])=>+x.d>+nmD&&+x.d<=+nx);
  const inAll=new Set(all.map(([x])=>x.a.id));
  const pen=S.athletes.filter(a=>a.active&&a.wk&&a.wk.scad&&a.wk.scad.rank===2&&!inAll.has(a.id)&&ownPass(a));
  const nK=now.filter(([x])=>isKineva(x.a)).length,nC=now.length-nK;
  const nBz=(S.bozze||[]).filter(d=>!d.publishedAt&&byId(d.athleteId)).length;
  h+=`<div class="kp kp5"><button class="k tot" type="button" data-otab="s"><b>${now.length}</b><span>schede che finiscono questa settimana</span></button><button class="k kc" type="button" data-otab="s"><b>${nC}</b><span>Coaching · per lunedì ${nm}</span></button><button class="k kk" type="button" data-otab="s"><b>${nK}</b><span>Kineva · per lunedì ${nm}</span></button><button class="k" type="button" data-otab="s"><b>${nBz}</b><span>bozze non ancora visibili</span></button><button class="k${nImp?" r":""}" type="button" data-otab="f"><b>${nImp}</b><span>feedback importanti</span></button></div>`;
  h+=`<div class="oseg" role="tablist" aria-label="Sezione">
    <button class="os-s" type="button" role="tab" data-otab="s" aria-selected="${tab==="s"}"><b>Schede</b><small>${now.length} questa settimana</small></button>
    <button class="os-f" type="button" role="tab" data-otab="f" aria-selected="${tab==="f"}"><b>Feedback</b><small>${nSee} da vedere</small>${nImp?`<i class="odot" aria-label="c'è un avviso rosso"></i>`:""}</button>
  </div>`;
  h+=`<div class="oggi2" data-tab="${tab}">`;
  const chip=(a,info)=>`<button type="button" class="lchip" data-id="${a.id}">${esc(a.name)}<span>${esc(info)}${shared(a)?" · Simo":""}</span></button>`;
  const lane=k=>{const kin=k==="k",N=now.filter(([x])=>isKineva(x.a)===kin),L=later.filter(([x])=>isKineva(x.a)===kin),P=pen.filter(a=>isKineva(a)===kin),nn=L.length+P.length;
    return`<section class="lane ${kin?"l-k":"l-c"}" aria-label="${kin?"Kineva":"Coaching"}"><div class="lh"><h2>${kin?"Kineva":"Coaching"}</h2><small>${kin?"fine programmi":"fine schede"}</small></div>
      <div class="lnow-h"><b>Da fare questa settimana</b><span class="lcnt">${N.length}</span><small>nuova per lunedì ${nm}</small></div>
      ${N.length?`<div class="olist lnow">${N.map(([x,kd])=>lunItem(x,kd)).join("")}</div>`:`<p class="oempty">Niente da fare questa settimana.</p>`}
      ${nn?`<div class="lnext"><div class="lnext-h"><span>Settimana prossima · ${nn}</span><small>per lunedì ${fd(nx)}</small></div><div class="lchips">${L.map(([x])=>chip(x.a,x.tag||fd(x.d))).join("")}${P.map(a=>chip(a,a.wk.week+"/"+a.dur)).join("")}</div></div>`:""}
    </section>`};
  const own=[["tutti","Tutti"],["me","Tocca a me"],["solo","Solo miei"],["simo","Con Simo"]];
  h+=`<section class="obox o-sch" aria-label="Schede"><div class="oh">${ic("scheda")}<h2>Prossime schede</h2><span class="ocnt">${now.length}</span></div>`+
    `<div class="ofil">${own.map(([k,l])=>`<button type="button" data-oown="${k}" aria-pressed="${S.oggiOwn===k}">${l}</button>`).join("")}</div>`+
    `<div class="lanes">${lane("c")}${lane("k")}</div><button class="omore" type="button" data-go="calendario">Calendario delle scadenze</button></section>`;
  h+=homeFb();
  h+=`</div>`;
  const ok=act.filter(a=>bucket(a)==="corso");
  if(ok.length)h+=`<div class="incorso"><span class="lab">In corso · ${ok.length}</span>${ok.sort((x,y)=>x.name.localeCompare(y.name,"it")).map(a=>`<button type="button" data-id="${a.id}">${esc(a.name.split(" ")[0])} ${esc((a.name.split(" ")[1]||"")[0]||"")}. <span class="mut">${a.wk&&a.wk.future?"da "+fd(a.startD):a.wk?(a.src==="vf"?"K":"S")+a.wk.week:"—"}</span></button>`).join("")}</div>`;
  return h;
}

/* ---- calendario: scadenze delle schede, raggruppate per lunedì ---- */
function mondayOf(d){return addDays(d,-((d.getDay()+6)%7))}
const CAL_K={late:0,due:1,ready:2,done:3,est:4};
// Per ogni atleta attivo con data di inizio e durata: scheda partita, scheda nuova già pronta,
// prossima scadenza (giorno dopo la fine), poi le scadenze stimate con la stessa durata.
function calEvents(){
  const ev=[],none=[],t=today(),horizon=addDays(t,400);
  S.athletes.filter(a=>a.active).forEach(a=>{
    if(!a.startD||!a.dur){none.push({a,why:!a.startD?"data di inizio mancante":"durata mancante"});return}
    const push=(d,k,x)=>ev.push(Object.assign({a,d,mon:mondayOf(d),k},x||{}));
    if(a.runD&&a.runD<=t)push(a.runD,"done");
    push(a.startD,a.startD<=t?"done":"ready");
    const due=addDays(a.startD,a.dur*7);
    push(due,due<t?"late":"due");
    for(let d=addDays(due,a.dur*7);d<=horizon;d=addDays(d,a.dur*7))push(d,"est");
  });
  ev.sort((x,y)=>CAL_K[x.k]-CAL_K[y.k]||x.a.name.localeCompare(y.a.name,"it"));
  return{ev,none};
}
function calText(e){
  const t=today(),day=e.d.getDay()!==1?" · "+GIORNI[e.d.getDay()].slice(0,3)+" "+fd(e.d):"";
  if(e.k==="late")return"In ritardo di "+Math.round((t-e.d)/864e5)+" gg · doveva partire "+fd(e.d);
  if(e.k==="due")return(+e.d===+t?"Parte oggi":"Da preparare")+day+" · scheda attuale di "+e.a.dur+" sett.";
  if(e.k==="ready")return"Pronta · parte "+GIORNI[e.d.getDay()].slice(0,3)+" "+fd(e.d);
  if(e.k==="done")return"Partita"+(day||" "+fd(e.d));
  return"Stima · se la prossima dura "+e.a.dur+" sett.";
}
function calItem(e){
  const btn=e.k==="late"||e.k==="due"?`<button class="mini pri" type="button" data-new="scheda" data-aid="${e.a.id}" data-ndate="${iso(e.d<nextMonday()?nextMonday():e.d)}">Prepara</button>`:"";
  return`<div class="ce k-${e.k}"><i class="ce-d" aria-hidden="true"></i><button class="who" type="button" data-id="${e.a.id}" title="${esc(calText(e))}"><b>${esc(e.a.name)}</b><small>${esc(calText(e))}</small></button>${btn}</div>`;
}
function viewCalendario(){
  const t=today(),m0=S.calM||new Date(t.getFullYear(),t.getMonth(),1),y=m0.getFullYear(),mo=m0.getMonth();
  const head=`<div class="o-head"><h1>Calendario</h1></div>`;
  if(!S.athletes.length)return head+(S.load.state==="error"?`<div class="notice err">${esc(errText(S.load.err,S.mode==="claude"?"Notion":"Il backend"))}<br><button class="btn sm" type="button" data-act="reload">Riprova</button></div>`:`<p class="loading">Leggo atleti e date…</p>`);
  const est=store.get("calEst",true),{ev,none}=calEvents(),by={};
  ev.forEach(e=>{if(e.k==="est"&&!est)return;(by[iso(e.mon)]=by[iso(e.mon)]||[]).push(e)});
  const todo=e=>e.k==="late"||e.k==="due";
  const late=ev.filter(e=>e.k==="late"),nm=mondayOf(t)<t?addDays(mondayOf(t),7):t,nextL=(by[iso(nm)]||[]).filter(todo);
  const curL=(by[iso(mondayOf(t))]||[]).filter(todo).filter(e=>e.k!=="late");
  let h=`<div class="cal-h"><h1>${MESI[mo].replace(/^./,c=>c.toUpperCase())} ${y}</h1>
    <div class="cal-nav"><button class="ibtn" type="button" data-act="cal-prev" aria-label="Mese prima"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 5l-7 7 7 7"/></svg></button><button class="mini" type="button" data-act="cal-today">Oggi</button><button class="ibtn" type="button" data-act="cal-next" aria-label="Mese dopo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 5l7 7-7 7"/></svg></button></div>
    <button class="cal-est" type="button" data-act="cal-est" aria-pressed="${est}"><i></i>Stime</button></div>`;
  h+=`<div class="cal-sum">`+
    (late.length?`<span class="pill bad">${late.length} in ritardo</span>`:"")+
    (curL.length?`<span class="pill warn">Questa settimana: ${curL.length}</span>`:"")+
    `<span class="pill">Lunedì ${fd(nm)}: ${nextL.length} da preparare</span>`+
    `<span class="mut cal-leg"><span><i class="ce-d k-due"></i>da fare</span><span><i class="ce-d k-ready"></i>pronta</span><span><i class="ce-d k-done"></i>partita</span>${est?`<span><i class="ce-d k-est"></i>stima</span>`:""}</span></div>`;
  const last=new Date(y,mo+1,0),DN=["Lun","Mar","Mer","Gio","Ven","Sab","Dom"];
  const past=w=>w<mondayOf(t)&&!(by[iso(w)]||[]).some(e=>e.k==="late");
  let nPast=0;for(let w=mondayOf(m0);w<=last;w=addDays(w,7))if(past(w))nPast++;
  if(nPast)h+=`<button class="cal-past" type="button" data-act="cal-past">${S.calPast?"Nascondi":"Mostra"} le settimane passate (${nPast})</button>`;
  h+=`<div class="cal${S.calPast?" show-past":""}"><div class="cal-r cal-dn">${DN.map(d=>`<span>${d}</span>`).join("")}</div>`;
  for(let w=mondayOf(m0);w<=last;w=addDays(w,7)){
    const L=by[iso(w)]||[],n=L.filter(todo).length,cur=+w===+mondayOf(t),out=w.getMonth()!==mo;
    h+=`<div class="cal-r${cur?" cur":""}${past(w)?" past":""}${n>=5?" busy":""}"><div class="cal-mon${out?" out":""}${+w===+t?" tdy":""}"><div class="cm-h"><b>${w.getDate()}</b><span class="cm-l">${GIORNI[1].replace(/^./,c=>c.toUpperCase())} ${w.getDate()} ${MESI[w.getMonth()]}</span>${n?`<span class="cm-n">${n} da fare</span>`:""}</div>`+
      (L.length?`<div class="cm-list">${L.map(calItem).join("")}</div>`:`<p class="cm-empty">Nessuna scadenza</p>`)+`</div>`;
    for(let i=1;i<7;i++){const d=addDays(w,i),on=L.filter(e=>+e.d===+d);h+=`<div class="cal-d${d.getMonth()!==mo?" out":""}${+d===+t?" tdy":""}"><b>${d.getDate()}</b>${on.map(e=>`<span class="cd-e k-${e.k}" title="${esc(e.a.name+" · "+calText(e))}"><i class="ce-d"></i>${esc(e.a.name.split(" ")[0])}</span>`).join("")}</div>`}
    h+=`</div>`;
  }
  h+=`</div>`;
  if(none.length)h+=`<div class="incorso"><span class="lab">Senza scadenza · ${none.length}</span>${none.sort((x,y)=>x.a.name.localeCompare(y.a.name,"it")).map(x=>`<button type="button" data-id="${x.a.id}" title="${esc(x.why)}">${esc(x.a.name)} <span class="mut">${x.a.src==="vf"?"Kineva":esc(x.why)}</span></button>`).join("")}</div>`;
  return h;
}

/* ---- feedback in arrivo dalla pagina cliente ---- */
function fbSessions(){
  const m={};
  S.fbLog.forEach(x=>{if(x.nota===MARKED&&!x.exercise)return;const k=x.athleteId+"|"+x.sheetId+"|"+x.week+"|"+x.day;(m[k]=m[k]||{k,athleteId:x.athleteId,name:x.athleteName,week:+x.week,day:x.day,at:"",rows:[]}).rows.push(x);if(x.at>m[k].at)m[k].at=x.at});
  return Object.values(m).map(s=>{
    const by={};s.rows.sort((a,b)=>a.at.localeCompare(b.at)).forEach(r=>{by[r.exercise||r.at]=r});const R=Object.values(by);
    const rp=R.map(r=>parseFloat(r.rpe)).filter(n=>!isNaN(n));
    s.hard=R.filter(r=>+r.rpe===10).map(r=>r.exercise);s.skip=R.filter(r=>r.skip==="si").map(r=>r.exercise+(r.why?": "+r.why:""));
    s.painMax=R.reduce((m,r)=>Math.max(m,parseFloat(r.pain)||0),0);s.painEx=R.filter(r=>+r.pain>0).sort((a,b)=>b.pain-a.pain).map(r=>r.exercise+" "+r.pain+"/10");
    s.pain=R.filter(r=>+r.pain>=4).map(r=>r.exercise+" "+r.pain+"/10");s.avg=rp.length?Math.round(rp.reduce((a,b)=>a+b,0)/rp.length*10)/10:null;
    s.tec=R.filter(r=>/rivedere/i.test(r.tec)).map(r=>r.exercise);
    s.part=R.filter(r=>r.skip!=="si"&&/^Non chiuso/i.test(r.why)).map(r=>r.exercise+(r.why.replace(/^Non chiuso:?\s*/i,"")?": "+r.why.replace(/^Non chiuso:?\s*/i,"").toLowerCase():""));
    s.note=R.map(r=>r.nota).filter(Boolean).join(" · ");s.n=R.length;s.R=R;s.max=rp.length?Math.max(...rp):null;
    s.alert=s.hard.length||s.pain.length?"bad":s.skip.length||s.tec.length||s.part.length?"warn":"";
    return s;
  }).sort((a,b)=>b.at.localeCompare(a.at));
}
function fbSeen(){return store.get("fbseen",null)}
function fbCut(v){return v||new Date(Date.now()-3*864e5).toISOString()}
function fbNewCount(){return S.athletes.length?fbRows().see.filter(r=>r.lv===2).length:0}
function markFbSeen(){S.fbPrevSeen=fbCut(fbSeen());const ses=fbSessions();if(ses.length)store.set("fbseen",ses[0].at)}
// Data d'arrivo di un feedback: "oggi 18:02 · 12/12", "ieri 09:10 · 11/12", "mer 10/12 18:30"
function arrOf(iso){const d=new Date(iso);if(isNaN(d))return"";const t=today(),dd=new Date(d.getFullYear(),d.getMonth(),d.getDate()),df=Math.round((t-dd)/86400000),hm=p2(d.getHours())+":"+p2(d.getMinutes());
  return(df===0?"oggi ":df===1?"ieri ":["dom","lun","mar","mer","gio","ven","sab"][d.getDay()]+" ")+fd(d)+(d.getUTCHours()===12&&d.getUTCMinutes()===0?"":" "+hm)}
// Quando è arrivato il feedback che ha fatto scattare l'avviso: la settimana citata nell'avviso, altrimenti l'ultimo feedback
function alertAt(a,reason){if(/nessun|manca|non (ha|si allena|riesco)|senza/i.test(reason||""))return null;const m=String(reason||"").match(/sett\.\s*(\d+)/i);const L=S.fbLog.filter(x=>x.athleteId===a.id&&x.nota!=="Segnata dal coach"&&(!m||+x.week===+m[1]));
  const n=coachSignal(a.id);if(!L.length)return n&&n.createdAt||null;return L.reduce((x,y)=>y.at>x?y.at:x,L[0].at)}
function whenOf(iso){const d=new Date(iso);if(isNaN(d))return"";const t=today(),dd=new Date(d.getFullYear(),d.getMonth(),d.getDate()),df=Math.round((t-dd)/86400000);
  const hm=p2(d.getHours())+":"+p2(d.getMinutes());return df===0?"oggi "+hm:df===1?"ieri "+hm:df<7?["dom","lun","mar","mer","gio","ven","sab"][d.getDay()]+" "+hm:fd(d)}
function fbItem(s){
  const prev=S.view==="feedback"&&S.fbPrevSeen?S.fbPrevSeen:fbCut(fbSeen()),isNew=s.at>prev;
  const a=byId(s.athleteId);
  const ch=[`<span>${esc(s.day||"Allenamento")} · S${s.week}</span>`]
    .concat(s.hard.map(e=>`<span class="bad">${esc(e)} RPE 10</span>`)).concat(s.pain.map(e=>`<span class="bad">Fastidio ${esc(e)}</span>`))
    .concat(s.skip.map(e=>`<span class="warn">Saltato ${esc(e)}</span>`)).concat(s.part.map(e=>`<span class="warn">Non chiuso ${esc(e)}</span>`)).concat(s.tec.map(e=>`<span class="warn">Tecnica da rivedere: ${esc(e)}</span>`))
    .concat(s.avg!=null&&!s.hard.length?[`<span class="${s.avg>=9?"warn":"ok"}">RPE medio ${String(s.avg).replace(".",",")}</span>`]:[]);
  return`<button class="fbi" type="button" ${a?`data-id="${a.id}" data-jtab="feedback"`:""}><span class="h">${isNew?`<i class="new" aria-label="nuovo"></i>`:""}<b>${esc(a?a.name:s.name)}</b><small>${esc(whenOf(s.at))}</small></span><span class="r">${ch.join("")}</span>${s.note?`<p>${esc(s.note)}</p>`:""}</button>`;
}
/* ---- 3.8 · feedback a griglia: una riga per atleta, "Visto" valido su tutti i dispositivi ---- */
// "Visto" sta nel file note come riga "visto:<atleta>": testo = data dell'ultimo feedback visto | avvisi già visti
const MARKED="Segnata dal coach";
function seenNotes(a){return S.notes.filter(n=>n.athleteId==="visto:"+a.id).sort((x,y)=>String(y.createdAt).localeCompare(String(x.createdAt)))}
function seenOf(a){const n=seenNotes(a)[0];if(!n)return{at:"",keys:[]};const [at,k]=String(n.text||"").split("|");
  const d=anyDate(n.createdAt),snooze=n.signal==="domani"&&d&&+d===+today();
  return{at:n.signal==="domani"&&!snooze?"":(at||"").trim(),keys:n.signal==="domani"&&!snooze?[]:(k||"").split("§").filter(Boolean),snooze,n}}
const recentFrom=()=>new Date(Date.now()-14*864e5).toISOString();
function weekMax(ses){const m={};ses.forEach(s=>{const d=new Date(s.at);if(isNaN(d))return;const k=iso(mondayOn(new Date(d.getFullYear(),d.getMonth(),d.getDate())));m[k]=Math.max(m[k]||0,s.painMax)});return Object.keys(m).sort().map(k=>[k,m[k]])}
// Riga della griglia: somma tutti i feedback arrivati dopo l'ultimo "Visto" (così un dolore di lunedì non sparisce con il feedback di mercoledì)
function fbRow(a,byA,all){
  const seen=seenOf(a),mine=byA[a.id]||[],recent=mine.filter(s=>s.at>recentFrom()),ses=all?recent:recent.filter(s=>s.at>seen.at);
  const F=[],add=(k,lv,short,t)=>{if(all||!seen.keys.includes(k))F.push({k,lv,short,t})};
  const sh=shOf(a),ok=sh&&sh.status==="ok",w=a.wk&&!a.wk.future?a.wk.week:0,cs=coachSignal(a.id);
  if(ok&&w){
    clientAlerts(a).forEach(x=>{if(x.week<w-1)return;const ex=x.part||x.ex;
      if(x.kind==="hard")add("h:"+x.ex+x.week,2,"","RPE 10 da 3 settimane o più: "+ex);
      if(x.kind==="easy")add("e:"+x.ex+x.week,1,"Facile","RPE 6 o meno da 3 settimane: "+ex)});
    const done=Math.min(w-1,a.dur||w-1);
    if(sh.P.hasFeedback&&a.status==="In corso"&&done>=2&&done-sh.an.lastFb>=2&&!mine.some(s=>s.at>recentFrom()))add("n:"+sh.an.lastFb,1,"Non scrive",sh.an.lastFb?"Ultimo feedback nella settimana "+sh.an.lastFb+", ora siamo alla "+Math.min(w,a.dur||w):"Ancora nessun feedback in questa scheda");
    // atleti che scrivono direttamente nel foglio: vale il testo
    if(!recent.length)sh.an.flags.filter(f=>f.tone==="bad"&&f.week&&f.week>=w-1).forEach(f=>{const n=painOf(f.text);if(n===0)return;add("t:"+f.ex+f.week,n==null||n>=4?2:1,"",(n==null?"Parla di dolore: ":"Dolore "+n+"/10: ")+f.ex);if(n!=null)F.pain=Math.max(F.pain||0,n);else F.txt=f.text});
  }
  if(cs&&cs.signal==="bad")add("s:"+cs.createdAt,2,"","Segnato da te: attenzione");
  const pain=Math.max(0,F.pain||0,...ses.map(s=>s.painMax)),rp=ses.map(s=>s.max).filter(x=>x!=null),rpe=rp.length?Math.max(...rp):null;
  const W=[];if(pain>=4)W.push([2,"Dolore "+pain+"/10"+(painEx(ses,pain)?": "+painEx(ses,pain):"")]);
  else if(pain>0){const wm=weekMax(mine),L=wm.slice(-3);const up=ses.length&&L.length===3&&L[2][1]>L[1][1]&&L[1][1]>L[0][1];W.push([up?2:1,(up?"Dolore che sale da due settimane, ora ":"Fastidio lieve, ")+pain+"/10"+(painEx(ses,pain)?": "+painEx(ses,pain):"")])}
  F.forEach(f=>W.push([f.lv,f.t]));
  const col=k=>[].concat(...ses.map(s=>s[k]));
  const skip=col("skip"),part=col("part"),tec=col("tec"),hard=col("hard");
  if(hard.length&&!F.some(f=>f.k[0]==="h"))W.push([1,"RPE 10: "+uniq(hard).join(", ")]);
  if(skip.length)W.push([1,"Saltato: "+uniq(skip).join(", ")]);if(part.length)W.push([1,"Non finito: "+uniq(part).join(", ")]);if(tec.length)W.push([1,"Tecnica da rivedere: "+uniq(tec).join(", ")]);
  W.sort((x,y)=>y[0]-x[0]);const lv=W.length?W[0][0]:0,at=ses.length?ses[0].at:"";
  const oth=skip.length?"Saltato":part.length?"Non finito":tec.length?"Tecnica":(F.find(f=>f.short)||{}).short||"";
  return{a,ses,W,lv,at,pain:ses.length||F.pain!=null?pain:null,txt:F.txt||"",rpe,oth,has:!!(ses.length||F.length),snooze:seen.snooze,
    key:[at||seen.at||new Date().toISOString(),F.map(f=>f.k).concat(all?[]:seen.keys).join("§")].join("|"),what:W.length?W[0][1]:"Tutto completato, nessun problema"};
}
const uniq=L=>[...new Set(L)];
function painOf(t){const m=[...String(t||"").matchAll(/(?:fastidio|dolore)\s*(\d{1,2})\s*\/\s*10/gi)].map(x=>+x[1]);return m.length?Math.max(...m):null}
function painEx(ses,p){for(const s of ses){const r=s.R.find(x=>+x.pain===p);if(r)return r.exercise}return""}
function fbRows(){
  const byA={};fbSessions().forEach(s=>{(byA[s.athleteId]=byA[s.athleteId]||[]).push(s)});
  const out={see:[],ok:[],seen:[]};
  S.athletes.filter(a=>a.active).forEach(a=>{
    const r=fbRow(a,byA,false);
    if(r.has&&!r.snooze){(r.lv?out.see:out.ok).push(r);return}
    if(seenNotes(a).length){const q=fbRow(a,byA,true);if(q.has)out.seen.push(Object.assign(q,{snooze:r.snooze}))}
  });
  const by=(x,y)=>y.lv-x.lv||String(y.at).localeCompare(String(x.at))||x.a.name.localeCompare(y.a.name,"it");
  Object.keys(out).forEach(k=>out[k].sort(by));return out;
}
let seenQ=Promise.resolve();
function markSeen(rows,mode){
  const undo=[];
  rows.forEach(r=>{
    const old=seenNotes(r.a),n={id:"v"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),createdAt:new Date().toISOString(),athleteId:"visto:"+r.a.id,athleteName:r.a.name,kind:"visto",week:null,signal:mode==="domani"?"domani":"",text:r.key};
    S.notes=[n].concat(S.notes.filter(x=>!old.includes(x)));undo.push({n,old});
    seenQ=seenQ.then(async()=>{try{await S.adapter.noteAdd(n);for(const o of old)await S.adapter.noteDel(o)}catch(e){S.notes=old.concat(S.notes.filter(x=>x!==n));toast("Non salvato: "+errText(e));renderSoon()}});
  });
  S.seenUndo=undo;seenQ=seenQ.then(()=>cacheSave());render();
  toastUndo(rows.length>1?rows.length+" segnati come visti":rows[0].a.name+(mode==="domani"?": torna domani":": visto"));
}
function unseen(list){
  list.forEach(({n,old})=>{S.notes=old.concat(S.notes.filter(x=>x!==n));
    seenQ=seenQ.then(async()=>{try{for(const o of old)await S.adapter.noteAdd(o);await S.adapter.noteDel(n)}catch(e){toast("Non salvato: "+errText(e))}})});
  S.seenUndo=null;seenQ=seenQ.then(()=>cacheSave());render();
}
function toastUndo(m){const el=$("#toast");el.innerHTML=esc(m)+' <button type="button" data-act="seen-undo">Annulla</button>';el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{el.hidden=true},6000)}
function waMsg(r){const f=r.a.name.split(" ")[0],t=r.W.length?r.W[0][1]:"",ex=(t.split(": ")[1]||"").replace(/\s\d+\/10.*/,"");
  if(/^(Dolore|Fastidio|Parla)/.test(t))return`Ciao ${f}! Ho visto che hai segnato un fastidio${ex?" ("+ex+")":""}. Com'è oggi? Lo senti anche fuori dall'allenamento?`;
  if(/^RPE 10/.test(t))return`Ciao ${f}! Ho visto RPE 10${ex?" su "+ex:""}. Come ti senti? Valutiamo se sistemare il carico.`;
  if(/^Saltato|^Non finito/.test(t))return`Ciao ${f}! Ho letto il tuo feedback${ex?" su "+ex:""}. Tutto ok? Se serve sistemiamo la scheda.`;
  if(r.oth==="Non scrive")return`Ciao ${f}! Come stanno andando gli allenamenti? Quando riesci lasciami i feedback nella tua pagina.`;
  return`Ciao ${f}! Ho visto i tuoi feedback, `}
const waUrl=t=>"https://wa.me/?text="+encodeURIComponent(t);
const CK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M8 12.3l2.8 2.8L16 9.6"/></svg>';
const BK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';
const pNum=(v,txt)=>v==null?(txt?`<span class="fv hot">sì</span>`:`<span class="fv">–</span>`):`<span class="fv${v>=4?" hot":v>0?" mid":""}">${v}</span>`;
const rNum=v=>v==null?`<span class="fv">–</span>`:`<span class="fv${v>=10?" hot":""}">${v}</span>`;
function fbTable(rows,sel,full,isSeen){
  return`<table class="fg${full?" full":""}"><thead><tr><th scope="col">Atleta</th><th scope="col">Dolore</th><th scope="col">RPE</th><th scope="col">Altro</th>${full?`<th scope="col" class="c-at">Arrivato</th>`:""}<th scope="col">${isSeen?"Rimetti":"Visto"}</th></tr></thead><tbody>${rows.map(r=>{
    const on=sel&&sel.a===r.a;
    return`<tr class="${on?"on":""}"><th scope="row"><button type="button" data-fgsel="${r.a.id}" aria-expanded="${!!on}"><b>${esc(r.a.name)}</b>${full&&r.ses[0]?`<small>${esc((r.ses[0].day||"Allenamento")+" · sett. "+r.ses[0].week)}</small>`:""}</button></th><td>${pNum(r.pain,r.txt)}</td><td>${rNum(r.rpe)}</td><td class="c-o">${esc(r.oth)}</td>${full?`<td class="c-at">${r.at?esc(whenOf(r.at)):"–"}</td>`:""}<td><button class="ck" type="button" ${isSeen?"data-fgback":"data-fgseen"}="${r.a.id}" aria-label="${isSeen?"Rimetti da vedere":"Segna come visto"}: ${esc(r.a.name)}">${isSeen?BK:CK}</button></td></tr>${on?`<tr class="fg-in"><td colspan="${full?6:5}">${fbDetail(r,full,isSeen)}</td></tr>`:""}`}).join("")}</tbody></table>`;
}
function fbDetail(r,full,isSeen){
  const rest=r.W.slice(1),s0=r.ses;
  if(!full){const note=s0.map(s=>s.note).filter(Boolean).join(" · ")||r.txt;
    return`<div class="fgd"><div class="fgd-h"><b>${esc(r.a.name)}</b><span>${r.at?esc(whenOf(r.at)):""}</span></div><strong>${esc(r.what)}</strong>${rest.map(x=>`<span>${esc(x[1])}</span>`).join("")}${note?`<p>«${esc(note)}»</p>`:""}<div class="ed-row"><button class="btn" type="button" data-id="${r.a.id}" data-jtab="panoramica">Apri atleta</button><button class="btn" type="button" data-fgsnooze="${r.a.id}">Ricordamelo domani</button></div></div>`}
  return`<article class="fgd big"><div class="fgd-h"><h2>${esc(r.a.name)}</h2><span>${r.at?esc(whenOf(r.at)):""}</span></div>
    <div class="fgd-t${r.lv===2?" hot":""}">${esc(r.what)}</div>${rest.length?`<ul>${rest.map(x=>`<li>${esc(x[1])}</li>`).join("")}</ul>`:""}${r.txt?`<p>«${esc(r.txt)}»</p>`:""}
    ${s0.slice(0,4).map(s=>`<section><h3>${esc((s.day||"Allenamento")+" · sett. "+s.week)}<span>${esc(whenOf(s.at))}</span></h3>${s.R.map(e=>{const sk=e.skip==="si",p=parseFloat(e.pain);return`<div class="fge"><div><b>${esc(e.exercise||"Esercizio")}</b><span>${sk?"Saltato":(e.rpe?"RPE "+esc(e.rpe):"")+(isNaN(p)?"":" · dolore "+p)}</span></div>${[e.why,e.tec&&!/pulita/i.test(e.tec)?"Tecnica: "+e.tec.toLowerCase():"",e.nota].filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join("")}</div>`}).join("")}</section>`).join("")}
    <div class="fgd-b">${isSeen?`<button class="btn pri" type="button" data-fgback="${r.a.id}">Rimetti da vedere</button>`:`<button class="btn pri" type="button" data-fgseen="${r.a.id}">Visto, prossimo</button><button class="btn" type="button" data-fgsnooze="${r.a.id}">Ricordamelo domani</button>`}<a class="btn" href="${esc(waUrl(waMsg(r)))}" target="_blank" rel="noopener">Scrivi su WhatsApp</a><button class="btn" type="button" data-id="${r.a.id}" data-jtab="panoramica">Apri atleta</button></div></article>`;
}
const narrow=()=>window.matchMedia&&matchMedia("(max-width:959px)").matches;
function homeFb(){
  const hasFb=!!(S.adapter&&S.adapter.caps.client);
  const G=fbRows(),L=G.see.concat(G.ok),sel=L.find(r=>r.a.id===S.fgSel)||(narrow()?null:L[0]);
  return`<section class="obox o-fb2" aria-label="Feedback"><div class="fg-h"><h2>Feedback</h2>${G.ok.length?`<button class="btn" type="button" data-act="ok-seen">Togli chi sta bene</button>`:""}</div>
    ${L.length?fbTable(L,sel,false)+(sel?`<div class="fg-out">${fbDetail(sel,false)}</div>`:""):`<div class="fg-empty"><b>${S.clientsState==="loading"?"Carico i feedback…":"Hai visto tutto"}</b>${S.clientsState==="loading"?"":"I prossimi feedback compaiono qui."}</div>`}
    ${hasFb?`<button class="btn fg-all" type="button" data-go="feedback">Apri tutti i feedback</button>`:""}</section>`;
}
function viewFeedback(){
  const V=S.fbV==="week"?"week":"read";
  const head=`<div class="fg-top"><h1>Feedback</h1><div class="sg" role="group" aria-label="Vista">${[["read","Da leggere"],["week","Per settimana"]].map(([k,l])=>`<button type="button" data-fbv="${k}" aria-pressed="${V===k}">${l}</button>`).join("")}</div></div>`;
  if(!S.adapter||!S.adapter.caps.client)return head+`<div class="empty">I feedback dalla pagina cliente si vedono nell'app installata.</div>`;
  if(S.clientsState==="loading"&&!S.fbLog.length)return head+`<p class="loading">Carico i feedback…</p>`;
  if(S.clientsState==="error")return head+`<div class="notice err">Non riesco a leggere i feedback.<br><button class="btn sm" type="button" data-act="reload">Riprova</button></div>`;
  if(V==="week")return head+weekView();
  const G=fbRows(),f=S.fgF||"see",L=G[f],sel=L.find(r=>r.a.id===S.fgSel)||(narrow()?null:L[0]);
  return head+`<div class="ut">${[["see","Da vedere"],["ok","Senza problemi"],["seen","Già visti"]].map(([k,l])=>`<button type="button" data-fgf="${k}" aria-pressed="${f===k}">${l} (${G[k].length})</button>`).join("")}${f==="ok"&&L.length?`<button class="btn" type="button" data-act="ok-seen">Segna tutti visti</button>`:""}</div>
    ${L.length?`<div class="fg-2"><div>${fbTable(L,sel,true,f==="seen")}</div>${sel?`<div class="fg-out">${fbDetail(sel,true,f==="seen")}</div>`:""}</div>`:`<div class="fg-empty">${f==="seen"?"Quelli che segni come visti finiscono qui.":f==="ok"?"Nessuno in questo elenco.":"<b>Hai visto tutto</b>I prossimi feedback compaiono qui."}</div>`}`;
}
// Ultime 6 settimane di calendario, un numero per casella
function weekView(){
  const m=S.fwM||"rpe",m0=mondayOn(today()),W=Array.from({length:6},(_,i)=>addDays(m0,-7*(5-i))),D={};
  S.fbLog.forEach(x=>{if(x.nota===MARKED&&!x.exercise)return;const d=new Date(x.at);if(isNaN(d))return;const i=5-Math.round((m0-mondayOn(new Date(d.getFullYear(),d.getMonth(),d.getDate())))/6048e5);if(i<0||i>5)return;
    const A=D[x.athleteId]=D[x.athleteId]||{},c=A[i]=A[i]||{rpe:null,pain:null,days:{},notes:[]};const r=parseFloat(x.rpe),p=parseFloat(x.pain);
    if(!isNaN(r))c.rpe=Math.max(c.rpe||0,r);if(!isNaN(p))c.pain=Math.max(c.pain||0,p);c.days[x.week+x.day]=1;const t=[x.why,x.nota].filter(Boolean).join(" · ");if(t)c.notes.push((x.exercise?x.exercise+": ":"")+t)});
  const L=S.athletes.filter(a=>a.active&&D[a.id]).sort((x,y)=>x.name.localeCompare(y.name,"it"));
  if(!L.length)return`<div class="fg-empty">Ancora nessun feedback nelle ultime sei settimane.</div>`;
  const plan=a=>{const P=skOf(shOf(a));return P&&P.days.length||0};
  const val=(a,i)=>{const c=(D[a.id]||{})[i];if(m==="done"){const n=c?Object.keys(c.days).length:0,p=plan(a);return{t:p?n+"/"+p:String(n),k:c||i===5?(p&&n<p&&i<5?"mid":""):"hot"}}
    const v=c?c[m]:null;return{t:v==null?"–":String(v),k:v==null?"":m==="rpe"?(v>=10?"hot":v>=9?"mid":""):(v>=4?"hot":v>0?"mid":"")}};
  let sel=S.fwSel&&L.find(a=>a.id===S.fwSel.id)?S.fwSel:null;
  if(!sel){for(let i=5;i>=0&&!sel;i--)for(const a of L)if(val(a,i).k==="hot"){sel={id:a.id,i};break}}if(!sel)sel={id:L[0].id,i:5};
  const a=byId(sel.id),c=(D[a.id]||{})[sel.i],n=c?Object.keys(c.days).length:0,p=plan(a);
  const ttl=!c?"Nessun feedback":c.pain>=4?"Dolore "+c.pain+"/10":c.rpe>=10?"RPE 10":c.pain>0?"Fastidio lieve, "+c.pain+"/10":"Nessun problema";
  return`<div class="ut">${[["rpe","RPE"],["pain","Dolore"],["done","Allenamenti fatti"]].map(([k,l])=>`<button type="button" data-fwm="${k}" aria-pressed="${m===k}">${l}</button>`).join("")}<span class="ut-l">${{rpe:"RPE più alto della settimana. Rosso: 10",pain:"Dolore più alto della settimana. Rosso: da 4 in su",done:"Fatti sui previsti. Rosso: nessuno"}[m]}</span></div>
    <div class="fg-2"><div class="mx-w"><table class="mx"><thead><tr><th scope="col">Atleta</th>${W.map((d,i)=>`<th scope="col">${i===5?"Ora":fd(d)}</th>`).join("")}</tr></thead><tbody>${L.map(x=>`<tr><th scope="row">${esc(x.name)}</th>${W.map((d,i)=>{const v=val(x,i);return`<td><button type="button" class="${v.k}${sel.id===x.id&&sel.i===i?" on":""}" data-fwsel="${x.id}" data-i="${i}" aria-label="${esc(x.name)}, settimana del ${fd(d)}: ${v.t}">${v.t}</button></td>`}).join("")}</tr>`).join("")}</tbody></table></div>
    <article class="fgd big"><div class="fgd-h"><h2>${esc(a.name)}</h2><span>dal ${fd(W[sel.i])}</span></div><div class="fgd-t${c&&(c.pain>=4||c.rpe>=10)?" hot":""}">${ttl}</div>
      <dl class="mxd"><div><dt>RPE più alto</dt><dd>${c&&c.rpe!=null?c.rpe:"–"}</dd></div><div><dt>Dolore più alto</dt><dd>${c&&c.pain!=null?c.pain+"/10":"–"}</dd></div><div><dt>Allenamenti fatti</dt><dd>${p?n+"/"+p:n}</dd></div></dl>
      ${c&&c.notes.length?`<ul>${c.notes.slice(0,8).map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:""}<button class="btn" type="button" data-id="${a.id}" data-jtab="panoramica">Apri atleta</button></article></div>`;
}

/* ---- 3.8 · schede dell'atleta: in corso e prossime, dalle date vere dei fogli ---- */
function planOf(a){
  const F=S.ftabs[a.id],t0=today();let cur=null,next=[],old=[];
  const mk=(t,id,url)=>{const st=pd(t.start),d=t.draft;return{sheetId:id,gid:String(t.gid),name:t.name,st,weeks:t.weeks||null,draft:d,hidden:!!(d&&!d.publishedAt),shown:!!(d&&d.publishedAt),url:url.replace(/#.*$/,"")+"#gid="+t.gid,pos:t.pos}};
  if(F&&F.status==="ok"&&F.id===a.sheetId){
    const L=F.tabs.filter(t=>t.ex||t.draft).map(t=>mk(t,F.id,F.url));
    const mx=Math.max(0,...L.filter(x=>x.st&&!x.hidden).map(x=>+x.st)),un=L.filter(x=>!x.st&&!x.hidden);
    if(un.length&&a.startD&&+a.startD>mx){const u=un.find(x=>x.gid===String(a.sheetGid||""))||un[0];u.st=a.startD;u.weeks=u.weeks||a.dur}
    const D=L.filter(x=>x.st).sort((x,y)=>x.st-y.st||y.pos-x.pos);
    D.forEach(x=>{if(x.st<=t0&&!x.hidden){if(cur)old.unshift(cur);cur=x}else next.push(x)});
    if(cur&&a.startD&&+a.startD>=+cur.st&&a.startD<=t0&&!next.some(x=>!x.hidden)){cur.st=a.startD;if(a.dur)cur.weeks=a.dur}
  }
  if(a.run&&a.run.sheetId!==a.sheetId)cur={sheetId:a.run.sheetId,gid:String(a.run.gid||""),name:a.run.title||"Scheda in corso",st:a.runD,weeks:a.run.dur,cross:true,url:"https://docs.google.com/spreadsheets/d/"+a.run.sheetId+"/edit"};
  if(!cur){const i=next.findIndex(x=>!x.hidden);if(i>=0)cur=next.splice(i,1)[0]}
  if(!cur&&a.sheetId)cur={sheetId:a.sheetId,gid:String(a.sheetGid||""),name:"Scheda",st:a.startD,weeks:a.dur,url:"https://docs.google.com/spreadsheets/d/"+a.sheetId+"/edit",loose:true};
  return{cur,next,old,wk:cur?weekInfo(cur.st,cur.weeks):null,loading:!!(S.adapter.fileTabs&&a.src==="coach"&&a.sheetId&&(!F||F.status==="loading"))};
}
// Mostra nella pagina il foglio della scheda in corso, anche se quello collegato è un altro
function ensurePlan(a){
  const P=planOf(a);if(P.loading||!P.cur||P.cur.loose||S.alt[a.id])return;const sh=shOf(a);
  if(!sh||sh.status!=="ok")return;if(sh.id===P.cur.sheetId&&(sh.tab===P.cur.name||P.cur.cross&&!P.cur.gid))return;
  if(!P.cur.gid)return;S.alt[a.id]={id:P.cur.sheetId,gid:P.cur.gid,title:P.cur.name,plan:true};renderSoon();
}
const planErr=e=>/sconosciuta/i.test(String(e&&e.message||""));
function planEdit(a,y){const e=S.stEd;if(!e||e.id!==a.id||e.gid!==y.gid||e.sheetId!==y.sheetId)S.stEd={id:a.id,gid:y.gid,sheetId:y.sheetId,start:y.st||nextMonday(),weeks:y.weeks||a.dur||6}}
async function savePlan(a){
  const e=S.stEd;if(!e||e.id!==a.id)return;const P=planOf(a),x=[P.cur].concat(P.next).find(y=>y&&y.gid===e.gid&&y.sheetId===e.sheetId);if(!x)return;
  S.busySet=a.id;render();
  try{
    let r=null;
    try{if(!S.adapter.planSet||!e.gid)throw{message:"Azione sconosciuta"};r=await S.adapter.planSet(a,{sheetId:e.sheetId,gid:e.gid,start:iso(e.start),weeks:e.weeks,oldStart:x.st?iso(x.st):"",oldWeeks:x.weeks||""})}
    catch(er){if(!planErr(er))throw er;
      if(x!==P.cur||P.next.length)throw{message:"Per spostare insieme le schede serve l'aggiornamento del backend"};
      await S.adapter.athleteSet(a,{start:iso(e.start),weeks:a.src==="coach"?e.weeks:null,header:a.src==="coach"?{sheetId:e.sheetId,gid:e.gid,start:iso(e.start),weeks:e.weeks}:null});r={top:{start:iso(e.start),weeks:e.weeks},header:true,moved:[]}}
    if(r.top){a.start=r.top.start;a.startD=pd(a.start);if(a.src==="coach")a.dur=r.top.weeks;if(a.run){if(a.startD<=today()){a.run=null;a.runWk=null}else if(x===P.cur){a.run.start=iso(e.start);a.run.dur=e.weeks;a.runD=e.start;a.runWk=weekInfo(a.runD,a.run.dur)}}refreshA(a)}
    S.stEd=null;const mv=(r.moved||[])[0];
    toast(r.notion&&r.notion.error?"Foglio aggiornato, Notion no: "+r.notion.error:r.header===false?"Date salvate, ma nel foglio manca la riga del periodo":"Aggiornato ovunque · fine "+fd(addDays(e.start,e.weeks*7-1))+(mv?" · la prossima parte il "+fd(pd(mv.to)):""));
    S.busySet=null;const alt=S.alt[a.id];if(alt)alt.sh=null;
    await ensureFtabs(a,true);if(a.sheetId)loadOneSheet(a,true);loadClients();
  }catch(er){toast("Non riesco a salvare: "+errText(er))}
  finally{S.busySet=null;render()}
}
function planCard(a,x,P){
  const isCur=x===P.cur,busy=S.busySet===a.id||S.bzBusy?"disabled":"",can=S.adapter.caps.set&&(a.src==="coach"||x.loose),ed=S.stEd&&S.stEd.id===a.id&&S.stEd.gid===x.gid&&S.stEd.sheetId===x.sheetId?S.stEd:null;
  const st=ed?ed.start:x.st,wks=ed?ed.weeks:x.weeks,end=st&&wks?addDays(st,wks*7-1):null,fut=x.st&&x.st>today(),W=!fut?weekInfo(x.st,x.weeks):null;
  const minW=isCur&&!fut?Math.max(1,Math.min(W&&W.week||1,x.weeks||1)):1;
  let h=`<section class="pc"><h3>${isCur&&!fut?"Scheda in corso":"Prossima scheda"}</h3><p>${st?"Dal "+fd(st)+(end?" al "+fd(end):""):"Data da definire"}${x.name&&!x.loose?`<br><small>${esc(x.name)}</small>`:""}</p>`;
  if(can){
    const wk0=W?Math.min(W.week,x.weeks||W.week):0,dRow=`<div class="pc-r"><button class="btn sq" type="button" data-pl="d-" data-gid="${x.gid}" aria-label="Inizio una settimana prima" ${busy}>‹</button><label>Inizio <input class="inp" type="date" data-pldate="${x.gid}" value="${st?iso(st):""}" ${busy}></label><button class="btn sq" type="button" data-pl="d+" data-gid="${x.gid}" aria-label="Inizio una settimana dopo" ${busy}>›</button></div>`;
    if(isCur&&!fut){
      h+=`<p><b>${wks||"?"} settimane</b>${wk0?", ora è alla "+wk0:""}</p>${ed?"":`<button class="btn wide" type="button" data-pl="d+" data-gid="${x.gid}" ${busy}>Rimanda di una settimana</button>`}
        <details${ed&&(ed.weeks!==x.weeks||+ed.start!==+addDays(x.st||ed.start,7))?" open":""}><summary>Altre modifiche</summary><div class="pc-r"><button class="btn sq" type="button" data-pl="w-" data-gid="${x.gid}" aria-label="Togli una settimana" ${(wks||6)<=minW?"disabled":""} ${busy}>−</button><span>${wks||"?"} settimane</span></div>${dRow}</details>`;
    }else h+=`<div class="pc-r"><button class="btn sq" type="button" data-pl="w-" data-gid="${x.gid}" aria-label="Togli una settimana" ${(wks||6)<=minW?"disabled":""} ${busy}>−</button><span>${wks||"?"} settimane</span><button class="btn sq" type="button" data-pl="w+" data-gid="${x.gid}" aria-label="Aggiungi una settimana" ${busy}>+</button></div>${dRow}`;
    if(ed){const oldEnd=x.st&&x.weeks?addDays(x.st,x.weeks*7):null,dl=oldEnd?Math.round((addDays(ed.start,ed.weeks*7)-oldEnd)/864e5):0,nx=P.next.filter(y=>y!==x&&y.st&&(!x.st||y.st>x.st)&&y.st>today())[0];
      const nw=weekInfo(ed.start,ed.weeks);h+=`<p class="pc-n">${isCur&&!fut&&+ed.start!==+x.st?(nw&&!nw.future?`L'atleta passa alla settimana <b>${Math.min(nw.week,ed.weeks)} di ${ed.weeks}</b>. `:`L'atleta riparte dalla prima il ${fd(ed.start)}. `):""}${nx&&dl?`La scheda dopo si sposta dal ${fd(nx.st)} al ${fd(new Date(Math.max(+addDays(nx.st,dl),+addDays(ed.start,ed.weeks*7))))}. `:""}I feedback già scritti restano al loro posto.</p><div class="ed-row"><button class="btn pri" type="button" data-act="pl-ok" ${busy}>${busy?"Aggiorno…":"Salva"}</button><button class="btn" type="button" data-act="sted-no" ${busy}>Annulla</button></div>`}
  }
  if(!isCur||fut){
    const d=x.draft;
    h+=`<button class="cl-sw" type="button" role="switch" aria-checked="${!x.hidden&&x.shown}" data-plvis="${x.gid}" data-on="${x.shown?"1":""}" ${busy}><span><b>Visibile all'atleta</b><br><small>${x.shown?"La vede già adesso, anche prima dell'inizio":x.hidden?"Per ora la vedi solo tu":"L'atleta sa solo quando parte"}</small></span><span class="tr${x.shown?" on":""}"><i></i></span></button>`;
    if(d&&!d.publishedAt&&shared(a))h+=`<div class="ft-c"><button type="button" class="ftk${d.mine?" on":""}" data-bz="mine" data-gid="${x.gid}" ${busy}>${d.mine?"✓":"○"} Mia parte finita</button><button type="button" class="ftk${d.simo?" on":""}" data-bz="simo" data-gid="${x.gid}" ${busy}>${d.simo?"✓":"○"} Parte di Simo finita</button></div>`;
  }
  return h+`<a class="lnk" href="${esc(x.url)}" target="_blank" rel="noopener">Apri il foglio</a></section>`;
}
function managePanel(a){
  const P=planOf(a),c=S.clients[a.id],cl=S.adapter.caps.client&&a.src==="coach";
  let h="";
  if(P.loading&&!P.cur)h+=`<p class="loading">Leggo i fogli…</p>`;
  if(P.cur)h+=planCard(a,P.cur,P);
  h+=P.next.map(x=>planCard(a,x,P)).join("");
  if(!P.next.length&&!(P.cur&&P.cur.st&&P.cur.st>today()))h+=`<section class="pc"><h3>Prossima scheda</h3><p>Non ancora creata</p><button class="btn" type="button" data-new="scheda" data-aid="${a.id}">Prepara</button></section>`;
  if(P.old.length)h+=`<details class="pc"><summary>Schede passate (${P.old.length})</summary>${P.old.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)} · ${fdy(x.st)}</a>`).join("")}</details>`;
  if(cl)h+=`<section class="pc"><div class="pc-l"><span><h3>Link cliente</h3>${S.clientsState!=="ok"&&!c?"…":c?(c.active?"Attivo":"Disattivato"):"Da creare"}</span><span class="ed-row">${c?`<button class="btn" type="button" data-act="client-copy">Copia</button>`:""}<button class="btn" type="button" data-act="client" aria-expanded="${!!S.clientOpen}">${S.clientOpen?"Chiudi":c?"Opzioni":"Crea"}</button></span></div>${S.clientOpen?clientPanel(a):""}</section>`;
  const g=gestCard(a);if(g)h+=g.replace('class="gcard"','class="pc"');
  return h+sigHtml(a);
}
/* ---- 3.8 · andamento: tutta la scheda in griglia ---- */
function fbVals(s){s=String(s||"").trim();if(!s)return null;
  const p=painOf(s),skip=/(^|‖\s*[^‖:]{1,60}:\s*)SALTATO/i.test(s),part=/(^|·\s*|‖\s*)non chiuso/i.test(s),r=SK.rpeMax(s);
  return{s,r,p,skip,part,txt:p==null&&!skip&&RED.test(s.replace(/non male/ig,""))}}
function doseShort(d,n){const L=SK.doseFor(d,n).split("\n").map(x=>x.trim()).filter(x=>x&&!/^rest\b/i.test(x)),k=[...L.join(" ").matchAll(/(\d+(?:[.,]\d+)?)\s*kg/gi)];
  return k.length?k[k.length-1][1]+" kg":((L[0]||"").match(/\d+\s*[x×]\s*[\d\/\-]+/)||[(L[0]||"–").slice(0,9)])[0]}
function matrix(a){
  const cs=curSheet(a);
  if(!cs.alt&&!a.sheetId)return{h:`<div class="empty">Nessuna scheda collegata in Notion.</div>`};
  if(cs.loading)return{h:`<p class="loading">Leggo la scheda…</p>`};
  if(cs.sh.status==="error")return{h:errBox(cs.sh.err,"Google Sheets","reload-sheet")};
  const P=skOf(cs.sh);if(!P||!P.days.length)return{h:`<div class="empty">Questa scheda ha un formato vecchio: esercizi e feedback li trovi in <button class="lnk" type="button" data-tab="scheda">Scheda</button>.</div>`};
  const PL=planOf(a),x=[PL.cur].concat(PL.next).find(y=>y&&y.sheetId===cs.sh.id&&y.name===cs.sh.tab)||PL.cur;
  const W=x?weekInfo(x.st,x.weeks):a.wk,dur=Math.min(16,x&&x.weeks||P.weeks||6),now=W&&!W.future?Math.min(W.week,dur):0,m=S.mxM||"pain",N=Array.from({length:dur},(_,i)=>i+1);
  const cell=(it,n)=>{const v=fbVals(SK.readFb(it.fb,n));
    if(m==="dose")return{t:doseShort(it.dose,n),k:""};if(!v)return{t:"–",k:"no"};if(v.skip)return{t:"salt.",k:"mid"};
    return m==="pain"?(v.txt?{t:"sì",k:"hot"}:v.p==null?{t:v.r!=null?"0":"·",k:""}:{t:String(v.p),k:v.p>=4?"hot":v.p>0?"mid":""}):{t:v.r==null?"·":String(v.r),k:v.r>=10?"hot":v.part?"mid":""}};
  const vk=a.id+cs.sh.id+cs.sh.tab;let sel=S.mxSel&&S.mxSel.vk===vk?S.mxSel:null;
  if(!sel){let best=null;P.days.forEach((d,di)=>d.items.forEach((it,i)=>{for(let n=dur;n>=1;n--){const v=fbVals(SK.readFb(it.fb,n));if(!v)continue;const sc=n*10+(v.p>=4||v.txt?9:v.r>=10?8:v.p>0?5:v.skip||v.part?4:0);if(!best||sc>best.sc)best={sc,di,i,n};break}}));sel=Object.assign({vk},best||{di:0,i:0,n:Math.max(1,now)})}
  if(!P.days[sel.di]||!P.days[sel.di].items[sel.i]||sel.n>dur)sel={vk,di:0,i:0,n:1};
  const seg=PL.next.length&&PL.cur?`<div class="sg" role="group" aria-label="Scheda">${[PL.cur].concat(PL.next).map(y=>`<button type="button" data-plview="${y.gid}" data-sid="${y.sheetId}" aria-pressed="${y===x}">${y===PL.cur&&!(y.st>today())?"In corso":"Dal "+fd(y.st)}</button>`).join("")}</div>`:"";
  const h=`<div class="ut">${[["pain","Dolore"],["rpe","RPE"],["dose","Carico"]].map(([k,l])=>`<button type="button" data-mxm="${k}" aria-pressed="${m===k}">${l}</button>`).join("")}${seg}</div>
    ${P.days.map((d,di)=>`<section class="mx-d"><h2>${esc(d.label)}</h2><div class="mx-w"><table class="mx" style="--n:${dur}"><thead><tr><th scope="col">Esercizio</th>${N.map(n=>`<th scope="col" class="${n===now?"now":""}">S${n}${n===now?" · ora":""}</th>`).join("")}</tr></thead><tbody>${d.items.map((it,i)=>`<tr><th scope="row">${esc(it.name)}</th>${N.map(n=>{const c=cell(it,n);return`<td><button type="button" class="${c.k}${m==="dose"?" ds":""}${sel.di===di&&sel.i===i&&sel.n===n?" on":""}" data-mx="${di},${i},${n}" aria-label="${esc(it.name)}, settimana ${n}: ${esc(c.t)}">${esc(c.t)}</button></td>`}).join("")}</tr>`).join("")}</tbody></table></div></section>`).join("")}`;
  const D=P.days[sel.di],it=D.items[sel.i],raw=SK.readFb(it.fb,sel.n),v=fbVals(raw),u=raw?SK.unline(raw,SK.groupOf(it.name)):null;
  const ttl=!v?(now&&sel.n>now?"Settimana futura":now?"Nessun feedback":"Non ancora iniziata"):v.p>=4?"Dolore "+v.p+"/10":v.txt?"Parla di dolore":v.r>=10?"RPE 10":v.skip?"Saltato":v.part?"Non finito":v.p>0?"Fastidio lieve, "+v.p+"/10":"Nessun problema";
  const note=u?(u.parts||u.free?raw:[u.why,u.nota,u.tec&&u.tec!=="Pulita"?"Tecnica: "+u.tec.toLowerCase():"",u.part?[u.partWhy,u.partDone].filter(Boolean).join(", "):""].filter(Boolean).join(" · ")):"";
  const det=`<div class="fgd-h"><h2>${esc(it.name)}</h2></div><p class="mut">${esc(D.label)} · settimana ${sel.n}</p><div class="fgd-t${v&&(v.p>=4||v.txt||v.r>=10)?" hot":""}">${ttl}</div>
    <dl class="mxd"><div><dt>Programmato</dt><dd class="pre">${esc(SK.doseFor(it.dose,sel.n).trim().replace(/\n\s*\n+/g,"\n")||"–")}</dd></div><div><dt>RPE</dt><dd>${v&&v.r!=null?v.r:"–"}</dd></div><div><dt>Dolore</dt><dd>${v&&v.p!=null?v.p+"/10":v&&v.r!=null?"0/10":"–"}</dd></div></dl>${note?`<p>«${esc(note)}»</p>`:""}${it.note?`<p class="mut">La tua nota: ${esc(it.note)}</p>`:""}`;
  return{h,det};
}
function tabPanoramica(a){
  const M=matrix(a),side=S.mxSide==="man"||!M.det?"man":"fb";
  return`<div class="fg-2 at"><div>${M.h}</div><aside class="fgd big" id="mxside">${M.det?`<div class="sg wide" role="group" aria-label="Riquadro">${[["fb","Feedback"],["man","Gestisci"]].map(([k,l])=>`<button type="button" data-mxside="${k}" aria-pressed="${side===k}">${l}</button>`).join("")}</div>`:""}${side==="fb"?M.det:managePanel(a)}</aside></div>`;
}
function viewAtleta(a){
  const P=planOf(a),w=P.wk||a.wk,c=P.cur,ns=nextStep(a);
  S.tab={feedback:"panoramica",file:"note",notion:"note"}[S.tab]||S.tab;
  const tabs=[["panoramica","Andamento"],["scheda","Scheda"],["carichi","Carichi"],["test",a.src==="vf"?"Valutazione":"Test"],["note","Note e file"]];if(S.adapter.caps.ai)tabs.push(["ai","Analisi AI"]);
  if(!tabs.some(t=>t[0]===S.tab))S.tab="panoramica";
  const when=!w?"":w.future?"Inizia il "+fd(c&&c.st||a.startD):w.dur?(w.week>w.dur?"Scheda finita il "+fd(w.end):"Settimana "+w.week+" di "+w.dur+", finisce il "+fd(w.end)):"Settimana "+w.week;
  const sub=[isKineva(a)?"Kineva":SEDE[a.sede],a.status,when,shared(a)?"Con Simo":""].filter(Boolean).join(" · ");
  const byA={};fbSessions().forEach(s=>{(byA[s.athleteId]=byA[s.athleteId]||[]).push(s)});const r=fbRow(a,byA,false),imp=r.has&&r.lv===2&&!r.snooze;
  const acts=actionsOf(a).filter(x=>x.k!=="open"),url=c?c.url:null;
  return`<div class="a-head">${avatar(a)}<div class="a-ttl"><h1>${esc(a.name)}</h1><p>${esc(sub)}</p></div>
      <div class="a-acts">${url?`<a class="btn pri" href="${esc(url)}" target="_blank" rel="noopener">Apri scheda</a>`:""}<a class="btn" href="${esc(waUrl(waMsg(r)))}" target="_blank" rel="noopener">Scrivi su WhatsApp</a><button class="btn" type="button" data-act="more" aria-expanded="${!!S.moreOpen}">Altro</button></div></div>
    ${S.moreOpen?`<div class="more-l">${acts.map(x=>x.href?`<a href="${esc(x.href)}" target="_blank" rel="noopener">${x.l}</a>`:`<button type="button" ${x.data}>${x.l}</button>`).join("")}<button type="button" data-act="cols">${document.body.classList.contains("cols-off")?"Apri le colonne a sinistra":"Chiudi le colonne a sinistra"}</button></div>`:""}
    ${S.stOpen?stPanel(a):""}
    ${imp?`<div class="impb"><div><strong>${esc(r.what)}</strong>${r.ses.map(s=>s.note).filter(Boolean).length||r.txt?`<p>«${esc(r.ses.map(s=>s.note).filter(Boolean).join(" · ")||r.txt)}»</p>`:""}</div><button class="btn" type="button" data-fgseen="${a.id}">Visto</button></div>`:""}
    ${ns.lv&&ns.lv!=="ok"&&ns.t!=="Da guardare"?`<div class="nbar ${ns.lv}"><span><b>${esc(ns.t)}:</b> ${esc(ns.p)}</span>${ns.b?`<span class="ed-row">${ns.b}</span>`:""}</div>`:""}
    <div class="tabs" role="tablist">${tabs.map(([k,l])=>`<button class="tab" role="tab" type="button" data-tab="${k}" aria-selected="${S.tab===k}">${l}</button>`).join("")}</div>
    <div id="tabbody">${tabBody(a)}</div>`;
}

/* ---- atleta ---- */
function actionsOf(a){
  const sUrl=a.sheetId?"https://docs.google.com/spreadsheets/d/"+a.sheetId+"/edit":null,L=[];
  if(sUrl)L.push({k:"open",ic:ICON.sheet,l:"Apri scheda",href:sUrl,sub:"Google Fogli"});
  L.push({k:"new",ic:ICON.plus,l:"Nuova scheda",data:`data-new="scheda" data-aid="${a.id}"`});
  L.push({k:"test",ic:ICON.test,l:a.src==="vf"?"Nuova valutazione":"Nuovo test",data:`data-new="${a.src==="vf"?"vf":a.sede==="stenika"?"test-presenza":"test-online"}" data-aid="${a.id}"`});
  if(S.adapter.caps.client)L.push({k:"client",ic:ICON.link,l:"Link cliente",data:`data-act="client"`,sub:S.clients[a.id]?"già creato":""});
  if(S.adapter.caps.set&&a.status&&a.status!=="—")L.push({k:"stato",ic:ICON.edit,l:"Cambia stato",data:`data-act="stato"`,sub:a.status});
  if(a.notionUrl)L.push({k:"notion",ic:ICON.notion,l:"Apri in Notion",href:a.notionUrl});
  if(!S.adapter.caps.ai)L.push({k:"ai",ic:ICON.copy,l:"Copia per Claude",data:`data-act="copy-ai"`});
  return L;
}
function nextStep(a){
  const sc=a.wk&&a.wk.scad,sg=signalOf(a),cl=S.adapter.caps.client&&a.src==="coach"&&S.clientsState==="ok"&&!S.clients[a.id];
  const bNew=`<button class="btn pri" type="button" data-new="scheda" data-aid="${a.id}">${ICON.plus}Nuova scheda</button>`;
  const bCl=`<button class="btn" type="button" data-act="client">${ICON.link}${S.clients[a.id]?"Link cliente":"Crea link cliente"}</button>`;
  if(!a.active)return{lv:"",t:"Collaborazione finita",p:"Nessuna scheda da preparare.",b:""};
  if(a.run&&a.runWk&&a.wk&&a.wk.future){const rw=a.runWk;
    return{lv:"info",t:"Nuova scheda pronta",p:"Parte "+GIORNI[a.startD.getDay()]+" "+fd(a.startD)+". Fino ad allora l'atleta compila la scheda in corso"+(rw.dur&&!rw.future?" (sett. "+Math.min(rw.week,rw.dur)+"/"+rw.dur+(rw.end?", finisce "+fd(rw.end):"")+")":"")+", così l'atleta chiude l'ultima settimana e i feedback.",b:""}}
  if(sc&&sc.rank<=1)return{lv:"bad",t:"Prossimo passo",p:(sc.rank===0?"La scheda è finita il "+fd(a.wk.end):"È l'ultima settimana della scheda")+". Prepara la nuova"+(cl?" e crea il suo link cliente.":"."),b:bNew+(S.adapter.caps.client&&a.src==="coach"?bCl:"")};
  if(testDoneOf(a))return{lv:"warn",t:"Prossimo passo",p:"Ha compilato il test il "+fd(testDoneOf(a))+". Guarda i risultati e prepara la scheda.",b:`<button class="btn pri" type="button" data-tab="test">Vedi i risultati</button>`+bNew};
  if(isTest(a)&&testSentOf(a))return{lv:"warn",t:"Test mandato",p:"Aspetto che compili i test dal suo link.",b:`<button class="btn" type="button" data-tab="test">Vedi il test</button><button class="btn" type="button" data-act="test-done">Segna test fatto</button>`};
  if(isTest(a))return{lv:"warn",t:"Prossimo passo",p:"Test da fare. Crea il file del test dal template.",b:`<button class="btn pri" type="button" data-new="${a.sede==="stenika"?"test-presenza":a.src==="vf"?"vf":"test-online"}" data-aid="${a.id}">${ICON.plus}${a.src==="vf"?"Nuova valutazione":"Nuovo test"}</button><button class="btn" type="button" data-act="test-done">Segna test fatto</button>`};
  if(sg.level==="bad")return{lv:"bad",t:"Da guardare",p:sg.reasons[0],b:`<button class="btn pri" type="button" data-tab="panoramica">Guarda i feedback</button>`};
  if(cl&&a.sheetId)return{lv:"warn",t:"Prossimo passo",p:"Non ha ancora la pagina cliente. Crea il link e mandalo su WhatsApp: lo fai una volta sola.",b:`<button class="btn pri" type="button" data-act="client">${ICON.link}Crea link cliente</button>`};
  if(sc)return{lv:"warn",t:"Prossimo passo",p:sc.label+": inizia a preparare la prossima scheda.",b:bNew};
  if(sg.level==="warn")return{lv:"warn",t:"Da guardare",p:sg.reasons[0],b:`<button class="btn" type="button" data-tab="panoramica">Guarda i feedback</button>`};
  return{lv:"ok",t:"Tutto in ordine",p:sg.reasons[0]||"Nessuna azione richiesta.",b:""};
}
function stPanel(a){
  return`<section class="st-panel"><div class="cl-h"><h3>Stato di ${esc(a.name.split(" ")[0])}</h3><span class="mut">si salva in Notion</span></div><div class="st-opts">${statiOf(a).map(([v,d,c])=>`<button type="button" class="st-o ${c}" data-stset="${esc(v)}" aria-pressed="${a.status===v}" ${S.busySet===a.id?"disabled":""}><b>${esc(v)}</b>${d?`<small>${esc(d)}</small>`:""}</button>`).join("")}</div></section>`;
}
function gestCard(a){
  if(!S.adapter.gestSet||a.src!=="coach"||isKineva(a))return"";
  if(S.clientsState!=="ok")return`<section class="gcard"><h3>Gestione</h3><p class="loading">Carico…</p></section>`;
  const g=gestOf(a)||{},sh=g.own==="simo",busy=S.gestBusy===a.id?"disabled":"";
  return`<section class="gcard"><h3>Gestione</h3>
    <div class="seg2 gseg" role="group" aria-label="Di chi è">${[["solo","Solo mia"],["simo","Con Simo"]].map(([k,l])=>`<button type="button" data-gown="${k}" class="${(g.own||"solo")===k?"on":""}" ${busy}>${l}</button>`).join("")}</div>
    ${sh?`<span class="glab">Chi ha mandato il link al cliente</span><div class="seg2 gseg" role="group" aria-label="Link mandato da">${[["me","Io"],["simo","Simo"]].map(([k,l])=>`<button type="button" data-glink="${k}" class="${g.linkBy===k?"on":""}" ${busy}>${l}</button>`).join("")}</div>
    <label class="glab" for="g-split">Come ci siamo divisi</label><textarea class="inp gsplit" id="g-split" rows="4" placeholder="Es. Io: forza e giornate A e C. Simo: mobilità, giornate B e D.">${esc(g.split||"")}</textarea><span class="hint">Si salva quando esci dal riquadro.</span>`:""}
  </section>`;
}
function renderSheet(){
  const el=$("#sheet");if(!el)return;const a=S.view==="atleta"&&S.menu?byId(S.sel):null;
  if(!a){el.hidden=true;el.innerHTML="";return}
  el.hidden=false;
  el.innerHTML=`<div class="panel" role="dialog" aria-label="Azioni per ${esc(a.name)}"><div class="grab"></div>${actionsOf(a).map(x=>x.href?`<a class="it" href="${esc(x.href)}" target="_blank" rel="noopener" data-act="menu-close">${x.ic}${x.l}${x.sub?`<small>${esc(x.sub)}</small>`:""}</a>`:`<button class="it" type="button" ${x.data}>${x.ic}${x.l}${x.sub?`<small>${esc(x.sub)}</small>`:""}</button>`).join("")}</div>`;
}
function afterAtleta(a){
  if(!a)return;
  if(!a.sheetId&&!S.alt[a.id]&&(S.tab==="scheda"||S.tab==="carichi")&&!S.files[a.id])ensureFiles(a).then(fl=>{const f=fl&&fl.list&&fl.list.find(x=>x.kind==="scheda");if(f&&!S.alt[a.id]&&!a.sheetId){S.alt[a.id]={id:f.id,title:f.title,auto:true};renderSoon()}});
  if((S.tab==="scheda"||S.tab==="carichi")&&S.alt[a.id])ensureAlt(a);
  if((S.tab==="scheda"||S.tab==="panoramica"||S.adapter.caps.set)&&!S.alt[a.id]&&a.sheetId&&!shOf(a))loadOneSheet(a,false);
  if(S.adapter.caps.client&&S.clientsState==="idle")loadClients();
  if(S.tab==="panoramica"&&S.alt[a.id])ensureAlt(a);
  ensurePlan(a);
  pinClient(a);
  if(a.src==="coach"&&a.sheetId)ensureFtabs(a);
  if(S.tab==="scheda"&&a.sheetId&&!S.files[a.id])ensureFiles(a);
  if((S.tab==="scheda"||S.tab==="carichi")&&shOf(a)&&shOf(a).status==="error")missingFallback(a,shOf(a).err);
  if(S.tab==="test"&&!S.tests[a.id])ensureTests(a);
  if(S.tab==="note"&&!S.files[a.id])ensureFiles(a);
  if(S.tab==="note"&&!S.bodies[a.id])ensurePage(a);
}
function clientPanel(a){
  const c=S.clients[a.id];
  if(S.clientsState==="loading"&&!c)return`<section class="cl-panel"><p class="loading">Cerco il link di ${esc(a.name)}…</p></section>`;
  if(!c)return`<section class="cl-panel"><div class="cl-h"><h3>Pagina cliente</h3></div><p class="hint">${esc(a.name)} non ha ancora un link. Crealo una volta: resta uguale per sempre e mostra sempre la scheda attuale collegata in Notion.</p><div class="ed-row"><button class="btn pri" type="button" data-act="client-create" ${S.clientBusy?"disabled":""}>${S.clientBusy?"Creo il link…":"Crea il link"}</button></div></section>`;
  const first=a.name.split(" ")[0];
  const msg=`Ciao ${first}! Da oggi la scheda la trovi qui: ${c.url}\n\nAprila dal telefono: vedi la giornata esercizio per esercizio e mi lasci il feedback direttamente lì. Salvala sulla schermata Home (iPhone: Condividi → Aggiungi alla schermata Home · Android: menu ⋮ → Aggiungi a schermata Home) così la apri come un'app.`;
  const sw=(k,l,on)=>`<button class="cl-sw" type="button" role="switch" aria-checked="${on}" data-clset="${k}" ${S.clientBusy?"disabled":""}><span>${l}</span><span class="tr${on?" on":""}"><i></i></span></button>`;
  return`<section class="cl-panel"><div class="cl-h"><h3>Pagina cliente</h3>${c.active?"":`<span class="pill bad">Disattivata</span>`}</div>
    <div class="cl-link"><span class="mono">${esc(c.url)}</span></div>
    <div class="ed-row"><button class="btn pri" type="button" data-act="client-copy">${ICON.copy}Copia link</button><a class="btn" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${ICON.chat}Manda su WhatsApp</a><a class="btn ghost" href="${esc(c.url)}" target="_blank" rel="noopener">${ICON.ext}Apri come la vede</a>${location.pathname.includes("/beta/")?`<a class="btn ghost" href="${esc(c.url.replace("/serkis-app/c/","/serkis-app/beta/c/"))}" target="_blank" rel="noopener">Pagina di prova</a>`:""}</div>
    <div class="cl-g"><span>Nella pagina si rivolge a</span><div class="seg2">${[["m","lui"],["f","lei"]].map(([k,l])=>`<button type="button" data-clg="${k}" class="${SK.genderOf(a.name,c.gender)===k?"on":""}" ${S.clientBusy?"disabled":""}>${l}</button>`).join("")}</div></div>
    <div class="cl-sws">${sw("active","Pagina attiva",c.active)}${sw("showFuture","Mostra le settimane future",c.showFuture)}${sw("notify","Email quando chiude una giornata",c.notify)}</div>
    <p class="hint">Il link è lo stesso per tutte le schede: quando aggiorni il link in Notion, la pagina passa da sola alla scheda nuova. <button class="lnk" type="button" data-act="client-renew">${S.renewArm?"Conferma: crea un link nuovo (il vecchio smette di funzionare)":"Crea un link nuovo"}</button></p></section>`;
}
function sigHtml(a){
  const s=signalOf(a),cs=coachSignal(a.id);
  const b=(v,l)=>`<button type="button" data-sig="${v}" class="${(cs&&cs.signal===v)||(!cs&&v==="auto")?"on":""}">${l}</button>`;
  return`<section class="sig ${s.level}" aria-label="Andamento"><div class="sig-h"><span class="dot ${s.level}"></span><strong>${LV[s.level]}</strong><span class="src">${s.manual?"segnale tuo · "+fd(anyDate(s.date)):"automatico dal feedback in scheda"}</span></div>
    <ul>${s.reasons.map(r=>`<li>${esc(r)}</li>`).join("")}</ul>
    <div class="sig-set">Imposta tu: ${b("ok","Va bene")}${b("warn","Da guardare")}${b("bad","Attenzione")}${b("auto","Automatico")}</div></section>`;
}
function tabBody(a){
  switch(S.tab){
    case"panoramica":return tabPanoramica(a);
    case"scheda":return tabScheda(a);case"test":return tabTest(a);case"carichi":return tabCarichi(a);
    case"note":return tabNote(a)+`<h2 class="sec-t">File</h2>`+tabFile(a)+`<h2 class="sec-t">Pagina Notion</h2>`+tabNotion(a);case"ai":return tabAI(a);
  }return"";
}
function errBox(e,srv,act,data){return`<div class="notice err">${esc(errText(e,srv))}<br><button class="btn sm" type="button" data-act="${act}"${data?` data-v="${esc(data)}"`:""}>Riprova</button></div>`}
function curSheet(a){
  let alt=S.alt[a.id];
  if(alt&&alt.id===a.sheetId&&!alt.gid){delete S.alt[a.id];alt=null}
  if(alt)return{where:"alt",sh:alt.sh,loading:alt.loading||!alt.sh,alt};
  return{where:"current",sh:shOf(a),loading:!shOf(a)||["loading","queued"].includes(shOf(a).status)};
}
function tabScheda(a){
  const c=curSheet(a);let top="";
  if(c.alt&&c.alt.plan)top="";
  else if(c.alt)top=c.alt.auto?`<div class="banner">${c.alt.why==="missing"?"Il link in Notion punta a un file che non esiste più":"In Notion non c'è il link alla scheda"}: ti mostro <b>${esc(c.alt.title)}</b>, la più recente trovata su Drive.</div>`:`<div class="banner">Stai guardando <b>${esc(c.alt.title)}</b><button class="btn sm" type="button" data-act="alt-off">Torna alla scheda attuale</button></div>`;
  if(!c.alt&&a.sheetId){const fl=S.files[a.id];const cur=fl&&fl.status==="ok"&&fl.list.find(f=>f.id===a.sheetId);const cc=cur&&cur.created?+new Date(cur.created):0;
    const nw=cc&&fl.list.filter(f=>f.kind==="scheda"&&f.id!==a.sheetId&&f.created&&+new Date(f.created)>cc+14*864e5&&!/vecchi|archivio|layout|\bprove?\b|copia|copy/.test(norm(f.title))).sort((x,y)=>String(y.created).localeCompare(String(x.created)))[0];
    if(nw)top+=`<div class="banner">Su Drive c'è una scheda più recente: <b>${esc(nw.title)}</b>, creata il ${fdy(anyDate(nw.created))}. In Notion il link punta ancora a quella vecchia.<button class="btn sm" type="button" data-alt="${esc(nw.id)}" data-title="${esc(nw.title)}">Mostra la più recente</button></div>`}
  if(!c.alt&&!a.sheetId&&(!S.files[a.id]||S.files[a.id].status==="loading"))return`<p class="loading">In Notion non c'è il link alla scheda: la cerco su Drive…</p>`;
  if(!c.alt&&!a.sheetId)return`<div class="empty">Nessuna scheda collegata a ${esc(a.name)} in Notion (${a.src==="vf"?"campo Scheda":"campo Training Program"}).<br><br><button class="btn pri" type="button" data-new="scheda" data-aid="${a.id}">${ICON.plus}Crea la scheda dal template</button></div>`;
  if(c.loading)return top+`<p class="loading">Leggo la scheda da Google Sheets…</p>`;
  if(c.sh.status==="error"){
    const fl=S.files[a.id];if(c.where==="current"&&fl&&fl.status==="ok"&&!fl.list.some(x=>x.kind==="scheda"&&x.id!==a.sheetId)&&/mancante|not found|non trovat|404|eliminat|given id|requested entity/i.test(String(c.sh.err&&(c.sh.err.message||c.sh.err))))
      return top+`<div class="empty">Il link in Notion (${a.src==="vf"?"campo Scheda":"campo Training Program"}) punta a un file che non esiste più, e su Drive non trovo altre schede con "${esc(surname(a.name))}" nel nome.<br><br>Aggiorna il link in Notion oppure collega il file dalla scheda <b>File</b>.</div>`;
    return top+errBox(c.sh.err,"Google Sheets","reload-sheet");
  }
  const sh=c.sh,P=sh.P;
  if(c.where==="current"&&sh.picked)top+=`<div class="banner">Nel file ci sono più schede: ti mostro il foglio più recente, <b>${esc(String(sh.tab).replace(/\|/g,"").trim())}</b>. Il link in Notion indicava il foglio ${esc(String(sh.picked).replace(/\|/g,"").trim())}.</div>`;
  if(c.where==="current"&&P.sections.length&&!P.sections.some(x=>x.items.some(i=>!i.empty))){const fl=S.files[a.id];const o=fl&&fl.status==="ok"&&fl.list.filter(f=>f.kind==="scheda"&&f.id!==sh.id&&!/vecchi|archivio|layout|\bprove?\b|copia|copy/.test(norm(f.title))).sort((x,y)=>String(y.updated).localeCompare(String(x.updated)))[0];
    if(o)top+=`<div class="banner">La scheda collegata in Notion è ancora vuota. Su Drive c'è <b>${esc(o.title)}</b>, modificata il ${fdy(anyDate(o.updated))}.<button class="btn sm" type="button" data-alt="${esc(o.id)}" data-title="${esc(o.title)}">Mostra questa</button></div>`}
  if(!P.sections.length)return top+`<div class="empty">Ho aperto il file (foglio "${esc(sh.tab)}") ma non trovo la tabella con la colonna ESERCIZIO.</div>`;
  const per=(P.meta.periodo&&P.meta.when?P.meta.periodo.replace(/\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}/,fdy(P.meta.when)):P.meta.periodo)||(P.meta.numero?"Scheda "+P.meta.numero+(P.meta.when?" · "+fdy(P.meta.when):""):P.meta.when?"Scheda del "+fdy(P.meta.when):"");
  top+=`<div class="srcbar"><span>${per?"<b>"+esc(per)+"</b> · ":""}${sh.tab?"foglio "+esc(sh.tab.replace(/\|/g,"").trim())+" · ":""}Le modifiche vanno direttamente nel file</span><a href="${esc(sh.url)}" target="_blank" rel="noopener">Apri in Google Sheets ↗</a></div>`;
  return top+sectionsHtml(P,{where:c.where,aid:a.id,sheetId:sh.id,tab:sh.tab});
}
function sectionsHtml(P,ctx){
  return P.sections.map(sec=>{
    const filled=sec.items.filter(it=>!it.empty),free=sec.items.filter(it=>it.empty);
    const editingFree=S.edit&&S.edit.sheetId===ctx.sheetId&&free.some(it=>it.r===S.edit.r);
    let h=`<section class="sec"><div class="sec-h"><h3 class="dl">${esc(sec.title)}</h3><small>${filled.length} ${sec.kind==="test"?"prove":"esercizi"}</small></div>`;
    h+=filled.map(it=>itemHtml(sec,it,ctx)).join("");
    if(editingFree)h+=editorHtml(sec,sec.items.find(it=>it.r===S.edit.r),ctx);
    else if(free.length&&sec.cols.length)h+=`<button class="addslot" type="button" data-slot="${free[0].r}" data-sheet="${ctx.sheetId}">+ Aggiungi ${sec.kind==="test"?"una prova":"un esercizio"} · ${free.length} ${free.length===1?"riga libera":"righe libere"}</button>`;
    if(!filled.length&&!free.length)h+=`<p class="hint">Sezione vuota.</p>`;
    return h+`</section>`;
  }).join("");
}
function itemHtml(sec,it,ctx){
  if(S.edit&&S.edit.sheetId===ctx.sheetId&&S.edit.r===it.r)return editorHtml(sec,it,ctx);
  const get=k=>cellOf(sec,it,k);let body="";
  if(sec.kind==="test"){
    const ris=get("ris"),cli=get("cli");
    if(sec.cols.some(c=>c.key==="cli")){
      // template Simonkey: DATI CLIENTE = risultato dell'atleta (con «Fatica · Tecnica · commento»), RISULTATO = decisione del coach
      const m=cli.match(/^([\s\S]*?)\s*[—-]\s*«([\s\S]*)»\s*$/),val=m?m[1].trim():cli,com=m?m[2].split("·").map(x=>x.trim()).filter(Boolean):[];
      body=`<div class="res ${val?"":"none"}">${esc(val||"—")}</div>${com.length?`<div class="fbi"><div class="r">${com.map(x=>`<span class="${/fatica\s*(9|10)|da rivedere/i.test(x)?"bad":/fatica\s*[78]|così così/i.test(x)?"warn":/pulita|fatica\s*[1-4]\b/i.test(x)?"ok":""}">${esc(x)}</span>`).join("")}</div></div>`:""}`
        +(ris?`<div class="ex-no"><b>Decisione coach:</b> ${esc(ris)}</div>`:"")
        +(get("prot")?`<div class="ex-no"><b>Protocollo:</b> ${esc(get("prot"))}</div>`:"")+(get("seg")?`<div class="ex-no"><b>Da segnare:</b> ${esc(get("seg"))}</div>`:"")+(get("note")?`<div class="ex-no"><b>Note:</b> ${esc(get("note"))}</div>`:"");
    }else
    body=`<div class="res ${ris?"":"none"}">${esc(ris||"—")}</div>${get("prot")?`<div class="ex-no">${esc(get("prot"))}</div>`:""}${get("note")?`<div class="ex-no">${esc(get("note"))}</div>`:""}`;
  }else{
    const schema=sec.cols.filter(c=>c.key==="schema").map(c=>(it.cells[c.c]||"").trim()).filter(Boolean).join("\n\n")||get("exs")||[get("serie")&&get("serie")+" serie",get("rip"),get("rec")&&"rec. "+get("rec")].filter(Boolean).join(" · ");
    body=`${schema?`<div class="ex-s">${esc(schema)}</div>`:""}${get("note")?`<div class="ex-no">${esc(get("note"))}</div>`:""}`;
    sec.cols.filter(c=>c.key==="x"||(c.key==="ris"&&sec.kind!=="test")).forEach(c=>{const v=(it.cells[c.c]||"").trim();if(v)body+=`<div class="ex-no"><b>${esc(c.label)}:</b> ${esc(v)}</div>`});
    if(sec.cols.some(c=>c.key==="fb")){const f=it.fb.filter(x=>x.text);body+=f.length?`<div class="fb">${f.map(x=>`<div class="fb-i"><span class="fb-w ${x.tone}">${x.week?"S"+x.week:"—"}</span><span>${esc(x.text)}</span></div>`).join("")}</div>`:`<div class="fb-none">Nessun feedback</div>`}
  }
  const tipo=get("tipo");
  return`<div class="ex"><div class="ex-n">${tipo?`<span class="ex-t">${esc(tipo)}</span>`:""}${esc(sec.cols.some(c=>c.key==="exs")?exLabel(sec,it):it.ex)}</div><div>${body}</div><div class="ex-ed"><button class="edbtn" type="button" data-edit="${it.r}" data-sheet="${ctx.sheetId}">${ICON.edit}Modifica</button></div></div>`;
}
let editCtx=null;
function editorHtml(sec,it,ctx){
  editCtx={sec,ctx};const e=S.edit;
  return`<form class="editor" id="editor" autocomplete="off">
    ${sec.cols.map(c=>`<label>${esc(c.label)}<textarea class="${MONO[c.key]?"m":""}" data-col="${c.c}" rows="${Math.min(12,Math.max(c.key==="fb"?6:2,String(e.vals[c.c]||"").split("\n").reduce((n,l)=>n+1+Math.floor(l.length/38),0)))}">${esc(e.vals[c.c]||"")}</textarea></label>`).join("")}
    <div class="ed-row"><button class="btn pri" type="submit" ${S.saving?"disabled":""}>${S.saving?"Salvo…":"Salva nel file"}</button><button class="btn ghost" type="button" data-act="edit-cancel">Annulla</button>${S.editErr?`<span class="err-t">${esc(S.editErr)}</span>`:""}</div>
  </form>`;
}
function startEdit(r,sheetId){
  const a=byId(S.sel);if(!a)return;
  let where="current",obj=null,skey=null;
  const c=curSheet(a);
  if(c.sh&&c.sh.id===sheetId&&S.tab==="scheda"){obj=c.sh;where=c.where}
  else{const ss=curSession(a);if(ss&&ss.fileId===sheetId){obj=ss;where="test";skey=ss.key}}
  if(!obj)return;
  const sec=obj.P.sections.find(s=>s.items.some(it=>it.r===r));if(!sec)return;const it=sec.items.find(x=>x.r===r);
  const vals={},orig={};sec.cols.forEach(col=>{vals[col.c]=it.cells[col.c]||"";orig[col.c]=it.cells[col.c]||""});
  S.edit={aid:a.id,sheetId,tab:obj.tab,r,vals,orig,where,skey};S.editErr=null;render();
  setTimeout(()=>{const t=document.querySelector("#editor textarea");if(t)t.focus()},30);
}
function curSession(a){const t=S.tests[a.id];if(!t||!t.sessions||!t.sessions.length)return null;const sk=S.sessSel[a.id]||"";return t.sessions.find(s=>s.key===sk)||(sk.endsWith("|")&&t.sessions.find(s=>s.key.startsWith(sk)))||t.sessions[0]}
// Mandare il test al link del cliente: lo compila dal telefono, i risultati vanno nella colonna RISULTATO
function testClientCard(a,ses){
  if(!S.adapter.caps.client||!S.adapter.clientTest)return"";
  const secs=ses.P.sections.filter(x=>x.cols.some(c=>c.key==="ris"));
  if(!secs.length)return ses.P.sections.length?`<section class="cl-panel"><div class="cl-h"><h3>Test dal link cliente</h3><span class="pill warn">Non si può mandare</span></div><p class="hint">In questo foglio manca la colonna <b>RISULTATO</b> accanto a ESERCIZIO: senza, l'atleta non vede il test dal suo link. Aggiungi un'intestazione RISULTATO in ogni tabella (G1, G2…) e ricarica.</p></section>`:"";
  let tot=0,n=0;secs.forEach(sec=>sec.items.forEach(it=>{if(it.empty)return;tot++;if(cellOf(sec,it,"cli")||cellOf(sec,it,"ris"))n++}));
  const c=S.clients[a.id],on=!!(c&&c.testSheet===ses.fileId&&(c.testTab||"")===(ses.tab||""));
  if(S.clientsState!=="ok"&&!c)return`<section class="cl-panel"><p class="loading">Controllo il link cliente…</p></section>`;
  if(!on)return`<section class="cl-panel"><div class="cl-h"><h3>Test dal link cliente</h3></div><p class="hint">${tot?`${esc(a.name.split(" ")[0])} lo compila dal telefono: risultato, fatica, tecnica e sensazioni di ogni prova finiscono nella colonna RISULTATO. Gli ricordo anche di mandarti i video.`:"Scrivi prima le prove (ESERCIZIO e PROTOCOLLO), poi lo mandi al cliente."}</p>
    <div class="ed-row"><button class="btn pri" type="button" data-act="test-send" ${!tot||S.clientBusy?"disabled":""}>${ICON.link}${S.clientBusy?"Preparo il link…":"Manda al cliente"}</button>${c&&c.testSheet?`<span class="hint">Ora sul suo link c'è un altro test: lo sostituisco con questo.</span>`:""}</div></section>`;
  const first=a.name.split(" ")[0],url=c.url+"&v=test";
  const msg=`Ciao ${first}! Ecco i test da fare: ${url}

Per ogni prova scrivi il risultato e come ti sei sentit${SK.genderOf(a.name,c.gender)==="f"?"a":"o"}. Puoi farli in più giorni, i risultati restano salvati. Registra il video di ogni prova e mandamelo qui su WhatsApp.`;
  const done=c.testDone?new Date(c.testDone):null;
  return`<section class="cl-panel"><div class="cl-h"><h3>Test dal link cliente</h3><span class="pill ${done?"ok":n?"warn":""}">${done&&!isNaN(done)?"Completato il "+fd(done):n+" / "+tot+" compilati"}</span></div>
    <div class="ed-row"><a class="btn pri" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${ICON.chat}Manda su WhatsApp</a><button class="btn" type="button" data-act="test-copy">${ICON.copy}Copia link</button><a class="btn ghost" href="${esc(url)}" target="_blank" rel="noopener">${ICON.ext}Apri come lo vede</a></div>
    <p class="hint">Quando finisce tutte le giornate di test ti arriva una mail e in Notion lo status passa da "Mandare test/testare" a "Da fare". <button class="lnk" type="button" data-act="test-off">Togli il test dal link</button></p></section>`;
}
function tabTest(a){
  const t=S.tests[a.id];
  const actions=`<div class="actions" style="margin-bottom:14px"><button class="btn" type="button" data-new="${a.src==="vf"?"vf":a.sede==="stenika"?"test-presenza":"test-online"}" data-aid="${a.id}">${ICON.plus}${a.src==="vf"?"Nuova valutazione":"Nuovo test"}</button><button class="btn ghost" type="button" data-tab="file">Collega un file</button></div>`;
  if(!t||t.status==="loading")return actions+`<p class="loading">Cerco i test di ${esc(a.name)} su Drive…</p>`;
  if(t.status==="error")return actions+errBox(t.err,"Google Drive","reload-tests");
  if(!t.sessions.length)return actions+`<div class="empty">Non trovo file di test con "${esc(surname(a.name))}" nel titolo. Creane uno dal template o collega il file dalla tab File.</div>`;
  const cur=curSession(a);
  let h=actions;
  if(t.sessions.length>1)h+=`<div class="seg" style="margin-bottom:14px">${t.sessions.slice(0,8).map(s=>`<button class="chip" type="button" data-sess="${esc(s.key)}" aria-pressed="${s===cur}">${esc(s.dlabel)}</button>`).join("")}</div>`;
  h+=`<div class="srcbar"><span><b>${esc(cur.title)}</b>${parseIt(cur.tab)?"":" · "+esc(cur.tab)}${cur.date?" · "+fdy(cur.date):""}</span><a href="${esc(cur.url)}" target="_blank" rel="noopener">Apri in Google Sheets ↗</a></div>`;
  h+=testClientCard(a,cur);
  h+=sectionsHtml(cur.P,{where:"test",aid:a.id,sheetId:cur.fileId,tab:cur.tab});
  const ts=t.sessions.filter(s=>s.P.sections.some(x=>x.kind==="test")).slice(0,4);
  if(ts.length>1){
    const names=[],map={};
    ts.forEach((s,si)=>s.P.sections.forEach(sec=>{if(sec.kind!=="test")return;sec.items.forEach(it=>{if(it.empty)return;const k=norm(it.ex);if(!map[k]){map[k]={name:it.ex.split("\n")[0],v:[]};names.push(k)}map[k].v[si]=(cellOf(sec,it,"cli").split(/\s[—-]\s«/)[0]||cellOf(sec,it,"ris"))})}));
    const rows=names.filter(k=>map[k].v.filter(Boolean).length>=2);
    if(rows.length)h+=`<section class="sec"><div class="sec-h"><h3>Confronto test</h3><small>stessa prova in date diverse</small></div><div class="tw"><table><thead><tr><th>Prova</th>${ts.map(s=>`<th>${s.date?fd(s.date)+"/"+String(s.date.getFullYear()).slice(2):esc(s.tab)}</th>`).join("")}</tr></thead><tbody>${rows.map(k=>`<tr><td>${esc(map[k].name)}</td>${ts.map((s,i)=>`<td>${esc(map[k].v[i]||"—")}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`;
  }
  return h;
}
function niceMax(v){if(v<=0)return 1;const e=Math.pow(10,Math.floor(Math.log10(v))),f=v/e;return(f<=1?1:f<=2?2:f<=5?5:10)*e}
function barChart(vals,cur){
  const W=320,H=150,pl=28,pr=6,pt=18,pb=20,n=vals.length,max=niceMax(Math.max(1,...vals)),iw=W-pl-pr,ih=H-pt-pb,bw=iw/n,y=v=>pt+ih-(v/max)*ih;
  let s=`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Serie programmate per settimana">`;
  [0,max/2,max].forEach(t=>{s+=`<line class="${t?"grid":"base"}" x1="${pl}" x2="${W-pr}" y1="${y(t)}" y2="${y(t)}"/><text x="${pl-5}" y="${y(t)+3}" text-anchor="end">${Math.round(t)}</text>`});
  vals.forEach((v,i)=>{const x=pl+i*bw+bw*.2,w=bw*.6,yy=y(v),h=pt+ih-yy;
    if(v>0)s+=`<path class="bar${i+1===cur?" cur":""}" d="M${x},${pt+ih}V${yy+Math.min(3,h)}q0,-3 3,-3h${w-6}q3,0 3,3V${pt+ih}Z"><title>S${i+1}: ${v} serie</title></path>`;
    s+=`<text x="${x+w/2}" y="${H-5}" text-anchor="middle"${i+1===cur?' class="lbl"':""}>S${i+1}</text>`;
    if(v>0&&i+1===cur)s+=`<text class="lbl" x="${x+w/2}" y="${yy-5}" text-anchor="middle">${v}</text>`});
  return s+`</svg>`;
}
function lineChart(pts,labels,cur){
  const n=pts.length,W=300,H=124,pl=30,pr=14,pt=18,pb=20,iw=W-pl-pr,ih=H-pt-pb;
  const vs=pts.filter(v=>v!=null);let lo=Math.min(...vs),hi=Math.max(...vs);lo=Math.max(0,Math.floor((lo-5)/5)*5);hi=Math.ceil((hi+5)/5)*5;if(hi===lo)hi=lo+5;
  const x=i=>pl+(n===1?iw/2:i*iw/(n-1)),y=v=>pt+ih-((v-lo)/(hi-lo))*ih;
  let s=`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Carico nel tempo">`;
  [lo,hi].forEach(t=>{s+=`<line class="grid" x1="${pl}" x2="${W-pr}" y1="${y(t)}" y2="${y(t)}"/><text x="${pl-5}" y="${y(t)+3}" text-anchor="end">${t}</text>`});
  if(cur&&cur<=n)s+=`<line class="now" x1="${x(cur-1)}" x2="${x(cur-1)}" y1="${pt-8}" y2="${pt+ih}"/>`;
  let d="",pen=false;pts.forEach((v,i)=>{if(v==null){pen=false;return}d+=(pen?"L":"M")+x(i).toFixed(1)+","+y(v).toFixed(1);pen=true});
  s+=`<path class="ln" d="${d}"/>`;
  const step=Math.ceil(n/7);
  pts.forEach((v,i)=>{if(i%step===0||i===n-1)s+=`<text x="${x(i)}" y="${H-5}" text-anchor="${n>1&&i===n-1?"end":n>1&&i===0?"start":"middle"}"${i+1===cur?' class="lbl"':""}>${esc(labels[i])}</text>`;if(v!=null)s+=`<circle class="pt${i+1===cur?" cur":""}" cx="${x(i)}" cy="${y(v)}" r="4"><title>${esc(labels[i])}: ${v} kg</title></circle>`});
  const fi=pts.findIndex(v=>v!=null),li=n-1-[...pts].reverse().findIndex(v=>v!=null);
  const nb=(i,d)=>{for(let j=i+d;j>=0&&j<n;j+=d)if(pts[j]!=null)return pts[j];return null};
  [...new Set([fi,li])].forEach(i=>{const o=i===fi?nb(i,1):nb(i,-1),below=o!=null&&o>pts[i];s+=`<text class="lbl" x="${x(i)}" y="${below?y(pts[i])+16:y(pts[i])-8}" text-anchor="${i===0?"start":i===n-1?"end":"middle"}">${pts[i]} kg</text>`});
  return s+`</svg>`;
}
function tabCarichi(a){
  const c=curSheet(a);
  if(!c.alt&&!a.sheetId&&(!S.files[a.id]||S.files[a.id].status==="loading"))return`<p class="loading">Cerco la scheda su Drive…</p>`;
  if(!c.alt&&!a.sheetId)return`<div class="empty">Nessuna scheda collegata.</div>`;
  if(c.loading)return`<p class="loading">Leggo la scheda…</p>`;
  if(c.sh.status==="error")return errBox(c.sh.err,"Google Sheets","reload-sheet");
  const P=c.sh.P;let h="";
  if(!hasPlan(P))h+=`<div class="empty">In questa scheda non trovo serie e carichi da leggere (colonna SCHEMA o ESERCIZIO - SERIE x REP).</div>`;
  else{
    const PL=planOf(a),px=c.alt&&c.alt.plan||!c.alt?[PL.cur].concat(PL.next).find(y=>y&&y.name===c.sh.tab&&y.sheetId===c.sh.id):null,isCur=!c.alt||c.alt.auto,D=(px&&px.weeks)||(isCur&&a.dur)||maxWeek(P)||a.dur||1,pw=px?weekInfo(px.st,px.weeks):isCur?a.wk:null,cur=pw&&!pw.future?Math.min(pw.week,D):null,pl=planFor(P,D);
    h+=`<section class="sec"><div class="sec-h"><h3>Serie programmate</h3><small>per settimana, tutti i giorni</small></div>${barChart(pl.weekly.map(w=>w.sets),cur)}
      <div class="tw"><table><thead><tr><th>Settimana</th><th>Serie</th><th>Tonnellaggio</th></tr></thead><tbody>${pl.weekly.map(w=>`<tr class="${w.w===cur?"cur":""}"><td>S${w.w}${w.w===cur?" · ora":""}</td><td>${w.sets}</td><td>${w.ton?Math.round(w.ton).toLocaleString("it-IT")+" kg":"—"}</td></tr>`).join("")}</tbody></table></div></section>`;
    const kg=pl.ex.filter(e=>e.hasKg);
    h+=`<section class="sec"><div class="sec-h"><h3>Carico per esercizio</h3><small>kg programmati, settimana per settimana</small></div>`;
    h+=kg.length?`<div class="cards">${kg.map(e=>{const k=e.perW.map(p=>p&&p.kg!=null?p.kg:null),vs=k.filter(v=>v!=null),f=vs[0],l=vs[vs.length-1];
      return`<div class="card"><h4>${esc(e.label)}</h4><p>${esc(e.where)} · ${f} → ${l} kg${f&&l&&l!==f?` · ${l>f?"+":""}${Math.round((l-f)/f*100)}%`:""}</p>${lineChart(k,k.map((_,i)=>"S"+(i+1)),cur)}</div>`}).join("")}</div>`:`<div class="empty">Nessun esercizio con carico in kg nella colonna SCHEMA.</div>`;
    h+=`</section>`;
    if(pl.skipped.length)h+=`<p class="foot">Non letti in automatico: ${esc(pl.skipped.join("; "))}.</p>`;
  }
  const hs=S.hist[a.id];
  h+=`<section class="sec"><div class="sec-h"><h3>Storico tra le schede</h3><small>carico massimo programmato in ogni scheda</small></div>`;
  if(!hs)h+=`<p class="hint" style="margin-bottom:10px">Legge le schede passate di ${esc(a.name)} trovate su Drive e mette in fila i carichi.</p><button class="btn" type="button" data-act="history">Carica lo storico</button>`;
  else if(hs.status==="loading")h+=`<p class="loading">Leggo le schede ${hs.done}/${hs.total}…</p>`;
  else{
    const items=hs.items.filter(i=>i.date).sort((x,y)=>x.date-y.date),map={},order=[];
    items.forEach((it,ii)=>{const best={};it.pl.ex.forEach(e=>{if(!e.hasKg)return;const k=exKey(e.label)||norm(e.label);
      const kg=Math.max(...e.perW.filter(p=>p&&p.kg!=null).map(p=>p.kg)),sets=Math.max(0,...e.perW.filter(Boolean).map(p=>p.kg?Math.round(p.ton/p.kg):p.sets));
      if(!best[k]||sets>best[k].sets||(sets===best[k].sets&&kg>best[k].kg))best[k]={kg,sets,label:e.label}});
      Object.keys(best).forEach(k=>{if(!map[k]){map[k]={label:best[k].label,v:[]};order.push(k)}map[k].v[ii]=best[k].kg})});
    const good=order.filter(k=>map[k].v.filter(v=>v!=null).length>=2);
    const labels=items.map(i=>(i.approx?"~":"")+fd(i.date)+"/"+String(i.date.getFullYear()).slice(2));
    h+=good.length?`<div class="cards">${good.map(k=>{const ix=items.map((_,i)=>i).filter(i=>map[k].v[i]!=null),vs=ix.map(i=>map[k].v[i]);return`<div class="card"><h4>${esc(map[k].label)}</h4><p>${vs.length} schede · ${vs[0]} → ${vs[vs.length-1]} kg</p>${lineChart(vs,ix.map(i=>labels[i]),null)}</div>`}).join("")}</div>`
      :`<div class="empty">Ho letto ${hs.items.length} schede ma nessun esercizio con carico in kg compare in almeno due.</div>`;
    const nod=hs.items.filter(i=>!i.date).map(i=>i.title),apx=items.some(i=>i.approx);
    h+=`<p class="foot">Schede lette (${hs.items.length}): ${esc(items.map(i=>i.title+(i.date?" ("+(i.approx?"~":"")+fdy(i.date)+")":"")).join(" · ")||"nessuna")}.${nod.length?" Senza data, escluse dal grafico: "+esc(nod.join(", "))+".":""}${apx?" ~ = data stimata (nel foglio manca la data: uso il mese nel nome del foglio, l'ordine dei fogli e le date del file).":""} Carico massimo programmato in ogni scheda, non l'eseguito.</p><button class="btn sm ghost" type="button" data-act="history">Ricarica lo storico</button>`;
  }
  return h+`</section>`;
}
const KIND={nota:"Nota",whatsapp:"WhatsApp",segnale:"Segnale",ai:"Analisi AI",file:"File"};
function tabNote(a){
  const N=S.notes.filter(n=>n.athleteId===a.id&&n.kind!=="file");
  const wk=a.wk&&!a.wk.future?a.wk.week:"";
  let h=`<form class="form" id="noteform" autocomplete="off"><textarea id="note-text" placeholder="Scrivi una nota o incolla il feedback ricevuto su WhatsApp" aria-label="Testo della nota">${esc(S.drafts[a.id]||"")}</textarea>
    <div class="f-row"><select id="note-kind" aria-label="Tipo"><option value="nota">Nota coach</option><option value="whatsapp">Feedback WhatsApp</option></select><label for="note-week">Settimana</label><input class="inp" id="note-week" type="number" min="1" max="52" value="${wk}"><button class="btn pri" type="submit">Salva nota</button></div></form>`;
  if(S.notesState==="loading"&&!S.notes.length)return h+`<p class="loading">Carico le note…</p>`;
  if(S.notesState==="error")h+=`<div class="notice err">Non riesco a leggere il foglio delle note: ${esc(errText(S.notesErr,"Google Sheets"))}</div>`;
  if(!N.length)return h+`<div class="empty">Ancora nessuna nota per ${esc(a.name)}. Note, feedback WhatsApp e segnali finiscono qui e nel foglio <a href="${NOTES_URL}" target="_blank" rel="noopener">SERKIS APP — Note</a>.</div>`;
  return h+N.map(n=>{const sig=n.kind==="segnale"?`<span class="dot ${n.signal==="auto"?"":n.signal}"></span>${n.signal==="auto"?"Tornato automatico":LV[n.signal]||""}`:"";
    const d=anyDate(n.createdAt);const t=new Date(n.createdAt);
    return`<div class="note"><div class="note-h"><span class="pill ${n.kind==="whatsapp"?"ok":n.kind==="ai"?"ink":""}">${KIND[n.kind]||esc(n.kind)}</span>${n.week?`<span class="mono">S${n.week}</span>`:""}<span class="mono">${d?fdy(d):""}${isNaN(t)?"":" "+p2(t.getHours())+":"+p2(t.getMinutes())}</span>${sig}<button class="note-del ${S.delArm===n.id?"arm":""}" type="button" data-del="${esc(n.id)}">${S.delArm===n.id?"Conferma eliminazione":"Elimina"}</button></div>${n.text&&n.kind!=="segnale"?`<div class="note-t">${esc(n.text)}</div>`:""}</div>`}).join("");
}
const FK={scheda:"Scheda",test:"Test",vf:"Valutazione"};
function tabFile(a){
  const f=S.files[a.id];
  let h=`<form class="form" id="linkform" autocomplete="off"><div class="f-row" style="flex-wrap:wrap"><input class="inp" id="link-url" style="flex:1;min-width:220px" placeholder="Incolla il link di un Google Sheets" aria-label="Link del file"><select id="link-kind" aria-label="Tipo di file"><option value="test">Test</option><option value="scheda">Scheda</option><option value="vf">Valutazione</option></select><button class="btn" type="submit">Collega</button></div><span class="hint">Per i file che non hanno "${esc(surname(a.name))}" nel titolo.</span></form>`;
  if(!f||f.status==="loading")return h+`<p class="loading">Cerco i file su Drive…</p>`;
  if(f.status==="error")return h+errBox(f.err,"Google Drive","reload-files");
  if(!f.list.length)return h+`<div class="empty">Nessun file su Drive con "${esc(surname(a.name))}" nel titolo.</div>`;
  return h+["scheda","test","vf"].map(k=>{const L=f.list.filter(x=>x.kind===k);if(!L.length)return"";
    return`<section class="sec"><div class="sec-h"><h3>${FK[k]==="Scheda"?"Schede":FK[k]==="Test"?"Test":"Valutazioni"}</h3><small>${L.length}</small></div><div class="files">${L.map(x=>{const d=anyDate(x.updated);
      return`<div class="file"><div style="min-width:0"><b>${esc(x.title)}</b><span>${x.current?"attuale · ":""}${x.linked?"collegato a mano · ":""}modificato ${d?fdy(d):"—"}</span></div><div class="acts">${k==="scheda"&&!x.current?`<button class="btn sm" type="button" data-alt="${esc(x.id)}" data-title="${esc(x.title)}">Vedi qui</button>`:""}<a class="btn sm ghost" href="${esc(x.url)}" target="_blank" rel="noopener">Apri ↗</a></div></div>`}).join("")}</div></section>`}).join("");
}
function tabNotion(a){
  const b=S.bodies[a.id];
  if(!b||b.status==="loading")return`<p class="loading">Leggo la pagina Notion…</p>`;
  if(b.status==="error")return errBox(b.err,"Notion","reload-page");
  if(!b.text)return`<div class="empty">La pagina Notion di ${esc(a.name)} è vuota.</div>`;
  const html=esc(b.text).split("\n").map(l=>/^#{1,4}\s/.test(l)?`<strong>${l.replace(/^#{1,4}\s*/,"")}</strong>`:l).join("\n");
  return`<div class="prose">${html}</div><p class="foot">Testo della pagina Notion: test, note e anagrafica. Per modificarlo <a href="${esc(a.notionUrl)}" target="_blank" rel="noopener">apri Notion ↗</a>.</p>`;
}
function aiPrompt(a){
  const L=[],sh=shOf(a);
  L.push("Atleta: "+a.name+" · sede: "+SEDE[a.sede]+" · stato: "+a.status);
  if(a.wk)L.push("Settimana attuale: "+a.wk.week+(a.dur?" di "+a.dur:"")+" · inizio "+fdy(a.startD));
  if(sh&&sh.status==="ok"){L.push("","SCHEDA ATTUALE:");sh.P.sections.forEach(s=>{L.push("["+s.title+"]");s.items.filter(it=>!it.empty).forEach(it=>L.push("- "+s.cols.map(c=>c.label+": "+String(it.cells[c.c]||"—").replace(/\n/g," / ")).join(" | ")))})}
  const N=S.notes.filter(n=>n.athleteId===a.id&&n.kind!=="ai"&&n.kind!=="file").slice(0,15);
  if(N.length){L.push("","NOTE DEL COACH E FEEDBACK WHATSAPP (più recenti prima):");N.forEach(n=>L.push("- "+String(n.createdAt).slice(0,10)+(n.week?" S"+n.week:"")+" ["+(KIND[n.kind]||n.kind)+"] "+(n.kind==="segnale"?(LV[n.signal]||"automatico"):n.text)))}
  const b=S.bodies[a.id];if(b&&b.status==="ok"&&b.text)L.push("","PAGINA NOTION (test e note):",b.text.slice(0,3500));
  return`Sei l'assistente del coach Serkis (calisthenics, forza, preparazione atletica). Leggi i dati di un suo atleta e scrivi una lettura breve dell'andamento.
Regole: usa solo i dati qui sotto; distingui ciò che è scritto da ciò che deduci; nessuna diagnosi medica, se compare dolore suggerisci di approfondire con l'atleta; feedback reale, aderenza, recupero e contesto contano più della progressione teorica; stallo = oltre tre settimane senza progresso nello stesso esercizio; i dati mancanti non sono zero; le proposte sono idee che il coach deve validare.
Rispondi in italiano, massimo 170 parole, testo semplice senza markdown. Usa queste intestazioni, ognuna su una riga a sé:
ANDAMENTO: VERDE, GIALLO o ROSSO e il motivo in una frase
COSA VA BENE
DA TENERE D'OCCHIO
DA CHIEDERE ALL'ATLETA
IDEE PER LA PROSSIMA SCHEDA (DA VALIDARE)

DATI:
${L.join("\n")}`;
}
function tabAI(a){
  const r=S.ai[a.id]||{status:"idle"};
  let h=`<p class="hint" style="margin-top:0">Claude legge scheda, feedback, note e pagina Notion di ${esc(a.name)} e propone una lettura dell'andamento. Spunti da validare, non decisioni.</p>
    <button class="btn pri" type="button" data-act="ai" ${r.status==="running"?"disabled":""}>${r.status==="running"?"Analisi in corso…":r.text?"Rifai l'analisi":"Analizza andamento"}</button>`;
  if(r.text)h+=`<div class="prose" style="margin-top:14px">${esc(r.text).split("\n").map(l=>/^(ANDAMENTO|COSA VA BENE|DA TENERE|DA CHIEDERE|IDEE PER)/.test(l.trim())?`<strong>${l}</strong>`:l).join("\n")}</div>`;
  if(r.status==="error")h+=`<p class="err-t">${esc(r.msg)}</p>`;
  if(r.status==="done"&&r.text&&!r.saved)h+=`<button class="btn" type="button" data-act="ai-save" style="margin-top:10px">Salva come nota</button>`;
  if(r.saved)h+=`<p class="hint">Salvata nelle note.</p>`;
  return h;
}

/* ---- nuovo ---- */
const NK=[["scheda","Scheda"],["test-online","Test online"],["test-presenza","Test in presenza"],["vf","Valutazione VF"],["cliente","Solo cliente"]];
function viewNuovo(){
  if(!S.nuovo)initNuovo();
  const n=S.nuovo,act=S.athletes.filter(a=>a.active).sort((x,y)=>x.name.localeCompare(y.name,"it"));
  ensureTemplates();
  let h=`<div class="page-h"><span class="eyebrow">Dai tuoi template su Drive</span><h1 class="disp">Nuovo</h1></div>`;
  if(S.created&&S.created.kind==="cliente"){const c=S.created;
    return h+`<div class="result" role="status"><strong>Cliente creato: ${esc(c.title)}</strong><span class="hint" style="color:var(--ink-2)">La riga è in Notion con i campi che hai scelto.</span><div class="actions"><button class="btn pri" type="button" data-act="nc-scheda">Crea la sua scheda</button>${c.url?`<a class="btn" href="${esc(c.url)}" target="_blank" rel="noopener">${ICON.ext}Apri in Notion</a>`:""}<button class="btn ghost" type="button" data-act="new-again">Crea un altro</button></div></div>`;
  }
  if(S.created&&S.created.same){const c=S.created,a=byId(c.aid)||{name:c.name||""};
    return h+`<div class="result" role="status"><strong>Foglio «${esc(c.title)}» aggiunto in ${esc(c.fileTitle)}</strong><span class="hint" style="color:var(--ink-2)">${c.kind==="scheda"?"È in bozza: "+esc(a.name.split(" ")[0])+" non la vede finché non premi «Mostra al cliente» nella pagina atleta. Il link in Notion resta lo stesso.":"Il test è nel file che ha già. Quando hai scritto le prove, dalla tab Test premi «Manda al cliente»."}</span><div class="actions"><button class="btn pri" type="button" data-act="open-created">Vai all'atleta</button><a class="btn" href="${esc(c.url)}" target="_blank" rel="noopener">${ICON.ext}Apri il foglio</a><button class="btn ghost" type="button" data-act="new-again">Crea un altro</button></div></div>`;
  }
  if(S.created){const c=S.created,a=byId(c.aid)||{name:c.name||""};
    const nt=c.notion&&c.notion.ok?(c.isNew?"Cliente creato in Notion con la scheda collegata.":"Notion aggiornato: è la scheda attuale di "+esc(a?a.name:"")+"."):c.notion&&c.notion.error?"Notion non aggiornato: "+esc(c.notion.error):"";
    h+=`<div class="result" role="status"><strong>Creato: ${esc(c.title)}</strong>${nt?`<span class="hint" style="color:var(--ink-2)">${nt}</span>`:""}<div class="actions"><button class="btn pri" type="button" data-act="open-created">Compila nell'app</button><a class="btn" href="${esc(c.url)}" target="_blank" rel="noopener">${ICON.ext}Apri in Google Sheets</a><button class="btn ghost" type="button" data-act="new-again">Crea un altro</button></div>${c.kind==="test"&&S.adapter.caps.client&&S.adapter.clientTest?`<span class="hint">Quando hai scritto le prove, dalla tab Test dell'atleta premi "Manda al cliente": lo compila dal suo link.</span>`:""}</div>`;
    return h;
  }
  const canNew=!!(S.adapter.caps.notionWrite&&S.adapter.athleteNew);
  const kinds=NK.filter(k=>k[0]!=="cliente"||canNew);
  if(n.kind==="cliente"){
    if(!n.nc)ncStart(n);
    h+=`<form class="fgrid" id="newform" autocomplete="off">
    <div class="fld"><span>Cosa crei</span><div class="seg">${kinds.map(([k,l])=>`<button class="chip" type="button" data-nk="${k}" aria-pressed="${n.kind===k}">${l}</button>`).join("")}</div></div>
    ${ncPanel(n)}
    <div class="ed-row"><button class="btn red" type="submit" ${S.creating||!S.nSchema?"disabled":""}>${S.creating?"Creo il cliente…":"Crea cliente"}</button>${S.createErr?`<span class="err-t">${esc(S.createErr)}</span>`:""}</div>
  </form>`;
    return h;
  }
  const tpls=(S.templates||[]).filter(t=>t.kind===n.kind),def=pickTpl(tpls);
  const isNew=n.aid==="__new";if(isNew&&!n.nc)ncStart(n);
  const a=isNew?null:byId(n.aid),title=n.titleEdited?n.title:defaultTitle(n);
  const notionOk=S.adapter.caps.notionWrite&&(n.kind==="scheda"||n.kind==="vf");
  if(a&&/^test/.test(n.kind)&&!S.files[a.id])ensureFiles(a);
  if(a&&n.kind==="scheda"&&a.src==="coach"&&a.sheetId)ensureFtabs(a);
  const tg=a&&(n.kind==="scheda"||/^test/.test(n.kind))&&S.adapter.fileTabs?nuovoTarget(n):null,same=!!tg&&n.where!=="new";
  const whereH=tg?`<div class="fld"><span>Dove la creo</span><div class="wopts">
      <button type="button" class="wopt" data-nwhere="same" aria-pressed="${same}"><b>Nuovo foglio nel file che ha già</b><small>${esc(tg.title)} · stesso link in Notion${n.kind==="scheda"?" · resta in bozza finché non la mostri al cliente":""}</small></button>
      <button type="button" class="wopt" data-nwhere="new" aria-pressed="${!same}"><b>File nuovo</b><small>Copia del template in un file a parte</small></button></div></div>`:"";
  h+=`<form class="fgrid" id="newform" autocomplete="off">
    <div class="fld"><span>Cosa crei</span><div class="seg">${kinds.map(([k,l])=>`<button class="chip" type="button" data-nk="${k}" aria-pressed="${n.kind===k}">${l}</button>`).join("")}</div></div>
    <label class="fld"><span>Atleta</span><select id="nf-aid"><option value="">Scegli l'atleta</option>${canNew?`<option value="__new" ${isNew?"selected":""}>＋ Nuovo cliente…</option>`:""}${act.map(x=>`<option value="${x.id}" ${x.id===n.aid?"selected":""}>${esc(x.name)} · ${SEDE[x.sede]}</option>`).join("")}</select></label>
    ${isNew?ncPanel(n):""}
    <label class="fld"><span>Template</span>${S.tplLoading?`<span class="loading">Cerco i template su Drive…</span>`:S.tplErr?`<span class="err-t">${esc(errText(S.tplErr,"Google Drive"))}</span>`:tpls.length?`<select id="nf-tpl">${tpls.map(t=>`<option value="${t.id}" ${(n.tpl?n.tpl===t.id:def&&def.id===t.id)?"selected":""}>${esc(tplLabel(t))}</option>`).join("")}</select>`:`<span class="err-t">Nessun template di questo tipo su Drive.</span>`}</label>
    <label class="fld"><span>${n.kind==="scheda"?"Inizio scheda":"Data"}</span><input class="inp" id="nf-date" type="date" value="${n.date}"></label>
    ${n.kind==="scheda"?`<label class="fld"><span>Settimane</span><select id="nf-weeks">${[4,5,6,8].map(w=>`<option ${+n.weeks===w?"selected":""}>${w}</option>`).join("")}</select></label>`:""}
    ${whereH}
    ${same?`<label class="fld"><span>Nome del foglio</span><input class="inp" id="nf-tab" value="${esc(n.tabEdited?n.tab:defaultTab(n))}"></label>`:`<label class="fld"><span>Nome del file</span><input class="inp" id="nf-title" value="${esc(title)}"></label>`}
    ${same?"":notionOk&&isNew?`<p class="hint">La ${n.kind==="vf"?"valutazione":"scheda"} viene collegata in Notion al nuovo cliente${n.kind==="scheda"&&n.nc.db==="coach"?", con data inizio e durata":""}.</p>`:notionOk?`<label class="check"><input type="checkbox" id="nf-notion" ${n.notion?"checked":""}><span>Imposta in Notion come ${n.kind==="vf"?"valutazione":"scheda attuale"}${a?" di "+esc(a.name):""}${n.kind==="scheda"&&a?(a.src==="coach"?": link, data inizio e durata. Il link della scheda precedente resta nel campo.":": link e inizio programma."):"."}</span></label>`:n.kind==="scheda"||n.kind==="vf"?`<p class="hint">Il collegamento in Notion lo fa l'app installata; qui il file viene solo creato.</p>`:""}
    <div class="ed-row"><button class="btn red" type="submit" ${!(a||isNew)||!tpls.length||S.creating||(isNew&&!S.nSchema)?"disabled":""}>${S.creating?(S.creatingStep||"Creo il file…"):isNew?"Crea cliente e "+(n.kind==="scheda"?"scheda":"file"):"Crea"}</button>${S.createErr?`<span class="err-t">${esc(S.createErr)}</span>`:""}</div>
    <p class="hint">${same?"Copia il template come primo foglio del file e compila nome"+(n.kind==="scheda"?" e periodo.":" e data."):"Copia il template nella stessa cartella e compila nome"+(n.kind==="scheda"?" e periodo":" e data")+". Poi lo compili da qui, riga per riga."}</p>
  </form>`;
  return h;
}

/* ---- impostazioni ---- */
function linkCode(){return S.cfg?"SERKIS1."+btoa(unescape(encodeURIComponent(JSON.stringify({u:S.cfg.url,k:S.cfg.key})))).replace(/=+$/,""):""}
function viewImpostazioni(){
  const th=store.get("theme","light");
  let h=`<div class="page-h"><span class="eyebrow">Serkistraining Coach ${VERSION}</span><h1 class="disp">Impostazioni</h1></div><div class="fgrid">`;
  h+=`<section class="sec"><div class="sec-h"><h3>Aspetto</h3></div><div class="themes">${[["light","Chiaro"],["dark","Scuro leggibile"],["auto","Come il telefono"]].map(([k,l])=>`<button class="chip" type="button" data-themeset="${k}" aria-pressed="${th===k}">${l}</button>`).join("")}</div><p class="hint" style="margin-top:8px">"Come il telefono" passa da solo al tema scuro quando il telefono è in modalità scura.</p></section>`;
  if(S.mode==="app"){
    let host="";try{host=new URL(S.cfg.url).host}catch(e){}
    h+=`<section class="sec"><div class="sec-h"><h3>Collegamento</h3></div><dl class="kv"><dt>Backend</dt><dd class="mono">${esc(host)} · Google Apps Script</dd><dt>Stato</dt><dd>${S.load.state==="error"?`<span class="err-t">${esc(errText(S.load.err))}</span>`:"Collegato"}</dd></dl></section>
    <section class="sec"><div class="sec-h"><h3>Collega un altro dispositivo</h3></div><p class="hint">Copia il codice, mandalo a te stesso e incollalo al primo avvio dell'app sull'altro dispositivo. Contiene la chiave: non condividerlo.</p><div class="ed-row" style="margin-top:8px"><button class="btn" type="button" data-act="copy-code">${ICON.copy}Copia codice di collegamento</button></div></section>
    <section class="sec"><div class="sec-h"><h3>Installa l'icona</h3></div><ul class="steps"><li><b>iPhone</b>: apri questa pagina in Safari → Condividi → Aggiungi alla schermata Home.</li><li><b>Android</b>: Chrome → menu ⋮ → Installa app.</li><li><b>PC</b>: Chrome o Edge → icona Installa nella barra dell'indirizzo, oppure menu → Installa Serkis Coach.</li></ul></section>
    <section class="sec"><div class="sec-h"><h3>Analisi AI</h3></div><p class="hint">L'analisi con Claude resta nel <a href="${CRUSCOTTO_URL}" target="_blank" rel="noopener">cruscotto su claude.ai ↗</a>, che legge gli stessi dati e le stesse note. Da un atleta puoi anche copiare i dati pronti da incollare in Claude.</p></section>`;
  }else{
    h+=`<section class="sec"><div class="sec-h"><h3>Collegamento</h3></div><p class="hint">Questa è la versione su claude.ai: legge Notion, Google Sheets e Drive con i tuoi connettori. L'app installabile con il logo usa gli stessi dati e le stesse note.</p></section>`;
  }
  h+=`<section class="sec"><div class="sec-h"><h3>Dati</h3></div><dl class="kv"><dt>Atleti</dt><dd>Notion · Coaching e Valutazione funzionale</dd><dt>Schede e test</dt><dd>Google Sheets su Drive</dd><dt>Note e segnali</dt><dd><a href="${NOTES_URL}" target="_blank" rel="noopener">SERKIS APP — Note ↗</a></dd></dl><div class="ed-row" style="margin-top:10px"><button class="btn" type="button" data-act="reload">Aggiorna tutti i dati</button></div></section>`;
  if(S.mode==="app")h+=`<section class="sec"><div class="sec-h"><h3>Questo dispositivo</h3></div><button class="btn ghost" type="button" data-act="unlink">${S.unlinkArm?"Conferma: scollega":"Scollega questo dispositivo"}</button></section>`;
  return h+`</div>`;
}
const LOGO_V=`%%LOGO_VERTICALE%%`;
function viewSetup(){
  return`<div class="setup"><span class="setup-logo">${LOGO_V}</span>
    <div><span class="eyebrow">Primo avvio</span><h1 class="disp" style="font-size:56px">Collega Serkis Coach</h1></div>
    <p class="hint" style="font-size:14px">Incolla la chiave che trovi nel registro di Apps Script, alla riga "CHIAVE APP". Su un altro dispositivo puoi incollare invece il codice di collegamento copiato dalle Impostazioni dell'app.</p>
    <form class="fgrid" id="setupform" autocomplete="off">
      <label class="fld"><span>Chiave</span><input class="inp" id="su-key" autocapitalize="off" spellcheck="false" placeholder="incolla la CHIAVE APP"></label>
      <p class="hint">oppure</p>
      <label class="fld"><span>Codice di collegamento</span><textarea class="inp" id="su-code" placeholder="SERKIS1.…"></textarea></label>
      <label class="fld"><span>Indirizzo backend</span><input class="inp" id="su-url" value="${esc(DEFAULT_BACKEND)}"></label>
      <div class="ed-row"><button class="btn red" type="submit" ${S.setupBusy?"disabled":""}>${S.setupBusy?"Provo il collegamento…":"Collega"}</button>${S.setupErr?`<span class="err-t">${esc(S.setupErr)}</span>`:""}</div>
    </form></div>`;
}

/* ================= routing ================= */
function route(silent){
  const h=decodeURIComponent(location.hash.slice(1));
  const prevSel=S.sel;
  if(h.startsWith("a-")){const a=S.athletes.find(x=>x.slug===h.slice(2));S.view="atleta";S.sel=a?a.id:(S.athletes.length?null:S.sel);
    if(a&&prevSel!==a.id){S.edit=null;S.delArm=null;S.tab=S.jumpTab||"panoramica";S.jumpTab=null;S.clientOpen=false;S.menu=false;S.moreOpen=false;S.stOpen=false;S.stEd=null;S.mxSide="fb";if(a.sheetId&&!S.sheets[a.id])loadOneSheet(a,false);if(!silent)window.scrollTo(0,0)}}
  else if(["oggi","atleti","nuovo","impostazioni","feedback","calendario"].includes(h)){if(h!=="nuovo"&&h!=="impostazioni"&&h!=="atleta")S.prev=h;S.view=h;if(h==="atleti")S.sel=null}
  else S.view="oggi";
  if(!silent)render();
}
function go(r){if(location.hash.slice(1)===r)route(false);else{S.nav=(S.nav||0)+1;location.hash=r}}
window.addEventListener("hashchange",()=>{route(false);window.scrollTo(0,0)});

/* ================= eventi ================= */
document.addEventListener("click",async ev=>{
  if(S.menu&&ev.target.closest("#sheet")){S.menu=false;setTimeout(renderSheet,0);if(ev.target.id==="sheet")return}
  const t=ev.target.closest("button,[data-id]");if(!t)return;
  const a=byId(S.sel);
  if(t.dataset.id){const x=byId(t.dataset.id);if(x){if(S.view!=="atleta")S.prev=["oggi","feedback","calendario"].includes(S.view)?S.view:"atleti";if(t.dataset.jtab){S.tab=t.dataset.jtab;S.jumpTab=t.dataset.jtab}if(S.view==="atleta"&&S.sel===x.id){render();return}go("a-"+x.slug)}return}
  if(t.dataset.go){if(t.dataset.go==="nuovo"){initNuovo("scheda",S.view==="atleta"&&a?a.id:"")}go(t.dataset.go);return}
  if(t.dataset.focus){S.filter.focus=t.dataset.focus;go("atleti");render();return}
  if(t.dataset.fbf){S.fbf=t.dataset.fbf;render();return}
  if(t.dataset.otab){S.oggiTab=t.dataset.otab;store.set("oggiTab",S.oggiTab);render();anim(".oggi2","fade");return}
  if(t.dataset.ofbf){S.oggiFbf=t.dataset.ofbf;render();return}
  if(t.dataset.oown){S.oggiOwn=t.dataset.oown;store.set("oggiOwn",S.oggiOwn);render();return}
  if(t.dataset.nwhere&&S.nuovo){S.nuovo.where=t.dataset.nwhere;render();return}
  if(t.dataset.fgsel){S.fgSel=S.fgSel===t.dataset.fgsel&&narrow()?"-":t.dataset.fgsel;render();return}
  if(t.dataset.fgseen||t.dataset.fgsnooze||t.dataset.fgback!=null){const id=t.dataset.fgseen||t.dataset.fgsnooze||t.dataset.fgback,G=fbRows();
    if(t.dataset.fgback){const x=byId(id),n=x&&seenNotes(x)[0];if(n){unseen([{n,old:[]}]);toast(x.name+": rimesso da vedere")}return}
    const L=G.see.concat(G.ok),k=L.findIndex(r=>r.a.id===id);if(k<0)return;if(S.view==="feedback"){const M=G[S.fgF||"see"],q=M.findIndex(r=>r.a.id===id);S.fgSel=(M[q+1]||M[q-1]||{a:{}}).a.id||null}else if(S.fgSel===id)S.fgSel=null;
    markSeen([L[k]],t.dataset.fgsnooze?"domani":"");return}
  if(t.dataset.fgf){S.fgF=t.dataset.fgf;S.fgSel=null;render();return}
  if(t.dataset.fbv){S.fbV=t.dataset.fbv;render();return}
  if(t.dataset.fwm){S.fwM=t.dataset.fwm;render();return}
  if(t.dataset.fwsel){S.fwSel={id:t.dataset.fwsel,i:+t.dataset.i};render();return}
  if(t.dataset.mxm){S.mxM=t.dataset.mxm;render();return}
  if(t.dataset.mxside){S.mxSide=t.dataset.mxside;render();return}
  if(t.dataset.mx&&a){const [di,i,n]=t.dataset.mx.split(",").map(Number),sh=curSheet(a).sh;S.mxSel={vk:a.id+sh.id+sh.tab,di,i,n};S.mxSide="fb";render();if(narrow()){const e=$("#mxside");if(e)e.scrollIntoView({block:"nearest",behavior:calm()?"auto":"smooth"})}return}
  if(t.dataset.plview!=null&&a){const P=planOf(a),y=[P.cur].concat(P.next).find(z=>z.gid===t.dataset.plview&&z.sheetId===t.dataset.sid);if(!y)return;const sh=shOf(a);
    if(y===P.cur&&sh&&sh.status==="ok"&&sh.id===y.sheetId&&sh.tab===y.name)delete S.alt[a.id];else S.alt[a.id]={id:y.sheetId,gid:y.gid,title:y.name,plan:true};S.mxSel=null;S.edit=null;render();return}
  if(t.dataset.pl&&a){const P=planOf(a),y=[P.cur].concat(P.next).find(z=>z&&z.gid===(t.dataset.gid||""));if(!y)return;planEdit(a,y);const e=S.stEd,k=t.dataset.pl;
    if(k==="w-")e.weeks=Math.max(1,e.weeks-1);if(k==="w+")e.weeks=Math.min(16,e.weeks+1);if(k==="d-")e.start=addDays(e.start,-7);if(k==="d+")e.start=addDays(e.start,7);
    if(y.st&&+e.start===+y.st&&e.weeks===y.weeks)S.stEd=null;render();return}
  if(t.dataset.plvis!=null&&a){const P=planOf(a),y=[P.cur].concat(P.next).find(z=>z&&z.gid===t.dataset.plvis);if(!y)return;const on=t.dataset.on!=="1";S.bzBusy=true;render();
    try{await S.adapter.draftSet({sheetId:y.sheetId,gid:y.gid,athleteId:a.id,athleteName:a.name,publish:on});
      toast(on?"L'atleta la vede già adesso":"Nascosta all'atleta");await ensureFtabs(a,true);await loadClients();loadAll(true)}
    catch(e){toast(/Bozza non trovata/.test(e&&e.message||"")?"Per questa scheda serve l'aggiornamento del backend":"Non riesco a salvare: "+errText(e))}S.bzBusy=false;render();return}
  if((t.dataset.gown||t.dataset.glink)&&a){const o=t.dataset.gown?{own:t.dataset.gown}:{linkBy:t.dataset.glink};S.gestBusy=a.id;S.gest[a.id]=Object.assign({athleteId:a.id,own:"solo",linkBy:"",split:""},S.gest[a.id]||{},o);render();
    try{const r=await S.adapter.gestSet(a,o);if(r&&r.gest)S.gest[a.id]=r.gest}catch(e){toast("Non riesco a salvare: "+errText(e))}S.gestBusy=null;render();return}
  if(t.dataset.bz&&a){const F=S.ftabs[a.id];if(!F||!F.tabs)return;const tb=F.tabs.find(x=>x.gid===t.dataset.gid);if(!tb||!tb.draft)return;const d=tb.draft,k=t.dataset.bz;
    const o={sheetId:F.id,gid:tb.gid};if(k==="mine")o.mine=!d.mine;if(k==="simo")o.simo=!d.simo;if(k==="pub")o.publish=true;if(k==="unpub")o.publish=false;
    S.bzBusy=true;render();
    try{const r=await S.adapter.draftSet(o);if(r&&r.draft){tb.draft=r.draft;S.bozze=(S.bozze||[]).filter(x=>!(x.sheetId===r.draft.sheetId&&String(x.gid)===String(r.draft.gid))).concat([r.draft])}
      if(k==="pub"||k==="unpub"){toast(k==="pub"?"Visibile al cliente"+(r&&r.notion&&r.notion.error?" · Notion non aggiornato: "+r.notion.error:""):"Nascosta di nuovo al cliente");loadAll(true)}}
    catch(e){toast("Non riesco a salvare: "+errText(e))}S.bzBusy=false;render();return}
  if(t.dataset.themeset){store.set("theme",t.dataset.themeset);applyTheme(t.dataset.themeset);render();return}
  if(t.dataset.sede){S.filter.sede=t.dataset.sede;savePrefs();render();return}
  if(t.dataset.new){initNuovo(t.dataset.new,t.dataset.aid||"");if(t.dataset.ndate&&S.nuovo.kind==="scheda")S.nuovo.date=t.dataset.ndate;go("nuovo");return}
  if(t.dataset.ncdb&&S.nuovo&&S.nuovo.nc){const nm=S.nuovo.nc.name;ncStart(S.nuovo,t.dataset.ncdb);S.nuovo.nc.name=nm;render();return}
  if(t.dataset.ncopt&&S.nuovo&&S.nuovo.nc){const nc=S.nuovo.nc,f=t.dataset.ncopt,v=t.dataset.v,L=(S.nSchema&&S.nSchema[nc.db])||[],ty=(L.find(x=>x.name===f)||{}).type;nc.touched[f]=1;
    if(ty==="multi_select"){const cur=[].concat(nc.props[f]||[]);nc.props[f]=cur.includes(v)?cur.filter(x=>x!==v):cur.concat(v)}else nc.props[f]=nc.props[f]===v?"":v;render();return}
  if(t.dataset.nk){const wasNc=S.nuovo.nc;S.nuovo.kind=t.dataset.nk;S.nuovo.tpl="";S.nuovo.titleEdited=false;S.nuovo.notion=notionDefault(byId(S.nuovo.aid),t.dataset.nk);S.nuovo.date=iso(t.dataset.nk==="scheda"?nextMonday():today());
    if(t.dataset.nk==="cliente"||S.nuovo.aid==="__new"){const nm=wasNc?wasNc.name:"",db=wasNc?wasNc.db:null;ncStart(S.nuovo,t.dataset.nk==="vf"?"vf":db);S.nuovo.nc.name=nm;if(wasNc){Object.assign(S.nuovo.nc.props,wasNc.props);S.nuovo.nc.touched=wasNc.touched}}
    render();return}
  if(t.dataset.tab&&a){S.tab=t.dataset.tab;S.edit=null;savePrefs();render();anim("#tabbody","fade");return}
  if(t.dataset.sess&&a){S.sessSel[a.id]=t.dataset.sess;S.edit=null;render();return}
  if(t.dataset.edit){startEdit(+t.dataset.edit,t.dataset.sheet);return}
  if(t.dataset.slot){startEdit(+t.dataset.slot,t.dataset.sheet);return}
  if(t.dataset.alt&&a){S.alt[a.id]={id:t.dataset.alt,title:t.dataset.title};S.tab="scheda";S.edit=null;render();return}
  if(t.dataset.sig&&a){t.disabled=true;await addNote(a,{kind:"segnale",signal:t.dataset.sig,text:t.dataset.sig==="auto"?"":"Segnale impostato da te: "+LV[t.dataset.sig],week:a.wk&&!a.wk.future?a.wk.week:null});return}
  if(t.dataset.del){if(S.delArm!==t.dataset.del){S.delArm=t.dataset.del;render();return}const id=S.delArm;S.delArm=null;delNote(id);return}
  if(t.dataset.fbday!=null){S.fbView.day=+t.dataset.fbday;render();anim(".fb-list,.fb-ex-list","fade");return}
  if(t.dataset.fbmode){S.fbView.mode=t.dataset.fbmode;render();anim(".fb-list,.fb-ex-list","fade");return}
  if(t.dataset.fbweek){S.fbView.week=+t.dataset.fbweek;render();anim(".fb-list","fade");return}
  if(t.dataset.clg&&a){const c=S.clients[a.id];if(!c)return;S.clientBusy=true;render();
    try{await S.adapter.clientSet(c.token,{gender:t.dataset.clg});c.gender=t.dataset.clg}catch(e){toast("Non riesco a salvare: "+errText(e))}
    S.clientBusy=false;render();return}
  if(t.dataset.clset&&a){const c=S.clients[a.id];if(!c)return;S.clientBusy=true;render();
    try{const n=await S.adapter.clientSet(c.token,{[t.dataset.clset]:!c[t.dataset.clset]});S.clients[a.id]=Object.assign(c,n)}catch(e){toast("Non riesco a salvare: "+errText(e))}
    S.clientBusy=false;render();return}
  if(t.dataset.dec){const x=byId(t.dataset.aid);if(!x)return;const d=t.dataset.dec;
    await setAthlete(x,{status:d==="test"?"Mandare test/testare":d==="nuova"?"Da fare":"In corso"},x.name+(d==="test"?": in «Mandare i test»":d==="nuova"?": in «Mandare la scheda»":": di nuovo da decidere"));return}
  if(t.dataset.stset&&a){S.stOpen=false;if(t.dataset.stset!==a.status)await setAthlete(a,{status:t.dataset.stset},"Stato: "+t.dataset.stset);else render();return}
  const act=t.dataset.act;if(!act)return;
  if(act==="stato"&&a){S.moreOpen=false;S.stOpen=!S.stOpen;render();return}
  if(act==="cols"){const off=document.body.classList.toggle("cols-off");store.set("colsOff",off);render();return}
  if(act==="pl-ok"&&a){savePlan(a);return}
  if(act==="seen-undo"){$("#toast").hidden=true;if(S.seenUndo)unseen(S.seenUndo);return}
  if(act==="ok-seen"){const L=fbRows().ok;if(L.length)markSeen(L);return}
  if(act==="more"){S.moreOpen=!S.moreOpen;render();return}
  if(act==="sted-no"){S.stEd=null;render();return}
  if(act==="ftabs-reload"&&a){ensureFtabs(a,true);return}
  if(act==="test-done"&&a){S.busySet=a.id;render();try{const r=await S.adapter.athleteSet(a,{testDone:true,status:"Da fare"});if(r&&r.client)S.clients[a.id]=Object.assign(S.clients[a.id]||{},r.client);else S.clients[a.id]=Object.assign(S.clients[a.id]||{},{testDone:new Date().toISOString()});a.status="Da fare";refreshA(a);toast("Test fatto · "+a.name.split(" ")[0]+" passa a «Da fare»")}catch(e){toast("Non riesco a salvare: "+errText(e))}S.busySet=null;render();return}
  if(act==="rail"){store.set("railMini",!store.get("railMini",true));applyRail();return}
  if(act==="menu"&&a){S.menu=true;renderSheet();return}
  if(act==="menu-close"){S.menu=false;renderSheet();return}
  if(act==="todo-all"){S.todoAll=true;render();return}
  if(act==="cal-prev"||act==="cal-next"||act==="cal-today"){const d=today(),m=S.calM||new Date(d.getFullYear(),d.getMonth(),1);S.calM=act==="cal-today"?null:new Date(m.getFullYear(),m.getMonth()+(act==="cal-next"?1:-1),1);render();anim(".cal","fade");return}
  if(act==="cal-past"){S.calPast=!S.calPast;render();return}
  if(act==="cal-est"){store.set("calEst",!store.get("calEst",true));render();return}
  if(act==="client"&&a){S.moreOpen=false;S.tab="panoramica";S.mxSide="man";S.clientOpen=!S.clientOpen;S.renewArm=false;if(S.clientOpen&&S.clientsState!=="ok")loadClients();render();if(S.clientOpen)anim(".cl-panel","drop");return}
  if(act==="client-create"&&a){S.clientBusy=true;render();try{S.clients[a.id]=await S.adapter.clientLink(a,true);pinClient(a)}catch(e){toast("Non riesco a creare il link: "+errText(e))}S.clientBusy=false;render();return}
  if((act==="test-send"||act==="test-off")&&a){const ses=curSession(a);if(!ses)return;S.clientBusy=true;render();
    try{S.clients[a.id]=await S.adapter.clientTest(a,ses.fileId,ses.tab,act==="test-off");toast(act==="test-off"?"Test tolto dal link":"Test pronto: mandalo su WhatsApp")}catch(e){toast("Non riesco: "+errText(e))}
    S.clientBusy=false;render();return}
  if(act==="test-copy"&&a){const c=S.clients[a.id];if(c)copyText(c.url+"&v=test","Link del test copiato");return}
  if(act==="client-copy"&&a){const c=S.clients[a.id];if(c)copyText(c.url,"Link copiato");return}
  if(act==="client-renew"&&a){if(!S.renewArm){S.renewArm=true;render();return}S.renewArm=false;const c=S.clients[a.id];S.clientBusy=true;render();
    try{const n=await S.adapter.clientSet(c.token,{renew:true});S.clients[a.id]=n;toast("Link nuovo creato: mandalo all'atleta")}catch(e){toast("Non riesco: "+errText(e))}S.clientBusy=false;render();return}
  if(act==="back"){if(S.nav>0){S.nav--;history.back()}else go(S.view==="atleta"?(S.prev||"atleti"):"oggi");return}
  if(act==="clear-focus"){S.filter.focus=null;render();return}
  if(act==="reload"){S.bodies={};S.files={};S.tests={};loadAll(true);return}
  if(act==="reload-sheet"&&a){if(S.alt[a.id]){S.alt[a.id].sh=null;ensureAlt(a)}else loadOneSheet(a,true);return}
  if(act==="reload-tests"&&a){ensureTests(a,true);return}
  if(act==="reload-files"&&a){ensureFiles(a,true);return}
  if(act==="reload-page"&&a){ensurePage(a,true);return}
  if(act==="run-view"&&a&&a.run){S.alt[a.id]={id:a.run.sheetId,gid:a.run.gid||null,title:a.run.title||"la scheda in corso",run:true};S.tab="feedback";S.edit=null;render();return}
  if(act==="alt-off"&&a){delete S.alt[a.id];S.edit=null;render();return}
  if(act==="edit-cancel"){S.edit=null;S.editErr=null;render();return}
  if(act==="history"&&a){loadHistory(a);return}
  if(act==="ai"&&a){runAI(a);return}
  if(act==="ai-save"&&a){const r=S.ai[a.id];if(!r||!r.text)return;if(await addNote(a,{kind:"ai",text:r.text,week:a.wk&&!a.wk.future?a.wk.week:null}))r.saved=true;render();return}
  if(act==="copy-ai"&&a){copyText(aiPrompt(a),"Dati copiati: incollali in Claude");return}
  if(act==="copy-code"){copyText(linkCode(),"Codice copiato");return}
  if(act==="unlink"){if(!S.unlinkArm){S.unlinkArm=true;render();return}store.del("cfg");store.del("cache");location.hash="";location.reload();return}
  if(act==="nc-scheda"){const c=S.created;initNuovo("scheda",c.aid);S.nuovo.notion=true;render();return}
  if(act==="new-again"){initNuovo(S.nuovo?S.nuovo.kind:"scheda",S.nuovo?S.nuovo.aid:"");render();return}
  if(act==="open-created"){const c=S.created;const x=byId(c.aid);if(!x)return;
    if(c.same){S.tab=c.kind==="scheda"?"panoramica":"test";if(c.kind!=="scheda")delete S.tests[x.id];S.prev="atleti";go("a-"+x.slug);return}
    if(c.kind==="scheda"&&x.sheetId!==c.id)S.alt[x.id]={id:c.id,title:c.title};
    S.tab=c.kind==="scheda"?"scheda":"test";if(c.kind!=="scheda"){delete S.tests[x.id];S.sessSel[x.id]=c.id+"|"}
    S.prev="atleti";go("a-"+x.slug);return}
});
document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&S.menu){S.menu=false;renderSheet()}});
document.addEventListener("input",ev=>{
  const t=ev.target;
  if(t.closest("#editor")&&t.dataset.col!=null&&S.edit){S.edit.vals[t.dataset.col]=t.value;return}
  if(t.id==="note-text"&&S.sel){S.drafts[S.sel]=t.value;return}
  if(t.id==="q"){S.filter.q=t.value;renderSide();return}
  if(t.id==="nf-title"){S.nuovo.title=t.value;S.nuovo.titleEdited=true;return}
  if(t.id==="nf-ncname"&&S.nuovo&&S.nuovo.nc){S.nuovo.nc.name=t.value;S.nuovo.nc.dupOk=false;const ti=$("#nf-title");if(ti&&!S.nuovo.titleEdited)ti.value=defaultTitle(S.nuovo);return}
  if(t.dataset&&t.dataset.ncp!=null&&S.nuovo&&S.nuovo.nc&&t.type!=="checkbox"){S.nuovo.nc.props[t.dataset.ncp]=t.value;S.nuovo.nc.touched[t.dataset.ncp]=1;return}
  if(t.id==="nf-date"){S.nuovo.date=t.value;return}
  if(t.id==="nf-tab"&&S.nuovo){S.nuovo.tab=t.value;S.nuovo.tabEdited=true;return}
});
document.addEventListener("change",ev=>{
  const t=ev.target;
  if(t.id==="stato"){S.filter.stato=t.value;savePrefs();render();return}
  if(t.id==="sort"){S.sort=t.value;savePrefs();render();return}
  if(t.dataset&&t.dataset.ncp!=null&&S.nuovo&&S.nuovo.nc){S.nuovo.nc.props[t.dataset.ncp]=t.type==="checkbox"?t.checked:t.value;S.nuovo.nc.touched[t.dataset.ncp]=1;return}
  if(t.id==="nf-aid"&&t.value==="__new"){S.nuovo.aid="__new";S.nuovo.titleEdited=false;if(!S.nuovo.nc)ncStart(S.nuovo);render();return}
  if(t.id==="nf-aid"){S.nuovo.aid=t.value;S.nuovo.nc=null;const a=byId(t.value);if(a&&a.dur)S.nuovo.weeks=a.dur;S.nuovo.titleEdited=false;S.nuovo.notion=notionDefault(a,S.nuovo.kind);render();return}
  if(t.id==="nf-tpl"){S.nuovo.tpl=t.value;return}
  if(t.id==="nf-weeks"){S.nuovo.weeks=+t.value;return}
  if(t.id==="nf-date"){S.nuovo.date=t.value;if(S.nuovo.nc)ncDefaults(S.nuovo);if(!S.nuovo.titleEdited||S.nuovo.nc)render();return}
  if(t.id==="nf-notion"){S.nuovo.notion=t.checked;return}
  if(t.dataset&&t.dataset.pldate!=null){const a=byId(S.sel),d=pd(t.value);if(!a||!d)return;const P=planOf(a),y=[P.cur].concat(P.next).find(z=>z&&z.gid===t.dataset.pldate);if(!y)return;planEdit(a,y);S.stEd.start=mondayOn(d);t.blur();render();return}
  if(t.id==="g-split"){const a=byId(S.sel);if(!a)return;const v=t.value;const g=gestOf(a)||{};if((g.split||"")===v)return;S.gest[a.id]=Object.assign({athleteId:a.id,own:"simo",linkBy:""},g,{split:v});
    S.adapter.gestSet(a,{split:v}).then(r=>{if(r&&r.gest)S.gest[a.id]=r.gest;toast("Divisione salvata")}).catch(e=>toast("Non riesco a salvare: "+errText(e)));return}
});
document.addEventListener("focusout",()=>{setTimeout(()=>{if(pendingMain){const ae=document.activeElement;if(!(ae&&$("#main").contains(ae)&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)))render()}},0)});
document.addEventListener("submit",async ev=>{
  const f=ev.target;ev.preventDefault();
  const a=byId(S.sel);
  if(f.id==="editor"){saveEdit();return}
  if(f.id==="noteform"&&a){const txt=$("#note-text").value.trim();if(!txt){toast("Scrivi qualcosa prima di salvare");return}
    const ok=await addNote(a,{kind:$("#note-kind").value,text:txt,week:parseInt($("#note-week").value,10)||null});if(ok){S.drafts[a.id]="";toast("Nota salvata");render()}return}
  if(f.id==="linkform"&&a){const url=$("#link-url").value.trim();if(!sheetIdOf(url)){toast("Incolla un link di Google Sheets");return}
    if(await addNote(a,{kind:"file",text:url,signal:$("#link-kind").value})){delete S.files[a.id];delete S.tests[a.id];toast("File collegato");ensureFiles(a,true)}return}
  if(f.id==="newform"){const s=$("#nf-tpl");if(s)S.nuovo.tpl=s.value;const ti=$("#nf-title");if(ti&&ti.value.trim()!==defaultTitle(S.nuovo)){S.nuovo.title=ti.value;S.nuovo.titleEdited=true}doCreate();return}
  if(f.id==="setupform"){doSetup();return}
});
$("#refresh").addEventListener("click",()=>{if(S.adapter){S.bodies={};S.files={};S.tests={};loadAll(true)}});
let toastT=0;
function toast(m){const el=$("#toast");el.textContent=m;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{el.hidden=true},2600)}
async function copyText(txt,msg){try{await navigator.clipboard.writeText(txt);toast(msg)}catch(e){const ta=document.createElement("textarea");ta.value=txt;ta.style.cssText="position:fixed;opacity:0";document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand("copy")}catch(x){}ta.remove();toast(ok?msg:"Copia non riuscita")}}
async function runAI(a){
  const st=S.ai[a.id]={status:"running",text:""};renderSoon();
  try{if(!S.bodies[a.id])await ensurePage(a);
    const r=await S.adapter.sample(aiPrompt(a),{cache:false,onText:({text})=>{st.text=text;renderSoon()}});st.text=r.text||st.text;st.status="done"}
  catch(e){st.status="error";st.msg=e&&e.code==="not_granted"?"Serve il consenso per far usare Claude a questa pagina.":e&&e.code==="rate_limited"?"Troppe richieste ravvicinate: riprova tra qualche minuto.":"Analisi non riuscita"+(e&&e.code?" ("+e.code+")":"")+"."}
  renderSoon();
}
function decodeCode(c){c=String(c||"").trim();const m=c.match(/SERKIS1\.([A-Za-z0-9+/_-]+)/);if(!m)return null;try{const j=JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g,"+").replace(/_/g,"/")))));return j.u&&j.k?{url:j.u,key:j.k}:null}catch(e){return null}}
async function doSetup(){
  const code=$("#su-code").value,cfg=decodeCode(code)||{url:$("#su-url").value.trim(),key:$("#su-key").value.trim()};
  if(!/^https:\/\/script\.google(usercontent)?\.com\//.test(cfg.url)||!cfg.key){S.setupErr="Serve il codice, oppure indirizzo /exec e chiave.";render();return}
  S.setupBusy=true;S.setupErr=null;render();
  const ad=scriptAdapter(cfg);
  try{await ad.ping();store.set("cfg",cfg);S.cfg=cfg;S.adapter=ad;S.setupBusy=false;go("oggi");loadAll(false)}
  catch(e){S.setupBusy=false;S.setupErr=e&&e.code==="auth"?"Chiave non valida.":errText(e);render()}
}

/* ================= avvio ================= */
const MARK=document.querySelector(".brand svg").innerHTML;
// apertura: l'icona si riempie una volta, poi lo schermo iniziale sfuma (al massimo 1,9 s)
function hideSplash(){const sp=document.getElementById("splash");if(!sp||sp.classList.contains("out"))return;sp.classList.add("out");setTimeout(()=>sp.remove(),400)}
setTimeout(hideSplash,1900);
async function boot(){
  if(S.mode==="app"){
    const hm=location.hash.match(/collega=([^&]+)/);
    if(hm){const c=decodeCode("SERKIS1."+hm[1].replace(/^SERKIS1\./,""));if(c){store.set("cfg",c)}history.replaceState(null,"",location.pathname+"#oggi")}
    S.cfg=store.get("cfg",null);
    if(!S.cfg){render();return}
    S.adapter=scriptAdapter(S.cfg);
    cacheLoad();route(true);render();
    loadAll(false);
    if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
    return;
  }
  route(true);render();
  const [mcp,sample]=await Promise.all([window.claude.use("mcp"),window.claude.use("sample")]);
  if(!mcp){S.load={state:"error",err:{code:"not_granted"},at:null};S.adapter={caps:{},batch:1};render();return}
  S.adapter=claudeAdapter(mcp,sample);
  cacheLoad();route(true);render();loadAll(false);
}
if(window.SERKIS_MOCK){S.mode="app";S.cfg={url:"https://script.google.com/macros/s/x/exec",key:"x"};S.adapter=window.SERKIS_MOCK;route(true);render();loadAll(false)}
else boot();
})();
