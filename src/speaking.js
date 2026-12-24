"use strict";
const focusIDs=[...speaking.lessons.at(-1).drill,"S03-G08","S12-G11","S01-G06","S11-G11","S14-G01","S04-G06","S04-G04","S15-G20"];
const mainFixes = speaking.feedback.filter(isFix);
const nextDay=()=>speaking.plan.find(t=>!passed(last.get("p:"+t[0])))||speaking.plan.at(-1);
function focusFix(day){
  const pool=day?mainFixes.filter(f=>{
    const r=speaking.routes[f.route];
    return [day[2],day[3]].some(k=>r.p1.split(":")[1]===k||r.p2.split(":")[1]===k);
  }):[];
  const order=[...pool,...focusIDs.map(x=>feedbackById.get(x)),...mainFixes].filter(Boolean);
  return order.find(f=>last.get(fixKey(f))?.value==="again") || order.find(f=>!last.has(fixKey(f)))||order[0];
}
function topicButton(k,first=0){
  const t=speaking.topics[k];
  return t?action("one","Part "+t.part+" · "+safe(tr(t.t)),"s:"+k+":"+first):"";
}
function paired(r){
  return [r.p1,r.p2].map(k=>{const q=questionByKey.get(k);return topicButton(q.t.k,q.i);}).join("");
}
function dayLine(day){
  const [id,gs,k1,k2,task]=day, f=focusFix(day),done=passed(last.get("p:"+id));
  return `<div class="dayLine"><span class="dayNo">Day ${two(id)}</span><div><b>${safe(tr(task))}</b><div class="inline">${action("startFix",f.id+tr(" 纠错"),f.id)}${topicButton(k1)}${topicButton(k2)}${gs.map(k=>action("bank",safe(tr(speaking.bank[k].t)),k)).join("")}</div></div>
    ${action("dayDone",done?tr("已完成 ✓"):tr("完成打卡"),id,done?"link good":"outline")}</div>`;
}
let catId="L";
const groupChoices = speaking.order.map(k=>[k,speaking.cats[k].en+" · "+speaking.cats[k].cn]);
const topicPhrases=t=>t.extra.map(x=>x.replace(/[\u3400-\u9fff].*$/,"").trim()).filter(Boolean).join(" · ");
function atlasLink(place=false,cl="outline"){
  const text=place ? localise("地点题库跟读 · 54 + 55 题","Place shadowing · 54 core + 55 related") :
    localise("九大类跟读 · 682 题","Shadow all 682 questions");
  if(document.getElementById("file-29"))return resource(29,text);
  const suffix=place?"&amp;cat=L&amp;all=1":"";
  return '<a class="'+cl+'" href="resources/speaking-atlas.html?lang='+localise("zh","en")+suffix+'" style="text-decoration:none">'+text+' ↗</a>';
}
function categoryChartLink(cl="outline"){
  if(document.getElementById("file-29"))return "";
  return '<a class="'+cl+'" href="resources/speaking-atlas.html?lang='+localise("zh","en")+
    '&amp;view=shares" style="text-decoration:none">'+localise("题量占比","Category shares")+'</a>';
}
function feedbackTotals(){
  const notes=speaking.feedback, screens=new Set(notes.map(n=>n.id.split("-")[0])).size;
  const n=t=>notes.filter(f=>f.id.split("-")[1].startsWith(t)).length;
  return localise(
    screens+" 张课堂截图共 "+notes.length+" 项，含 "+n("G")+" 条句子与表达、"+n("P")+" 条发音和 "+n("W")+" 条词汇。句子与表达中归入重点纠错的有 "+mainFixes.length+" 条。",
    screens+" screenshots contain "+notes.length+" entries, including "+n("G")+" sentence and expression notes, "+n("P")+" pronunciation entries and "+n("W")+" vocabulary entries. The sentence notes include "+mainFixes.length+" priority corrections."
  );
}
function oralPage(){
  const mode=modes.oral, d=nextDay(), done=speaking.plan.filter(t=>passed(last.get("p:"+t[0]))).length;
  let html=(mode==="classaudio"?intro(localise("课堂纠错跟读","Class correction shadowing"),localise("跟读题库问题和课堂订正示范句","Shadow question-bank prompts and corrected example sentences"),lessonButton()) : mode==="placelesson" ? intro(PlaceLesson.title(),localise("口语 · 老师反馈","Speaking · Teacher feedback"),lessonButton()) : mode==="place" ? intro(localise("Place · 地点口语","Place practice"),
      localise("15 段连续跟读 · 90 项分类听写","15 sample answers · 90 dictation prompts"),atlasLink(true)+categoryChartLink()+lessonButton()) :
    intro(tr("口语训练"),localise("682 道分类题 · 15 组串题 · "+mainFixes.length+" 条重点纠错","682 prompts · 15 story sets · "+mainFixes.length+" priority corrections"),atlasLink()+categoryChartLink()+lessonButton()+OralRecorder.button()+action("transcripts",tr("文字稿对照"),"","outline")))+
    setMode([["fix",tr("课堂纠错")],["placelesson",localise("按日课堂复盘","Class reviews by date")],["classaudio",localise("纠错跟读","Correction audio")],["place",localise("Place 跟读与听写","Place audio")],["questions","Part 1 / 2"],["bank",tr("分类语料")],["plan",tr("30 天计划")]],mode);
  if(mode==="placelesson")return html+PlaceLesson.page();
  if(mode==="classaudio")return html+ClassShadow.page();
  if(mode==="place")return html+Place.page();
  if(mode==="plan"){
    html+=box(tr("每天 45 分钟 · 已完成 ")+done+" / 30",
      `<p>${tr("旧题复述 10 分钟，选两个表达 10 分钟，写关键词 5 分钟，三遍开口 15 分钟，改一句 5 分钟。第一遍直接答，第二遍修正老错误，第三遍只看关键词。隔天换题再说一次。")}</p>
      <p class="fine">${tr("原计划保留一短一长。每天加一条相关课堂纠错，点击编号可连练对应两题。练完再手动打卡。")}</p>`+speaking.plan.map(dayLine).join(""),"","target");
  }else if(mode==="questions"){
    const items=speakingQuestions.map(({key,t,q,i})=>({key,part:t.part,cat:t.c,status:statusOf(key),search:[t.k,t.code,t.name,t.t,tr(t.t),t.q,q,...t.extra,...(t.bullets||[])].join(" "),
      draw:()=>rowItem(key,`Part ${t.part} · ${tr(t.code)} · ${tr(t.t)}${t.qa?" "+(i+1)+"/"+t.qa.length:""}`,safe(q),safe(english?topicPhrases(t):t.tip),action("bank",tr("语料"),t.g))}));
    html+=library(items,{part:[tr("全部题型"),[["1",tr("Part 1 · 145 问")],["2",tr("Part 2 · 58 题")]]],cat:[tr("九大类"),groupChoices],status:statusChoices},tr("搜索题目、场景或编号"))+
      `<p class="fine">${tr("题目沿用新版范文库的校订版。Part 1 含 28 个原话题的 129 问及 16 问加练，Part 2 已拆分合并题。示范回答可替换为个人经历。")}</p>`;
  }else if(mode==="bank")html+=vocabulary(catId);
  else {
    const f=focusFix(),r=speaking.routes[f.route];
    html+=box(tr("从原句练到换题"),`<div class="focusQuote"><span>${f.id} · ${tr(f.group)}</span><h3>${safe(f.raw)}</h3><p>${safe(tr(r.task))}</p></div>`+sideLinks(paired(r)),
      action("startFix",tr("开始三步练习"),f.id,"primary"),"target");
    const opts=[...skills.map(s=>s[0]),"范句或可选表达","需结合语境","同图重复","发音","词汇"];
    const recent=PlaceLesson.items;
    html+=library([...recent,...speaking.feedback.filter(f=>!recent.includes(f))].map(f=>{
      const key=fixKey(f),route=speaking.routes[f.route];
      return {key,status:statusOf(key),group:f.group,route:route?.title,search:[f.id,f.raw,f.fix,typeof tutorFeedback!=="undefined"?tutorFeedback[f.id]:"",f.group,tr(f.group),route?.title,tr(route?.title)].join(" "),
        draw:()=>rowItem(key,f.id+" · "+tr(f.group),safe(f.raw),route?safe(tr(route.title))+" · "+safe(tr(route.task)):"",route?action("startFix",tr("换题练习"),f.id):"")};
    }),{group:[tr("全部课堂反馈"),opts.map(n=>[n,tr(n)+" · "+speaking.feedback.filter(f=>f.group===n).length])],route:[tr("练习场景"),uniqOpts(speaking.routes.map(r=>r.title))],status:statusChoices},tr("搜课堂原句、订正或编号"))+
    `<p class="fine">${feedbackTotals()}</p>`;
  }
  return html+sideLinks(resource(33,localise("纯英文题单 PDF","English PDF"))+resource(30,localise("中英对照题单 PDF","Bilingual PDF"))+resource(31,localise("题单表格 CSV","Question bank CSV"))+resource(english?18:0,tr("课堂文字版"))+resource(1,tr("冲 7 手册"))+resource(2,tr("表达册"))+resource(3,tr("口试评分卡"))+resource(7,tr("九大类素材包"))+resource(10,tr("英文共练包")));
}
function vocabulary(k){
  const c=speaking.cats[k], idioms=speaking.idioms[k];
  const examples=r=>`<details class="usage"><summary>${safe(r.en)}　<small>${safe(english?(r.simple||""):r.cn)}</small></summary>
    <p>${safe(english?(r.form||""):r.form||r.note)}</p>${r.links.map(([id,text])=>`<p>${topicButton(id)}　${safe(text)}</p>`).join("")}
    ${!english&&r.tip?`<p class="fine">${safe(r.tip)}</p>`:""}</details>`;
  return (k==="L"?Place.links():"")+box(english?c.en:c.en+" · "+c.cn,`<p>${safe(tr(c.lead))}　${safe(tr(c.line))}</p><p class="fine">${tr("先选一个小话题，积累 10 个主题词或搭配、4 个短语动词、5 个副词或搭配、3 个固定表达。用同一件事练 7 种语法，覆盖被动和第一、第二、混合条件句。每次作答自然用上其中一两项。")}</p><details><summary>${tr("本类常用表达与例句")}</summary>${bankContent(c.key)}</details>`+sideLinks(c.groups.map(g=>action("bank",tr(speaking.bank[g].t),g)).join(""))+
    `<h3>${tr("地道表达")}</h3>${idioms.rows.map(examples).join("")}<h3>${tr("跨题复用")}</h3>${speaking.usages.filter(r=>r.c===k).map(examples).join("")}`,
    choices("category",groupChoices,k,tr("选择语料分类")))+
    box(tr("语法换说"),speaking.grammarhelp.map(([n,when,ex,how])=>`<details><summary>${tr(n)} · ${tr(when)}</summary><p>${safe(ex)}</p><p>${safe(tr(how))}</p></details>`).join("")+
      sideLinks(c.ids.map(id=>topicButton(id)).join("")));
}
function bankContent(items){
  return items.map((arr,i)=>`<details open><summary>${tr(speaking.types[i])} · ${arr.length}</summary>${arr.map(([en,cn],j)=>`<p>${i===4?tr(speaking.gram[j])+"　":""}<b>${safe(en)}</b>　${english?"":safe(cn)}</p>`).join("")}</details>`).join("");
}
function bankDialog(g){
  const b=speaking.bank[g];
  popup(safe(tr(b.t)),`<p>${english?"":safe(b.hint)}</p>`+bankContent(b.items)+sideLinks(b.ids.map(id=>topicButton(id)).join("")),"","wide");
}
function oralCard(key){
  if(key.startsWith("f:")){
    const f=feedbackById.get(key.slice(2)), r=speaking.routes[f.route];
    if(f.cue)return PlaceLesson.practiceCard(f)+ClassShadow.itemLink(f.id);
    const instruct=({"选词与词语搭配":tr("说出动词和它搭配的对象，连成一句，再换对象。"),"谓语结构与动词形式":tr("找主语和谓语，检查情态动词、助动词之后的形式。"),
      "词性与派生词":tr("先判断空位需要哪种词性，再用同一词族换一句。"),
      "介词与固定结构":tr("把介词和前后的词一起说，再换一个名词。"),
      "语序、指代与重复":tr("找出动作发出者，理清代词，去掉重复主语。"),
      "数量、单复数与主谓一致":tr("核对可数性，再把主语换成复数重说。"),
      "时态与时间线":tr("标出时间点，把动作移到另一个时间再说。"),
      "比较与程度":tr("找比较对象和程度词，检查有没有重复比较。"),
      "发音":tr("读两遍并录音，标出重音。发音需要结合录音核对。"),
      "词汇":tr("先想含义，再用自己的经历造句。")})[f.group]||tr("说出适用的语境，再核对课堂复习说法。");
    return `<p class="fine">${f.id} · ${tr(f.group)}${tr(" · 课堂原记")}</p><div class="prompt">${safe(f.raw)}</div><p>${instruct}</p>
      <details><summary>${tr("核对复习用法")}</summary><p class="keyLine">${safe(english?tutorFeedback[f.id]:f.fix)}</p></details>
      ${ClassShadow.itemLink(f.id)}${r?`<p><b>${tr(r.title)}</b>　${safe(tr(r.task))}</p>${drill.keys.length===1?sideLinks(action("extendFix",tr("保存后继续练 Part 1 和 Part 2"),f.id)):""}`:""}`;
  }
  const {t,q,i}=questionByKey.get(key),c=speaking.cats[t.c];
  const first=drill.keys[0].startsWith("f:")?feedbackById.get(drill.keys[0].slice(2)):null;
  const route=speaking.routes[first?.route];
  const origin=route && [route.p1,route.p2].includes(key)?first:null;
  const answers=t.qa?[t.qa[i][1]]:t.answer;
  return `<p class="fine">Part ${t.part} · ${tr(t.code)} · ${c.en} / ${tr(t.t)}　${lessonButton(key)}</p><h3 class="prompt">${safe(q)}</h3>
    ${t.bullets?`<ul>${t.bullets.map(b=>"<li>"+safe(b)+"</li>").join("")}</ul>`:""}
    ${origin?`<p class="coach">${tr("本轮检查 · ")}${tr(origin.group)}<br>${safe(tr(speaking.routes[origin.route].task))}</p>`:""}
    <div class="timer"><b id="clock">00:00</b>${(t.qa?[20,30]:[60,120]).map(s=>action("timer",s===60?tr("准备 60 秒"):s+tr(" 秒作答"),s)).join("")}${action("timer",tr("重置"),0)}</div>
    <details><summary>${tr("思路、关键词与示范回答")}</summary><p>${safe(tr(c.line))}</p><p>${english?"":safe(t.tip)}　${safe(english?String(t.notes||"").replace(/[\u3400-\u9fff].*$/g,""):t.notes||"")}</p>
    <p class="keyLine">${safe(english?topicPhrases(t):t.extra.join(" · "))}</p>${answers.map(a=>"<p>"+safe(a)+"</p>").join("")}
    </details><details><summary>${tr("查本组词汇与 7 种语法")}</summary>${bankContent(speaking.bank[t.g].items)}</details>`;
}
function transcriptArea(key){
  const past=transcriptList(key);
  return `<label for="selfNote">${past.length?tr("重答"):tr("首答")}${tr("文字稿（选填）")}</label>
    <textarea id="selfNote" maxlength="12000" rows="5" placeholder="${tr("粘贴你实际说的英文，保留犹豫和自我修正。")}"></textarea>
    <p class="fine">${tr("检查是否正面回答、举出细节、复用表达并修正旧错。仅凭文字无法核实发音或实际流利度。")}</p>
    ${past.length?`<details><summary>${tr("查看同题历史 · ")}${past.length}${tr(" 份")}</summary>${past.map(t=>`<p class="entry">${t.date}　${safe(t.note)}</p>`).join("")}</details>`:""}`;
}
function transcriptList(key){
  return db.study.flatMap(s=>s.entries.filter(e=>e.key===key && e.note).map(e=>({date:s.date,note:e.note})));
}
function manuscripts(){
  const keys=[...last.keys()].filter(k=>k.startsWith("s:")&&transcriptList(k).length);
  const body=keys.map(key=>{
    const q=questionByKey.get(key), records=transcriptList(key);
    return `<h3>Part ${q.t.part} · ${safe(q.q)}</h3>${records.map(({date,note},j)=>`<p class="entry">${date} · ${j?tr("重答 ")+j:tr("首答")} · ${note.trim().split(/\s+/).length}${tr(" 词")}\n${safe(note)}</p>`).join("")}
    ${action("one",tr("再答一次"),key)}`;
  }).join("");
  popup(tr("同题文字稿对照"),`<p>${tr("对照首答和重答，检查是否补了细节、换用了搭配、减少了旧错。词数只作参考。导出后可把文字稿发给我逐句复盘。")}</p>${body||tr("在题库选题，粘贴实际回答并保存后，这里会按题目归档。") }`,
    keys.length?action("exportOral",tr("导出文字稿"),"","primary"):"","wide");
}
function oralAction(a,v){
  if(a==="placeLesson")return PlaceLesson.visit(v);
  if(a==="classShadow")return ClassShadow.visit(v);
  if(a==="extendFix"){
    const r=speaking.routes[feedbackById.get(v).route];
    drill.label=r.title;
    drill.keys.push(r.p1,r.p2);
    finishSelf("ok");
  }
  if(a==="startFix"){
    const f=feedbackById.get(v),r=speaking.routes[f.route];
    startQueue(r.title,[fixKey(f),r.p1,r.p2],3,true);
  }
  if(a==="oralPlan"){modes.oral="plan";navigate("oral");}
  if(a==="bank")bankDialog(v);
  if(a==="dayDone"){const key="p:"+v;addStudy("口语计划 · 第 "+v+" 天",[{key,value:passed(last.get(key))?"again":"ok"}]);render();}
  if(a==="transcripts")manuscripts();
  if(a==="exportOral"){
    const lines=speakingQuestions.flatMap(({key,t,q})=>{
      const rows=transcriptList(key);
      return rows.length?[`Part ${t.part} · ${tr(t.code)} · ${q}`,...rows.map((x,i)=>`${x.date} ${i?tr("重答 ")+i:tr("首答")}\n${x.note}`)] : [];
    });
    download(lines.join("\n\n"),"text/plain;charset=utf-8",tr("口语文字稿-")+today()+".txt");
  }
  if(a==="timer"){
    clearInterval(clockTimer);
    const end=Date.now()+1000*Number(v);
    const tick=()=>{const t=Math.max(0,Math.ceil((end-Date.now())/1000));$("#clock").textContent=t?shortTime(t):+v?tr("时间到"):"00:00";if(!t)clearInterval(clockTimer);};
    if(+v)clockTimer=setInterval(tick,220);
    tick();
  }
}
document.addEventListener("change",e=>{
  if(e.target.id==="category"){catId=e.target.value;render();}
});
