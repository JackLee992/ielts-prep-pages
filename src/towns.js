"use strict";
// A shuffled name always points back to its original question. The three-letter drills
// use separate keys, so they never change the name or vocabulary scores.
const Towns=(()=>{
  const [full,retry,letters,contrast,focusPack,blind]=townData.tracks;
  const packs=[focusPack,blind,retry,full,contrast,letters], l=localise;
  const packFor=kind=>({k:full,y:letters,a:contrast})[kind];
  const history=["first","second"].map((round,i)=>({
    id:"towns-20261221-"+(i+1), date:townData.date, label:i?"地名拼写 · 第二遍":"地名拼写 · 第一遍",
    entries:full.items.map(r=>({key:"k:"+r.n,value:r[round],note:""}))
  }));
  const mixedFirst={id:"mixed-20261221-1",date:townData.date,label:"英美字母辨音 · 第一遍",
    entries:townData.mixedFirst.map((value,i)=>({key:"a:"+(i+1),value,note:""}))};
  const retryFirst={id:"townretry-20261221-1",date:townData.date,label:"地名乱序复练 · 第一遍",
    entries:retry.items.map((r,i)=>({key:"k:"+r.n,value:townData.retryFirst[i],note:""}))};
  const rounds=townData.focusRounds.map((answers,i)=>({
    id:"townfocus-20261221-"+(i+1), date:townData.date,label:"地名五题 · 第 "+(i+1)+" 轮",
    entries:focusPack.items.map((r,j)=>({key:"k:"+r.n,value:answers[j],note:""}))
  }));
  history.push(mixedFirst,retryFirst,...rounds);
  const prompt=(kind,n)=>{
    const item=packFor(kind)?.items[+n-1];
    if(item)return {...item,spelling:true};
  };
  const keys=pack=>pack.items.map(r=>(pack===letters?"y:":pack===contrast?"a:":"k:")+r.n);
  const remaining=()=>due(keys(full),last);
  const link=()=>l("地名拼写 · 待练 ","Place names · To review ")+remaining().length;
  const instruction=kind=>kind==="a"?l("写下三个字母。zee 和 zed 都写 Z，see 写 C。","Type three letters. Both zee and zed mean Z. See means C."):
    kind==="y"?l("每组三个字母，按顺序连写。","Type the three letters in order, without spaces."):
    l("先听地名，再听逐字母拼写。大小写均可。","Listen to the name and its spelling. Capitalisation does not matter.");
  const group=r=>{
    const a=r.a.toLowerCase(),b=r.second.toLowerCase();
    if(a===b)return "right";
    if(a.replaceAll("c","z")===b)return "cz";
    if(a.replaceAll("m","n")===b)return "mn";
    return "other";
  };
  const counts=Object.fromEntries(["cz","mn","other"].map(k=>[k,full.items.filter(t=>group(t)===k).length]));
  const status=r=>["both","fixed","new","repeat"][Number(r.first.toLowerCase()!==r.a.toLowerCase())+2*Number(r.second.toLowerCase()!==r.a.toLowerCase())];
  const selected=()=>packs.find(p=>p.id===modes.towns)||focusPack;
  function recording(kind,n){
    if(kind==="k"&&tab==="towns"){
      const p=selected();
      if(p===focusPack||p===retry||p===blind){
        const i=p.items.findIndex(r=>r.n===+n);
        if(i>=0)return [p.id,i];
      }
    }
    return [packFor(kind).id,+n-1];
  }
  function score(label,n){
    return `<div><span>${label}</span><b>${n}/${full.items.length}</b><small>${pct(n/full.items.length)}</small></div>`;
  }
  function retrySummary(){
    const misses=retryFirst.entries.map((e,i)=>({e,i})).filter(({e})=>!passed(e));
    const correct=retry.items.length-misses.length;
    const report=l("乱序复练","Shuffled retest")+" · "+correct+"/"+retry.items.length+" · "+pct(correct/retry.items.length);
    const rows=misses.map(({e,i})=>{
      const r=retry.items[i],id=focusPack.items.findIndex(t=>t.n===r.n);
      const [a,b]=changes(r.a.toLowerCase(),e.value.toLowerCase());
      const listen=action("hear",icon("play",15)+"#"+(i+1)+" · "+shortTime(r.start),focusPack.id+":"+id);
      return `<div>${listen}<span>${b} → <strong>${a}</strong></span>${action("one",l("重练","Retry"),e.key)}</div>`;
    });
    return `<div class="retestSummary">${action("session",report,retryFirst.id)}
      <span>${l("本次改对 21 题，另 24 题沿用第二遍。","21 corrected. The other 24 names were not retested.")}</span></div>
      <details class="townMisses"><summary>${l("查看 5 个错词，按 26 题录音定位","Review five misses by time in the 26-name recording")}</summary><p class="fine">${l("同一批 26 题里，C 写成 Z 从 21 处降到 1 处，M 写成 N 从 5 处降到 3 处。另漏写 C 和 E 各一次。","Across the same 26 names, C written as Z fell from 21 to 1 and M written as N from 5 to 3. One C and one E were omitted.")}</p>${rows.join("")}</details>`;
  }
  function focusScores(){
    const scores=rounds.map(r=>r.entries.filter(passed).length);
    const streak=scores.length-1-scores.findLastIndex(n=>n!==focusPack.items.length);
    const total=scores.reduce((a,n)=>a+n,0),tries=focusPack.items.length*rounds.length;
    const cells=rounds.map((r,i)=>action("session",
      `<small>${l("第 "+(i+1)+" 轮","Round "+(i+1))}</small><b>${scores[i]}/${r.entries.length}</b>`,r.id,"focusRound")).join("");
    return `<div class="focusScore"><b>${l("五题专项","Five-name review")} · ${total}/${tries} · ${pct(total/tries)}</b>
      <span>${l("连续 "+streak+" 轮全对",streak+" perfect rounds in a row")}</span></div>
      <div class="focusRounds">${cells}</div>
      <p class="fine">${l("上方 50 题按每题最后一次作答合并。点轮次看原答，选「盲测 50 题」检验整卷表现。","The 50-name total combines the latest answer per name. Select a round to review it or take the shuffled test for a separate score.")}</p>`;
  }
  function introCard(){
    const figures=history.slice(0,2).map((h,i)=>score(i?l("第二遍","Second pass"):l("第一遍","First pass"),h.entries.filter(passed).length));
    figures.push(score(l("逐题最近一次","Latest per name"),full.items.length-remaining().length));
    const play=(n,word)=>action("hear",icon("play",18)+"<span>"+word+"</span>","towns:"+(n-1),"link");
    const examples=`<div class="townNotes">
        <div>${play(17,"Pen<strong>z</strong>an<strong>c</strong>e")}<p>${l("这条录音先读 Z（zed），再读 C（see）。第二遍有 "+counts.cz+" 题只把 C 写成 Z。","Z (zed) comes before C (see). In "+counts.cz+" names, the only slip was writing Z for C.")}</p></div>
        <div>${play(45,"Teig<strong>n</strong><strong>m</strong>outh")}<p>${l("先是 N，再是 M，接着是 O U T H。第二遍有 "+counts.mn+" 题只把 M 写成 N。","N is followed by M, then O U T H. In "+counts.mn+" names, the only slip was writing N for M.")}</p></div>
      </div>`;
    return `<section class="panel townPanel">
      <div class="townStats">${figures.join("")}</div>${retrySummary()}${focusScores()}
      ${[letters,contrast].includes(selected())?examples:""}
    </section>`;
  }
  function compareSounds(){
    const tones=[["see","C","/siː/"],["zee","Z","/ziː/"],["zed","Z","/zed/"]];
    const buttons=tones.map(([name,letter,ipa])=>action("hear",icon("play",16)+
      `<span>${letter} · ${name}</span><small>${ipa}</small>`,"contrast:"+name,"soundExample"));
    return `<div class="letterDemo">${buttons.join("")}</div><p class="fine">${l(
      "美式 zee 和 see 结尾一样。听开头的 /z/ 嗡鸣和 /s/ 气流。英式 zed 和美式 zee 都写 Z。",
      "See and zee rhyme. Listen for the hiss of /s/ or the buzz of /z/. Both British zed and American zee mean Z.")}</p>`;
  }
  function soundReport(entries){
    const stats=new Map(["see","zee","zed","em","en"].map(name=>[name,[0,0]]));
    for(const e of entries){
      if(!e.key.startsWith("a:"))continue;
      const item=prompt("a",e.key.slice(2));
      item.spoken.forEach((sound,i)=>{
        const score=stats.get(sound);
        score[1]++;
        if(item.a[i]===e.value.toUpperCase()[i])score[0]++;
      });
    }
    const labels=[...stats].filter(([,s])=>s[1]).map(([name,s])=>`<span>${name} <b>${s.join("/")}</b></span>`);
    return labels.length?`<div class="letterStats">${labels.join("")}</div>`:"";
  }
  function missedSounds(entries){
    const misses=entries.filter(e=>!passed(e));
    if(!misses.length)return "";
    return `<div class="townAct"><small>${l("点听错组","Replay a missed group")}</small>${misses.map(e=>{
      const [kind,id]=e.key.split(":"),pack=packFor(kind),t=pack.items[id-1];
      return action("hear",icon("play",16)+"#"+id+" · "+shortTime(t.start),pack.id+":"+(id-1));
    }).join("")}</div>`;
  }
  function parseAnswers(text){
    return text.trim().split(/[\s,，]+/).filter(v=>v&&!/^[.。]$/.test(v)).map(v=>/^[-—]+$/.test(v)?"":v);
  }
  let draft="";
  const itemCount=text=>l("已填 ","Entered ")+parseAnswers(text).length+" / "+blind.items.length;
  document.addEventListener("input",e=>{
    if(e.target.id!=="blindNames")return;
    draft=e.target.value;
    $("#blindCount").textContent=itemCount(draft);
  });
  function isBlindRound(record){
    return record.label===blind.name && record.entries.length===blind.items.length &&
      record.entries.every((e,i)=>e.key==="k:"+blind.items[i].n);
  }
  function blindSummary(record){
    if(!isBlindRound(record))return "";
    const focusKeys=new Set(keys(focusPack));
    const focus=record.entries.filter(e=>focusKeys.has(e.key));
    const right=focus.filter(passed).length;
    const lines=focus.map(e=>{
      const item=prompt("k",e.key.slice(2));
      const [target,mine]=changes(item.a.toLowerCase(),e.value.toLowerCase());
      const spelling=passed(e)?safe(item.a)+" ✓":mine+" → <b>"+target+"</b>";
      return `<li>${spelling}</li>`;
    }).join("");
    return `<section class="focusScorecard"><b>${l("五个旧错词","Five previous misses")} · ${right}/5</b><ul>${lines}</ul></section>`;
  }
  function blindForm(tabs){
    const previous=db.study.filter(isBlindRound);
    const latest=previous.length?previous.map((record,i)=>{
      const score=record.entries.filter(passed).length;
      const label=i?l("复测 "+i,"Retest "+i):l("盲测首轮","First blind test");
      return action("session",`<small>${safe(record.date)}</small><span>${label}</span><b>${score}/50</b>`,record.id,"resultRow");
    }).reverse().join(""):`<small>${l("尚未交卷","No test submitted")}</small>`;
    return box(l("整卷盲测","Shuffled test"),tabs+playerPanel(blind,l(
      "50 个地名已重新排序。每题读一次，听完再核对。",
      "All 50 names in a new order. Each plays once. Check answers at the end."))+
      `<div class="townAct"><label for="blindNames">${l("按播放顺序填写，空题用 - 占位。","Write in order. Use - for a missed name.")}</label>
       <small id="blindCount">${itemCount(draft)}</small></div>
       <textarea id="blindNames" rows="7" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off" placeholder="${l("每行一个地名，也可用空格分隔","One name per line or separate them with spaces")}">${safe(draft)}</textarea>
       <p id="blindNotice" role="status"></p><div class="townAct">${action("townSubmitBlind",l("交卷并核对","Submit and check"),"","primary")}</div>${latest}`,
       "","phones");
  }
  function training(){
    const p=selected();
    const labels=[l("复听 5 题","Focus 5"),l("盲测 50 题","Test 50"),l("乱序 26 题","Retry 26"),l("原卷 50 题","Full 50"),l("英美混合 24 组","Mixed 24"),l("英音 12 组","UK 12")];
    const tabs=setMode(packs.map((t,i)=>[t.id,labels[i]]),p.id);
    if(p===blind)return blindForm(tabs);
    const desc=p===focusPack?l("重新乱序，原速播放 43 秒。每题先读地名，再逐字母拼读。","Five names in a new order. Listen to each name and its spelling at full speed (43 seconds)."):
      p===contrast?l("每组三个字母。1–8 组辨 see 和 zee，9–16 组加入 zed，17–24 组再加入 M 和 N。","Three letters each. Groups 1–8 contrast see and zee. Groups 9–16 add zed. Groups 17–24 also include M and N."):
      p===letters?l("每组写三个字母。前四组 C/Z，中间四组 M/N，最后四组混合。","Three letters per group. Groups 1–4 use C/Z, 5–8 use M/N and 9–12 mix all four."):
      p===retry?l("第二遍未写对的 26 题。原声原速，每题一次。","The 26 names missed on the second pass. Each plays once at the original speed."):instruction("k");
    const groupKeys=keys(p),done=groupKeys.filter(k=>passed(last.get(k))).length;
    const recentLetters=p===letters||p===contrast?groupKeys.map(k=>last.get(k)).filter(Boolean):[];
    const byLetter=recentLetters.length?" · "+letterScore(recentLetters):"";
    const recent=withReview(db.study).filter(s=>s.entries.some(e=>groupKeys.includes(e.key))).slice(-3).reverse();
    const log=recent.map(s=>action("session",`<small>${s.date}</small><span>${safe(displayLabel(s.label))}</span><b>${s.entries.filter(passed).length} / ${s.entries.length}</b>${icon("next",14)}`,s.id,"resultRow")).join("");
    return box(l("原速听写","Dictation at full speed"),
      tabs+(p===contrast?compareSounds():"")+playerPanel(p,desc)+
      `<div class="townAct">${offer(p.name,groupKeys,l("逐题听写","Practise one by one"),"primary",groupKeys.length,true)}
      ${action("townPaste",l("粘贴整套作答","Paste full attempt"),p.id,"outline")}
      ${done&&done<groupKeys.length?offer(p.name,due(groupKeys,last),l("只练剩余 ","Remaining ")+(groupKeys.length-done), "link", groupKeys.length,true):""}
      <small>${l("逐题已答对 ","Latest correct ")}${done}/${p.items.length}${byLetter}</small></div>`+soundReport(recentLetters)+missedSounds(recentLetters)+
      (log?`<h3 class="townLog">${l("最近相关练习 · 分数按当次题量计算","Recent sessions · scored separately")}</h3>${log}`:""),"","phones");
  }
  function review(){
    const states={repeat:l("两遍都错","Missed twice"),fixed:l("第二遍改对","Corrected"),new:l("第二遍回错","New miss"),both:l("两遍都对","Correct twice")};
    const focus={cz:"C → Z",mn:"M → N",other:l("其他或混合","Other or mixed"),right:l("第二遍正确","Correct on pass 2")};
    const options=(m,by)=>Object.keys(m).map(k=>[k,m[k]+" · "+full.items.filter(r=>by(r)===k).length]);
    const rows=full.items.map(r=>{
      const key="k:"+r.n,state=status(r),which=group(r),current=last.get(key);
      const mine=current?.value??r.second;
      return {key,state,which,status:statusOf(key),search:[r.n,r.a,r.first,r.second,mine].join(" "),draw:()=>{
        const tag=`#${r.n} · ${shortTime(r.start)} · ${states[state]}`;
        const diff=v=>changes(r.a.toLowerCase(),v.toLowerCase())[1];
        const body=hiddenAnswers?l("先听后写","Listen and spell"):
          `<strong>${r.a}</strong>　<span class="townSpell">${r.a.toUpperCase().split("").join(" ")}</span>`;
        const sub=hiddenAnswers?"":l("第一遍 ","First ")+diff(r.first)+l("　第二遍 ","　Second ")+diff(r.second)+
          (current&&current!==history[1].entries[r.n-1]?l("　最近 ","　Latest ")+diff(mine):"");
        return rowItem(key,tag,body,sub,action("hear",icon("play",20)+tr("复听"),"towns:"+(r.n-1)));
      }};
    });
    const n=k=>full.items.filter(r=>status(r)===k).length;
    const same=full.items.filter(r=>status(r)==="repeat"&&r.first.toLowerCase()===r.second.toLowerCase()).length;
    return `<h2 class="blockhead">${l("原卷逐题对照","Review all 50 names")}</h2>
      <p class="fine townSummary">${l(`两遍都对 ${n("both")} 题，改对 ${n("fixed")} 题，回错 ${n("new")} 题。两遍都错的 ${n("repeat")} 题中，${same} 题错法完全相同。`,
        `${n("both")} correct twice, ${n("fixed")} corrected and ${n("new")} new misses. Of ${n("repeat")} missed twice, ${same} had identical spellings both times.`)}</p>`+
      library(rows,{state:[l("两遍对照","Compare passes"),options(states,status)],which:[l("第二遍错因","Pass 2 errors"),options(focus,group)],status:statusChoices},
        l("查地名、错拼或题号","Search by name, attempt or number"),action("blind",icon("eye",17)+(hiddenAnswers?tr("显示答案"):tr("隐藏答案"))));
  }
  function page(){
    return intro(tr("地名拼写"),townData.date+l(" · 50 题，按整词计分，忽略大小写。"," · 50 names. Exact spelling, case insensitive."),lessonButton())+
      digitLinks()+(selected()===blind?training():introCard()+training()+review());
  }
  function letterScore(entries){
    const hits=entries.reduce((n,e)=>{
      const a=prompt(...e.key.split(":")).a;
      return n+[...a].filter((letter,i)=>letter===e.value.toUpperCase()[i]).length;
    },0);
    return l("字母 ","Letters ")+hits+"/"+(entries.length*3);
  }
  function paste(){
    const p=tab==="towns"?selected():full;
    popup(l("地名与字母听写","Place names and letters"),
      choices("townPack",packs.map(t=>[t.id,packLabel(t)+" · "+t.items.length]),p.id,l("听写顺序","Recording order"))+
      `<p class="fine">${l("按选中音频的顺序输入，空格或换行分隔。空题填 -。每组字母连写。","Use the selected track order. Separate items by spaces or lines. Use - for a blank. Keep each triplet together.")}</p><textarea id="townAnswers" rows="9" autocorrect="off" spellcheck="false" aria-label="${tr("我的答案")}"></textarea><p role="status" id="townNotice"></p>`,
      action("townGrade",tr("批改并保存"),"","primary"),"wide");
  }
  function grade(isBlind=false){
    const p=isBlind?blind:packs.find(t=>t.id===$("#townPack").value);
    const a=parseAnswers($(isBlind?"#blindNames":"#townAnswers").value);
    if(a.length!==p.items.length||a.some(v=>v.length>80)||!a.some(Boolean)){
      $(isBlind?"#blindNotice":"#townNotice").textContent=l("需要 "+p.items.length+" 项，收到 "+a.length+" 项。每项最多 80 个字符。","Expected "+p.items.length+" entries. Received "+a.length+". Limit each to 80 characters.");return;
    }
    const id=uid(),entries=keys(p).map((key,i)=>({key,value:a[i],note:""}));
    const saved=addStudy(p.name,entries,id);
    if(isBlind&&saved)draft="";
    modes.towns=p.id;render();showSession(id);
  }
  return {blindSummary,isBlindRound,history,link,prompt,packFor,recording,instruction,letterScore,soundReport,page,paste,grade,keys,group,status};
})();
