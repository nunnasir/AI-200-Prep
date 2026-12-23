(function () {
// Official AI-200 weightings (midpoints), from the Microsoft study guide.
const DOMAINS = {
  containers: ["Develop containerized solutions (20-25%)", 22.5],
  data: ["Data management services for AI (25-30%)", 27.5],
  connect: ["Connect to and consume Azure services (20-25%)", 22.5],
  secure: ["Secure, monitor, troubleshoot (20-25%)", 22.5]
};
const mods = [];
window.AI200 = { addModule: m => mods.push(m) };
const $ = id => document.getElementById(id);
const main = $("main");
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("ai200." + k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("ai200." + k, JSON.stringify(v)); } catch (e) {} }
};
const all = () => mods.flatMap(m => m.questions.map(q => Object.assign(q, { key: m.id + "/" + q.id, mod: m })));
let exam = null, timer = null;

/* ---------- building an attempt ---------- */
function prepare(q) {
  const it = { q, flag: false, resp: null };
  if (q.options) it.order = shuffle(q.options.map((_, i) => i));
  if (q.blanks) it.order = q.blanks.map(b => shuffle(b.options.map((_, i) => i)));
  if (q.items) { do it.order = shuffle(q.items.map((_, i) => i)); while (it.order.every((v, i) => v === i)); it.resp = it.order.slice(); it.touched = false; }
  if (q.type === "multi") it.resp = [];
  if (q.statements) it.resp = q.statements.map(() => null);
  if (q.blanks) it.resp = q.blanks.map(() => null);
  return it;
}
// Takes n questions, sharing them between exam domains by official weight.
function pick(pool, n) {
  const by = {};
  shuffle(pool).forEach(q => (by[q.mod.domain] ||= []).push(q));
  const keys = Object.keys(by), total = keys.reduce((s, k) => s + DOMAINS[k][1], 0), out = [];
  keys.forEach(k => out.push(...by[k].splice(0, Math.floor(n * DOMAINS[k][1] / total))));
  const rest = shuffle(keys.flatMap(k => by[k]));
  while (out.length < n && rest.length) out.push(rest.pop());
  // case study questions stay together at the end, as in the real exam
  const plain = shuffle(out.filter(q => !q.caseId));
  return plain.concat(out.filter(q => q.caseId).sort((a, b) => a.key.localeCompare(b.key)));
}
// Fraction of a question answered correctly (0 to 1).
function score(it) {
  const q = it.q, r = it.resp;
  if (q.type === "single") return r === q.answer ? 1 : 0;
  if (q.type === "multi") return r.length === q.answer.length && q.answer.every(a => r.includes(a)) ? 1 : 0;
  if (q.type === "yesno") return q.statements.filter((s, i) => r[i] === s[1]).length / q.statements.length;
  if (q.type === "dropdown") return q.blanks.filter((b, i) => r[i] === b.answer).length / q.blanks.length;
  return it.touched && r.every((v, i) => v === i) ? 1 : 0;
}
const answered = it => it.q.type === "order" ? it.touched : Array.isArray(it.resp) ? (it.q.type === "multi" ? it.resp.length > 0 : it.resp.every(v => v !== null)) : it.resp !== null;

function answerText(q) {
  if (q.type === "single") return q.options[q.answer];
  if (q.type === "multi") return q.answer.map(i => q.options[i]).join("; ");
  if (q.type === "yesno") return q.statements.map(s => `${s[0]} ${s[1] ? "Yes" : "No"}`).join(" | ");
  if (q.type === "dropdown") return q.blanks.map((b, i) => `(${i + 1}) ${b.options[b.answer]}`).join("  ");
  return q.items.join(" → ");
}

