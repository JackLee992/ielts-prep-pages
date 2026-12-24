"use strict";

const ShadowReview = (() => {
  const { track, reports } = shadowLibrary;
  const navigation = { trackId: 0, index: 0, filter: "all", checkMode: "shadow" };
  const additionalTracks = shadowLibrary.additionalTracks || [];
  const builtIn = { tracks: [track, ...additionalTracks] };
  const tracksById = new Map(builtIn.tracks.map(source => [source.id, source]));
  const modeNames = ["review", "practice", "import"];
  let mode = "review";
  let selectedDate = "";
  let selectedTake = -1;
  let scope = "all";
  let expanded = false;

  const label = pair => pair[english ? 1 : 0];
  const clock = seconds => Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
  const rate = (hits, total) => (100 * hits / total).toFixed(1) + "%";
  const isSession = record => record.entries[0]?.key.startsWith("h:");

  function summaries(report) {
    return report.rows[0].marks.map((_, index) => {
      const flags = report.rows.map(row => row.marks[index]).join("");
      const hits = ShadowProgress.count(flags, "2");
      const unsure = ShadowProgress.count(flags, "1");
      return { hits, unsure, total: flags.length, misses: flags.length - hits - unsure };
    });
  }

  function attempts() {
    return db.study.filter(isSession).map(record => ({
      ...ShadowProgress.decode(record.entries[0]), date: record.date, name: record.label
    })).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  }

  function practiceParams(params, source, index, checkMode) {
    params.set("view", "practice");
    if (source === track) params.delete("track");
    else params.set("track", source.id);
    if (checkMode === "keywords") params.set("check", "keywords");
    else params.set("clip", String(index + 1));
  }

  function pageURL(params) {
    const base = ["https:", "http:"].includes(location.protocol) ? new URL(location.pathname, location.origin) :
      new URL("https://jacklee992.github.io/ielts-prep-pages/");
    base.search = params.toString();
    return base.href;
  }

  function clipURL(source, index, checkMode) {
    const params = new URLSearchParams({lang: localise("zh", "en"), tab: "shadow"});
    practiceParams(params, source, index, checkMode);
    return pageURL(params);
  }

  function updateURL() {
    if (!["http:", "https:"].includes(location.protocol)) return;
    const params = new URLSearchParams({lang: localise("zh", "en"), tab: "shadow"});
    share(params);
    const url = pageURL(params);
    if (url !== location.href) {
      try { history.replaceState(history.state, "", url); } catch {} // Explicit clip links also work in embedded browsers.
    }
  }

  function practiceLinks(indices, text = localise("练这段", "Practise"), source = track, checkMode = "shadow") {
    return indices.map(index => `<a class="link" href="${safe(clipURL(source, index, checkMode))}" data-shadow-track="${safe(source.id)}" data-shadow-clip="${index}" data-shadow-check="${checkMode}">${safe(text)}${indices.length > 1 ? " " + (index + 1) : ""}</a>`).join(" ");
  }

  function clipIndices(row) {
    return track.clips.flatMap((clip, index) => clip.review.includes(row.id) ? [index] : []);
  }

  function archiveSamples(report) {
    return report.rows.flatMap(row => row.marks.map(marks => ({
      key: report.track + "/source/" + row.id, words: row.words, marks,
      title: label(row.name), source: row.source, track: report.track, clips: clipIndices(row)
    })));
  }

  function practiceSamples(log) {
    return log.map(item => {
      const clip = tracksById.get(item.track)?.clips[item.clip];
      const row = clip?.review?.length === 1 ? reports.find(report => report.track === item.track)?.rows.find(
        row => row.id === clip.review[0] && row.words.join(" ") === item.words.join(" ")
      ) : null;
      if (row) return { key: item.track + "/source/" + row.id, words: row.words, marks: item.marks,
        title: label(row.name), source: row.source, track: item.track, clips: clipIndices(row) };
      return { key: item.track + "/clip/" + item.clip, words: item.words, marks: item.marks,
        title: clip ? label(clip.title) : item.title, source: clip?.source ?? clip?.s, track: item.track, clips: clip ? [item.clip] : [] };
    });
  }

  function recap(report) {
    const takes = summaries(report);
    const i = selectedTake < 0 ? takes.length - 1 : Math.min(selectedTake, takes.length - 1);
    const current = takes[i];
    const never = report.rows.reduce((count, row) => count + row.words.filter(
      (_, j) => row.marks.every(marks => marks[j] !== "2")
    ).length, 0);
    const mark = (word, flag) => flag === "2" ? safe(word) :
      `<mark class="${flag === "1" ? "shr-unsure" : "shr-missed"}">${safe(word)}</mark>`;
    const rows = report.rows.map(row => {
      const flags = row.marks[i];
      return `<article class="shr-segment">
        <div class="shr-line"><strong><time>${clock(row.source)}</time>　${safe(label(row.name))}</strong>
          <span>${ShadowProgress.count(flags, "2")}/${row.words.length}</span></div>
        <p lang="en">${safe(row.ref)}</p>
        <p class="shr-tokens" lang="en">${row.words.map((word, j) => mark(word, flags[j])).join(" ")}</p>
        ${row.tip ? `<p class="fine">${safe(label(row.tip))}</p>` : ""}
        ${practiceLinks(clipIndices(row))}
      </article>`;
    }).join("");

    return `<div class="shr-line shr-archive-title"><div>
        <h3>${safe(label(track.title))}</h3>
        <span>${localise("整篇录音精校 · 33 段", "Reviewed full recordings · 33 segments")}</span>
      </div><span class="shr-rate">${rate(current.hits, current.total)}</span></div>
      <p class="shr-counts" aria-live="polite">${localise(
        `第 ${i + 1} 份 · 确认 ${current.hits}/${current.total} · 存疑 ${current.unsure} · 未匹配 ${current.misses}`,
        `Take ${i + 1} · ${current.hits}/${current.total} confirmed · ${current.unsure} uncertain · ${current.misses} unmatched`
      )}</p>
      <div class="shr-takes" role="group" aria-label="${localise("选择录音份次", "Select a take")}">
        ${takes.map((take, n) => `<button type="button" class="${n === i ? "primary" : "outline"}" data-shadow-take="${n}" aria-pressed="${n === i}">
          <span>${localise("第 " + (n + 1) + " 份", "Take " + (n + 1))}</span>
          <strong>${rate(take.hits, take.total)}</strong>
        </button>`).join("")}
      </div>
      <p class="fine">${localise(
        `${never} 个词位在 7 份中始终未确认。以文件编号排列。`,
        `${never} word positions were unconfirmed in all seven files. Takes follow file order.`
      )}</p>
      <div class="shr-priority">
        <div><strong>${localise("邮编和电话", "Postcode and phone number")}</strong>
          <p><b lang="en">${safe(report.codes.postcode.answer)}</b>　·　<b>${safe(report.codes.phone.answer)}</b></p>
          <p>${localise("7 份都在 two 后多读了 three。电话原音结尾是 nine two。", "All seven files added a three after two in the postcode. The phone number ends with nine two.")}</p>
          ${practiceLinks([0, 1])}</div>
        <div><strong>${localise("图案和方位", "Design and position")}</strong>
          <p lang="en">at the bottom in the left-hand corner</p>${practiceLinks([2])}</div>
        <div><strong>${localise("漏跟整句", "Missed follow-up")}</strong>
          <p>${localise("第 7 份在 1:47 后漏了 9 词追问。", "Take 7 missed the nine-word question after 1:47.")}</p>${practiceLinks([6])}</div>
      </div>
      <details id="sh-details" ${expanded ? "open" : ""}><summary>${localise("按原音时间查看 33 段", "Review all 33 segments by source time")}</summary>
        <p class="fine"><mark class="shr-missed">${localise("未匹配", "Unmatched")}</mark>　<mark class="shr-unsure">${localise("存疑", "Uncertain")}</mark>　${localise("缩写、数字按读法拆成词位。整串号码另核。", "Contractions and numbers are split into spoken units. Codes are checked in full.")}</p>
        ${rows}
      </details>`;
  }

  function practiceLog(log) {
    const rows = log.map(attempt => {
      const source = tracksById.get(attempt.track);
      const clip = source?.clips[attempt.clip];
      const time = new Date(attempt.at).toLocaleTimeString(english ? "en-GB" : "zh-CN", { hour: "2-digit", minute: "2-digit" });
      const missing = ShadowProgress.spans(attempt.words, i => attempt.marks[i] === "0");
      return `<details class="shr-record"><summary>
        <span><time>${safe(time)}</time>　${safe(clip ? label(clip.title) : attempt.title)}</span>
        <strong>${rate(attempt.hits, attempt.total)}</strong></summary>
        <p>${localise("匹配", "Matched")} ${attempt.hits}/${attempt.total} · ${safe(clip ? label(source.title) : attempt.name)}</p>
        <p>${localise("未匹配词句", "Unmatched phrases")}　<span lang="en">${safe(missing.map(gap => gap.text).join(" / ") || "—")}</span></p>
        ${attempt.code === null ? "" : `<p>${localise("整串核对", "Exact code match")}　${attempt.code ? localise("正确", "Correct") : localise("待复练", "Practise again")}</p>`}
        ${clip ? practiceLinks([attempt.clip], undefined, source) : ""}
      </details>`;
    }).join("");
    return `<section class="panel shr-panel"><h2>${localise("本日分段练习", "Clip attempts on this date")}</h2>
      <p class="fine">${localise("每次核对跟读后，按练习日期记录词序覆盖率。", "Checking a clip saves its word-order coverage under the practice date.")}</p>
      ${rows || `<p>${localise("这个日期暂无分段记录。做完一段后点击「核对跟读」即可记入。", "No clip attempts on this date. Practise a clip and select Check shadowing to save a result.")}</p>`}</section>`;
  }

  function repeatedList(samples) {
    const items = ShadowProgress.repeated(samples);
    const row = item => `<li><div><b lang="en">${safe(item.text)}</b>
      <small>${item.sample.source == null ? "" : clock(item.sample.source) + " · "}${safe(item.sample.title)}</small></div>
      <span>${localise("未匹配", "Unmatched")} ${item.count}/${item.total}</span>
      ${practiceLinks(item.sample.clips, undefined, tracksById.get(item.sample.track))}</li>`;
    return `<section class="panel shr-panel"><div class="shr-line">
      <h2>${localise("反复漏跟的词句", "Recurring gaps")}</h2>
      <label><span class="shr-sr">${localise("漏跟统计范围", "Count gaps over")}</span>
        <select id="sh-scope"><option value="all" ${scope === "all" ? "selected" : ""}>${localise("全部日期", "All dates")}</option>
        <option value="day" ${scope === "day" ? "selected" : ""}>${localise("所选日期", "Selected date")}</option></select></label></div>
      <p class="fine">${localise("同一语段的同一词位至少两次未匹配才会列出，存疑项另计。", "The same word position must be unmatched at least twice. Uncertain words are counted separately.")}</p>
      ${items.length ? `<ul class="shr-gaps">${items.slice(0, 10).map(row).join("")}</ul>` :
        `<p>${localise("所选范围内还没有反复漏跟的词句。", "No repeated gaps in this range yet.")}</p>`}
      ${items.length > 10 ? `<details><summary>${localise("展开全部", "Show all")} (${items.length})</summary>
        <ul class="shr-gaps">${items.slice(10).map(row).join("")}</ul></details>` : ""}</section>`;
  }

  function reviewDates(log) {
    return [...new Set([...reports, ...additionalTracks, ...log].map(item => item.date).filter(Boolean))].sort().reverse();
  }

  function visibleDate(dates) {
    return dates.includes(selectedDate) ? selectedDate : dates[0];
  }

  function originalLinks(source) {
    const full=tracksById.get(source.fullTrack);
    const whole=full?practiceLinks([0],localise("站内完整点听","Full listening practice"),full,"keywords"):"";
    const links = [
      [source.resultUrl, localise("鸭圈原题与作答", "Original questions and answers on Yaquan")],
      [source.practiceUrl, localise("鸭圈原题练习", "Take the original test on Yaquan")],
      ...(source.attempts||[]).map((attempt,i)=>[listeningShareURL(attempt.shareId),
        localise("鸭圈第 "+(i+1)+" 遍作答","Attempt "+(i+1)+" on Yaquan")])
    ];
    const external=links.filter(([url]) => /^https?:\/\//i.test(url || "")).map(([url, text]) =>
      `<a class="link" href="${safe(url)}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`).join(" ");
    return [whole,external].filter(Boolean).join(" ");
  }

  function retakeReview(source){
    const passes=source.attempts.map(attempt=>listeningAttemptRows(source,attempt));
    const missed=passes[0].filter((_,i)=>passes.some(rows=>!rows[i].correct));
    const persistent=missed.filter((item)=>passes.every(rows=>!rows[item.question-1].correct));
    const recovered=missed.filter(item=>!item.correct&&passes.at(-1)[item.question-1].correct);
    const ids=items=>items.map(item=>"Q"+item.question).join(", ")||"—";
    const rows=missed.map(item=>{
      const values=passes.map(pass=>{
        const row=pass[item.question-1];
        return `<td><span class="${row.correct?"":"shr-missed"}" lang="en">${safe(row.given||localise("未填写","Blank"))}</span></td>`;
      }).join("");
      return `<tr><th scope="row">Q${item.question}</th>${values}<td><strong lang="en">${safe(item.answer)}</strong></td>
        <td>${item.tip?safe(label(item.tip)):""}</td></tr>`;
    }).join("");
    return `<p class="fine">${localise("两遍都错","Missed both times")} ${ids(persistent)} · ${localise("第二遍补回","Recovered on the second attempt")} ${ids(recovered)}</p>
      <div class="shr-compare"><table>
        <caption class="shr-sr">${localise("两遍错题与回听提示","Missed questions and replay cues")}</caption>
        <thead><tr><th scope="col">${localise("题号","Question")}</th>
          ${passes.map((_,i)=>`<th scope="col">${localise("第 "+(i+1)+" 遍","Attempt "+(i+1))}</th>`).join("")}
          <th scope="col">${localise("正确答案","Answer")}</th><th scope="col">${localise("回听要点","Replay cue")}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      ${source.reviewNote?`<p class="fine">${safe(label(source.reviewNote))}</p>`:""}`;
  }

  function listeningResults(date) {
    return additionalTracks.filter(source => source.date === date).map(source => {
      const score = source.score;
      const scores=source.attempts?source.attempts.map(attempt=>attempt.correct+"/"+source.questions.length).join(" → "):
        score?score.correct+"/"+score.total:"";
      const errors = (source.errors || []).map(error => {
        const index = error.clip - 1;
        if (!source.clips[index]) return "";
        const given = error.given ? `<span lang="en">${safe(error.given)}</span>` : localise("未填写", "No answer");
        return `<p><b>Q${safe(error.question)}</b> · ${localise("你的答案", "Your answer")}　${given}　·　${localise("正确答案", "Correct answer")}　<b lang="en">${safe(error.answer)}</b></p>
          ${practiceLinks([index], localise("复听第 " + error.question + " 题片段", "Replay question " + error.question), source)}`;
      }).join("");
      return `<article class="shr-segment" data-shadow-paper="${safe(source.id)}"><div class="shr-line"><h3>${safe(label(source.title))}</h3>
        ${scores?`<strong>${localise("听力答题", "Listening score")} ${safe(scores)}</strong>`:""}</div>
        <p><time datetime="${safe(date)}">${safe(date)}</time> · ${clock(source.duration)} ·
          ${source.clips.length?source.clips.length+" "+localise("段", "clips"):localise("整篇原音","Full recording")}</p>
        <div class="sh-buttons">${originalLinks(source)} ${practiceLinks([0], localise("完整点听", "Full listening"), source,"keywords")}</div>
        ${source.attempts?retakeReview(source):errors}</article>`;
    }).join("");
  }

  function reviewView() {
    const log = attempts();
    const dates = reviewDates(log);
    const date = visibleDate(dates);
    const report = reports.find(row => row.date === date);
    const current = log.filter(item => item.date === date);
    const samples = scope === "all" ? [...reports.flatMap(archiveSamples), ...practiceSamples(log)] :
      [...(report ? archiveSamples(report) : []), ...practiceSamples(current)];
    return `<section class="panel shr-panel">
      <div class="shr-line"><h2>${localise("日期复盘", "Dated reviews")}</h2>
      <label for="sh-date">${localise("复盘日期", "Review date")}
        <select id="sh-date">${dates.map(value => option(value, value, value === date)).join("")}</select></label></div>
      ${listeningResults(date)}${report ? recap(report) : ""}
    </section>${practiceLog(current)}${repeatedList(samples)}`;
  }

  function saveAttempt(source, index, clip, comparison, code) {
    const now = Date.now();
    const title = clip.title?.[1] || clip.q;
    const entry = ShadowProgress.encode(source.id, index, title, comparison, code, now);
    if (!ShadowProgress.decode(entry)) {
      toast(localise("该段参考稿无法记入练习记录。", "This excerpt could not be added to the practice log."));
      return false;
    }
    selectedDate = today();
    return addStudy(source.name.slice(0, 80), [entry], uid(), selectedDate);
  }

  function open(params) {
    const view = params.get("view");
    if (modeNames.includes(view)) mode = view;
    const date = params.get("date");
    if (date && /^\d{4}-\d\d-\d\d$/.test(date)) selectedDate = date;
    if (view === "practice" || params.has("clip") || params.has("track")) {
      const source = tracksById.get(params.get("track")) || track;
      const clip = Number(params.get("clip"));
      navigation.trackId = builtIn.tracks.indexOf(source);
      navigation.index = Number.isInteger(clip) && clip >= 1 && clip <= source.clips.length ? clip - 1 : 0;
      navigation.filter = "all";
      navigation.checkMode = params.get("check") === "keywords" || !source.clips.length ? "keywords" : "shadow";
    }
  }

  function share(params) {
    params.set("view", mode);
    params.delete("date");
    params.delete("clip");
    params.delete("track");
    params.delete("check");
    if (mode === "practice") practiceParams(params, builtIn.tracks[navigation.trackId], navigation.index, navigation.checkMode);
    if (mode === "review") {
      const date = visibleDate(reviewDates(attempts()));
      if (date) params.set("date", date);
    }
  }

  function mount(root) {
    const opts = [
      ["review", localise("日期复盘", "Dated reviews")],
      ["practice", localise("原速点听与跟读", "Listen and shadow")],
      ["import", localise("导入其他篇目", "Load another recording")]
    ];

    function draw() {
      Shadow.dispose();
      root.innerHTML = `<div role="navigation" class="sectionTabs shr-tabs" aria-label="${localise("跟读功能", "Shadowing tools")}">
        ${opts.map(([id, text]) => `<button type="button" data-shadow-mode="${id}" class="link ${mode === id ? "sel" : ""}" aria-pressed="${mode === id}">${text}</button>`).join("")}
        </div><div id="sh-body"></div>`;
      const body = root.querySelector("#sh-body");
      if (mode === "review") {
        body.innerHTML = reviewView();
        const details = body.querySelector("#sh-details");
        if (details) details.ontoggle = () => { expanded = details.open; };
      } else {
        Shadow.mount(body, english, null, mode === "practice" ?
          { pack: builtIn, nav: navigation, onAttempt: saveAttempt, onSelect: updateURL, clipURL, originalLinks } : { onAttempt: saveAttempt });
      }
      if (mode !== "practice") updateURL();
      if (!Shadow.current() && window.webkit?.messageHandlers?.ieltsPractice && typeof OralContext !== "undefined")
        queueMicrotask(() => { if (body.isConnected) OralContext.notify(); });
    }

    root.onclick = event => {
      const button = event.target.closest("[data-shadow-mode],[data-shadow-clip],[data-shadow-take]");
      if (!button) return;
      if (button.tagName === "A") {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
      }
      if (Shadow.isBusy()) return;
      if (button.dataset.shadowMode) {
        mode = button.dataset.shadowMode;
      } else if (button.dataset.shadowClip !== undefined) {
        mode = "practice";
        navigation.trackId = builtIn.tracks.indexOf(tracksById.get(button.dataset.shadowTrack) || track);
        navigation.index = Number(button.dataset.shadowClip);
        navigation.filter = "all";
        navigation.checkMode = button.dataset.shadowCheck === "keywords" ? "keywords" : "shadow";
        draw();
        root.scrollIntoView({ block: "start" });
        root.querySelector("#sh-play")?.focus({ preventScroll: true });
        return;
      } else {
        selectedTake = Number(button.dataset.shadowTake);
      }
      draw();
      const select = Object.keys(button.dataset).find(key => key.startsWith("shadow"));
      const buttons = root.querySelectorAll("button[data-shadow-mode],button[data-shadow-take]");
      [...buttons].find(item => item.dataset[select] === button.dataset[select])?.focus({ preventScroll: true });
    };

    root.onchange = event => {
      if (event.target.id === "sh-date") {
        selectedDate = event.target.value;
        selectedTake = -1;
      } else if (event.target.id === "sh-scope") {
        scope = event.target.value;
      } else return;
      draw();
      root.querySelector("#" + event.target.id)?.focus({ preventScroll: true });
    };
    draw();
  }

  return { open, share, mount, isSession, summaries, rate };
})();
