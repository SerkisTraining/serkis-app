/**
 * SERKIS COACH — backend su Google Apps Script
 *
 * Cosa fa: legge gli atleti da Notion, schede e test da Google Sheets/Drive,
 * scrive le modifiche nelle schede e le note nel foglio "SERKIS APP — Note".
 * Gira con il tuo account Google: i dati non passano da altri server.
 *
 * Installazione (una volta):
 *  1. Incolla qui sotto il token dell'integrazione Notion (NOTION_TOKEN).
 *  2. Seleziona la funzione "setup" in alto e premi Esegui. Autorizza.
 *     Nel registro trovi la CHIAVE dell'app.
 *  3. Distribuisci → Nuova distribuzione → tipo "App web"
 *     Esegui come: Me · Chi ha accesso: Chiunque → Distribuisci.
 *     Copia l'URL che finisce con /exec.
 *  4. Apri l'app e incolla URL e chiave (oppure esegui "codiceCollegamento").
 *
 * Dopo una modifica a questo file: Distribuisci → Gestisci distribuzioni →
 * matita → Versione: Nuova versione → Distribuisci (l'URL resta lo stesso).
 */
const CONFIG = {
  NOTION_TOKEN: "INCOLLA_QUI_IL_TOKEN_NOTION",
  NOTES_ID: "1jzW0uELNty_8Dx0AWhwJXzg7YObm6Nr_fYbNlP0Z3mo",
  COACH_DS: "264112d7-0f3d-80c1-9340-000bfe370a29",
  COACH_DB: "264112d70f3d80d385d6c18d5efe1b56",
  VF_DS: "800b8a16-6f27-4a04-984f-3f9e2ce7f640",
  VF_DB: "d2f147fd8bc840c3ac5b78e509ef365f"
};
const VERSION = "2.7.2";
// Indirizzo della pagina cliente (il link che mandi agli atleti finisce con #t=CODICE)
const CLIENT_PAGE = "https://serkistraining.github.io/serkis-app/c/";

/* ---------- installazione ---------- */
function setup() {
  const p = PropertiesService.getScriptProperties();
  let key = p.getProperty("APP_KEY");
  if (!key) {
    key = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "").slice(0, 8);
    p.setProperty("APP_KEY", key);
  }
  const sh = notesSheet_();
  sh.getRange("A:H").setNumberFormat("@");
  if (sh.getRange("A1").getDisplayValue() !== "id") {
    sh.getRange(1, 1, 1, 8).setValues([["id", "createdAt", "athleteId", "athleteName", "kind", "week", "signal", "text"]]);
  }
  let notion;
  try {
    const c = queryNotion_(CONFIG.COACH_DS, CONFIG.COACH_DB);
    let v = "non collegato";
    try { v = queryNotion_(CONFIG.VF_DS, CONFIG.VF_DB).length + " atleti"; } catch (e) { v = "ERRORE: " + e.message; }
    notion = "OK · Coaching: " + c.length + " atleti · Valutazione funzionale: " + v;
  } catch (e) { notion = "ERRORE: " + e.message; }
  DriveApp.getRootFolder();
  Logger.log("CHIAVE APP: " + key);
  Logger.log("Notion: " + notion);
  Logger.log("Foglio note: OK");
  Logger.log("Ora: Distribuisci → Nuova distribuzione → App web (Esegui come: Me · Chi ha accesso: Chiunque).");
}

function codiceCollegamento() {
  const key = PropertiesService.getScriptProperties().getProperty("APP_KEY");
  const url = ScriptApp.getService().getUrl();
  Logger.log("Indirizzo: " + url + (/\/exec$/.test(url || "") ? "" : "  ← se non finisce con /exec usa l'URL della distribuzione"));
  Logger.log("Codice: SERKIS1." + Utilities.base64EncodeWebSafe(JSON.stringify({ u: url, k: key })).replace(/=+$/, ""));
}

// Controllo rapido dall'editor: Esegui → verifica. Non mostra la chiave.
function verifica() {
  const t0 = Date.now();
  const list = athletes_({ fresh: true }).athletes;
  Logger.log("Backend " + VERSION + " · atleti: " + list.length + " · con scheda: " + list.filter(function (a) { return a.sheetId; }).length + " · " + (Date.now() - t0) + " ms");
  list.filter(function (a) { return (a.sheetLinks || []).length > 1; }).forEach(function (a) {
    let fogli = "";
    try { const ss = SpreadsheetApp.openById(a.sheetId); fogli = ss.getName() + " → " + ss.getSheets().map(function (s) { return s.getName(); }).join(", "); } catch (e) { fogli = "file non leggibile"; }
    Logger.log(a.name + ": " + a.sheetLinks.length + " link · scheda attuale: " + fogli + (a.sheetGid ? " · foglio " + a.sheetGid : ""));
  });
}

/* ---------- ingresso web ---------- */
function doGet() {
  return ContentService.createTextOutput("Serkis Coach backend " + VERSION + " attivo.");
}

function doPost(e) {
  let req;
  try { req = JSON.parse((e && e.postData && e.postData.contents) || "{}"); }
  catch (err) { return out_({ error: "Richiesta non valida" }); }
  // Pagina cliente: niente chiave app, solo il codice personale dell'atleta
  if (CLIENT_ACTIONS[req.action]) {
    try { return out_(CLIENT_ACTIONS[req.action](req)); }
    catch (err) { return out_({ error: String((err && err.message) || err) }); }
  }
  const key = PropertiesService.getScriptProperties().getProperty("APP_KEY");
  if (!key || req.key !== key) return out_({ error: "Chiave non valida", code: "auth" });
  const fn = ACTIONS[req.action];
  if (!fn) return out_({ error: "Azione sconosciuta: " + req.action });
  try { return out_(fn(req)); }
  catch (err) { return out_({ error: String((err && err.message) || err) }); }
}

const ACTIONS = {
  ping: function () { return { ok: true, version: VERSION }; },
  athletes: athletes_,
  sheets: sheets_,
  files: files_,
  bundle: bundle_,
  page: page_,
  update: update_,
  templates: templates_,
  create: create_,
  notes: notes_,
  noteAdd: noteAdd_,
  noteDel: noteDel_,
  clients: clients_,
  clientLink: clientLink_,
  clientSet: clientSet_,
  clientPin: clientPin_,
  fbLog: fbLog_,
  notionSchema: notionSchema_,
  athleteNew: athleteNew_,
  clientTest: clientTest_,
  athleteSet: athleteSet_,
  dayMark: dayMark_,
  gestSet: gestSet_,
  draftSet: draftSet_,
  planSet: planSet_,
  fileTabs: fileTabs_
};

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Notion ---------- */
// Il token resta salvato nelle proprietà dello script: incollando una versione nuova del codice non va rimesso.
function notionToken_() {
  const p = PropertiesService.getScriptProperties();
  const t = CONFIG.NOTION_TOKEN;
  if (t && !/^INCOLLA/.test(t)) { if (p.getProperty("NOTION_TOKEN") !== t) p.setProperty("NOTION_TOKEN", t); return t; }
  return p.getProperty("NOTION_TOKEN") || t;
}

function notion_(path, method, body, version) {
  const opt = {
    method: method || "get",
    muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + notionToken_(), "Notion-Version": version || "2022-06-28" }
  };
  if (body) { opt.contentType = "application/json"; opt.payload = JSON.stringify(body); }
  const r = UrlFetchApp.fetch("https://api.notion.com" + path, opt);
  let j = null;
  try { j = JSON.parse(r.getContentText()); } catch (e) {}
  return { code: r.getResponseCode(), json: j };
}

function notionErr_(r) {
  const msg = (r.json && r.json.message) || "errore";
  const hint = (r.code === 401) ? " (token Notion errato)" :
    (r.code === 404 || r.code === 403) ? " (collega l'integrazione ai database in Notion: ••• → Connessioni)" : "";
  return new Error("Notion " + r.code + ": " + msg + hint);
}

function queryNotion_(ds, db) {
  let res = [], cursor = null, mode = "ds";
  for (let g = 0; g < 20; g++) {
    const body = { page_size: 100 };
    if (cursor) body.start_cursor = cursor;
    let r = mode === "ds"
      ? notion_("/v1/data_sources/" + ds + "/query", "post", body, "2025-09-03")
      : notion_("/v1/databases/" + db + "/query", "post", body, "2022-06-28");
    if (r.code !== 200 && mode === "ds" && !cursor) {
      mode = "db";
      r = notion_("/v1/databases/" + db + "/query", "post", body, "2022-06-28");
    }
    if (r.code !== 200) throw notionErr_(r);
    res = res.concat(r.json.results || []);
    if (!r.json.has_more) break;
    cursor = r.json.next_cursor;
  }
  return res;
}

function pt_(p) {
  if (!p) return "";
  switch (p.type) {
    case "title": return (p.title || []).map(function (t) { return t.plain_text; }).join("");
    case "rich_text": return (p.rich_text || []).map(function (t) { return t.plain_text; }).join("");
    case "select": return p.select ? p.select.name : "";
    case "status": return p.status ? p.status.name : "";
    case "multi_select": return (p.multi_select || []).map(function (o) { return o.name; }).join(", ");
    case "url": return p.url || "";
    case "date": return p.date ? p.date.start : "";
    case "number": return p.number == null ? "" : String(p.number);
    case "files": return (p.files || []).map(function (f) { return f.type === "external" ? f.external.url : (f.file ? f.file.url : ""); }).join(" ");
    case "formula": {
      const f = p.formula || {};
      if (f.type === "date") return f.date ? f.date.start : "";
      return f[f.type] == null ? "" : String(f[f.type]);
    }
    default: return "";
  }
}

function sid_(s) {
  const m = String(s || "").match(/spreadsheets\/d\/([A-Za-z0-9_-]{20,})/);
  return m ? m[1] : null;
}

