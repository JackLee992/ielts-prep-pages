initLanguage();
const icons = {
  wave: '<path d="M2 9v6m5-10v14M12 2v20m5-16v12m5-9v6"/>',
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
  plus: '<path d="M12 3v18M3 12h18"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  play: '<circle cx="12" cy="12" r="10"/><path fill="currentColor" stroke="none" d="M9 6.8 17.5 12 9 17.2z"/>',
  pause: '<circle cx="12" cy="12" r="10"/><path d="M10 8v8m4-8v8"/>',
  trend:
    '<path d="m2 17 7-8 6 5 7-9"/><g fill="currentColor"><circle cx="2" cy="17" r="1.2"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="14" r="1.2"/><circle cx="22" cy="5" r="1.2"/></g>',
  phones:
    '<path d="M3 14v-3a9 9 0 0 1 18 0v3"/><rect x="1" y="12" width="5.5" height="9.5" rx="2"/><rect x="17.5" y="12" width="5.5" height="9.5" rx="2"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M2 5h.4M2 12h.4M2 19h.4" stroke-width="2.7"/>',
  bars: '<path d="M3 21v-6m6 6V8m6 13V3m6 18V10" stroke-width="2.7"/>',
  target: '<path d="M13 2a10 10 0 1 0 9 9M13 6a6 6 0 1 0 5 5M12 12l9-9m-3 3V1m0 5h5"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  next: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  save: '<path d="M12 2v12m-5-5 5 5 5-5M3 15v6h18v-6"/>',
  up: '<path d="M12 15V2m-5 5 5-5 5 5M3 15v6h18v-6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  eye: '<path d="M2 12q10-17 20 0-10 17-20 0Z"/><circle cx="12" cy="12" r="3"/>',
};
const icon = (k, size = 21) =>
  '<svg xmlns="http://www.w3.org/2000/svg" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" fill="none" aria-hidden="true">' +
  icons[k] +
  "</svg>";
const btn = (action, text, cl = "", props = "") =>
  '<button type="button" class="' + cl + '" data-a="' + action + '" ' + props + ">" + text + "</button>";
const option = (key, name, selected) =>
  '<option value="' + safe(key) + '"' + (selected ? " selected" : "") + ">" + safe(name) + "</option>";
const select = (id, options, label) =>
  '<label class="select"><select id="' +
  id +
  '" aria-label="' +
  label +
  '">' +
  options +
  "</select>" +
  icon("down", 18) +
  "</label>";
const title = (k, t) => "<h2>" + icon(k, 24) + t + "</h2>";
let db = empty(),
  storageProblem = false,
  msgTimer = 0,
  tab = "start",
  metric = "accuracy",
  filter = "errors",
  hiddenAnswers = false,
  selected = "",
  packs,
  all,
  current,
  previous,
  cache = new Map(),
  pending = null;
const modal = $("#modal"),
  pages = { start: "首页", home: "听力", reading: "阅读", oral: "口语", writing: "写作", history: "练习记录" };
