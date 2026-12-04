/*
 * CoffeeHouse №9 зертханалық жұмыс: ағын метрикаларының JavaScript қозғалтқышы.
 * scripts/metrics.py алгоритмінің дәл көшірмесі. Браузерде (window.LabMetrics)
 * және Node.js-те (module.exports) жұмыс істейді. scripts/verify.py екі
 * нәтижені салыстырады.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LabMetrics = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const COLUMN_ORDER = ["backlog", "ready", "in_progress", "code_review", "testing", "done"];
  const WIP_STATES = ["in_progress", "code_review", "testing"];
  const WEEKDAYS_KK = ["Жк", "Дс", "Сс", "Ср", "Бс", "Жм", "Сн"]; // getUTCDay: 0 = жексенбі
  const SAMPLE_STEP_MIN = 15;
  const OFFSET_MS = 5 * 3600 * 1000;
  const BACKWARD = new Set(["testing>in_progress", "code_review>in_progress", "ready>backlog"]);
  const SAME_TOLERANCE_PCT = 2.0; // |өзгеріс| < 2% болса, көрсеткіш «өзгеріссіз» деп саналады

  const ts = (s) => Date.parse(s);
  const r2 = (x) => (x === null || x === undefined ? null : Math.floor(x * 100 + 0.5) / 100);
  const hoursBetween = (a, b) => (b - a) / 3600000;
  const iso = (ms) => new Date(ms + OFFSET_MS).toISOString().slice(0, 19) + "+05:00";
  const localDate = (ms) => iso(ms).slice(0, 10);
  const localTime = (ms) => iso(ms).slice(11, 16);

  function dayLabel(day) {
    const wd = new Date(day + "T12:00:00Z").getUTCDay();
    return `${WEEKDAYS_KK[wd]} ${day.slice(8, 10)}.${day.slice(5, 7)}`;
  }

  const evCache = new WeakMap();
  function eventsOf(task) {
    if (evCache.has(task)) return evCache.get(task);
    const evs = task.history.map((e) => ({ at: ts(e.at), e }));
    evs.sort((a, b) => a.at - b.at);
    evCache.set(task, evs);
    return evs;
  }

  function statusAt(task, t) {
    let st = null;
    for (const { at, e } of eventsOf(task)) {
      if (at <= t) st = e.to;
      else break;
    }
    return st;
  }

  function firstAt(task, state) {
    for (const { at, e } of eventsOf(task)) if (e.to === state) return at;
    return null;
  }

  function countsAt(tasks, t) {
    const c = {};
    COLUMN_ORDER.forEach((col) => (c[col] = 0));
    for (const task of tasks) {
      const st = statusAt(task, t);
      if (st !== null) c[st] += 1;
    }
    return c;
  }

  function percentileNearestRank(values, p) {
    if (!values.length) return [null, null];
    const s = [...values].sort((a, b) => a - b);
    const k = Math.max(1, Math.ceil((p / 100) * s.length));
    return [s[k - 1], k];
  }

  function percentileLinear(values, p) {
    if (!values.length) return null;
    const s = [...values].sort((a, b) => a - b);
    const pos = ((s.length - 1) * p) / 100;
    const lo = Math.floor(pos), hi = Math.ceil(pos);
    return s[lo] + (s[hi] - s[lo]) * (pos - lo);
  }

  function median(values) {
    if (!values.length) return null;
    const s = [...values].sort((a, b) => a - b);
    const n = s.length;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  }

  const sum = (arr) => arr.reduce((a, b) => a + b, 0);

  function ctStats(items) {
    const hours = items.map((x) => x[1]);
    if (!hours.length)
      return { n: 0, avg_days: null, median_days: null, p85_days: null, p85_rank: null, p85_linear_days: null, min_days: null, max_days: null, values: [] };
    const [p85, k] = percentileNearestRank(hours, 85);
    const srt = [...items].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    return {
      n: hours.length,
      avg_days: sum(hours) / hours.length / 24,
      median_days: median(hours) / 24,
      p85_days: p85 / 24,
      p85_rank: k,
      p85_linear_days: percentileLinear(hours, 85) / 24,
      min_days: Math.min(...hours) / 24,
      max_days: Math.max(...hours) / 24,
      values: srt.map(([id, h]) => ({ id, hours: h, days: h / 24 })),
    };
  }

  function workingSamples(sprint, stepMin, includeEnd, workday) {
    const out = [];
    for (const day of sprint.days) {
      let t = ts(`${day}T${workday[0]}:00+05:00`);
      const end = ts(`${day}T${workday[1]}:00+05:00`);
      while (t < end || (includeEnd && t === end)) {
        out.push(t);
        t += stepMin * 60000;
      }
    }
    return out;
  }

  function snapshotTimes(sprint, workdayEnd) {
    const snaps = [[ts(sprint.start), "Басы"]];
    for (const day of sprint.days) snaps.push([ts(`${day}T${workdayEnd}:00+05:00`), dayLabel(day)]);
    return snaps;
  }

  function computeSprint(project, tasks, sprint) {
    const byId = Object.fromEntries(tasks.map((t) => [t.id, t]));
    const devs = new Set(project.team.filter((m) => m.role.includes("Frontend") || m.role.includes("Backend")).map((m) => m.id));
    const wipLimits = Object.fromEntries(project.columns.map((c) => [c.id, c.wip]));
    const scope = sprint.scope.map((i) => byId[i]);
    const start = ts(sprint.start), end = ts(sprint.end);
    const workday = [project.workday.start, project.workday.end];
    const carry = new Set(sprint.carry_over || []);

    const rows = [];
    const completed = [], ctAll = [], ctNew = [];
    for (const t of scope) {
      const ip = firstAt(t, "in_progress"), dn = firstAt(t, "done");
      const doneIn = dn !== null && start <= dn && dn <= end;
      const stEnd = statusAt(t, end);
      const ctH = ip !== null && dn !== null ? hoursBetween(ip, dn) : null;
      const ageH = ip !== null && WIP_STATES.includes(stEnd) ? hoursBetween(ip, end) : null;
      const row = {
        id: t.id, title: t.title, assignee: t.assignee, priority: t.priority, story_points: t.story_points,
        carried_over: carry.has(t.id),
        start: ip !== null ? iso(ip) : null, done: dn !== null ? iso(dn) : null,
        completed_in_sprint: doneIn, status_end: stEnd,
        started_in_sprint: ip !== null && ip >= start,
        cycle_time_hours: doneIn ? ctH : null,
        cycle_time_days: doneIn && ctH !== null ? ctH / 24 : null,
        age_end_hours: ageH, age_end_days: ageH !== null ? ageH / 24 : null,
      };
      rows.push(row);
      if (doneIn) {
        completed.push(t.id);
        ctAll.push([t.id, ctH]);
        if (row.started_in_sprint) ctNew.push([t.id, ctH]);
      }
    }

    const tpDays = [];
    let cum = 0;
    for (const day of sprint.days) {
      const ids = rows.filter((r) => r.completed_in_sprint && r.done.slice(0, 10) === day).map((r) => r.id);
      cum += ids.length;
      tpDays.push({ date: day, label: dayLabel(day), count: ids.length, cumulative: cum, ids });
    }

    const cfd = snapshotTimes(sprint, workday[1]).map(([t, label]) => ({ t: iso(t), label, counts: countsAt(scope, t) }));
    const eod = cfd.slice(1);

    const samples = workingSamples(sprint, SAMPLE_STEP_MIN, false, workday).map((s) => countsAt(scope, s));
    const hourly = workingSamples(sprint, 60, true, workday).map((s) => {
      const c = countsAt(scope, s);
      return { t: iso(s), label: `${dayLabel(localDate(s))} ${localTime(s)}`, wip: sum(WIP_STATES.map((x) => c[x])), in_progress: c.in_progress, code_review: c.code_review, testing: c.testing };
    });

    const winEvents = [];
    for (const t of scope) for (const { at, e } of eventsOf(t)) if (start < at && at <= end) winEvents.push({ at, tid: t.id, e });
    winEvents.sort((a, b) => a.at - b.at || (a.tid < b.tid ? -1 : a.tid > b.tid ? 1 : 0));
    const checkTimes = [start, ...[...new Set(winEvents.map((w) => w.at))].sort((a, b) => a - b)];
    const peaks = Object.fromEntries(COLUMN_ORDER.map((c) => [c, 0]));
    let peakWip = 0;
    for (const ct of checkTimes) {
      const c = countsAt(scope, ct);
      COLUMN_ORDER.forEach((col) => (peaks[col] = Math.max(peaks[col], c[col])));
      peakWip = Math.max(peakWip, sum(WIP_STATES.map((x) => c[x])));
    }
    const violations = Object.fromEntries(COLUMN_ORDER.map((c) => [c, []]));
    for (const { at, tid, e } of winEvents) {
      const lim = wipLimits[e.to];
      if (lim !== null && lim !== undefined) {
        const n = countsAt(scope, at)[e.to];
        if (n > lim) violations[e.to].push({ t: iso(at), task: tid, count: n, limit: lim });
      }
    }

    const columnStats = {};
    for (const col of COLUMN_ORDER) {
      const lim = wipLimits[col];
      columnStats[col] = {
        wip_limit: lim,
        peak: peaks[col],
        avg_eod: sum(eod.map((s) => s.counts[col])) / eod.length,
        tw_avg: sum(samples.map((s) => s[col])) / samples.length,
        violations: violations[col].length,
        violation_events: violations[col],
        over_limit_hours: (samples.filter((s) => lim !== null && lim !== undefined && s[col] > lim).length * SAMPLE_STEP_MIN) / 60,
      };
    }

    const scored = ["in_progress", "code_review", "testing"].map((col) => {
      const cs = columnStats[col];
      return { stage: col, peak_ratio: cs.peak / cs.wip_limit, avg_ratio: cs.avg_eod / cs.wip_limit, violations: cs.violations, over_limit_hours: cs.over_limit_hours };
    });
    scored.sort((a, b) => b.peak_ratio - a.peak_ratio || b.avg_ratio - a.avg_ratio || b.violations - a.violations);
    const bottleneck = scored[0].peak_ratio > 1 || scored[0].violations > 0 ? scored[0] : null;

    const stageTime = {};
    for (const t of scope) {
      const evs = eventsOf(t);
      const acc = Object.fromEntries(COLUMN_ORDER.map((c) => [c, 0]));
      evs.forEach(({ at, e }, i) => {
        const nxt = i + 1 < evs.length ? evs[i + 1].at : end;
        if (nxt > at) acc[e.to] += hoursBetween(at, Math.min(nxt, Math.max(end, at)));
      });
      stageTime[t.id] = acc;
    }
    const testingTimes = completed.map((i) => stageTime[i].testing);
    const reviewTimes = completed.map((i) => stageTime[i].code_review);

    const ageEnd = rows.filter((r) => r.age_end_hours !== null).map((r) => ({ id: r.id, status: r.status_end, age_hours: r.age_end_hours, age_days: r.age_end_days, assignee: r.assignee }));
    const notStarted = rows.filter((r) => r.start === null || ts(r.start) > end).map((r) => ({ id: r.id, status: r.status_end }));
    const agingDaily = eod.map((snap) => {
      const t0 = ts(snap.t);
      const items = [];
      for (const t of scope) {
        const st = statusAt(t, t0), ip = firstAt(t, "in_progress");
        if (WIP_STATES.includes(st) && ip !== null && ip <= t0) items.push({ id: t.id, status: st, age_days: hoursBetween(ip, t0) / 24 });
      }
      return { label: snap.label, t: snap.t, items };
    });

    const rework = [];
    let crossTotal = 0, crossWithDev = 0;
    for (const { at, tid, e } of winEvents) {
      let prev = null;
      for (const x of eventsOf(byId[tid])) if (x.at < at) prev = x.e.to;
      if (BACKWARD.has(`${prev}>${e.to}`)) rework.push({ task: tid, t: iso(at), from: prev, to: e.to, note: e.note || "" });
      if (prev === "testing" && e.to === "done" && devs.has(byId[tid].assignee)) {
        crossTotal += 1;
        if (e.by.some((p) => devs.has(p))) crossWithDev += 1;
      }
    }

    const perPerson = {};
    for (const m of project.team) {
      const own = rows.filter((r) => r.assignee === m.id);
      const ownDone = own.filter((r) => r.completed_in_sprint);
      perPerson[m.id] = {
        tasks: own.map((r) => r.id), task_count: own.length,
        done: ownDone.map((r) => r.id), done_count: ownDone.length,
        sp_total: sum(own.map((r) => r.story_points)), sp_done: sum(ownDone.map((r) => r.story_points)),
        avg_ct_days: ownDone.length ? sum(ownDone.map((r) => r.cycle_time_hours)) / ownDone.length / 24 : null,
        testing_participations: winEvents.filter((w) => w.e.to === "done" && w.e.by.includes(m.id)).length,
        reviews: winEvents.filter((w) => w.e.to === "testing" && w.e.by.includes(m.id)).length,
      };
    }

    const dailyLog = sprint.days.map((day) => {
      const evs = [];
      for (const t of tasks) {
        let prev = null;
        for (const { at, e } of eventsOf(t)) {
          if (localDate(at) === day) evs.push({ t: iso(at), time: localTime(at), task: t.id, title: t.title, from: prev, to: e.to, by: e.by, note: e.note || "" });
          prev = e.to;
        }
      }
      evs.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : a.task < b.task ? -1 : a.task > b.task ? 1 : 0));
      return { date: day, label: dayLabel(day), events: evs };
    });

    const spScope = sum(scope.map((t) => t.story_points));
    const spDone = sum(rows.filter((r) => r.completed_in_sprint).map((r) => r.story_points));
    return {
      id: sprint.id, name: sprint.name, goal: sprint.goal, start: sprint.start, end: sprint.end, days: sprint.days,
      scope: sprint.scope, scope_count: scope.length, carry_over: [...carry].sort(),
      tasks: rows, completed,
      not_completed: rows.filter((r) => !r.completed_in_sprint).map((r) => ({ id: r.id, status: r.status_end })),
      throughput: completed.length, throughput_per_day: tpDays, throughput_avg_per_day: completed.length / sprint.days.length,
      completion_pct: (completed.length / scope.length) * 100,
      sp_scope: spScope, sp_done: spDone, sp_completion_pct: (spDone / spScope) * 100,
      cycle_time: ctStats(ctAll), cycle_time_new: ctStats(ctNew),
      cfd,
      wip: {
        eod: eod.map((s) => ({ label: s.label, value: sum(WIP_STATES.map((x) => s.counts[x])) })),
        avg_eod: sum(eod.map((s) => sum(WIP_STATES.map((x) => s.counts[x])))) / eod.length,
        tw_avg: sum(samples.map((s) => sum(WIP_STATES.map((x) => s[x])))) / samples.length,
        peak: peakWip,
        limit_total: sum(WIP_STATES.map((x) => wipLimits[x])),
        hourly,
      },
      testing: {
        eod: eod.map((s) => ({ label: s.label, value: s.counts.testing })),
        avg_eod: columnStats.testing.avg_eod, tw_avg: columnStats.testing.tw_avg, peak: columnStats.testing.peak,
        violations: columnStats.testing.violations, over_limit_hours: columnStats.testing.over_limit_hours,
        avg_time_hours: testingTimes.length ? sum(testingTimes) / testingTimes.length : null,
        avg_review_hours: reviewTimes.length ? sum(reviewTimes) / reviewTimes.length : null,
      },
      column_stats: columnStats, bottleneck, bottleneck_ranking: scored,
      age_end: ageEnd, not_started: notStarted, aging_daily: agingDaily, rework,
      cross_testing: { dev_done: crossTotal, with_dev: crossWithDev, pct: crossTotal ? (crossWithDev / crossTotal) * 100 : 0 },
      per_person: perPerson, daily_log: dailyLog, stage_time_hours: stageTime,
    };
  }

  const COMPARISON_DEFS = [
    ["throughput", "Throughput (аяқталған тапсырмалар)", "дана", "higher", (s) => s.throughput],
    ["avg_ct", "Average Cycle Time", "күн", "lower", (s) => s.cycle_time.avg_days],
    ["p85_ct", "P85 Cycle Time (nearest-rank)", "күн", "lower", (s) => s.cycle_time.p85_days],
    ["avg_ct_new", "Average Cycle Time — спринт ішінде басталғандар", "күн", "lower", (s) => s.cycle_time_new.avg_days],
    ["p85_ct_new", "P85 Cycle Time — спринт ішінде басталғандар", "күн", "lower", (s) => s.cycle_time_new.p85_days],
    ["avg_wip_eod", "Орташа WIP (күн соңы)", "дана", "lower", (s) => s.wip.avg_eod],
    ["avg_wip_tw", "Орташа WIP (жұмыс уақыты бойынша)", "дана", "lower", (s) => s.wip.tw_avg],
    ["peak_wip", "Ең үлкен WIP", "дана", "lower", (s) => s.wip.peak],
    ["avg_eod_testing", "Testing: күн соңындағы орташа саны", "дана", "lower", (s) => s.testing.avg_eod],
    ["peak_testing", "Testing: ең үлкен саны", "дана", "lower", (s) => s.testing.peak],
    ["testing_violations", "Testing WIP лимитінің бұзылуы", "рет", "lower", (s) => s.testing.violations],
    ["avg_testing_hours", "Testing кезеңінде болудың орташа уақыты", "сағ", "lower", (s) => s.testing.avg_time_hours],
    ["completion_pct", "Аяқталған тапсырмалар үлесі", "%", "higher", (s) => s.completion_pct],
    ["sp_completion_pct", "Аяқталған Story Points үлесі", "%", "higher", (s) => s.sp_completion_pct],
    ["cross_testing_pct", "Testing → Done ауысуына әзірлеушінің қатысуы", "%", "higher", (s) => s.cross_testing.pct],
    ["rework", "Rework (кері қайтару) саны", "рет", "lower", (s) => s.rework.length],
  ];

  function compare(s1, s2) {
    return COMPARISON_DEFS.map(([key, label, unit, better, fn]) => {
      const a = fn(s1), b = fn(s2);
      const delta = a !== null && b !== null ? b - a : null;
      const pct = delta !== null && a !== 0 && a !== null ? (delta / a) * 100 : null;
      let improved = null;
      if (delta !== null && delta !== 0) improved = better === "lower" ? delta < 0 : delta > 0;
      const trend = improved === null || (pct !== null && Math.abs(pct) < SAME_TOLERANCE_PCT) ? "same" : improved ? "better" : "worse";
      return { key, label, unit, better, s1: a, s2: b, delta, pct, improved, trend };
    });
  }

  function evaluateAction(project, sprints) {
    const retro = project.retrospectives[0];
    const action = retro.actions[0];
    const m = action.metric;
    const s1 = sprints[String(retro.sprint)], s2 = sprints[String(action.applies_to_sprint)];
    const before = s1.testing.avg_eod, after = s2.testing.avg_eod;
    const reduction = before ? ((before - after) / before) * 100 : null;
    return {
      action_id: action.id, metric_id: m.id, metric_name: m.name, before, after, reduction_pct: reduction,
      target_reduction_pct: m.target_reduction_pct,
      achieved: reduction !== null && reduction >= m.target_reduction_pct,
      threshold_value: before * (1 - m.target_reduction_pct / 100),
      supporting: {
        testing_violations: [s1.testing.violations, s2.testing.violations],
        peak_testing: [s1.testing.peak, s2.testing.peak],
        avg_testing_hours: [s1.testing.avg_time_hours, s2.testing.avg_time_hours],
        cross_testing_pct: [s1.cross_testing.pct, s2.cross_testing.pct],
      },
    };
  }

  function computeAll(project, tasks) {
    const sprints = {};
    for (const s of project.sprints) sprints[String(s.id)] = computeSprint(project, tasks, s);
    return { sprints, comparison: compare(sprints["1"], sprints["2"]), action_evaluation: evaluateAction(project, sprints) };
  }

  /* Тікелей тақта үшін: берілген уақыттағы күй және ағымдағы WIP/Age */
  function boardState(tasks, t) {
    const out = {};
    for (const task of tasks) out[task.id] = statusAt(task, t);
    return out;
  }

  return { COLUMN_ORDER, WIP_STATES, computeAll, computeSprint, statusAt, firstAt, countsAt, boardState, dayLabel, iso, r2, hoursBetween, percentileNearestRank, percentileLinear };
});
