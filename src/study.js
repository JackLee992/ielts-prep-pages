"use strict";
let last, focusData, queues = [], activeKeys = [], listState = {}, drill, clockTimer;
const markOf = k => !last.has(k) ? "" : passed(last.get(k)) ? tr("已完成") : tr("再练");
const attr = (key, value) => `data-${key}="${safe(value)}"`;
const action = (a, label, value = "", cl = "link") => btn(a,label,cl,attr("val",value));
const tabLink = (t,label,cl="link") => btn("tab",label,cl,attr("tab",t));
const resource = (i,label) => action("asset",icon("save",16)+label,i);
const archiveLink = (id,label) => action("archive",label+icon("next",16),id);
const bar = (n,total) => `<span class="meter"><i style="width:${Math.min(100,n * 100 / (total||1))}%"></i></span>`;
const intro = (heading,sub,tools="") => `<div class="intro"><div><h1>${heading}</h1><p>${sub}</p></div><div class="actions">${tools}</div></div>`;
const sideLinks = s => `<div class="resourceLinks">${s}</div>`;
const box = (heading,body,tool="",ic="list") => `<section class="panel module"><div class="panelhead">${title(ic,heading)}${tool}</div>${body}</section>`;
const choices = (id,opts,chosen,label) => select(id,opts.map(([k,t]) => option(k,tr(t),String(chosen)===String(k))).join(""),tr(label));
const setMode = (items,mode) => `<div class="sectionTabs">${items.map(([k,t])=>action("view",tr(t),k,k===mode?"sel":"")).join("")}</div>`;
const pageSize = 14;
function updateStudy() {
  last = lastAttempts(withReview(db.study));
  if(tab==="start")focusData = focusSets(all,last);
  queues = [];
}
function addStudy(label,entries,id=uid(),date=today()){
  const list = db.study.slice(), idx = list.findIndex(s=>s.id===id);
  const record = {id,date,label:canonicalLabel(label),entries};
  if(idx>=0) list[idx]=record;
  else list.push(record);
  const persisted = save({...db,study:list});
  last = lastAttempts(withReview(db.study));
  return persisted;
}
function offer(label,keys,text,cl="link",limit=10,ordered=false){
  const pending = due(keys,last);
  const q = queues.push({label,keys,limit,ordered})-1;
  return action("begin",text??(pending.length?tr("开始练习"):tr("再来一轮")),q,cl);
}
function weakRow(label,keys,max){
  const n=due(keys,last).length;
  return offer(label,keys,`<span>${tr(label)}</span>${bar(n,max)}<small>${n ? n+tr(" 项"):tr("已完成")}</small><span class="train">${tr("练习 ")}${icon("next",15)}</span>`,"weakRow");
}
function listeningSummaryLinks(){
  if(typeof Towns!=="undefined")return [Towns.link(),CalendarPractice.homeLink(),DateReview.homeLink()];
  const count=kind=>due(dashboardDrills[kind].map((_,i)=>kind+":"+(i+1)),last).length;
  return [localise("地名拼写 · 待练 ","Place names · To review ")+count("k"),
    localise("时间听写 · 待练 "+count("i")+" 题","Time dictation · "+count("i")+" to review"),
    localise("日期听写 · 待练 "+count("e")+" 题","Date dictation · "+count("e")+" to review")];
}
function overview(){
  const [townLink,timeLink,dateLink]=listeningSummaryLinks();
  const {a,groups,pools}=focusData, day=nextDay(), target=focusFix();
  const w = groups[1], oral = groups[2], write = groups[3];
  const rate60=a.byVoice["60"];
  const priority = speaking.routes[target.route];
  const g = locationsBank.clues, readings=reading.filter(t=>t.relation_label==="同义改写").map(t=>"b:"+t.id);
  const marked = [...last].filter(([k,v])=>!k.startsWith("p:") && !k.startsWith("z:") && !k.startsWith("h:") && !k.startsWith("rd:") && !passed(v)).map(([k])=>k);
  const rKeys = g.filter(t=>["信息未给","题文相反","反向表达"].includes(t.relation)).map(t=>"g:"+t.id);
  const result = (summary,msg)=>`<div class="weakText"><b>${summary}</b><p>${msg}</p></div>`;
  const allCards = writingAll.items.map(t=>"u:"+t.id);
  const showRows=(rows)=>rows.map(([label,keys])=>weakRow(label,keys,Math.max(...rows.map(x=>x[1].length)))).join("");
  const drows = [...groups[0].slice(0,2),[tr("顽固错词"),stubbornWords.map(wordKey)]];
  const metrics = [
    [tr("数字"),pct(a.accuracy),tr("最新整轮 · ")+a.correct+"/"+a.total,"home",tr("正确率")],
    [tr("单词"),pct(wordTotal(last)/words.length),tr("逐词合并 · ")+wordTotal(last)+"/827","words",tr("合并估算")],
    [tr("口语"),due(speaking.feedback.filter(isFix).map(fixKey),last).length,localise("待纠正 / "+mainFixes.length+" 条","To review / "+mainFixes.length),"oral",tr("待纠正")],
    [tr("写作"),due(pools[3],last).length,tr("待练 / 342 张卡"),"writing",tr("待练")],
    [tr("阅读"),ReadingRecall.coverage(last),localise("已练过 / 1,301 组","Practised / 1,301 pairs"),"reading",localise("已练过","Practised")],
  ];
  return intro(tr("学习概览"),tr("从薄弱点开始，做完一组再看变化。"),marked.length?offer(tr("待复习"),marked,icon("play",20)+tr("重练 ")+Math.min(10,marked.length)+tr(" 项"),"primary"):action("startFix",icon("play",20)+tr("从口语错句开始"),target.id,"primary"))+
    `<section class="panel quickStats">${metrics.map(([label,n,hint,t,short])=>{
      const content=`<span>${label}</span><b>${n}</b><small data-short="${short}">${hint}</small>`;
      return t==="reading"?action("openRecall",content,"","quickStat"):tabLink(t,content,"quickStat");
    }).join("")}</section>
    <div class="subjectGrid">`+
    box(tr("口语 · 课堂纠错"),
      result(safe(target.id)+"　"+safe(tr(priority.title)),safe(target.raw))+
      showRows(oral.slice(0,3))+
      placeLinks()+sideLinks(action("startFix",tr("先改一句，再练两题 ")+icon("next",16),target.id)+action("oralPlan",localise("第 ","Day ")+day[0]+tr(" 天计划"))),tabLink("oral",tr("查看全部 ")+icon("next",16)),"wave")+
    box(tr("听力 · 数字和单词"),
      result(rate60.m?`${tr("60 组合漏写 ")}${rate60.m} / ${rate60.n}${tr(" 次")}`:safe(a.name),`${safe(a.name)}${localise("，",", ")}${a.items.length-a.correct}${tr(" 题未写对。101 项复练有 11 项连续错漏、8 项回错。")}`)+
      showRows(drows)+sideLinks(yaquanLink(undefined,{subject:"listening"})+offer(tr("数字错题"),pools[0],tr("数字错题复练"))+offer(tr("错词巩固"),pools[1],tr("错词听写"))+tabLink("words",tr("11 项音频"))+tabLink("towns",townLink)+action("openTimeReview",timeLink)+action("openDateReview",dateLink)+tabLink("shadow",localise("听力原音与跟读记录","Listening audio and shadowing records"))+shadowLibrary.additionalTracks.filter(t=>t.date&&t.errors?.length).map(t=>action("listenReview",localise(t.title[0],t.title[1])+" · Q"+t.errors[0].question,t.id)).join("")+archiveLink("listen",tr("套题复盘"))),tabLink("words",tr("逐词批改 ")+icon("next",16)),"phones")+
    box(tr("写作 · 拼写和搭配"),
      result(tr("44 篇原稿 · 33 个反复拼错的目标"),tr("exercise、because、definitely 各有 4 张纠错卡。"))+
      showRows(write)+sideLinks(action("fullWriting",localise("321 项完整听写","All 321 items"))+offer(tr("写作全量听写"),allCards,tr("听写 10 项"))+action("writingMethod",localise("Task 2 课堂讲义","Task 2 handouts"))+action("writingMethod",localise("Task 1 书信讲义","Task 1 letters"),"letters")+archiveLink("write",tr("原稿与范文"))),tabLink("writing",tr("写作训练 ")+icon("next",16)),"list")+
    box(localise("阅读 · 同义替换背诵","Reading · Paraphrase recall"),
      result(localise("1,301 组表达 · 144 个主题","1,301 expression pairs · 144 topics"),localise("先回忆另一种说法，再用两句英文核对语义和用法。","Recall the other expression, then compare its meaning and use in the two sentences."))+
      showRows([["同义改写",readings],[tr("固定翻法"),translation.map((_,i)=>"l:"+i)],[tr("反向与未给"),rKeys]])+
      sideLinks(yaquanLink(undefined,{subject:"reading"})+action("openReadingReview",localise("最新阅读错题复盘","Latest reading error review"))+action("openRecall",localise("进入背诵与到期复习","Open flashcards and reviews"))+action("related",tr("从历史错题重做"),"read")+archiveLink("read",tr("原文与作答"))),tabLink("reading",tr("阅读题库 ")+icon("next",16)),"bars")+
    `</div><p class="fine">${tr("单词按每词最近一次作答合并，未复测的沿用首轮。数字取最新有录音的轮次，不同错因可能重叠。条形长度表示组内待练题量。阅读题量来自练习库，个人错题分开记录。")}</p>`+
    box(tr("今日口语任务"),dayLine(day)+`<p class="fine">${tr("先说再看范例。把首答和重答的文字稿留在题目下，回看自己修正了哪一句。")}</p>`,action("oralPlan",tr("30 天计划 ")+icon("next",16)),"target")+
    studyHistory(true);
}
function placeLinks(){
    return sideLinks(action("placeLesson",PlaceLesson.title(PlaceLesson.latest),PlaceLesson.latest.date)+action("classShadow",localise("课堂纠错跟读","Shadow class corrections"))+atlasLink(false,"link")+categoryChartLink("link")+action("place",icon("phones",17)+localise("Place · 15 段跟读","Place · 15 answers"),"answers")+
      action("place",localise("90 项听写","90 dictations"),"words")+
      action("place",localise("超市加练 · 英美表达","Grocery shopping · UK & US"),"shop"));
  }
