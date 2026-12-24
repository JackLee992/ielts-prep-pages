"use strict";

const YaquanHistory=(()=>{
  const l=localise;
  const subjectLabels={
    listening:["听力","Listening"],reading:["阅读","Reading"],writing:["写作","Writing"],
    speaking:["口语","Speaking"],mock:["模考","Mock test"]
  };
  const subjects=Object.keys(subjectLabels);
  const tracks=new Map(shadowLibrary.additionalTracks.map(track=>[track.id,track]));
  const records=yaquanHistoryData.map(record=>{
    const track=tracks.get(record.track);
    const session=record.review&&readingReviewData.find(day=>day.day===record.date);
    const review=session?.papers[record.review];
    const reading=review?session.items.filter(item=>item.id.startsWith(record.review)):[];
    return {
      ...record, track, reading,
      paper:record.paper||review?.paperId,
      title:record.title||track?.title||[review?.title,review?.title],
      resultUrl:record.resultUrl||review?.resultUrl,
      alternateResultUrl:review?.alternateResultUrl,
      score:record.score||track?.score||review,
      duration:record.duration||track?.duration||review?.seconds,
      errors:record.errors||track?.errors||[]
    };
  }).sort((a,b)=>(b.date||"").localeCompare(a.date||""));
  const dates=[...new Set(records.map(r=>r.date).filter(Boolean))];
  let subject="all",date="all",query="";

  function url(options={}){
    return "?"+new URLSearchParams({lang:l("zh","en"),...options});
  }
  function link(value=l("鸭圈练习档案","Yaquan practice archive"),options={}){
    return `<a class="link" href="${safe(url({tab:"history",view:"yaquan",...options}))}">${safe(value)}</a>`;
  }
  function open(params){
    const kind=params.get("subject"),day=params.get("date");
    subject=subjects.includes(kind)?kind:"all";
    date=dates.includes(day)||day==="unknown"?day:"all";
    query=(params.get("q")||"").slice(0,100);
  }
  function share(params){
    if(subject!=="all")params.set("subject",subject);
    if(date!=="all")params.set("date",date);
    if(query.trim())params.set("q",query.trim());
  }
  function originalLink(item){
    const id=encodeURIComponent(item.paper);
    const route=item.subject==="listening"
      ?"listening-result?paperId="+id+"&isDiagnosing=true&useStream=true"
      :"result?paperId="+id;
    const label=item.subject==="listening"?l("鸭圈原音与作答","Audio and answers on Yaquan"):l("鸭圈原文与作答","Passage and answers on Yaquan");
    const link=(href,title)=>`<a class="link" href="${safe(href)}" target="_blank" rel="noopener noreferrer">${safe(title)} ↗</a>`;
    const source=link(item.resultUrl||"https://www.yaquan.site/"+route,label);
    return source+(item.alternateResultUrl?link(item.alternateResultUrl,l("同次作答的另一条分享","Second link to the same attempt")):"");
  }
  function listeningLink(track,clip,label){
    const href=url({tab:"shadow",view:"practice",track:track.id,...(clip?{clip}:{check:"keywords"})});
    return `<a class="link" href="${safe(href)}">${safe(label)}</a>`;
  }
  function scoreText(score){
    if(Number.isInteger(score?.correct)&&score.total>0)return score.correct+"/"+score.total;
    if(Number.isFinite(score?.percent))return score.percent+"%";
    return l("成绩待核对","Score not verified");
  }
  function errorRows(item){
    return item.errors.map(error=>{
      const clip=item.track?.clips[error.clip-1];
      const tip=error.tip||clip?.tip;
      return `<li><b>Q${safe(error.question)}</b>${error.tag?" · "+safe(l(...error.tag)):""}　
        <span lang="en">${safe(error.given||l("未填写","Blank"))}</span> → <b lang="en">${safe(error.answer)}</b>
        ${tip?`<p class="fine">${safe(l(...tip))}</p>`:""}
        ${clip?listeningLink(item.track,error.clip,l("复听这题","Replay this question")):""}</li>`;
    }).join("");
  }
  function card(item){
    const name=l(...item.title),kind=l(...subjectLabels[item.subject]);
    const seconds=item.duration==null?"":Math.floor(item.duration/60)+":"+String(Math.floor(item.duration%60)).padStart(2,"0");
    const notes=errorRows(item);
    const internal=item.track
      ? listeningLink(item.track,0,l("站内完整点听","Full listening practice"))
      : item.reading.length
        ? `<a class="link" href="${safe(url({tab:"reading",view:"review",day:item.date,item:item.reading[0].id}))}">${l("站内错题复练","Redo missed questions")}</a>`
        : "";
    const facts=[kind,item.pass?l("第 "+item.pass+" 遍","Attempt "+item.pass):"",
      scoreText(item.score),seconds?(item.subject==="reading"?l("用时 ","Time "):l("原音 ","Audio "))+seconds:""];
    return `<article class="panel module yaquanCard" data-paper="${safe(item.paper)}">
      <h3 lang="${name===item.title[1]?"en":"zh"}">${safe(name)}</h3>
      <p class="fine">${safe(facts.filter(Boolean).join(" · "))}</p>
      <div class="rowTools">${internal}${originalLink(item)}</div>
      ${notes?`<details><summary>${l("已核对的错题","Reviewed errors")} · ${item.errors.length}</summary><ul>${notes}</ul></details>`:""}
      ${item.reading.length?`<p class="fine">${l("错题","Missed questions")} ${item.reading.map(q=>q.number||q.id.slice(1)).join("、")}</p>`:""}
      </article>`;
  }
  function matching(){
    const search=query.trim().toLowerCase();
    return records.filter(record=>(subject==="all"||record.subject===subject)&&
      (date==="all"||date==="unknown"&&!record.date||record.date===date)&&
      (!search||[...record.title,record.paper,...record.errors.flatMap(e=>[e.given,e.answer]),
        ...record.reading.flatMap(item=>[item.original,item.answer])].join(" ").toLowerCase().includes(search)));
  }
  function results(){
    const matches=matching();
    if(!matches.length)return `<p class="panel module">${l("这个筛选下没有练习记录。","No practice records match these filters.")}</p>`;
    const days=new Map();
    for(const item of matches){
      const day=item.date||"";
      if(!days.has(day))days.set(day,[]);
      days.get(day).push(item);
    }
    return [...days].map(([day,items])=>`<section class="yaquanDay"><h2>${day?safe(day):l("日期待核对","Dates to verify")}</h2>
      <div class="subjectGrid">${items.map(card).join("")}</div></section>`).join("");
  }
  function page(){
    const menu=`<a class="link" href="${safe(url({tab:"history",view:"all"}))}">${l("本站练习记录","Local practice log")}</a>`;
    const optionRows=[["all",l("全部科目","All subjects")],...subjects.filter(k=>records.some(r=>r.subject===k)).map(k=>[k,l(...subjectLabels[k])])];
    return intro(l("鸭圈练习档案","Yaquan practice archive"),
      l("按日期或篇名查找已核对的练习。","Find confirmed practice by date or title."),menu)+
      `<section class="panel module"><div class="filters">
        <input type="search" id="yaquanSearch" aria-label="${l("搜索篇名或错词","Search titles or missed words")}" placeholder="${l("搜索篇名或错词","Search titles or missed words")}" value="${safe(query)}" maxlength="100">
        ${choices("yaquanSubject",optionRows,subject,l("科目","Subject"))}
        ${choices("yaquanDate",[["all",l("全部日期","All dates")],...dates.map(day=>[day,day]),["unknown",l("日期待核对","Dates to verify")]],date,l("日期","Date"))}</div>
        <p id="yaquanCount" class="fine" aria-live="polite">${count()}</p></section>
        <div id="yaquanResults">${results()}</div>`;
  }
  function count(){
    return l("显示 ","Showing ")+matching().length+" / "+records.length+l(" 条记录"," records");
  }
  function mount(root){
    const update=()=>{
      subject=root.querySelector("#yaquanSubject").value;
      date=root.querySelector("#yaquanDate").value;
      query=root.querySelector("#yaquanSearch").value;
      root.querySelector("#yaquanCount").textContent=count();
      root.querySelector("#yaquanResults").innerHTML=results();
      if(/^https?:$/.test(location.protocol)){
        const params=new URLSearchParams({lang:l("zh","en"),tab:"history",view:"yaquan"});
        share(params);history.replaceState(null,"","?"+params);
      }
    };
    root.querySelector("#yaquanSearch").oninput=update;
    root.querySelector("#yaquanSubject").onchange=update;
    root.querySelector("#yaquanDate").onchange=update;
  }
  return {link,open,page,mount,share};
})();