// Tutti i link a Google Sheets di una proprietà, con l'eventuale foglio (gid)
function links_(s) {
  const out = [], re = /spreadsheets\/d\/([A-Za-z0-9_-]{20,})([^\s"]*)/g;
  let m;
  while ((m = re.exec(String(s || "")))) {
    const g = (m[2].match(/[#&?]gid=(\d+)/) || [])[1] || null;
    const ex = out.filter(function (x) { return x.id === m[1]; })[0];
    if (ex) { if (g) ex.gid = g; } else out.push({ id: m[1], gid: g });
  }
  return out;
}

// Con più link, la scheda attuale è il file creato per ultimo
function pickCurrent_(links) {
  if (links.length <= 1) return links[0] || null;
  const cache = CacheService.getScriptCache();
  let best = null, bt = -1;
  links.forEach(function (l) {
    let t = Number(cache.get("cr:" + l.id) || 0);
    if (!t) {
      try { t = DriveApp.getFileById(l.id).getDateCreated().getTime(); cache.put("cr:" + l.id, String(t), 21600); } catch (e) { t = 0; }
    }
    if (t > bt) { bt = t; best = l; }
  });
  return best || links[links.length - 1];
}

function athletes_(req) {
  const cache = CacheService.getScriptCache();
  if (!req.fresh) { const hit = cache.get("athletes"); if (hit) return { athletes: JSON.parse(hit) }; }
  const coach = queryNotion_(CONFIG.COACH_DS, CONFIG.COACH_DB).filter(function (pg) { return !pg.in_trash && !pg.archived; }).map(function (pg) {
    const P = pg.properties || {};
    return {
      src: "coach", id: pg.id.replace(/-/g, ""), name: pt_(P["Nome Cognome"]).trim() || "Senza nome",
      tag: pt_(P["Multi-select"]), status: pt_(P["Status programma"]) || "—",
      start: pt_(P["Data inizio"]) || null, dur: parseInt(pt_(P["Durata scheda"]), 10) || null,
      subStart: pt_(P["Inizio abbonamento"]) || null,
      sheetLinks: links_(pt_(P["Training Program"])),
      notionUrl: pg.url, analisiUrl: pt_(P["Analisi allenamento"]) || null
    };
  });
  let vf = [];
  try {
    vf = queryNotion_(CONFIG.VF_DS, CONFIG.VF_DB).filter(function (pg) { return !pg.in_trash && !pg.archived; }).map(function (pg) {
      const P = pg.properties || {};
      return {
        src: "vf", id: pg.id.replace(/-/g, ""), name: pt_(P["Nome Cognome"]).trim() || "Senza nome", tag: "Kineva",
        status: pt_(P["Stato"]) || "—", start: pt_(P["Inizio programma"]) || null, dur: null,
        firstEval: pt_(P["Data prima valutazione"]) || null, sheetLinks: links_(pt_(P["Scheda"])),
        valId: sid_(pt_(P["Valutazione"])), notionUrl: pg.url, videoUrl: pt_(P["Cartella video Drive"]) || null
      };
    });
  } catch (e) { /* database Kineva non collegato all'integrazione */ }
  const all = coach.concat(vf);
  all.forEach(function (a) { const cur = pickCurrent_(a.sheetLinks || []); a.sheetId = cur ? cur.id : null; a.sheetGid = cur ? cur.gid : null; });
  // Scheda nuova già pronta ma con inizio futuro: "run" è quella che l'atleta sta ancora facendo
  let reg = null;
  try { reg = passRows_(); } catch (e) { reg = []; }
  all.forEach(function (a) {
    if (a.src !== "coach" || !a.sheetId || !a.start || a.start <= todayIso_()) return;
    try {
      const P = schedule_({ id: a.id, start: a.start, dur: a.dur, links: a.sheetLinks || [] }, reg);
      if (!P.next && publishedGid_(a.sheetId, null)) {
        const T = tabByDate_(a.sheetId, a.start, a.sheetGid);
        if (T && T.next && T.live && T.live.start && T.live.start <= todayIso_()) a.run = { sheetId: a.sheetId, gid: T.live.gid, start: T.live.start, dur: T.live.weeks, title: T.live.name };
      }
      if (P.next) a.run = { sheetId: P.live.id, gid: P.live.gid || null, start: P.live.start, dur: P.live.dur, title: P.live.title || "" };
    } catch (e) {}
  });
  try { cache.put("athletes", JSON.stringify(all), 120); } catch (e) {}
  return { athletes: all };
}

function page_(req) {
  const lines = [];
  blocks_(req.id, 0, lines);
  return { text: lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() };
}

function blocks_(id, depth, lines) {
  let cursor = null;
  for (let g = 0; g < 5; g++) {
    const r = notion_("/v1/blocks/" + id + "/children?page_size=100" + (cursor ? "&start_cursor=" + cursor : ""), "get");
    if (r.code !== 200) { if (depth === 0) throw notionErr_(r); return; }
    (r.json.results || []).forEach(function (b) {
      const t = b.type, d = b[t] || {};
      const txt = (d.rich_text || []).map(function (x) { return x.plain_text; }).join("");
      const ind = new Array(depth + 1).join("  ");
      if (/^heading_/.test(t)) lines.push("", "## " + txt);
      else if (t === "bulleted_list_item" || t === "numbered_list_item" || t === "to_do") lines.push(ind + "• " + txt);
      else if (t === "paragraph" || t === "quote" || t === "callout" || t === "toggle") lines.push(ind + txt);
      else if (t === "child_page") lines.push(ind + "↳ " + (d.title || ""));
      else if (t === "divider") lines.push("");
      if (b.has_children && depth < 2 && t !== "child_page" && t !== "child_database") blocks_(b.id, depth + 1, lines);
    });
    if (!r.json.has_more) break;
    cursor = r.json.next_cursor;
  }
}

function notionLink_(req, url) {
  const pid = req.athleteId, props = {};
  if (req.src === "coach" && req.kind === "scheda") {
    const pg = notion_("/v1/pages/" + pid, "get");
    if (pg.code !== 200) throw notionErr_(pg);
    const cur = ((pg.json.properties || {})["Training Program"] || {}).files || [];
    if (cur.some(function (f) { return f.type !== "external"; })) return { error: "Training Program contiene file caricati in Notion: aggiorna il link a mano." };
    // la scheda in corso (link, inizio, durata) resta registrata: la pagina cliente la usa fino all'inizio della nuova
    try {
      const P0 = pg.json.properties || {};
      const prev = pickCurrent_(links_(cur.map(function (f) { return f.external.url; }).join(" ")));
      const pStart = pt_(P0["Data inizio"]) || "", pDur = parseInt(pt_(P0["Durata scheda"]), 10) || "";
      const nid = sid_(url);
      if (prev && prev.id !== nid && pStart) {
        const lg = tab_("Passaggi", PS_COLS);
        lg.getRange(lg.getLastRow() + 1, 1, 1, PS_COLS.length).setNumberFormat("@").setValues([[new Date().toISOString(), pid.replace(/-/g, ""), pt_(P0["Nome Cognome"]).trim(),
          prev.id, prev.gid || "", pStart.slice(0, 10), String(pDur), nid || "", String(req.startDate || "").slice(0, 10), String(req.weeks || "")]]);
      }
    } catch (e) { /* il registro è un aiuto: se non riesce, la scheda viene creata lo stesso */ }
    const files = [{ name: String(req.title).slice(0, 100), type: "external", external: { url: url } }]
      .concat(cur.map(function (f) { return { name: f.name, type: "external", external: { url: f.external.url } }; }));
    props["Training Program"] = { files: files.slice(0, 25) };
    props["Data inizio"] = { date: { start: req.startDate } };
    const map = { 4: "4 sett", 5: "5 set", 6: "6 set", 8: "8 set" };
    if (map[req.weeks]) props["Durata scheda"] = { select: { name: map[req.weeks] } };
  } else if (req.src === "vf" && req.kind === "scheda") {
    props["Scheda"] = { url: url };
    props["Inizio programma"] = { date: { start: req.startDate } };
  } else if (req.src === "vf" && req.kind === "vf") {
    props["Valutazione"] = { url: url };
  } else {
    return { skipped: true };
  }
  const r = notion_("/v1/pages/" + pid, "patch", { properties: props });
  if (r.code !== 200) throw notionErr_(r);
  CacheService.getScriptCache().remove("athletes");
  return { ok: true };
}

/* ---------- Sheets e Drive ---------- */
function trim_(v) {
  return v.map(function (r) { let n = r.length; while (n > 0 && r[n - 1] === "") n--; return r.slice(0, n); });
}

// Link nelle celle: inseriti sul testo (anche solo su una parte) o con =HYPERLINK("indirizzo"; "testo").
// Risultato: { "riga,colonna": [{ t: testo, u: indirizzo }] }, righe e colonne contate da 1.
function cellLinks_(rg) {
  const out = {};
  let rich = [], form = [];
  try { rich = rg.getRichTextValues(); } catch (e) {}
  try { form = rg.getFormulas(); } catch (e) {}
  const ok = function (u) { return /^https?:\/\//i.test(String(u || "")); };
  for (let r = 0; r < rg.getNumRows(); r++) for (let c = 0; c < rg.getNumColumns(); c++) {
    const list = [];
    const f = form[r] && form[r][c];
    const fm = f && String(f).match(/HYPERLINK\(\s*"([^"]+)"\s*(?:[;,]\s*"([^"]*)")?/i);
    const rt = rich[r] && rich[r][c];
    if (fm && ok(fm[1])) list.push({ t: (fm[2] || (rt ? rt.getText() : "")).trim(), u: fm[1] });
    else if (rt && rt.getText()) {
      const whole = rt.getLinkUrl();
      if (ok(whole)) list.push({ t: rt.getText().trim(), u: whole });
      else rt.getRuns().forEach(function (run) {
        const u = run.getLinkUrl(), t = run.getText();
        if (!ok(u)) return;
        const last = list[list.length - 1];
        if (last && last.u === u) last.t += t; else list.push({ t: t, u: u });
      });
    }
    list.forEach(function (x) { x.t = x.t.replace(/\s+/g, " ").trim(); });
    if (list.length) out[(r + 1) + "," + (c + 1)] = list;
  }
  return out;
}

function readSheet_(id, tab, maxRows, maxCols, gid, withLinks) {
  const ss = SpreadsheetApp.openById(id);
  const all = ss.getSheets();
  const byGid = gid != null && gid !== "" ? all.filter(function (s) { return String(s.getSheetId()) === String(gid); })[0] : null;
  const sh = (tab && ss.getSheetByName(tab)) || byGid || all[0];
  const lr = Math.min(sh.getLastRow(), maxRows || 220), lc = Math.min(sh.getLastColumn(), maxCols || 12);
  const rg = (lr > 0 && lc > 0) ? sh.getRange(1, 1, lr, lc) : null;
  const values = rg ? trim_(rg.getDisplayValues()) : [];
  const out = { id: id, title: ss.getName(), tab: sh.getName(), tabs: all.map(function (s) { return s.getName(); }),
    gids: all.map(function (s) { return String(s.getSheetId()); }), values: values, url: ss.getUrl() };
  if (withLinks) out.links = rg ? cellLinks_(rg) : {};
  return out;
}

function sheets_(req) {
  const out = {}, cache = CacheService.getScriptCache();
  const gids = req.gids || {};
  (req.ids || []).slice(0, 10).forEach(function (id) {
    const gid = req.tab ? null : (gids[id] || null);
    const ck = "sh:" + id + ":" + (req.tab || "") + ":" + (gid || "");
    if (!req.fresh) { const hit = cache.get(ck); if (hit) { out[id] = JSON.parse(hit); return; } }
    try {
      const r = readSheet_(id, req.tab, null, null, gid);
      out[id] = r;
      try { cache.put(ck, JSON.stringify(r), 600); } catch (e) {}
    } catch (e) { out[id] = { error: "Non riesco ad aprire il file: " + e.message }; }
  });
  return { sheets: out };
}

// File su Drive per cognome, più i file collegati in Notion (anche con soprannomi nel titolo)
function files_(req) {
  const parts = String(req.name || "").trim().split(/\s+/), sur = parts[parts.length - 1] || "";
  const out = [], seen = {};
  const push = function (f, linked) {
    if (seen[f.getId()]) return; seen[f.getId()] = 1;
    out.push({ id: f.getId(), title: f.getName(), url: f.getUrl(), updated: f.getLastUpdated().toISOString(), created: f.getDateCreated().toISOString(), linked: !!linked });
  };
  (req.ids || []).slice(0, 6).forEach(function (id) {
    try { const f = DriveApp.getFileById(id); if (!f.isTrashed() && f.getMimeType() === MimeType.GOOGLE_SHEETS) push(f, true); } catch (e) {}
  });
  if (sur.length >= 2) {
    const it = DriveApp.searchFiles('title contains "' + sur.replace(/"/g, "") + '" and mimeType = "application/vnd.google-apps.spreadsheet" and trashed = false');
    while (it.hasNext() && out.length < 46) push(it.next(), false);
  }
  return { files: out };
}

function bundle_(req) {
  const out = [], maxT = Math.min(Number(req.maxTabs) || 12, 12), maxR = Math.min(Number(req.maxRows) || 150, 220), maxC = req.maxRows ? 12 : 10;
  (req.ids || []).slice(0, 5).forEach(function (id) {
    try {
      const ss = SpreadsheetApp.openById(id), f = DriveApp.getFileById(id);
      const tabs = ss.getSheets().slice(0, maxT).map(function (sh) {
        const lr = Math.min(sh.getLastRow(), maxR), lc = Math.min(sh.getLastColumn(), maxC);
        return { name: sh.getName(), gid: String(sh.getSheetId()), values: (lr > 0 && lc > 0) ? trim_(sh.getRange(1, 1, lr, lc).getDisplayValues()) : [] };
      });
      out.push({ id: id, title: ss.getName(), url: ss.getUrl(), updated: f.getLastUpdated().toISOString(), created: f.getDateCreated().toISOString(), tabs: tabs });
    } catch (e) { out.push({ id: id, error: e.message }); }
  });
  return { files: out };
}

function clean_(s) { return String(s == null ? "" : s).replace(/\r/g, "").trim(); }
function safe_(v) {
  v = String(v == null ? "" : v);
  if (/^[=+\-@]/.test(v) || (v.trim() && /^[\d\s.,:\/\-]+$/.test(v.trim()))) return "'" + v;
  return v;
}

function update_(req) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.openById(req.sheetId);
    const sh = (req.tab && ss.getSheetByName(req.tab)) || ss.getSheets()[0];
    const cells = req.cells || [], conflict = [];
    cells.forEach(function (c) {
      const cur = sh.getRange(c.r, c.c + 1).getDisplayValue();
      if (clean_(cur) !== clean_(c.old)) conflict.push({ r: c.r, c: c.c, cur: cur });
    });
    if (conflict.length) return { conflict: conflict };
    cells.forEach(function (c) { sh.getRange(c.r, c.c + 1).setValue(safe_(c.value)); });
    SpreadsheetApp.flush();
    const k = "sh:" + req.sheetId + ":", gidS = String(sh.getSheetId());
    CacheService.getScriptCache().removeAll([k + ":", k + ":" + gidS, k + (req.tab || "") + ":", k + sh.getName() + ":"]);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function tplKind_(t) {
  if (/ANTEPRIMA|BOZZA|ARCHIVIO|EDITORIAL/i.test(t)) return null;
  if (/TEST TEMPLATE.*ONLINE/i.test(t)) return "test-online";
  if (/TEST TEMPLATE.*PRESENZA/i.test(t)) return "test-presenza";
  if (/VALUTAZIONE/i.test(t)) return "vf";
  if (/TRAINING TEMPLATE/i.test(t)) return "scheda";
  return null;
}

function templates_() {
  const it = DriveApp.searchFiles('title contains "template" and mimeType = "application/vnd.google-apps.spreadsheet" and trashed = false');
  const out = [];
  while (it.hasNext() && out.length < 40) {
    const f = it.next(), k = tplKind_(f.getName());
    if (k) out.push({ id: f.getId(), title: f.getName(), kind: k });
  }
  return { templates: out };
}

function itDate_(s) {
  const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return Utilities.formatDate(new Date(), "Europe/Rome", "dd/MM/yyyy");
  return m[3] + "/" + m[2] + "/" + m[1];
}

function addDaysIso_(s, n) {
  const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
  d.setDate(d.getDate() + n);
  return Utilities.formatDate(d, "Europe/Rome", "dd/MM/yyyy");
}

// "5 settimane   ·   16/11/2026 - 20/12/2026"
function periodo_(req) {
  const w = Number(req.weeks) || 6;
  return w + " settimane   ·   " + itDate_(req.startDate) + " - " + addDaysIso_(req.startDate, w * 7 - 1);
}

// Righe del feedback "S1  │  … S6  │" (o "S1: …"): tante quante le settimane della scheda
function fbLines_(cell, weeks) {
  const lines = String(cell || "").split("\n");
  if (lines.length < 2 || !/^\s*S1\s*(│|:)/.test(lines[0])) return null;
  if (!lines.every(function (l) { return /^\s*S\d+\s*(│|:)\s*$/.test(l); })) return null;
  const pipe = /│/.test(lines[0]), out = [];
  for (let i = 1; i <= weeks; i++) out.push(pipe ? "S" + i + "  │  " : "S" + i + ":");
  return out.join("\n");
}

function create_(req) {
  if (req.intoId) return createInto_(req);
  const tpl = DriveApp.getFileById(req.templateId);
  const parents = tpl.getParents();
  const folder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  const copy = tpl.makeCopy(String(req.title || "Nuovo file"), folder);
  const ss = SpreadsheetApp.openById(copy.getId()), sh = ss.getSheets()[0];
  fillNew_(sh, req);
  SpreadsheetApp.flush();
  let notion = { skipped: true };
  if (req.setNotion && req.athleteId) {
    try { notion = notionLink_(req, ss.getUrl()); } catch (e) { notion = { error: e.message }; }
  }
  return { id: copy.getId(), url: ss.getUrl(), tab: sh.getName(), notion: notion };
}

// Compila intestazione (nome, periodo o data) e righe feedback del foglio appena copiato dal template
function fillNew_(sh, req) {
  const d = itDate_(req.startDate);
  const lr = Math.min(sh.getLastRow(), 8), lc = Math.min(sh.getLastColumn(), 8);
  if (lr > 0 && lc > 0) {
    sh.getRange(1, 1, lr, lc).getDisplayValues().forEach(function (row, r) {
      row.forEach(function (cell, c) {
        const t = String(cell).trim(), u = t.toUpperCase();
        if (u === "NOME") sh.getRange(r + 1, c + 2).setValue(req.name || "");
        if (u === "PERIODO" && req.kind === "scheda") sh.getRange(r + 1, c + 2).setValue(periodo_(req));
        if (u === "DATA" && req.kind !== "scheda") sh.getRange(r + 1, c + 2).setValue("'" + d);
        // template nuovo: segnaposto direttamente nelle celle
        if (t === "Nome Cognome") sh.getRange(r + 1, c + 1).setValue(req.name || "");
        if (/^N settimane/i.test(t) && req.kind === "scheda") sh.getRange(r + 1, c + 1).setValue(periodo_(req));
      });
    });
  }
  if (req.kind === "scheda" && req.weeks) {
    const LR = Math.min(sh.getLastRow(), 220), LC = Math.min(sh.getLastColumn(), 12);
    if (LR > 0 && LC > 0) {
      const v = sh.getRange(1, 1, LR, LC).getDisplayValues();
      v.forEach(function (row, r) { row.forEach(function (cell, c) {
        const n = fbLines_(cell, Number(req.weeks));
        if (n != null && n !== cell) sh.getRange(r + 1, c + 1).setValue(n);
      }); });
    }
  }
  if (req.kind === "test" && !req.intoId) { try { sh.setName(d); } catch (e) {} }
}

/* ---------- nuovo cliente in Notion ---------- */
const EDITABLE_ = { select: 1, status: 1, multi_select: 1, date: 1, url: 1, rich_text: 1, number: 1, checkbox: 1, email: 1, phone_number: 1 };

function dbProps_(which) {
  const ds = which === "vf" ? CONFIG.VF_DS : CONFIG.COACH_DS, db = which === "vf" ? CONFIG.VF_DB : CONFIG.COACH_DB;
  let r = notion_("/v1/data_sources/" + ds, "get", null, "2025-09-03");
  if (r.code !== 200) r = notion_("/v1/databases/" + db, "get", null, "2022-06-28");
  if (r.code !== 200) throw notionErr_(r);
  return r.json.properties || {};
}

// Campi modificabili dei due database, con le opzioni di select e status: l'app costruisce il modulo da qui
function notionSchema_() {
  const out = {};
  ["coach", "vf"].forEach(function (w) {
    try {
      const P = dbProps_(w), list = [];
      Object.keys(P).forEach(function (k) {
        const p = P[k];
        if (p.type === "title") { out[w + "Title"] = k; return; }
        if (!EDITABLE_[p.type]) return;
        const o = p[p.type] || {};
        list.push({ name: k, type: p.type, options: (o.options || []).map(function (x) { return x.name; }) });
      });
      out[w] = list;
    } catch (e) { out[w + "Err"] = e.message; }
  });
  return out;
}

function propVal_(type, v) {
  if (v == null || v === "" || (Array.isArray(v) && !v.length)) return null;
  switch (type) {
    case "select": return { select: { name: String(v) } };
    case "status": return { status: { name: String(v) } };
    case "multi_select": return { multi_select: [].concat(v).map(function (x) { return { name: String(x) }; }) };
    case "date": return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? { date: { start: String(v) } } : null;
    case "url": return { url: String(v) };
    case "email": return { email: String(v) };
    case "phone_number": return { phone_number: String(v) };
    case "number": return isNaN(Number(v)) ? null : { number: Number(v) };
    case "checkbox": return { checkbox: !!v };
    case "rich_text": return { rich_text: [{ type: "text", text: { content: String(v).slice(0, 1900) } }] };
  }
  return null;
}

// Crea la riga dell'atleta (con il modello predefinito del database, se c'è) e compila i campi scelti nell'app
function athleteNew_(req) {
  const w = req.db === "vf" ? "vf" : "coach", name = String(req.name || "").trim();
  if (!name) throw new Error("Scrivi nome e cognome");
  const P = dbProps_(w), props = {}, vals = req.props || {};
  let title = "Nome Cognome";
  Object.keys(P).forEach(function (k) { if (P[k].type === "title") title = k; });
  props[title] = { title: [{ type: "text", text: { content: name } }] };
  Object.keys(vals).forEach(function (k) {
    if (!P[k] || !EDITABLE_[P[k].type]) return;
    const pv = propVal_(P[k].type, vals[k]);
    if (pv) props[k] = pv;
  });
  const ds = w === "vf" ? CONFIG.VF_DS : CONFIG.COACH_DS, db = w === "vf" ? CONFIG.VF_DB : CONFIG.COACH_DB;
  let r = notion_("/v1/pages", "post", { parent: { type: "data_source_id", data_source_id: ds }, properties: props, template: { type: "default" } }, "2025-09-03");
  let tpl = true;
  if (r.code !== 200) { tpl = false; r = notion_("/v1/pages", "post", { parent: { type: "data_source_id", data_source_id: ds }, properties: props }, "2025-09-03"); }
  if (r.code !== 200) r = notion_("/v1/pages", "post", { parent: { database_id: db }, properties: props }, "2022-06-28");
  if (r.code !== 200) throw notionErr_(r);
  const id = r.json.id;
  // il modello si applica dopo la creazione: riscrivo i campi scelti perché restino quelli
  if (tpl) {
    Utilities.sleep(2500);
    const rp = {}; Object.keys(props).forEach(function (k) { if (k !== title) rp[k] = props[k]; });
    if (Object.keys(rp).length) notion_("/v1/pages/" + id, "patch", { properties: rp });
  }
  CacheService.getScriptCache().remove("athletes");
  return { athlete: { id: id.replace(/-/g, ""), src: w, name: name, notionUrl: r.json.url }, template: tpl };
}

// Prova dall'editor: crea un cliente di prova con il modello, mostra i campi salvati e lo sposta nel cestino
function provaNuovoCliente() {
  const s = notionSchema_();
  Logger.log("Campi Coaching: " + (s.coach || []).map(function (f) { return f.name; }).join(", ") + (s.coachErr ? " ERRORE " + s.coachErr : ""));
  Logger.log("Campi Kineva: " + (s.vf || []).map(function (f) { return f.name; }).join(", ") + (s.vfErr ? " ERRORE " + s.vfErr : ""));
  const r = athleteNew_({ db: "coach", name: "PROVA APP da cancellare", props: { "Status programma": "Da mandare", "Multi-select": "ONLINE COLLABO", "Inizio abbonamento": "2026-11-16", "Stato": "In corso" } });
  Logger.log("Creato con modello: " + r.template);
  Utilities.sleep(3000);
  const pg = notion_("/v1/pages/" + r.athlete.id, "get");
  const P = pg.json.properties;
  Logger.log("Salvato: " + ["Nome Cognome", "Status programma", "Multi-select", "Inizio abbonamento", "Stato"].map(function (k) { return k + "=" + pt_(P[k]); }).join(" · "));
  const bl = notion_("/v1/blocks/" + r.athlete.id + "/children?page_size=5", "get");
  Logger.log("Blocchi del modello nella pagina: " + ((bl.json && bl.json.results) || []).length);
  notion_("/v1/pages/" + r.athlete.id, "patch", { in_trash: true }, "2025-09-03");
  Logger.log("Pagina di prova spostata nel cestino");
}

/* ---------- note ---------- */
function notesSheet_() { return SpreadsheetApp.openById(CONFIG.NOTES_ID).getSheets()[0]; }

function notes_() {
  const sh = notesSheet_(), lr = sh.getLastRow();
  if (lr < 2) return { notes: [] };
  const v = sh.getRange(2, 1, lr - 1, 8).getDisplayValues();
  return {
    notes: v.filter(function (r) { return r[0]; }).map(function (r) {
      return { id: r[0], createdAt: r[1], athleteId: r[2], athleteName: r[3], kind: r[4],
        week: r[5] ? (parseInt(r[5], 10) || null) : null, signal: r[6] || null, text: r[7] };
    })
  };
}

function noteAdd_(req) {
  const n = req.note || {};
  if (!n.id || !n.athleteId) throw new Error("Nota incompleta");
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = notesSheet_(), r = sh.getLastRow() + 1;
    const row = [n.id, n.createdAt, n.athleteId, n.athleteName, n.kind, n.week == null ? "" : n.week, n.signal || "", n.text || ""]
      .map(function (x) { return String(x == null ? "" : x); });
    sh.getRange(r, 1, 1, 8).setNumberFormat("@").setValues([row]);
    return { note: n };
  } finally { lock.releaseLock(); }
}

function noteDel_(req) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = notesSheet_(), lr = sh.getLastRow();
    if (lr < 2) return { ok: true };
    const ids = sh.getRange(2, 1, lr - 1, 1).getDisplayValues();
    for (let i = 0; i < ids.length; i++) { if (ids[i][0] === req.id) { sh.deleteRow(i + 2); break; } }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- pagina cliente ---------- */
// Foglio "Clienti" nel file note: un codice per atleta, con le impostazioni della sua pagina.
// Foglio "Feedback": registro di ogni invio (data, giornata, settimana, RPE…), per date sessioni e avvisi.
const CL_COLS = ["token", "athleteId", "athleteName", "active", "showFuture", "notify", "pinSheet", "pinTab", "pinSig", "createdAt", "gender", "testSheet", "testTab", "testPrev", "testDone"];
const TL_COLS = ["at", "athleteId", "athleteName", "sheetId", "tab", "group", "exercise", "result", "rpe", "tec", "skip", "why"];
const FB_COLS = ["at", "athleteId", "athleteName", "sheetId", "tab", "day", "week", "exercise", "rpe", "tec", "pain", "skip", "why", "nota"];

function tab_(name, cols) {
  const ss = SpreadsheetApp.openById(CONFIG.NOTES_ID);
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, cols.length).setValues([cols]);
    sh.getRange("A:Z").setNumberFormat("@");
  }
  return sh;
}
function rows_(sh, n) {
  const lr = sh.getLastRow();
  return lr < 2 ? [] : sh.getRange(2, 1, lr - 1, n).getDisplayValues();
}
function clientRow_(r, i) {
  const o = {}; CL_COLS.forEach(function (k, j) { o[k] = r[j]; });
  o.active = o.active !== "no"; o.showFuture = o.showFuture !== "no"; o.notify = o.notify !== "no"; o.row = i + 2;
  return o;
}
function clientByToken_(token) {
  if (!/^[a-z0-9]{20,}$/.test(String(token || ""))) return null;
  const all = rows_(tab_("Clienti", CL_COLS), CL_COLS.length);
  for (let i = 0; i < all.length; i++) if (all[i][0] === token) return clientRow_(all[i], i);
  return null;
}
function clientUrl_(token) { return CLIENT_PAGE + "#t=" + token; }

function clients_() {
  const out = { clients: rows_(tab_("Clienti", CL_COLS), CL_COLS.length).map(clientRow_).map(function (c) { c.url = clientUrl_(c.token); return c; }) };
  try { out.gest = gestRows_(); } catch (e) { out.gest = []; }
  try { out.drafts = draftRows_(); } catch (e) { out.drafts = []; }
  return out;
}

function clientLink_(req) {
  if (!req.athleteId) throw new Error("Atleta mancante");
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = tab_("Clienti", CL_COLS), all = rows_(sh, CL_COLS.length);
    for (let i = 0; i < all.length; i++) if (all[i][1] === req.athleteId) { const c = clientRow_(all[i], i); c.url = clientUrl_(c.token); return { client: c }; }
    if (!req.create) return { client: null };
    const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "").slice(0, 28).toLowerCase();
    const row = [token, req.athleteId, req.athleteName || "", "si", "si", "si", "", "", "", new Date().toISOString()];
    sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat("@").setValues([row]);
    const c = clientRow_(row, sh.getLastRow() - 2); c.url = clientUrl_(token);
    return { client: c };
  } finally { lock.releaseLock(); }
}

// Attiva/disattiva il link, settimane future, notifica. Con "renew" crea un codice nuovo (il vecchio smette di funzionare).
function clientSet_(req) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const c = clientByToken_(req.token); if (!c) throw new Error("Link non trovato");
    const sh = tab_("Clienti", CL_COLS), yn = function (v) { return v ? "si" : "no"; };
    if (req.active != null) sh.getRange(c.row, 4).setValue(yn(req.active));
    if (req.showFuture != null) sh.getRange(c.row, 5).setValue(yn(req.showFuture));
    if (req.notify != null) sh.getRange(c.row, 6).setValue(yn(req.notify));
    if (req.gender === "m" || req.gender === "f" || req.gender === "") { sh.getRange(1, 11).setValue("gender"); sh.getRange(c.row, 11).setNumberFormat("@").setValue(req.gender); }
    let token = c.token;
    if (req.renew) { token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "").slice(0, 28).toLowerCase(); sh.getRange(c.row, 1).setValue(token); }
    const n = clientByToken_(token); n.url = clientUrl_(token);
    return { client: n };
  } finally { lock.releaseLock(); }
}