function yaquanLink(value=localise("鸭圈练习档案","Yaquan practice archive"),options={}){
  const params=new URLSearchParams({lang:localise("zh","en"),tab:"history",view:"yaquan",...options});
  return `<a class="link" href="?${safe(params)}">${safe(value)}</a>`;
}
function digitLinks(){
  return `<div class="sectionTabs">${[["home",tr("数字听写")],["errors",tr("错题复听")],["words",tr("单词听写")],["towns",tr("地名拼写")],["calendar",localise("时间与日期","Times and dates")],["shadow",localise("点听与跟读","Shadowing")]].map(([k,t])=>tabLink(k,t,k===tab?"sel":"")).join("")}
  ${yaquanLink(undefined,{subject:"listening"})}${archiveLink("listen",tr("听力整卷复盘"))}</div>`;
}
function openLocal(href,name){
  const a=document.createElement("a");a.download=name;a.href=href;
  // Chrome may open file:// resources directly instead of downloading them.
  if(a.protocol==="file:"){a.target="_blank";a.rel="noopener";}
  a.click();
}
function fileDownload(id){
  const n=resourceFiles[id], blob=$("#file-"+id);
  if(blob) return download(Uint8Array.from(atob(blob.textContent),c=>c.charCodeAt(0)),"application/octet-stream",n);
  openLocal("resources/"+encodeURIComponent(n),n);
}
function archiveView(target){
  const [kind,anchor=""]=target.split("#"), model=archive[kind];
  const names={read:tr("G 类阅读 · 原文与 12 次作答"),listen:tr("听力 · 40 次整卷与 67 次分项"),write:tr("写作 · 44 篇原稿、批注与范文")};
  popup(names[kind]+localise(""," · Original materials in Chinese"),choices("arcJump",[["",tr("概览与训练方案")],...model.options],anchor,tr("选择记录"))+
    `<iframe id="original" title="${tr("历史复盘原文")}" sandbox="allow-same-origin"></iframe>`,"","reader");
  const frame=$("#original");
  const jump=()=>{const doc=frame.contentDocument; (doc.getElementById($("#arcJump").value)||doc.body).scrollIntoView();};
  frame.onload=jump;$("#arcJump").onchange=jump;frame.srcdoc=model.html;
}
function studyHistory(short=false){
  const sessions=[...withReview([]),...PlaceLesson.lessons,...db.study].reverse().sort((a,b)=>b.date.localeCompare(a.date));
  const s=short?sessions.slice(0,4):sessions;
  const rows=s.map(r=>{
    if(PlaceLesson.lessons.includes(r))return action("placeLesson",`<small>${r.date}</small><span>${PlaceLesson.title(r)}</span><b>${PlaceLesson.count(r)} ${localise("条批注","notes")}</b>`,r.date,"resultRow");
    if(ShadowProgress.isSession(r)){
      const attempt=ShadowProgress.decode(r.entries[0]);
      return action("session",`<small>${safe(r.date)}</small><span>${safe(r.label)} · ${localise("跟读","Shadowing")}</span><b>${ShadowProgress.rate(attempt.hits,attempt.total)}</b>${icon("next",16)}`,r.id,"resultRow");
    }
    const self=r.entries.some(e=>!promptFor(e.key));
    return action("session",`<small>${safe(r.date)}</small><span>${safe(displayLabel(r.label))}</span><b>${self?tr("完成"):tr("答对")} ${r.entries.filter(passed).length} / ${r.entries.length}</b>${icon("next",16)}`,r.id,"resultRow");
  }).join("");
  if(short&&!rows)return "";
  return box(short?tr("最近练习"):tr("复练与自评"),rows||`<p class="fine">${tr("完成一次练习后，这里会保留日期、作答和笔记。")}</p>`,
    short?tabLink("history",tr("全部记录")):action("exportText",tr("导出练习文本")),"trend")+
    (short?"":box(tr("历史资料"),sideLinks(archiveLink("listen",tr("听力 40 次整卷"))+archiveLink("read",tr("阅读 12 次作答"))+archiveLink("write",tr("写作 44 篇"))+resource(11,tr("原冲刺计划"))+resource(3,tr("口试评分卡"))))+
    `<h2 class="blockhead">${tr("数字听写 · 整套记录")}</h2>`);
}
function displayNote(e){
  if(!english||!e.note)return e.note;
  if(e.key.startsWith("w:")){
    const word=promptFor(e.key);
    return e.note.split(" · ").map(note=>note.startsWith("原位置写了 ")?'Original position: '+word.rawLatest+' (swapped with neighbour)':tr(note)).join(" · ");
  }
  if(/^[bglc]:/.test(e.key))return e.note.replace(/(^|\n)已检查 ([^\n]+)$/,(_,start,items)=>start+"Checked · "+items.split("、").map(tr).join(", "));
  return e.note;
}
function entryText(e){
  if(e.key.startsWith("rd:"))return ReadingReview.entryText(e);
  if(e.key.startsWith("b:"))return ReadingRecall.entryText(e);
  if(/^[kyaie]:/.test(e.key)){
    const item=promptFor(e.key);
    return "#"+item.n+"　"+(e.value||tr("未写"))+(passed(e)?" ✓":" → "+item.a)+(item.spoken?"　"+item.spoken.join(" · "):"");
  }
  if(e.key.startsWith("q:"))return [WritingWorkshop.titleFor(e.key),passed(e)?tr("已完成"):tr("还要练"),e.note].filter(Boolean).join("\n");
  if(e.key.startsWith("z:"))return Place.entry(e);
  if(e.key.startsWith("h:")){
    const attempt=ShadowProgress.decode(e);
    const gaps=ShadowProgress.spans(attempt.words,i=>attempt.marks[i]==="0").map(span=>span.text);
    return [attempt.title,localise("覆盖率","Coverage")+" "+ShadowProgress.rate(attempt.hits,attempt.total)+
      ` (${e.value})`,localise("未匹配","Unmatched")+"　"+(gaps.join(" / ")||"—"),
      attempt.code===null?"":localise("整串核对","Exact code match")+"　"+(attempt.code?localise("正确","Correct"):localise("待复练","Practise again"))].filter(Boolean).join("\n");
  }
  const [kind,id,i]=e.key.split(":"), q=questionByKey.get(e.key);
  const topic = (kind==="j"?judgement[id].claim+" → "+judgement[id].a:promptFor(e.key)?.a) ?? q?.q ?? ({
    l:translation[id]?.[2],f:feedbackById.get(id)?.raw,g:locationsBank.clues[id-1]?.cue,c:locationsBank.cases[id-1]?.cue,
    t:teacher.stems[id]?.stem+" · "+teacher.tasks[i],p:localise("第 ","Day ")+id+tr(" 天"),x:tr(writing.tasks[id]?.wrong),
  })[kind];
  const val=promptFor(e.key)?(e.value||tr("未写")):passed(e)?tr("已完成"):tr("还要练");
  return [e.key+"　"+topic, val, displayNote(e)].filter(Boolean).join("\n");
}
function showSession(id){
  const r=withReview(db.study).find(t=>t.id===id), keys=r.entries.map(e=>e.key).filter(k=>!k.startsWith("p:"));
  const shadow=ShadowProgress.isSession(r);
  const spelling=r.entries.every(e=>/^[kya]:/.test(e.key));
  const score=spelling||r.entries.every(e=>e.key.startsWith("e:"))?" · "+r.entries.filter(passed).length+"/"+r.entries.length+
    (r.entries.every(e=>/^[ay]:/.test(e.key))?" · "+Towns.letterScore(r.entries):""):"";
  const reports=typeof Towns==="undefined"?"":Towns.blindSummary(r)+CalendarPractice.summary(r)+DateReview.summary(r)+Towns.soundReport(r.entries);
  popup(safe(displayLabel(r.label)),`<p>${r.date}${score}</p>`+reports+r.entries.map(e=>`<p class="entry ${passed(e)?"":"retry"}">${safe(entryText(e))}</p>`).join(""),
    (typeof DateReview!=="undefined"&&DateReview.history.includes(r)?action("openDateReview",localise("日期复盘","Date review")):typeof CalendarPractice!=="undefined"&&CalendarPractice.history.includes(r)?action("openTimeReview",localise("时间复盘","Time review"),r.date):typeof Towns!=="undefined"&&Towns.history.includes(r)?tabLink("towns",tr("地名拼写")):[wordReview,wordRetest].includes(r)?tabLink("words",tr("逐词对照")):action("eraseSession",tr("删除记录"),id,"link bad"))+
    (keys[0]?.startsWith("rd:")?action("readingReviewQuestion",localise("重做这题","Retry question"),keys[0],"primary"):keys[0]?.startsWith("z:")?action("place",localise("回到这题","Open this exercise"),keys[0],"primary"):shadow?tabLink("shadow",localise("继续跟读","Continue shadowing"),"primary"):keys.length?offer(tr("再次练习"),keys,tr("再练这一组"),"primary"):""),"wide");
}
function library(items,filters={},placeholder=tr("搜索题目或关键词"),tools=""){
  const key=tab+"-"+(modes[tab]||"main");
  const state=listState[key]??={q:"",page:0};
  activeList={items,state,filters};
  const controls=Object.entries(filters).map(([id,[label,values]])=>choices("pick-"+id,[["",label],...values],state[id]||"",label)).join("");
  return `<section class="panel module library"><div class="filters"><input id="lookup" type="search" aria-label="${placeholder}" placeholder="${placeholder}" value="${safe(state.q)}">${controls}${tools}</div><div id="matches">${listBody()}</div></section>`;
}
let activeList;
const modes={calendar:"times",towns:"townfocus",oral:"fix",reading:"recall",writing:"cards",words:"latest",history:"all"};
const textKey=s=>String(s).toLowerCase().replace(/[’‘]/g,"'").replace(/\s/g,"");
function listBody(){
  const {state:s,items,filters}=activeList;
  const needle=textKey(s.q);
  const matches=items.filter(r=>(!needle||textKey(r.search).includes(needle))&&Object.keys(filters).every(k=>!s[k]||r[k]===s[k]));
  const n=matches.length, pages=Math.max(1,Math.ceil(n/pageSize));
  activeKeys=matches.map(r=>r.key).filter(Boolean);
  s.page=Math.max(0,Math.min(pages-1,s.page));
  const buttons=`<div class="pages">${s.page?action("paging",tr("上一页"),-1):""}<span>${s.page+1} / ${pages}</span>${s.page+1<pages?action("paging",tr("下一页"),1):""}</div>`;
  return `<div class="hits"><span>${localise("共 ","")}${n}${tr(" 项")}</span>${activeKeys.length?action("practiceMatches",tr("练筛选结果 ")+icon("play",16)):""}${buttons}</div>`+
    (n?matches.slice(s.page*pageSize,s.page*pageSize+pageSize).map(r=>r.draw()).join(""):`<p class="empty">${tr("没有匹配项。请调整关键词或筛选条件。")}</p>`)+
    (n>pageSize?buttons:"");
}
function refreshList(reset=true){
  if(reset)activeList.state.page=0;
  $("#matches").innerHTML=listBody();
}
function rowItem(key,tag,main,sub="",extra=""){
  return `<div class="libraryRow"><div><small>${safe(tag)}</small><div class="rowMain">${main}</div>${sub?`<div class="rowSub">${sub}</div>`:""}</div><div class="rowTools">${extra}<small>${markOf(key)}</small>${action("one",localise("练习 ","Practise ")+icon("next",15),key)}</div></div>`;
}
const uniqOpts=arr=>[...new Set(arr)].map(k=>[k,k]);
const statusChoices=["练习状态",[["todo","未练"],["ok","已完成"],["again","还要练"]]];
const statusOf=k=>last.get(k)?.value===undefined?"todo":passed(last.get(k))?"ok":"again";
function playerPanel(pack,desc){
  return `<div class="audioBar"><div><b>${icon("phones",20)}${packLabel(pack)} · ${pack.items.length}${tr(" 项")}</b><small>${desc}</small></div>
    <audio controls preload="metadata" aria-label="${packLabel(pack)}" src="${getSound(pack)}"></audio>
    ${action("audioSave",icon("save",16)+tr("下载音频"),pack.id)}</div>`;
}
function mediaPack(id){return [...wordPacks,...(typeof townData==="undefined"?[]:townData.tracks),...(typeof calendarData==="undefined"?[]:calendarData.tracks),writingPack,writingAll,...seed.packs].find(p=>p.id===id);}
const spellingTips={86:"respon 末尾别漏 n",538:"双写 m",573:"双写 n",718:"双写 p",302:"只写一个 t",368:"只写一个 n",648:"main / ten / ance",278:"prize 奖品，price 价格",692:"lecturer 讲师，lecture 讲座",776:"vacation 假期，vocation 职业"};
function wordPage(){
  const mode=modes.words, total=wordTotal(last);
  const review=mode==="second"||mode==="final", first=mode==="errors"||mode==="original";
  const items=({latest:retryWords.filter(w=>w.fourth),stubborn:stubbornWords,recent:recentWords,
    retest:retryWords,second:retryWords,final:finalWords,errors:words.filter(w=>w.retry),original:words,all:words})[mode];
  const pack=wordPacks[({stubborn:4,recent:3,final:2,all:0,errors:0,original:0})[mode]??1];
  const rows=items.map(w=>{
    const key=wordKey(w), idx=w[["n","retry","third","fourth","persistent"][wordPacks.indexOf(pack)]];
    const entry=last.get(key);
    const mine=mode==="all"?(entry?.value??w.mine):first?w.mine:review?w.second:w.latest;
    const ok=accepted(w,mine);
    const type=mode==="all"?(ok?"正确":"待复习"):first?w.type:review?w.reviewType:w.change;
    const swapped=first?w.swap:!review&&mode!=="all"&&w.latest!==w.rawLatest;
    return {key,type,status:statusOf(key),search:[w.n,w.a,w.mine,w.cn,w.retry,w.second,w.latest,w.change,w.latestTip].join(" "),draw:()=>{
      const [a,b]=ok?[safe(w.a),safe(mine)]:changes(w.a,mine);
      const title=`${packLabel(pack)} ${idx} · ${shortTime(pack.items[idx-1].start)} · ${tr(type)}${swapped?tr(" · 相邻换序"):""}`;
      const prev=first?tr(spellingTips[w.n]||""):review?tr("原卷 ")+(w.mine||tr("未写"))+"　"+tr(w.tip||""):
        mode==="all"?(entry?tr("已复练 · 原卷 ")+(w.mine||tr("未写")):tr("沿用原卷，未重测")):
        tr("第一遍 ")+(w.second||tr("未写"))+"　"+(swapped?tr("本位原答 ")+w.rawLatest+tr("，与相邻项对齐。"):tr(w.latestTip||""));
      return rowItem(key,title,
        hiddenAnswers?tr("先听录音，再写下答案"):`<span class="before">${b}</span>　→　<strong>${a}</strong>　${english?"":safe(w.cn)}`,
        hiddenAnswers?"":safe(prev),action("hear",icon("play",22)+tr("复听"),pack.id+":"+(idx-1)));
    }};
  });
  const unstable=recentWords.filter(w=>w.change==="回错");
  return intro(tr("单词听写"),`${tr("逐词合并 ")}${total} / 827 · ${pct(total/827)}`,action("wordPaste",tr("整套批改"),"", "primary"))+digitLinks()+
    box(tr("先练两遍都没写对的词"),
      playerPanel(wordPacks[4],tr("英音一遍，随后读中文 · 约 32 秒"))+
      sideLinks(resource(17,tr("11 项答案及提示"))+offer(tr("回错练习"),unstable.map(wordKey),tr("只练回错的 8 项"),"link",8,true)+
        offer(tr("全部错词"),recentWords.map(wordKey),tr("按顺序练 19 项"),"link",19,true))+
      `<details><summary>${tr("19 项完整复习音频及答案")}</summary>`+
      playerPanel(wordPacks[3],tr("连续错漏 11 项，加回错 8 项"))+sideLinks(resource(14,tr("19 项答案")))+"</details>",
      offer(tr("顽固错词"),stubbornWords.map(wordKey),tr("按顺序练 11 项"),"outline",11,true),"phones")+
    box(tr("827 项总表 · 最近一次作答"),
      `<div class="methodGrid">
        <div><b>${tr("原卷　87.8%")}</b><p>${tr("726 / 827 · 错漏 101 项")}</p></div>
        <div><b>${tr("复练一遍后　97.9%")}</b><p>${tr("810 / 827 · 改对 84 项")}</p></div>
        <div><b>${tr("复练两遍后　97.7%")}</b><p>${tr("808 / 827 · 改对 82 项")}</p></div>
      </div>
      <p>${tr("上面是 12 月 17 日的三次记录。复练只测 101 项，另外 726 项沿用首次成绩。页面顶部会继续根据每个词的最新作答更新。")}</p>
      <details><summary>${tr("两遍复练对照 · 84 → 82，查看换序与漏写")}</summary>
      <p>${tr("第一遍写下 98 项，按相邻词推定缺第 20 项 seal、第 35 项 lunch、第 51 项 machinery。第二遍 101 项全部作答。两遍都接受 neighbour。")}</p>
      <p>${tr("第二遍按原顺序写对 78/101，合并后 804/827（97.2%）。第 11–12 项 irrigation、position 和第 89–90 项 opening、bike 顺序对调。逐词对齐后为 82/101（81.2%），合并后 808/827。")}</p>
      <p>${tr("保持正确 76 项，改对 6 项，回错 8 项，连续错漏 11 项。两遍写成相同错误的是 square、bonus、planning、lecturer、prize。")}</p>
      <p>${tr("改对的 6 项为 seal、lunch、coast、floor、psychology、packaging。先听写，再根据词义检查拼写和词尾。")}</p></details>`+
      sideLinks(resource(16,tr("12 月 17 日总表"))+resource(15,tr("两遍逐词对照"))+action("exportWords",tr("导出当前总表")))+
      `<details><summary>${tr("原卷、复练与第一遍错漏音频")}</summary>`+
      playerPanel(wordPacks[1],tr("两遍复练共用这份 101 项录音"))+playerPanel(wordPacks[0],tr("原始乱序 · 40:47"))+
      playerPanel(wordPacks[2],tr("第一遍的 17 项错漏"))+
      sideLinks(resource(6,tr("Word 批改表"))+resource(4,tr("101 项答案"))+resource(5,tr("原卷对照"))+resource(12,tr("17 项答案"))+resource(13,tr("第一遍批改")))+
      `<p>${tr("原卷 721 项完全一致，licence、theatre、traveling 及 camp site、note taking 也按辨认正确处理。7 对相邻换序已对齐，拼错照计。未写根据前后文推断，第 724 项把 dese 对应到 disease。第 722、723 项按未写处理。")}</p></details>`,
      action("view",tr("查看合并总表"),"all"))+
    setMode([["latest",tr("第二遍错漏 19")],["stubborn",tr("顽固 11")],["recent",tr("19 项顺序")],["all",tr("合并 827")],["retest",tr("第二遍 101")],["second",tr("第一遍 101")],["final",tr("17 项顺序")],["errors",tr("原卷错漏")],["original",tr("原卷 827")]],mode)+
    library(rows,{type:[tr("全部类型"),uniqOpts(rows.map(r=>r.type))],status:statusChoices},tr("查单词、两遍错拼、释义或编号"),action("blind",icon("eye",17)+(hiddenAnswers?tr("显示答案"):tr("隐藏答案"))));
}
function exportWords(){
  const rows=words.map(w=>{
    const e=last.get(wordKey(w));
    const v=e?.value??w.mine;
    return [w.n,w.a,w.cn,w.mine||tr("未写"),w.retry?w.second||tr("未写"):"",w.latest??"",v||tr("未写"),accepted(w,v)?tr("正确"):tr("待复习")].join("\t");
  });
  const header=`${tr("机经名词 · 逐词合并 ")}${wordTotal(last)}${tr("/827，未复测的项目采用原卷作答。")}\n${tr("原卷题号\t标准答案\t释义\t原卷作答\t第一遍复练\t第二遍对齐\t最近一次\t判断")}`;
  download([header,...rows].join("\n"),"text/plain;charset=utf-8",tr("机经名词-当前总表-")+today()+".txt");
}