function toast(s) {
  $("#toast").textContent = s;
  $("#toast").hidden = false;
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => ($("#toast").hidden = true), 3400);
}
function warn(s) {
  $("#alert").textContent = s;
  $("#alert").hidden = false;
}
try {
  const raw = localStorage.getItem(STORAGE);
  if (raw) db = validate(JSON.parse(raw));
  localStorage.setItem(STORAGE + "-test", "1");
  localStorage.removeItem(STORAGE + "-test");
} catch (e) {
  storageProblem = true;
  warn(tr("此窗口无法读取或保存本机记录。离开前请在「数据管理」里导出备份。"));
}
function save(next) {
  const before = db;
  db = validate(next);
  trackChanges(before,db);
  try {
    if (storageProblem) throw Error();
    saveState();
    return true;
  } catch (e) {
    warn(tr("新增记录暂时只在当前页面中。关闭前请点「数据管理」导出备份。"));
    return false;
  }
}
function refresh() {
  packs = [...seed.packs, ...db.packs];
  const counts = {};
  all = [...seed.rounds, ...db.rounds].map((r) => {
    if (!cache.has(r))
      cache.set(
        r,
        analyze(
          packs.find((p) => p.id === r.set),
          r,
        ),
      );
    const a = cache.get(r);
    a.round = counts[r.set] = (counts[r.set] || 0) + 1;
    a.name = packLabel(a.pack) + tr(" · 第 ") + a.round + tr(" 轮");
    return a;
  });
  current = all.find((d) => d.r.id === selected) || all.at(-1);
  selected = current.r.id;
  previous = all.find((d) => d.r.set === current.r.set && d.round === current.round - 1);
  current.items.forEach(
    (row) =>
      (row.repeat = !!(
        row.mine &&
        !row.exact &&
        previous?.items[row.i].mine &&
        !previous.items[row.i].exact
      )),
  );
}
function render(reset = false) {
  if(typeof Place!=="undefined")Place.dispose();
  if(typeof ClassShadow!=="undefined")ClassShadow.dispose();
  if(typeof Shadow!=="undefined")Shadow.dispose();
  refresh();
  $("#tip").hidden = true;
  $("#nav").innerHTML =
    '<div class="brand"><b>' +
    icon("wave", 29) +
    `</b>${tr("雅思备考")}</div><nav>` +
    Object.entries(pages)
      .map(([k, t]) =>
        btn(
          "tab",
          tr(t),
          k === (["errors","words","towns","calendar","shadow"].includes(tab) ? "home" : tab) ? "sel" : "",
          'data-tab="' + k + '"' + (k === (["errors","words","towns","calendar","shadow"].includes(tab) ? "home" : tab) ? ' aria-current="page"' : ""),
        ),
      )
      .join("") +
    '</nav><div class="tools">' +
    languageButton() + btn("manage", icon("db", 19) + `<span>${tr("数据管理")}</span>`, "outline", `aria-label="${localise("数据管理","Manage data")}"`) +
    btn("newEntry", icon("plus", 20) + tr("记录练习"), "primary") +
    "</div>";
  updateStudy();
  if(tab==="history"&&modes.history==="yaquan"){
    const main=$("#main");
    main.innerHTML=YaquanHistory.page();
    YaquanHistory.mount(main);
    if(reset)window.scrollTo({top:0,behavior:"instant"});
    return;
  }
  if (tab==="shadow") {
    $("#main").innerHTML=intro(localise("点听与影子跟读","Listening and shadowing"),localise("完整点听核对整篇关键词，影子跟读对照所选片段的文字稿。","Check keywords from the full recording or compare your shadowing transcript against a selected clip."),OralRecorder.button())+digitLinks()+placeLinks()+'<div id="shadow"></div>';
    ShadowReview.mount($("#shadow"));
    if(reset)window.scrollTo({top:0,behavior:"instant"});
    return;
  }
  if (["start", "words", "towns", "calendar", "oral", "writing", "reading"].includes(tab)) {
    $("#main").innerHTML = tab === "start" ? overview() : tab === "words" ? wordPage() : tab === "towns" ? Towns.page() : tab === "calendar" ? CalendarPractice.page() : tab === "writing" ? writingPage() : tab === "reading" ? readingPage() : oralPage();
    if ($("#placeLab")) Place.mount();
    if ($("#classAudioLab")) ClassShadow.mount();
    updatePlayButtons();
    if (reset) window.scrollTo({top:0, behavior:"instant"});
    return;
  }
  let subtitle =
    tab === "home"
      ? packs.length +
        tr(" 套题&nbsp; · &nbsp;") +
        all.length +
        tr(" 轮练习&nbsp; · &nbsp;") +
        all.reduce((s, a) => s + a.total, 0) +
        tr(" 次作答")
      : tab === "history"
        ? tr("查看四科作答、复习笔记与数字整套成绩。")
        : tr("隐藏答案，逐题复听。");
  $("#main").innerHTML =
    '<div class="intro"><div><h1>' +
    (tab === "errors" ? tr("错题复听") : tab === "home" ? tr("数字听写") : tr(pages[tab])) +
    "</h1><p>" +
    subtitle +
    '</p></div><div class="actions">' +
    (tab === "history"
      ? btn("csv", icon("save") + tr("数字趋势"), "outline")
      : (current.pack.mp3
          ? btn("playall", icon("play", 24) + tr("播放整套"), "outline", 'data-playing="all"')
          : "") +
        select(
          "round",
          [...all]
            .reverse()
            .map((x) => option(x.r.id, x.name, x === current))
            .join(""),
          tr("选择练习轮次"),
        )) +
    "</div></div>" +
    (tab === "home" ? digitLinks() + dashboard() : tab === "errors" ? digitLinks() + mistakes() :
      '<div class="sectionTabs">'+yaquanLink()+'</div>'+studyHistory()+historyPage());
  draw();
  updatePlayButtons();
  if (reset) window.scrollTo({ top: 0, behavior: "instant" });
}
function metricBox(name, key, goal) {
  const v = current[key],
    old = previous?.[key],
    delta = old != null && v != null ? compare(v, old) : null;
  const msg =
    delta === null
      ? tr("目标 ") + pct(goal)
      : delta === 0
        ? tr("与上轮持平")
        : (delta > 0 ? "▲ " : "▼ ") + Math.abs(delta) + tr(" 个百分点");
  const good = delta !== null && delta !== 0 && (key === "accuracy") === delta > 0;
  const count =
    key === "accuracy"
      ? current.correct + " / " + current.total
      : key === "loss"
        ? current.miss + " / " + current.digits
        : current.byVoice["60"].m + " / " + current.byVoice["60"].n;
  return (
    '<div class="stat" title="' +
    name +
    "　" +
    count +
    '"><h3>' +
    name +
    '</h3><div class="statline"><strong>' +
    pct(v) +
    '</strong><div class="delta"><b class="' +
    (delta ? (good ? "good" : "bad") : "") +
    '">' +
    msg +
    "</b><small>" +
    (old != null ? tr("上轮 ") + pct(old) : count) +
    "</small></div></div></div>"
  );
}
function dashboard() {
  const a = current,
    q = a.byVoice,
    goal = Math.min(1, a.accuracy / 0.8);
  let repeated = a.items.filter((t) => t.repeat),
    misses = a.items.filter((t) => t.mine && !t.exact);
  const sameGap = (t) =>
    t.ops.split("").some((op, j) => op === "-" && previous?.items[t.i].ops[j] === "-");
  let ranked = (repeated.length ? repeated : misses)
    .slice()
    .sort(
      (x, y) =>
        Number(sameGap(y)) - Number(sameGap(x)) ||
        Number(y.missing.includes(6)) - Number(x.missing.includes(6)) ||
        x.i - y.i,
    );
  const weakest = ["60", "triple", "double"]
    .filter((t) => q[t].m)
    .sort((x, y) => rate(q[y]) - rate(q[x]))[0];
  let target = weakest || "errors",
    lead = weakest
      ? tr("优先练习 ") + (weakest === "60" ? "six + 0" : weakest)
      : misses.length
        ? tr("再听一遍错题")
        : a.total < a.items.length
          ? tr("补齐空题")
          : tr("本轮全对");
  let copy =
    weakest === "60"
      ? a.miss + tr(" 个漏写数字中，") + a.in60 + tr(" 个来自 60 组合。")
      : weakest
        ? tr("听到 ") + weakest + tr(" 的 ") + q[weakest].n + tr(" 次中，有 ") + q[weakest].m + tr(" 次少写了数字。")
        : misses.length
          ? tr("漏写 ") + a.miss + tr(" 位，写错 ") + a.wrong + tr(" 位，多写 ") + a.extra + tr(" 位。")
          : a.total < a.items.length
            ? tr("本轮还有 ") + (a.items.length - a.total) + tr(" 道空题。")
            : tr("本轮 ") + a.total + tr(" 道题都完整写对了。");
  const positions = a.byGroup[2].n
    ? '<div class="groups">' +
      a.byGroup
        .map(
          (v, i) =>
            "<div><span>" +
            [tr("开头段"), tr("中间段"), tr("末尾段")][i] +
            `${tr("漏写")}</span><b>` +
            pct(rate(v)) +
            "</b><small>" +
            v.m +
            " / " +
            v.n +
            `${tr(" 位")}</small></div>`,
        )
        .join("") +
      "</div>"
    : "";
  const reading = ["six oh", "six zero", "double", "triple"].some((t) => q[t].n);
  const voiceRows = reading
    ? ["six oh", "six zero", "double", "triple"].map((t) => [t, q[t], t])
    : [
        [tr("60 组合"), q["60"], "60"],
        [tr("数字漏写"), { n: a.digits, m: a.miss }, "miss"],
        [tr("数字写错"), { n: a.digits, m: a.wrong }, "wrong"],
        [
          tr("多写题数"),
          { n: a.total, m: a.items.filter((row) => row.flags.includes("extra")).length },
          "extra",
        ],
      ];
  return (
    '<section class="summary panel">' +
    metricBox(tr("整题正确率"), "accuracy", 0.8) +
    metricBox(tr("数字漏写率"), "loss", 0.04) +
    metricBox(tr("60 组合漏写率"), "sixty", 0.15) +
    `<div class="gauge" aria-label="${tr("整题正确率目标 80%")}"><svg viewBox="0 0 164 90"><path d="M9 82a73 73 0 0 1 146 0" pathLength="100" stroke="#e3e8f2" /><path d="M9 82a73 73 0 0 1 146 0" pathLength="100" stroke="var(--blue)" stroke-dasharray="` +
    100 * goal +
    ' 100"/></svg><div>' +
    icon("target", 33) +
    `${tr("目标 80%")}</div></div></section>` +
    '<div class="grid"><section class="panel chartpanel"><div class="panelhead">' +
    title("trend", tr("练习趋势")) +
    '<div class="switch">' +
    ["accuracy", "loss"]
      .map((k, i) =>
        btn(
          "metric",
          i ? tr("漏写率") : tr("正确率"),
          metric === k ? "sel" : "",
          'data-key="' + k + '" aria-pressed="' + (metric === k) + '"',
        ),
      )
      .join("") +
    '</div></div><div class="scrollchart"><div id="trend"></div></div></section>' +
    '<section class="panel emphasis"><div class="panelhead">' +
    title("phones", tr("本轮重点")) +
    '</div><div class="highlight"><h3>' +
    safe(lead) +
    "</h3><p>" +
    copy +
    '</p></div><div class="voiceRows">' +
    voiceRows
      .map(([name, v, k]) =>
        btn(
          "filter",
          "<span>" +
            name +
            '</span><span class="track"><i style="width:' +
            (rate(v) || 0) * 100 +
            '%"></i></span><span>' +
            (v.n ? v.m + "/" + v.n : "—") +
            "</span>",
          "voice",
          'title="' +
            name +
            " " +
            pct(rate(v)) +
            '" data-filter="' +
            k +
            '" ' +
            (!v.m ? "disabled" : ""),
        ),
      )
      .join("") +
    "</div>" +
    btn(
      "filter",
      (misses.length ? (a.pack.mp3 ? tr("复听相关错题") : tr("查看相关错题")) : tr("查看全部作答")) +
        icon("next", 19),
      "link",
      'data-filter="' + (misses.length ? target : "all") + '"',
    ) +
    "</section>" +
    '<section class="panel digitpanel"><div class="panelhead">' +
    title("bars", tr("各数字漏写率")) +
    '</div><div id="digits"></div></section>' +
    '<section class="panel repeats"><div class="panelhead">' +
    title("list", repeated.length ? tr("连续错题") : tr("本轮错题")) +
    btn(
      "filter",
      tr("查看全部 ") + ranked.length + tr(" 题 ") + icon("next", 16),
      "link minor",
      'data-filter="' + (repeated.length ? "repeat" : "errors") + '"',
    ) +
    '</div><div class="compact">' +
    (ranked.length
      ? ranked
          .slice(0, 3)
          .map(
            (t) =>
              '<div class="mini">' +
              playButton(t) +
              "<b>" +
              two(t.i + 1) +
              "</b>" +
              btn(
                "item",
                colored(t),
                "num",
                'data-i="' + t.i + `" aria-label="${tr("查看第 ")}` + (t.i + 1) + `${tr(" 题")}"`,
              ) +
              "</div>",
          )
          .join("")
      : `<div class="empty">${tr("这一轮没有错题。")}</div>`) +
    "</div></section></div>" +
    '<section class="panel more"><div class="panelhead">' +
    title("list", tr("本轮明细")) +
    btn("filter", tr("查看逐题对照 ") + icon("next", 18), "link minor", 'data-filter="all"') +
    '</div><div class="detailstats">' +
    [
      [tr("整题写对"), a.correct + " / " + a.total],
      [tr("空题"), a.items.length - a.total],
      [localise("漏写","Missing"), a.miss + tr(" 位")],
      [tr("写错"), a.wrong + tr(" 位")],
      [tr("多写"), a.extra + tr(" 位")],
    ]
      .map(([k, v]) => "<div>" + k + "<b>" + v + "</b></div>")
      .join("") +
    "</div>" +
    positions +
    `<p class="muted">${tr("统计包含 ")}` +
    a.total +
    tr(" 道已答题，共 ") +
    a.digits +
    tr(" 位数字。") +
    (a.total < a.items.length
      ? tr("本轮有 ") + (a.items.length - a.total) + tr(" 道空题，未计入正确率和漏写率。")
      : "") +
    `${tr("漏写率按最小编辑距离估算，数字错位时可能有多种解释。")}</p></section>`
  );
}
const two = (i) => String(i).padStart(2, "0");
function colored(t, mine = false) {
  let i = 0,
    html = "";
  if (!t.mine) return mine ? "—" : t.a;
  for (const op of t.raw) {
    if ((mine && op === "-") || (!mine && op === "+")) continue;
    const c = (mine ? t.mine : t.a)[i++];
    html +=
      op === "="
        ? c
        : '<em class="' + (op === "-" ? "missing" : op === "+" ? "plus" : "sub") + '">' + c + "</em>";
  }
  return html;
}