// L'app del coach comunica quale scheda (file e foglio) ha riconosciuto come attuale:
// la pagina cliente usa la stessa, finché in Notion non cambiano i link.
function clientPin_(req) {
  const all = rows_(tab_("Clienti", CL_COLS), CL_COLS.length);
  for (let i = 0; i < all.length; i++) if (all[i][1] === req.athleteId) {
    const sh = tab_("Clienti", CL_COLS);
    sh.getRange(i + 2, 7, 1, 3).setNumberFormat("@").setValues([[req.sheetId || "", req.tab || "", req.sig || ""]]);
    return { ok: true };
  }
  return { ok: false };
}

function fbLog_(req) {
  const since = String(req.since || "");
  const v = rows_(tab_("Feedback", FB_COLS), FB_COLS.length);
  return { log: v.filter(function (r) { return !since || r[0] >= since; }).map(function (r) {
    const o = {}; FB_COLS.forEach(function (k, j) { o[k] = r[j]; }); return o;
  }) };
}

// Dati dell'atleta direttamente dalla sua pagina Notion (Coaching o Valutazione funzionale)
function athleteOne_(id) {
  const r = notion_("/v1/pages/" + id, "get");
  if (r.code !== 200) throw notionErr_(r);
  const P = r.json.properties || {};
  const vf = !!P["Scheda"] && !P["Training Program"];
  const links = links_(pt_(vf ? P["Scheda"] : P["Training Program"]));
  return { id: id, name: pt_(P["Nome Cognome"]).trim(), start: pt_(vf ? P["Inizio programma"] : P["Data inizio"]) || null,
    dur: vf ? null : (parseInt(pt_(P["Durata scheda"]), 10) || null), links: links };
}
function sigOf_(links) { return links.map(function (l) { return l.id + (l.gid ? ":" + l.gid : ""); }).join(","); }

/* ---------- passaggio da una scheda alla successiva ---------- */
// Quando crei la scheda nuova prima che finisca quella in corso, il link cliente cambia scheda
// il giorno di inizio della nuova, non il giorno in cui la crei. Foglio "Passaggi" nel file note.
const PS_COLS = ["at", "athleteId", "athleteName", "prevSheet", "prevGid", "prevStart", "prevDur", "nextSheet", "nextStart", "nextDur"];
function todayIso_() { return Utilities.formatDate(new Date(), "Europe/Rome", "yyyy-MM-dd"); }
function isoAdd_(s, n) {
  const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]); d.setDate(d.getDate() + n);
  return Utilities.formatDate(d, "Europe/Rome", "yyyy-MM-dd");
}
function passRows_() {
  const ss = SpreadsheetApp.openById(CONFIG.NOTES_ID), sh = ss.getSheetByName("Passaggi");
  return sh ? rows_(sh, PS_COLS.length) : [];
}
// Inizio e settimane scritti nell'intestazione della scheda ("5 settimane · 16/11/2026 - 20/12/2026")
function sheetDates_(values) {
  // anni impossibili (es. 28/09/2926 per un errore di battitura) = data non letta
  const maxY = new Date().getFullYear() + 2;
  let start = null, weeks = null;
  (values || []).slice(0, 12).forEach(function (row) { (row || []).forEach(function (c) {
    c = String(c || "");
    if (weeks == null) { const w = c.match(/(\d{1,2})\s*settimane/i); if (w) weeks = +w[1]; }
    if (!start) { const d = c.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (d && +d[3] >= 2015 && +d[3] <= maxY) start = d[3] + "-" + ("0" + d[2]).slice(-2) + "-" + ("0" + d[1]).slice(-2); }
  }); });
  return { start: start, weeks: weeks };
}
// Senza registro (schede create prima di questa versione o a mano): la scheda precedente è
// l'altro link più recente di Training Program, con le date lette dalla sua intestazione.
function guessPrev_(a, curId) {
  const others = (a.links || []).filter(function (l) { return l.id !== curId; });
  const p = pickCurrent_(others); if (!p) return null;
  const k = "pd:" + p.id + ":" + (p.gid || ""), cache = CacheService.getScriptCache(), hit = cache.get(k);
  if (hit) return JSON.parse(hit);
  let out = null;
  try {
    const s = readSheet_(p.id, null, 12, 12, p.gid), d = sheetDates_(s.values);
    out = d.start ? { id: p.id, gid: p.gid || null, start: d.start, dur: d.weeks, title: s.title } : null;
  } catch (e) { out = null; }
  try { cache.put(k, JSON.stringify(out), 21600); } catch (e) {}
  return out;
}
// live: scheda che l'atleta sta facendo oggi · next: scheda nuova già pronta che parte più avanti
// prev: scheda appena finita (prima settimana della nuova), per completare gli ultimi feedback
function schedule_(a, reg) {
  const cur = pickCurrent_(a.links || []);
  const live = { id: cur ? cur.id : null, gid: cur ? cur.gid : null, start: a.start, dur: a.dur };
  const t = todayIso_();
  if (!cur || !a.start) return { live: live, next: null, prev: null };
  const after = a.start > t, firstWeek = !after && a.start > isoAdd_(t, -7);
  if (!after && !firstWeek) return { live: live, next: null, prev: null };
  let other = null;
  const rows = reg || passRows_();
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    if (r[1] === a.id && r[7] === cur.id) { other = { id: r[3], gid: r[4] || null, start: r[5], dur: parseInt(r[6], 10) || null }; break; }
  }
  if (!other) other = guessPrev_(a, cur.id);
  if (!other || !other.start || other.id === cur.id) return { live: live, next: null, prev: null };
  const end = other.dur ? isoAdd_(other.start, other.dur * 7) : null;
  // nuova non ancora partita: resta la precedente se è in corso o finita da meno di una settimana
  if (after) return other.start <= t && (!end || end >= isoAdd_(t, -7)) ? { live: other, next: live, prev: null } : { live: live, next: null, prev: null };
  // nuova già partita: la precedente si completa solo se è finita da poco
  return { live: live, next: null, prev: end && end >= isoAdd_(a.start, -7) ? other : null };
}