/* ---------- drawing one question ---------- */
function drawQuestion(box, it, reveal, redraw) {
  const q = it.q;
  let h = "";
  if (q.caseId) h += `<p class="case">${esc(q.mod.cases[q.caseId])}</p>`;
  h += `<p><b>${esc(q.q)}</b></p>`;
  if (q.code && q.type !== "dropdown") h += `<pre>${esc(q.code)}</pre>`;
  if (q.type === "single" || q.type === "multi") {
    const multi = q.type === "multi";
    if (multi) h += `<p class="mute">Select ${q.answer.length}.</p>`;
    it.order.forEach(i => {
      const chosen = multi ? it.resp.includes(i) : it.resp === i;
      const good = multi ? q.answer.includes(i) : q.answer === i;
      const cls = !reveal ? "" : good ? "right" : chosen ? "wrong" : "";
      h += `<label class="opt ${cls}"><input type="${multi ? "checkbox" : "radio"}" name="o" value="${i}" ${chosen ? "checked" : ""} ${reveal ? "disabled" : ""}><span>${esc(q.options[i])}</span></label>`;
    });
  } else if (q.type === "yesno") {
    q.statements.forEach((s, i) => {
      h += `<div class="yn"><span>${esc(s[0])}</span><span>` + [true, false].map(v => `<label> <input type="radio" name="y${i}" data-i="${i}" value="${v}" ${it.resp[i] === v ? "checked" : ""} ${reveal ? "disabled" : ""}> ${v ? "Yes" : "No"}</label>`).join(" ") +
        (reveal ? ` <span class="${it.resp[i] === s[1] ? "ok" : "bad"}">(${s[1] ? "Yes" : "No"})</span>` : "") + `</span></div>`;
    });
  } else if (q.type === "dropdown") {
    let code = esc(q.code);
    q.blanks.forEach((b, n) => {
      const sel = `<select data-n="${n}" ${reveal ? "disabled" : ""}><option value="">choose</option>` + it.order[n].map(i => `<option value="${i}" ${it.resp[n] === i ? "selected" : ""}>${esc(b.options[i])}</option>`).join("") + `</select>` +
        (reveal ? `<span class="${it.resp[n] === b.answer ? "ok" : "bad"}"> ${esc(b.options[b.answer])}</span>` : "");
      code = code.replace(`[[${n + 1}]]`, () => sel);
    });
    h += `<pre>${code}</pre>`;
  } else {
    h += `<p class="mute">Use the arrows to put the steps in order.</p>`;
    it.resp.forEach((v, p) => h += `<div class="row yn"><span>${p + 1}. ${esc(q.items[v])}</span><span><button data-mv="${p},-1" ${reveal || p === 0 ? "disabled" : ""}>↑</button> <button data-mv="${p},1" ${reveal || p === it.resp.length - 1 ? "disabled" : ""}>↓</button></span></div>`);
    if (reveal) h += `<p>Correct order: ${q.items.map(esc).join(" → ")}</p>`;
    else if (!it.touched) h += `<button data-keep>This order is correct</button>`;
  }
  if (reveal) {
    const s = score(it);
    h += `<div class="exp"><span class="${s === 1 ? "ok" : "bad"}">${s === 1 ? "Correct" : s > 0 ? "Partly correct" : answered(it) ? "Incorrect" : "Not answered"}</span><br><b>Answer:</b> ${esc(answerText(q))}<br><b>Why:</b> ${esc(q.exp)}</div>`;
    const t = (q.mod.topics || []).find(x => x.id === q.topic);
    if (t) {
      const live = box.id === "q";
      h += `<details class="lesson" ${live ? "open" : ""}><summary>Learn this topic: ${esc(t.title)}</summary>${t.html}
      ${live ? `<p><button data-ref="${q.mod.id}--${t.id}">Open in Study notes</button></p>` : ""}</details>`;
    }
  }
  box.innerHTML = h;
  box.onchange = e => {
    const t = e.target;
    if (q.type === "single") it.resp = +t.value;
    else if (q.type === "multi") it.resp = [...box.querySelectorAll("input:checked")].map(x => +x.value);
    else if (q.type === "yesno") it.resp[+t.dataset.i] = t.value === "true";
    else if (q.type === "dropdown") it.resp[+t.dataset.n] = t.value === "" ? null : +t.value;
    redraw();
  };
  box.onclick = e => {
    if (e.target.dataset.ref) { notes(e.target.dataset.ref); return; }
    if (e.target.dataset.mv) { const [p, d] = e.target.dataset.mv.split(",").map(Number); [it.resp[p], it.resp[p + d]] = [it.resp[p + d], it.resp[p]]; it.touched = true; redraw(); }
    else if (e.target.hasAttribute("data-keep")) { it.touched = true; redraw(); }
  };
}

