"use strict";
const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const STORAGE = "ielts-digits-log-v1";
const empty = () => ({ version: 1, packs: [], rounds: [], study: [] });
const safe = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const voices = "oh one two three four five six seven eight nine".split(" ");
function breakdown(item) {
  let a = "",
    units = [];
  item.groups.forEach((g, j) =>
    g.forEach((c) => {
      const v = c.split(" "),
        k = v.at(-1),
        d = k === "zero" ? 0 : /^\d$/.test(k) ? +k : voices.indexOf(k);
      const label = v.length === 1 ? "single" : v[0],
        size = label === "single" ? 1 : label === "double" ? 2 : label === "triple" ? 3 : 0;
      if (!size || d < 0 || v.length > 2 || (v.length === 2 && size === 1))
        throw Error(tr("读法中有无法识别的英文。"));
      units.push({
        d,
        c,
        label,
        size,
        at: a.length,
        pos: j === 0 ? 0 : j === item.groups.length - 1 ? 2 : 1,
      });
      a += String(d).repeat(size);
    }),
  );
  if (a !== item.a) throw Error(tr("英文读法与数字不一致。"));
  return units;
}
function align(a, b) {
  if (a === b) return "=".repeat(a.length);
  // Minimal edit cost. Equal-cost paths prefer more exact matches and fewer separated gaps.
  const n = a.length,
    m = b.length,
    grid = Array.from({ length: n + 1 }, () => Array.from({ length: m + 1 }, () => ({})));
  grid[0][0].e = { cost: 0, m: 0, gaps: 0, runs: 0, pat: "", p: "" };
  function step(i, j, u, v, op) {
    const group = op === "=" ? "e" : op === "x" ? "s" : "g",
      cell = grid[i][j];
    for (const [prev, z] of Object.entries(grid[u][v])) {
      const r = {
        cost: z.cost + (op !== "="),
        m: z.m + (op === "="),
        gaps: z.gaps + (group === "g" && prev !== "g"),
        runs: z.runs + (prev === "e" && group !== "e"),
        pat: z.pat + (op === "=" ? "0" : "1"),
        p: z.p + op,
      };
      if (!cell[group] || cmp(r, cell[group]) < 0) cell[group] = r;
    }
  }
  function cmp(x, y) {
    return (
      x.cost - y.cost ||
      y.m - x.m ||
      x.gaps - y.gaps ||
      x.runs - y.runs ||
      (x.pat < y.pat ? -1 : x.pat > y.pat ? 1 : 0)
    );
  }
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      if (i && j) step(i, j, i - 1, j - 1, a[i - 1] === b[j - 1] ? "=" : "x");
      if (i) step(i, j, i - 1, j, "-");
      if (j) step(i, j, i, j - 1, "+");
    }
  return Object.values(grid[n][m]).sort(cmp)[0].p;
}
function analyze(pack, r) {
  const cnt = () => ({ n: 0, m: 0 });
  const byDigit = Array.from({ length: 10 }, cnt),
    byGroup = Array.from({ length: 3 }, cnt);
  const byVoice = Object.fromEntries(
    ["six oh", "six zero", "double", "triple", "60"].map((k) => [k, cnt()]),
  );
  const a = {
    r,
    pack,
    byDigit,
    byVoice,
    byGroup,
    correct: 0,
    total: 0,
    miss: 0,
    digits: 0,
    wrong: 0,
    extra: 0,
    in60: 0,
  };
  a.items = pack.items.map((t, i) => {
    const mine = r.answers[i],
      row = { ...t, i, mine, exact: mine === t.a, flags: [], missing: [], ops: "", raw: "" };
    if (!mine) {
      row.flags = ["empty"];
      return row;
    }
    a.total++;
    if (row.exact) a.correct++;
    const p = align(t.a, mine),
      ops = p.replace(/\+/g, "");
    row.ops = ops;
    row.raw = p;
    const del = ops.split("-").length - 1,
      sub = ops.split("x").length - 1,
      add = p.length - ops.length;
    a.digits += t.a.length;
    a.miss += del;
    a.wrong += sub;
    a.extra += add;
    if (del) row.flags.push("miss");
    if (sub) row.flags.push("wrong");
    if (add) row.flags.push("extra");
    const us = breakdown(t);
    function mark(k, isMiss) {
      let c = byVoice[k];
      c.n++;
      if (isMiss) {
        c.m++;
        row.flags.push(k);
      }
    }
    us.forEach((u, j) => {
      const val = ops.slice(u.at, u.at + u.size),
        v = us[j + 1];
      for (const op of val) {
        const q = byDigit[u.d],
          g = byGroup[u.pos];
        q.n++;
        g.n++;
        if (op === "-") {
          q.m++;
          g.m++;
          row.missing.push(u.d);
        }
      }
      if (u.label !== "single") mark(u.label, val.includes("-"));
      if (u.label === "single" && u.d === 6 && v?.label === "single" && v.d === 0) {
        const c = (val === "-" ? 1 : 0) + (ops[v.at] === "-" ? 1 : 0);
        mark("60", c > 0);
        a.in60 += c;
        if (v.c === "oh" || v.c === "zero") mark("six " + v.c, c > 0);
      }
    });
    return row;
  });
  a.accuracy = a.total ? a.correct / a.total : null;
  a.loss = a.digits ? a.miss / a.digits : null;
  a.sixty = byVoice["60"].n ? byVoice["60"].m / byVoice["60"].n : null;
  return a;
}
const check = (ok, msg) => {
  if (!ok) throw Error(msg);
};
const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const uid = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
function plainRow(a, spoken) {
  const row = {
    a,
    groups: spoken
      ? spoken
          .toLowerCase()
          .split("/")
          .map((phrase) =>
            phrase
              .trim()
              .replace(/\s+/g, " ")
              .replace(/\b(double|triple) /g, "$1_")
              .split(" ")
              .map((c) => c.replace("_", " ")),
          )
      : [a.split("")],
  };
  breakdown(row);
  return row;
}
function customItems(text) {
  const lines = text
      .trim()
      .split(/\n/)
      .map((s) => s.trim())
      .filter(Boolean),
    num = /^\d{2,3}\s+\d{2}:\d{2}\s+(\d+)$/;
  const measured = lines.filter((s) => num.test(s));
  const md = lines.filter((s) => /^\|\s*\d+\s*\|\s*\d\d:\d\d\s*\|/.test(s));
  let rows = [];
  if (measured.length) {
    lines.forEach((s, i) => {
      if (num.test(s)) rows.push([s.match(num)[1], lines[i + 1] || ""]);
    });
  } else if (md.length) {
    rows = md.map((s) => [s.split("|")[3].replace(/\D/g, ""), s.split("|")[4].trim()]);
  } else {
    rows = lines.map((s) => {
      const x = s.split("|");
      check(x.length <= 2, tr("每行只能有一个分隔符。"));
      return [x[0].replace(/\s/g, ""), x[1]?.trim() || ""];
    });
  }
  check(rows.length >= 1 && rows.length <= 150, tr("每套需有 1 到 150 题。"));
  return rows.map(([a, s], i) => {
    check(/^\d{1,24}$/.test(a), tr("答案第 ") + (i + 1) + tr(" 行应为 1 到 24 位数字。"));
    check(!s || /^[a-zA-Z /]+$/.test(s), tr("请检查第 ") + (i + 1) + tr(" 题的读法。"));
    try {
      return plainRow(a, s);
    } catch (err) {
      throw Error(localise("第 ","Item ") + (i + 1) + tr(" 题，") + err.message);
    }
  });
}
function validate(obj) {
  check(
    obj && obj.version === 1 && Array.isArray(obj.packs) && Array.isArray(obj.rounds),
    tr("请使用此网页导出的 JSON 备份。"),
  );
  const packs = seed.packs.slice(),
    ids = new Set(packs.map((p) => p.id)),
    out = empty();
  const isId = (id) => typeof id === "string" && /^[a-z0-9-]{5,50}$/.test(id);
  for (const p of obj.packs) {
    check(
      isId(p.id) &&
        !ids.has(p.id) &&
        typeof p.name === "string" &&
        p.name.trim().length > 0 &&
        p.name.length <= 24 &&
        p.items.length <= 150 &&
        p.items.length > 0,
      tr("题库格式不正确或重复。"),
    );
    const items = p.items.map((t) => {
      check(
        typeof t.a === "string" &&
          /^\d{1,24}$/.test(t.a) &&
          Array.isArray(t.groups) &&
          t.groups.length > 0 &&
          t.groups.length <= 24 &&
          t.groups.every(
            (g) =>
              Array.isArray(g) &&
              g.length > 0 &&
              g.length <= 24 &&
              g.every((c) => typeof c === "string" && /^[a-z0-9 ]{1,20}$/.test(c)),
          ),
        tr("答案或读法格式不正确。"),
      );
      const row = { a: t.a, groups: t.groups };
      breakdown(row);
      return row;
    });
    const clean = { id: p.id, name: p.name, short: p.name.slice(0, 4), items };
    ids.add(p.id);
    packs.push(clean);
    out.packs.push(clean);
  }
  for (const e of seed.rounds) ids.add(e.id);
  for (const r of obj.rounds) {
    const pack = packs.find((p) => p.id === r.set);
    check(
      pack &&
        isId(r.id) &&
        !ids.has(r.id) &&
        Array.isArray(r.answers) &&
        r.answers.length === pack.items.length &&
        r.answers.some(Boolean) &&
        r.answers.every((s) => typeof s === "string" && /^\d{0,36}$/.test(s)) &&
        typeof r.date === "string" &&
        /^\d{4}-\d\d-\d\d$/.test(r.date),
      tr("有一条记录的题号、日期或作答不合法。"),
    );
    ids.add(r.id);
    out.rounds.push({ id: r.id, set: r.set, date: r.date, answers: r.answers });
  }
  if (obj.study != null) out.study = validateStudy(obj.study);
  return out;
}
function parseAnswers(text) {
  const rows = text
    .normalize("NFKC")
    .replace(/\\/g, "")
    .split(/[\n,，;；]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return rows.map((s, i) => {
    let z = s.replace(/^\d{1,3}[.、)]\s*/, "").replace(/\s/g, "");
    if (/^[-—–]+$/.test(z)) return "";
    check(/^\d{1,36}$/.test(z), tr("请检查第 ") + (i + 1) + tr(" 行，用纯数字作答，空题填 -。"));
    return z;
  });
}
function pct(x) {
  return x == null ? "—" : String(Math.round(x * 1000) / 10) + "%";
}
function rate(q) {
  return q.n ? q.m / q.n : null;
}
function shortTime(s) {
  return [Math.floor(s / 60), Math.floor(s % 60)].map((x) => String(x).padStart(2, "0")).join(":");
}
function compare(a, b) {
  return Math.round((a - b) * 1000) / 10;
}