// Quale foglio del file è la scheda: decidono le date, non i nomi dei fogli.
// Contano solo i fogli con almeno un esercizio (modelli vuoti, Foglio1 e simili esclusi).
// Data di ogni foglio: intestazione ("5 settimane · 21/12/2026 - …"); un solo foglio senza data,
// se Notion ha una "Data inizio" più recente di tutte le altre, prende quella (scheda nuova con "DA DEFINIRE").
// live = in corso oggi · next = nuova con inizio futuro · prev = appena finita (prima settimana della nuova)
function tabByDate_(id, notionStart, gidHint) {
  const cache = CacheService.getScriptCache(), k = "tb3:" + id, hit = cache.get(k);
  let tabs;
  if (hit) tabs = JSON.parse(hit);
  else {
    const ss = SpreadsheetApp.openById(id);
    tabs = ss.getSheets().slice(0, 15).map(function (sh, i) {
      const lr = Math.min(sh.getLastRow(), 60), lc = Math.min(sh.getLastColumn(), 12);
      const v = (lr > 0 && lc > 0) ? sh.getRange(1, 1, lr, lc).getDisplayValues() : [];
      const d = sheetDates_(v);
      return { name: sh.getName(), gid: String(sh.getSheetId()), pos: i, start: d.start || null, weeks: d.weeks || null, ex: hasEx_(v) };
    }).filter(function (x) { return x.ex; });
    try { cache.put(k, JSON.stringify(tabs), 300); } catch (e) {}
  }
  // 2.5 · schede in bozza (create dall'app, non ancora mostrate al cliente): il cliente non le vede
  const hid = hiddenGids_(id);
  tabs = tabs.filter(function (x) { return !hid[x.gid]; });
  // un foglio "MODELLO" senza data non è mai la scheda nuova dell'atleta
  const real = tabs.filter(function (x) { return x.start || !/^\s*(modello|template)\b/i.test(x.name); });
  if (real.length) tabs = real;
  if (!tabs.length) return null;
  const dated = tabs.filter(function (x) { return x.start; }), undated = tabs.filter(function (x) { return !x.start; });
  const maxStart = dated.reduce(function (m, x) { return x.start > m ? x.start : m; }, "");
  const pickU = function () { return undated.filter(function (x) { return x.gid === String(gidHint || ""); })[0] || undated.slice().sort(function (x, y) { return x.pos - y.pos; })[0]; };
  if (undated.length && notionStart && notionStart > maxStart) {
    // scheda nuova con "data inizio DA DEFINIRE": parte dalla Data inizio di Notion
    const u = pickU(); u.start = notionStart; dated.push(u);
  } else if (undated.length && maxStart) {
    // Notion non aggiornato ma la scheda datata è finita: il foglio nuovo senza data parte alla sua fine
    const last = dated.filter(function (x) { return x.start === maxStart; })[0];
    const end = last.weeks ? isoAdd_(last.start, last.weeks * 7) : null;
    if (end && end <= todayIso_()) { const u = pickU(); u.start = end; dated.push(u); }
  }
  if (!dated.length) {
    const g = tabs.filter(function (x) { return x.gid === String(gidHint || ""); })[0];
    return { live: g || tabs[0], next: null, prev: null, newest: true };
  }
  // a parità di data vince il foglio del link Notion, poi quello più a sinistra
  dated.sort(function (x, y) {
    if (x.start !== y.start) return x.start < y.start ? -1 : 1;
    const gx = x.gid === String(gidHint || ""), gy = y.gid === String(gidHint || "");
    if (gx !== gy) return gx ? 1 : -1;
    return y.pos - x.pos;
  });
  const t = todayIso_();
  let li = -1, next = null;
  dated.forEach(function (x, i) { if (x.start <= t) li = i; else if (!next) next = x; });
  if (li < 0) return { live: dated[0], next: null, prev: null, newest: dated.length === 1 };
  const live = dated[li], pv = li > 0 ? dated[li - 1] : null;
  const prev = pv && pv.weeks && live.start > isoAdd_(t, -7) && isoAdd_(pv.start, pv.weeks * 7) >= isoAdd_(live.start, -7) ? pv : null;
  return { live: live, next: next, prev: prev, newest: li === dated.length - 1 };
}

function clientSheet_(c) {
  const a = athleteOne_(c.athleteId);
  a.id = c.athleteId;
  const sig = sigOf_(a.links);
  let P = { live: null, next: null, prev: null };
  try { P = schedule_(a); } catch (e) {}
  // 1) quale FILE: scheda in corso tra più file (registro Passaggi), poi il file riconosciuto dall'app, poi il più recente
  let sheetId = null, tab = null, gid = null;
  if (P.next) { sheetId = P.live.id; gid = P.live.gid; }
  else if (c.pinSheet && c.pinSig === sig) {
    sheetId = c.pinSheet; tab = c.pinTab || null;
    const pl = a.links.filter(function (x) { return x.id === c.pinSheet; })[0];
    gid = pl && pl.gid ? pl.gid : null;
  }
  else { const cur = pickCurrent_(a.links); if (cur) { sheetId = cur.id; gid = cur.gid; } }
  const out = { a: a, sheet: null, start: P.next ? P.live.start : a.start, dur: P.next ? P.live.dur : a.dur,
    next: P.next ? { start: P.next.start, dur: P.next.dur, id: P.next.id, gid: P.next.gid || null } : null, prev: null };
  // 2) quale FOGLIO dentro il file: decidono le date (intestazione e Data inizio di Notion), mai i nomi dei fogli
  let T = null;
  if (!P.next && sheetId) { try { T = tabByDate_(sheetId, a.start, gid); } catch (e) { T = null; } }
  if (T) {
    tab = T.live.name; gid = null;
    // scheda più recente: vale la data più avanti tra Notion e intestazione (Notion vecchio non la riporta indietro)
    if (T.newest && a.start && (!T.live.start || a.start >= T.live.start)) { /* Data inizio e Durata di Notion */ }
    else { out.start = T.live.start || out.start; out.dur = T.live.weeks || out.dur; }
    out.next = T.next ? { start: T.next.start, dur: T.next.weeks || null, id: sheetId, gid: T.next.gid } : null;
  }
  if (!sheetId && !c.pinSheet) return out;
  let s;
  try { s = readSheet_(sheetId || c.pinSheet, sheetId ? tab : c.pinTab, 220, 12, gid, true); }
  catch (e) {
    // link Notion a un file eliminato: usa la scheda che l'app del coach ha riconosciuto
    if (P.next || !c.pinSheet || c.pinSheet === sheetId) throw e;
    s = readSheet_(c.pinSheet, c.pinTab || null, 220, 12, null, true);
  }
  out.sheet = s;
  // il pin segue il foglio letto davvero (serve solo se il file viene eliminato)
  if (c.pinSheet && s.id === c.pinSheet && s.tab !== c.pinTab) {
    try { tab_("Clienti", CL_COLS).getRange(c.row, 8).setNumberFormat("@").setValue(s.tab); } catch (e) {}
  }
  if (out.next) {
    const vis = publishedGid_(out.next.id, out.next.gid);
    if (vis) { try { out.next.sheet = readSheet_(out.next.id, null, 220, 12, vis, true); } catch (e) {} }
  }
  if (T && T.prev) {
    try { out.prev = { sheet: readSheet_(sheetId, T.prev.name, 220, 12, null, true), start: T.prev.start, dur: T.prev.weeks }; } catch (e) {}
  } else if (P.prev) {
    try { out.prev = { sheet: readSheet_(P.prev.id, null, 220, 12, P.prev.gid, true), start: P.prev.start, dur: P.prev.dur }; } catch (e) {}
  }
  return out;
}

// Almeno un esercizio scritto sotto un'intestazione ESERCIZIO (senza: il cliente non vedrebbe la scheda).
// Vale anche "ESERCIZIO - SET x REPS" (template vecchio) se nella stessa riga c'è FEEDBACK, come legge la pagina cliente.
function hasEx_(values) {
  const v = values || [];
  for (let r = 0; r < v.length; r++) {
    const row = v[r] || [];
    const fb = row.some(function (x) { return /FEEDBACK/i.test(String(x || "")); });
    for (let c = 0; c < row.length; c++) {
      const h = String(row[c] || "").trim().toUpperCase();
      if (h !== "ESERCIZIO" && !(fb && /^ESERCIZIO/.test(h))) continue;
      // righe della tabella: fino alla prima riga del tutto vuota
      for (let k = r + 1; k < v.length && (v[k] || []).some(function (x) { return String(x || "").trim(); }); k++) {
        if (String((v[k] || [])[c] || "").trim()) return true;
      }
    }
  }
  return false;
}

const CLIENT_ACTIONS = {
  c_candidatura: function (req) { return candidatura_(req); },
  c_load: function (req) {
    const c = clientByToken_(req.token);
    if (!c || !c.active) return { error: "Link non valido o disattivato. Chiedi al tuo coach un link nuovo.", code: "token" };
    let r = null, err = null, test = null;
    try { r = clientSheet_(c); } catch (e) { err = e; }
    try { test = clientTestData_(c); } catch (e) { test = null; }
    // scheda collegata ma illeggibile: avviso il coach (l'atleta vedrebbe solo il test o un messaggio d'errore)
    try {
      let why = "";
      if (err) why = "errore: " + (err.message || err);
      else if (r && r.sheet && !hasEx_(r.sheet.values)) why = "nel foglio \"" + r.sheet.tab + "\" non trovo esercizi";
      const ck = "warn:" + c.athleteId, cache = CacheService.getScriptCache();
      if (why && !cache.get(ck)) {
        cache.put(ck, "1", 21600);
        MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "Scheda non leggibile dal link di " + c.athleteName,
          c.athleteName + " ha aperto il suo link ma la scheda non si vede (" + why + ").\n" +
          (r && r.sheet ? "File: https://docs.google.com/spreadsheets/d/" + r.sheet.id + "/edit\n" : "") +
          "Controlla il link in Notion (Training Program) e il nome del foglio.");
      }
    } catch (e) {}
    if ((!r || !r.sheet) && !test) {
      if (err) throw err;
      return { error: "La tua scheda non è ancora pronta. Il coach te la manda a breve.", code: "nosheet" };
    }
    const a = r ? r.a : athleteOne_(c.athleteId);
    const pack = function (x) { return { id: x.id, tab: x.tab, title: x.title, values: x.values, links: x.links || {} }; };
    return { name: a.name, start: r ? r.start : a.start, dur: r ? r.dur : a.dur, showFuture: c.showFuture, g: c.gender || "",
      sheet: r && r.sheet ? pack(r.sheet) : null, test: test,
      next: r && r.next ? { start: r.next.start, dur: r.next.dur, sheet: r.next.sheet && hasEx_(r.next.sheet.values) ? pack(r.next.sheet) : null } : null, prev: r && r.prev ? { sheet: pack(r.prev.sheet), start: r.prev.start, dur: r.prev.dur } : null };
  },
  // Test dal link cliente: scrive il risultato nella colonna RISULTATO della prova
  c_test_save: function (req) {
    const c = clientByToken_(req.token);
    if (!c || !c.active) return { error: "Link non valido o disattivato.", code: "token" };
    if (!c.testSheet || c.testSheet !== req.sheetId) return { error: "Il test è cambiato: ricarica la pagina.", code: "changed" };
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    let done = false, cell;
    try {
      const ss = SpreadsheetApp.openById(c.testSheet);
      const sh = (c.testTab && ss.getSheetByName(c.testTab)) || ss.getSheets()[0];
      if (req.tab && sh.getName() !== req.tab) return { error: "Il test è cambiato: ricarica la pagina.", code: "changed" };
      const lr = Math.min(sh.getLastRow(), 120), lc = Math.min(sh.getLastColumn(), 8);
      const v = sh.getRange(1, 1, lr, lc).getDisplayValues();
      const T = testParse_(v), row = Number(req.row), col = Number(req.col);
      let it = null;
      T.groups.forEach(function (g) { g.items.forEach(function (x) { if (x.row === row && x.col === col) it = x; }); });
      if (!it) throw new Error("Prova non trovata nel test");
      cell = String(req.text || "").replace(/[\r\n]+/g, " ").replace(/^[=+\-@]+/, "").trim().slice(0, 600);
      sh.getRange(row, col).setValue(safe_(cell));
      it.res = cell;
      SpreadsheetApp.flush();
      const m = req.meta || {};
      const log = [new Date().toISOString(), c.athleteId, c.athleteName, c.testSheet, sh.getName(), m.group || "", it.name, cell,
        m.rpe == null ? "" : String(m.rpe), m.tec || "", m.skip ? "si" : "", m.why || ""];
      const lg = tab_("TestLog", TL_COLS);
      lg.getRange(lg.getLastRow() + 1, 1, 1, log.length).setNumberFormat("@").setValues([log.map(function (x) { return String(x).slice(0, 600); })]);
      done = T.groups.every(function (g) { return g.items.every(function (x) { return !!String(x.res).trim(); }); });
      if (done && !c.testDone) {
        const cl = tab_("Clienti", CL_COLS);
        clHdr_(cl);
        cl.getRange(c.row, 15).setNumberFormat("@").setValue(new Date().toISOString());
        testCompleted_(c, ss, sh, T);
      }
    } finally { lock.releaseLock(); }
    CacheService.getScriptCache().removeAll(["sh:" + c.testSheet + "::", "sh:" + c.testSheet + ":" + (c.testTab || "") + ":"]);
    return { ok: true, cell: cell, done: done };
  },
  // Scrive la riga della settimana nella cella FEEDBACK dell'esercizio, senza toccare le altre righe
  c_save: function (req) {
    const c = clientByToken_(req.token);
    if (!c || !c.active) return { error: "Link non valido o disattivato.", code: "token" };
    const r0 = clientSheet_(c);
    const pick = [r0.sheet, r0.prev && r0.prev.sheet, r0.next && r0.next.sheet].filter(function (x) { return x && x.id === req.sheetId && x.tab === req.tab; })[0];
    if (!pick) return { error: "La scheda è cambiata: ricarica la pagina.", code: "changed" };
    const r = { sheet: pick };
    const row = Number(req.row), col = Number(req.col), week = Number(req.week);
    if (!(row > 1 && row <= 220 && col >= 1 && col <= 12 && week >= 1 && week <= 12)) throw new Error("Cella non valida");
    let isFb = false;
    for (let i = row - 2; i >= 0 && i >= row - 40; i--) { if (/FEEDBACK/i.test((r.sheet.values[i] || [])[col - 1] || "")) { isFb = true; break; } }
    if (!isFb) throw new Error("Non è una cella di feedback");
    const text = String(req.text || "").replace(/[\r\n]+/g, " ").replace(/^[=+\-@]+/, "").trim().slice(0, 600);
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    let cell;
    try {
      const ss = SpreadsheetApp.openById(r.sheet.id), sh = ss.getSheetByName(r.sheet.tab);
      const rg = sh.getRange(row, col);
      cell = fbWrite_(rg.getDisplayValue(), week, text);
      rg.setValue(cell);
      SpreadsheetApp.flush();
      const m = req.meta || {};
      const log = [new Date().toISOString(), c.athleteId, c.athleteName, r.sheet.id, r.sheet.tab, m.day || "", String(week), m.exercise || "",
        m.rpe == null ? "" : String(m.rpe), m.tec || "", m.pain == null ? "" : String(m.pain), m.skip ? "si" : "", m.why || "", m.nota || ""];
      const lg = tab_("Feedback", FB_COLS);
      lg.getRange(lg.getLastRow() + 1, 1, 1, log.length).setNumberFormat("@").setValues([log.map(function (x) { return String(x).slice(0, 600); })]);
    } finally { lock.releaseLock(); }
    CacheService.getScriptCache().removeAll(["sh:" + r.sheet.id + ":" + r.sheet.tab + ":", "sh:" + r.sheet.id + "::"]);
    if (req.dayDone && c.notify) {
      try {
        MailApp.sendEmail(Session.getEffectiveUser().getEmail(), c.athleteName + " ha chiuso " + (req.meta && req.meta.day || "una giornata") + " · sett. " + week,
          c.athleteName + " ha inviato i feedback di " + (req.meta && req.meta.day || "una giornata") + ", settimana " + week + ".\n\n" + (req.summary || "") +
          "\n\nScheda: https://docs.google.com/spreadsheets/d/" + r.sheet.id + "/edit");
      } catch (e) {}
    }
    return { ok: true, cell: cell };
  }
};

/* ---------- test dal link cliente ---------- */
function clHdr_(sh) {
  const h = sh.getRange(1, 12, 1, 4).getValues()[0];
  if (h[0] !== "testSheet") sh.getRange(1, 12, 1, 4).setValues([["testSheet", "testTab", "testPrev", "testDone"]]);
}
const normT_ = function (s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); };