function draw() {
  if (!$("#trend")) return;
  const wrap = $(".scrollchart"),
    area = $("#trend"),
    small = innerWidth < 680;
  const sets = packs.map((p) => all.filter((a) => a.pack.id === p.id)).filter((g) => g.length);
  const narrow = small ? 54 : 82,
    padLeft = small ? 38 : 54,
    padRight = small ? 26 : 32,
    gap = small ? 16 : 58;
  const W = Math.max(
    wrap.clientWidth,
    padLeft + padRight + narrow * all.length + gap * (sets.length - 1),
  );
  const H = small ? 244 : 274,
    Y = 19,
    L = H - 64,
    step = (W - padLeft - padRight - gap * (sets.length - 1)) / all.length;
  const target = metric === "accuracy" ? 0.8 : 0.04;
  const top =
    metric === "accuracy"
      ? 1
      : Math.max(0.12, Math.ceil((Math.max(...all.map((a) => a.loss || 0)) + 0.01) * 20) / 20);
  const lo = metric === "accuracy" && all.every((a) => a.accuracy >= 0.28) ? 0.2 : 0;
  const y = (v) => L - ((L - Y) * (v - lo)) / (top - lo);
  const ticks = metric === "accuracy" ? (lo ? 8 : 10) : 6;
  let svg =
    '<svg viewBox="0 0 ' +
    W +
    " " +
    H +
    '" width="' +
    W +
    '" height="' +
    H +
    `" aria-label="${tr("每套题的分轮趋势")}"><defs><linearGradient id="shade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#537cf8" stop-opacity=".29"/><stop offset="1" stop-color="#537cf8" stop-opacity=".055"/></linearGradient></defs>`;
  for (let i = 0; i <= ticks; i++) {
    let v = lo + ((top - lo) * i) / ticks,
      u = y(v);
    svg +=
      '<path class="line" d="M' +
      (padLeft - 3) +
      " " +
      u +
      "H" +
      (W - 2) +
      '"/><text class="axis" text-anchor="end" x="' +
      (padLeft - 9) +
      '" y="' +
      (u + 5) +
      '">' +
      pct(v) +
      "</text>";
  }
  svg +=
    '<path d="M' +
    (padLeft - 3) +
    " " +
    y(target) +
    "H" +
    (W - 2) +
    '" stroke="var(--blue)" stroke-dasharray="4 4" stroke-width="1.4"/><text text-anchor="end" x="' +
    (W - 4) +
    '" y="' +
    (y(target) - 7) +
    `" class="target">${tr("目标 ")}` +
    pct(target) +
    "</text>";
  let offset = padLeft;
  let activeX = 0,
    btns = "";
  for (const group of sets) {
    const pts = group.map((a, i) => [offset + step * (i + 0.5), y(a[metric])]);
    const path = pts.map(([x, u]) => x + "," + u).join(" ");
    if (group.length > 1)
      svg +=
        '<polygon points="' +
        pts[0][0] +
        "," +
        L +
        " " +
        path +
        " " +
        pts.at(-1)[0] +
        "," +
        L +
        '" fill="url(#shade)"/><polyline points="' +
        path +
        '" fill="none" stroke="#3759fa" stroke-linejoin="round" stroke-width="2.8"/>';
    group.forEach((a, i) => {
      const [x, u] = pts[i],
        sel = a === current;
      if (sel) activeX = x;
      const km = metric === "accuracy" ? a.correct + " / " + a.total : a.miss + " / " + a.digits;
      const tip = a.name + "　" + pct(a[metric]) + " (" + km + ")";
      const label = a.pack.id === "set0" ? tr("基础") : a.pack.id === "set1" ? tr("专项") : tr("第");
      svg +=
        (sel ? '<circle cx="' + x + '" cy="' + u + '" r="12" fill="#244df8" opacity=".15"/>' : "") +
        '<circle cx="' +
        x +
        '" cy="' +
        u +
        '" r="6" fill="#3049f0" stroke="white" stroke-width="1.4"/><text class="point" x="' +
        x +
        '" y="' +
        (u < 31 ? u + 26 : u - 15) +
        '">' +
        pct(a[metric]) +
        '</text><text class="axis" x="' +
        x +
        '" y="' +
        (L + 25) +
        '">' +
        label +
        " " +
        a.round +
        (label === tr("第") ? tr(" 轮") : "") +
        "</text>";
      btns += btn(
        "choose",
        "",
        "hit",
        'aria-label="' +
          safe(tip) +
          '" data-tip="' +
          safe(tip) +
          '" data-id="' +
          a.r.id +
          '" style="left:' +
          (x - step * 0.46) +
          "px;width:" +
          step * 0.92 +
          'px;top:5px;bottom:33px"',
      );
    });
    const z = offset + step * group.length,
      mid = (offset + z) / 2;
    let txt = packLabel(group[0].pack),
      tw = Math.min(z - offset - 6, txt.length * (small ? 13 : 15) + 16);
    if (z - offset > tw + 30)
      svg +=
        '<path class="brace" d="M' +
        (offset + 8) +
        " " +
        (H - 21) +
        "v7H" +
        (mid - tw / 2) +
        "M" +
        (z - 8) +
        " " +
        (H - 21) +
        "v7H" +
        (mid + tw / 2) +
        '"/>';
    if (txt.length * (small ? 13 : 15) > z - offset - 2)
      txt = txt.slice(0, Math.max(1, Math.floor((z - offset) / 16) - 1)) + "…";
    svg += '<text class="group" x="' + mid + '" y="' + (H - 8) + '">' + safe(txt) + "</text>";
    offset = z + gap;
  }
  area.style.width = W + "px";
  area.innerHTML = svg + "</svg>" + btns;
  if (activeX < wrap.scrollLeft + 30 || activeX > wrap.scrollLeft + wrap.clientWidth - 34)
    wrap.scrollLeft = Math.max(0, activeX - wrap.clientWidth * 0.66);
  const bars = $("#digits"),
    width = bars.clientWidth,
    height = small ? 197 : 220,
    left = small ? 30 : 46,
    right = 4,
    bottom = height - 30,
    barStep = (width - left - right) / 10,
    v = current.byDigit.map(rate),
    high = Math.max(...v),
    scale = Math.max(0.1, Math.ceil((high + 0.008) * 20) / 20);
  let plot =
      '<svg viewBox="0 0 ' +
      width +
      " " +
      height +
      '" width="100%" height="' +
      height +
      `" aria-label="${tr("各数字漏写率柱状图")}"><defs><linearGradient x1="0" x2="0" y1="0" y2="1" id="blubar"><stop stop-color="#91acff"/><stop offset="1" stop-color="#7099fa"/></linearGradient></defs>`,
    hits = "";
  const nTicks = small || width < 580 ? 5 : 10;
  for (let j = 0; j <= nTicks; j++) {
    const yy = bottom - ((bottom - 23) * j) / nTicks;
    plot +=
      '<path class="line" d="M' +
      left +
      " " +
      yy +
      "H" +
      (width - 3) +
      '"/><text class="axis" text-anchor="end" x="' +
      (left - 5) +
      '" y="' +
      (yy + 4) +
      '">' +
      pct((j * scale) / nTicks) +
      "</text>";
  }
  v.forEach((n, i) => {
    const h = ((n || 0) / scale) * (bottom - 23),
      x = left + barStep * (i + 0.5),
      w = barStep * 0.68,
      hot = n === high && n > 0,
      q = current.byDigit[i];
    const tip = tr("数字 ") + i + tr("　漏写 ") + q.m + " / " + q.n + tr(" 位　") + pct(n);
    plot +=
      '<rect x="' +
      (x - w / 2) +
      '" y="' +
      (bottom - h) +
      '" width="' +
      w +
      '" height="' +
      h +
      '" rx="3" fill="' +
      (hot ? "#ff8268" : "url(#blubar)") +
      '"/><text class="blabel ' +
      (hot ? "hot" : "") +
      '" x="' +
      x +
      '" y="' +
      (bottom - h - 9) +
      '">' +
      pct(n) +
      '</text><text class="digitkey" x="' +
      x +
      '" y="' +
      (bottom + 23) +
      '">' +
      i +
      "</text>";
    hits += btn(
      "filter",
      "",
      "hit",
      'data-tip="' +
        tip +
        '" aria-label="' +
        tip +
        '" data-filter="d' +
        i +
        '" style="left:' +
        (x - barStep / 2) +
        "px;top:2px;bottom:0;width:" +
        barStep +
        'px"',
    );
  });
  bars.innerHTML = plot + "</svg>" + hits;
}
function playButton(t) {
  return current.pack.mp3
    ? btn(
        "play",
        icon("play", 26),
        "playIcon",
        'data-i="' + t.i + '" data-playing="' + t.i + `" aria-label="${tr("播放第 ")}` + (t.i + 1) + `${tr(" 题")}"`,
      )
    : icon("list", 18);
}
function historyPage() {
  return (
    '<section class="panel history"><div class="panelhead">' +
    title("list", tr("全部轮次")) +
    `<span class="muted">${tr("共 ")}` +
    all.length +
    `${localise(" 轮"," rounds")}</span></div><div class="tablewrap"><table><thead><tr><th>${tr("练习")}</th><th>${tr("已答 / 总题数")}</th><th>${tr("整题正确率")}</th><th>${localise("数字漏写率","Omissions")}</th><th>${tr("60 组合漏写率")}</th><th>${tr("写错 / 多写")}</th><th>${tr("操作")}</th></tr></thead><tbody>` +
    [...all]
      .reverse()
      .map(
        (a) =>
          "<tr><td>" +
          btn("choose", safe(a.name), "link", 'data-id="' + a.r.id + '"') +
          "<small>" +
          (a.r.date || tr("已有记录")) +
          "</small></td><td>" +
          a.total +
          " / " +
          a.items.length +
          "</td><td>" +
          pct(a.accuracy) +
          "<small>" +
          a.correct +
          " / " +
          a.total +
          "</small></td><td>" +
          pct(a.loss) +
          "<small>" +
          a.miss +
          " / " +
          a.digits +
          "</small></td><td>" +
          pct(a.sixty) +
          "<small>" +
          a.byVoice["60"].m +
          " / " +
          a.byVoice["60"].n +
          "</small></td><td>" +
          a.wrong +
          " / " +
          a.extra +
          '</td><td><div class="rowbtn">' +
          btn("review", tr("逐题看"), "link", 'data-id="' + a.r.id + '"') +
          (a.r.date
            ? btn("edit", tr("编辑"), "link", 'data-id="' + a.r.id + '"') +
              btn("delete", tr("删除"), "link danger", 'data-id="' + a.r.id + '"')
            : "") +
          "</div></td></tr>",
      )
      .join("") +
    `</tbody></table></div><p class="muted">${tr("最初五轮按练习顺序保留。空题只计入总题数。点击练习名称查看该轮趋势。")}</p></section>` +
    detailHistory()
  );
}
let historyMode = "reading";
function detailHistory() {
  const reading = historyMode === "reading";
  const cols = reading
    ? ["six oh", "six zero", "double", "triple"]
    : Array.from({ length: 10 }, (_, i) => i);
  const row = (a) =>
    "<tr><td>" +
    safe(a.name) +
    "</td>" +
    cols
      .map((k) => {
        const c = reading ? a.byVoice[k] : a.byDigit[k];
        const f = reading ? k : "d" + k;
        const val = pct(rate(c));
        return (
          "<td>" +
          (c.m
            ? btn("historyFilter", val, "link", 'data-id="' + a.r.id + '" data-filter="' + f + '"')
            : val) +
          (c.n ? "<small>" + c.m + " / " + c.n + "</small>" : "") +
          "</td>"
        );
      })
      .join("") +
    "</tr>";
  return (
    '<section class="panel history more"><div class="panelhead">' +
    title("bars", tr("漏写率对比")) +
    '<div class="switch">' +
    btn("historyMode", tr("按读法"), reading ? "sel" : "", 'data-mode="reading"') +
    btn("historyMode", tr("按数字"), reading ? "" : "sel", 'data-mode="digit"') +
    `</div></div><div class="tablewrap"><table class="compare"><thead><tr><th>${tr("练习")}</th>` +
    cols.map((k) => "<th>" + k + "</th>").join("") +
    "</tr></thead><tbody>" +
    [...all].reverse().map(row).join("") +
    `</tbody></table></div><p class="muted">${tr("每格显示漏写率，以及漏写次数 / 出现次数。点击蓝色数值可查看对应错题。")}</p></section>`
  );
}
function mistakes() {
  const a = current,
    flags = [
      ["errors", tr("全部错题")],
      ["repeat", tr("连续错题")],
      ["miss", localise("漏写","Missing")],
      ["wrong", tr("写错")],
      ["extra", tr("多写")],
      ["empty", tr("空题")],
      ["60", tr("60 组合漏写")],
      ...["six oh", "six zero", "double", "triple"].map((k) => [k, k + tr(" 漏写")]),
      ...a.byDigit.map((_, i) => ["d" + i, tr("漏写数字 ") + i]),
      ["all", tr("全部作答")],
    ];
  const test = (t, k) =>
    k === "all" ||
    (k === "errors"
      ? t.mine && !t.exact
      : k === "repeat"
        ? t.repeat
        : /^d\d$/.test(k)
          ? t.missing.includes(+k[1])
          : t.flags.includes(k));
  const rows = a.items.filter((t) => test(t, filter));
  const options = flags
    .map(([k, t]) => option(k, t + " (" + a.items.filter((r) => test(r, k)).length + ")", filter === k))
    .join("");
  return (
    '<section class="panel mistakes"><div class="panelhead">' +
    title("phones", rows.length + tr(" 道题")) +
    '<div class="actions">' +
    select("filter", options, tr("筛选题目")) +
    btn("blind", icon("eye", 18) + (hiddenAnswers ? tr("显示答案") : tr("隐藏答案")), "outline") +
    "</div></div>" +
    `<div class="legend"><span class="missing">${localise("漏写","Missing")}</span><span class="sub">${tr("写错")}</span><span class="plus">${tr("多写")}</span><span>${tr("连续错题指同一套题连续两轮均未写对。")}</span></div>` +
    (rows.length
      ? rows
          .map(
            (t) =>
              '<article id="q' +
              t.i +
              '" class="question"><div class="qtitle">' +
              playButton(t) +
              `<b>${tr("第 ")}` +
              two(t.i + 1) +
              `${tr(" 题")}</b>` +
              (t.start != null ? "<small>" + shortTime(t.start) + "</small>" : "") +
              '</div><div class="answer ' +
              (hiddenAnswers ? "hide" : "") +
              `"><div>${tr("正确答案")}<span class="num">` +
              colored(t) +
              `</span></div><div>${tr("你的答案")}<span class="num">` +
              colored(t, true) +
              '</span></div><div class="cue">' +
              (t.groups.flat().every((x) => /^\d$/.test(x))
                ? ""
                : safe(t.groups.map((g) => g.join(" ")).join("　/　"))) +
              '</div></div><div class="qstatus">' +
              (t.repeat ? `<small class="bad">${tr("连续两轮")}</small>` : "") +
              '<span class="' +
              (t.exact ? "good" : "") +
              '">' +
              (t.exact
                ? tr("正确")
                : !t.mine
                  ? tr("未作答")
                  : [
                      ["-", tr("漏")],
                      ["x", tr("错")],
                      ["+", tr("多")],
                    ]
                      .map(([c, s]) =>
                        t.raw.includes(c) ? s + (t.raw.split(c).length - 1) + tr(" 位") : "",
                      )
                      .filter(Boolean)
                      .join(" · ")) +
              "</span></div></article>",
          )
          .join("")
      : `<div class="empty">${tr("本轮没有匹配的题目。")}` +
        btn("filter", tr("查看全部作答"), "link", 'data-filter="all"') +
        "</div>") +
    "</section>"
  );
}

