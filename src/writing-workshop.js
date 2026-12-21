"use strict";

const WritingWorkshop = (() => {
  const units = new Map(writingHandouts.map(unit => [unit.id,unit]));
  const selections = new Map();
  let essay = "reading";
  const l = localise;
  const bi = pair => safe(l(...pair));
  const modeOf = unit => unit.id==="letters" ? "letters" : "workshop";
  const unitNow = () => units.get(modes.writing==="letters"?"letters":essay);
  const keyOf = (unit,task) => "q:"+unit.id+":"+task.id;
  const official = "https://ielts.org/take-a-test/test-types/ielts-general-training-test/ielts-general-training-format-writing";
  const formatLink = () => `<a href="${official}" target="_blank" rel="noopener noreferrer">${l("IELTS 官方写作说明","Official IELTS writing format")}</a>`;
  function selection(unit){
    if(!selections.has(unit.id))selections.set(unit.id,{task:unit.cases[0],frame:0});
    return selections.get(unit.id);
  }
  function resolve(key){
    if(typeof key!=="string")return null;
    const parts=key.split(":");
    if(parts[0]!=="q" || (parts.length!==3 && parts.length!==4))return null;
    const unit=units.get(parts[1]),task=unit?.cases.find(c=>c.id===parts[2]);
    if(!task)return null;
    if(parts.length===3)return {unit,task};
    const n=Number(parts[3]);
    return String(n)===parts[3] && Number.isInteger(n) && n>=0 && unit.frames[n] ? {unit,task,frame:unit.frames[n]} : null;
  }
  function open(view,params){
    if(view!=="letters" && view!=="workshop")return;
    if(view==="workshop")essay=units.has(params.get("lesson")) && params.get("lesson")!=="letters" ? params.get("lesson") : "reading";
    const unit=units.get(view==="letters"?"letters":essay);
    const state=selection(unit);
    state.task=unit.cases.find(c=>c.id===params.get("case")) || unit.cases[0];
    const n=Number(params.get("frame"));
    state.frame=Number.isInteger(n)&&unit.frames[n]?n:0;
  }
  function share(params,key){
    const r=key?resolve(key):null, unit=r?.unit||unitNow(), state=selection(unit);
    params.set("view",modeOf(unit));
    if(unit.id!=="letters")params.set("lesson",unit.id);
    params.set("case",(r?.task||state.task).id);
    const frame=r?.frame?unit.frames.indexOf(r.frame):state.frame;
    if(frame>0)params.set("frame",String(frame));
  }
  function rememberLocation(){
    if(!["https:","http:"].includes(location.protocol))return;
    const url=new URL(location.pathname,location.origin);
    url.searchParams.set("lang",l("zh","en"));
    url.searchParams.set("tab","writing");
    share(url.searchParams);
    history.replaceState(null,"",url.href);
  }
  function visit(key){
    const chosen=resolve(key);
    if(!chosen)return;
    essay=chosen.unit.id;
    selection(chosen.unit).task=chosen.task;
    modes.writing=modeOf(chosen.unit);
    if(modal.open)modal.close();
    navigate("writing");
    rememberLocation();
  }
  function titleFor(key){
    const r=resolve(key);
    if(!r)return "";
    return l(...r.task.title)+(r.frame?" · "+l(...r.frame.role):"");
  }
  function blocks(notes){
    return notes.map(n=>`<div class="whNote"><h4>${bi(n.title)}</h4><p>${bi(n.body)}</p></div>`).join("");
  }
  function prompt(task){
    const bullets=task.bullets||[];
    return `<p class="whPrompt" lang="en">${safe(task.prompt)}</p>${bullets.length?`<ul class="whBullets" lang="en">${bullets.map(s=>"<li>"+safe(s)+"</li>").join("")}</ul>`:""}`;
  }
  function analysis(task,showLinks=true){
    const type={worked:l("课堂拆解","Class analysis"),partial:l("课堂局部示范","Worked excerpt"),prompt:l("题面练习","Prompt only"),model:l("参考提纲与完整示范信","Plan and model letter"),guided:l("三点参考提纲","Guide to all three points")};
    const example=task.sample?.length?`<section class="whLetter"><h4>${l("新编示范信","Original model letter")}</h4><p lang="en">${safe(task.greeting)}</p>${task.sample.map(s=>"<p lang=\"en\">"+safe(s)+"</p>").join("")}<p lang="en">${safe(task.closing)}<br>${safe(task.signature)}</p></section>`:"";
    const related=(showLinks?task.related||[]:[]).map(key=>{
      const {unit}=resolve(key);
      return action("writingCase",bi(unit.title),key,"link");
    }).join("");
    return `<details class="whAnalysis"><summary>${type[task.kind]||l("展开分析","Show analysis")}</summary>
      ${task.register?`<p class="whRegister">${l("语气","Register")}　${bi(task.register)}</p>`:""}
      ${blocks(task.analysis)}${example}<p class="whCheck"><b>${l("写完自查","Check your response")}</b>　${bi(task.check)}</p>
      <p class="fine">${bi(task.sourceRef)}</p>${related?`<div class="inline"><b>${l("同题或同主题的其他讲解","Related class examples")}</b>${related}</div>`:""}</details>`;
  }
  function practiceCard(key){
    const {unit,task,frame}=resolve(key);
    return `<p class="fine">${bi(unit.title)} · ${bi(task.title)}</p>${prompt(task)}${frame?
      `<h3 class="whStem" lang="en">${safe(frame.stem)}</h3><p>${bi(frame.guide)}</p>
      ${frame.example?`<details><summary>${l("参考例句","Example")}</summary><p lang="en">${safe(frame.example)}</p></details>`:""}
      <p>${l("把句架用在上面的题目里，再补一个具体细节。","Use the frame in this task, then add one concrete detail.")}</p>`:analysis(task,false)}`;
  }
  function field(key,previous){
    const {unit,frame}=resolve(key), letter=unit.id==="letters"&&!frame;
    const label=frame?l("我的换写","My sentence"):letter?l("我的信件","My letter"):l("我的审题与提纲","My analysis and outline");
    return `<label for="selfNote">${label}</label><textarea id="selfNote" maxlength="11800" rows="${letter?11:5}" ${letter?'lang="en"':""}
      placeholder="${letter?l("先写清目的，再逐项回应题目的三个要求。","State your purpose and cover all three bullet points."):l("写下你自己的回答，展开参考内容后再修改。","Write your response, then use the notes to revise it.")}">${safe(previous)}</textarea>
      ${letter?`<p class="fine" id="whCount">${counter(previous)}</p>`:""}
      ${previous?`<p class="fine">${l("已带入上次保存的内容。再保存会新增一次练习记录。","Your last response is here to revise. Saving adds a new attempt.")}</p>`:""}`;
  }
  function counter(value){
    const count=(value.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g)||[]).length;
    return l("英文词数（练习估算）","Estimated word count")+"　"+count;
  }
  function updateCount(){
    const out=document.getElementById("whCount"),field=document.getElementById("selfNote");
    if(out && field)out.textContent=counter(field.value);
  }
  function frameSection(unit,state){
    if(!unit.frames.length)return "";
    const frame=unit.frames[state.frame];
    const opts=unit.frames.map((f,i)=>[i,(i+1)+". "+l(...f.role)+" · "+f.stem.slice(0,65)]);
    return box(l("选一个软模版，换到本题","Adapt a frame to this task"),
      `<div class="whControls">${choices("whFrame",opts,state.frame,l("选择表达功能","Choose a function"))}</div>
      <h3 class="whStem" lang="en">${safe(frame.stem)}</h3><p>${bi(frame.guide)}</p>
      ${frame.example?`<p lang="en" class="whExample">${safe(frame.example)}</p>`:""}
      <div class="inline">${action("one",l("用本题造句","Use it in this task"),keyOf(unit,state.task)+":"+state.frame,"outline")}</div>`,"","list");
  }
  function page(){
    const unit=unitNow(),state=selection(unit),task=state.task,isLetter=unit.id==="letters";
    const keys=unit.cases.map(t=>keyOf(unit,t));
    const count=keys.filter(k=>last.has(k)).length;
    const resources=isLetter ? resource(english?39:38,l("下载中文讲义 PDF","Download the English PDF")) : resource(unit.fileId,l("原讲义 Word","Original Chinese handout"));
    const navigation=isLetter ? "" : `<div class="whControls"><label for="whUnit">${l("选讲义","Choose a handout")}</label>${choices("whUnit",writingHandouts.filter(u=>u.id!=="letters").map(u=>[u.id,l(...u.title)]),unit.id,l("选择 Task 2 讲义","Choose a Task 2 handout"))}</div>`;
    const lead=isLetter ? l("六道书信题按老师的审题方法新编。先确定收信人和写信目的，再给三个任务点各安排一个具体细节。","These six original tasks use the teacher’s planning method. Identify the reader and purpose, then give each bullet point a concrete detail.") : bi(unit.lead);
    const lessonInfo=isLetter ?
      `<p class="fine">${l("约 20 分钟，至少 150 词，写成连贯段落。","Allow about 20 minutes for at least 150 words in connected paragraphs.")} ${formatLink()}</p>` :
      `<p class="fine">${l("来源","Source")}　${english?bi(unit.title):safe(unit.source)}${english?" · Chinese class handout":""}</p>`;
    const previous=last.get(keyOf(unit,task)),entered=previous?l("已有练习记录","Attempt saved"):"";
    return box(bi(unit.title),navigation+`<p>${lead}</p>${lessonInfo}
      <details><summary>${isLetter?l("审题、语气与时间安排","Purpose, register and timing"):l("查看老师的解题步骤","See how the teacher approaches the task")}</summary>${blocks(unit.method)}</details>`,
      resources,"list")+
      box(isLetter?l("写一封信","Write a letter"):l("先审题，再看课堂拆解","Plan first, then compare"),
        `<div class="whControls">${choices("whCase",unit.cases.map((c,i)=>[c.id,(i+1)+". "+l(...c.title)]),task.id,l("选择例题","Choose a task"))}</div>
        <p class="fine">${keys.length} ${isLetter?l("道新编题","original tasks"):l("个课堂题目与片段","class prompts and excerpts")} · ${l("已练","Attempted")} ${count}/${keys.length}</p>
        ${prompt(task)}<div class="inline">${action("one",isLetter?l("写信并保存","Write and save"):l("写我的审题与提纲","Write my outline"),keyOf(unit,task),"primary")}${entered?`<small>${entered}</small>`:""}</div>
        ${analysis(task)}`,"","target")+
      frameSection(unit,state)+
      (unit.id==="both"?sideLinks(action("view",l("逐段原笔记与结构图","Full notes and structure diagram"),"teacher")+action("view",l("原有 38 个分论点句架","38 original argument frames"),"stems")):"")+
      (isLetter?box(l("用自己的旧错检查信件","Proofread with earlier corrections"),
        [17,18,75].map(i=>{const c=writing.cards[i];return `<p lang="en"><b>${safe(c.n)}</b>　${safe(c.wrong)} → ${safe(c.right)}　${action("one",l("重练","Practise"),"r:"+i)}</p>`;}).join(""),"","list"):"");
  }
  document.addEventListener("change",event=>{
    const el=event.target;
    if(!["whUnit","whCase","whFrame"].includes(el.id))return;
    if(el.id==="whUnit"){if(!units.has(el.value)||el.value==="letters")return;essay=el.value;}
    const unit=unitNow(),state=selection(unit);
    if(el.id==="whCase")state.task=unit.cases.find(c=>c.id===el.value)||unit.cases[0];
    if(el.id==="whFrame")state.frame=unit.frames[+el.value]?+el.value:0;
    render();
    rememberLocation();
    document.getElementById(el.id)?.focus({preventScroll:true});
  });
  document.addEventListener("input",event=>{if(event.target.id==="selfNote")updateCount();});
  return {page,open,share,visit,resolve,titleFor,practiceCard,field,updateCount};
})();