// Sezioni del test: titolo (TEST 1, TEST 2…), prove con ESERCIZIO, PROTOCOLLO e cella RISULTATO; istruzioni dalle osservazioni generali
function testParse_(v) {
  const out = { groups: [], info: "" };
  const up = function (r) { return (v[r] || []).map(function (x) { return String(x == null ? "" : x).trim().toUpperCase(); }); };
  const isHdr = function (r) { const u = up(r); return u.indexOf("ESERCIZIO") >= 0 && u.some(function (x) { return /^RISULTATO/.test(x); }); };
  for (let r = 0; r < v.length; r++) {
    const u = up(r);
    if (/OSSERVAZIONI GENERALI/.test(u.join(" "))) {
      for (let k = r + 1; k < Math.min(v.length, r + 3); k++) { const f = (v[k] || []).map(String).filter(function (x) { return x.trim(); })[0]; if (f) { out.info = f.trim(); break; } }
      continue;
    }
    if (!isHdr(r)) continue;
    const ei = u.indexOf("ESERCIZIO"), ri = u.findIndex(function (x) { return /^RISULTATO/.test(x); });
    const pi = u.findIndex(function (x) { return /^(PROTOCOLLO|SCHEMA)/.test(x); });
    const ni = u.findIndex(function (x) { return /^NOTE/.test(x); });
    let title = "";
    for (let j = r - 1; j >= 0 && j >= r - 2; j--) { const f = (v[j] || []).map(String).filter(function (x) { return x.trim(); })[0]; if (f) { title = f.trim(); break; } }
    const g = { title: title && title.length <= 40 ? title : "Test " + (out.groups.length + 1), items: [] };
    let k = r + 1;
    for (; k < v.length; k++) {
      if (isHdr(k) || isHdr(k + 1) || /OSSERVAZIONI GENERALI/.test(up(k).join(" "))) break;
      const rr = (v[k] || []).map(function (x) { return String(x == null ? "" : x).trim(); });
      if (!rr[ei]) continue;
      g.items.push({ row: k + 1, col: ri + 1, ncol: ei + 1, name: rr[ei], prot: pi >= 0 ? (rr[pi] || "") : "", note: ni >= 0 && ni !== ri ? (rr[ni] || "") : "", res: rr[ri] || "" });
    }
    if (g.items.length) out.groups.push(g);
    r = k - 1;
  }
  return out;
}

function testRead_(id, tab, withLinks) {
  const ss = SpreadsheetApp.openById(id);
  const sh = (tab && ss.getSheetByName(tab)) || ss.getSheets()[0];
  const lr = Math.min(sh.getLastRow(), 120), lc = Math.min(sh.getLastColumn(), 8);
  const rg = (lr > 0 && lc > 0) ? sh.getRange(1, 1, lr, lc) : null;
  const T = testParse_(rg ? rg.getDisplayValues() : []);
  // link sul nome della prova (es. video dell'esecuzione)
  if (withLinks && rg) {
    const L = cellLinks_(rg);
    T.groups.forEach(function (g) { g.items.forEach(function (x) { const l = L[x.row + "," + x.ncol]; if (l) x.links = l; }); });
  }
  return { ss: ss, sh: sh, T: T };
}

// Test assegnato all'atleta, più i risultati del test precedente (stesso esercizio) per il confronto
function clientTestData_(c) {
  if (!c.testSheet) return null;
  const t = testRead_(c.testSheet, c.testTab || null, true);
  if (!t.T.groups.length) return null;
  const prev = {};
  const take = function (T, when) { T.groups.forEach(function (g) { g.items.forEach(function (x) { const k = normT_(x.name); if (x.res && !prev[k]) prev[k] = { res: x.res, when: when }; }); }); };
  try {
    if (c.testPrev) { const p = c.testPrev.split("|"); const o = testRead_(p[0], p[1] || null); take(o.T, o.sh.getName()); }
    else t.ss.getSheets().forEach(function (s) { if (s.getSheetId() !== t.sh.getSheetId()) { const o = testRead_(c.testSheet, s.getName()); take(o.T, s.getName()); } });
  } catch (e) {}
  return { id: c.testSheet, tab: t.sh.getName(), title: t.ss.getName(), groups: t.T.groups, info: t.T.info, done: c.testDone || "", prev: prev };
}

// L'app del coach assegna un test al link dell'atleta (o lo toglie con off)
function clientTest_(req) {
  if (!req.athleteId) throw new Error("Atleta mancante");
  clientLink_({ athleteId: req.athleteId, athleteName: req.athleteName, create: true });
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = tab_("Clienti", CL_COLS), all = rows_(sh, CL_COLS.length);
    clHdr_(sh);
    for (let i = 0; i < all.length; i++) if (all[i][1] === req.athleteId) {
      const c = clientRow_(all[i], i);
      let vals;
      if (req.off) vals = ["", "", c.testPrev || "", ""];
      else {
        const same = c.testSheet === req.sheetId && (c.testTab || "") === (req.tab || "");
        const prev = c.testSheet && !same ? c.testSheet + "|" + (c.testTab || "") : (c.testPrev || "");
        vals = [req.sheetId || "", req.tab || "", prev, same ? (c.testDone || "") : ""];
      }
      sh.getRange(c.row, 12, 1, 4).setNumberFormat("@").setValues([vals]);
      const n = clientRow_(rows_(sh, CL_COLS.length)[i], i); n.url = clientUrl_(n.token);
      return { client: n };
    }
    throw new Error("Link non trovato");
  } finally { lock.releaseLock(); }
}

// Test finito: mail al coach e status in Notion da "Mandare test/testare" a "Da fare"
function testCompleted_(c, ss, sh, T) {
  const lines = [];
  T.groups.forEach(function (g) { lines.push("", g.title.toUpperCase()); g.items.forEach(function (x) { lines.push("- " + x.name + ": " + x.res); }); });
  let notion = "";
  try {
    const pg = notion_("/v1/pages/" + c.athleteId, "get");
    const P = (pg.json && pg.json.properties) || {};
    if (P["Status programma"] && pt_(P["Status programma"]) === "Mandare test/testare") {
      const r = notion_("/v1/pages/" + c.athleteId, "patch", { properties: { "Status programma": { status: { name: "Da fare" } } } });
      notion = r.code === 200 ? "In Notion lo status è passato a \"Da fare\"." : "";
      CacheService.getScriptCache().remove("athletes");
    }
  } catch (e) {}
  if (c.notify) {
    try {
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(), c.athleteName + " ha completato il test",
        c.athleteName + " ha compilato tutte le prove del test.\n" + lines.join("\n") + "\n\n" + (notion ? notion + "\n\n" : "") +
        "Test: https://docs.google.com/spreadsheets/d/" + ss.getId() + "/edit#gid=" + sh.getSheetId());
    } catch (e) {}
  }
}

// Righe "Sett. 2: …" (template Programmazione) oppure "S2  │  …" (template Serkistraining)
function fbWrite_(cell, w, text) {
  const lines = String(cell || "").replace(/\r/g, "").split("\n");
  const re = new RegExp("^(\\s*(?:Sett\\.?\\s*|S)" + w + "\\s*(?::|│)\\s*)(.*)$");
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(re);
    if (m) { lines[i] = m[1] + text; return lines.join("\n"); }
  }
  const pipe = lines.some(function (l) { return /^\s*S\d+\s*│/.test(l); });
  if (lines.length === 1 && !lines[0].trim()) return (pipe ? "S" + w + "  │  " : "Sett. " + w + ": ") + text;
  lines.push((pipe ? "S" + w + "  │  " : "Sett. " + w + ": ") + text);
  return lines.join("\n");
}

// Prova dall'editor: Esegui → provaPaginaCliente (legge i link creati, non scrive niente)
function provaPaginaCliente() {
  const all = rows_(tab_("Clienti", CL_COLS), CL_COLS.length).map(clientRow_);
  Logger.log("Link cliente: " + all.length);
  all.forEach(function (c) {
    try { const r = clientSheet_(c); Logger.log(c.athleteName + " → " + (r.sheet ? r.sheet.title + " · " + r.sheet.tab : "nessuna scheda") + (c.active ? "" : " (disattivato)")); }
    catch (e) { Logger.log(c.athleteName + " → errore: " + e.message); }
  });
}

/* ---------- mail del mattino ---------- */
// Ogni giorno verso le 6:00 (ora di Roma) manda al coach l'elenco delle cose da fare sulle schede.
// Per attivarla, una volta sola: Esegui → installaMailMattino. Per provarla subito: Esegui → provaMailMattino.
const DIGEST_TO = "s.pretta98@gmail.com";
const APP_URL = "https://serkistraining.github.io/serkis-app/";
// File del logo ufficiale pubblicati con l'app (cartella docs/brand)
const BRAND_URL = APP_URL + "brand/";

function installaMailMattino() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "mailMattino") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("mailMattino").timeBased().atHour(6).nearMinute(0).everyDays(1).inTimezone("Europe/Rome").create();
  Logger.log("Mail del mattino attiva: ogni giorno verso le 6:00 a " + DIGEST_TO);
}
function provaMailMattino() { mailMattino(); Logger.log("Mail di prova inviata a " + DIGEST_TO); }

function mailMattino() {
  const d = digest_();
  MailApp.sendEmail({ to: DIGEST_TO, subject: d.subject, htmlBody: d.html, body: d.text, name: "Serkis Coach" });
}

