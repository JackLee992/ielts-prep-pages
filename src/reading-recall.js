"use strict";
const ReadingRecall = (() => {
  const intervals = [1, 3, 7, 14, 30];
  const relations = { synonym: "同义改写", context: "限定语境对应", contrast: "辨析对照", correction: "纠错示范" };
  const topics = new Map();
  function indexTopics(){
    if(!topics.size)for(const item of reading)topics.set(String(item.section_index),item.section);
  }
  const state = { topic: "", relation: "", direction: "forward" };
  const dayNumber = date => Math.floor(Date.parse(date + "T00:00:00Z") / 86400000);
  const isoDay = n => new Date(n * 86400000).toISOString().slice(0, 10);
  const unitKey = (id, direction) => "b:" + id + (direction === "reverse" ? ":r" : "");
  const kindOf = t => t.relation_label.startsWith("纠错") ? "correction" :
    t.contrast ? "contrast" : t.relation_label === relations.context ? "context" : "synonym";
  const ordered = (t, reverse) => reverse ? [t.b, t.a] : [t.a, t.b];
  const focus = sentence => Array.from(sentence.matchAll(/\{([^{}]+)\}/g), m => m[1]).join(" … ");
  const countPairs = n => n + localise(" 组", n === 1 ? " pair" : " pairs");
  function resolve(key) {
    const m = /^b:([1-9]\d{0,3})(:r)?$/.exec(key);
    if (!m || !reading[Number(m[1]) - 1]) return;
    return { item: reading[Number(m[1]) - 1], reverse: !!m[2] };
  }
  function open(params) {
    indexTopics();
    state.topic = topics.has(params.get("topic")) ? params.get("topic") : "";
    state.relation = Object.hasOwn(relations, params.get("relation")) ? params.get("relation") : "";
    state.direction = params.get("direction") === "reverse" ? "reverse" : "forward";
  }
  function share(params) {
    if (state.topic) params.set("topic", state.topic);
    if (state.relation) params.set("relation", state.relation);
    if (state.direction === "reverse") params.set("direction", state.direction);
  }
  function schedule(sessions) {
    const records = new Map();
    const rounds = sessions.filter(s => s.entries.some(e => e.key.startsWith("b:")))
      .sort((a, b) => a.date.localeCompare(b.date));
    let order = 0;
    for (const round of rounds) {
      const day = dayNumber(round.date);
      if (!Number.isFinite(day)) continue;
      for (const e of round.entries) {
        if (!resolve(e.key)) continue;
        const prev = records.get(e.key);
        let level = prev?.level || 0;
        let next = prev?.next ?? day;
        if (e.value === "again") {
          level = 0;
          next = day;
        } else if (!level || day >= next) {
          level = Math.min(level + 1, intervals.length);
          next = day + intervals[level - 1];
        }
        records.set(e.key, { level, next, order: ++order });
      }
    }
    return records;
  }
  function groups(records, filters, date) {
    const cards = { fresh: [], again: [], due: [], later: [] };
    const now = dayNumber(date);
    for (const t of reading) {
      if (filters.topic && String(t.section_index) !== filters.topic) continue;
      if (filters.relation && kindOf(t) !== filters.relation) continue;
      const key = unitKey(t.id, filters.direction);
      const rec = records.get(key);
      if (!rec) cards.fresh.push(key);
      else if (!rec.level) cards.again.push(key);
      else if (rec.next <= now) cards.due.push(key);
      else cards.later.push(key);
    }
    for (const keys of [cards.again, cards.due, cards.later]) {
      keys.sort((a, b) => records.get(a).next - records.get(b).next || records.get(a).order - records.get(b).order);
    }
    return cards;
  }
  function coverage(latest) {
    const ids = new Set();
    for (const key of latest.keys()) {
      if (key.startsWith("b:") && resolve(key)) ids.add(key.split(":")[1]);
    }
    return ids.size;
  }
  function selection(id, label, options, value) {
    return `<div><label for="${id}">${label}</label>${choices(id, options, value, label)}</div>`;
  }
  function page() {
    indexTopics();
    const l = localise, ledger = schedule(db.study), s = groups(ledger, state, today());
    const total = s.fresh.length + s.again.length + s.due.length + s.later.length;
    const size = Math.min(10, s.again.length + s.due.length + s.fresh.length);
    const filters = selection("recallTopic", l("主题", "Topic"), [["", l("全部主题", "All topics")], ...topics], state.topic) +
      selection("recallRelation", l("表达关系", "Relationship"), [["", l("全部关系", "All relationships")], ...Object.entries(relations)], state.relation) +
      selection("recallDirection", l("回忆方向", "Direction"), [["forward", l("原句到改写句", "Original to paired sentence")], ["reverse", l("改写句到原句", "Paired sentence to original")]], state.direction);
    const stats = [[s.fresh, l("还没背", "Unseen")], [s.again, l("没记住", "Try again")], [s.due, l("到期复习", "Due today")], [s.later, l("未到复习日", "Scheduled")]];
    const next = s.later.length ? isoDay(ledger.get(s.later[0]).next) : "";
    const empty = !total ? l("这个主题没有此类条目，可切换主题或表达关系。", "No pairs match this combination. Choose another topic or relationship.") :
      !size ? l("本组已复习完。下次复习日为 ", "Next review for this selection is ") + next + localise("。", ".") : "";
    const actions = (size ? action("recallTrain", l("开始背 ", "Practise ") + countPairs(size), "next", "primary") : "") +
      (s.again.length ? action("recallTrain", l("只练没记住的", "Retry missed pairs"), "again", "outline") : "") +
      (!size && s.later.length ? action("recallTrain", l("提前抽查", "Review early"), "later", "outline") : "");
    const missed = s.again.length ? `<details class="rrMissed"><summary>${l("没记住的表达", "Expressions to revisit")} · ${s.again.length}</summary>
      <ul>${s.again.map(key => {
        const { item, reverse } = resolve(key);
        return `<li><span lang="en">${safe(focus(ordered(item, reverse)[0]))}</span>${action("one", l("重练", "Practise"), key)}</li>`;
      }).join("")}</ul></details>` : "";
    return box(l("同义替换背诵", "Reading flashcards"),
      `<p class="rrLead">${l("读第一句，试着说出另一句横线处的表达，再翻卡核对。", "Read the first sentence. Recall the missing expression in its partner, then reveal the card.")}</p>
      <div class="rrFilters">${filters}</div>
      ${empty ? `<p role="status">${empty}</p>` : ""}<div class="rrActions">${actions}</div>
      <div class="rrScope">${l("当前方向", "This direction")} · ${countPairs(total)}</div>
      <div class="rrStats">${stats.map(([keys, label]) => `<div><b>${keys.length}</b><span>${label}</span></div>`).join("")}</div>
      ${missed}
      <details><summary>${l("复习间隔与计数", "Review intervals and progress")}</summary>
      <p>${l("每组最多 10 张，先练没记住的，再复习到期卡，最后背新卡。记住后按 1、3、7、14、30 天安排复习。提前抽查不延长间隔。忘记时重新从 1 天开始。", "Each set starts with missed pairs, then due reviews and new pairs, up to 10 in total. Successful scheduled reviews move from 1 to 3, 7, 14 and 30 days. An early check keeps the same due date. After a miss, the next successful recall starts at one day.")}</p>
      <p>${l("两个方向分别记录。旧的整句改写记录计入正向。全库覆盖按编号去重，3,000 条剑雅定位线索单独练。", "Each direction has its own record. Earlier paired-sentence practice counts in the forward direction. Bank coverage counts each pair once. The 3,000 Cambridge locator clues have their own practice bank.")}</p></details>`,
      action("view", l("查整套词库", "Browse the bank"), "b"), "target");
  }
  function start(which) {
    const s = groups(schedule(db.study), state, today());
    const keys = which === "again" ? s.again : which === "later" ? pick(s.later, new Map(), 10) : [...s.again, ...s.due, ...s.fresh];
    startQueue(state.direction === "reverse" ? "同义替换反向背诵" : "同义替换正向背诵", keys, 10, true);
  }
  function instruction(t) {
    if (t.contrast) return localise("回忆横线处的表达，再说出两句话的意思差在哪里。", "Recall the missing expression and explain what changes in meaning.");
    if (kindOf(t) === "correction") return localise("写出这个语境下正确的词形或搭配。", "Recall the correct form or collocation for this sentence.");
    if (kindOf(t) === "context") return localise("补出表达，再找出让两句话能对应的条件。", "Supply the expression and identify the context that connects the two statements.");
    return localise("口头说出或写下横线处的表达。", "Say or write the missing expression.");
  }
  function card(key, previous) {
    const { item, reverse } = resolve(key), l = localise;
    const [cue, target] = ordered(item, reverse);
    const gap = '<span class="rrGap" role="img" aria-label="' + l("空格", "blank") + '">_____</span>';
    const masked = safe(target).replace(/\{[^{}]+\}/g, gap);
    const note = english ? readingCorrectionNotes[item.id] || readingGuidance(item.relation_label) : item.display_note;
    return `<p class="fine">#${item.id} · ${safe(tr(item.section))} · ${safe(tr(item.relation_label))} · ${reverse ? l("反向", "Reverse") : l("正向", "Forward")}</p>
      <p class="rrCaption">${reverse ? l("B · 改写句", "B · Paired sentence") : l("A · 原句", "A · Original sentence")}</p><p lang="en" class="prompt">${emphasize(cue)}</p>
      <p class="rrCaption">${reverse ? "A" : "B"} · ${instruction(item)}</p><p lang="en" class="rrTarget">${masked}</p>
      <label for="selfNote">${l("我的回忆（可只口答）", "My recall (speaking is fine)")}</label>
      <textarea id="selfNote" lang="en" rows="2" maxlength="11000" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
      <section id="recallAnswer" class="rrAnswer" aria-live="polite" hidden>
      <h3 lang="en">${safe(focus(target))}</h3><p lang="en">${emphasize(target)}</p>
      ${note ? `<p>${safe(note)}</p>` : ""}<p class="fine">${safe(item.methods.map(tr).join(" · "))}</p>
      <details><summary>${l("检查时态、语态和单复数", "Check tense, voice and number")}</summary>
      <div class="checks">${readChecks.map(x => `<label><input type="checkbox" value="${x}">${tr(x)}</label>`).join("")}</div></details>
      ${previous?.note ? `<details><summary>${tr("上次记录")}</summary><p class="entry">${safe(displayNote(previous))}</p></details>` : ""}</section>`;
  }
  function reveal(focusAnswer = true) {
    const answer = $("#recallAnswer");
    if (!answer) return;
    answer.hidden = false;
    $(".modalactions").innerHTML = action("reviewItem", localise("没记住，再练", "Missed it"), "again", "outline") +
      action("reviewItem", localise("记住了", "Recalled it"), "ok", "primary");
    if (focusAnswer) {
      const heading = answer.querySelector("h3");
      heading.tabIndex = -1;
      heading.focus();
    }
  }
  function entryText(e) {
    const { item, reverse } = resolve(e.key);
    const [a, b] = ordered(item, reverse);
    const direction = reverse ? localise("反向", "Reverse") : localise("正向", "Forward");
    return ["#" + item.id + " · " + tr(item.section) + " · " + tr(item.relation_label) + " · " + direction,
      focus(a) + " → " + focus(b), passed(e) ? localise("记住了", "Recalled it") : tr("还要练"), displayNote(e)].filter(Boolean).join("\n");
  }
  function change(el) {
    if (el.id === "recallTopic") state.topic = topics.has(el.value) ? el.value : "";
    else if (el.id === "recallRelation") state.relation = Object.hasOwn(relations, el.value) ? el.value : "";
    else if (el.id === "recallDirection") state.direction = el.value === "reverse" ? "reverse" : "forward";
    else return;
    render();
    document.getElementById(el.id)?.focus({preventScroll:true});
  }
  return { resolve, open, share, schedule, groups, coverage, page, start, card, reveal, entryText, change };
})();
