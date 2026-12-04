/* CoffeeHouse №9 зертханалық жұмыс — Dashboard қосымшасы */
(function () {
  "use strict";

  const D = window.LAB9_DATA;
  const LM = window.LabMetrics;
  if (!D || !LM) {
    document.getElementById("view").innerHTML = "<div class='note'>Деректер табылмады. Алдымен <code>lab09/.venv/bin/python lab09/scripts/build.py</code> іске қосыңыз.</div>";
    return;
  }

  const P = D.project;
  const BASE = D.tasks;
  const M = LM.computeAll(P, BASE); // Dashboard өз метрикаларын тарихтан қайта есептейді
  const COLS = P.columns;
  const COL = Object.fromEntries(COLS.map((c) => [c.id, c]));
  const ALI = {
    id: "ali",
    name: "Мұхамеджан Әли",
    short: "Әли",
    role: "Project Manager",
    role_full: "Жоба менеджері",
    color: "#2563eb",
    responsibilities: [
      "Релиз қақпасы және бір беттік күй",
      "Мерзімді емес, көлемді кесу",
      "P85-ті айту, медиананы жеткізу күні деп атамау",
      "Сыртқы тәуелділік және тәуекел журналы",
      "Спонсорға үш сандық нұсқа дайындау",
    ],
  };
  const DISPLAY_TEAM = [ALI, ...P.team.map((m) => m.id === "nazgul" ? {
    ...m,
    role: "QA Engineer",
    role_full: "QA инженер",
    responsibilities: [
      "Қабылдау хаттамасы және өтпеген сценарийді жасырмау",
      "UAT-02 және UAT-07 ашық күйін бақылау",
      "Тест қақпасы: pnpm test не өткізетінін жазу",
      "Қазан симуляциясында PM ретінде жазылған. Сол тарих қайта саналмайды. Қазіргі рөлі — QA",
    ],
  } : m)];
  const TEAM = Object.fromEntries(DISPLAY_TEAM.map((m) => [m.id, m]));
  const TASK = Object.fromEntries(BASE.map((t) => [t.id, t]));
  const SPR = Object.fromEntries(P.sprints.map((s) => [String(s.id), s]));
  const RETRO = P.retrospectives[0];
  const ACTION = RETRO.actions[0];
  const S2_END = Date.parse(P.sprints[1].end);
  const FAR = Date.parse("2100-01-01T00:00:00+05:00");
  const LIVE_KEY = "coffeehouse_lab9_live_events_v1";

  /* ------------------------------------------------------------ helpers */
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (x, nd = 2) => (x === null || x === undefined ? "—" : LM.r2(x).toFixed(nd).replace(".", ","));
  const fmt1 = (x) => (x === null || x === undefined ? "—" : (Math.round(x * 10) / 10).toFixed(1).replace(".", ","));
  const pct = (x, sign = false) => (x === null || x === undefined ? "—" : (sign && x > 0 ? "+" : "") + x.toFixed(1).replace(".", ",") + "%");
  const num = (x) => (x === null || x === undefined ? "—" : Number.isInteger(x) ? String(x) : fmt(x));
  const dt = (iso) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)} ${iso.slice(11, 16)}` : "—");
  const dateOnly = (iso) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
  const initials = (m) => m.name.split(" ").map((w) => w[0]).join("").slice(0, 2);
  const avatar = (mid, lg = false) => {
    const m = TEAM[mid];
    return m ? `<span class="avatar${lg ? " lg" : ""}" style="background:${m.color}" title="${esc(m.name)} — ${esc(m.role)}">${esc(initials(m))}</span>` : "";
  };
  const colBadge = (cid) => (cid ? `<span class="pill" style="background:${COL[cid].color}22;color:${shade(COL[cid].color)}">${esc(COL[cid].name)}</span>` : "—");
  function shade(hex) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.round(v * 0.55));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }
  const chip = (tid) => `<span class="chip" data-task="${tid}">${tid}</span>`;
  const TREND = { better: ["pill-ok", "жақсарды"], worse: ["pill-bad", "нашарлады"], same: ["pill-gray", "өзгеріссіз"] };

  function toast(msg, kind = "") {
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.innerHTML = msg;
    $("#toast-root").appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  /* ------------------------------------------------------------ live board state */
  let liveEvents = [];
  try { liveEvents = JSON.parse(localStorage.getItem(LIVE_KEY) || "[]"); } catch (e) { liveEvents = []; }
  const saveLive = () => localStorage.setItem(LIVE_KEY, JSON.stringify(liveEvents));
  function liveTasks() {
    return BASE.map((t) => ({ ...t, history: [...t.history, ...liveEvents.filter((e) => e.task === t.id).map(({ to, at, by, note }) => ({ to, at, by, note }))] }));
  }
  function nextLiveTs() {
    const last = liveEvents.length ? Date.parse(liveEvents[liveEvents.length - 1].at) : 0;
    return LM.iso(Math.max(Date.now(), S2_END + 60000, last + 60000));
  }
  const liveNow = () => Math.max(Date.now(), S2_END, liveEvents.length ? Date.parse(liveEvents[liveEvents.length - 1].at) : 0);
  function columnOf(t, t0) {
    if (t && t.current && state.boardMode === "live" && (state.boardSprint === "now" || state.boardSprint === "all")) {
      const moves = liveEvents.filter((e) => e.task === t.id);
      if (moves.length) return moves[moves.length - 1].to;
      return t.current_column || "backlog";
    }
    return LM.statusAt(t, t0);
  }
  function countIn(tasksNow, col) {
    if (state.boardSprint === "now") return tasksNow.filter((x) => x.current && columnOf(x, FAR) === col).length;
    return LM.countsAt(tasksNow, FAR)[col];
  }

  /* ------------------------------------------------------------ charts */
  let charts = [];
  const killCharts = () => { charts.forEach((c) => c.destroy()); charts = []; };
  if (window.Chart) {
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
    Chart.defaults.color = "#475569";
    Chart.defaults.plugins.legend.labels.boxWidth = 12;
  }
  function chart(id, cfg) {
    const el = document.getElementById(id);
    if (!el || !window.Chart) return;
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, animation: { duration: 300 } }, cfg.options || {});
    charts.push(new Chart(el, cfg));
  }
  const STACK = ["done", "testing", "code_review", "in_progress", "ready", "backlog"];
  const S_COL = { 1: "#94a3b8", 2: "#6366f1" };

  /* ------------------------------------------------------------ modal */
  function openModal(html, size = "") {
    const root = $("#modal-root");
    root.innerHTML = `<div class="modal-back"><div class="modal ${size}">${html}</div></div>`;
    const back = root.firstElementChild;
    back.addEventListener("click", (e) => { if (e.target === back || e.target.closest("[data-close]")) closeModal(); });
    bindChips(back);
    return back;
  }
  const closeModal = () => { $("#modal-root").innerHTML = ""; };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  function askModal({ title, body, okText = "Растау", checklist = null, okOnly = false }) {
    return new Promise((resolve) => {
      const checks = checklist ? `<div class="mt">${checklist.map((c, i) => `<label class="check"><input type="checkbox" data-ck="${i}"> ${esc(c)}</label>`).join("")}</div>` : "";
      const back = openModal(`<div class="modal-head"><h3>${title}</h3><button class="x" data-close>×</button></div>
        <div class="modal-body">${body}${checks}</div>
        <div class="modal-foot">${okOnly ? "" : `<button class="btn" data-close>Бас тарту</button>`}<button class="btn primary" id="ok-btn" ${checklist ? "disabled" : ""}>${okText}</button></div>`, "sm");
      const ok = $("#ok-btn", back);
      if (checklist) back.addEventListener("change", () => { ok.disabled = !checklist.every((_, i) => $(`[data-ck="${i}"]`, back).checked); });
      ok.addEventListener("click", () => { closeModal(); resolve(true); });
      back.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => resolve(false)));
    });
  }

  function bindChips(root) {
    root.querySelectorAll("[data-task]").forEach((el) => {
      el.addEventListener("click", (e) => { e.stopPropagation(); if (!suppressClick) openTask(el.dataset.task); });
      el.addEventListener("keydown", (e) => { if (e.key === "Enter") openTask(el.dataset.task); });
    });
  }

  /* ------------------------------------------------------------ task modal */
  function openTask(tid) {
    const tasksNow = liveTasks();
    const t = tasksNow.find((x) => x.id === tid);
    const cur = columnOf(t, FAR);
    const ip = LM.firstAt(t, "in_progress"), dn = LM.firstAt(t, "done");
    const reached = (st) => t.history.some((e) => e.to === st || (st === "testing" && e.to === "done") || (st === "code_review" && ["testing", "done"].includes(e.to)));
    const dodHtml = P.dod.map((d) => {
      const ok = d.reached_at === "done" ? cur === "done" : reached(d.reached_at);
      return `<div class="check"><span class="ic ${ok ? "y" : "n"}">${ok ? "✓" : ""}</span>${esc(d.text)}</div>`;
    }).join("");
    const dorHtml = P.dor.map((d) => `<div class="check"><span class="ic ${t.dor[d.id] ? "y" : "n"}">${t.dor[d.id] ? "✓" : ""}</span>${esc(d.text)}</div>`).join("");
    const deps = t.depends_on.length
      ? t.depends_on.map((d) => `<div>${chip(d.id)} ${esc(TASK[d.id].title)} · <span class="pill pill-gray">${d.type}</span> ${colBadge(LM.statusAt(tasksNow.find((x) => x.id === d.id), FAR))} <span class="muted small">${esc(d.note || "")}</span></div>`).join("")
      : "<span class='muted'>Тәуелділік жоқ</span>";
    const sprints = P.sprints.filter((s) => s.scope.includes(tid)).map((s) => s.name).join(", ") || "Product Backlog";
    const hist = [...t.history].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    let prev = null;
    const histHtml = hist.map((e) => {
      const row = `<div class="h" style="--c:${COL[e.to].color}"><div><b>${prev ? esc(COL[prev].name) + " → " : ""}${esc(COL[e.to].name)}</b> ${e.by.includes("live") ? "<span class='pill pill-warn'>тікелей</span>" : ""}</div>
        <div class="when">${dt(e.at)} · ${e.by.map((b) => (TEAM[b] ? esc(TEAM[b].short) : "Dashboard")).join(" + ")}</div>${e.note ? `<div class="small">${esc(e.note)}</div>` : ""}</div>`;
      prev = e.to;
      return row;
    }).join("");
    const ct = ip !== null && dn !== null ? LM.hoursBetween(ip, dn) : null;
    const age = ip !== null && LM.WIP_STATES.includes(cur) ? LM.hoursBetween(ip, liveNow()) : null;
    const moves = P.transitions.filter((r) => r.from === cur);
    const back = openModal(`<div class="modal-head"><div><div class="muted small">${tid} · ${esc(sprints)}</div><h3>${esc(t.title)}</h3></div><button class="x" data-close>×</button></div>
      <div class="modal-body">
        <div class="grid g2">
          <div class="kv">
            <div class="k">Статус</div><div>${colBadge(cur)}</div>
            <div class="k">Орындаушы</div><div>${avatar(t.assignee)} ${esc(TEAM[t.assignee].name)} <span class="muted">(${esc(TEAM[t.assignee].role)})</span></div>
            <div class="k">Шолушы</div><div>${esc(TEAM[t.reviewer].name)}</div>
            <div class="k">Басымдық</div><div><span class="tag prio-${esc(t.priority)}">${esc(t.priority)}</span></div>
            <div class="k">Story Points</div><div>${t.story_points}</div>
            <div class="k">Бағыт</div><div>${esc(t.area)}</div>
          </div>
          <div class="kv">
            <div class="k">Басталды (In Progress)</div><div>${ip !== null ? dt(LM.iso(ip)) : "—"}</div>
            <div class="k">Аяқталды (Done)</div><div>${dn !== null ? dt(LM.iso(dn)) : "—"}</div>
            <div class="k">Cycle Time</div><div>${ct !== null ? `<b>${fmt(ct / 24)} күн</b> (${fmt(ct)} сағ)` : "—"}</div>
            <div class="k">Work Item Age</div><div>${age !== null ? `${fmt(age / 24)} күн` : "—"}</div>
            <div class="k">Код файлдары</div><div class="small">${t.code_refs.length ? t.code_refs.map((c) => `<code>${esc(c)}</code>`).join("<br>") : "—"}</div>
          </div>
        </div>
        <h3>User Story</h3><p>${esc(t.user_story)}</p>
        <h3>Acceptance Criteria</h3><ol class="clean">${t.acceptance_criteria.map((a) => `<li>${esc(a)}</li>`).join("")}</ol>
        <h3>Тәуелділіктер</h3>${deps}
        <div class="grid g2 mt"><div><h3>Definition of Ready</h3>${dorHtml}</div><div><h3>Definition of Done</h3>${dodHtml}</div></div>
        <h3>Қозғалыс тарихы</h3><div class="hist">${histHtml}</div>
      </div>
      <div class="modal-foot"><span class="muted small" style="margin-right:auto">Тақтада ауыстыру (тікелей режим):</span>
        ${moves.map((r) => `<button class="btn" data-move="${r.to}" title="${esc(r.rule)}">→ ${esc(COL[r.to].name)}</button>`).join("") || "<span class='muted small'>Соңғы күй</span>"}
      </div>`);
    back.querySelectorAll("[data-move]").forEach((b) => b.addEventListener("click", async () => {
      closeModal();
      if (state.boardMode !== "live") { state.boardMode = "live"; }
      await attemptMove(tid, b.dataset.move);
    }));
  }

  /* ------------------------------------------------------------ move rules */
  async function attemptMove(tid, to) {
    const tasksNow = liveTasks();
    const t = tasksNow.find((x) => x.id === tid);
    const cur = columnOf(t, FAR);
    if (cur === to) return;
    const rule = P.transitions.find((r) => r.from === cur && r.to === to);
    if (!rule) {
      toast(`⛔ Ереже рұқсат бермейді: <b>${esc(COL[cur].name)} → ${esc(COL[to].name)}</b>`, "bad");
      return;
    }
    if (to === "ready") {
      const missing = P.dor.filter((d) => !t.dor[d.id]);
      if (missing.length) {
        await askModal({ title: "DoR орындалмаған", okOnly: true, okText: "Түсінікті",
          body: `<p><b>${tid}</b> Ready бағанына өте алмайды. Орындалмаған критерийлер:</p><ul class="clean">${missing.map((m) => `<li>${esc(m.text)}</li>`).join("")}</ul>` });
        return;
      }
    }
    if (to === "in_progress" && cur === "ready") {
      const blocked = t.depends_on.filter((d) => d.type === "hard" && !["code_review", "testing", "done"].includes(LM.statusAt(tasksNow.find((x) => x.id === d.id), FAR)));
      if (blocked.length) {
        await askModal({ title: "Тәуелділік аяқталмаған", okOnly: true, okText: "Түсінікті",
          body: `<p>«Hard» тәуелділіктер кемінде Code Review кезеңінде болуы керек:</p>${blocked.map((d) => `<div>${d.id} — ${colBadge(LM.statusAt(tasksNow.find((x) => x.id === d.id), FAR))}</div>`).join("")}` });
        return;
      }
      const testingNow = countIn(tasksNow, "testing");
      if (testingNow >= COL.testing.wip) {
        const go = await askModal({ title: "«Алдымен аяқта» ережесі (RETRO-1-A1)", okText: "Бәрібір бастау",
          body: `<p>Testing бағанында ${testingNow} тапсырма тұр (WIP ${COL.testing.wip}). Sprint 2-ден бастап жаңа жұмысты бастамай, алдымен тексеруге көмектесу керек.</p>` });
        if (!go) return;
      }
    }
    const lim = COL[to].wip;
    const count = countIn(tasksNow, to);
    if (lim && count >= lim) {
      if (state.strictWip) {
        toast(`⛔ WIP лимиті толы: <b>${esc(COL[to].name)}</b> ${count}/${lim}. Қатаң режимде ауыстыруға болмайды.`, "bad");
        return;
      }
      const go = await askModal({ title: "WIP лимиті асады", okText: "Бәрібір ауыстыру",
        body: `<p><b>${esc(COL[to].name)}</b> бағанында қазір ${count} тапсырма, лимит — ${lim}. Ауыстырсаңыз, лимит бұзылады және бұл тарихта тіркеледі.</p>` });
      if (!go) return;
    }
    if (to === "done") {
      const ok = await askModal({ title: `${tid}: Definition of Done`, okText: "Done-ға өткізу",
        body: "<p>Done бағанына өткізу үшін DoD-тың барлық критерийін растаңыз:</p>", checklist: P.dod.map((d) => d.text) });
      if (!ok) return;
    }
    liveEvents.push({ task: tid, to, at: nextLiveTs(), by: ["live"], note: `Dashboard-та ауыстырылды (${rule.rule.split(".")[0]})` });
    saveLive();
    toast(`✓ ${tid}: ${esc(COL[cur].name)} → <b>${esc(COL[to].name)}</b>`, "ok");
    render();
  }

  /* ------------------------------------------------------------ pages */
  const state = { boardMode: "live", boardSprint: "now", boardPerson: "all", strictWip: false, metricsSprint: "1", cfdSprint: "1", cfdGran: "eod" };

  function kpi(label, value, sub = "", accent = false) {
    return `<div class="card kpi${accent ? " accent" : ""}"><div class="label">${label}</div><div class="value">${value}</div><div class="sub">${sub}</div></div>`;
  }

  /* 1. Басты бет */
  function pageHome() {
    const s1 = M.sprints["1"], s2 = M.sprints["2"], ev = M.action_evaluation;
    return `
      <div class="hero">
        <div class="pill pill-warn" style="margin-bottom:10px">Демонстрациялық орта · симуляция</div>
        <h2>${esc(P.project.name)} — кофеханаға арналған веб-сайт</h2>
        <p>${esc(P.meta.topic)}. «${esc(P.meta.discipline)}» пәні бойынша №${P.meta.lab_number} зертханалық жұмыс. ${esc(P.project.description)}</p>
        <p class="small">${esc(P.meta.simulation_disclaimer)}</p>
      </div>
      <div class="grid g6 mt">
        ${kpi("Sprint 1 · Throughput", s1.throughput, `${s1.scope_count} тапсырманың ${pct(s1.completion_pct)}`)}
        ${kpi("Sprint 2 · Throughput", s2.throughput, `${s2.scope_count} тапсырманың ${pct(s2.completion_pct)}`)}
        ${kpi("Average Cycle Time", `${fmt(s1.cycle_time.avg_days)} → ${fmt(s2.cycle_time.avg_days)}`, "күн (S1 → S2)")}
        ${kpi("P85 Cycle Time", `${fmt(s1.cycle_time.p85_days)} → ${fmt(s2.cycle_time.p85_days)}`, "күн, nearest-rank")}
        ${kpi("Орташа WIP (18:00)", `${fmt(s1.wip.avg_eod)} → ${fmt(s2.wip.avg_eod)}`, "In Progress + Review + Testing")}
        ${kpi("Testing кезегі", `−${fmt1(ev.reduction_pct)}%`, `${fmt(ev.before)} → ${fmt(ev.after)} · мақсат ≥${ev.target_reduction_pct}% ${ev.achieved ? "✓" : "✗"}`, true)}
      </div>
      <div class="grid g2 mt">
        <div class="card"><h2>🎯 Спринттер</h2>
          ${P.sprints.map((s) => `<div class="note info" style="margin-bottom:10px"><b>${s.name}</b> · ${dateOnly(s.start)} – ${dateOnly(s.end)}<br>${esc(s.goal)}<br>
            <span class="small muted">Ауқым: ${s.scope.length} тапсырма${s.carry_over ? ` (оның ішінде ауысқан: ${s.carry_over.join(", ")})` : ""}</span></div>`).join("")}
        </div>
        <div class="card"><h2>☕ Жобаның функционалдары</h2><ul class="clean">${P.project.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
          <p class="small muted">Код: Next.js 14, TypeScript, Prisma. Схема провайдері sqlite. Қазіргі тақта төрт адамға және репозиторийдегі күйге тураланған. Қазан симуляциясының метрикасы өзгермеген.</p></div>
      </div>
      <div class="card mt"><h2>🧪 Зертханалық жұмыстың 5 тапсырмасы және Dashboard бөлімдері</h2>
        <table class="t"><thead><tr><th>№</th><th>Тапсырма</th><th>Нәтиже</th><th>Бөлім</th></tr></thead><tbody>
          <tr><td>1</td><td>Жұмыс процесін баптау</td><td>6 баған, WIP лимиттері, ауысу ережелері, DoR/DoD</td><td><a href="#board">Kanban Board</a></td></tr>
          <tr><td>2</td><td>Бірінші спринт</td><td>${s1.scope_count} тапсырма, күнделікті қозғалыс, Review, Retro</td><td><a href="#sprint1">Sprint 1</a></td></tr>
          <tr><td>3</td><td>Ағын метрикалары</td><td>Throughput, CT, P85, WIP, Age, CFD, тар орын: <b>${s1.bottleneck ? esc(COL[s1.bottleneck.stage].name) : "—"}</b></td><td><a href="#metrics">Metrics</a> · <a href="#cfd">CFD</a></td></tr>
          <tr><td>4</td><td>Екінші спринт</td><td>Ретро өзгерісі қолданылды, екі спринт салыстырылды</td><td><a href="#sprint2">Sprint 2</a> · <a href="#compare">Comparison</a></td></tr>
          <tr><td>5</td><td>Ретроспектива және есеп</td><td>Дәл бір SMART әрекет, DOCX/PDF есеп</td><td><a href="#retro">Retrospective</a> · <a href="#report">Report</a></td></tr>
        </tbody></table>
      </div>
      <div class="card mt"><h2>⚙️ Тақта баптаулары</h2>
        <div class="grid g6">${COLS.map((c) => `<div class="card kpi" style="border-top:4px solid ${c.color}"><div class="label">${esc(c.name)}</div><div class="value">${c.wip ?? "∞"}</div><div class="sub">WIP лимиті</div></div>`).join("")}</div>
      </div>`;
  }

  /* 2. Team */
  function pageTeam() {
    const s1 = M.sprints["1"], s2 = M.sprints["2"];
    const cards = DISPLAY_TEAM.map((m) => {
      if (m.id === "ali") {
        const own = BASE.filter((t) => t.current && t.assignee === "ali");
        return `<div class="card">
          <div style="display:flex;gap:12px;align-items:center">${avatar(m.id, true)}<div><h2 style="margin:0">${esc(m.name)}</h2><div class="muted">${esc(m.role)} · ${esc(m.role_full)}</div></div></div>
          <h3>Жауапкершілігі</h3><ul class="clean small">${m.responsibilities.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
          <p class="small muted">Қазан симуляциясының Sprint 1 және Sprint 2 тарихына кірмейді. Қазіргі тақтадағы жұмысы:</p>
          <p>${own.map((t) => chip(t.id)).join(" ") || "—"}</p></div>`;
      }
      const a = s1.per_person[m.id], b = s2.per_person[m.id];
      return `<div class="card">
        <div style="display:flex;gap:12px;align-items:center">${avatar(m.id, true)}<div><h2 style="margin:0">${esc(m.name)}</h2><div class="muted">${esc(m.role)} · ${esc(m.role_full)}</div></div></div>
        <h3>Жауапкершілігі</h3><ul class="clean small">${m.responsibilities.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
        <table class="t"><thead><tr><th></th><th>Sprint 1</th><th>Sprint 2</th></tr></thead><tbody>
          <tr><td>Тапсырмалар</td><td>${a.tasks.map(chip).join("")}</td><td>${b.tasks.map(chip).join("")}</td></tr>
          <tr><td>Аяқталды</td><td>${a.done_count}/${a.task_count} · ${a.sp_done}/${a.sp_total} SP</td><td>${b.done_count}/${b.task_count} · ${b.sp_done}/${b.sp_total} SP</td></tr>
          <tr><td>Орт. Cycle Time</td><td>${fmt(a.avg_ct_days)} күн</td><td>${fmt(b.avg_ct_days)} күн</td></tr>
          <tr><td>Тестілеуге қатысу</td><td>${a.testing_participations}</td><td>${b.testing_participations}</td></tr>
          <tr><td>Code Review</td><td>${a.reviews}</td><td>${b.reviews}</td></tr>
        </tbody></table></div>`;
    }).join("");
    const deps = [];
    for (const sid of ["1", "2"]) {
      for (const tid of SPR[sid].scope) {
        const t = TASK[tid];
        if (String(t.sprint) !== sid) continue;
        for (const d of t.depends_on) {
          const dt_ = TASK[d.id];
          if (dt_.assignee !== t.assignee) deps.push(`<tr><td>Sprint ${sid}</td><td>${chip(tid)} ${avatar(t.assignee)}</td><td>${chip(d.id)} ${avatar(dt_.assignee)}</td><td><span class="pill pill-gray">${d.type}</span></td><td class="small">${esc(d.note || (d.type === "hard" ? "Тәуелділік кемінде Code Review-де болмайынша басталмайды" : ""))}</td></tr>`);
        }
      }
    }
    return `<div class="grid g2">${cards}</div>
      <div class="card mt"><h2>🔗 Қатысушылар арасындағы тәуелділіктер</h2>
        <p class="small muted">hard — тәуелділік кемінде Code Review кезеңінде болмайынша жұмыс басталмайды; soft — келісімшарт/mock бойынша басталады, бірақ тәуелділік аяқталмайынша Done болмайды.</p>
        <div class="table-wrap"><table class="t"><thead><tr><th>Спринт</th><th>Тәуелді тапсырма</th><th>Неге тәуелді</th><th>Түрі</th><th>Түсініктеме</th></tr></thead><tbody>${deps.join("")}</tbody></table></div></div>`;
  }

  /* 3. Kanban board */
  function boardModes() {
    const opts = [["live", "Тікелей тақта (интерактивті)"]];
    for (const sid of ["1", "2"]) M.sprints[sid].cfd.forEach((c, i) => opts.push([`s${sid}-${i}`, `Тарих · Sprint ${sid} · ${c.label}${i ? " (18:00)" : " (09:00)"}`]));
    return opts;
  }
  function pageBoard() {
    const live = state.boardMode === "live";
    let t0 = FAR, tasksNow = liveTasks(), ageRef = liveNow();
    if (!live) {
      const [sid, idx] = state.boardMode.slice(1).split("-");
      t0 = Date.parse(M.sprints[sid].cfd[+idx].t);
      tasksNow = BASE;
      ageRef = t0;
    }
    const filterSet = state.boardSprint === "all" ? null
      : state.boardSprint === "now" ? new Set(BASE.filter((t) => t.current).map((t) => t.id))
      : state.boardSprint === "backlog" ? new Set(BASE.filter((t) => t.sprint === null && !t.current).map((t) => t.id))
      : new Set(SPR[state.boardSprint].scope);
    const visible = tasksNow.filter((t) => (!filterSet || filterSet.has(t.id)) && (state.boardPerson === "all" || t.assignee === state.boardPerson));
    const counts = state.boardSprint === "now"
      ? Object.fromEntries(COLS.map((c) => [c.id, tasksNow.filter((t) => t.current && columnOf(t, t0) === c.id).length]))
      : LM.countsAt(tasksNow, t0);
    const colsHtml = COLS.map((c) => {
      const items = visible.filter((t) => columnOf(t, t0) === c.id);
      const n = counts[c.id];
      const cls = c.wip ? (n > c.wip ? "over" : n === c.wip ? "full" : "") : "";
      return `<div class="col" data-col="${c.id}" role="region" aria-label="Баған: ${esc(c.name)}">
        <div class="col-head"><div class="name"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</div><div class="wip ${cls}" title="Барлық тапсырмалар бойынша">${n}${c.wip ? " / " + c.wip : ""}</div></div>
        <div class="col-body">${items.map((t) => card(t, t0, ageRef, live)).join("") || "<div class='muted small' style='text-align:center;padding:20px 0'>—</div>"}</div></div>`;
    }).join("");
    const liveLog = liveEvents.length
      ? `<table class="t"><thead><tr><th>Уақыт</th><th>Тапсырма</th><th>Жаңа баған</th></tr></thead><tbody>${[...liveEvents].reverse().map((e) => `<tr><td>${dt(e.at)}</td><td>${chip(e.task)}</td><td>${colBadge(e.to)}</td></tr>`).join("")}</tbody></table>`
      : "<p class='muted small'>Әзірге тікелей қозғалыс жоқ. Карточканы басқа бағанға сүйреп апарыңыз немесе карточканы ашып «→» батырмасын басыңыз.</p>";
    return `
      <div class="board-toolbar">
        <select id="b-mode">${boardModes().map(([v, l]) => `<option value="${v}" ${v === state.boardMode ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
        <select id="b-sprint">${[["now", "Қазіргі өнім"], ["all", "Барлық тапсырмалар"], ["1", "Sprint 1 ауқымы"], ["2", "Sprint 2 ауқымы"], ["backlog", "Кезек, SoW сыртымен"]].map(([v, l]) => `<option value="${v}" ${v === state.boardSprint ? "selected" : ""}>${l}</option>`).join("")}</select>
        <select id="b-person"><option value="all">Барлық қатысушылар</option>${DISPLAY_TEAM.map((m) => `<option value="${m.id}" ${m.id === state.boardPerson ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select>
        <label class="small"><input type="checkbox" id="b-strict" ${state.strictWip ? "checked" : ""}> WIP лимитін қатаң сақтау</label>
        <span style="flex:1"></span>
        ${live ? `<button class="btn danger" id="b-reset" ${liveEvents.length ? "" : "disabled"}>↺ Тікелей өзгерістерді тазалау (${liveEvents.length})</button>` : `<span class="pill pill-gray">Тарих режимі: тек қарау</span>`}
      </div>
      ${live ? `<div class="note info small" style="margin-bottom:12px">Қазіргі өнім: мәзір, себет, тапсырыс, бронь, пікір, әкімші, sandbox. Төртінші адам — Мұхамеджан Әли, Project Manager. Карточканы сүйреп ауыстыруға болады. Sprint 1 және Sprint 2 — қазан симуляциясы, оның метрикасы қайта саналмайды.</div>` : ""}
      <div class="board">${colsHtml}</div>
      <div class="grid g2 mt">
        <div class="card"><h2>📜 Ауысу ережелері</h2><div class="table-wrap"><table class="t"><thead><tr><th>Қайдан → Қайда</th><th>Ереже</th></tr></thead><tbody>
          ${P.transitions.map((r) => `<tr><td style="white-space:nowrap">${esc(COL[r.from].name)} → ${esc(COL[r.to].name)}</td><td class="small">${esc(r.rule)}</td></tr>`).join("")}</tbody></table></div></div>
        <div class="card"><h2>📏 WIP лимиттерінің негіздемесі</h2><div class="table-wrap"><table class="t"><thead><tr><th>Баған</th><th>WIP</th><th>Негіздеме</th></tr></thead><tbody>
          ${COLS.map((c) => `<tr><td>${esc(c.name)}</td><td>${c.wip ?? "∞"}</td><td class="small">${esc(c.wip_reason)}</td></tr>`).join("")}</tbody></table></div></div>
      </div>
      <div class="grid g3 mt">
        <div class="card"><h2>✅ Definition of Ready</h2>${P.dor.map((d) => `<div class="check"><span class="ic y">✓</span>${esc(d.text)}</div>`).join("")}</div>
        <div class="card"><h2>🏁 Definition of Done</h2>${P.dod.map((d) => `<div class="check"><span class="ic y">✓</span>${esc(d.text)}</div>`).join("")}</div>
        <div class="card"><h2>🕹 Тікелей қозғалыстар журналы</h2>${liveLog}</div>
      </div>`;
  }
  function card(t, t0, ageRef, live) {
    const st = columnOf(t, t0);
    const ip = LM.firstAt(t, "in_progress");
    const age = LM.WIP_STATES.includes(st) && ip !== null && ip <= ageRef ? LM.hoursBetween(ip, ageRef) / 24 : null;
    const rework = t.history.filter((e) => Date.parse(e.at) <= t0).some((e, i, arr) => i > 0 && e.to === "in_progress" && ["testing", "code_review"].includes(arr[i - 1].to));
    const carry = SPR["2"].carry_over.includes(t.id);
    return `<div class="kcard" data-task="${t.id}" role="button" tabindex="0" aria-label="${t.id} ${esc(t.title)}" ${live ? "data-drag" : ""} style="border-left-color:${TEAM[t.assignee].color}">
      <div class="top"><span>${t.id}</span>${avatar(t.assignee)}</div>
      <div class="title">${esc(t.title)}</div>
      <div class="meta"><div class="tags"><span class="tag sp">${t.story_points} SP</span><span class="tag prio-${esc(t.priority)}">${esc(t.priority)}</span>
        ${carry ? '<span class="tag carry">ауысқан</span>' : ""}${rework ? '<span class="tag rework">rework</span>' : ""}</div>
        ${age !== null ? `<span class="tag age" title="Work Item Age">⏱ ${fmt(age)} к</span>` : ""}</div></div>`;
  }
  function afterBoard() {
    $("#b-mode").onchange = (e) => { state.boardMode = e.target.value; render(); };
    $("#b-sprint").onchange = (e) => { state.boardSprint = e.target.value; render(); };
    $("#b-person").onchange = (e) => { state.boardPerson = e.target.value; render(); };
    $("#b-strict").onchange = (e) => { state.strictWip = e.target.checked; };
    const reset = $("#b-reset");
    if (reset) reset.onclick = async () => {
      if (await askModal({ title: "Тікелей өзгерістерді тазалау", body: "<p>Dashboard-та жасалған барлық қозғалыс өшіріледі. Спринттердің сақталған тарихы өзгермейді.</p>", okText: "Тазалау" })) {
        liveEvents = []; saveLive(); render();
      }
    };
    if (state.boardMode !== "live") return;
    document.querySelectorAll(".kcard[data-drag]").forEach((el) => el.addEventListener("pointerdown", (e) => startDrag(e, el)));
  }

  /* Pointer негізіндегі сүйреу: тышқан мен сенсорлы экранда бірдей жұмыс істейді */
  let suppressClick = false;
  function startDrag(e, el) {
    if (e.button !== 0) return;
    const sx = e.clientX, sy = e.clientY;
    let ghost = null, overCol = null;
    const colAt = (x, y) => {
      if (ghost) ghost.style.display = "none";
      const c = document.elementFromPoint(x, y)?.closest(".col");
      if (ghost) ghost.style.display = "";
      return c;
    };
    const move = (ev) => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        const r = el.getBoundingClientRect();
        ghost = el.cloneNode(true);
        Object.assign(ghost.style, { position: "fixed", width: r.width + "px", pointerEvents: "none", zIndex: 40, transform: "rotate(2deg)", boxShadow: "0 12px 30px rgba(15,23,42,.25)" });
        ghost.dataset.dx = sx - r.left;
        ghost.dataset.dy = sy - r.top;
        document.body.appendChild(ghost);
        el.classList.add("dragging");
      }
      ghost.style.left = ev.clientX - ghost.dataset.dx + "px";
      ghost.style.top = ev.clientY - ghost.dataset.dy + "px";
      const c = colAt(ev.clientX, ev.clientY);
      if (c !== overCol) {
        overCol?.classList.remove("drop-ok");
        c?.classList.add("drop-ok");
        overCol = c;
      }
    };
    const up = (ev) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (!ghost) return;
      ghost.remove();
      el.classList.remove("dragging");
      overCol?.classList.remove("drop-ok");
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 50);
      const c = colAt(ev.clientX, ev.clientY);
      if (c) attemptMove(el.dataset.task, c.dataset.col);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  /* 4–5. Sprint pages */
  function pageSprint(sid) {
    const s = M.sprints[sid], sp = SPR[sid], rv = sp.review;
    const ct = s.cycle_time;
    const eod = Object.fromEntries(s.cfd.slice(1).map((c) => [c.label, c.counts]));
    const rows = s.tasks.map((r) => {
      const started = r.start && Date.parse(r.start) <= Date.parse(s.end);
      return `<tr class="clickable" data-task="${r.id}"><td><b>${r.id}</b>${r.carried_over ? ' <span class="tag carry">ауысқан</span>' : ""}</td><td>${esc(r.title)}</td><td>${avatar(r.assignee)} ${esc(TEAM[r.assignee].short)}</td>
        <td><span class="tag prio-${esc(r.priority)}">${esc(r.priority)}</span></td><td class="num">${r.story_points}</td><td>${started ? dt(r.start) : "—"}</td><td>${r.completed_in_sprint ? dt(r.done) : "—"}</td>
        <td class="num">${r.cycle_time_days !== null ? fmt(r.cycle_time_days) : r.age_end_days !== null ? `<span class="muted">жасы ${fmt(r.age_end_days)}</span>` : "—"}</td><td>${colBadge(r.status_end)}</td>
        <td class="small">${TASK[r.id].acceptance_criteria.length} AC</td></tr>`;
    }).join("");
    const days = s.daily_log.map((d) => `<div class="day"><h4><span>${d.label}</span><span class="muted">${d.events.length} оқиға</span></h4>
      ${d.events.map((e) => `<div class="ev"><span class="time">${e.time}</span><span>${chip(e.task)} → <span class="to" style="color:${shade(COL[e.to].color)}">${esc(COL[e.to].name)}</span>
        <span class="muted">· ${e.by.map((b) => (TEAM[b] ? TEAM[b].short : b)).join("+")}</span>${e.note && /АҚАУ|WIP|бірлескен|Бірлескен|ереже/.test(e.note) ? `<br><span class="small" style="color:#9a3412">${esc(e.note)}</span>` : ""}</span></div>`).join("")}
      <div class="eod">${["ready", "in_progress", "code_review", "testing", "done"].map((k) => `<span class="pill" style="background:${COL[k].color}22;color:${shade(COL[k].color)}">${COL[k].name.split(" ")[0]} ${eod[d.label][k]}</span>`).join("")}</div></div>`).join("");
    const ev = M.action_evaluation;
    const extra = sid === "1"
      ? `<div class="card mt"><h2>🔁 Sprint Retrospective (қысқаша)</h2><p>Тар орын: <b>${esc(COL[RETRO.bottleneck_stage].name)}</b>. Қабылданған жалғыз әрекет: <b>${esc(ACTION.title)}</b> — иесі ${esc(TEAM[ACTION.owner].name)}.</p><a class="btn" href="#retro">Толық хаттама →</a></div>`
      : `<div class="note ok mt"><b>Ретроспектива өзгерісі қолданылды (${esc(ACTION.id)}):</b> ${esc(ACTION.description)}<br>
          Нәтиже: Testing кезегі ${fmt(ev.before)} → ${fmt(ev.after)} (−${fmt1(ev.reduction_pct)}%), әзірлеушінің тестілеуге қатысуы ${pct(s.cross_testing.pct)} (${s.cross_testing.with_dev}/${s.cross_testing.dev_done}).</div>`;
    return `
      <div class="note info"><b>Спринт мақсаты:</b> ${esc(sp.goal)}<br><span class="small">${dateOnly(sp.start)} – ${dateOnly(sp.end)} · 1 апта · 5 жұмыс күні${sp.carry_over ? ` · Sprint 1-ден ауысқан: ${sp.carry_over.join(", ")}` : ""}</span></div>
      <div class="grid g6 mt">
        ${kpi("Ауқым", s.scope_count, `${s.sp_scope} Story Points`)}
        ${kpi("Аяқталды", s.throughput, `${pct(s.completion_pct)} · ${s.sp_done} SP`)}
        ${kpi("Throughput / күн", fmt(s.throughput_avg_per_day), s.throughput_per_day.map((d) => d.count).join(" · "))}
        ${kpi("Average CT", fmt(ct.avg_days), "күн")}
        ${kpi("P85 CT", fmt(ct.p85_days), `күн · k=${ct.p85_rank} / n=${ct.n}`)}
        ${kpi("Testing (18:00)", fmt(s.testing.avg_eod), `шыңы ${s.testing.peak} · бұзылу ${s.testing.violations}`, sid === "2")}
      </div>
      ${sid === "2" ? extra : ""}
      <div class="card mt"><h2>📋 Sprint Backlog</h2><div class="table-wrap"><table class="t"><thead><tr><th>ID</th><th>Тапсырма</th><th>Орындаушы</th><th>Басымдық</th><th class="num">SP</th><th>Басталды</th><th>Аяқталды</th><th class="num">Cycle Time, күн</th><th>Статус (соңы)</th><th>AC</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="small muted">Жолды басса, тапсырманың User Story, Acceptance Criteria және толық тарихы ашылады.</p></div>
      <div class="card mt"><h2>📅 Апта ішіндегі жұмыс қозғалысы</h2><div class="days">${days}</div></div>
      <div class="grid g2 mt">
        <div class="card"><h2>🎬 Sprint Review · ${dt(rv.date)}</h2><p><b>Мақсаттың орындалуы:</b> ${esc(rv.goal_status)}</p>
          <h3>Демо</h3><ul class="clean">${rv.demo.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
          <h3>Аяқталмаған жұмыс</h3><ul class="clean">${rv.not_done_explanation.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
          <h3>Кері байланыс</h3><ul class="clean">${rv.feedback.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div class="card"><h2>📊 Нәтижелер</h2>
          <h3>Орындалған (${s.completed.length})</h3><div>${s.completed.map(chip).join("")}</div>
          <h3>Орындалмаған (${s.not_completed.length})</h3><div>${s.not_completed.map((x) => `${chip(x.id)} ${colBadge(x.status)}`).join("<br>") || "—"}</div>
          <h3>Rework</h3><div class="small">${s.rework.map((x) => `${chip(x.task)} ${dt(x.t)} — ${esc(x.note)}`).join("<br>") || "—"}</div>
          <h3>⚠️ Кедергілер</h3><ol class="clean small">${sp.impediments.map((i) => `<li>${esc(i.text)} <span class="muted">(${esc(TEAM[i.owner].short)})</span></li>`).join("")}</ol>
          <h3>Қатысушылар бойынша</h3><table class="t"><tbody>${P.team.map((m) => { const pp = s.per_person[m.id]; return `<tr><td>${avatar(m.id)} ${esc(m.short)}</td><td>${pp.done_count}/${pp.task_count} тапсырма</td><td>${pp.sp_done}/${pp.sp_total} SP</td><td>тест: ${pp.testing_participations}</td></tr>`; }).join("")}</tbody></table>
        </div>
      </div>
      ${sid === "1" ? extra : ""}`;
  }

  /* 6. Metrics */
  function sprintSeg(key) {
    return `<div class="seg">${["1", "2"].map((s) => `<button data-seg="${key}" data-v="${s}" class="${state[key] === s ? "on" : ""}">Sprint ${s}</button>`).join("")}</div>`;
  }
  function pageMetrics() {
    const s = M.sprints[state.metricsSprint], ct = s.cycle_time;
    const sorted = ct.values;
    const ageRows = s.aging_daily.map((d) => `<tr><td>${d.label}</td><td>${d.items.map((i) => `${chip(i.id)} <span class="small">${fmt(i.age_days)} к · ${esc(COL[i.status].name)}</span>`).join("<br>") || "—"}</td></tr>`).join("");
    return `
      <div class="grid g6">
        ${kpi("Throughput", s.throughput, `${fmt(s.throughput_avg_per_day)} тапсырма/күн`)}
        ${kpi("Average Cycle Time", fmt(ct.avg_days), `күн · медиана ${fmt(ct.median_days)}`)}
        ${kpi("P85 Cycle Time", fmt(ct.p85_days), `nearest-rank · интерполяция ${fmt(ct.p85_linear_days)}`)}
        ${kpi("WIP (18:00 орташа)", fmt(s.wip.avg_eod), `жұмыс уақыты бойынша ${fmt(s.wip.tw_avg)} · шыңы ${s.wip.peak}`)}
        ${kpi("Work Item Age (соңы)", s.age_end.map((a) => `${fmt(a.age_days)}`).join(" · ") || "—", s.age_end.map((a) => a.id).join(", ") || "аяқталмаған жұмыс жоқ")}
        ${kpi("Тар орын", s.bottleneck ? esc(COL[s.bottleneck.stage].name) : "жоқ", s.bottleneck ? `шың/WIP = ${fmt(s.bottleneck.peak_ratio)}` : "WIP лимиті бұзылмады", !!s.bottleneck)}
      </div>
      <div class="grid g2 mt">
        <div class="card"><h2>Throughput (күндік және жинақталған)</h2><div class="chart-box"><canvas id="c-tp"></canvas></div></div>
        <div class="card"><h2>Cycle Time (өсу ретімен), орташа және P85</h2><div class="chart-box"><canvas id="c-ct"></canvas></div></div>
        <div class="card"><h2>Cycle Time Distribution</h2><div class="chart-box"><canvas id="c-ctd"></canvas></div></div>
        <div class="card"><h2>WIP өзгерісі (сағат сайын)</h2><div class="chart-box"><canvas id="c-wip"></canvas></div></div>
      </div>
      <div class="grid g2 mt">
        <div class="card"><h2>🧮 P85 есептеу (nearest-rank)</h2>
          <p>n = ${ct.n}; k = ⌈0,85 · ${ct.n}⌉ = ⌈${fmt(0.85 * ct.n)}⌉ = <b>${ct.p85_rank}</b>. Сұрыпталған қатардың ${ct.p85_rank}-ші мәні: <b>${fmt(ct.p85_days)} күн</b>.</p>
          <div class="table-wrap" style="max-height:330px"><table class="t"><thead><tr><th>#</th><th>Тапсырма</th><th class="num">Сағ</th><th class="num">Күн</th></tr></thead><tbody>
            ${sorted.map((v, i) => `<tr style="${i + 1 === ct.p85_rank ? "background:#fee2e2;font-weight:700" : ""}"><td>${i + 1}</td><td>${chip(v.id)}</td><td class="num">${fmt(v.hours)}</td><td class="num">${fmt(v.days)}</td></tr>`).join("")}
          </tbody></table></div>
          <p class="small muted">Average = ${fmt(sorted.reduce((a, v) => a + v.days, 0))} / ${ct.n} = ${fmt(ct.avg_days)} күн. Салыстыру: сызықтық интерполяция (PERCENTILE.INC) = ${fmt(ct.p85_linear_days)} күн.</p></div>
        <div class="card"><h2>⏱ Work Item Age</h2>
          <p class="small muted">Әр жұмыс күнінің 18:00-індегі аяқталмаған белсенді тапсырмалардың жасы (өлшеу сәті − алғаш In Progress).</p>
          <div class="table-wrap" style="max-height:380px"><table class="t"><thead><tr><th>Сәт</th><th>Тапсырмалар және жасы</th></tr></thead><tbody>${ageRows}</tbody></table></div></div>
      </div>
      <div class="card mt"><h2>📐 Анықтамалар мен әдістер</h2><table class="t"><tbody>${Object.entries(D.pyMetrics.method).map(([k, v]) => `<tr><td style="width:140px"><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join("")}</tbody></table></div>
      <div class="card mt"><h2>🚦 Бағандар жүктемесі және WIP лимиттері</h2><table class="t"><thead><tr><th>Баған</th><th class="num">WIP</th><th class="num">Шыңы</th><th class="num">Орташа (18:00)</th><th class="num">Орташа (жұмыс уақыты)</th><th class="num">Бұзылу</th><th class="num">Лимиттен асқан, сағ</th></tr></thead><tbody>
        ${["ready", "in_progress", "code_review", "testing"].map((c) => { const cs = s.column_stats[c]; return `<tr><td>${colBadge(c)}</td><td class="num">${cs.wip_limit}</td><td class="num">${cs.peak}</td><td class="num">${fmt(cs.avg_eod)}</td><td class="num">${fmt(cs.tw_avg)}</td><td class="num">${cs.violations ? `<span class="pill pill-bad">${cs.violations}</span>` : 0}</td><td class="num">${fmt(cs.over_limit_hours)}</td></tr>`; }).join("")}
      </tbody></table></div>`;
  }
  function afterMetrics() {
    const s = M.sprints[state.metricsSprint], ct = s.cycle_time;
    chart("c-tp", { data: { labels: s.throughput_per_day.map((d) => d.label), datasets: [
      { type: "bar", label: "Күндік", data: s.throughput_per_day.map((d) => d.count), backgroundColor: "#22c55e", yAxisID: "y" },
      { type: "line", label: "Жинақталған", data: s.throughput_per_day.map((d) => d.cumulative), borderColor: "#111827", backgroundColor: "#111827", yAxisID: "y2", tension: 0.2 }] },
      options: { scales: { y: { beginAtZero: true, ticks: { precision: 0 }, title: { display: true, text: "тапсырма/күн" } }, y2: { position: "right", beginAtZero: true, max: s.scope_count, grid: { display: false } } } } });
    const carry = new Set(s.carry_over);
    chart("c-ct", { data: { labels: ct.values.map((v) => v.id), datasets: [
      { type: "bar", label: "Cycle Time, күн", data: ct.values.map((v) => LM.r2(v.days)), backgroundColor: ct.values.map((v) => (carry.has(v.id) ? "#f59e0b" : "#6366f1")) },
      { type: "line", label: `Орташа ${fmt(ct.avg_days)}`, data: ct.values.map(() => LM.r2(ct.avg_days)), borderColor: "#10b981", borderDash: [6, 4], pointRadius: 0 },
      { type: "line", label: `P85 ${fmt(ct.p85_days)}`, data: ct.values.map(() => LM.r2(ct.p85_days)), borderColor: "#f43f5e", borderDash: [2, 3], pointRadius: 0 }] },
      options: { scales: { y: { beginAtZero: true, title: { display: true, text: "күн" } } } } });
    const edges = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5];
    const hist = (vals) => edges.slice(0, -1).map((a, i) => vals.filter((v) => v.days >= a && v.days < edges[i + 1]).length);
    chart("c-ctd", { type: "bar", data: { labels: edges.slice(0, -1).map((a, i) => `${fmt1(a)}–${fmt1(edges[i + 1])}`), datasets: ["1", "2"].map((sid) => ({ label: `Sprint ${sid}`, data: hist(M.sprints[sid].cycle_time.values), backgroundColor: S_COL[sid] })) },
      options: { scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { title: { display: true, text: "Cycle Time, күн" } } } } });
    const h = s.wip.hourly;
    chart("c-wip", { type: "line", data: { labels: h.map((p) => p.label), datasets: [
      ...["in_progress", "code_review", "testing"].map((k, i) => ({ label: COL[k].name, data: h.map((p) => p[k]), backgroundColor: COL[k].color + "cc", borderColor: COL[k].color, fill: i === 0 ? "origin" : "-1", stepped: true, pointRadius: 0, stack: "w" })),
      { label: `Жалпы WIP лимиті ${s.wip.limit_total}`, data: h.map(() => s.wip.limit_total), borderColor: "#111827", borderDash: [6, 4], pointRadius: 0, fill: false, stack: "l1" },
      { label: "Testing WIP лимиті 2", data: h.map(() => COL.testing.wip), borderColor: "#f43f5e", borderDash: [2, 3], pointRadius: 0, fill: false, stack: "l2" }] },
      options: { scales: { y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } }, x: { ticks: { maxTicksLimit: 10 } } }, interaction: { mode: "index", intersect: false } } });
  }

  /* 7. CFD */
  function cfdSeries(s) {
    if (state.cfdGran === "eod") return s.cfd.map((c) => ({ label: c.label, counts: c.counts }));
    const scope = s.scope.map((i) => TASK[i]);
    return s.wip.hourly.map((h) => ({ label: h.label, counts: LM.countsAt(scope, Date.parse(h.t)) }));
  }
  function pageCfd() {
    const s = M.sprints[state.cfdSprint];
    const ts = s.cfd.map((c) => c.counts.testing), ds = s.cfd.map((c) => c.counts.done);
    const pk = ts.indexOf(Math.max(...ts));
    const rank = s.bottleneck_ranking.map((x) => `<tr ${s.bottleneck && x.stage === s.bottleneck.stage ? 'style="background:#fee2e2;font-weight:700"' : ""}><td>${colBadge(x.stage)}</td><td class="num">${COL[x.stage].wip}</td><td class="num">${fmt(x.peak_ratio)}</td><td class="num">${fmt(x.avg_ratio)}</td><td class="num">${x.violations}</td><td class="num">${fmt(x.over_limit_hours)}</td></tr>`).join("");
    const analysis = s.bottleneck
      ? `<p>Testing жолағы <b>${s.cfd[pk - 1].label}</b> мен <b>${s.cfd[pk].label}</b> аралығында ${ts[pk - 1]}-ден <b>${ts[pk]}</b>-ке кеңейді, ал Done сол уақытта тек ${ds[pk] - ds[pk - 1]}-ге өсті. Testing-ке кіру жылдамдығы шығудан асып кетті — кезек жиналды. Келесі күні Done ${ds[pk + 1] - ds[pk]}-ке күрт өсті (жиналған кезек бір күнде «сарқылды»).</p>
         <p><b>Тар орын — ${esc(COL[s.bottleneck.stage].name)}.</b> Себептері: ${RETRO.root_causes.map(esc).join(" ")}</p>`
      : `<p>Sprint 2-де ешбір кезеңде WIP лимиті бұзылмады, Testing жолағы бүкіл спринт бойы жіңішке (күн соңындағы орташа ${fmt(s.testing.avg_eod)}), Done жолағы күн сайын біркелкі өсті: ${s.throughput_per_day.map((d) => d.count).join(" · ")}. Тар орын белгілері анықталмады.</p>`;
    return `
      <div class="card"><h2>Cumulative Flow Diagram · ${s.name}</h2><div class="chart-box tall"><canvas id="c-cfd"></canvas></div>
        <p class="small muted">${esc(D.pyMetrics.method.cfd)} «Сағат сайын» режимі сол тарихтан 09:00–18:00 аралығындағы әр сағатқа есептеледі.</p></div>
      <div class="grid g2 mt">
        <div class="card"><h2>🔍 CFD талдауы</h2>${analysis}</div>
        <div class="card"><h2>🚧 Тар орынды автоматты анықтау</h2><p class="small muted">${esc(D.pyMetrics.method.bottleneck)}</p>
          <table class="t"><thead><tr><th>Кезең</th><th class="num">WIP</th><th class="num">Шың/WIP</th><th class="num">Орт./WIP</th><th class="num">Бұзылу</th><th class="num">Асқан, сағ</th></tr></thead><tbody>${rank}</tbody></table></div>
      </div>
      <div class="card mt"><h2>CFD деректері (күн соңындағы суреттер)</h2><table class="t"><thead><tr><th>Сәт</th>${["backlog", "ready", "in_progress", "code_review", "testing", "done"].map((k) => `<th class="num">${esc(COL[k].name)}</th>`).join("")}</tr></thead><tbody>
        ${s.cfd.map((c, i) => `<tr ${i === pk && s.bottleneck ? 'style="background:#fff1f2"' : ""}><td>${c.label}</td>${["backlog", "ready", "in_progress", "code_review", "testing", "done"].map((k) => `<td class="num">${c.counts[k]}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function afterCfd() {
    const s = M.sprints[state.cfdSprint];
    const series = cfdSeries(s);
    chart("c-cfd", { type: "line", data: { labels: series.map((x) => x.label), datasets: STACK.map((k, i) => ({
      label: COL[k].name, data: series.map((x) => x.counts[k]), backgroundColor: COL[k].color + "e6", borderColor: COL[k].color, fill: i === 0 ? "origin" : "-1", pointRadius: state.cfdGran === "eod" ? 3 : 0, tension: 0, stepped: state.cfdGran !== "eod" })) },
      options: { scales: { y: { stacked: true, beginAtZero: true, max: s.scope_count, ticks: { precision: 0 }, title: { display: true, text: "тапсырмалар саны" } }, x: { ticks: { maxTicksLimit: 12 } } }, interaction: { mode: "index", intersect: false }, plugins: { legend: { reverse: true } } } });
  }

  /* 8. Retrospective */
  function pageRetro() {
    const ev = M.action_evaluation, s1 = M.sprints["1"];
    const q = (n, title, body) => `<div class="card"><div class="retro-q"><div class="num">${n}</div><div style="flex:1"><h2>${title}</h2>${body}</div></div></div>`;
    const ul = (arr) => `<ul class="clean">${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    const fill = Math.min(100, (ev.reduction_pct / 100) * 100);
    return `
      <div class="note info"><b>Хаттама № ${RETRO.id}</b> · Sprint ${RETRO.sprint} ретроспективасы · ${dt(RETRO.date)} · Фасилитатор: ${esc(TEAM[RETRO.facilitator].name)} · Қатысушылар: ${RETRO.participants.map((p) => esc(TEAM[p].name)).join(", ")}<br><span class="small">${esc(RETRO.format)}</span>
        <span class="pill ${RETRO.actions.length === 1 ? "pill-ok" : "pill-bad"}" style="margin-left:6px">Негізгі әрекет саны: ${RETRO.actions.length}</span></div>
      <div class="grid g2 mt">
        ${q(1, "Не жақсы орындалды?", ul(RETRO.went_well))}
        ${q(2, "Қандай мәселелер болды?", ul(RETRO.problems))}
        ${q(3, "Қай кезеңде тар орын анықталды?", `<p><b>${esc(COL[RETRO.bottleneck_stage].name)}</b> — шыңы ${s1.testing.peak} (WIP ${COL.testing.wip}), күн соңындағы орташа ${fmt(s1.testing.avg_eod)}, лимит ${s1.testing.violations} рет бұзылды, лимиттен асқан уақыт ${fmt(s1.testing.over_limit_hours)} сағ. <a href="#cfd">CFD →</a></p>`)}
        ${q(4, "Неліктен бұл мәселе пайда болды?", ul(RETRO.root_causes))}
      </div>
      <div class="card mt" style="border:2px solid var(--brand)"><div class="retro-q"><div class="num">5</div><div style="flex:1">
        <h2>Қандай өзгеріс қабылданды? <span class="pill">${esc(ACTION.id)}</span></h2>
        <p><b>${esc(ACTION.title)}.</b> ${esc(ACTION.description)}</p>
        <div class="mt">${Object.entries(ACTION.smart).map(([k, v]) => `<div class="smart"><b>${k}</b><div>${esc(v)}</div></div>`).join("")}</div></div></div></div>
      <div class="grid g3 mt">
        ${q(6, "Әрекет иесі кім?", `<p>${avatar(ACTION.owner)} <b>${esc(TEAM[ACTION.owner].name)}</b> (${esc(TEAM[ACTION.owner].role)})</p>`)}
        ${q(7, "Орындау мерзімі қандай?", `<p>Sprint ${ACTION.applies_to_sprint} бойы (${dateOnly(SPR["2"].start)} – ${dateOnly(SPR["2"].end)}); тексеру — ${dt(ACTION.due)} Sprint Review.</p>`)}
        ${q(8, "Тиімділігі қалай өлшенеді?", `<p><b>${esc(ACTION.metric.name)}</b> ≥ ${ACTION.metric.target_reduction_pct}%-ға азаюы керек. ${esc(ACTION.metric.source)}.</p>`)}
      </div>
      <div class="card mt"><h2>📏 Тексеру нәтижесі (код арқылы есептелді)</h2>
        <div class="grid g4">
          ${kpi("Sprint 1", fmt(ev.before), "Testing, 18:00 орташа")}
          ${kpi("Sprint 2", fmt(ev.after), "Testing, 18:00 орташа")}
          ${kpi("Азаю", `${fmt1(ev.reduction_pct)}%`, `мақсат ≥ ${ev.target_reduction_pct}% (шек ≤ ${fmt(ev.threshold_value)})`)}
          ${kpi("Қорытынды", ev.achieved ? "✓ Орындалды" : "✗ Орындалмады", "SMART мақсаты", true)}
        </div>
        <div class="mt"><div class="bar"><span style="width:${fill}%"></span><div class="target" style="left:${ev.target_reduction_pct}%"></div></div>
          <div class="small muted" style="margin-top:6px">Қара сызық — ${ev.target_reduction_pct}% мақсат; жасыл — нақты азаю ${fmt1(ev.reduction_pct)}%.</div></div>
        <table class="t mt"><thead><tr><th>Қосымша көрсеткіш</th><th class="num">Sprint 1</th><th class="num">Sprint 2</th></tr></thead><tbody>
          <tr><td>Testing WIP лимитінің бұзылуы</td><td class="num">${ev.supporting.testing_violations[0]}</td><td class="num">${ev.supporting.testing_violations[1]}</td></tr>
          <tr><td>Testing-тегі ең үлкен саны</td><td class="num">${ev.supporting.peak_testing[0]}</td><td class="num">${ev.supporting.peak_testing[1]}</td></tr>
          <tr><td>Testing кезеңінде болудың орташа уақыты, сағ</td><td class="num">${fmt(ev.supporting.avg_testing_hours[0])}</td><td class="num">${fmt(ev.supporting.avg_testing_hours[1])}</td></tr>
          <tr><td>Testing → Done ауысуына әзірлеушінің қатысуы</td><td class="num">${pct(ev.supporting.cross_testing_pct[0])}</td><td class="num">${pct(ev.supporting.cross_testing_pct[1])}</td></tr>
        </tbody></table>
        <div class="chart-box short mt"><canvas id="c-retro"></canvas></div></div>`;
  }
  function afterRetro() {
    const ev = M.action_evaluation;
    chart("c-retro", { type: "line", data: { labels: ["1-күн", "2-күн", "3-күн", "4-күн", "5-күн"], datasets: [
      ...["1", "2"].map((sid) => ({ label: `Sprint ${sid}`, data: M.sprints[sid].testing.eod.map((d) => d.value), borderColor: S_COL[sid], backgroundColor: S_COL[sid], borderWidth: 3, tension: 0.15 })),
      { label: `SMART шегі ≤ ${fmt(ev.threshold_value)}`, data: Array(5).fill(LM.r2(ev.threshold_value)), borderColor: "#10b981", borderDash: [6, 4], pointRadius: 0 },
      { label: "Testing WIP лимиті", data: Array(5).fill(COL.testing.wip), borderColor: "#f43f5e", borderDash: [2, 3], pointRadius: 0 }] },
      options: { scales: { y: { beginAtZero: true, ticks: { precision: 0 }, title: { display: true, text: "Testing (18:00)" } } } } });
  }

  /* 9. Comparison */
  function pageCompare() {
    const s1 = M.sprints["1"], s2 = M.sprints["2"];
    const rows = M.comparison.map((c) => {
      const f = (v) => (c.unit === "%" ? pct(v) : num(v));
      const [cls, txt] = TREND[c.trend];
      return `<tr><td>${esc(c.label)}</td><td>${esc(c.unit)}</td><td class="num">${f(c.s1)}</td><td class="num">${f(c.s2)}</td><td class="num">${c.delta === null ? "—" : (c.delta > 0 ? "+" : "") + num(c.delta)}</td><td class="num">${pct(c.pct, true)}</td><td><span class="pill ${cls}">${txt}</span></td></tr>`;
    }).join("");
    const carry = s2.cycle_time.values.filter((v) => s2.carry_over.includes(v.id));
    return `
      <div class="card"><h2>📊 Екі спринттің салыстырмалы көрсеткіштері</h2><div class="table-wrap" style="max-height:none"><table class="t"><thead><tr><th>Көрсеткіш</th><th>Бірлік</th><th class="num">Sprint 1</th><th class="num">Sprint 2</th><th class="num">Δ</th><th class="num">Δ, %</th><th>Бағасы</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="small muted">Барлық мән тапсырма тарихынан автоматты есептелді. ±2%-дан аз өзгеріс «өзгеріссіз» деп белгіленеді.</p></div>
      <div class="note mt"><b>Cycle Time-ты адал түсіндіру.</b> Sprint 2-де Sprint 1-ден ауысқан ${carry.map((v) => `${v.id} (${fmt(v.days)} күн)`).join(", ")} аяқталды; олардың Cycle Time мәніне демалыс күндері кірді. Анықтама бойынша олар Sprint 2-нің метрикаларына жатады, сондықтан алынып тасталмады. Sprint 2 ішінде басталған ${s2.cycle_time_new.n} тапсырма бойынша Average CT = <b>${fmt(s2.cycle_time_new.avg_days)}</b> күн, P85 = <b>${fmt(s2.cycle_time_new.p85_days)}</b> күн (Sprint 1: ${fmt(s1.cycle_time.avg_days)} / ${fmt(s1.cycle_time.p85_days)}).</div>
      <div class="grid g2 mt">
        <div class="card"><h2>Негізгі көрсеткіштер</h2><div class="chart-box"><canvas id="c-cmp"></canvas></div></div>
        <div class="card"><h2>Testing кезегі (18:00)</h2><div class="chart-box"><canvas id="c-cmp-t"></canvas></div></div>
        <div class="card"><h2>Күндік Throughput</h2><div class="chart-box"><canvas id="c-cmp-tp"></canvas></div></div>
        <div class="card"><h2>Cycle Time: орташа және P85</h2><div class="chart-box"><canvas id="c-cmp-ct"></canvas></div></div>
        <div class="card"><h2>Sprint 1 · CFD</h2><div class="chart-box short"><canvas id="c-cmp-cfd1"></canvas></div></div>
        <div class="card"><h2>Sprint 2 · CFD</h2><div class="chart-box short"><canvas id="c-cmp-cfd2"></canvas></div></div>
      </div>`;
  }
  function afterCompare() {
    const C = Object.fromEntries(M.comparison.map((c) => [c.key, c]));
    const keys = ["throughput", "avg_wip_eod", "peak_wip", "avg_eod_testing", "peak_testing", "testing_violations", "rework"];
    chart("c-cmp", { type: "bar", data: { labels: keys.map((k) => C[k].label.replace(" (аяқталған тапсырмалар)", "")), datasets: ["1", "2"].map((sid) => ({ label: `Sprint ${sid}`, data: keys.map((k) => LM.r2(C[k]["s" + sid])), backgroundColor: S_COL[sid] })) },
      options: { indexAxis: "y", scales: { x: { beginAtZero: true } } } });
    chart("c-cmp-t", { type: "line", data: { labels: ["1-күн", "2-күн", "3-күн", "4-күн", "5-күн"], datasets: [
      ...["1", "2"].map((sid) => ({ label: `Sprint ${sid} (орт. ${fmt(M.sprints[sid].testing.avg_eod)})`, data: M.sprints[sid].testing.eod.map((d) => d.value), borderColor: S_COL[sid], backgroundColor: S_COL[sid], borderWidth: 3 })),
      { label: "WIP лимиті", data: Array(5).fill(COL.testing.wip), borderColor: "#f43f5e", borderDash: [2, 3], pointRadius: 0 }] },
      options: { scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
    chart("c-cmp-tp", { type: "bar", data: { labels: ["1-күн", "2-күн", "3-күн", "4-күн", "5-күн"], datasets: ["1", "2"].map((sid) => ({ label: `Sprint ${sid} (барлығы ${M.sprints[sid].throughput})`, data: M.sprints[sid].throughput_per_day.map((d) => d.count), backgroundColor: S_COL[sid] })) },
      options: { scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
    const g = [["Sprint 1", M.sprints["1"].cycle_time], ["Sprint 2 (барлығы)", M.sprints["2"].cycle_time], ["Sprint 2 (спринтте басталған)", M.sprints["2"].cycle_time_new]];
    chart("c-cmp-ct", { type: "bar", data: { labels: g.map((x) => x[0]), datasets: [
      { label: "Average CT, күн", data: g.map((x) => LM.r2(x[1].avg_days)), backgroundColor: "#10b981" },
      { label: "P85 CT, күн", data: g.map((x) => LM.r2(x[1].p85_days)), backgroundColor: "#f43f5e" }] }, options: { scales: { y: { beginAtZero: true } } } });
    for (const sid of ["1", "2"]) {
      const s = M.sprints[sid];
      chart(`c-cmp-cfd${sid}`, { type: "line", data: { labels: s.cfd.map((c) => c.label), datasets: STACK.map((k, i) => ({ label: COL[k].name, data: s.cfd.map((c) => c.counts[k]), backgroundColor: COL[k].color + "e6", borderColor: COL[k].color, fill: i === 0 ? "origin" : "-1", pointRadius: 2 })) },
        options: { scales: { y: { stacked: true, beginAtZero: true, max: s.scope_count } }, plugins: { legend: { display: sid === "2", position: "right", reverse: true } } } });
    }
  }

  /* 10. Report */
  function deepCompare(a, b, path, out) {
    if (a !== null && typeof a === "object") {
      if (b === null || typeof b !== "object") { out.diff.push(path); return; }
      const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
      for (const k of keys) deepCompare(a[k], b[k], `${path}.${k}`, out);
      return;
    }
    if (typeof a === "number" && typeof b === "number") { out.n++; if (Math.abs(a - b) > 1e-9) out.diff.push(path); return; }
    out.n++;
    if (a !== b) out.diff.push(path);
  }
  function checks() {
    const res = [];
    const out = { n: 0, diff: [] };
    deepCompare({ s: M.sprints, c: M.comparison, a: M.action_evaluation }, { s: D.pyMetrics.sprints, c: D.pyMetrics.comparison, a: D.pyMetrics.action_evaluation }, "m", out);
    res.push([out.diff.length === 0, "Dashboard (JS) метрикалары = Python метрикалары (есеп)", `${out.n} өріс салыстырылды, айырмашылық: ${out.diff.length}${out.diff.length ? " — " + out.diff.slice(0, 3).join(", ") : ""}`]);
    for (const sid of ["1", "2"]) {
      const s = M.sprints[sid];
      const okPeople = P.team.every((m) => s.per_person[m.id].task_count > 0 && s.daily_log.some((d) => d.events.some((e) => e.by.includes(m.id))));
      res.push([okPeople, `Sprint ${sid}: үш қатысушының да тапсырмасы және жұмыс белсенділігі бар`, P.team.map((m) => `${m.short}: ${s.per_person[m.id].task_count} тапсырма`).join(", ")]);
    }
    res.push([RETRO.actions.length === 1 && SPR["2"].policy_change === ACTION.id, "Ретроспективада дәл бір негізгі әрекет, ол Sprint 2-де қолданылған", `әрекет саны: ${RETRO.actions.length}; Sprint 2 policy_change = ${SPR["2"].policy_change}`]);
    const nc = M.sprints["1"].not_completed.map((x) => x.id).sort().join(",");
    res.push([nc === [...SPR["2"].carry_over].sort().join(","), "Sprint 1 аяқталмаған тапсырмалары = Sprint 2 ауысқан тапсырмалары", nc]);
    const s1 = M.sprints["1"], ev = M.action_evaluation, html = D.reportHtml;
    const needles = [
      [`Throughput = ${s1.throughput} тапсырма`, "Sprint 1 Throughput"],
      [`${fmt(s1.cycle_time.avg_days)} күн`, "Sprint 1 Average CT"],
      [`P85 = ${fmt(s1.cycle_time.p85_days)} күн`, "Sprint 1 P85"],
      [`${fmt(M.sprints["2"].cycle_time.p85_days)} күн`, "Sprint 2 P85"],
      [`${fmt1(ev.reduction_pct)}%`, "Testing кезегінің азаюы"],
      [`Орташа WIP (18:00) = ${fmt(s1.wip.avg_eod)}`, "Sprint 1 орташа WIP"],
    ];
    for (const [needle, label] of needles) res.push([html.includes(esc(needle)), `Есепте Dashboard мәні бар: ${label}`, `«${needle}»`]);
    return res;
  }
  function pageReport() {
    const f = D.reportFiles;
    const rows = checks().map(([ok, label, detail]) => `<tr><td><span class="pill ${ok ? "pill-ok" : "pill-bad"}">${ok ? "✓" : "✗"}</span></td><td>${esc(label)}</td><td class="small muted">${esc(detail)}</td></tr>`).join("");
    const csv = ["tasks.csv", "task_history.csv", "sprint1_tasks.csv", "sprint2_tasks.csv", "cfd_sprint1.csv", "cfd_sprint2.csv", "comparison.csv"];
    return `
      <div class="grid g2">
        <div class="card"><h2>📄 Дайын есеп</h2><p>Есеп metrics.json негізінде автоматты құрастырылды (қазақ тілінде, 20 бөлім).</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn primary" href="${f.pdf}" target="_blank">PDF</a><a class="btn primary" href="${f.docx}">DOCX</a><a class="btn" href="${f.html}" target="_blank">HTML</a><a class="btn" href="${f.md}" target="_blank">Markdown</a><a class="btn" href="../output/retrospective.md" target="_blank">Ретроспектива хаттамасы</a></div>
          <h3>CSV деректер</h3><div style="display:flex;gap:6px;flex-wrap:wrap">${csv.map((c) => `<a class="btn" href="../output/csv/${c}">${c}</a>`).join("")}</div>
          <p class="small muted">Жасалған уақыты: ${esc(D.generated_at)}</p></div>
        <div class="card"><h2>🔎 Соңғы тексеру (браузерде қайта есептелді)</h2><table class="t"><tbody>${rows}</tbody></table></div>
      </div>
      <div class="card mt report-body">${D.reportHtml}</div>`;
  }

  /* ------------------------------------------------------------ router */
  const PAGES = [
    ["home", "Басты бет", pageHome],
    ["team", "Team", pageTeam],
    ["board", "Kanban Board", pageBoard, afterBoard],
    ["sprint1", "Sprint 1", () => pageSprint("1")],
    ["sprint2", "Sprint 2", () => pageSprint("2")],
    ["metrics", "Metrics", pageMetrics, afterMetrics, "metricsSprint"],
    ["cfd", "CFD", pageCfd, afterCfd, "cfdSprint"],
    ["retro", "Retrospective", pageRetro, afterRetro],
    ["compare", "Comparison", pageCompare, afterCompare],
    ["report", "Report", pageReport],
  ];
  const SUB = { home: "Жоба туралы", team: "Команда және рөлдер", board: "Интерактивті Kanban тақтасы", sprint1: "Бірінші спринт", sprint2: "Екінші спринт", metrics: "Ағын метрикалары", cfd: "Кумулятивтік ағын диаграммасы", retro: "Ретроспектива хаттамасы", compare: "Екі спринтті салыстыру", report: "Дайын есеп" };

  $("#nav").innerHTML = PAGES.map(([id, label], i) => `<a href="#${id}" data-id="${id}"><span class="n">${i + 1}</span>${label}</a>`).join("");

  function render() {
    killCharts();
    const id = (location.hash || "#home").slice(1);
    const page = PAGES.find((p) => p[0] === id) || PAGES[0];
    document.querySelectorAll("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.id === page[0]));
    $("#page-title").textContent = page[1];
    $("#crumb").textContent = SUB[page[0]];
    let right = "";
    if (page[4]) right = sprintSeg(page[4]);
    if (page[0] === "cfd") right += ` <div class="seg"><button data-gran="eod" class="${state.cfdGran === "eod" ? "on" : ""}">Күн соңы</button><button data-gran="hourly" class="${state.cfdGran === "hourly" ? "on" : ""}">Сағат сайын</button></div>`;
    $("#topbar-right").innerHTML = right;
    document.querySelectorAll("[data-seg]").forEach((b) => (b.onclick = () => { state[b.dataset.seg] = b.dataset.v; render(); }));
    document.querySelectorAll("[data-gran]").forEach((b) => (b.onclick = () => { state.cfdGran = b.dataset.gran; render(); }));
    const view = $("#view");
    view.innerHTML = page[2]();
    bindChips(view);
    if (page[3]) page[3]();
  }
  window.addEventListener("hashchange", () => { window.scrollTo(0, 0); render(); });
  render();
})();
