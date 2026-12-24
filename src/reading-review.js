"use strict";

const ReadingReview=(()=>{
  const l=localise,reviews=[...readingReviewData].sort((a,b)=>b.day.localeCompare(a.day));
  const causeColors={
    locate:"#315db7",comparison:"#b33f66",form:"#6854b3",
    scope:"#b96230",missing:"#276e85",time:"#5e687e"
  };
  let active=reviews[0],current=active.items[0],filter="all",draft="",revealed=false,attempt=null;
  let causeScope="day",causeFilter="all";
  const paperFor=(item,session=active)=>session.papers[item.id[0]];
  const name=(item,session=active)=>paperFor(item,session).title+" · Q"+(item.number||item.id.slice(1));
  const keyFor=(item,session=active)=>"rd:"+session.day+":"+item.id;
  const byKey=new Map(reviews.flatMap(session=>session.items.map(item=>[keyFor(item,session),{item,session}])));
  const labelled=pair=>safe(l(...pair));
  const pick=(id,label,opts,v)=>`<div><label for="${id}">${label}</label>${choices(id,opts,v,label)}</div>`;
  const normalizeCauseScope=value=>value==="all"||reviews.some(session=>session.day===value)?value:"day";
  const causeDate=()=>causeScope==="day"?active.day:causeScope;
  const causeRows=()=>[...byKey].filter(([,record])=>causeScope==="all"||record.session.day===causeDate());
  function selectCause(value){
    causeFilter=causeRows().some(([,record])=>record.item.cause===value)?value:"all";
  }
  const options=item=>item.type==="match"?["A","B","C","D","E","F","G"]:
    item.type==="judge"?(paperFor(item).judgement==="yesNo"?["YES","NO","NOT GIVEN"]:["TRUE","FALSE","NOT GIVEN"]):[];
  const rows=()=>active.items.filter(item=>filter==="all"||item.type===filter);
  const normal=value=>String(value).trim().replace(/\s+/g," ").toLowerCase();
  const letters=value=>normal(value).split(/[\s,，/]+/).filter(Boolean).sort();
  const grade=(item,value)=>item.type==="multi"?letters(value).join(",")===letters(item.answer).join(","):
    normal(value)===normal(item.answer);
  const duration=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
  const originalLabel=()=>l("鸭圈原文与作答","Original passage and answers on Yaquan");
  function originalLink(paper,label){
    const link=(url,text)=>`<a class="link" href="${safe(url)}" target="_blank" rel="noopener noreferrer">${safe(text)} ↗</a>`;
    const first=link(paper.resultUrl||"https://www.yaquan.site/result?paperId="+encodeURIComponent(paper.paperId),label);
    return first+(paper.alternateResultUrl?link(paper.alternateResultUrl,l("同次作答的另一条分享","Second link to the same attempt")):"");
  }
  function resolve(key){return byKey.get(key)?.item;}
  function select(item){
    current=item;draft="";revealed=false;attempt=null;
  }
  function open(params){
    const day=params.get("day"),requested=params.get("item"),kind=params.get("type");
    active=reviews.find(r=>r.day===day)||(!day&&reviews.find(r=>r.items.some(item=>item.id===requested)))||reviews[0];
    filter=Object.hasOwn(active.types,kind)?kind:"all";
    causeScope=normalizeCauseScope(params.get("causeScope"));
    selectCause(params.get("cause"));
    select(rows().find(item=>item.id===requested)||rows()[0]);
  }
  function share(params){
    params.set("day",active.day);
    if(filter!=="all")params.set("type",filter);else params.delete("type");
    params.set("item",current.id);
    if(causeScope!=="day")params.set("causeScope",causeScope);else params.delete("causeScope");
    if(causeFilter!=="all")params.set("cause",causeFilter);else params.delete("cause");
  }
  function updateURL(anchor=""){
    if(!["http:","https:"].includes(location.protocol))return;
    const url=new URL(location.pathname,location.origin);
    url.search=new URLSearchParams({lang:l("zh","en"),tab:"reading",view:"review"});
    share(url.searchParams);url.hash=anchor;history.replaceState(null,"",url);
  }
  function scorePanel(){
    const {papers,types,items,note,priorities}=active;
    const scores=Object.values(papers),correct=scores.reduce((n,p)=>n+p.correct,0);
    const total=scores.reduce((n,p)=>n+p.total,0),seconds=scores.reduce((n,p)=>n+p.seconds,0);
    const spelling=items.filter(q=>q.spelling).length,possible=correct+spelling;
    const byType=Object.values(types).map(t=>labelled(t.label)+" "+t.correct+"/"+t.total).join("　·　");
    const header=[l("原测","Original attempt"),l("正确","Correct"),l("用时","Time")];
    const trRow=(label,value,time)=>`<tr><th scope="row">${safe(label)}</th><td>${value}</td><td>${time}</td></tr>`;
    const score=correct+"/"+total+" · "+(100*correct/total).toFixed(1)+"%";
    const multi=scores.length>1;
    return box(l("原测成绩","Original results"),
      `<div class="tablewrap"><table class="calScores"><thead><tr>${header.map(c=>"<th scope='col'>"+c+"</th>").join("")}</tr></thead><tbody>
      ${scores.map(p=>trRow(p.title,multi?p.correct+"/"+p.total:score,duration(p.seconds))).join("")}
      ${multi?trRow(l("合计","Total"),score,duration(seconds)):""}</tbody></table></div>
      <div class="resourceLinks">${scores.map(p=>originalLink(p,p.title+" · "+originalLabel())).join("")}</div>
      <p>${byType}</p>${note?`<p class="fine">${labelled(note)}</p>`:""}
      ${priorities?`<h3>${l("本篇复练重点","Practice priorities")}</h3><ul>${priorities.map(p=>"<li>"+labelled(p)+"</li>").join("")}</ul>`:""}
      ${spelling?`<details><summary>${l("订正拼写后的假设得分","Hypothetical score with spelling fixed")}</summary>
      <p>${l("仅订正拼写项，原测可得 ","Correcting the spelling items alone would give ")}${possible}/${total} (${(100*possible/total).toFixed(1)}%)${l("。",".")}</p></details>`:""}`,"","bars");
  }
  function answerField(item){
    const values=item.choices||options(item).map(v=>[v,v]),label=l("你的答案","Your answer");
    const multi=item.type==="multi";
    const selected=multi?new Set(letters(draft)):null;
    const input=multi?`<fieldset id="rdAnswer" class="rrChoices" tabindex="-1">
      <legend>${l("选出两项","Choose two answers")}</legend>
      ${values.map(([v,text])=>`<label lang="en"><input type="checkbox" name="rdChoice" value="${v}"${selected.has(v.toLowerCase())?" checked":""}><span>${v}. ${safe(text)}</span></label>`).join("")}
      <p id="rdChoiceFeedback" class="fine" role="status"></p>
      </fieldset>`:values.length?
      `<select id="rdAnswer" required><option value="">${l("选择答案","Choose an answer")}</option>${values.map(([v,text])=>`<option value="${v}"${draft===v?" selected":""}>${safe(v===text?v:v+". "+text)}</option>`).join("")}</select>`:
      `<input type="text" id="rdAnswer" lang="en" maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false" required value="${safe(draft)}">`;
    const spelling=item.type==="fill"?`<p class="fine">${l("填空按原题答案所列的拼写与分词核对。","Gap fills are checked against the spelling and word boundaries in the source key.")}</p>`:"";
    return `<form id="rdPracticeForm">${multi?"":`<label for="rdAnswer">${label}</label>`}${input}${spelling}<div class="rrActions">
      <button type="submit" class="primary">${l("核对并记录","Check and record")}</button>
      ${action("rdReveal",l("直接看诊断","Show diagnosis"))}</div></form>`;
  }
  function diagnosis(item){
    const result=attempt?(attempt.correct?l("本次答对","Correct this time"):l("本次需重练","Practise this one again")):l("已展开诊断","Diagnosis");
    const saved=attempt&&!attempt.saved?`<p role="status">${l("本次已核对，未能写入设备存储。","Answer checked. This device could not save the attempt.")}</p>`:"";
    const answer=attempt?`<p>${l("本次作答","Your redo")}　<b lang="en">${safe(attempt.value)}</b></p>`:"";
    return `<section id="rdDiagnosis" class="rrAnswer"><h3 id="rdResult" tabindex="-1">${result}</h3>${answer}${saved}
      <p>${l("原测作答","Original answer")}　<span lang="en">${safe(item.original)}</span>　→　${l("原题答案","Answer key")}　<b lang="en">${safe(item.answer)}</b></p>
      <p class="fine">${l("原文定位","Source paragraph")}　${safe(item.paragraph)}</p>
      <p>${labelled(item.why)}</p>
      <p><b>${l("同义替换或判断线索","Paraphrase or evidence cue")}</b><br><span lang="en">${safe(item.pair.join(" ↔ "))}</span></p>
      <p><b>${l("固定翻译 · 按意群顺读","Fixed translation · follow the chunks")}</b><br>${labelled(item.meaning)}</p>
      <p><b>${l("时态、语态或数量检查","Tense, voice or number check")}</b><br>${labelled(item.check)}</p>
      ${action("rdRetry",l("遮住答案，再做一次","Hide the answer and retry"),"","outline")}</section>`;
  }
  function progress(){
    const {items}=active;
    const attempted=items.filter(item=>last.has(keyFor(item)));
    const correct=attempted.filter(item=>last.get(keyFor(item)).value==="ok");
    return l("错题重做 ","Redone ")+attempted.length+"/"+items.length+" · "+
      l("最近一次答对 ","Correct on the latest redo ")+correct.length+"/"+items.length;
  }
  function practice(){
    const available=rows(),i=available.indexOf(current),paper=paperFor(current);
    const total=active.items.length;
    const optionsForKind=[["all",l("全部 "+total+" 题","All "+total+" items")],...Object.entries(active.types).map(([k,t])=>[k,l(...t.label)])];
    const buttons=[i>0?action("readingReviewQuestion",l("上一题","Previous"),keyFor(available[i-1]),"outline"):"",
      i<available.length-1?action("readingReviewQuestion",l("下一题","Next"),keyFor(available[i+1]),"outline"):""].join("");
    return box(l("遮答案重做","Redo with the answer hidden"),
      `<p>${l("下面的题干、选项和证据均为简短改写。先按意群翻译，再用替换、时间、动作对象或数量作答。","These short questions, options and evidence notes are practice adaptations. Read in chunks, then compare wording, time, actor or quantity.")}</p>
      <div class="rrFilters">${pick("rdType",l("题型","Question type"),optionsForKind,filter)}
      ${pick("rdItem",l("错题","Missed item"),available.map(q=>[q.id,name(q)]),current.id)}</div>
      <article id="rdCard" data-item="${current.id}"><h3 id="rdQuestionTitle" tabindex="-1" lang="en">${safe(name(current))}</h3>
      <div class="resourceLinks">${originalLink(paper,originalLabel())}</div>
      <p class="fine">${l("证据卡 · 改写","Evidence card · adapted")}</p><p lang="en">${safe(current.evidence)}</p>
      <p class="prompt" lang="en">${safe(current.prompt)}</p>
      ${revealed?diagnosis(current):answerField(current)}
      <div class="rrActions">${buttons}</div></article><p class="fine">${progress()}</p>`,"","target");
  }
  function pieSector(start,end,total){
    if(end-start===total)return "none";
    // The wrapper supplies the circle. Keep polygon edges outside it between radial boundaries.
    const steps=Math.ceil(12*(end-start)/total),points=["50% 50%"];
    for(let step=0;step<=steps;step++){
      const turn=(start+(end-start)*step/steps)/total-.25;
      const angle=turn*2*Math.PI;
      points.push((50+80*Math.cos(angle)).toFixed(4)+"% "+(50+80*Math.sin(angle)).toFixed(4)+"%");
    }
    return "polygon("+points.join(",")+")";
  }
  function causeChart(breakdown,total){
    if(!total)return "";
    const questionCount=count=>l(count+" 道",count+(count===1?" question":" questions"));
    let offset=0;
    const wedges=breakdown.map(({kind,label,count,percent})=>{
      const boundary=pieSector(offset,offset+count,total);
      offset+=count;
      const separator=l("，",", ");
      const name=[label,questionCount(count),percent].join(separator);
      return `<button type="button" class="rrCauseSlice" id="rdCauseSlice-${kind}"
        data-a="rdCauseSlice" data-val="${kind}" aria-label="${safe(name)}" title="${safe(name)}"
        aria-pressed="${causeFilter===kind}" style="--cause-color:${causeColors[kind]};--wedge:${boundary}"></button>`;
    });
    const legend=breakdown.map(({kind,label,count,percent})=>`<button type="button" class="rrCauseLegendItem"
      id="rdCauseLegend-${kind}" data-a="rdCauseLegend" data-val="${kind}" aria-pressed="${causeFilter===kind}">
      <span class="rrCauseSwatch" aria-hidden="true" style="--cause-color:${causeColors[kind]}"></span>
      <span>${safe(label)}</span><span class="rrCauseShare">${questionCount(count)} · <strong>${percent}</strong></span></button>`);
    return `<figure class="rrCauseBreakdown" aria-labelledby="rdCauseChartTitle">
      <figcaption id="rdCauseChartTitle">${l("错因占比","Share of errors by cause")} · ${questionCount(total)}</figcaption>
      <div class="rrCauseChart"><div class="rrCausePie" data-filtered="${causeFilter!=="all"}">${wedges.join("")}</div>
        <div class="rrCauseLegend">${legend.join("")}</div></div></figure>`;
  }
  function causeTable(){
    const entries=causeRows(),counts=new Map();
    for(const [, {item}] of entries)counts.set(item.cause,(counts.get(item.cause)||0)+1);
    const breakdown=[...counts].sort(([,a],[,b])=>b-a).map(([kind,count])=>({
      kind,count,label:l(...readingErrorCauses[kind]),percent:(100*count/entries.length).toFixed(1)+"%"
    }));
    const opts=[["all",l("全部错因","All causes")+" ("+entries.length+")"],
      ...breakdown.map(({kind,label,count})=>[kind,label+" ("+count+")"])];
    const dates=[["all",l("全部日期","All dates")],...reviews.map(session=>[session.day,session.day])];
    const shown=entries.filter(([, {item}])=>causeFilter==="all"||item.cause===causeFilter);
    const rows=shown.map(([key,{item,session}])=>`<tr data-reading-cause="${item.cause}">
      <th scope="row">${action("rdCauseQuestion",safe(name(item,session)),key)}
      ${causeScope==="all"?`<time datetime="${session.day}">${session.day}</time>`:""}</th>
      <td>${labelled(readingErrorCauses[item.cause])}</td><td>${labelled(item.cue)}</td></tr>`);
    const headers=[l("题目","Question"),l("主要错因","Main cause"),l("复练时检查","What to check")];
    return box(l("错因与题目","Causes and questions"),
      `<div class="rrFilters">${pick("rdCauseScope",l("统计日期","Chart date"),dates,causeDate())}
      ${pick("rdCause",l("错因","Error cause"),opts,causeFilter)}</div>
      ${causeChart(breakdown,entries.length)}
      <p class="fine" role="status">${l("显示 "+shown.length+" / "+entries.length+" 道错题","Showing "+shown.length+" of "+entries.length+" missed questions")}</p>
      <div class="tablewrap"><table class="rrCauseTable"><thead><tr>${headers.map(header=>`<th scope="col">${header}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("")}</tbody></table></div>`,"","bars");
  }
  function caption(){return active.day+" · "+Object.values(active.papers).map(p=>p.title).join(" · ");}
  function page(){
    const label=l("复盘日期","Review date");
    return `<div class="rrFilters">${pick("rdDay",label,reviews.map(session=>[session.day,session.day]),active.day)}
      <div class="rrActions"><a class="link" href="#rdCauses">${l("查错因表","View causes and questions")}</a></div></div>`+
      scorePanel()+'<div id="rdPractice">'+practice()+'</div><div id="rdCauses">'+causeTable()+'</div>';
  }
  function refresh(focus=""){
    const slot=$("#rdPractice");
    if(!slot)return;
    slot.innerHTML=practice();
    if(focus){const target=$(focus);target?.focus({preventScroll:true});}
  }
  function choose(key,fromTable=false){
    const record=byKey.get(key);
    if(!record)return;
    const {item,session}=record,changedDate=active!==session;
    active=session;
    if(changedDate)selectCause(causeFilter);
    if(changedDate||filter!=="all"&&filter!==item.type)filter="all";
    select(item);
    const entering=tab!=="reading"||modes.reading!=="review";
    if(modal.open)modal.close();
    if(entering||changedDate){modes.reading="review";navigate("reading");}else refresh(fromTable?"":"#rdAnswer");
    updateURL();
    if(fromTable){
      $("#rdQuestionTitle")?.focus({preventScroll:true});
      $("#rdCard")?.scrollIntoView({block:"start"});
    }
  }
  function refreshCauses(focus){
    $("#rdCauses").innerHTML=causeTable();
    $("#"+focus)?.focus({preventScroll:true});
    updateURL("rdCauses");
  }
  function change(node){
    if(node.id==="rdDay"){
      open(new URLSearchParams({day:node.value,causeScope,cause:causeFilter}));
      navigate("reading");updateURL();
    }else if(node.id==="rdCauseScope"||node.id==="rdCause"){
      if(node.id==="rdCauseScope")causeScope=node.value===active.day?"day":normalizeCauseScope(node.value);
      selectCause(node.id==="rdCause"?node.value:causeFilter);
      refreshCauses(node.id);
    }else if(node.id==="rdType"){
      filter=Object.hasOwn(active.types,node.value)?node.value:"all";
      select(rows().find(q=>q.id===current.id)||rows()[0]);
      updateURL();refresh("#rdType");
    }else if(node.id==="rdItem")choose("rd:"+active.day+":"+node.value);
    else if(node.id==="rdAnswer")draft=node.value;
  }
  const checkedChoices=form=>[...form.querySelectorAll('[name="rdChoice"]:checked')].map(input=>input.value);
  function submit(form){
    if(revealed||form.id!=="rdPracticeForm")return;
    const input=form.querySelector("#rdAnswer");
    let value;
    if(current.type==="multi"){
      const selected=checkedChoices(form);
      if(selected.length!==2){
        form.querySelector("#rdChoiceFeedback").textContent=l("请选两项后提交。","Select two answers before submitting.");
        return;
      }
      value=selected.join(", ");
    }else{
      value=input.value.trim();
      if(!value){input.value="";input.reportValidity();return;}
    }
    draft=value;
    const correct=grade(current,value);
    const saved=addStudy("Reading review · "+name(current),[{key:keyFor(current),value:correct?"ok":"again",note:value}]);
    attempt={value,correct,saved};revealed=true;refresh("#rdResult");
  }
  function handle(a,v){
    if(a==="readingReviewQuestion")choose(v);
    if(a==="rdCauseQuestion")choose(v,true);
    if(a==="rdCauseSlice"||a==="rdCauseLegend"){
      selectCause(causeFilter===v?"all":v);
      refreshCauses(a+"-"+v);
    }
    if(a==="rdReveal"){revealed=true;refresh("#rdResult");}
    if(a==="rdRetry"){select(current);refresh("#rdAnswer");}
  }
  function entryText(entry){
    const record=byKey.get(entry.key);
    if(!record)return "";
    return [name(record.item,record.session),entry.note||"",entry.value==="ok"?l("答对","Correct"):l("还要练","Practise again")].filter(Boolean).join(" · ");
  }
  document.addEventListener("submit",e=>{
    if(e.target.id==="rdPracticeForm"){e.preventDefault();submit(e.target);}
  });
  document.addEventListener("input",e=>{
    const input=e.target;
    if(input.id==="rdAnswer")draft=input.value;
    if(input.name==="rdChoice"&&input.form?.id==="rdPracticeForm"){
      draft=checkedChoices(input.form).join(", ");
      input.form.querySelector("#rdChoiceFeedback").textContent="";
    }
  });
  return {open,share,resolve,grade,entryText,handle,change,page,caption};
})();
