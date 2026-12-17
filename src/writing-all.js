"use strict";
// Preserve meaningful word endings and hyphens. Conventional UK/US variants share a score.
function normalWriting(value){
  const uk={traveling:"travelling",theater:"theatre",favorite:"favourite",fantasised:"fantasized",
    authorization:"authorisation",organizing:"organising",color:"colour",neighbor:"neighbour",center:"centre"};
  return value.trim().toLowerCase().replace(/[‘’]/g,"'").replace(/[‐‑–]/g,"-")
    .replace(/[,!?."“”]/g," ").replace(/\s+/g," ").trim().replace(/\b[a-z]+\b/g,w=>uk[w]||w);
}
function originalErrors(t){
  return t.refs.filter(k=>!k.startsWith("v:")).map(key=>{
    const [kind,id]=key.split(":");
    const c=kind==="r"?writing.cards[id]:writing.tasks[id];
    return {key,source:kind==="r"?c.n:c.id,wrong:c.wrong,context:c.context};
  });
}
function fullHint(item){
  return [english?"":item.cn,...originalErrors(item).map(r=>r.source+" · "+r.wrong+" → "+item.a)].filter(Boolean).join("   /   ");
}
function writingStats(records) {
  const stats=new Map(writingAll.items.map(t=>[t.id,{count:0,hits:0,streak:0}]));
  for(const r of records)for(const e of r.entries){
    if(!e.key.startsWith("u:"))continue;
    const row=stats.get(+e.key.slice(2));
    if(!row)continue;
    row.count++;
    row.date=r.date;
    row.value=e.value;
    if(passed(e)){row.hits++;row.streak++;}
    else row.streak=0;
  }
  return stats;
}
function fullState(row){return !row.count?"new":!row.streak?"due":row.streak===1?"hit":"twice";}
function writingAudioPage(){
  const all=writingAll.items, keys=all.map(t=>"u:"+t.id), stats=writingStats(db.study), l=localise;
  const status={new:l("未听写","Untried"),due:l("上次写错","Last missed"),hit:l("本次答对","One correct"),twice:l("连续答对两次以上","2+ correct in a row")};
  const types={"拼写":"Spelling","语法与搭配":"Grammar and collocations","易混词":"Confusables","专项改写":"Rewrites","精选短语":"Extra phrases"};
  const group=k=>l(k,types[k]);
  const rounds=[...stats.values()], done=rounds.filter(r=>r.count).length, twice=rounds.filter(r=>r.streak>=2).length;
  const missed=all.filter(t=>fullState(stats.get(t.id))==="due").map(t=>"u:"+t.id);
  const tools=offer(tr("写作全量听写"),keys,tr("随机听写 10 项"),"outline");
  return box(l("原错法与正确表达","From your drafts to dictation"),
    playerPanel(writingAll,l("19 分 49 秒 · 英音男声一遍，随后读中文","19 min 49 sec · British English once, then Mandarin"))+
    `<p>${l("342 张原卡合并为 300 个答案，另有 17 项专项改写和 4 个补充短语。原卡和两套听写分别记录。","342 cards share 300 answers. This track adds 17 rewrites and 4 phrases. Cards and both tracks keep separate scores.")}</p>
    <div class="methodGrid"><div><b>${l("已听写","Attempted")}　${done} / ${all.length}</b>${bar(done,all.length)}</div>
    <div><b>${l("待复听","Review")}　${missed.length}</b>${bar(missed.length,all.length)}</div>
    <div><b>${l("连续答对两次以上","2+ correct in a row")}　${twice}</b>${bar(twice,all.length)}</div></div>`+
    sideLinks((missed.length?offer(tr("写作全量听写"),missed,l("重练错项","Retry misses"),"link",missed.length,true):"")+
      offer(tr("写作全量听写"),keys,l("按音轨顺序逐题练","Practise in track order"),"link",keys.length,true)+
      action("pasteFull",l("粘贴听写批改","Check a list"))+resource(19,l("下载答案与原错法","Download answer key"))+
      action("exportFull",l("导出逐项进度","Export progress"))),tools,"phones")+
    library(all.map((t,i)=>{
      const key=keys[i], row=stats.get(t.id), refs=originalErrors(t), state=fullState(row);
      const details=refs.map(r=>`<p>${action("one",safe(r.source),r.key)}　${safe(r.wrong)} → <b>${safe(t.a)}</b>${r.context?`<br>${safe(r.context)}`:""}</p>`).join("");
      return {key,category:t.kinds[0],state,search:[t.a,t.cn,...refs.flatMap(r=>[r.wrong,r.source,r.context])].join(" "),
        draw:()=>rowItem(key,`${String(i+1).padStart(3,"0")} · ${shortTime(t.start)} · ${group(t.kinds[0])} · ${status[state]}`,
          `<details><summary>${l("查看答案和错因","Reveal answer and sources")}</summary><b>${safe(t.a)}</b>${english?"":"　"+safe(t.cn)}${details}</details>`,
          row.count?`${row.date} · ${l("答对","Correct")} ${row.hits} / ${row.count} · ${l("上次","Last")}　${safe(row.value||tr("未写"))}`:"",
          action("hear",icon("play",17)+tr("复听"),"writeall:"+i))};
    }),{category:[tr("全部错因"),Object.keys(types).map(k=>[k,group(k)])],state:[l("听写状态","Dictation status"),Object.entries(status)]},
      l("搜原错法、词义或作文编号","Find a spelling, phrase or essay ID"));
}
function pasteFull(){
  const l=localise,n=writingAll.items.length;
  popup(l("批改完整听写","Check full dictation"),
    `<label for="fullFrom">${l("起始序号","Start at item")}　<input type="number" id="fullFrom" min="1" max="${n}" value="1"></label>
    <p>${l("按音轨顺序每行一题。短语和句子保留在同一行，漏写用 - 占位。可分批提交。","One answer per line in track order. Keep phrases on one line. Enter - to skip. Partial batches are fine.")}</p>
    <textarea id="fullLines" rows="9" aria-label="${tr("我的答案")}" spellcheck="false"></textarea><p class="bad" role="alert" id="fullWarning"></p>`,
    action("close",tr("取消"),"","outline")+action("saveFull",tr("核对答案"),"","primary"),"wide");
}
function saveFull(){
  const index=Number($("#fullFrom").value)-1, raw=$("#fullLines").value.trim();
  const rows=raw.split(/\r?\n/).map(s=>s.trim()), all=writingAll.items;
  if(!raw||!Number.isInteger(index)||index<0||index+rows.length>all.length||rows.some(s=>!s||s.length>240)){
    $("#fullWarning").textContent=localise("请检查起始序号和空行，每行不超过 240 字，末题不超过 321。","Check the start and blank lines. Use at most 240 characters per line and finish by item 321.");return;
  }
  const id=uid(),entries=rows.map((s,i)=>({key:"u:"+all[index+i].id,value:s==="-"?"":s,note:""}));
  addStudy("写作全量听写",entries,id);render();showSession(id);
}
function exportFull(){
  const stats=writingStats(db.study);
  const rows=[localise(["序号","时间","分类","答案","释义","来源和原错法","练习","正确","连续正确","上次日期","上次作答"],
    ["No.","Time","Category","Answer","Meaning (ZH)","Original errors","Attempts","Correct","Streak","Last date","Last answer"])];
  writingAll.items.forEach((t,i)=>{
    const r=stats.get(t.id);
    rows.push([i+1,shortTime(t.start),tr(t.kinds[0]),t.a,t.cn,originalErrors(t).map(e=>e.source+" "+e.wrong).join(" / "),r.count,r.hits,r.streak,r.date||"",r.value||""]);
  });
  const cell=x=>String(x).replace(/[\r\n\t]+/g," ").replace(/^\s*[=+@-]/,"'$&");
  download("\ufeff"+rows.map(row=>row.map(cell).join("\t")).join("\n"),"text/tab-separated-values;charset=utf-8","IELTS-writing-321-"+today()+".tsv");
}