const audio = new Audio(),
  urls = {};
let playKey = "",
  clipEnd = Infinity,
  clipTimer,
  playingSet = null;
function updatePlayButtons() {
  $$("[data-playing]").forEach((b) => {
    const full = b.dataset.playing === "all",
      on = playKey === b.dataset.playing && playingSet === current.r.set && !audio.paused;
    b.innerHTML =
      icon(on ? "pause" : "play", full ? 24 : 26) + (full ? (on ? tr("暂停播放") : tr("播放整套")) : "");
    b.setAttribute("aria-pressed", String(on));
  });
  const b = $("#pausetoggle");
  if (b) {
    b.innerHTML = icon(audio.paused ? "play" : "pause", 28);
    b.setAttribute("aria-label", audio.paused ? tr("继续") : tr("暂停"));
  }
}
function stop() {
  clearInterval(clipTimer);
  playKey = "";
  audio.pause();
  $("#dock").hidden = true;
  document.body.classList.remove("docked");
  updatePlayButtons();
}
function getSound(pack) {
  if (!urls[pack.id]) {
    const encoded = $("#sound-" + pack.id).textContent;
    if (!encoded) {
      const rev = pack.revision && /^https?:$/.test(location.protocol) ? "?v=" + encodeURIComponent(pack.revision) : "";
      return "audio/" + encodeURIComponent(pack.mp3) + rev;
    }
    const binary = atob(encoded),
      arr = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i);
    urls[pack.id] = URL.createObjectURL(new Blob([arr], { type: "audio/mpeg" }));
  }
  return urls[pack.id];
}
function tick() {
  if (!playKey) return;
  if (audio.currentTime >= clipEnd && !audio.seeking) {
    stop();
    return;
  }
  const seek = $("#seek");
  if (seek && Number.isFinite(audio.duration)) {
    seek.max = audio.duration;
    seek.value = audio.currentTime;
    $("#progress").textContent = shortTime(audio.currentTime) + " / " + shortTime(audio.duration);
  }
}
function resume() {
  audio.play().catch((e) => {
    if (e.name !== "AbortError") {
      stop();
      toast(tr("音频播放失败，请使用本机浏览器打开完整版网页。"));
    }
  });
}
function play(k) {
  if (playingSet === current.r.set && playKey === k) {
    if (audio.paused) resume();
    else audio.pause();
    return;
  }
  stop();
  const pack = current.pack;
  if (!pack.mp3) return;
  if (playingSet !== pack.id) {
    audio.src = getSound(pack);
    playingSet = pack.id;
  }
  const full = k === "all",
    item = full ? null : pack.items[+k];
  playKey = k;
  clipEnd = full ? Infinity : item.stop + 0.25;
  audio.currentTime = full ? 0 : Math.max(0, item.start - 0.19);
  $("#dock").innerHTML =
    btn("toggle", icon("pause", 28), "playIcon", `id="pausetoggle" aria-label="${tr("暂停")}"`) +
    "<b>" +
    safe(packLabel(pack)) +
    (full ? "" : tr(" · 第 ") + two(+k + 1) + tr(" 题")) +
    "</b>" +
    (full
      ? `<input type="range" id="seek" aria-label="${tr("播放进度")}" min="0" max="400" value="0" step=".05"><span id="progress">00:00</span>`
      : `<span>${tr("单题复听")}</span>`) +
    btn("stop", icon("close"), "plain", `aria-label="${tr("结束播放")}"`);
  $("#dock").hidden = false;
  document.body.classList.add("docked");
  resume();
  clipTimer = setInterval(tick, 40);
}
audio.addEventListener("playing", updatePlayButtons);
audio.addEventListener("pause", updatePlayButtons);
audio.addEventListener("ended", stop);
function popup(name, content, bottom = "", size = "") {
  if (!audio.paused) audio.pause();
  modal.className = size;
  modal.innerHTML =
    '<div class="modalhead"><h2>' +
    name +
    "</h2>" +
    (size.includes("practiceDialog") ? languageButton() : "") +
    btn("close", icon("close"), "plain", `aria-label="${tr("关闭")}"`) +
    '</div><div class="modalbody">' +
    content +
    "</div>" +
    (bottom ? '<div class="modalactions">' + bottom + "</div>" : "");
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $(".modalbody").scrollTop = 0;
}
function help() {
  popup(
    tr("统计说明"),
    `<div class="prose"><h3>${tr("首页与复练")}</h3><p>${tr("数字取最近一轮有录音的练习，同一题可能属于多种错误。单词首页按每词最近一次作答估算，未重测的沿用原卷。12 月 17 日两次复练按相邻换序对齐，第二次为 82/101，合并 808/827。原卷 726/827 包含接受的英美变体和两处分写。未写均计入分母。阅读条目包含定位、改写和辨析，背诵进度按自评统计，判断题按答案批改。口语按主问题归类，课堂条数不代表考试分数。复练按每题最后一次作答或自评更新，原始成绩保持不变。")}</p><h3>${tr("练习轮次")}</h3><p>${tr("基础训练 3 轮，数字专项 2 轮，均按实际作答顺序录入。两套题难度不同，折线分开绘制。变化量与同套题的上一轮比较，按百分点显示。")}</p><h3>${tr("整题正确率")}</h3><p>${tr("完全写对的题数 ÷ 已作答题数。空题单列，不计入各项比率。基础第 1 轮第 30 及 38–41 题没有答案。基础第 1 轮 35–36 题、专项第 1 轮 22–23 题按标准答案拆开了连写的数字。")}</p><h3>${localise("数字漏写率","Digit omissions")}</h3><p>${tr("漏写位数 ÷ 已答题的应写位数。多写和替换另计。按最小编辑距离对齐，优先保留匹配的数字并合并连续缺口。数字调换、连写等情况可能有多种解释，结果是估算，不能单独判断是听辨还是书写环节出了问题。")}</p><h3>${tr("读法漏写率")}</h3><p>${tr("某种读法少写至少一位的次数 ÷ 该读法出现次数。“60”统计单读的 six 后紧接 oh 或 zero，包括跨停顿的情况。一次丢失两位仍只计一组。double、triple 按整组计数。没有录入读法的自建题以相邻数字 60 统计，未提供的读法显示为 —。")}</p><h3>${tr("目标与复听")}</h3><p>${tr("整题正确率目标为 80%，数字漏写率目标低于 4%，60 组合漏写率目标低于 15%。进度弧线显示当前正确率相对 80% 目标的完成度。重复练习可能受记忆影响，可换新号码验证。")}</p><p>${tr("两套练习为原有 OpenAI GPT-Live 1.1 英式男声合成录音。原始五轮永久内置，不随新增记录更改。")}</p></div>`,
  );
}
function management() {
  popup(
    localise("数据管理","Manage data"),
    `<div class="prose">${hosted?syncExplanation():""}<h3>${tr("数字听写共 ")}` +
      all.length +
      `${tr(" 轮记录")}</h3><p>${tr("内置两轮单词听写批改和听说读写资料。本机另存了 ")}` + db.study.length + tr(" 组练习与自评。新增数字听写 ") +
      db.rounds.length +
      tr(" 轮和 ") +
      db.packs.length +
      `${tr(" 套自建题保存在当前浏览器中。移动文件、更换浏览器或清理数据前，请先导出备份。")}</p><div class="stack">` +
      btn("backup", icon("save") + tr("导出所有本机进度与笔记（JSON）"), "outline") +
      btn("restore", icon("up") + tr("合并 JSON 备份"), "outline") +
      btn("csv", icon("save") + tr("导出数字整套练习统计（CSV）"), "outline") +
      `</div><input id="importFile" hidden type="file" accept=".json,application/json"><div role="alert" class="notice" id="importNote"></div><p>${tr("导入会合并本机没有的记录。同一 ID 已存在时保留本机版本。导出的 CSV 方便查看趋势，恢复记录请使用 JSON 备份。")}</p></div>`,
  );
}
function download(content, type, name) {
  const url = URL.createObjectURL(new Blob([content], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
}
function csv() {
  const vals = [
    [
      tr("题套"),
      tr("轮次"),
      tr("练习日期"),
      tr("已答"),
      tr("空题"),
      tr("正确"),
      tr("整题正确率"),
      tr("应写位数"),
      localise("漏写","Missing"),
      tr("数字漏写率"),
      tr("写错"),
      tr("多写"),
      ...["60", "six oh", "six zero", "double", "triple"].flatMap((k) => [
        k + tr(" 漏写次数"),
        k + tr(" 出现次数"),
        k + tr(" 漏写率"),
      ]),
      ...Array.from({ length: 10 }, (_, i) => tr("数字 ") + i + tr(" 漏写率")),
    ],
  ];
  for (const x of all) {
    const q = x.byVoice;
    vals.push([
      packLabel(x.pack),
      x.round,
      x.r.date,
      x.total,
      x.items.length - x.total,
      x.correct,
      pct(x.accuracy),
      x.digits,
      x.miss,
      pct(x.loss),
      x.wrong,
      x.extra,
      ...["60", "six oh", "six zero", "double", "triple"].flatMap((k) => [
        q[k].m,
        q[k].n,
        pct(rate(q[k])),
      ]),
      ...x.byDigit.map((d) => pct(rate(d))),
    ]);
  }
  const data = vals
    .map((line) =>
      line
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^\s*[=+\-@]/, (s) => "'" + s)
              .replace(/"/g, '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  download("\ufeff" + data, "text/csv;charset=utf-8", tr("数字听写-练习趋势-") + today() + ".csv");
}
async function restore(file) {
  if (!file) return;
  try {
    check(file.size <= 18e6, tr("文件过大。请使用此页导出的备份。"));
    const incoming = validate(JSON.parse(await file.text()));
    const ps = incoming.packs.filter((p) => !db.packs.some((q) => q.id === p.id)),
      rs = incoming.rounds.filter((r) => !db.rounds.some((q) => q.id === r.id));
    for (const p of incoming.packs) {
      const old = db.packs.find((q) => q.id === p.id);
      check(!old || JSON.stringify(old) === JSON.stringify(p), tr("同一套题的答案有冲突。请先核对备份。"));
    }
    const ss = incoming.study.filter(r => !db.study.some(q => q.id === r.id));
    if (!ps.length && !rs.length && !ss.length) {
      $("#importNote").textContent = tr("已有全部记录，无需重复导入。");
      return;
    }
    save({ ...db, packs: db.packs.concat(ps), rounds: db.rounds.concat(rs), study: db.study.concat(ss) });
    modal.close();
    tab = "history";
    render(true);
    toast(tr("已合并 ") + rs.length + tr(" 轮数字、") + ss.length + tr(" 组练习、") + ps.length + tr(" 套题。"));
  } catch (e) {
    $("#importNote").textContent =
      tr("备份未导入。") + (e instanceof SyntaxError ? tr("文件不是有效的 JSON。") : e.message);
  }
}
function record(edit = null) {
  const p = edit ? edit.pack : current.pack;
  pending = edit;
  const opt =
    packs.map((s) => option(s.id, packLabel(s) + " · " + s.items.length + tr(" 题"), s.id === p.id)).join("") +
    (edit ? "" : option("custom", tr("＋ 新建题套"), false));
  const v = edit ? edit.r.answers.map((x) => x || "-").join("\n") : "";
  popup(
    edit ? tr("编辑练习") : tr("记录练习"),
    `<div class="inputrow"><div><label for="pack">${tr("练习题套")}</label>` +
      select("pack", opt, tr("练习题套")) +
      `</div><div><label for="day">${localise("练习日期","Practice date")}</label><input type="date" id="day" required value="` +
      (edit ? edit.r.date : today()) +
      '"></div></div>' +
      `<audio id="listen" aria-label="${tr("本轮听写音频")}" controls preload="metadata"></audio><div id="newpack" hidden><label for="setname">${tr("新题套名称")}</label><input id="setname" type="text" maxlength="24" placeholder="${tr("例如，长号码强化")}"><label for="answerkey">${tr("标准答案")}</label><p>${tr("每行一题，可在数字后加竖线和读法。也可粘贴之前的带时间戳答案表。自建题仅作统计，不含录音。")}</p><textarea rows="4" id="answerkey" spellcheck="false" placeholder="7286031 | seven two eight / six oh three one&#10;3452228 | three four five / triple two eight"></textarea></div>` +
      `<div class="split"><label for="paste">${tr("本轮作答")}</label><span id="rowcount"></span></div><p>${tr("每行一题，空题填 -，保留开头的 0。空行会自动忽略。")}</p><textarea id="paste" rows="8" spellcheck="false" placeholder="${tr("粘贴整轮听写结果")}">` +
      v +
      '</textarea><div id="formnote" class="notice" role="status"></div>',
    btn("close", tr("取消"), "outline") + btn("submit", edit ? tr("保存修改") : tr("批改并保存"), "primary"),
    "wide",
  );
  $("#pack").disabled = !!edit;
  updateListen();
  countForm();
  if (!edit) $("#paste").focus();
}
function updateListen() {
  const p = packs.find((item) => item.id === $("#pack").value),
    player = $("#listen");
  player.pause();
  player.hidden = !p?.mp3;
  if (!p?.mp3) {
    player.removeAttribute("src");
    return;
  }
  player.src = getSound(p);
  if (playKey === "all" && playingSet === p.id) {
    player.currentTime = audio.currentTime;
  }
  stop();
}
modal.addEventListener("close", () => {
  $("#listen")?.pause();
});
function countForm() {
  const custom = $("#pack").value === "custom";
  $("#newpack").hidden = !custom;
  let exp = packs.find((p) => p.id === $("#pack").value)?.items.length || "—";
  if (custom)
    try {
      exp = customItems($("#answerkey").value).length;
    } catch {}
  try {
    const a = parseAnswers($("#paste").value);
    $("#rowcount").textContent = a.length + " / " + exp + tr(" 题");
    $("#formnote").textContent =
      a.length && exp !== "—" && a.length !== exp
        ? tr("题数相差 ") + Math.abs(exp - a.length) + tr(" 行，请核对是否有连写、空题或多余行。")
        : "";
  } catch (e) {
    $("#rowcount").textContent = tr("检查输入");
    $("#formnote").textContent = e.message;
  }
}
function submit() {
  try {
    let pack = packs.find((p) => p.id === $("#pack").value),
      next = { ...db, packs: [...db.packs], rounds: [...db.rounds] };
    if (!pack) {
      const name = $("#setname").value.trim();
      check(name && !packs.some((p) => p.name === name), tr("请填写不重复的题套名称。"));
      pack = { id: uid(), name, items: customItems($("#answerkey").value) };
      next.packs.push(pack);
    }
    const answers = parseAnswers($("#paste").value),
      date = $("#day").value;
    check(date, tr("请选择练习日期。"));
    check(
      answers.length === pack.items.length,
      tr("需要 ") +
        pack.items.length +
        tr(" 行，已收到 ") +
        answers.length +
        tr(" 行。请拆开连写的题，空题填写 -。"),
    );
    check(answers.some(Boolean), tr("请至少填写一题。"));
    const r = { id: pending ? pending.r.id : uid(), set: pack.id, date, answers };
    if (pending) next.rounds = next.rounds.map((q) => (q.id === r.id ? r : q));
    else next.rounds.push(r);
    const persisted = save(next);
    selected = r.id;
    tab = "home";
    metric = "accuracy";
    stop();
    modal.close();
    render(true);
    toast(
      (persisted ? tr("已保存") : tr("已批改，记得导出备份")) +
        tr(" · 写对 ") +
        current.correct +
        " / " +
        current.total +
        tr(" 题，漏写 ") +
        current.miss +
        tr(" 位。"),
    );
  } catch (e) {
    $("#formnote").textContent = e.message;
    $("#formnote").scrollIntoView({ block: "nearest" });
  }
}
function navigate(name, id, tag) {
  stop();
  tab = name;
  selected = id || selected;
  filter = tag || "errors";
  hiddenAnswers = false;
  render(true);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-a]");
  if (!b || b.disabled) return;
  const { a, id, i } = b.dataset;
  if (a === "language") return switchLanguage();
  if (a === "oralRecord") return OralRecorder.open(OralContext.get());
  if (a === "copyLesson") return copyLesson(b.dataset.val);
  if (a === "tab") navigate(b.dataset.tab);
  if (a === "choose") navigate("home", id);
  if (a === "historyMode") {
    historyMode = b.dataset.mode;
    render();
  }
  if (a === "historyFilter") navigate("errors", id, b.dataset.filter);
  if (a === "metric") {
    metric = b.dataset.key;
    render();
  }
  if (a === "filter") navigate("errors", null, b.dataset.filter);
  if (a === "item") {
    navigate("errors", null, "all");
    $("#q" + i).scrollIntoView({ block: "center" });
    $("#q" + i).classList.add("chosen");
  }
  if (a === "review") navigate("errors", id, "all");
  if (a === "blind") {
    hiddenAnswers = !hiddenAnswers;
    render();
  }
  if (a === "playall" || a === "play") play(a === "playall" ? "all" : i);
  if (a === "toggle") {
    if (audio.paused) resume();
    else audio.pause();
  }
  if (a === "stop") stop();
  if (a === "record") record();
  if (a === "close") modal.close();
  if (a === "help") help();
  if (a === "manage") management();
  if (a === "submit") submit();
  if (a === "backup")
    download(JSON.stringify(db, null, 2), "application/json", tr("雅思备考-本机备份-") + today() + ".json");
  if (a === "restore") {
    $("#importFile").value = "";
    $("#importFile").click();
  }
  if (a === "csv") csv();
  if (a === "edit") record(all.find((x) => x.r.id === id));
  if (a === "delete") {
    const x = all.find((y) => y.r.id === id);
    if (!x?.r.date) return;
    popup(
      tr("删除本轮记录"),
      `<p>${tr("确定删除「")}` + safe(x.name) + `${tr("」吗？这会重新计算后续轮次的趋势，保留题套和其他记录。")}</p>`,
      btn("close", tr("取消"), "outline") +
        btn("confirmDelete", tr("确认删除"), "redbtn", 'data-id="' + id + '"'),
    );
  }
  if (a === "confirmDelete") {
    save({ ...db, rounds: db.rounds.filter((x) => x.id !== id) });
    modal.close();
    render();
    toast(tr("已删除本轮记录。"));
  }
});
document.addEventListener("change", (e) => {
  const x = e.target;
  if (x.id === "round") navigate(tab, x.value, tab === "errors" ? filter : null);
  if (x.id === "filter") {
    filter = x.value;
    stop();
    render();
  }
  if (x.id === "pack") {
    updateListen();
    countForm();
  }
  if (x.id === "importFile") restore(x.files[0]);
});
document.addEventListener("input", (e) => {
  if (e.target.id === "seek") audio.currentTime = +e.target.value;
  if (["paste", "answerkey"].includes(e.target.id)) countForm();
});
function tip(e) {
  const b = e.target.closest("[data-tip]"),
    node = $("#tip");
  if (!b) {
    node.hidden = true;
    return;
  }
  const rect = b.getBoundingClientRect();
  node.textContent = b.dataset.tip;
  node.hidden = false;
  node.style.left =
    Math.max(
      10,
      Math.min(innerWidth - node.offsetWidth - 10, rect.left + rect.width / 2 - node.offsetWidth / 2),
    ) + "px";
  node.style.top = Math.max(6, (e.clientY || rect.top) - 48) + "px";
}
document.addEventListener("pointermove", tip);
document.addEventListener("focusin", tip);
document.addEventListener("focusout", () => ($("#tip").hidden = true));
document.addEventListener("scroll", () => ($("#tip").hidden = true), true);
let timer;
window.addEventListener("resize", () => {
  clearTimeout(timer);
  timer = setTimeout(draw, 110);
});
openLesson();
startSync();