function wordPaste(){
  popup(tr("整套单词批改"),choices("wordSet",[["4",tr("11 项顽固错词")],["3",tr("19 项错词复习")],["1",tr("101 项复练顺序")],["0",tr("827 项原音顺序")],["2",tr("17 项第一遍错漏")]],4,tr("听写顺序"))+
    `<p class="fine">${tr("短音频和 101 项可直接粘贴空格分隔的单词。827 项请每行一项，短语保留在同一行。空题填 -。新提交严格按题号批改，换序时请先调整。")}</p><textarea id="wordLines" rows="10" spellcheck="false"></textarea><p id="countWords"></p>`,
    action("gradeWords",tr("批改并保存"),"","primary"),"wide");
  $("#wordSet").onchange=$("#wordLines").oninput=()=>$("#countWords").textContent=tr("已填 ")+wordLines().length+tr(" 项");
}
function wordLines(){
  const text=$("#wordLines").value.trim();
  const split=$("#wordSet").value!=="0"&&!/[\n,，]/.test(text)?/\s+/:/[\n,，]/;
  return text.split(split).map(s=>s.trim().replace(/^\d+[.、)]\s*/,"")).filter(Boolean).map(s=>/^[-—]+$/.test(s)?"":s);
}
function gradeWords(){
  const a=wordLines(), p=wordPacks[+$("#wordSet").value];
  if(a.length!==p.items.length||a.some(v=>v.length>80)||!a.some(Boolean)){
    $("#countWords").textContent=`${tr("需要 ")}${p.items.length}${tr(" 行，收到 ")}${a.length}${tr(" 行。空题用 -，每行最多 80 字。")}`;return;
  }
  const id=uid();
  addStudy(p.name,p.items.map((w,i)=>({key:wordKey(w),value:a[i]})),id);
  render();showSession(id);
}
let soundClip, clipTimeout;
function silenceClip(){
  clearInterval(clipTimeout);
  if(soundClip) soundClip.pause();
}
function hear(id,index){
  const pack=mediaPack(id), t=pack.items[index]??pack.examples?.[index];
  silenceClip();stop();
  $$("audio").forEach(el=>el.pause());
  if(!soundClip || soundClip.dataset.source!==id){
    soundClip=new Audio(getSound(pack));soundClip.dataset.source=id;
  }
  const player=soundClip;
  player.currentTime=Math.max(0,t.start-.125);
  player.play().catch(e=>{if(e.name!=="AbortError") toast(tr("音频无法播放，请检查是否完整下载。"));});
  clipTimeout=setInterval(()=>{if(!player.seeking && (player.ended||player.currentTime>=t.stop+.115)) silenceClip();},28);
}
document.addEventListener("play",e=>{
  if(e.target.matches("audio")){
    silenceClip();stop();
    $$("audio").forEach(a=>{if(a!==e.target)a.pause();});
  }
},true);
function startQueue(label,keys,limit=10,ordered=false){
  const chosen=ordered?keys.slice(0,limit):pick(keys,last,limit);
  if(!chosen.length)chosen.push(...keys.slice(0,limit));
  if(!chosen.length)return toast(tr("当前没有待练题目。"));
  stop();silenceClip();$$("audio").forEach(a=>a.pause());
  drill={id:uid(),label,keys:chosen,entries:[],index:0};
  showQuestion();
}
function clipRef(key){
  const [kind,id,,ix]=key.split(":");
  if(kind==="i"||kind==="e")return [kind==="i"?"clocktime":"calendardates",+id-1];
  if(kind==="k"||kind==="y"||kind==="a")return Towns.recording(kind,id);
  if(kind==="w"){
    const w=words[+id-1];
    if(w.persistent)return ["stubborn",w.persistent-1];
    return w.fourth?["recent",w.fourth-1]:["nouns",+id-1];
  }
  if(kind==="u")return ["writeall",writingTargets.get(+id).index];
  if(kind==="v")return ["write",writingPack.items.findIndex(t=>t.id===+id)];
  if(kind==="d")return [id,+ix];
}
function showQuestion(){
  clearInterval(clockTimer);silenceClip();
  const {index,keys}=drill;
  if(index===keys.length){
    const wrong=drill.entries.filter(e=>!passed(e)).map(e=>e.key);
    const count=drill.entries.length;
    popup(tr("本组完成"),`<h3>${count-wrong.length} / ${count}${tr(" 项完成")}</h3><p>${tr("本组还有 ")}${wrong.length}${tr(" 项需要复习。记录已加入「练习记录」。")}</p>${readingSummary(drill.entries)}`,
      action("close",tr("回到页面"),"","outline")+(wrong.length?action("retryNow",tr("重练这 ")+wrong.length+tr(" 项"),"","primary"):""));
    return;
  }
  const key=keys[index], [kind,id]=key.split(":"), item=promptFor(key);
  const head=safe(displayLabel(drill.label))+`　${index+1} / ${keys.length}`;
  const clip=clipRef(key);
  if(!item)return selfPractice(head,key);
  if(kind==="j"){
    return popup(head,`<p class="fine">${tr("原文")}</p><div class="prompt">${safe(item.text)}</div><p class="fine">${tr("判断下列说法")}</p><h3>${safe(item.claim)}</h3>
      <div id="checkAnswer" aria-live="polite"></div>`,
      ["TRUE","FALSE","NOT GIVEN"].map(v=>action("judge",v,v,"outline")).join(""),"wide");
  }
  const r=kind==="r"?writing.cards[id]:null;
  const content=r?`<p class="fine">${r.n} · ${tr(r.type)}${tr(" · 写出原文中下列片段的修正形式")}</p><div class="prompt">${safe(r.wrong)}</div><p>${safe(r.context)}</p>`:
     `<div class="listenPrompt">${action("againClip",icon("play",36)+tr("再听一次"),"","outline")}<p>${item.calendar?CalendarPractice.instructions(kind):item.spelling?Towns.instruction(kind):kind==="d"?tr("写下完整号码，保留开头的 0"):tr("英文只读一遍，随后读中文")}</p></div>`;
  popup(head,content+`<input id="tryAnswer" maxlength="${kind==="u"?240:80}" aria-label="${tr("我的答案")}" autocomplete="off" autocapitalize="off" spellcheck="false" ${kind==="d"?'inputmode="numeric"':""} placeholder="${tr("输入答案，按回车核对")}"><div id="checkAnswer" aria-live="polite"></div>`,
    action("skipItem",tr("没写出来"),"","outline")+action("gradeItem",tr("核对答案"),"","primary"),"wide");
  const field=$("#tryAnswer");field.focus();
  field.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();gradeItem(false);}};
  if(clip)hear(...clip);
}
function keepEntry(value,note=""){
  const entry={key:drill.keys[drill.index],value,note};
  drill.entries.push(entry);
  addStudy(drill.label,drill.entries,drill.id);
  render();
  return entry;
}
function gradeItem(skip){
  const field=$("#tryAnswer");
  if(!field||field.disabled)return;
  const val=skip?"":field.value.trim();
  if(!val&&!skip){field.focus();return;}
  const entry=keepEntry(val),item=promptFor(entry.key),[kind,id]=entry.key.split(":");
  const ok=passed(entry),[right,mine]=ok?[safe(item.a),""]:item.spelling?changes(item.a.toUpperCase(),val.toUpperCase()):changes(item.a,val);
  field.disabled=true;
  const card=kind==="r"?writing.cards[id]:null;
  const hint=item.calendar?(item.phrase||CalendarPractice.instructions(kind)):item.spoken?item.spoken.join(" · "):item.spelling?item.a.toUpperCase().split("").join(" · "):kind==="u"?fullHint(item):card?(english?card.context.replace(card.wrong,card.right):card.tip):
    kind==="d"?item.groups.flat().join(" "):english&&kind==="w"?tr(spellingTips[id]||""):tr(item.cn);
  $("#checkAnswer").innerHTML=`<div class="feedback"><b class="${ok?"good":"bad"}">${ok?tr("写对了"):kind==="r"?tr("与参考改写不同"):tr("再练一次")}</b><p>${ok?"":mine+" → "}<strong>${right}</strong></p><p>${safe(hint)}</p>${item.latestTip||item.tip?`<p>${safe(tr(item.latestTip||item.tip))}</p>`:""}</div>`;
  $(".modalactions").innerHTML=action("advance",drill.index+1===drill.keys.length?tr("查看结果"):tr("下一题"),"","primary");
  $(".modalactions button").focus();
}
function selfPractice(head,key){
  const kind=key[0], previousNote=last.get(key)?.note||"";
  if(kind==="b")return popup(head,ReadingRecall.card(key,last.get(key)),
    action("revealReading",localise("翻卡核对","Reveal answer"),"","primary"),"wide practiceDialog");
  const card=kind==="s"||kind==="f"?oralCard(key):literacyCard(key);
  popup(head,card+((kind==="f"||kind==="s")?OralRecorder.button():"")+
    (kind==="q"?WritingWorkshop.field(key,previousNote):kind==="s"?transcriptArea(key):`<label for="selfNote">${kind==="t"||kind==="x"?tr("我的改写"):tr("练习笔记（选填）")}</label><textarea id="selfNote" maxlength="12000" rows="${kind==="t"||kind==="x"?5:2}" placeholder="${tr("记录原话、改法或回忆线索")}"></textarea>${previousNote?`<details><summary>${tr("上次记录")}</summary><p class="entry">${safe(displayNote(last.get(key)))}</p></details>`:""}`),
    action("reviewItem",tr("还要练"),"again","outline")+action("reviewItem",(kind==="s"||kind==="q")?tr("保存本次练习"):tr("已完成"),"ok","primary"),"wide practiceDialog");
}
function finishSelf(value){
  const key=drill.keys[drill.index];
  const checks=$$(".checks input:checked").map(x=>x.value);
  const note=[$("#selfNote").value.trim().slice(0,11900),checks.length?"已检查 "+checks.join("、"):""].filter(Boolean).join("\n");
  keepEntry(value,note);
  drill.index++;
  showQuestion();
}
function clickStudy(a,v){
  switch(a){
    case "place":if(modal.open)modal.close();return Place.visit(v);
    case "asset":return fileDownload(v);
    case "archive":return archiveView(v);
    case "newEntry":return popup(tr("记录练习"),'<div class="stack">'+action("record",tr("数字 · 录入整轮"),"","outline")+action("wordPaste",tr("单词 · 粘贴整套作答"),"","outline")+action("townPaste",localise("地名 · 粘贴拼写作答","Place names · Paste answers"),"","outline")+action("chooseOral",tr("口语 · 选择题目保存文字稿"),"","outline")+action("chooseWriting",tr("写作 · 练习改写"),"","outline")+action("chooseReading",localise("阅读 · 同义替换背诵","Reading · Paraphrase flashcards"),"","outline")+"</div>");
    case "chooseReading":modal.close();modes.reading="recall";return navigate("reading");
    case "chooseOral":case "chooseWriting":
      modal.close();modes.oral="questions";return navigate(a==="chooseOral"?"oral":"writing");
    case "view":modes[tab]=v;return render(true);
    case "listenReview":{
      const t=shadowLibrary.additionalTracks.find(item=>item.id===v);
      if(t){ShadowReview.open(new URLSearchParams({view:"practice",track:t.id,clip:t.errors[0].clip}));return navigate("shadow");}
      return;
    }
    case "openReadingReview":
      modes.reading="review";ReadingReview.open(new URLSearchParams());return navigate("reading");
    case "openRecall":modes.reading="recall";return navigate("reading");
    case "recallTrain":return ReadingRecall.start(v);
    case "revealReading":return ReadingRecall.reveal();
    case "begin":{const q=queues[+v];return startQueue(q.label,q.keys,q.limit,q.ordered);}
    case "one":return startQueue(labelFor(v),[v],1,true);
    case "practiceMatches":return startQueue(labelFor(activeKeys[0]),activeKeys);
    case "retryNow":return startQueue(tr("再练错题"),drill.entries.filter(e=>!passed(e)).map(e=>e.key));
    case "paging": activeList.state.page+=+v; refreshList(false);$(".library").scrollIntoView({block:"start"});return;
    case "session":return showSession(v);
    case "eraseSession":return popup(tr("删除本组练习"),`<p>${tr("这会移除本组作答和笔记。其他记录会保留。")}</p>`,action("close",tr("取消"),"","outline")+action("eraseOK",tr("确认删除"),v,"redbtn"));
    case "eraseOK":save({...db,study:db.study.filter(t=>t.id!==v)});modal.close();render();return;
    case "exportText":return download(withReview(db.study).map(r=>[r.date+"　"+displayLabel(r.label),...r.entries.map(entryText)].join("\n\n")).join("\n\n----------------\n\n"),"text/plain;charset=utf-8",tr("雅思练习记录-")+today()+".txt");
    case "exportWords":return exportWords();
    case "townPaste":return Towns.paste();
    case "townGrade":return Towns.grade();
    case "openDateReview":if(modal.open)modal.close();modes.calendar="datereview";return navigate("calendar");
    case "openTimeReview":if(modal.open)modal.close();CalendarPractice.selectDay(v);modes.calendar="times";return navigate("calendar");
    case "calendarSubmit":return CalendarPractice.submit(v);
    case "townSubmitBlind":return Towns.grade(true);
    case "wordPaste":return wordPaste();
    case "fullWriting":modes.writing="audio";return navigate("writing");
    case "pasteFull":return pasteFull();
    case "saveFull":return saveFull();
    case "exportFull":return exportFull();
    case "gradeWords":return gradeWords();
    case "hear":return hear(...v.split(":"));
    case "audioSave":{const p=mediaPack(v);openLocal(getSound(p),p.mp3);return;}
    case "againClip":return hear(...clipRef(drill.keys[drill.index]));
    case "judge":{
      const e=keepEntry(v), item=promptFor(e.key);
      $("#checkAnswer").innerHTML=`<div class="feedback"><b class="${passed(e)?"good":"bad"}">${passed(e)?tr("判断正确"):tr("你选了 ")+v+tr("，答案是 ")+item.a}</b><p>${tr(item.topic)} · ${safe(tr(item.tip))}</p></div>`;
      $(".modalactions").innerHTML=action("advance",drill.index+1===drill.keys.length?tr("查看结果"):tr("下一题"),"","primary");
      $(".modalactions button").focus();return;
    }
    case "skipItem":case "gradeItem":return gradeItem(a==="skipItem");
    case "advance":drill.index++;return showQuestion();
    case "reviewItem":return finishSelf(v);
    default: oralAction(a,v);literacyAction(a,v);
  }
}
function labelFor(k){
  if(k?.startsWith("b:"))return tr(k.endsWith(":r")?"同义替换反向背诵":"同义替换正向背诵");
  if(k.startsWith("q:"))return tr(WritingWorkshop.resolve(k)?.unit.id==="letters"?"书信写作练习":"课堂写作练习");
  return ({i:tr("时间听写"),e:tr("日期听写"),a:tr("英美字母辨音"),k:tr("地名拼写"),y:tr("易混字母"),f:tr("口语纠错"),s:tr("口语题库"),d:tr("数字复练"),w:tr("单词听写"),v:tr("写作听写"),u:tr("写作全量听写"),r:tr("写作订正"),t:tr("软模板练习"),x:tr("写作专项"),g:tr("阅读定位"),c:tr("出题思路"),l:tr("固定翻法"),j:tr("阅读判断")})[k[0]];
}
document.addEventListener("click",e=>{
  const b=e.target.closest("button[data-a]");
  if(b && !b.disabled){
    if(b.dataset.a==="tab"||b.dataset.a==="close")silenceClip();
    if(b.dataset.a==="tab" && modal.open)modal.close();
    clickStudy(b.dataset.a,b.dataset.val);
  }
});
document.addEventListener("input",e=>{
  if(e.target.id==="lookup"){activeList.state.q=e.target.value;refreshList();}
});
document.addEventListener("change",e=>{
  if(e.target.id.startsWith("pick-")){activeList.state[e.target.id.slice(5)]=e.target.value;refreshList();}
});
$("#modal").addEventListener("close",()=>{silenceClip();clearInterval(clockTimer);});
