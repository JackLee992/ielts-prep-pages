"use strict";

const CalendarPractice = (() => {
  const [time, dates] = calendarData.tracks;
  const l = localise;
  const packs = {i: time, e: dates};
  const kindFor = pack => pack === time ? "i" : "e";
  const keyFor = (pack, item) => kindFor(pack) + ":" + item.n;
  const draft = {clocktime: "", calendardates: ""};
  const history = calendarData.timePasses.map((pass,index) => ({
    ...pass, passNumber:index+1,
    entries: time.items.map(item => ({key: keyFor(time,item), value: item.original[index], note: ""}))
  }));
  const reviewDays = [...new Set(history.map(r=>r.date))].sort().reverse();
  let reviewDay = reviewDays[0];
  function selectDay(day) {
    reviewDay = reviewDays.includes(day) ? day : reviewDays[0];
  }
  const monthNames = "January February March April May June July August September October November December".toLowerCase().split(" ");
  const ordinals = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth twenty-first twenty-second twenty-third twenty-fourth twenty-fifth twenty-sixth twenty-seventh twenty-eighth twenty-ninth thirtieth thirty-first".split(" ");
  const suffixFor = day => [11,12,13].includes(day % 100) ? "th" : ({1:"st",2:"nd",3:"rd"}[day % 10] || "th");
  function dateMatches(item, value) {
    const input = value.trim().toLowerCase().replace(/[.,]/g," ").replace(/\s+/g," ").trim();
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
    if (iso) return item.y === +iso[1] && item.m === +iso[2] && item.d === +iso[3];
    const month = monthNames[item.m-1], abbr = month.slice(0,3);
    const suffix = suffixFor(item.d);
    const writtenDay = item.d < 10 ? "0?" + item.d : String(item.d);
    const day = "(?:"+writtenDay+"(?:"+suffix+")?|"+ordinals[item.d-1].replace("-","[- ]")+")";
    const name = "(?:"+[month,abbr,...(item.m===9?["sept"]:[])].join("|")+")";
    const year = item.y ? " "+item.y : "";
    return new RegExp("^(?:(?:the )?"+day+"(?: of)? "+name+"|"+name+" (?:the )?"+day+")"+year+"$").test(input);
  }
  const monthNumbers = new Map();
  monthNames.forEach((name,i) => {
    monthNumbers.set(name,i+1);
    monthNumbers.set(name.slice(0,3),i+1);
  });
  monthNumbers.set("sept",9);
  const observedMisspellings = new Set(["orgust","ogas","spect","januray","feburary"]);
  function dateScore(item,value) {
    const text = value.toLowerCase().replace(/[.,]/g," ").replace(/\s+/g," ").trim();
    const present = Boolean(text && !/^[-—]+$/.test(text));
    const withYear = Boolean(item.y);
    const complete = dateMatches(item,value);
    if (complete) {
      return {present,month:true,day:true,monthDay:true,year:withYear,complete,suffixOnly:false,issues:[]};
    }
    const issues = [];
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    const words = text.split(" ");
    const monthWord = words.find(word => monthNumbers.has(word));
    const dayWord = words.find(word => /^\d{1,2}[a-z]*$/.test(word));
    const dayMatch = /^(\d+)([a-z]*)$/.exec(dayWord || "");
    const yearWord = iso ? iso[1] : words.find(word => /^\d{3,4}$/.test(word));
    const writtenMonth = iso ? Number(iso[2]) : monthNumbers.get(monthWord);
    const ordinal = words.filter(word=>!monthNumbers.has(word) && !observedMisspellings.has(word) &&
      !["the","of"].includes(word) && word!==yearWord).join("-").replace(/-+/g,"-");
    const writtenDay = iso ? Number(iso[3]) : dayMatch ? Number(dayMatch[1]) : ordinals.indexOf(ordinal)+1;
    const month = writtenMonth === item.m;
    const day = writtenDay === item.d;
    const year = withYear && yearWord === String(item.y);
    const invalidSuffix = Boolean(dayMatch?.[2] && dayMatch[2]!==suffixFor(writtenDay));
    const suffixOnly = invalidSuffix && dateMatches(item,text.replace(dayWord,dayMatch[1]));
    if (!present) issues.push("blank");
    else {
      if (!month) issues.push(writtenMonth?"monthWrong":words.some(word=>observedMisspellings.has(word))?"monthSpelling":"monthMissing");
      if (!day) issues.push(writtenDay?"dayWrong":"dayMissing");
      if (invalidSuffix) issues.push("suffix");
      if (withYear && !year) issues.push(yearWord?"yearWrong":"yearMissing");
      if (!withYear && yearWord) issues.push("yearExtra");
      if (!issues.length) issues.push("format");
    }
    return {present,month,day,monthDay:month&&day,year,complete,suffixOnly,issues};
  }
  function extractClock(text) {
    const match = /^(\d{1,2})(?:[:.,](\d{2}))?\s*(.*)$/.exec(text);
    if (!match) return null;
    const suffix = match[3].replace(/\./g,"").trim();
    const period = ({"am":"am","morning":"am","in the morning":"am","pm":"pm","evening":"pm","in the evening":"pm","in the afternoon":"pm"})[suffix] || suffix;
    return {hour:+match[1],minute:+(match[2]||0),period};
  }
  function timeScore(item, value) {
    const text = value.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g," ").replace(/[,;]$/,"").trim();
    const present = Boolean(text && !/^[-—]+$/.test(text));
    let number = false, complete = false;
    if (present && item.n <= 18) {
      const expected = extractClock(item.a), found = extractClock(text);
      if (found) {
        const hour24 = expected.hour % 12 + (["pm","every night"].includes(expected.period) ? 12 : 0);
        const in24h = (["am","pm","every night"].includes(expected.period)) &&
          (found.hour > 12 || found.hour === 0) && found.hour === hour24;
        number = expected.minute === found.minute && (found.hour === expected.hour || in24h);
        complete = number && (found.period === expected.period || (in24h && !found.period && expected.period!=="every night"));
      }
    } else if (present) {
      const expected = /^(\d+|a) (\w+)$/.exec(item.a);
      const small = ["zero","one","two","three","four","five","six","seven","eight","nine","ten"];
      const words = {"a":1,"an":1,"thirteen":13,"fifteen":15,"twenty":20,"thirty":30,"forty":40,"forty-five":45,"fifty-eight":58};
      small.forEach((s,i)=>{words[s]=i;});
      const input = text.replace(/^forty five\b/,"forty-five").replace(/^fifty eight\b/,"fifty-eight");
      const found = /^(\d+|[a-z-]+)\s*([a-z.]*)$/.exec(input);
      if (found) {
        const value = /^[0-9]+$/.test(found[1]) ? +found[1] : words[found[1]];
        number = value === (expected[1] === "a" ? 1 : +expected[1]);
        const unit = found[2].replace(/\.$/,"");
        const aliases = {min:"minute",mins:"minutes",hr:"hour",hrs:"hours",wk:"week",wks:"weeks",yr:"year",yrs:"years",mo:"month",mos:"months"};
        complete = number && (aliases[unit] || unit) === expected[2];
      }
    }
    return {present,number,complete};
  }
  const prompt = (kind,id) => packs[kind]?.items[+id-1];
  const accepted = (item,value) => item.calendar === "date" ? dateMatches(item,value) : timeScore(item,value).complete;
  const desc = pack => pack===dates ?
    l("英音男声，每个日期读一遍。写出日、英文月份，以及听到的年份。","Each date plays once in a British male voice. Write the day, the month in English and any year you hear.") :
    l("原声共 18 个时刻和 19 个时长。听到时段、频率或单位时，把它们一起写下。","Listen to 18 clock times and 19 durations. Include any time of day, frequency or unit you hear.");
  const instructions = kind => kind==="e" ? l("写出日期，月份可写全称或英文缩写。","Write the date with the month name or its abbreviation.") :
    l("写下时间，以及读出的时段、频率或单位。","Write the time and any time of day, frequency or unit you hear.");
  function timeTally(entries) {
    const totals = {present:0,number:0,complete:0};
    for (const entry of entries) {
      const part = timeScore(prompt("i",entry.key.slice(2)),entry.value);
      for (const measure of Object.keys(totals)) totals[measure] += Number(part[measure]);
    }
    return totals;
  }
  function recentTargets(records = history) {
    const recent = records.slice(-2);
    const blanks = [], incomplete = [];
    if (recent.length === 2) {
      for (const [index,item] of time.items.entries()) {
        const scores = recent.map(pass => timeScore(item,pass.entries[index].value));
        if (scores.every(score => !score.complete)) incomplete.push(keyFor(time,item));
        if (scores.every(score => !score.present) && recent.every(pass=>!pass.provisional?.includes(item.n))) blanks.push(keyFor(time,item));
      }
    }
    return {blanks,incomplete};
  }
  function timeReview() {
    const records = history.filter(r=>r.date===reviewDay);
    const latest = records.at(-1);
    const {blanks,incomplete} = recentTargets(records);
    const count = time.items.length;
    const label = l("练习日期","Practice date");
    const picker = choices("timeReviewDay",reviewDays.map(day=>[day,day]),reviewDay,label);
    const columns = [l("遍次","Pass"),l("有作答","Attempted"),l("数值正确","Number"),l("完整写对","Complete")];
    const passLabel = r=>l("第 "+r.passNumber+" 遍","Pass "+r.passNumber);
    const tableRows = records.map(pass => {
      const stats = timeTally(pass.entries);
      const open = action("session",passLabel(pass),pass.id);
      return `<tr><th scope="row">${open}</th><td>${stats.present}/${count}</td><td>${stats.number}/${count}</td><td><b>${stats.complete}/${count}</b> · ${(100*stats.complete/count).toFixed(1)}%</td></tr>`;
    }).join("");
    const table = `<table class="calScores"><thead><tr>${columns.map(label=>`<th scope="col">${label}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table>`;
    const play = item=>action("hear",icon("play",16)+shortTime(item.start),time.id+":"+(item.n-1),"outline");
    const rows = time.items.map(item => {
      const answers = records.map(pass => {
        const i = pass.passNumber-1, value = item.original[i];
        let result = timeScore(item,value).complete ? "✓" : tr(calendarData.reasons[item.diagnoses[i]]);
        if (item.n<=18 && /^\d{1,2},\d{2}/.test(value)) result+=l(" · 建议写 "," · Write ")+item.a;
        if (pass.provisional?.includes(item.n)) result+=l(" · 暂按此位置对齐"," · provisional alignment");
        return `<span class="calAttempt">${passLabel(pass)}　${safe(value || l("未写","Blank"))}　<strong>${safe(result)}</strong></span>`;
      });
      return `<li><div><b>${item.n}. ${safe(item.a)}</b>${answers.join("")}</div>${play(item)}</li>`;
    }).join("");
    const splits = records.map(r=>[timeTally(r.entries.slice(0,18)).complete,timeTally(r.entries.slice(18)).complete]);
    const breakdown = l("钟点完整","Complete clock times")+"　"+splits.map(s=>s[0]+"/18").join(" → ")+"<br>"+
      l("时长完整","Complete durations")+"　"+splits.map(s=>s[1]+"/19").join(" → ");
    const notes = (calendarData.timeDayNotes[reviewDay]||[]).map(pair=>`<p>${safe(l(...pair))}</p>`).join("");
    const alignment = records.filter(r=>r.alignmentNote).map(r=>`<p class="fine">${safe(l(...r.alignmentNote))}</p>`).join("");
    const misses = time.items.filter((item,i)=>!timeScore(item,latest.entries[i].value).complete);
    const missedList = misses.map(item=>{
      const raw = latest.entries[item.n-1].value || l("未写","Blank");
      const tentative = latest.provisional?.includes(item.n) ? l(" · 暂对本题"," · provisional") : "";
      return `<li><div><b>${item.n}. ${safe(item.a)}</b><span class="calAttempt">${l("我的记录","My answer")}　${safe(raw)}${tentative}</span></div>${play(item)}</li>`;
    }).join("");
    const sourceNote = l("第 5 题按原声 11:15 am 核对，讲义第 2 页印为 10:15 am。第 23 题 30 minutes 和第 24 题 a week 各算一题。",
      "Item 5 says 11:15 am. Page 2 of the handout prints 10:15 am. Items 23 (30 minutes) and 24 (a week) are separate prompts.");
    const criteria = l("数值分只看钟点或数量。完整分还要求听到的时段、频率和单位词形。8p 只计数值。4,30pm 和 5,30 的听力内容计对，英文书写建议用 4:30 pm 和 5:30。",
      "The number score covers the clock time or quantity. Full credit also requires any period, frequency and unit form heard. The shorthand 8p earns number credit only. The commas in 4,30pm and 5,30 are treated as time separators for listening credit. Write 4:30 pm and 5:30 in English.");
    const drills = [];
    if (blanks.length) drills.push(offer("时间听写 · 两遍共同漏写",blanks,l("复听两遍都漏的 "+blanks.length+" 题","Replay "+blanks.length+" blanks from both passes"),"primary",blanks.length,true));
    if (incomplete.length) drills.push(offer("时间听写 · 两遍均未写全",incomplete,l("复练两遍未写全的 "+incomplete.length+" 题","Practise "+incomplete.length+" incomplete in both passes"),"outline",incomplete.length,true));
    if (misses.length) drills.push(offer("时间听写 · 当日末遍错漏",misses.map(item=>keyFor(time,item)),l("复练当日末遍的 "+misses.length+" 题","Practise the final pass’s "+misses.length+" misses"),"outline",misses.length,true));
    return box(l("钟点与时长复盘","Clock times and durations review"),
      `<label for="timeReviewDay">${label}</label>${picker}`+table+`<p>${breakdown}</p>${notes}<div class="townAct">${drills.join("")}</div>
      ${misses.length?`<details><summary>${l("当日末遍错漏与点听","Final pass misses and audio")} · ${misses.length}</summary><ul class="calList">${missedList}</ul></details>`:""}
      ${alignment}
      <details><summary>${l("37 题逐遍对照及原声点听","Review all 37 items and replay the audio")}</summary><p class="fine">${criteria}</p><p class="fine">${sourceNote}</p><ol class="calList">${rows}</ol></details>`,
      latest.reportFile?resource(latest.reportFile,l("下载逐题文本","Download review (Chinese)")):"","bars");
  }
  function dateAnswers() {
    const rows = dates.items.map(item=>`<li><div><b>${item.n}. ${item.a}</b><span class="calAttempt">${safe(item.us)}${english?"":" · "+safe(item.cn)}</span><span class="calAttempt">${safe(item.phrase)}</span></div>${action("hear",icon("play",16)+shortTime(item.start),dates.id+":"+(item.n-1),"outline")}</li>`);
    return `<details class="calKey"><summary>${l("听完查看 50 题答案","Reveal all 50 answers after listening")}</summary><ol class="calList">${rows.join("")}</ol></details>`;
  }
  function homeLink() {
    const missed=time.items.filter(item=>!passed(last.get(keyFor(time,item)))).length;
    return l("时间听写 · 待练 "+missed+" 题","Time dictation · "+missed+" to review");
  }
  function page() {
    const pack = modes.calendar==="dates" ? dates : time;
    const tabs = setMode([["times",l("时间复盘","Time review")],["dates",l("日期听写","Date dictation")],["datereview",l("日期复盘","Date review")]],modes.calendar);
    const header = intro(l("时间与日期","Times and dates"),l("雅思听力 · 原速听写","IELTS listening · Full-speed dictation"),lessonButton())+digitLinks()+tabs;
    if(modes.calendar==="datereview")return header+DateReview.page();
    const keys = pack.items.map(item=>keyFor(pack,item));
    const missed = keys.filter(key=>last.has(key)&&!passed(last.get(key)));
    const controls = offer(pack.name,keys,l("逐题听写","Practise one at a time"),"outline",keys.length,true)+
      (missed.length ? offer(pack.name,missed,l("复听错题 ","Practise misses ")+missed.length,"link",missed.length,true) : "");
    const label = pack===dates ? l("可写 9 April 2031 或 April 9, 2031。","You can write 9 April 2031 or April 9, 2031.") : l("可写 6:20 pm 或 12 minutes。","You can write 6:20 pm or 12 minutes.");
    const scheduled = db.study.filter(r=>r.label===pack.name && r.entries.length===keys.length &&
      r.entries.every((e,i)=>e.key===keys[i])).slice().reverse();
    const logs = scheduled.map(s=>action("session",`<small>${safe(s.date)}</small><span>${l("整套成绩","Full attempt")}</span><b>${s.entries.filter(passed).length}/${keys.length}</b>`,s.id,"resultRow")).join("");
    const practice = box(pack===dates ? l("日期盲听","Date dictation") : l("时间与时长","Clock times and durations"),
      playerPanel(pack,desc(pack))+`<div class="townAct">${controls}</div><label for="calendarAnswers">${l("每行一题，空题填 -。","One answer per line. Use - for a blank.")} ${label}</label>
      <textarea id="calendarAnswers" rows="5" spellcheck="false" autocomplete="off" autocapitalize="off">${safe(draft[pack.id])}</textarea>
      <p id="calendarNotice" role="status"></p><div class="townAct">${action("calendarSubmit",l("交卷并核对","Submit and check"),pack.id,"primary")}</div>`+
      logs+(pack===dates?dateAnswers():""),"","phones");
    return header+(pack===time ? timeReview()+practice : practice);
  }
  document.addEventListener("input",e=>{
    if(e.target.id==="calendarAnswers") draft[modes.calendar==="dates"?dates.id:time.id]=e.target.value;
  });
  document.addEventListener("change",e=>{
    if(e.target.id==="timeReviewDay"){
      selectDay(e.target.value);render();$("#timeReviewDay").focus({preventScroll:true});
    }
  });
  function submit(id) {
    const pack = id===dates.id ? dates : time;
    const answers = $("#calendarAnswers").value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    if(answers.length!==pack.items.length || answers.some(s=>s.length>80) || answers.every(s=>/^[-—]+$/.test(s))){
      $("#calendarNotice").textContent=l("请填写 "+pack.items.length+" 行，空题用 -，每项最多 80 个字符。目前有 "+answers.length+" 行。","Enter "+pack.items.length+" lines. Use - for blanks, up to 80 characters per answer. Received "+answers.length+" lines.");
      return;
    }
    const entries = pack.items.map((item,i)=>({key:keyFor(pack,item),value:/^[-—]+$/.test(answers[i])?"":answers[i],note:""}));
    const session = uid();
    if(!addStudy(pack.name,entries,session)) return;
    draft[id]="";
    render();
    showSession(session);
  }
  function summary(record) {
    if(!record.entries.every(e=>e.key.startsWith("i:"))) return "";
    const tally = timeTally(record.entries);
    return `<p>${l("数值听对","Numbers correct")} <b>${tally.number}/${record.entries.length}</b> · ${l("完整写对","Complete answers")} <b>${tally.complete}/${record.entries.length}</b></p>`+
      (record.alignmentNote?`<p class="fine">${safe(l(...record.alignmentNote))}</p>`:"");
  }
  const monthNumber = name => monthNumbers.get(name.toLowerCase());
  return {homeLink,history,recentTargets,selectDay,get reviewDay(){return reviewDay;},prompt,accepted,timeTally,timeScore,monthNumber,dateScore,dateMatches,instructions,page,submit,summary};
})();
