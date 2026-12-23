"use strict";

const ReadingReview=(()=>{
  const l=localise,{day,papers,types,items}=readingReviewData;
  const byId=new Map(items.map(item=>[item.id,item]));
  const keyPrefix="rd:"+day+":";
  let current=items[0],filter="all",draft="",revealed=false,attempt=null;
  const paperFor=item=>papers[item.id[0]];
  const name=item=>paperFor(item).title+" · Q"+item.id.slice(1);
  const keyFor=item=>keyPrefix+item.id;
  const labelled=pair=>safe(l(...pair));
  const options=item=>item.type==="match"?["A","B","C","D","E","F","G"]:
    item.type==="judge"?(item.id[0]==="R"?["TRUE","FALSE","NOT GIVEN"]:["YES","NO","NOT GIVEN"]):[];
  const rows=()=>items.filter(item=>filter==="all"||item.type===filter);
  const normal=value=>String(value).trim().replace(/\s+/g," ").toLowerCase();
  const grade=(item,value)=>normal(value)===normal(item.answer);
  const duration=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
  const originalLabel=()=>l("鸭圈原文与作答","Original passage and answers on Yaquan");
  const originalLink=(paper,label)=>`<a class="link" href="https://www.yaquan.site/result?paperId=${encodeURIComponent(paper.paperId)}" target="_blank" rel="noopener noreferrer">${safe(label)} ↗</a>`;
  function resolve(key){return typeof key==="string"&&key.startsWith(keyPrefix)?byId.get(key.slice(keyPrefix.length)):undefined;}
  function select(item){
    current=item;draft="";revealed=false;attempt=null;
  }
  function open(params){
    const requested=params.get("item"),kind=params.get("type");
    filter=Object.hasOwn(types,kind)?kind:"all";
    select(rows().find(item=>item.id===requested)||rows()[0]);
  }
  function share(params){
    params.set("day",day);
    if(filter!=="all")params.set("type",filter);else params.delete("type");
    params.set("item",current.id);
  }
  function updateURL(){
    if(!["http:","https:"].includes(location.protocol))return;
    const url=new URL(location.pathname,location.origin);
    url.search=new URLSearchParams({lang:l("zh","en"),tab:"reading",view:"review"});
    share(url.searchParams);history.replaceState(null,"",url);
  }
  function scorePanel(){
    const scores=Object.values(papers),correct=scores.reduce((n,p)=>n+p.correct,0);
    const total=scores.reduce((n,p)=>n+p.total,0),seconds=scores.reduce((n,p)=>n+p.seconds,0);
    const spelling=items.filter(q=>q.spelling).length,possible=correct+spelling;
    const byType=Object.values(types).map(t=>labelled(t.label)+" "+t.correct+"/"+t.total).join("　·　");
    const header=[l("原测","Original attempt"),l("正确","Correct"),l("用时","Time")];
    const trRow=(label,value,time)=>`<tr><th scope="row">${safe(label)}</th><td>${value}</td><td>${time}</td></tr>`;
    return box(l("两篇原测成绩","Original results"),
      `<div class="tablewrap"><table class="calScores"><thead><tr>${header.map(c=>"<th scope='col'>"+c+"</th>").join("")}</tr></thead><tbody>
      ${scores.map(p=>trRow(p.title,p.correct+"/"+p.total,duration(p.seconds))).join("")}
      ${trRow(l("合计","Total"),correct+"/"+total+" · "+(100*correct/total).toFixed(1)+"%",duration(seconds))}</tbody></table></div>
      <div class="resourceLinks">${scores.map(p=>originalLink(p,p.title+" · "+originalLabel())).join("")}</div>
      <p>${byType}</p><details><summary>${l("如果订正两道拼写题","What if the two spelling answers had been correct?")}</summary>
      <p>${l("只把两处拼写都改对，其他答案照旧，假设得分是 ","With both spelling errors fixed and all other original answers unchanged, the hypothetical result is ")}${possible}/${total} (${(100*possible/total).toFixed(1)}%)${l("。本页重做单独记录。",". Redo attempts are recorded separately.")}</p></details>`,"","bars");
  }
  function answerField(item){
    const values=options(item),label=l("你的答案","Your answer");
    const input=values.length?
      `<select id="rdAnswer" required><option value="">${l("选择答案","Choose an answer")}</option>${values.map(v=>`<option value="${v}"${draft===v?" selected":""}>${v}</option>`).join("")}</select>`:
      `<input type="text" id="rdAnswer" lang="en" maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false" required value="${safe(draft)}">`;
    const spelling=item.type==="fill"?`<p class="fine">${l("填空按原题答案所列的拼写与分词核对。","Gap fills are checked against the spelling and word boundaries in the source key.")}</p>`:"";
    return `<form id="rdPracticeForm"><label for="rdAnswer">${label}</label>${input}${spelling}<div class="rrActions">
      <button type="submit" class="primary">${l("核对并记录","Check and record")}</button>
      ${action("rdReveal",l("直接看诊断","Show diagnosis"))}</div></form>`;
  }
  function diagnosis(item){
    const result=attempt?(attempt.correct?l("本次答对","Correct this time"):l("本次需重练","Practise this one again")):l("已展开诊断","Diagnosis");
    const saved=attempt&&!attempt.saved?`<p role="status">${l("本次已核对，未能写入设备存储。","Answer checked. This device could not save the attempt.")}</p>`:"";
    const answer=attempt?`<p>${l("本次作答","Your redo")}　<b lang="en">${safe(attempt.value)}</b></p>`:"";
    return `<section id="rdDiagnosis" class="rrAnswer"><h3 id="rdResult" tabindex="-1">${result}</h3>${answer}${saved}
      <p>${l("原测作答","Original answer")}　<span lang="en">${safe(item.original)}</span>　→　${l("原题答案","Answer key")}　<b lang="en">${safe(item.answer)}</b></p>
      <p class="fine">${l("原文定位","Source paragraph")}　${item.paragraph}</p>
      <p>${labelled(item.why)}</p>
      <p><b>${l("同义替换或判断线索","Paraphrase or evidence cue")}</b><br><span lang="en">${safe(item.pair.join(" ↔ "))}</span></p>
      <p><b>${l("固定翻译 · 按意群顺读","Fixed translation · follow the chunks")}</b><br>${labelled(item.meaning)}</p>
      <p><b>${l("时态、语态或数量检查","Tense, voice or number check")}</b><br>${labelled(item.check)}</p>
      ${action("rdRetry",l("遮住答案，再做一次","Hide the answer and retry"),"","outline")}</section>`;
  }
  function progress(){
    const attempted=items.filter(item=>last.has(keyFor(item)));
    const correct=attempted.filter(item=>last.get(keyFor(item)).value==="ok");
    return l("错题重做 ","Redone ")+attempted.length+"/"+items.length+" · "+
      l("最近一次答对 ","Correct on the latest redo ")+correct.length+"/"+items.length;
  }
  function practice(){
    const available=rows(),i=available.indexOf(current),paper=paperFor(current);
    const optionsForKind=[["all",l("全部 11 题","All 11 items")],...Object.entries(types).map(([k,t])=>[k,l(...t.label)])];
    const pick=(id,label,opts,v)=>`<div><label for="${id}">${label}</label>${choices(id,opts,v,label)}</div>`;
    const buttons=[i>0?action("readingReviewQuestion",l("上一题","Previous"),keyFor(available[i-1]),"outline"):"",
      i<available.length-1?action("readingReviewQuestion",l("下一题","Next"),keyFor(available[i+1]),"outline"):""].join("");
    return box(l("遮答案重做","Redo with the answer hidden"),
      `<p>${l("下面的题干和证据均为简短改写。先按意群翻译，再用替换、时间、动作对象或数量作答。","These short prompts and evidence notes are practice adaptations. Read in chunks, then compare wording, time, actor or quantity.")}</p>
      <div class="rrFilters">${pick("rdType",l("题型","Question type"),optionsForKind,filter)}
      ${pick("rdItem",l("错题","Missed item"),available.map(q=>[q.id,name(q)]),current.id)}</div>
      <article id="rdCard" data-item="${current.id}"><h3 lang="en">${safe(paper.title)} · Q${current.id.slice(1)}</h3>
      ${originalLink(paper,originalLabel())}
      <p class="fine">${l("证据卡 · 改写","Evidence card · adapted")}</p><p lang="en">${safe(current.evidence)}</p>
      <p class="prompt" lang="en">${safe(current.prompt)}</p>
      ${revealed?diagnosis(current):answerField(current)}
      <div class="rrActions">${buttons}</div></article><p class="fine">${progress()}</p>`,"","target");
  }
  function page(){return scorePanel()+'<div id="rdPractice">'+practice()+'</div>';}
  function refresh(focus=""){
    const slot=$("#rdPractice");
    if(!slot)return;
    slot.innerHTML=practice();
    if(focus){const target=$(focus);target?.focus({preventScroll:true});}
  }
  function choose(key){
    const item=resolve(key);
    if(!item)return;
    if(filter!=="all"&&filter!==item.type)filter="all";
    select(item);
    const entering=tab!=="reading"||modes.reading!=="review";
    if(modal.open)modal.close();
    if(entering){modes.reading="review";navigate("reading");}else refresh("#rdAnswer");
    updateURL();
  }
  function change(node){
    if(node.id==="rdType"){
      filter=Object.hasOwn(types,node.value)?node.value:"all";
      select(rows().find(q=>q.id===current.id)||rows()[0]);
      updateURL();refresh("#rdType");
    }else if(node.id==="rdItem")choose(keyPrefix+node.value);
    else if(node.id==="rdAnswer")draft=node.value;
  }
  function submit(form){
    if(revealed||form.id!=="rdPracticeForm")return;
    const input=form.querySelector("#rdAnswer");
    const value=input.value.trim();
    if(!value){input.value="";input.reportValidity();return;}
    draft=value;
    const correct=grade(current,value);
    const saved=addStudy("Reading review · "+name(current),[{key:keyFor(current),value:correct?"ok":"again",note:value}]);
    attempt={value,correct,saved};revealed=true;refresh("#rdResult");
  }
  function handle(a,v){
    if(a==="readingReviewQuestion")choose(v);
    if(a==="rdReveal"){revealed=true;refresh("#rdResult");}
    if(a==="rdRetry"){select(current);refresh("#rdAnswer");}
  }
  function entryText(entry){
    const item=resolve(entry.key);
    if(!item)return "";
    return [name(item),entry.note||"",entry.value==="ok"?l("答对","Correct"):l("还要练","Practise again")].filter(Boolean).join(" · ");
  }
  document.addEventListener("submit",e=>{
    if(e.target.id==="rdPracticeForm"){e.preventDefault();submit(e.target);}
  });
  document.addEventListener("input",e=>{if(e.target.id==="rdAnswer")draft=e.target.value;});
  return {open,share,resolve,grade,entryText,handle,change,page};
})();
