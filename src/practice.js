"use strict";
// Keep the recorded answers immutable. Only subsequent attempts affect the review queue.
const feedbackById = new Map(speaking.feedback.map(f => [f.id, f]));
const skills = [
  ["选词与词语搭配", "人作主语用 spend，物作主语用 cost。换主语再说一遍。", "9103", "9213"],
  ["谓语结构与动词形式", "讲一件过去的事，交替用 taught、didn’t teach 和 could ride。", "5103", "9214a"],
  ["词性与派生词", "先描述经历，再讲自己的感受。试用 exhausting 和 exhausted。", "9107", "5204"],
  ["介词与固定结构", "先说照片里有什么，再说谁拍的。区分 a photo of 和 taken by。", "5104", "9215"],
  ["语序、指代与重复", "先说一个短句，再用 who 或 which 补细节，去掉重复的主语。", "9109", "9224"],
  ["数量、单复数与主谓一致", "把主语从 one friend 换成 my friends，留意动词和名词词尾。", "9101", "5208"],
  ["时态与时间线", "用 used to、one day 和 since then 串起过去、转折和现在。", "5119", "5225"],
  ["比较与程度", "先用 as … as 表示相似，再用 much more 说明差异。", "5101", "9227"],
];
const indexQuestions = () => Object.values(speaking.topics).flatMap(t =>
  (t.qa || [[t.q]]).map(([q], i) => ({ t, q, i, key: "s:" + t.k + ":" + i })));
let speakingQuestions = indexQuestions();
let questionByKey = new Map(speakingQuestions.map(q => [q.key, q]));
const digitKey = (a, t) => "d:" + a.pack.id + ":" + a.r.id + ":" + t.i;
const wordKey = w => "w:" + w.n;
let words,retryWords,finalWords,recentWords,stubbornWords,wordPacks=[],wordReview,wordRetest;
function indexWords(){
  words = wordData.items;
  retryWords = words.filter(w => w.retry).sort((a, b) => a.retry - b.retry);
  finalWords = retryWords.filter(w=>w.third).sort((a,b)=>a.third-b.third);
  recentWords = retryWords.filter(w=>w.fourth).sort((a,b)=>a.fourth-b.fourth);
  stubbornWords = recentWords.filter(w=>w.persistent).sort((a,b)=>a.persistent-b.persistent);
  wordPacks = [
    { id: "nouns", name: "机经名词", mp3: wordData.audio[0], items: words },
    { id: "retry", name: "错词复练", mp3: wordData.audio[1], items: retryWords.map(w =>
      ({ ...w, start: w.at, stop: w.at + (w.stop - w.start) })) },
    { id:"final",name:"错词巩固",mp3:wordData.audio[2],items:finalWords.map(w=>
      ({...w,start:w.thirdStart,stop:w.thirdStop})) },
    { id:"recent",name:"错词复习",mp3:wordData.audio[3],items:recentWords.map(w=>
      ({...w,start:w.fourthStart,stop:w.fourthStop})) },
    { id:"stubborn",name:"顽固错词",mp3:wordData.audio[4],items:stubbornWords.map(w=>
      ({...w,start:w.persistentStart,stop:w.persistentStop})) },
  ];
  wordReview = {id:"review-1217",date:wordData.date,label:"错词复练 · 第一遍",
    entries:retryWords.map(w=>({key:wordKey(w),value:w.second,note:w.tip||""}))};
  wordRetest = {id:"retest-1217",date:wordData.date,label:"错词复练 · 第二遍",
    entries:retryWords.map(w=>({key:wordKey(w),value:w.latest,
      note:w.change+(w.rawLatest!==w.latest?" · 原位置写了 "+w.rawLatest+"，与相邻项换序":"")+(w.latestTip?" · "+w.latestTip:"")}))};
}
if(typeof wordData!=="undefined")indexWords();
// Merge dated source passes with personal drills, keeping the original order within each day.
const projectedHistory = isWord => typeof dashboardSessions==="undefined" ? [] :
  dashboardSessions.filter(r=>r.entries[0].key.startsWith("w:")===isWord);
const withReview = study => [
  ...(wordReview?[wordReview,wordRetest]:projectedHistory(true)),
  ...(typeof Towns==="undefined"?projectedHistory(false):[...Towns.history,...CalendarPractice.history,...DateReview.history]),
  ...study]
  .sort((a,b)=>a.date.localeCompare(b.date));
