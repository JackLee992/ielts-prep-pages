"use strict";
const Place = (() => {
  const {words, chapters, categories, tracks} = placePack;
  const byNumber = [...words].sort((a,b)=>a.n-b.n);
  const name = c=>localise(c.zh,c.en);
  const titleFor = w=>localise(...categories[w.g]);
  const clock = sec=>two(Math.floor(sec/60))+":"+two(Math.floor(sec%60));
  const wordKey = n=>"z:lex:"+n;
  const chapterKey = i=>"z:place:"+(i+1);
  let mode="answers", chapter=0, n=1, group="all", draft="", revealed=false, transcript=false;
  let player, clip, timer;
  const key = ()=>mode==="words" ? wordKey(n) : chapterKey(chapter);
  function links(){
    return sideLinks(action("placeLesson",PlaceLesson.title(PlaceLesson.latest),PlaceLesson.latest.date)+action("classShadow",localise("课堂纠错跟读","Shadow class corrections"))+atlasLink(false,"link")+categoryChartLink("link")+action("place",icon("phones",17)+localise("Place · 15 段跟读","Place · 15 answers"),"answers")+
      action("place",localise("90 项听写","90 dictations"),"words")+
      action("place",localise("超市加练 · 英美表达","Grocery shopping · UK & US"),"shop"));
  }
  function chooseChapter(i){
    chapter=i;
    mode=i>=12?"shop":"answers";
  }
  function chooseWord(num,filter="all"){
    mode="words";
    group=filter;
    n=num;
    draft="";
    revealed=false;
  }
  function open(params){
    const number=Number(params.get("word"));
    if(params.get("mode")==="words"||byNumber[number-1]){
      chooseWord(byNumber[number-1]?.n||1,number>=76&&number<=90?"9":"all");
      return;
    }
    const i=chapters.findIndex(c=>c.id===params.get("chapter"));
    chooseChapter(i<0?(params.get("mode")==="shop"?12:0):i);
  }
  function link(params){
    if(mode==="words"){
      params.set("mode","words");
      params.set("word",n);
    }else params.set("chapter",chapters[chapter].id);
  }
  function visit(where){
    const [kind,type,id]=where.split(":");
    if(kind==="z"){
      if(type==="lex")chooseWord(+id,+id>=76?"9":"all");
      else chooseChapter(+id-1);
    }else if(where==="words")chooseWord(1);
    else chooseChapter(where==="shop"?12:0);
    modes.oral="place";
    navigate("oral");
  }
  function entry(e){
    const [,kind,id]=e.key.split(":");
    const what=kind==="lex" ? "#"+two(+id)+"  "+byNumber[id-1].en : name(chapters[id-1]);
    return [what,e.value==="ok"?tr("已完成"):tr("还要练"),e.note].filter(Boolean).join("\n");
  }
  function button(id,label,cl="link"){
    return `<button type="button" class="${cl}" data-pl="${id}">${label}</button>`;
  }
  function progress(){
    const count=ks=>ks.filter(k=>last.get(k)?.value==="ok").length;
    const done=chapters.map((c,i)=>chapterKey(i)), items=words.map(w=>wordKey(w.n));
    return `${localise("跟读","Shadowed")} ${count(done)}/${done.length}　${localise("听写","Dictated")} ${count(items)}/${items.length}`;
  }
  function score(){
    const val=last.get(key())?.value;
    return `<div class="plMarks">${button("again",localise("还要练","Practise again"),"outline"+(val==="again"?" plAgain":""))}
      ${button("ok",icon("check",17)+localise("已掌握","Got it"),"outline"+(val==="ok"?" plDone":""))}
      <span class="plStatus" role="status">${val?localise("已记录","Recorded"):""}</span></div>`;
  }
  function remember(value){
    const label="Place · "+(mode==="words"?"#"+two(n):"Part "+chapters[chapter].id);
    const saved=addStudy(label,[{key:key(),value,note:mode==="words"?draft.trim():""}]);
    $("#plScore").innerHTML=score();
    $("#plProgress").textContent=progress();
    if(!saved)$(".plStatus").textContent=localise("仅本次有效，无法保存","Could not save to this device");
    if(mode!=="words")$("#plList").innerHTML=chapterList();
    else $("#plReview").innerHTML=review();
  }
  function downloads(){
    const mp3=(i,t)=>button("dl:"+i,icon("save",15)+t);
    return `<details class="panel plFiles"><summary>${localise("下载音频、同步字幕和讲义","Download audio, lyrics and study sheets")}</summary>
      ${sideLinks(resource(28,localise("完整语料 · 15 段 + 90 项 TXT","All 15 answers & 90 prompts · TXT"))+resource(27,localise("超市专题 TXT","Shopping notes · TXT")))}
      ${sideLinks(mp3(2,localise("超市原速跟读 MP3","Shopping at original speed · MP3"))+resource(26,localise("超市字幕 LRC","Shopping captions · LRC"))+mp3(3,localise("购物 15 项 MP3","Shopping dictation · MP3")))}
      ${sideLinks(mp3(0,localise("地点题目与回答 MP3","Place questions and answers · MP3"))+resource(20,localise("原文 TXT","Script · TXT"))+resource(21,localise("字幕 LRC","Captions · LRC")))}
      ${sideLinks(mp3(1,localise("原版 75 项 MP3","Original 75 · MP3"))+resource(22,localise("答案 TXT","Key · TXT"))+resource(23,localise("词表 TSV","Phrases · TSV"))+resource(24,localise("讲义 PDF","Workbook · PDF"))+resource(25,localise("原版 75 项离线包 ZIP","Offline set of 75 · ZIP")))}
      <p class="plMeta">${localise("音频由 AI 合成。跟读和听写英文均使用英式男声，听写附普通话释义。","AI-generated speech. British male voice for English, with Mandarin glosses on dictation tracks.")}</p></details>`;
  }
  const pill = w=>button("word:"+w.n,`<small>#${two(w.n)}</small> ${safe(w.en)}`,"plPill");
  function shopping(){
    const rows=[
      [83,84,localise("去趟商店","A quick trip")],
      [85,86,localise("顺手买几样","A few items")],
      [89,90,localise("排队结账","At the checkout")]
    ];
    const cell=n=>`<div>${pill(byNumber[n-1])}<small>${safe(localise(byNumber[n-1].zh,byNumber[n-1].ex))}</small></div>`;
    return `<section class="panel plShopping">
      <h2>${localise("逛超市时怎么说","Everyday grocery shopping")}</h2>
      <p class="plMeta">${localise("英美标签只提示常见用法。点一个表达就能听写。","UK and US labels suggest typical usage. Select a phrase to practise it.")}</p>
      ${rows.map(([a,b,scene])=>`<div class="plRow"><strong>${scene}</strong><div><b>UK</b>${cell(a)}</div><div><b>${b===86?"UK / US":"US"}</b>${cell(b)}</div></div>`).join("")}
      <p><b>${localise("Part 1 换成美式说法","Try a US version of Part 1")}</b>　<span lang="en">I usually make a grocery run on Fridays. I go after dinner so I can grab a few things without having to wait in the checkout line.</span></p>
      <div class="plRow"><strong>${localise("货架","On the shelf")}</strong>
      <div>${cell(76)}${cell(77)}</div><div>${cell(78)}${cell(80)}</div></div>
      <p>${localise("fully stocked 强调备货足，a wide range of products 强调品类多。packed with 后面接人或物都行。人多用 packed with shoppers，东西多用 packed with fresh produce。这里的 produce 是名词，重音在第一音节。","Use fully stocked for supply and a wide range of products for variety. A shop can be packed with shoppers, while its shelves are packed with fresh produce. Stress the first syllable of the noun produce.")}</p>
      <div class="plRow"><strong>${localise("换题复用","Reuse")}</strong><div>${cell(79)}${cell(81)}${cell(82)}</div><div>${cell(87)}${cell(88)}</div></div>
      <p><b>${localise("Part 2 也可以这样收尾","Another way to end Part 2")}</b>　${safe(chapters[12].lines.at(-1)[1])}</p>
      <div class="resourceLinks">${button("word:76",localise("从第 76 项开始练","Practise from #76")+icon("next",16))}
        <a href="https://dictionary.cambridge.org/dictionary/english/shop-around" target="_blank" rel="noopener noreferrer">Cambridge · shop around ↗</a>
        <a href="https://www.espressoenglish.net/25-different-ways-to-use-the-word-run-in-english/" target="_blank" rel="noopener noreferrer">Espresso English · run ↗</a>
      </div></section>`;
  }
  function chapterList(){
    return chapters.map((c,i)=>{
      if((i>=12)!==(mode==="shop"))return "";
      const mark=last.get(chapterKey(i))?.value;
      return `<button type="button" data-pl="chapter:${i}" aria-current="${i===chapter}">
        <span>${c.id}</span><b>${safe(name(c))}</b><small>${mark==="ok"?"✓ ":mark==="again"?"↻ ":""}${clock(c.end-c.start+.5)}</small></button>`;
    }).join("");
  }
  function cues(c){
    return tracks[mode==="shop"?2:0].spokenQuestions ? [[c.start,c.question],...c.lines] : c.lines;
  }
  function answer(){
    const c=chapters[chapter];
    return `<div class="plKicker">PART ${c.id}　·　${safe(name(c))}</div>
      <h2 lang="en">${safe(c.question)}</h2>
      <div class="plTools">${button("start",icon("play",19)+localise("从这题跟读","Play from here"),"primary")}
       ${button("text",icon("eye",17)+(transcript?localise("隐藏原文","Hide script"):localise("显示原文","Show script")),"outline")}
       ${button("repeat",localise("重听本句","Replay sentence"))}${OralRecorder.button()}</div>
      <div id="plLines" ${transcript?"":"hidden"}>${cues(c).map(([t,text],i)=>
        `<button lang="en" type="button" data-pl="line:${i}"><small>${clock(t)}</small><span>${i===0&&tracks[mode==="shop"?2:0].spokenQuestions?`<b>${localise("题目","Question")} · </b>`:""}${safe(text)}</span></button>`).join("")}</div>
      <p class="plMeta">${localise("复述时选一两组","Pick one or two for your retelling")}</p><p lang="en" class="plPhrases">${safe(c.phrases.join("  /  "))}</p>
      <div id="plScore">${score()}</div>
      <div class="plRefs"><strong>${localise("相关听写","Related dictation")}</strong>${c.refs.map(id=>pill(byNumber[id-1])).join("")}</div>`;
  }
  function shadow(){
    return `<div class="plGrid"><div class="panel plMain">
      <div class="plAudio"><audio id="plTrack" controls preload="metadata" aria-label="${localise("英文连续跟读","English shadowing")}"></audio>
      <p class="plMeta">${mode==="answers"?localise("每题先听英文题目，再跟读原速示范回答。点目录从题目开始，点原文可重听单句。","Hear each question first, followed by the sample at its recorded pace. Select a topic to hear the question or tap a line to replay it."):localise("按录制原速连续播放英文回答。点原文中的句子可跳转。","English answers play at their recorded pace. Tap a sentence to jump to it.")}</p></div>
      <div id="plAnswer">${answer()}</div></div>
      <aside class="panel plMenu"><h3>${mode==="shop"?localise("超市加练","Grocery shopping"):localise("跟读目录","Answer list")}</h3><div id="plList">${chapterList()}</div></aside></div>
      ${mode==="shop"?shopping():""}`;
  }

  const groupWords = filter=>filter==="all"?byNumber:words.filter(w=>w.g===Number(filter));
  function review(){
    const pending=byNumber.filter(w=>last.get(wordKey(w.n))?.value==="again");
    return pending.length?`<p class="plMeta">${localise("待复练","Try again")}</p>`+
      pending.map(w=>button("word:"+w.n,"#"+two(w.n),"plPill")).join(""):"";
  }
  function result(){
    const w=byNumber[n-1], norm=t=>t.toLowerCase().replace(/[’‘]/g,"'").replace(/[‐‑–—-]/g," ").replace(/[.,!?]/g,"").trim().replace(/\s+/g," ");
    const match=draft.trim()?norm(draft)===norm(w.en):null;
    const label=match===null?"":match?localise("与原文一致","Matches the prompt"):localise("和原文对照一下","Compare your answer");
    return `<div class="plKey"><small class="${match?"good":""}">${label}</small>
      <h3 lang="en">${safe(w.en)}${w.region?` <small>${w.region}</small>`:""}</h3>
      ${english?`<details><summary>Chinese meaning</summary><p lang="zh">${safe(w.zh)}</p></details>`:`<p>${safe(w.zh)} · ${safe(w.tag)}</p>`}
      <p lang="en">${safe(w.ex)}</p></div><div id="plScore">${score()}</div>`;
  }
  function dictation(){
    const w=byNumber[n-1], set=groupWords(group), i=set.indexOf(w);
    const groups=[["all",localise("全部 90 项","All 90 prompts")],...categories.map((t,g)=>[g,localise(...t)])];
    return `<div class="plGrid"><section class="panel plMain">
      <div class="plKicker">#${two(w.n)}　·　${safe(titleFor(w))}</div>
      <h2>${localise("听一遍，写下英文","Listen once and write it down")}</h2>
      <div class="plTools">${button("pair",icon("play",18)+localise("英文 + 中文","English + Chinese"),"primary")}
        ${button("single",localise("只听英文","English only"),"outline")}
        ${button("stop",localise("停止","Stop"))}</div>
      <label class="plField">${localise("听写作答（可选）","Your answer (optional)")}
        <input id="plDraft" type="text" lang="en" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" maxlength="260" placeholder="${localise("输入后按回车核对","Press Enter to check")}" value="${safe(draft)}"></label>
      <div class="plTools">${button("check",icon("eye",17)+localise("核对答案","Check answer"),"outline")}
        ${button("prev",localise("上一项","Previous"))} ${button("next",localise("下一项","Next")+icon("next",16))}</div>
      <div id="plResult" aria-live="polite">${revealed?result():""}</div>
      <div class="plWhole"><h3>${n>75?localise("购物 15 项连播","Shopping · 15 prompts"):localise("原版 75 项连播","Original set · 75 prompts")}</h3>
      <audio id="plTrack" controls preload="metadata" aria-label="${localise("整套听写","Full dictation")}"></audio>
      <p class="plMeta">${localise("按音频原顺序连播，英文一遍后接中文。上方可单独练习每一项。","The full track follows its original order, with English once and then Mandarin. Use the buttons above for one prompt.")}</p></div>
      </section>
      <aside class="panel plMenu"><h3>${localise("分类选题","Choose a prompt")}</h3>
        ${choices("plGroup",groups,group,localise("类别","Category"))}
        ${choices("plIndex",set.map(t=>[t.n,"#"+two(t.n)+" · "+titleFor(t)]),n,localise("题号","Number"))}
        <p class="plMeta">${i+1} / ${set.length}</p>
        ${button("word:76",localise("购物 15 项","Shopping set")+icon("next",16))}
        ${button("shop",localise("超市 Part 1–3","Shopping Part 1–3")+icon("next",16))}
        <div id="plReview">${review()}</div>
      </aside></div>${w.g===9?shopping():""}`;
  }
  function page(){
    const modes=[["answers",localise("原版跟读","Core answers")],["shop",localise("超市加练","Grocery shopping")],["words",localise("分类听写","Dictation")]];
    return `<section id="placeLab"><div class="plHead"><div class="plModes">${modes.map(([k,v])=>
      `<button type="button" data-pl="${k}" aria-pressed="${mode===k}">${v}</button>`).join("")}</div>
      <span id="plProgress">${progress()}</span></div><p id="plError" role="alert" hidden></p>
      ${mode==="words"?dictation():shadow()}${downloads()}</section>`;
  }
  function stopClip(){
    clearInterval(timer);
    if(clip)clip.pause();
  }
  function dispose(){
    stopClip();
    if(player){
      player.ontimeupdate=player.onplay=player.onerror=null;
      player.pause();
    }
    player=clip=null;
  }
  function handleError(e){
    const msg=$("#plError");
    if(msg && e?.name!=="AbortError"){
      msg.hidden=false;
      msg.textContent=localise("音频暂时无法播放，请重试或下载 MP3。","Playback failed. Try again or download the MP3.");
    }
  }
  function playSegment(pair){
    stopClip();
    player.pause();
    $("#plError").hidden=true;
    const w=byNumber[n-1], end=pair?w.end:w.cut;
    if(!clip)clip=new Audio(getSound(tracks[n>75?3:1]));
    clip.currentTime=Math.max(0,w.start-.08);
    clip.play().catch(handleError);
    timer=setInterval(()=>{
      if(!clip || clip.error || clip.ended || (!clip.seeking && clip.currentTime>=end+.07))stopClip();
    },30);
  }
  function currentLine(){
    const lines=cues(chapters[chapter]);
    let i=lines.length-1;
    while(i>0 && lines[i][0]>player.currentTime)i--;
    return i;
  }
  function follow(){
    const start=mode==="shop"?12:0, end=mode==="shop"?15:12;
    let i=start;
    while(i+1<end && chapters[i+1].start<=player.currentTime)i++;
    if(i!==chapter){
      chooseChapter(i);
      $("#plList").innerHTML=chapterList();
      $("#plAnswer").innerHTML=answer();
    }
    const lines=$("#plLines"), line=lines.children[currentLine()];
    if(line && !line.hasAttribute("aria-current")){
      lines.querySelector("[aria-current]")?.removeAttribute("aria-current");
      line.setAttribute("aria-current","true");
      if(transcript && (line.offsetTop<lines.scrollTop || line.offsetTop+line.offsetHeight>lines.scrollTop+lines.clientHeight))
        lines.scrollTop=Math.max(0,line.offsetTop-lines.clientHeight/3);
    }
  }
  function playAt(t){
    $("#plError").hidden=true;
    player.currentTime=t;
    player.play().catch(handleError);
    follow();
  }
  function reveal(){
    revealed=true;
    $("#plResult").innerHTML=result();
  }
  function redraw(top=false){
    render();
    if(top)$("#placeLab").scrollIntoView({block:"start"});
  }
  function click(e){
    const b=e.target.closest("[data-pl]");
    if(!b)return;
    const [what,arg]=b.dataset.pl.split(":");
    switch(what){
      case "dl":return openLocal(getSound(tracks[arg]),tracks[arg].mp3);
      case "answers":chooseChapter(0);return redraw();
      case "shop":chooseChapter(12);return redraw(true);
      case "words":chooseWord(mode==="shop"?76:n,mode==="shop"?"9":"all");return redraw();
      case "word":chooseWord(+arg,+arg>=76?"9":"all");return redraw(true);
      case "start":return playAt(chapters[chapter].start);
      case "chapter":
        playAt(chapters[arg].start);
        if(matchMedia("(max-width: 850px)").matches)$(".plAudio").scrollIntoView({block:"start"});
        return;
      case "line":return playAt(cues(chapters[chapter])[arg][0]);
      case "repeat":return playAt(cues(chapters[chapter])[currentLine()][0]);
      case "text":
        transcript=!transcript;
        $("#plAnswer").innerHTML=answer();
        follow();
        return;
      case "single":case "pair":return playSegment(what==="pair");
      case "stop":stopClip();player.pause();return;
      case "check":return reveal();
      case "again":case "ok":return remember(what);
      case "prev":case "next":{
        const set=groupWords(group), idx=set.findIndex(w=>w.n===n);
        chooseWord(set[(idx+set.length+(what==="next"?1:-1))%set.length].n,group);
        return redraw();
      }
    }
  }
  function mount(){
    const lab=$("#placeLab");
    player=$("#plTrack");
    lab.onclick=click;
    player.onerror=handleError;
    if(mode==="words"){
      player.src=getSound(tracks[n>75?3:1]);
      player.onplay=stopClip;
      $("#plGroup").onchange=e=>{
        const filter=e.target.value;
        chooseWord(groupWords(filter)[0].n,filter);
        redraw();
      };
      $("#plIndex").onchange=e=>{chooseWord(+e.target.value,group);redraw();};
      $("#plDraft").oninput=e=>{
        draft=e.target.value;
        if(revealed){revealed=false;$("#plResult").innerHTML="";}
      };
      $("#plDraft").onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)reveal();};
    }else{
      player.src=getSound(tracks[mode==="shop"?2:0]);
      player.currentTime=chapters[chapter].start;
      player.ontimeupdate=follow;
      follow();
    }
  }
  function recordingContext(){
    return {key:key(),title:mode==="words"?byNumber[n-1].en:chapters[chapter].question};
  }
  function pauseReference(){stopClip();player?.pause();}
  function playReference(){
    if(!player)return;
    if(mode==="words")return playSegment(false);
    if(player.ended)player.currentTime=chapters[chapter].start;
    player.play().catch(handleError);
  }
  return {page,mount,open,link,dispose,entry,visit,links,recordingContext,pauseReference,playReference};
})();
