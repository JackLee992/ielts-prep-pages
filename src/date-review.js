"use strict";

const DateReview = (() => {
  const pack = calendarData.tracks.find(p => p.id==="calendardates");
  const l = localise;
  const history = calendarData.datePasses.map(({id,date,label,answers}) => ({
    id,date,label,entries:pack.items.map((item,i)=>({key:"e:"+item.n,value:answers[i],note:""}))
  }));
  const itemFor = entry => pack.items[Number(entry.key.slice(2))-1];
  const mark = entry => CalendarPractice.dateScore(itemFor(entry),entry.value);
  const issues = {
    blank:["整题空缺","Blank"],monthWrong:["月份不同","Wrong month"],monthSpelling:["月份拼写","Month spelling"],
    monthMissing:["缺月份","Month missing"],dayWrong:["日数不同","Wrong day"],dayMissing:["缺日","Day missing"],
    suffix:["序数后缀","Ordinal ending"],yearWrong:["年份不同或残缺","Wrong or incomplete year"],
    yearMissing:["缺年","Year missing"],yearExtra:["多写年份","Extra year"],format:["日期写法","Date format"]
  };
  function tally(entries) {
    const result={present:0,month:0,day:0,monthDay:0,year:0,yearTotal:0,complete:0,withYear:0,withoutYear:0,suffixOnly:0};
    for(const entry of entries){
      const item=itemFor(entry), score=mark(entry);
      for(const field of ["present","month","day","monthDay","year","complete","suffixOnly"])result[field]+=Number(score[field]);
      if(item.y)result.yearTotal++;
      if(score.complete)result[item.y?"withYear":"withoutYear"]++;
    }
    return result;
  }
  function targets() {
    const lastPass=history.at(-1), previous=history.at(-2);
    const flagged=new Set(calendarData.datePasses.flatMap(pass=>pass.marked).map(CalendarPractice.monthNumber));
    const result={suffix:[],blank:[],months:[],yearDay:[]};
    for(const [i,entry] of lastPass.entries.entries()){
      const score=mark(entry),item=itemFor(entry);
      if(score.suffixOnly)result.suffix.push(entry.key);
      if(!score.present && previous && !mark(previous.entries[i]).present)result.blank.push(entry.key);
      if(!score.complete && flagged.has(item.m))result.months.push(entry.key);
      if(score.year && !score.day)result.yearDay.push(entry.key);
    }
    return result;
  }
  function summary(record) {
    if(!record.entries.length || !record.entries.every(entry=>entry.key.startsWith("e:")))return "";
    const s=tally(record.entries);
    const labels=[l("月份","Month")+" "+s.month+"/"+record.entries.length,l("日数","Day")+" "+s.day+"/"+record.entries.length];
    if(s.yearTotal)labels.push(l("年份","Year")+" "+s.year+"/"+s.yearTotal);
    return `<p class="fine">${labels.join(" · ")}</p>`;
  }
  function scoreTable() {
    const stats=history.map(pass=>tally(pass.entries));
    const total=pack.items.length, years=pack.items.filter(item=>item.y).length;
    const metrics=[
      [l("有作答","Attempted"),"present",total],[l("月份拼写正确","Month correct"),"month",total],
      [l("日数正确","Day number correct"),"day",total],[l("年份正确","Year correct"),"year",years],
      [l("只读月日 · 整题","Month and day only · full score"),"withoutYear",total-years],
      [l("带年份 · 整题","With a year · full score"),"withYear",years],
      [l("完整日期","Complete date"),"complete",total]
    ];
    const header=history.map((pass,i)=>`<th scope="col">${action("session",l("第 "+(i+1)+" 遍","Pass "+(i+1)),pass.id)}</th>`).join("");
    const rows=metrics.map(([label,key,base])=>`<tr><th scope="row">${label}</th>${stats.map(s=>`<td>${s[key]}/${base}</td>`).join("")}</tr>`);
    return `<table class="calScores dateScores"><thead><tr><th scope="col">${l("指标","Measure")}</th>${header}</tr></thead><tbody>${rows.join("")}</tbody></table>`;
  }
  function drills(){
    const groups=targets();
    const setup=[
      ["suffix","日期听写 · 序数后缀",l("只错后缀","Ordinal endings")],
      ["yearDay","日期听写 · 年份与日数",l("年份对，补日数","Right year, review the day")],
      ["months","日期听写 · 自标月份",l("自标月份中的错题","Misses from marked months")],
      ["blank","日期听写 · 两遍空题",l("两遍都空的题","Blanks on both passes")]
    ];
    return setup.filter(([key])=>groups[key].length).map(([key,name,label],i)=>
      offer(name,groups[key],label+" · "+groups[key].length,i?"outline":"primary",groups[key].length,true)).join("");
  }
  function comparison(){
    const notes=calendarData.dateAlignmentNotes.map(pair=>`<li>${safe(l(...pair))}</li>`).join("");
    const rows=pack.items.map((item,i)=>{
      const responses=history.map((pass,index)=>{
        const entry=pass.entries[i], score=mark(entry);
        let status=score.complete?"✓":score.issues.map(code=>l(...issues[code])).join(l("、",", "));
        if(calendarData.datePasses[index].provisional.includes(item.n))status+=l(" · 暂对本题"," · provisional alignment");
        return `<span class="calAttempt">${l("第 "+(index+1)+" 遍","Pass "+(index+1))}　${safe(entry.value||l("未写","Blank"))}　<strong>${safe(status)}</strong></span>`;
      }).join("");
      return `<li><div><b>${item.n}. ${safe(item.a)}</b>${responses}</div>${action("hear",icon("play",16)+shortTime(item.start),pack.id+":"+i,"outline")}</li>`;
    }).join("");
    return `<details class="dateNotes"><summary>${l("分题说明与不确定处","Alignment notes")}</summary><ul>${notes}</ul></details>
      <details><summary>${l("50 题原答、订正与点听","Compare and replay all 50 items")}</summary><ol class="calList dateRows">${rows}</ol></details>`;
  }
  function page(){
    const months=calendarData.datePasses.map((pass,i)=>`<p>${l("第 "+(i+1)+" 遍","Pass "+(i+1))}　<b>${pass.marked.map(safe).join(" · ")}</b></p>`).join("");
    const yearDay=targets().yearDay.length;
    const overview=l("第二遍有 "+yearDay+" 题写对年份，但日数有误或空缺。第 26 题写了 20th June 2021，原声是 21 June 2021。",
      "On pass 2, "+yearDay+" answers had the right year and a missing or different day. Item 26 was written as 20th June 2021. The recording says 21 June 2021.");
    const rules=l("月份接受标准缩写，日数可以只写数字。第一遍的 Feb 28th 和 1999 按相邻两题核对。若原意是一题，第一遍完整分为 18/50。",
      "Month abbreviations and day numbers without suffixes count. Pass 1 splits Feb 28th and 1999 across two items. If they were one answer, the pass 1 full score is 18/50.");
    const help=l("1rt May 可直接写 1 May，带后缀写 1st May。第 39 题的 Feburary 写作 February 或 Feb。两遍都标记了 February。",
      "Write 1 May or 1st May for 1rt May. In item 39, use February or Feb for Feburary. February was marked on both passes.");
    return box(l("12 月 21 日 · 两遍日期听写","21 December · Two date dictations"),
      scoreTable()+`<p>${overview}</p><p class="fine">${rules}</p>`+comparison(),"","bars")+
      box(l("自标月份与专项复听","Marked months and practice"),months+`<p class="fine">${help}</p><div class="townAct">${drills()}</div>`,"","phones");
  }
  function homeLink(){
    const pending=pack.items.filter(item=>!passed(last.get("e:"+item.n))).length;
    return l("日期听写 · 待练 "+pending+" 题","Date dictation · "+pending+" to review");
  }
  return {history,tally,targets,summary,page,homeLink};
})();