function romeToday_() {
  const s = Utilities.formatDate(new Date(), "Europe/Rome", "yyyy-MM-dd").split("-");
  return new Date(+s[0], +s[1] - 1, +s[2]);
}
function isoDay_(s) { const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
function addD_(d, n) { const x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
function itD_(d) { return ["dom", "lun", "mar", "mer", "gio", "ven", "sab"][d.getDay()] + " " + ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2); }
function escH_(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

function digest_() {
  const today = romeToday_();
  const list = athletes_({ fresh: true }).athletes.filter(function (a) { return a.status !== "Fine collaborazione"; });
  const S = { scadute: [], ultima: [], arrivo: [], dolore: [], rpe: [], saltati: [], fermi: [], test: [], nuovi: [], problemi: [], pronte: [] };
  list.forEach(function (a) {
    if (a.status === "Mandare test/testare") S.test.push({ a: a, t: "test da fare" });
    if (a.status === "Da fare" || a.status === "In coda") S.nuovi.push({ a: a, t: a.status });
    const R = a.run || a, start = isoDay_(R.start), dur = R.dur;
    if (a.run) S.pronte.push({ a: a, t: "la nuova parte " + itD_(isoDay_(a.start)) + "; fino ad allora l'atleta resta sulla scheda in corso" });
    let week = null;
    if (start) {
      const days = Math.round((today - start) / 864e5);
      week = days < 0 ? 0 : Math.floor(days / 7) + 1;
      if (dur && a.src === "coach" && days >= 0) {
        const end = addD_(start, dur * 7 - 1);
        if (week > dur) S.scadute.push({ a: a, t: "scheda finita " + itD_(end) + " (" + (days - dur * 7 + 1) + " gg fa)" });
        else if (week === dur && !a.run) S.ultima.push({ a: a, t: "ultima settimana, finisce " + itD_(end) + ": la nuova parte " + itD_(addD_(end, 1)) });
        else if (week === dur - 1) S.arrivo.push({ a: a, t: "penultima settimana, finisce " + itD_(end) });
      }
    } else if (a.src === "coach" && a.sheetId) S.problemi.push({ a: a, t: "manca la data di inizio in Notion" });
    if (!a.sheetId) { if (a.src === "coach" && a.status === "In corso") S.problemi.push({ a: a, t: "nessuna scheda collegata in Notion" }); return; }
    if (!week) return;
    let P;
    try {
      const sh = readSheet_(a.run ? a.run.sheetId : a.sheetId, null, 220, 12, a.run ? a.run.gid : a.sheetGid);
      P = SK.parse(sh.values);
    } catch (e) { S.problemi.push({ a: a, t: "non riesco ad aprire la scheda (" + e.message + ")" }); return; }
    if (!P.days.length) return; // formato vecchio: il controllo dei feedback si fa solo sui template nuovi
    const cur = Math.min(week, dur || week), recent = [cur, cur - 1].filter(function (w) { return w >= 1; });
    let lastFb = 0;
    P.days.forEach(function (d) {
      d.items.forEach(function (it) {
        const name = it.name.split("\n")[0];
        for (let w = 1; w <= (dur || 12); w++) if (SK.readFb(it.fb, w)) lastFb = Math.max(lastFb, w);
        recent.forEach(function (w) {
          const s = SK.readFb(it.fb, w); if (!s) return;
          const pm = s.match(/fastidio\s*(\d{1,2})\s*\/\s*10/i);
          const pp = /‖/.test(s) ? s.split(/\s*‖\s*/).map(function (x) { const m = x.match(/^([^:]{1,60}):.*?fastidio\s*(\d{1,2})\s*\/\s*10/i); return m && +m[2] > 0 ? m[1] + " fastidio " + m[2] + "/10" : null; }).filter(Boolean) : [];
          if (pp.length) S.dolore.push({ a: a, t: name + " · sett. " + w + ": " + pp.join(", ") });
          else if ((pm && +pm[1] > 0) || (!pm && /dolor|fastidi|male\b|infortun/i.test(s))) S.dolore.push({ a: a, t: name + " · sett. " + w + ": " + (pm ? "fastidio " + pm[1] + "/10" : s.slice(0, 120)) });
          if (/‖/.test(s)) s.split(/\s*‖\s*/).forEach(function (x) { const m = x.match(/^([^:]{1,60}):\s*SALTATO\s*·?\s*(.*)$/i); if (m) S.saltati.push({ a: a, t: m[1] + " (in " + name + ") saltato in sett. " + w + (m[2] && m[2] !== "—" ? " (" + m[2] + ")" : "") }); });
          if (/^SALTATO/i.test(s)) S.saltati.push({ a: a, t: name + " saltato in sett. " + w + (s.replace(/^SALTATO\s*·?\s*/i, "") ? " (" + s.replace(/^SALTATO\s*·?\s*/i, "") + ")" : "") });
          const nc = s.match(/non chiuso:?\s*([^·‖]*)/i);
          if (nc) S.saltati.push({ a: a, t: name + " non completato in sett. " + w + (nc[1].trim() ? " (" + nc[1].trim() + ")" : "") });
        });
        // RPE 10, oppure sotto 5, per 2 settimane di fila o più, ancora in corso.
        // Superset, jump set e circuiti: controllo esercizio per esercizio (serve scheda.js aggiornato con SK.groupOf)
        const G = SK.groupOf ? SK.groupOf(name) : null;
        (G || [null]).forEach(function (pn, pk) {
          const lab = pn == null ? name : pn + " (in " + name + ")";
          let r10 = 0, rLow = 0;
          for (let w = 1; w <= cur; w++) {
            const s = SK.readFb(it.fb, w), r = SK.rpeOf(pn == null ? s : SK.partOf(s, pn, pk));
            r10 = r === 10 ? r10 + 1 : (r == null ? r10 : 0);
            rLow = (r != null && r < 5) ? rLow + 1 : (r == null ? rLow : 0);
            if (w >= cur - 1 && r != null) {
              if (r === 10 && r10 >= 2) S.rpe.push({ a: a, t: lab + ": RPE 10 per " + r10 + " settimane di fila (fino alla sett. " + w + ")", k: a.id + lab + "h" });
              if (r < 5 && rLow >= 2) S.rpe.push({ a: a, t: lab + ": RPE sotto 5 per " + rLow + " settimane di fila (fino alla sett. " + w + ")", k: a.id + lab + "l" });
            }
          }
        });
      });
    });
    if (cur >= 3 && lastFb <= cur - 2 && !(dur && week > dur)) S.fermi.push({ a: a, t: lastFb ? "ultimo feedback in sett. " + lastFb + ", ora siamo alla " + cur : "nessun feedback, siamo alla sett. " + cur });
  });
  // un solo avviso RPE per esercizio (il più recente)
  const seen = {}; S.rpe = S.rpe.reverse().filter(function (x) { if (seen[x.k]) return false; seen[x.k] = 1; return true; }).reverse();

  const sections = [
    ["Schede scadute", S.scadute, "#B42318"],
    ["Schede da fare per la settimana prossima", S.ultima, "#B42318"],
    ["Dolori e fastidi segnalati", S.dolore, "#B42318"],
    ["RPE da controllare (2+ settimane di fila)", S.rpe, "#8A5C00"],
    ["Esercizi saltati o non completati", S.saltati, "#8A5C00"],
    ["Test da fare", S.test, "#8A5C00"],
    ["Nuovi atleti da impostare", S.nuovi, "#8A5C00"],
    ["Feedback fermi da 2+ settimane", S.fermi, "#4B4945"],
    ["In arrivo (penultima settimana)", S.arrivo, "#4B4945"],
    ["Schede nuove già pronte", S.pronte, "#4B4945"],
    ["Da sistemare in Notion", S.problemi, "#4B4945"]
  ].filter(function (s) { return s[1].length; });
  const urgent = S.scadute.length + S.ultima.length + S.dolore.length + S.rpe.length;
  const giorno = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"][today.getDay()] + " " + today.getDate() + "/" + (today.getMonth() + 1);
  const subject = "Serkis Coach · " + giorno + " · " + (sections.length ? urgent + " cose urgenti" : "niente di urgente");
  const byAthlete = function (items) {
    const g = {}; items.forEach(function (x) { (g[x.a.name] = g[x.a.name] || []).push(x.t); });
    return Object.keys(g).sort(function (x, y) { return x.localeCompare(y, "it"); }).map(function (n) { return { n: n, t: g[n] }; });
  };
  let html = '<div style="font-family:Inter,Arial,sans-serif;max-width:620px;color:#131B2C;font-size:15px;line-height:1.5">' +
    '<div style="background:#131B2C;color:#F5F3EF;padding:20px 20px 16px;border-radius:14px 14px 0 0">' +
    '<img src="' + BRAND_URL + 'logo-orizzontale-per-sfondi-scuri.png" width="150" height="33" alt="Serkistraining" style="display:block;border:0;width:150px;height:auto">' +
    '<div style="margin-top:16px;font-size:16px;font-weight:600">' + escH_(giorno) + '</div></div>' +
    '<div style="border:1px solid #DCD8D0;border-top:0;border-radius:0 0 14px 14px;padding:8px 20px 18px">';
  let text = "Serkis Coach · " + giorno + "\n";
  if (!sections.length) { html += '<p>Niente di urgente oggi: nessuna scheda in scadenza e nessun avviso dai feedback.</p>'; text += "\nNiente di urgente oggi.\n"; }
  sections.forEach(function (s) {
    const g = byAthlete(s[1]);
    html += '<h3 style="margin:18px 0 6px;font-size:15px;color:' + s[2] + '">' + escH_(s[0]) + ' · ' + g.length + '</h3><ul style="margin:0;padding-left:18px">';
    text += "\n" + s[0].toUpperCase() + "\n";
    g.forEach(function (x) {
      html += '<li style="margin:3px 0"><b>' + escH_(x.n) + '</b>: ' + x.t.map(escH_).join("; ") + '</li>';
      text += "- " + x.n + ": " + x.t.join("; ") + "\n";
    });
    html += '</ul>';
  });
  html += '<p style="margin-top:20px"><a href="' + APP_URL + '" style="background:#131B2C;color:#FFFFFF;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:600">Apri Serkis Coach</a></p>' +
    '<p style="font-size:12px;color:#4B4945">I controlli sui feedback valgono per le schede con il template nuovo. Mail automatica dal tuo backend Serkis Coach.</p></div></div>';
  text += "\nApri l'app: " + APP_URL + "\n";
  return { subject: subject, html: html, text: text, counts: sections.map(function (s) { return s[0] + ": " + s[1].length; }) };
}
// Anteprima nel registro, senza mandare la mail
function anteprimaMailMattino() { const d = digest_(); Logger.log(d.subject); Logger.log(d.text); }

// Prova dall'editor: crea una scheda di prova dal template nuovo (5 settimane), mostra intestazione e feedback, poi la sposta nel cestino
function provaTemplateNuovo() {
  const t = templates_().templates.filter(function (x) { return x.kind === "scheda" && /template\s*b\b|giallo/i.test(x.title); })[0];
  Logger.log("Template: " + (t ? t.title : "NON TROVATO"));
  const r = create_({ templateId: t.id, kind: "scheda", title: "PROVA APP da cancellare", name: "Mario Prova", startDate: "2026-11-16", weeks: 5 });
  const sh = SpreadsheetApp.openById(r.id).getSheets()[0], v = sh.getRange(1, 1, 8, 5).getDisplayValues();
  Logger.log("Riga 2: " + v[1].join(" | "));
  Logger.log("Feedback G1: " + JSON.stringify(v[6][4]));
  DriveApp.getFileById(r.id).setTrashed(true);
  Logger.log("File di prova nel cestino");
}

// Prova dall'editor: test online finto assegnato a un cliente finto, compilato come dal telefono; poi cancella tutto (nessuna mail)
function provaTestCliente() {
  const t = templates_().templates.filter(function (x) { return x.kind === "test-online"; })[0];
  const f = create_({ templateId: t.id, kind: "test", title: "PROVA APP test da cancellare", name: "Mario Prova", startDate: "2026-11-16" });
  const ss = SpreadsheetApp.openById(f.id), sh = ss.getSheets()[0];
  const T0 = testParse_(sh.getRange(1, 1, 40, 6).getDisplayValues());
  Logger.log("Sezioni vuote trovate: " + T0.groups.length);
  const v = sh.getRange(1, 1, 40, 6).getDisplayValues();
  let h = []; v.forEach(function (r, i) { if (r[0] === "ESERCIZIO") h.push(i + 1); });
  sh.getRange(h[0] + 1, 1, 2, 2).setValues([["Planche lean", "Tenuta tecnica: registrare i secondi."], ["Pistol squat", "Ripetizioni per gamba; SX e DX."]]);
  sh.getRange(h[1] + 1, 1, 1, 2).setValues([["Pull-up", "Ripetizioni massime."]]);
  SpreadsheetApp.flush();
  const id = "prova" + Date.now();
  const c = clientTest_({ athleteId: id, athleteName: "Mario Prova", sheetId: f.id, tab: f.tab }).client;
  const cl = tab_("Clienti", CL_COLS); cl.getRange(c.row, 6).setValue("no");
  const L = clientTestData_(clientByToken_(c.token));
  Logger.log("Test letto dal cliente: " + L.groups.map(function (g) { return g.title + " (" + g.items.length + ")"; }).join(", ") + " · tab " + L.tab);
  const all = []; L.groups.forEach(function (g) { g.items.forEach(function (x) { all.push(x); }); });
  const texts = ["22″ · RPE 8 · tecnica pulita", "SX 5 rep · DX 7 rep · RPE 7", "NON FATTO · fastidio spalla"];
  let last;
  all.forEach(function (x, k) { last = CLIENT_ACTIONS.c_test_save({ token: c.token, sheetId: f.id, tab: L.tab, row: x.row, col: x.col, text: texts[k], meta: { group: x.g } }); Logger.log(x.name + " → " + last.cell + (last.done ? " · TEST COMPLETATO" : "")); });
  const after = clientByToken_(c.token);
  Logger.log("Segnato completato: " + (after.testDone ? "sì" : "no"));
  Logger.log("Nella colonna RISULTATO: " + sh.getRange(h[0] + 1, 3, 2, 1).getDisplayValues().join(" | "));
  cl.deleteRow(after.row);
  DriveApp.getFileById(f.id).setTrashed(true);
  Logger.log("Pulito: riga cliente cancellata, file nel cestino");
}

/* =====================================================================
 * NUOVO STILE "AVANZAMENTO" SULLE SCHEDE (template, test e schede dei clienti)
 * Cambia solo l'aspetto: colori del brand al posto di oro e marrone, Saira Condensed
 * per titoli ed etichette, logo ufficiale in alto a sinistra. Testi, celle, colonne,
 * feedback e struttura restano identici. Unica eccezione: la scritta "SERKISTRAINING"
 * nell'intestazione, sostituita dal logo.
 *
 *  · provaNuovoStile()      → copia il template nuovo, applica lo stile alla copia e scrive il link
 *  · applicaNuovoStile()    → applica a tutti i file Serkistraining su Drive; se il tempo finisce,
 *                             rilancialo: riparte da dove era arrivato. Alla fine scrive "FINITO".
 *  · applicaNuovoStileReset() → ricomincia da capo
 * ===================================================================== */
const BRAND = {
  notte: "#131B2C", cemento: "#B8B3A9", cementoChiaro: "#DCD8D0", giallo: "#F2C200", grafite: "#4B4945", bianco: "#F5F3EF",
  fontTitoli: "Saira Condensed",
  fontDaSostituire: /^(georgia|montserrat|playfair display|lora|merriweather|oswald|bebas neue|archivo|space grotesk)$/i,
  logoScuri: "logo-orizzontale-per-sfondi-scuri.png",
  logoChiari: "logo-orizzontale-per-sfondi-chiari.png",
  logoAlt: "Logo Serkistraining",
  logoW: 140
};

function hexRgb_(h) { h = h.replace("#", ""); return { red: parseInt(h.substr(0, 2), 16) / 255, green: parseInt(h.substr(2, 2), 16) / 255, blue: parseInt(h.substr(4, 2), 16) / 255 }; }
function colOf_(c) { // {rgbColor} o {red,green,blue} → [r,g,b] 0..1, null se assente
  if (!c) return null; const x = c.rgbColor || c; if (c.themeColor) return null;
  return [x.red || 0, x.green || 0, x.blue || 0];
}
function tone_(rgb) {
  const r = rgb[0], g = rgb[1], b = rgb[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b, sat = mx ? (mx - mn) / mx : 0;
  let hue = 0;
  if (mx !== mn) { if (mx === r) hue = 60 * (((g - b) / (mx - mn)) % 6); else if (mx === g) hue = 60 * ((b - r) / (mx - mn) + 2); else hue = 60 * ((r - g) / (mx - mn) + 4); }
  if (hue < 0) hue += 360;
  const warm = sat >= 0.04 && hue >= 18 && hue <= 70; // oro, marrone, crema
  return { lum: lum, sat: sat, warm: warm, white: mn > 0.995 };
}
// Sfondi: marrone scuro → Notte · oro → Cemento chiaro · crema → Bianco brand o bianco
function mapBg_(rgb) {
  if (!rgb) return null; const t = tone_(rgb);
  if (t.white) return null;
  if (t.lum < 0.3 && (t.warm || t.sat < 0.15)) return BRAND.notte;
  if (!t.warm) return null;
  if (t.sat >= 0.3) return t.lum > 0.45 ? BRAND.cementoChiaro : BRAND.notte;
  if (t.lum > 0.97 && t.sat < 0.05) return "#FFFFFF";
  if (t.lum < 0.9) return BRAND.cementoChiaro;
  return BRAND.bianco;
}
// Testo: su Notte → Bianco · marrone scuro → Notte · oro e grigio-marrone → Grafite
function mapFg_(rgb, bgNew) {
  if (bgNew === BRAND.notte) return BRAND.bianco;
  if (!rgb) return null; const t = tone_(rgb);
  if (!t.warm) return null;
  if (t.lum < 0.3) return BRAND.notte;
  return BRAND.grafite;
}
// Bordi: oro → Notte · crema → Cemento chiaro · marrone → Notte
function mapBorder_(rgb) {
  if (!rgb) return null; const t = tone_(rgb);
  if (!t.warm) return null;
  if (t.sat >= 0.3 || t.lum < 0.3) return BRAND.notte;
  return BRAND.cementoChiaro;
}
function sheetsApi_(method, path, body) {
  const r = UrlFetchApp.fetch("https://sheets.googleapis.com/v4/spreadsheets/" + path, {
    method: method, contentType: "application/json", payload: body ? JSON.stringify(body) : null,
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() }, muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) throw new Error("Sheets API " + r.getResponseCode() + ": " + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText());
}
const LOGO_BLOBS_ = {};
function logoBlob_(name) {
  if (!LOGO_BLOBS_[name]) LOGO_BLOBS_[name] = UrlFetchApp.fetch(BRAND_URL + name).getBlob().setName(name);
  return LOGO_BLOBS_[name];
}

// Applica lo stile a un file. Ritorna il numero di fogli cambiati.
function stileFile_(id) {
  const fields = "sheets(properties(sheetId,title),data(startRow,startColumn,rowData(values(formattedValue,userEnteredFormat(backgroundColor,backgroundColorStyle,textFormat(foregroundColor,foregroundColorStyle,fontFamily),borders)))))";
  const meta = sheetsApi_("get", id + "?fields=" + encodeURIComponent("sheets.properties(sheetId,title)"));
  const ss = SpreadsheetApp.openById(id);
  let changed = 0;
  meta.sheets.forEach(function (shm) {
    const title = shm.properties.title, sid = shm.properties.sheetId;
    const g = sheetsApi_("get", id + "?includeGridData=true&ranges=" + encodeURIComponent("'" + title.replace(/'/g, "''") + "'!A1:Z300") + "&fields=" + encodeURIComponent(fields));
    const rows = (((g.sheets || [])[0] || {}).data || [{}])[0].rowData || [];
    // solo fogli Serkistraining: la scritta del brand nelle prime righe
    let brandRow = -1, brandCol = -1;
    for (let r = 0; r < Math.min(rows.length, 4) && brandRow < 0; r++) {
      const vs = rows[r].values || [];
      for (let c = 0; c < vs.length; c++) if (/SERKISTRAINING/i.test(vs[c].formattedValue || "")) { brandRow = r; brandCol = c; break; }
    }
    if (brandRow < 0) return;
    const req = []; let brandBg = null;
    rows.forEach(function (row, r) {
      (row.values || []).forEach(function (v, c) {
        const f = v.userEnteredFormat; if (!f) return;
        const tf = f.textFormat || {}, uf = {}, mask = [];
        const bgNew = mapBg_(colOf_(f.backgroundColorStyle || f.backgroundColor));
        if (bgNew) { uf.backgroundColorStyle = { rgbColor: hexRgb_(bgNew) }; mask.push("userEnteredFormat.backgroundColorStyle"); }
        if (r === brandRow && c === brandCol) brandBg = bgNew || null;
        const fgNew = mapFg_(colOf_(tf.foregroundColorStyle || tf.foregroundColor), bgNew);
        uf.textFormat = {};
        if (fgNew) { uf.textFormat.foregroundColorStyle = { rgbColor: hexRgb_(fgNew) }; mask.push("userEnteredFormat.textFormat.foregroundColorStyle"); }
        if (tf.fontFamily && BRAND.fontDaSostituire.test(tf.fontFamily)) { uf.textFormat.fontFamily = BRAND.fontTitoli; mask.push("userEnteredFormat.textFormat.fontFamily"); }
        if (f.borders) {
          let bc = false; const nb = {};
          ["top", "bottom", "left", "right"].forEach(function (k) {
            const b = f.borders[k]; if (!b) return;
            const m = mapBorder_(colOf_(b.colorStyle || b.color));
            nb[k] = { style: b.style, colorStyle: m ? { rgbColor: hexRgb_(m) } : (b.colorStyle || { rgbColor: b.color || {} }) };
            if (m) bc = true;
          });
          if (bc) { uf.borders = nb; mask.push("userEnteredFormat.borders"); }
        }
        if (!mask.length) return;
        req.push({ updateCells: { rows: [{ values: [{ userEnteredFormat: uf }] }], fields: mask.join(","), start: { sheetId: sid, rowIndex: r, columnIndex: c } } });
      });
    });
    // la scritta SERKISTRAINING lascia il posto al logo
    const old = String(rows[brandRow].values[brandCol].formattedValue || "");
    const rest = old.replace(/SERKISTRAINING/ig, "").replace(/^[\s·─—–\-|│]+|[\s·─—–\-|│]+$/g, "").trim();
    req.push({ updateCells: { rows: [{ values: [{ userEnteredValue: { stringValue: rest }, userEnteredFormat: { horizontalAlignment: rest ? "RIGHT" : "LEFT", padding: { right: 16 } } }] }],
      fields: "userEnteredValue,userEnteredFormat.horizontalAlignment,userEnteredFormat.padding", start: { sheetId: sid, rowIndex: brandRow, columnIndex: brandCol } } });
    req.push({ updateDimensionProperties: { range: { sheetId: sid, dimension: "ROWS", startIndex: brandRow, endIndex: brandRow + 1 }, properties: { pixelSize: 64 }, fields: "pixelSize" } });
    sheetsApi_("post", id + ":batchUpdate", { requests: req });
    // logo sopra la griglia, in alto a sinistra; spazio libero ≥ altezza di una lettera
    const sh = ss.getSheetByName(title);
    sh.getImages().forEach(function (im) { if (im.getAltTextTitle() === BRAND.logoAlt) im.remove(); });
    const dark = brandBg === BRAND.notte;
    const h = Math.round(BRAND.logoW * 437 / 2000);
    const img = sh.insertImage(logoBlob_(dark ? BRAND.logoScuri : BRAND.logoChiari), 1, brandRow + 1, 16, Math.round((64 - h) / 2));
    img.setWidth(BRAND.logoW).setHeight(h).setAltTextTitle(BRAND.logoAlt).setAltTextDescription("Serkistraining");
    changed++;
  });
  SpreadsheetApp.flush();
  return changed;
}

function fileDaRestyle_() {
  const ids = {}, out = [];
  const add = function (f) { if (!ids[f.getId()] && !/ARCHIVIO/i.test(f.getName())) { ids[f.getId()] = 1; out.push({ id: f.getId(), name: f.getName() }); } };
  const it = DriveApp.searchFiles('fullText contains "SERKISTRAINING" and mimeType = "application/vnd.google-apps.spreadsheet" and trashed = false');
  while (it.hasNext()) add(it.next());
  templates_().templates.forEach(function (t) { try { add(DriveApp.getFileById(t.id)); } catch (e) {} });
  athletes_({}).athletes.forEach(function (a) { (a.sheetLinks || []).forEach(function (l) { try { add(DriveApp.getFileById(l.id)); } catch (e) {} }); });
  return out;
}
function applicaNuovoStile() {
  const props = PropertiesService.getScriptProperties(), t0 = Date.now();
  const done = JSON.parse(props.getProperty("STILE_DONE") || "{}");
  const list = fileDaRestyle_();
  let n = 0, skip = 0, err = 0;
  for (let i = 0; i < list.length; i++) {
    const f = list[i]; if (done[f.id]) continue;
    if (Date.now() - t0 > 270000) { Logger.log("Tempo finito: rilancia applicaNuovoStile per continuare. Fatti finora: " + Object.keys(done).length + "/" + list.length); return; }
    try { const k = stileFile_(f.id); if (k) n++; else skip++; Logger.log((k ? "OK  " : "--  ") + f.name + (k ? " (" + k + " fogli)" : " (non è un foglio Serkistraining)")); }
    catch (e) { err++; Logger.log("ERRORE " + f.name + ": " + e.message); }
    done[f.id] = 1; props.setProperty("STILE_DONE", JSON.stringify(done));
  }
  Logger.log("FINITO · file aggiornati: " + n + " · saltati: " + skip + " · errori: " + err);
}
function applicaNuovoStileReset() { PropertiesService.getScriptProperties().deleteProperty("STILE_DONE"); Logger.log("ok, si ricomincia da capo"); }
function provaNuovoStile() {
  const t = templates_().templates.filter(function (x) { return x.kind === "scheda" && /template\s*b\b|giallo/i.test(x.title); })[0];
  const copy = DriveApp.getFileById(t.id).makeCopy("PROVA STILE da cancellare");
  Logger.log("Fogli aggiornati: " + stileFile_(copy.getId()));
  Logger.log("Apri la copia: " + copy.getUrl());
}


/* ---------- candidature dal questionario ---------- */
// Pagina pubblica: serkistraining.github.io/serkis-app/candidatura/
// Ogni candidatura va nel foglio "Candidature" del file SERKIS APP — Note e arriva una mail a DIGEST_TO.
const CAND_HEAD = ["Data", "Etichetta", "Nome", "WhatsApp", "Instagram", "Motivo", "Obiettivi", "Obiettivi · nota", "Esperienza", "Infortuni", "Infortuni · dettagli", "Giorni/sett.", "Dove si allena", "Call", "Consenso", "Stato"];
function candSheet_() {
  const ss = SpreadsheetApp.openById(CONFIG.NOTES_ID);
  let sh = ss.getSheetByName("Candidature");
  if (!sh) {
    sh = ss.insertSheet("Candidature");
    sh.getRange(1, 1, 1, CAND_HEAD.length).setValues([CAND_HEAD]).setFontWeight("bold").setBackground("#131B2C").setFontColor("#F5F3EF");
    sh.setFrozenRows(1);
    sh.getRange("A:P").setNumberFormat("@").setWrap(true).setVerticalAlignment("top");
    sh.setColumnWidths(1, CAND_HEAD.length, 150);
  }
  return sh;
}
function candidatura_(req) {
  const d = req.data || {};
  // Filtro anti-spam: campo nascosto compilato o invio in meno di 8 secondi → risposta ok, ma non salvo nulla
  if (req.hp || (req.ms && req.ms < 8000)) return { ok: true };
  const s = function (v, n) { return String(v == null ? "" : v).replace(/^[=+\-@]/, "'$&").slice(0, n || 300); };
  const L = function (v) { return (Array.isArray(v) ? v : []).map(function (x) { return s(x, 60); }).join(", "); };
  if (!s(d.nome).trim() || String(d.whatsapp || "").replace(/\D/g, "").length < 8 || d.consenso !== true) return { error: "Mancano nome, WhatsApp o consenso." };
  const tag = { forza: "FORZA", corr: "CORRETTIVO", entrambi: "FORZA + CORRETTIVO" }[d.motivoKey] || "DA CAPIRE IN CALL";
  const when = Utilities.formatDate(new Date(), "Europe/Rome", "dd/MM/yyyy HH:mm");
  const row = [when, tag, s(d.nome, 80), s(d.whatsapp, 30), s(d.instagram, 60), s(d.motivo, 60), L(d.obiettivi), s(d.obiettiviNota, 600),
    s(d.esperienza, 60), s(d.infortuni, 60), s(d.infortuniNota, 800), s(d.giorni, 4), L(d.dove), L(d.call), "Sì · " + when, "Da contattare"];
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { candSheet_().appendRow(row); } finally { lock.releaseLock(); }
  try {
    const wa = String(d.whatsapp || "").replace(/\D/g, "").replace(/^00/, "");
    const waNum = wa.length === 10 && wa[0] === "3" ? "39" + wa : wa;
    const lines = [["Motivo", row[5]], ["Obiettivi", [row[6], row[7]].filter(String).join(" · ")], ["Esperienza", row[8]],
      ["Infortuni", [row[9], row[10]].filter(String).join(" · ")], ["Tempo", row[11] + " giorni · " + row[12]], ["Call", row[13]],
      ["Contatti", [row[2], row[3], row[4]].filter(String).join(" · ")]];
    const esc = function (x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    const html = '<div style="font-family:Arial,sans-serif;max-width:560px;color:#131B2C">' +
      '<div style="display:inline-block;padding:4px 12px;border-radius:99px;background:#131B2C;color:#F5F3EF;font-weight:bold;font-size:13px">' + tag + '</div>' +
      '<h2 style="margin:12px 0 4px">' + esc(row[2]) + '</h2><table style="border-collapse:collapse;font-size:14px">' +
      lines.map(function (l) { return '<tr><td style="padding:6px 14px 6px 0;color:#6B6862;vertical-align:top;white-space:nowrap">' + l[0] + '</td><td style="padding:6px 0">' + esc(l[1] || "—") + '</td></tr>'; }).join("") +
      '</table><p style="margin-top:18px"><a href="https://wa.me/' + waNum + '" style="display:inline-block;padding:10px 16px;border-radius:12px;background:#F2C200;color:#131B2C;font-weight:bold;text-decoration:none">Scrivi su WhatsApp</a>' +
      ' &nbsp; <a href="https://docs.google.com/spreadsheets/d/' + CONFIG.NOTES_ID + '" style="color:#131B2C">Apri le candidature</a></p></div>';
    MailApp.sendEmail({ to: DIGEST_TO, subject: "Nuova candidatura · " + tag + " · " + row[2], htmlBody: html,
      body: lines.map(function (l) { return l[0] + ": " + l[1]; }).join("\n"), name: "Serkis Coach" });
  } catch (e) { }
  return { ok: true };
}
// Prova dall'editor: Esegui → provaCandidatura (scrive una riga di prova e manda la mail)
function provaCandidatura() {
  Logger.log(JSON.stringify(candidatura_({ ms: 60000, data: { nome: "Prova Questionario", whatsapp: "+39 333 0000000", motivoKey: "forza", motivo: "Forza e calisthenics",
    obiettivi: ["Street lifting"], esperienza: "Da 6 mesi a 2 anni", infortuni: "No, niente", giorni: "3", dove: ["Parchetto"], call: ["Sera"], consenso: true } })));
}


/* ---------- 2.2 · dall'app senza aprire Notion e Fogli ---------- */
// Stato e durata della scheda in Notion; test segnato come fatto nel registro Clienti
function athleteSet_(req) {
  if (!req.athleteId) throw new Error("Atleta mancante");
  const out = { ok: true };
  const props = {};
  if (req.status) props[req.src === "vf" ? "Stato" : "Status programma"] = { status: { name: String(req.status) } };
  if (req.weeks && req.src !== "vf") {
    const w = Math.max(1, Math.min(16, parseInt(req.weeks, 10)));
    const map = { 4: "4 sett", 5: "5 set", 6: "6 set", 8: "8 set" };
    props["Durata scheda"] = { select: { name: map[w] || (w + " set") } };
  }
  if (req.start && /^\d{4}-\d{2}-\d{2}$/.test(String(req.start))) props[req.src === "vf" ? "Inizio programma" : "Data inizio"] = { date: { start: String(req.start) } };
  if (Object.keys(props).length) {
    let r = notion_("/v1/pages/" + req.athleteId, "patch", { properties: props });
    // "Stato" delle pagine Kineva può essere una select invece di uno status
    if (r.code !== 200 && req.src === "vf" && props["Stato"]) r = notion_("/v1/pages/" + req.athleteId, "patch", { properties: { "Stato": { select: { name: String(req.status) } } } });
    if (r.code !== 200) throw notionErr_(r);
    CacheService.getScriptCache().remove("athletes");
  }
  // intestazione della scheda in corso ("6 settimane · 21/12/2026 - 31/01/2027") allineata a inizio e durata
  if (req.header && req.header.sheetId && req.header.start && req.header.weeks) {
    try { out.header = periodSync_(req.header.sheetId, req.header.gid, req.header.tab, req.header.start, req.header.weeks); } catch (e) { out.header = { error: e.message }; }
  }
  if (req.testDone != null) {
    clientLink_({ athleteId: req.athleteId, athleteName: req.athleteName, create: true });
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const sh = tab_("Clienti", CL_COLS), all = rows_(sh, CL_COLS.length);
      clHdr_(sh);
      for (let i = 0; i < all.length; i++) if (all[i][1] === req.athleteId) {
        sh.getRange(i + 2, 15).setNumberFormat("@").setValue(req.testDone ? new Date().toISOString() : "");
        const n = clientRow_(rows_(sh, CL_COLS.length)[i], i); n.url = clientUrl_(n.token); out.client = n;
        break;
      }
    } finally { lock.releaseLock(); }
  }
  return out;
}

// Giornata segnata come fatta dal coach: una riga nel foglio Feedback, come quando la chiude l'atleta
function dayMark_(req) {
  if (!req.athleteId || !req.day || !req.week) throw new Error("Dati mancanti");
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = tab_("Feedback", FB_COLS);
    const MARK = "Segnata dal coach";
    if (req.undo) {
      const all = rows_(sh, FB_COLS.length);
      for (let i = all.length - 1; i >= 0; i--) {
        const r = all[i];
        if (r[1] === req.athleteId && String(r[6]) === String(req.week) && r[5] === req.day && r[13] === MARK) sh.deleteRow(i + 2);
      }
      return { ok: true };
    }
    const at = req.date ? String(req.date).slice(0, 10) + "T12:00:00.000Z" : new Date().toISOString();
    const row = [at, req.athleteId, req.athleteName || "", req.sheetId || "", req.tab || "", req.day, String(req.week), "", "", "", "", "", "", MARK];
    sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat("@").setValues([row]);
    const o = {}; FB_COLS.forEach(function (k, j) { o[k] = row[j]; });
    return { entry: o };
  } finally { lock.releaseLock(); }
}


/* ---------- 2.5 · gestione con Simo, bozze nello stesso file, inizio scheda ---------- */
// Foglio "Gestione" nel file note: di chi è l'atleta (solo mia / con Simo), chi ha mandato il link, come ci siamo divisi
const GE_COLS = ["athleteId", "athleteName", "own", "linkBy", "split", "updatedAt"];
function gestRows_() {
  const ss = SpreadsheetApp.openById(CONFIG.NOTES_ID), sh = ss.getSheetByName("Gestione");
  if (!sh) return [];
  return rows_(sh, GE_COLS.length).map(function (r) { const o = {}; GE_COLS.forEach(function (k, j) { o[k] = r[j]; }); return o; });
}
function gestSet_(req) {
  if (!req.athleteId) throw new Error("Atleta mancante");
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = tab_("Gestione", GE_COLS), all = rows_(sh, GE_COLS.length);
    let i = all.findIndex(function (r) { return r[0] === req.athleteId; });
    const cur = i >= 0 ? all[i] : [req.athleteId, req.athleteName || "", "solo", "", "", ""];
    const row = [req.athleteId, req.athleteName || cur[1],
      req.own === "simo" || req.own === "solo" ? req.own : cur[2],
      req.linkBy === "me" || req.linkBy === "simo" || req.linkBy === "" ? req.linkBy : cur[3],
      req.split != null ? String(req.split).slice(0, 2000).replace(/^(?=[=+\-@])/, " ") : cur[4],
      new Date().toISOString()];
    const at = i >= 0 ? i + 2 : sh.getLastRow() + 1;
    sh.getRange(at, 1, 1, row.length).setNumberFormat("@").setValues([row]);
    const o = {}; GE_COLS.forEach(function (k, j) { o[k] = row[j]; });
    return { gest: o };
  } finally { lock.releaseLock(); }
}

// Foglio "Bozze": schede create come foglio nuovo nel file del cliente. Finché non le mostri, il link cliente non le vede.
const BZ_COLS = ["athleteId", "athleteName", "sheetId", "gid", "tab", "kind", "start", "weeks", "createdAt", "mine", "simo", "publishedAt", "prevStart", "prevDur"];
function draftRows_() {
  const ss = SpreadsheetApp.openById(CONFIG.NOTES_ID), sh = ss.getSheetByName("Bozze");
  if (!sh) return [];
  return rows_(sh, BZ_COLS.length).map(function (r, i) { const o = {}; BZ_COLS.forEach(function (k, j) { o[k] = r[j]; }); o.row = i + 2; return o; });
}
function hiddenGids_(sheetId) {
  const out = {};
  try { draftRows_().forEach(function (d) { if (d.sheetId === sheetId && !d.publishedAt) out[String(d.gid)] = true; }); } catch (e) {}
  return out;
}
// Codice del foglio dichiarato visibile al cliente ("Mostra al cliente"); senza gid basta un foglio visibile di quel file
function publishedGid_(sheetId, gid) {
  try {
    const d = draftRows_().filter(function (x) { return x.sheetId === sheetId && x.publishedAt && (!gid || String(x.gid) === String(gid)); }).pop();
    return d ? String(d.gid) : null;
  } catch (e) { return null; }
}
// Copia il primo foglio del template dentro il file che il cliente ha già (stesso link in Notion)
function createInto_(req) {
  const dest = SpreadsheetApp.openById(req.intoId);
  const src = SpreadsheetApp.openById(req.templateId).getSheets()[0];
  const sh = src.copyTo(dest);
  let name = String(req.tabName || (req.kind === "test" ? itDate_(req.startDate) : "Nuova scheda")).replace(/[\[\]*?:\/\\]/g, "-").slice(0, 90).trim() || "Nuova scheda";
  if (dest.getSheetByName(name)) name = (name + " · " + itDate_(req.startDate)).slice(0, 95);
  if (dest.getSheetByName(name)) name = (name + " " + Utilities.formatDate(new Date(), "Europe/Rome", "HHmmss")).slice(0, 99);
  sh.setName(name);
  dest.setActiveSheet(sh); dest.moveActiveSheet(1);
  fillNew_(sh, req);
  SpreadsheetApp.flush();
  const gid = String(sh.getSheetId());
  let draft = null;
  if (req.kind === "scheda" && !req.visible) {
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const lg = tab_("Bozze", BZ_COLS);
      const row = [req.athleteId || "", req.name || "", req.intoId, gid, name, "scheda", String(req.startDate || "").slice(0, 10), String(req.weeks || ""),
        new Date().toISOString(), "", "", "", "", ""];
      lg.getRange(lg.getLastRow() + 1, 1, 1, row.length).setNumberFormat("@").setValues([row]);
      draft = {}; BZ_COLS.forEach(function (k, j) { draft[k] = row[j]; }); draft.row = lg.getLastRow();
    } finally { lock.releaseLock(); }
  }
  CacheService.getScriptCache().removeAll(["tb3:" + req.intoId, "sh:" + req.intoId + "::", "athletes"]);
  return { id: req.intoId, url: dest.getUrl() + "#gid=" + gid, tab: name, gid: gid, notion: { skipped: true, sameFile: true }, draft: draft };
}
// Spunte "mia parte / parte di Simo" e "Mostra al cliente" (publish) o "Nascondi di nuovo" (unpublish).
// Mostrando una scheda nuova, Data inizio e Durata in Notion passano a quelle della scheda; nascondendola tornano come prima.
function draftSet_(req) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = tab_("Bozze", BZ_COLS), all = draftRows_();
    let d = all.filter(function (x) { return x.sheetId === req.sheetId && String(x.gid) === String(req.gid); })[0];
    const info = planTabs_(req.sheetId).filter(function (x) { return x.gid === String(req.gid); })[0];
    if (!d && req.athleteId && info) {
      const row = [req.athleteId, req.athleteName || "", req.sheetId, String(req.gid), info.name, "scheda", info.start || "", String(info.weeks || ""), new Date().toISOString(), "", "", "", "", ""];
      sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat("@").setValues([row]);
      d = draftRows_().filter(function (x) { return x.sheetId === req.sheetId && String(x.gid) === String(req.gid); })[0];
    }
    if (!d) throw new Error("Bozza non trovata");
    if (info && info.start && (info.start !== d.start || String(info.weeks || "") !== d.weeks)) {
      d.start = info.start; d.weeks = String(info.weeks || d.weeks);
      sh.getRange(d.row, 7, 1, 2).setNumberFormat("@").setValues([[d.start, d.weeks]]);
    }
    const yn = function (v) { return v ? "si" : ""; };
    if (req.mine != null) sh.getRange(d.row, 10).setValue(yn(req.mine));
    if (req.simo != null) sh.getRange(d.row, 11).setValue(yn(req.simo));
    let notion = null;
    if (req.publish === true && !d.publishedAt) {
      const pg = notion_("/v1/pages/" + d.athleteId, "get");
      const P0 = pg.code === 200 ? (pg.json.properties || {}) : {};
      const vf = !!P0["Scheda"] && !P0["Training Program"];
      sh.getRange(d.row, 13, 1, 2).setNumberFormat("@").setValues([[pt_(vf ? P0["Inizio programma"] : P0["Data inizio"]) || "", vf ? "" : (pt_(P0["Durata scheda"]) || "")]]);
      sh.getRange(d.row, 12).setValue(new Date().toISOString());
      if (d.start && pg.code === 200) {
        try { athleteSet_({ athleteId: d.athleteId, src: vf ? "vf" : "coach", start: d.start, weeks: vf ? null : d.weeks }); notion = { ok: true }; } catch (e) { notion = { error: e.message }; }
      }
    } else if (req.publish === false && d.publishedAt) {
      sh.getRange(d.row, 12).setValue("");
      if (d.prevStart) {
        try {
          const pg = notion_("/v1/pages/" + d.athleteId, "get"), P0 = pg.code === 200 ? (pg.json.properties || {}) : {};
          const vf = !!P0["Scheda"] && !P0["Training Program"];
          athleteSet_({ athleteId: d.athleteId, src: vf ? "vf" : "coach", start: d.prevStart.slice(0, 10), weeks: vf ? null : (parseInt(d.prevDur, 10) || null) }); notion = { ok: true };
        } catch (e) { notion = { error: e.message }; }
      }
    }
    CacheService.getScriptCache().removeAll(["tb3:" + d.sheetId, "athletes"]);
    const n = draftRows_().filter(function (x) { return x.row === d.row; })[0];
    return { draft: n, notion: notion };
  } finally { lock.releaseLock(); }
}
// Fogli di un file con data in intestazione, esercizi sì/no e stato bozza (per la pagina atleta)
function fileTabs_(req) {
  const ss = SpreadsheetApp.openById(req.sheetId);
  const dr = {}; draftRows_().forEach(function (d) { if (d.sheetId === req.sheetId) dr[String(d.gid)] = d; });
  const tabs = ss.getSheets().slice(0, 20).map(function (sh, i) {
    const lr = Math.min(sh.getLastRow(), 60), lc = Math.min(sh.getLastColumn(), 12);
    const v = (lr > 0 && lc > 0) ? sh.getRange(1, 1, lr, lc).getDisplayValues() : [];
    const dt = sheetDates_(v), gid = String(sh.getSheetId());
    return { name: sh.getName(), gid: gid, pos: i, start: dt.start, weeks: dt.weeks, ex: hasEx_(v), draft: dr[gid] || null };
  });
  return { id: req.sheetId, title: ss.getName(), url: ss.getUrl(), tabs: tabs };
}
// Riscrive la riga del periodo nell'intestazione della scheda (template nuovo: "N settimane · …"; vecchio: cella accanto a PERIODO)
function periodSync_(sheetId, gid, tab, start, weeks) {
  const ss = SpreadsheetApp.openById(sheetId), all = ss.getSheets();
  const sh = (gid && all.filter(function (x) { return String(x.getSheetId()) === String(gid); })[0]) || (tab && ss.getSheetByName(tab)) || all[0];
  const lr = Math.min(sh.getLastRow(), 12), lc = Math.min(sh.getLastColumn(), 12);
  if (lr < 1 || lc < 1) return { ok: false };
  const v = sh.getRange(1, 1, lr, lc).getDisplayValues(), txt = periodo_({ weeks: weeks, startDate: start });
  for (let r = 0; r < v.length; r++) for (let c = 0; c < v[r].length; c++) {
    const t = String(v[r][c] || "").trim();
    if (/\d{1,2}\s*settimane/i.test(t) && /\d{1,2}\/\d{1,2}\/\d{4}|definir/i.test(t) || /^N settimane/i.test(t)) { sh.getRange(r + 1, c + 1).setValue(txt); return done(); }
    if (t.toUpperCase() === "PERIODO" && c + 1 < lc) { sh.getRange(r + 1, c + 2).setValue(txt); return done(); }
  }
  // Altri formati: durata e data in celle separate ("6 settimane" e "16/11/2026", oppure "DATA: …" e "DURATA SCHEDA: 6 settimane")
  let wc = null, dc = null; const day = itDate_(start);
  for (let r = 0; r < v.length; r++) for (let c = 0; c < v[r].length; c++) {
    const t = String(v[r][c] || "").trim();
    if (!wc && /^(durata[^:]*:\s*)?\d{1,2}\s*settimane$/i.test(t)) wc = [r + 1, c + 1, t.replace(/\d{1,2}\s*settimane/i, weeks + " settimane")];
    if (!dc && /^(data[^:]*:\s*)?\d{1,2}\/\d{1,2}\/\d{4}$/i.test(t)) dc = [r + 1, c + 1, t.replace(/\d{1,2}\/\d{1,2}\/\d{4}/, day)];
    if (!dc && /^data[^:]*:$/i.test(t)) dc = [r + 1, c + 1, t + " " + day];
  }
  if (wc && !dc) { sh.getRange(wc[0], wc[1]).setNumberFormat("@").setValue(txt); return done(); }
  if (dc) { // testo, non data: così il formato del foglio non scambia giorno e mese
    sh.getRange(dc[0], dc[1]).setNumberFormat("@").setValue(dc[2]);
    if (wc) sh.getRange(wc[0], wc[1]).setNumberFormat("@").setValue(wc[2]);
    return done();
  }
  return { ok: false, why: "riga del periodo non trovata" };
  function done() { SpreadsheetApp.flush(); CacheService.getScriptCache().removeAll(["tb3:" + sheetId, "sh:" + sheetId + "::", "sh:" + sheetId + "::" + String(sh.getSheetId())]); return { ok: true, tab: sh.getName() }; }
}

/* ---------- 2.7 · inizio e durata: un solo comando aggiorna tutto ---------- */
// Fogli con esercizi di un file, con inizio e settimane letti ora dall'intestazione (senza cache)
function planTabs_(sheetId) {
  return SpreadsheetApp.openById(sheetId).getSheets().slice(0, 20).map(function (sh, i) {
    const lr = Math.min(sh.getLastRow(), 60), lc = Math.min(sh.getLastColumn(), 12);
    const v = (lr > 0 && lc > 0) ? sh.getRange(1, 1, lr, lc).getDisplayValues() : [], d = sheetDates_(v);
    return { sheetId: sheetId, name: sh.getName(), gid: String(sh.getSheetId()), pos: i, start: d.start, weeks: d.weeks, ex: hasEx_(v) };
  }).filter(function (x) { return x.ex; });
}
function daysBetween_(a, b) {
  const p = function (s) { const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); return Date.UTC(+m[1], +m[2] - 1, +m[3]); };
  return Math.round((p(b) - p(a)) / 864e5);
}
// Cambia inizio e/o durata di una scheda. Aggiorna: intestazione del foglio, schede successive non ancora partite
// (si spostano di altrettanti giorni, mai sopra quella prima), Bozze, Passaggi e Notion (= la scheda visibile più recente).
// I feedback restano nella loro settimana: non vengono mai toccati.
function planSet_(req) {
  const isoOk = /^\d{4}-\d{2}-\d{2}$/;
  if (!req.athleteId || !req.sheetId || !isoOk.test(String(req.start))) throw new Error("Dati mancanti");
  const weeks = Math.max(1, Math.min(16, parseInt(req.weeks, 10) || 0));
  if (!parseInt(req.weeks, 10)) throw new Error("Durata mancante");
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const t = todayIso_(), a = athleteOne_(req.athleteId), moved = [];
    let all = planTabs_(req.sheetId);
    const cur = pickCurrent_(a.links || []);
    // scheda nuova in un altro file (quello collegato in Notion)
    if (cur && cur.id !== req.sheetId) { try { all = all.concat(planTabs_(cur.id)); } catch (e) {} }
    const mine = all.filter(function (x) { return x.sheetId === req.sheetId; });
    const tg = mine.filter(function (x) { return x.gid === String(req.gid || ""); })[0] || (mine.length === 1 ? mine[0] : null);
    if (!tg) throw new Error("Non trovo il foglio della scheda: aggiorna la pagina e riprova");
    const oldStart = tg.start || (isoOk.test(String(req.oldStart)) ? req.oldStart : a.start) || req.start;
    const oldWeeks = tg.weeks || parseInt(req.oldWeeks, 10) || a.dur || weeks;
    // Lo spostamento parte da ciò che l'app mostrava: la durata in Notion può essere diversa da quella scritta nel foglio
    const seenW = parseInt(req.oldWeeks, 10) || oldWeeks, seenS = isoOk.test(String(req.oldStart)) ? req.oldStart : oldStart;
    const delta = daysBetween_(isoAdd_(seenS, seenW * 7), isoAdd_(req.start, weeks * 7));
    const follow = all.filter(function (x) { return x !== tg && x.start && x.start > oldStart && x.start > t; })
      .sort(function (x, y) { return x.start < y.start ? -1 : 1; });
    const h = periodSync_(tg.sheetId, tg.gid, tg.name, req.start, weeks);
    tg.start = req.start; tg.weeks = weeks; tg.header = !!h.ok;
    let free = isoAdd_(req.start, weeks * 7);
    follow.forEach(function (x) {
      const w = x.weeks || 6; let n = isoAdd_(x.start, delta);
      if (n < free) n = free;
      if (n !== x.start) {
        const r = periodSync_(x.sheetId, x.gid, x.name, n, w);
        moved.push({ sheetId: x.sheetId, gid: x.gid, name: x.name, from: x.start, to: n, ok: !!r.ok });
        x.start = n;
      }
      free = isoAdd_(n, w * 7);
    });
    // Bozze: stesse date; chi è già visibile ricorda anche le date nuove della scheda in corso (per "Nascondi")
    const rows = draftRows_(), hid = {};
    if (rows.length) {
      const bz = tab_("Bozze", BZ_COLS);
      rows.forEach(function (d) {
        const x = all.filter(function (y) { return y.sheetId === d.sheetId && y.gid === String(d.gid); })[0];
        if (!x) return;
        if (!d.publishedAt) hid[x.sheetId + x.gid] = true;
        if ((x === tg || follow.indexOf(x) >= 0) && (d.start !== x.start || String(x.weeks || "") !== d.weeks)) bz.getRange(d.row, 7, 1, 2).setNumberFormat("@").setValues([[x.start, String(x.weeks || d.weeks)]]);
        if (d.publishedAt && x !== tg && follow.indexOf(x) >= 0 && d.prevStart) bz.getRange(d.row, 13, 1, 2).setNumberFormat("@").setValues([[tg.start, String(tg.weeks)]]);
      });
    }
    // Passaggi tra file diversi
    const ps = SpreadsheetApp.openById(CONFIG.NOTES_ID).getSheetByName("Passaggi");
    if (ps) rows_(ps, PS_COLS.length).forEach(function (r, i) {
      if (r[1] !== req.athleteId) return;
      if (r[3] === tg.sheetId && (!r[4] || String(r[4]) === tg.gid) && r[5] === oldStart) ps.getRange(i + 2, 6, 1, 2).setNumberFormat("@").setValues([[tg.start, String(tg.weeks)]]);
      const nx = [tg].concat(follow).filter(function (x) { return x.sheetId === r[7] && x.sheetId !== r[3]; })[0];
      if (nx) ps.getRange(i + 2, 9, 1, 2).setNumberFormat("@").setValues([[nx.start, String(nx.weeks || "")]]);
    });
    // Notion: Data inizio e Durata sono sempre quelle della scheda visibile più recente
    const vis = all.filter(function (x) { return x.start && !hid[x.sheetId + x.gid]; }).sort(function (x, y) { return x.start < y.start ? -1 : 1; });
    const top = vis[vis.length - 1] || null;
    let notion = null;
    if (top && (top.start !== a.start || (req.src !== "vf" && top.weeks && top.weeks !== a.dur))) {
      try { athleteSet_({ athleteId: req.athleteId, src: req.src, start: top.start, weeks: req.src === "vf" ? null : top.weeks }); notion = { ok: true }; }
      catch (e) { notion = { error: e.message }; }
    }
    const keys = ["athletes"];
    all.forEach(function (x) { keys.push("tb3:" + x.sheetId, "sh:" + x.sheetId + "::", "sh:" + x.sheetId + "::" + x.gid, "sh:" + x.sheetId + ":" + x.name + ":", "pd:" + x.sheetId + ":", "pd:" + x.sheetId + ":" + x.gid); });
    CacheService.getScriptCache().removeAll(keys);
    return { ok: true, header: tg.header, start: tg.start, weeks: tg.weeks, moved: moved, notion: notion, top: top ? { start: top.start, weeks: top.weeks } : null };
  } finally { lock.releaseLock(); }
}