/* ---------- views ---------- */
function home() {
  const qs = all(), wrong = store.get("wrong", []), nWrong = qs.filter(q => wrong.includes(q.key)).length;
  const have = new Set(mods.map(m => m.domain));
  main.innerHTML = `<div class="card"><h2>Start a session</h2>
  <p class="mute">${mods.length} module(s), ${qs.length} questions in the bank.</p>
  <p><b>Modules</b><br>${mods.map(m => `<label><input type="checkbox" class="mod" value="${m.id}" checked> ${esc(m.title)} (${m.questions.length})</label>`).join("<br>")}</p>
  <div class="row"><label>Mode <select id="mode"><option value="exam">Exam (timed, answers at end)</option><option value="practice">Practice (answer shown on request)</option></select></label>
  <label>Questions <input id="count" type="number" min="5" max="${qs.length}" value="${Math.min(50, qs.length)}" style="width:90px"></label></div>
  <p class="row"><button class="primary" id="go">Start</button> <button id="redo" ${nWrong ? "" : "disabled"}>Retry my missed questions (${nWrong})</button></p>
  <p class="mute">Exam mode allows 2.4 minutes per question (120 minutes for 50). The real exam is 120 minutes and 700 of 1000 passes.</p></div>
  <div class="card"><h3>Exam domains</h3>${Object.entries(DOMAINS).map(([k, v]) => `<div class="yn"><span>${v[0]}</span><span>${have.has(k) ? "Started" : "No module yet"}</span></div>`).join("")}</div>`;
  $("go").onclick = () => {
    const ids = [...document.querySelectorAll(".mod:checked")].map(x => x.value);
    const pool = all().filter(q => ids.includes(q.mod.id));
    if (pool.length) start(pick(pool, Math.max(1, Math.min(+$("count").value || 50, pool.length))), $("mode").value);
  };
  $("redo").onclick = () => start(shuffle(all().filter(q => store.get("wrong", []).includes(q.key))), "practice");
}
function start(qs, mode) {
  exam = { items: qs.map(prepare), i: 0, mode, end: Date.now() + qs.length * 144000, done: false };
  clearInterval(timer);
  if (mode === "exam") timer = setInterval(tick, 1000);
  show("run");
}
function tick() {
  const left = Math.max(0, Math.round((exam.end - Date.now()) / 1000)), el = $("clock");
  if (el) el.textContent = `${String(left / 60 | 0).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  if (!left) finish();
}
function run() {
  const e = exam, it = e.items[e.i], practice = e.mode === "practice";
  main.innerHTML = `<div class="row"><b>Question ${e.i + 1} of ${e.items.length}</b><span class="mute">${esc(it.q.unit)}${it.q.beyond ? " · beyond the module" : ""}</span><span style="margin-left:auto" id="clock"></span></div>
  <div class="card" id="q"></div>
  <div class="row"><button id="prev" ${e.i ? "" : "disabled"}>Previous</button><button id="next" ${e.i < e.items.length - 1 ? "" : "disabled"}>Next</button>
  <button id="flag" class="${it.flag ? "on" : ""}">${it.flag ? "Flagged" : "Flag for review"}</button>
  ${practice ? `<button id="reveal">Show answer</button>` : ""}<button class="primary" id="end" style="margin-left:auto">Finish</button></div>
  <div class="card grid" style="margin-top:14px">${e.items.map((x, n) => `<button data-n="${n}" class="${answered(x) ? "done" : ""} ${x.flag ? "flag" : ""} ${n === e.i ? "on" : ""}">${n + 1}</button>`).join("")}</div>`;
  drawQuestion($("q"), it, it.shown, run);
  $("prev").onclick = () => { e.i--; run(); };
  $("next").onclick = () => { e.i++; run(); };
  $("flag").onclick = () => { it.flag = !it.flag; run(); };
  if (practice) $("reveal").onclick = () => { it.shown = true; run(); };
  $("end").onclick = () => {
    const open = e.items.filter(x => !answered(x)).length, fl = e.items.filter(x => x.flag).length;
    if (confirm(`Finish now? ${open} unanswered, ${fl} flagged.`)) finish();
  };
  main.querySelector(".grid").onclick = ev => { if (ev.target.dataset.n) { e.i = +ev.target.dataset.n; run(); } };
  if (!practice) tick();
}
function finish() {
  if (exam.done) return;
  exam.done = true; clearInterval(timer);
  const items = exam.items, got = items.reduce((s, x) => s + score(x), 0), pts = Math.round(got / items.length * 1000);
  const wrong = new Set(store.get("wrong", []));
  items.forEach(x => score(x) === 1 ? wrong.delete(x.q.key) : wrong.add(x.q.key));
  store.set("wrong", [...wrong]);
  const units = {};
  items.forEach(x => { const u = units[x.q.unit] ||= [0, 0]; u[0] += score(x); u[1]++; });
  const h = store.get("history", []);
  h.push({ date: new Date().toLocaleString(), mode: exam.mode, n: items.length, pts, units });
  store.set("history", h);
  main.innerHTML = `<div class="card"><h2>Score: ${pts} / 1000 <span class="${pts >= 700 ? "ok" : "bad"}">${pts >= 700 ? "Pass" : "Not yet"}</span></h2>
  <p class="mute">This is a simple percentage out of 1000. Microsoft uses its own scaled scoring.</p>
  ${Object.entries(units).map(([u, v]) => `<div class="yn"><span>${esc(u)}</span><span>${Math.round(v[0] / v[1] * 100)}% of ${v[1]}</span></div>`).join("")}</div><div id="review"></div>`;
  items.forEach((it, n) => {
    const d = document.createElement("div"); d.className = "card";
    $("review").append(d);
    drawQuestion(d, it, true, () => {});
    d.insertAdjacentHTML("afterbegin", `<span class="mute">Question ${n + 1}</span>`);
  });
  scrollTo(0, 0);
}
// Study notes. "target" scrolls to one topic; a running practice session is kept.
function notes(target) {
  const back = exam && !exam.done;
  const topics = m => m.topics || [];
  main.innerHTML = `<p class="noprint row">${back ? `<button class="primary" id="back">← Back to question ${exam.i + 1}</button>` : ""}<button onclick="print()">Print or save as PDF</button></p>` +
    mods.map(m => `<div class="card noprint"><h2>${esc(m.title)}</h2><p><b>Topics</b></p><ol>${topics(m).map(t => `<li><button class="link" data-go="${m.id}--${t.id}">${esc(t.title)}</button></li>`).join("")}</ol></div>` +
      topics(m).map((t, n) => `<section class="card" id="${m.id}--${t.id}"><h2>${n + 1}. ${esc(t.title)}</h2>${t.html}</section>`).join("") + (m.notes || "")).join("");
  if (back) $("back").onclick = () => show("run");
  main.querySelectorAll("[data-go]").forEach(b => b.onclick = () => $(b.dataset.go).scrollIntoView());
  if (typeof target === "string") $(target).scrollIntoView(); else scrollTo(0, 0);
}
// Command drill: type a command, then check it. Order of the options does not matter.
function parts(cmd) {
  const tok = cmd.replace(/[\\`]\s*\n/g, " ").replace(/\$env:/gi, "$").match(/"[^"]*"|'[^']*'|\S+/g) || [];
  const out = [];
  if (/^(\.\/api\/?|\/dev\/null)$/.test(tok[tok.length - 1] || "")) out.push(tok.pop().replace(/\/$/, ""));
  let cur = [];
  tok.forEach(t => { if (t.startsWith("--") && cur.length) { out.push(cur.join(" ")); cur = []; } cur.push(t); });
  out.push(cur.join(" "));
  return out.sort();
}
function drill() {
  const list = mods.flatMap(m => m.drills || []);
  main.innerHTML = `<div class="card"><h2>Command drill</h2><p>Type each command from memory, then press Check. Bash and PowerShell both count. Use long option names such as --registry. Nothing is run.</p></div>` +
    list.map((d, i) => `<div class="card"><p><b>${i + 1}. ${esc(d.task)}</b></p><textarea rows="4" spellcheck="false"></textarea>
    <p class="row"><button data-check="${i}">Check</button><button data-show="${i}">Show command</button><span></span></p><pre hidden>${esc(d.cmd)}</pre></div>`).join("");
  main.querySelectorAll(".card").forEach(card => card.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.show !== undefined) { const p = card.querySelector("pre"); p.hidden = !p.hidden; return; }
    const d = list[+b.dataset.check], mine = parts(card.querySelector("textarea").value), want = parts(d.cmd);
    const ok = JSON.stringify(mine) === JSON.stringify(want), out = card.querySelector(".row span");
    const missing = want.filter(x => !mine.includes(x));
    out.className = ok ? "ok" : "bad";
    out.textContent = ok ? "Correct" : "Not yet. " + (missing.length ? `${missing.length} part(s) missing or different.` : "There is something extra.");
  });
}
function bank() {
  main.innerHTML = `<p class="noprint"><button onclick="print()">Print or save as PDF</button></p>`;
  all().forEach((q, n) => {
    const it = prepare(q);
    if (q.type === "single") it.resp = q.answer;
    if (q.type === "multi") it.resp = q.answer.slice();
    if (q.statements) it.resp = q.statements.map(s => s[1]);
    if (q.blanks) it.resp = q.blanks.map(b => b.answer);
    if (q.items) { it.resp = q.items.map((_, i) => i); it.touched = true; }
    const d = document.createElement("div"); d.className = "card"; main.append(d);
    drawQuestion(d, it, true, () => {});
    d.insertAdjacentHTML("afterbegin", `<span class="mute">${n + 1}. ${esc(q.unit)}${q.beyond ? " · beyond the module" : ""}</span>`);
  });
}
function history_() {
  const h = store.get("history", []);
  main.innerHTML = `<div class="card"><h2>Past sessions</h2>${h.length ? `<table><tr><th>Date</th><th>Mode</th><th>Questions</th><th>Score</th></tr>${h.slice().reverse().map(x => `<tr><td>${esc(x.date)}</td><td>${esc(x.mode)}</td><td>${+x.n}</td><td class="${x.pts >= 700 ? "ok" : "bad"}">${+x.pts}</td></tr>`).join("")}</table>` : "<p>No sessions yet.</p>"}
  <p class="row"><button id="exp">Back up history</button><label>Restore <input type="file" id="imp" accept=".json"></label></p></div>`;
  $("exp").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ history: h, wrong: store.get("wrong", []) })], { type: "application/json" }));
    a.download = "ai200-history.json"; a.click();
  };
  $("imp").onchange = async e => {
    try { const d = JSON.parse(await e.target.files[0].text()); store.set("history", d.history || []); store.set("wrong", d.wrong || []); history_(); }
    catch (err) { alert("That file could not be read."); }
  };
}
function show(v) {
  ({ home, notes, drill, bank, history: history_, run })[v]();
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.view === v));
  if (v !== "notes") scrollTo(0, 0);
}
document.querySelector("nav").onclick = e => {
  const v = e.target.dataset.view;
  if (!v) return;
  if (exam && !exam.done && exam.mode === "practice" && v === "notes") return show(v);
  if (exam && !exam.done) { if (!confirm("Leave this session? It will not be saved.")) return; clearInterval(timer); exam = null; }
  show(v);
};
// Load every module listed in modules/manifest.js, in order, then start.
(function load(i) {
  if (i >= window.AI200_MODULES.length) return show("home");
  const s = document.createElement("script");
  s.src = `modules/${window.AI200_MODULES[i]}/module.js`;
  s.onload = () => load(i + 1);
  s.onerror = () => { alert("Could not load module " + window.AI200_MODULES[i]); load(i + 1); };
  document.body.append(s);
})(0);
})();