function wordTotal(latest){
  return words.filter(w=>{
    const entry=latest.get(wordKey(w));
    return entry ? passed(entry) : accepted(w,w.mine);
  }).length;
}
const fixKey = f => "f:" + f.id;
const isFix = f => skills.some(([group]) => f.group === group);
const digitPacks = new Map(seed.packs.map(p => [p.id, p]));
const indexWriting = () => new Map(writingAll.items.map((t,index)=>[t.id,{...t,index,full:true}]));
let writingTargets = indexWriting();
function promptFor(key) {
  const [kind, id, , i] = key.split(":");
  // Modules loaded later still have exact ID bounds for restoring a mixed backup.
  if (kind==="w" && !words) return +id<=drillCounts.w;
  if (["k","y","a","i","e"].includes(kind) && typeof Towns==="undefined"){
    if (typeof dashboardDrills==="undefined") return +id<=drillCounts[kind];
    const item=dashboardDrills[kind][+id-1];
    return typeof item==="string"?{a:item,spelling:true}:item;
  }
  if (kind === "i" || kind === "e") return CalendarPractice.prompt(kind,id);
  if (kind === "u") return writingTargets.get(+id);
  if (kind === "v") return writing.cues[id];
  if (kind === "j") return judgement[id];
  if (kind === "r" && writing.cards[id]) return {a: writing.cards[id].right, cn: "写作", writing:true};
  if (kind === "d") return digitPacks.get(id)?.items[i];
  if (kind === "w") return words[Number(id) - 1];
  if (kind === "k" || kind === "y" || kind === "a") return Towns.prompt(kind,id);
}
function accepted(item, value) {
  const s = value.trim().replace(/\s+/g, " ").toLowerCase();
  if (!s) return false;
  if (item.calendar) return CalendarScore.accepted(item,s);
  if (item.topic || item.spelling) return s===item.a.toLowerCase();
  if (item.full) return normalWriting(s) === normalWriting(item.a);
  if (item.writing) {
    const norm = t => t.trim().toLowerCase().replace(/[‘’]/g,"'").replace(/[‐‑–]/g,"-").replace(/\s+/g," ").replace(/[.!?]+$/,"");
    return norm(s) === norm(item.a);
  }
  if (!item.cn) return item.a === s.replace(/\s/g, "");
  const alternatives = {
    license: ["licence"], theater: ["theatre"], travelling: ["traveling"],
    "note-taking": ["note taking"], campsite: ["camp site"], neighbor: ["neighbour"],
    center: ["centre"], organization: ["organisation"], color: ["colour"], metre: ["meter"],
  };
  return item.a.toLowerCase() === s || !!alternatives[item.a]?.includes(s);
}
function passed(entry) {
  if (!entry) return false;
  if (entry.key.startsWith("h:")) {
    const result = ShadowProgress.decode(entry);
    return result && result.hits === result.total && result.code !== false;
  }
  const item = promptFor(entry.key);
  return item ? accepted(item, entry.value) : entry.value === "ok";
}
function validateStudy(list) {
  check(Array.isArray(list), tr("练习备份格式有误。"));
  const ids = new Set(typeof builtinSessions==="undefined"?withReview([]).map(s=>s.id):builtinSessions);
  return list.map(s => {
    check(s && typeof s.id === "string" && /^[a-z0-9-]{5,50}$/.test(s.id) && !ids.has(s.id) &&
      typeof s.date === "string" && /^\d{4}-\d\d-\d\d$/.test(s.date) &&
      typeof s.label === "string" && s.label.length <= 80 &&
      Array.isArray(s.entries) && s.entries.length > 0 && s.entries.length <= 827, tr("练习记录无效或重复。"));
    ids.add(s.id);
    const entries = s.entries.map(({key, value, note = ""}) => {
      check(typeof key === "string" && typeof value === "string" && value.length <= (key.startsWith("u:") ? 240 : 80) &&
        typeof note === "string" && note.length <= 12000, tr("作答或笔记长度有误。"));
      if (key.startsWith("h:")) {
        check(s.entries.length === 1 && ShadowProgress.decode({ key, value, note }), tr("练习记录无效或重复。"));
        return { key, value, note };
      }
      const day = /^p:([1-9]|[12]\d|30)$/.test(key);
      const place = /^z:(?:place:(?:[1-9]|1[0-5])|lex:(?:[1-9]|[1-8]\d|90))$/.test(key);
      if(place)check(s.entries.length===1,tr("练习记录无效或重复。"));
      const self = day || place || (key.startsWith("rd:") && (typeof ReadingReview!=="undefined"?ReadingReview.resolve(key):reviewIDs.has(key))) || (key.startsWith("q:") && WritingWorkshop.resolve(key)) || (/^l:\d{1,2}$/.test(key) && translation[key.slice(2)]) || (/^t:\d{1,2}:\d$/.test(key) && teacher.stems[key.split(":")[1]] && teacher.tasks[key.split(":")[2]]) || (/^g:[1-9]\d{0,3}$/.test(key) && locationsBank.clues[key.slice(2)-1]) || (/^c:[1-9]\d?$/.test(key) && locationsBank.cases[key.slice(2)-1]) || (key.startsWith("b:") && ReadingRecall.resolve(key)) || (/^x:\d{1,2}$/.test(key) && writing.tasks[key.slice(2)]) || questionByKey.has(key) || (key.startsWith("f:") && feedbackById.has(key.slice(2)));
      const typed = /^(?:d:set[01]:[a-z0-9-]{5,50}:(?:0|[1-9]\d?)|[wkyaie]:[1-9]\d{0,2}|u:[1-9]\d{0,2}|[rvj]:\d{1,3})$/.test(key);
      check(self ? ["ok", "again"].includes(value) : typed && promptFor(key), tr("不存在的练习题或自评结果。"));
      return { key, value, note };
    });
    return {id:s.id, date:s.date, label:s.label, entries};
  });
}
function lastAttempts(study) {
  const map = new Map();
  for (const s of study) for (const e of s.entries) map.set(e.key, e);
  return map;
}
function due(keys, last) {
  return keys.filter(key => !passed(last.get(key)));
}
function pick(keys, last, size = 10) {
  // Never-attempted and recently missed questions precede completed ones.
  const pool = due([...new Set(keys)], last);
  for (let i = pool.length - 1; i > 0; --i) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, size);
}
function focusSets(rounds, last) {
  const a = rounds.findLast(r => r.pack.mp3);
  const prev = rounds.findLast(r => r.pack.id === a.pack.id && r !== a);
  const wrong = a.items.filter(t => !t.exact);
  const digits = wrong.map(t => digitKey(a,t));
  const labels = [
    ["60 组合漏写", t => t.flags.includes("60")],
    ["连续两轮出错", t => t.mine && prev?.items[t.i].mine && !prev.items[t.i].exact],
    ["double / triple 漏写", t => t.flags.some(k => k === "triple" || k === "double")],
    ["写错或多写", t => t.flags.some(k => k === "wrong" || k === "extra")],
    ["整题未写", t => !t.mine],
    ["数字漏写", t => t.flags.includes("miss")],
  ];
  const d = labels.map(([name, test]) => [name, wrong.filter(test).map(t => digitKey(a,t))])
    .filter(([,keys]) => keys.length);
  const w = ["连续错漏","回错"].map(label =>
    [label,recentWords.filter(t => t.change === label).map(wordKey)]);
  const fresh = words.filter(t => !t.fourth && last.has(wordKey(t)) && !passed(last.get(wordKey(t)))).map(wordKey);
  if (fresh.length) w.unshift(["复练新增错词",fresh]);
  const f = skills.map(([name]) => [name, speaking.feedback.filter(r => r.group === name).map(fixKey)]);
  const again = speakingQuestions.map(q => q.key).filter(k => last.get(k)?.value === "again");
  if (again.length) f.unshift(["口语题待重说",again]);
  const r = ["拼写","语法与搭配","易混词"].map(type => [type, writing.cards.flatMap((c,i) => c.type === type ? ["r:"+i] : [])]);
  return { a, groups:[d,w,f,r], pools:[digits, ...[w,f,r].map(g => g.flatMap(v => v[1]))] };
}
function changes(a, b) {
  const ops = align(a,b);
  let x = "", y = "", i = 0, j = 0;
  for (const op of ops) {
    if (op !== "+") x += op === "=" ? safe(a[i++]) : "<ins>" + safe(a[i++]) + "</ins>";
    if (op !== "-") y += op === "=" ? safe(b[j++]) : "<del>" + safe(b[j++]) + "</del>";
  }
  return [x,y || "—"];
}
