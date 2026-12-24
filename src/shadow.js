"use strict";
// Keep draft transcripts, recordings and imported audio in the browser.
const Shadow=(()=>{
  let pack,cleanup=()=>{},isBusy=()=>false,current=()=>null,url="",loadedTrack;
  const imported={trackId:0,index:-1,filter:"all"};
  const esc=s=>String(s).replace(/[<>&"']/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&#39;"}[c]));
  const time=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(Math.floor(n%60)).padStart(2,"0");
  const small="zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
  const digits=n=>Array.from(String(n),c=>small[c]).join(" ");
  function number(n){
    if(n<20)return small[n];
    if(n<100)return ["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"][Math.floor(n/10)]+(n%10?" "+small[n%10]:"");
    return number(Math.floor(n/100))+" hundred"+(n%100?" and "+number(n%100):"");
  }
  function words(s,limit=220){
    return s.toLowerCase().replace(/[’‘]/g,"'").replace(/\b\d{5,}\b|\b0\d+(?:\s+\d+)+\b/g,n=>digits(n.replace(/\s/g,"")))
      .replace(/\b(?:gw|dp)\s*\d+\s*\d*\s*(?:h[a8j]|8a)\b/g,n=>n.replace(/\s/g,"").split("").join(" "))
      .replace(/\b(?:gw|dp)\b/g,n=>n.split("").join(" ")).replace(/\b([ap])\.?\s?m\.?\b/g,"$1 m")
      .replace(/\b1975\b/g,"nineteen seventy five").replace(/\b25th\b/g,"twenty fifth")
      .replace(/\b14th\b/g,"fourteenth").replace(/\b15th\b/g,"fifteenth")
      .replace(/\b316\b/g,"three one six")
      .replace(/([£$])(\d+)|\d+/g,(n,c,d)=>c?number(+d)+" "+(c==="£"?"pounds":"dollars"):n.length>3?digits(n):number(+n))
      .replace(/\b(alright|post code|racecar|ok|licence|colour)\b/g,w=>({alright:"all right","post code":"postcode",racecar:"race car",ok:"okay",licence:"license",colour:"color"}[w]))
      .replace(/\b(i|you|we|they|he|she|it|what|that|here|there|where|how|who)'(m|ll|re|ve|s)\b/g,
        (form,subject,end)=>end==="s"&&["i","you","we","they"].includes(subject)?form:
          subject+" "+({m:"am",ll:"will",re:"are",ve:"have",s:"is"}[end]))
      .replace(/\b([a-z]+)n't\b/g,(_,verb)=>({ca:"can",wo:"will",sha:"shall"}[verb]||verb)+" not")
      .replace(/\bhundred and (?=(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b)/g,"hundred ")
      .replace(/\b(double|triple) (zero|one|two|three|four|five|six|seven|eight|nine)\b/g,(_,amount,digit)=>Array(amount==="double"?2:3).fill(digit).join(" "))
      .replace(/\b(?:um|uh|ah|erm)\b/g," ").match(/[a-z]+(?:'[a-z]+)*/g)?.slice(0,limit)||[];
  }
  const digitWords=new Set(small.slice(0,10));
  const phoneAtom="(?:"+[...digitWords,"oh","o","double","triple"].join("|")+")";
  const phoneRun=new RegExp("\\b(?:"+phoneAtom+"\\s+)+"+phoneAtom+"\\b","g");
  function phoneWords(value){
    const tokens=Array.isArray(value)?value:words(value.replace(/\b\d(?:[\s-]*\d){4,}\b/g,n=>n.replace(/[\s-]/g,"")));
    // In a telephone number "oh" is zero. Keep a standalone conversational "oh" as spoken.
    return words(tokens.join(" ").replace(phoneRun,run=>run.replace(/\b(?:oh|o)\b/g,"zero")));
  }
  function compare(reference,heard,phone=false){
    const parse=phone?phoneWords:words;
    const a=parse(reference),b=parse(heard),m=a.length,n=b.length;
    const dp=Array.from({length:m+1},()=>new Uint16Array(n+1));
    for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)
      dp[i][j]=a[i]===b[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
    const map=Array(m).fill(-1),extra=[];
    let i=0,j=0;
    while(i<m||j<n){
      if(i<m&&j<n&&a[i]===b[j]){map[i++]=j++;continue;}
      if(i<m&&(j===n||dp[i+1][j]>=dp[i][j+1]))i++;
      else extra.push(b[j++]);
    }
    return {a,b,map,extra,hits:dp[0][0],miss:a.filter((w,k)=>map[k]<0)};
  }
  function exactCode(code, heard) {
    if(/^\d+$/.test(code))return digits(code)===phoneWords(heard).filter(word=>digitWords.has(word)).join(" ");
    const readCode = tokens => tokens.filter(word => /^[a-z]$/.test(word) || digitWords.has(word)).join(" ");
    return readCode(words(code)) === readCode(Array.isArray(heard)?heard:words(heard));
  }
  // Compare only shared whole words, ignoring unaligned proper names and partial ASR tokens.
  function timings(ref,heard){
    if(!ref?.length||!heard?.length)return [];
    const tokens=x=>x.flatMap(([s,t])=>words(s).map(w=>[w,t]));
    const a=tokens(ref),b=tokens(heard);
    const aligned=compare(a.map(x=>x[0]).join(" "),b.map(x=>x[0]).join(" "));
    if(aligned.a.length!==a.length||aligned.b.length!==b.length)return [];
    const pairs=aligned.map.map((k,i)=>k===-1?null:{w:a[i][0],s:a[i][1],lag:b[k][1]-a[i][1]}).filter(Boolean);
    const base=pairs.slice(0,4).map(v=>v.lag).sort((x,y)=>x-y)[1]??0;
    return pairs.filter(({lag},i)=>i>=2&&lag>Math.max(1.1,base+.75)&&pairs[i-1].lag>base+.45)
      .sort((x,y)=>y.lag-x.lag).slice(0,3).sort((x,y)=>x.s-y.s);
  }
  function validate(p){
    const line=x=>typeof x==="string"&&x.length<2000;
    if(p?.format!=="IELTS-local-1"||!Array.isArray(p.tracks)||!p.tracks.length||p.tracks.length>12||!p.tracks.every(t=>
      /^[a-f0-9]{16}$/.test(t.id)&&line(t.name)&&Number.isFinite(t.duration)&&typeof t.audio==="string"&&t.audio.length>200&&
      !/[^a-zA-Z0-9+/=]/.test(t.audio)&&Array.isArray(t.clips)&&t.clips.length>0&&t.clips.length<=200&&
      t.clips.every(c=>Number.isFinite(c.s)&&Number.isFinite(c.e)&&c.s>=0&&c.e>c.s&&c.e<=t.duration+.1&&c.e-c.s<=90&&line(c.ref)&&line(c.q)&&
      Array.isArray(c.tip)&&c.tip.length===2&&c.tip.every(line)&&Array.isArray(c.focus)&&c.focus.length===3&&c.focus.every(line)&&
      (!c.timing||Array.isArray(c.timing)&&c.timing.length<=300&&c.timing.every(x=>Array.isArray(x)&&line(x[0])&&Number.isFinite(x[1]))))))throw Error("format");
    return p;
  }
  function loadAudio(t,builtin){
    const original=typeof shadowLibrary!=="undefined"&&t.id===shadowLibrary.track.id;
    const embedded=t.mp3&&builtin?document.getElementById(original?"sound-shadow":"sound-shadow-"+t.id)?.textContent.trim():"";
    if(t.mp3&&!embedded)return "audio/"+t.mp3;
    if(loadedTrack!==t){
      const raw=Uint8Array.from(atob(t.audio||embedded),c=>c.charCodeAt(0));
      if(url)URL.revokeObjectURL(url);
      url=URL.createObjectURL(new Blob([raw],{type:"audio/mpeg"}));loadedTrack=t;
    }
    return url;
  }
  function dispose(){cleanup();cleanup=()=>{};isBusy=()=>false;current=()=>null;}
  function mount(root,en=false,local=null,options={}){
    dispose();
    const l=(zh,eng)=>en?eng:zh;
    const self=!!local&&location.hostname==="127.0.0.1"&&location.protocol==="http:";
    const native=!!window.webkit?.messageHandlers?.ieltsPractice?.postMessage;
    if(local&&!pack)pack=validate(local);
    const sourcePack=options.pack||pack, nav=options.nav||imported;
    const builtin=!!options.pack;
    let checkMode=nav.checkMode==="keywords"?"keywords":"shadow";
    if(builtin&&checkMode==="keywords"){
      const fullId=sourcePack.tracks[nav.trackId].fullTrack;
      const complete=sourcePack.tracks.findIndex(track=>track.id===fullId);
      if(complete>=0)Object.assign(nav,{trackId:complete,index:0,filter:"all"});
    }
    const {trackId}=nav;
    let {index,filter}=nav;
    const remount=()=>mount(root,en,local,options);
    const $=id=>root.querySelector("#sh-"+id);
    const keywordLabels=[l("数字","Numbers"),l("形容词","Adjectives"),l("名词","Nouns")];
    const clipLabels=[keywordLabels[1],l("数字与字母","Numbers & letters"),keywordLabels[2]];
    const button=(id,name,cl="outline")=>`<button type="button" class="${cl}" id="sh-${id}">${name}</button>`;
    const file=`<label class="sh-import">${l("导入本机练习包","Load a local pack")}<input id="sh-import" type="file" accept=".json,application/json"></label>`;
    function loader(){
      if(!$("import"))return;
      $("import").onchange=async event=>{
        const f=event.target.files[0];if(!f)return;
        try{
          if(f.size>64*1024*1024)throw Error("size");
          const next=validate(JSON.parse(await f.text()));
          if(!root.isConnected)return;
          pack=next;Object.assign(imported,{trackId:0,index:-1,filter:"all"});remount();
        }catch{$("notice").textContent=l("请选择配套的练习包 JSON 文件。","Choose a compatible practice JSON file.");event.target.value="";}
      };
    }
    const privacy=options.onAttempt?
      l("录音和输入的文字稿留在本机。日期、覆盖率和漏跟词句计入练习记录。","Recordings and typed transcripts stay on this device. Dates, coverage and gaps go into the practice log."):
      l("原音、录音和复盘只在本机处理。","Audio, recordings and reviews stay on this device.");
    const note=`<p class="fine" role="status" id="sh-notice">${privacy}</p>`;
    root.className="shadow-lab";
    if(!sourcePack){
      root.innerHTML=`<section class="panel sh-empty"><div class="sh-cap">IELTS　/　SHADOWING</div>
        <h2>${l("先听，再跟，最后核对","Listen, shadow, then check")}</h2>
        <p>${l("选择「三篇原速听力-网站导入.json」。三篇录音共 36 段，每篇有 3 个重点片段。","Select the supplied JSON practice pack to open 36 excerpts from three recordings, including nine focus clips.")}</p>
        ${file}${note}<p class="fine">${native?l("导入后，选择片段即可在 App 内跟读录音，再回来核对这段的文字稿。","After importing, select a clip to record in the app. Return here to check your transcript."):l("在线版可录音、回放，并粘贴文字稿比对。Mac 本机版支持离线自动转写。","On the web, record, replay and paste a transcript. The Mac local edition also transcribes offline.")}</p></section>`;
      loader();return;
    }
    const track=sourcePack.tracks[trackId], clips=track.clips;
    if(!clips.length)checkMode=nav.checkMode="keywords";
    const original=typeof shadowLibrary!=="undefined"&&track.id===shadowLibrary.track.id;
    const otherBuiltin=typeof shadowLibrary!=="undefined"&&shadowLibrary.additionalTracks?.some(t=>t.id===track.id);
    const legacyKey=(i,id=track.id)=>"ielts.shadow.v1."+id+"."+i;
    const key=i=>builtin?legacyKey(i):"ielts.shadow.local.v1."+track.id+"."+i;
    const allowLegacy=!builtin&&!original&&!otherBuiltin;
    const read=i=>{try{return JSON.parse(localStorage.getItem(key(i))??(allowLegacy?localStorage.getItem(legacyKey(i)):null))||{};}catch{return {};}};
    const markStars=!builtin||clips.some(c=>c.star)&&clips.some(c=>!c.star);
    const missed=new Set((builtin?track.errors||[]:[]).map(error=>error.clip-1));
    const filters=[["all",l("全部","All")],...(missed.size?[["missed",l("错题片段","Missed questions")]]:[]),...(markStars?[["star",l("重点复听","Focus")]]:[]),...clipLabels.map((s,i)=>[String(i),s])];
    const available=()=>clips.flatMap((clip,i)=>{
      const matches=filter==="all"||filter==="star"&&clip.star||filter==="missed"&&missed.has(i)||clip.focus[Number(filter)];
      return matches?[i]:[];
    });
    if(!available().length)filter="all";
    if(!available().includes(index))index=available().find(i=>clips[i].star)??available()[0]??0;
    Object.assign(nav,{index,filter});
    const c=clips[index], saved=read(index), nums=available();
    const fullNotes=read("full-keywords"), keywordWords=text=>words(text,2000);
    const keywordTargets=ShadowKeywords.full(track)??[[],[],[]];
    const keywordTotal=keywordTargets.flat().length;
    const oldNotes=row=>typeof row.keywordNotes==="string"?row.keywordNotes.trim():
      (Array.isArray(row.notes)?row.notes.filter(Boolean).join("\n"):"").trim();
    function mergedNotes(){
      if(typeof fullNotes.keywordNotes==="string")return fullNotes.keywordNotes;
      const drafts=clips.map((_,i)=>read(i));
      const montage=options.pack?.tracks.find(source=>source.fullTrack===track.id);
      for(let i=0;i<(montage?.clips.length??0);i++){
        try{drafts.push(JSON.parse(localStorage.getItem(legacyKey(i,montage.id)))||{});}catch{}
      }
      return [...new Set(drafts.map(oldNotes).filter(Boolean))].join("\n");
    }
    const seq=n=>String(n+1).padStart(2,"0");
    const count=n=>String(n).padStart(2,"0");
    const opts=(arr,v)=>arr.map(([x,s])=>`<option value="${x}" ${String(v)===String(x)?"selected":""}>${esc(s)}</option>`).join("");
    const letgo=()=>checkMode==="keywords"?l("播放整篇原音","Play full recording"):l("重听本段","Play clip");
    const startRec=l("跟读并录音","Record shadowing");
    const titleFor=(pair,fallback)=>Array.isArray(pair)&&typeof pair[en?1:0]==="string"&&pair[en?1:0]||fallback;
    const clipName=titleFor(c?.title,c?.q),trackName=titleFor(track.title,track.name);
    const trackOptions=sourcePack.tracks.map((t,i)=>{
      const date=t.date||(builtin&&typeof shadowLibrary!=="undefined"?shadowLibrary.reports.find(r=>r.track===t.id)?.date:"");
      return [i,[date,titleFor(t.title,t.name)].filter(Boolean).join(" · ")];
    });
    const shareURL=options.clipURL?.(track,index,checkMode);
    const originalLinks=options.originalLinks?.(track);
    const nativeHint=builtin?
      l("在 App 内跟读并录音。将转写送回本段后，可以先改稿，再点「核对跟读」记录覆盖率。","Record in the app and send the transcript back to this clip. Edit it, then choose Check shadowing to log coverage."):
      l("在 App 内跟读并录音。可在下方输入或粘贴本段文字稿，再点「核对跟读」记录覆盖率。","Record in the app. Type or paste this clip’s transcript below, then choose Check shadowing to log coverage.");
    root.innerHTML=`<section class="panel sh-desk">
      <div class="sh-toolbar">
        ${builtin&&sourcePack.tracks.length===1?`<strong>${esc(trackName)}</strong>`:`<select aria-label="${l("选择篇目","Recording")}" id="sh-title">${opts(trackOptions,trackId)}</select>`}
        <select aria-label="${l("筛选片段","Filter clips")}" id="sh-filter">${opts(filters,filter)}</select>
        ${local||builtin?"":file}
      </div>
      ${c?`<div class="sh-buttons sh-check-modes" role="group" aria-label="${l("核对方式","Checking mode")}">
        ${["keywords","shadow"].map(value=>`<button type="button" data-check-mode="${value}" aria-pressed="${checkMode===value}" class="${checkMode===value?"primary":"outline"}">${value==="keywords"?l("完整点听","Full listening"):l("Shadow 跟读核对","Check shadowing")}</button>`).join("")}
      </div>`:""}
      <div class="sh-screen">
        <div><div class="sh-cap" id="sh-media-title"></div>
          <div class="sh-time" id="sh-media-time"></div>
          <div class="sh-sub" id="sh-media-detail"></div></div>
        <div class="sh-buttons">${button("play","▶　"+letgo(),"primary") + button("loop",l("循环","Loop")) + button("rec",startRec,"outline")}</div>
        <progress id="sh-progress" value="0" max="1"></progress>
      </div>
      <div class="sh-strip" id="sh-strip">${button("prev","‹","outline")}<div class="sh-numbers">${nums.map(i=>`<button type="button" data-clip="${i}" class="${index===i?"primary":"outline"}" aria-pressed="${i===index}" ${builtin?'aria-label="'+esc(seq(i)+" "+titleFor(clips[i].title,clips[i].q))+'"':""}>${clips[i].star&&markStars?"★ ":""}${seq(i)}${read(i).history?.length?" ✓":""}</button>`).join("")}</div>${button("next","›","outline")}</div>
      <div class="sh-whole">${builtin?button("playall",original?l("从头连播 9 段","Play all nine"):l("从头播放整篇原音","Play full recording from the start"),"link"):`<b>${l("整篇原音","Full recording")}</b>`}<audio id="sh-audio" preload="none" controls></audio><a id="sh-src" download="${esc(track.mp3||track.name+".mp3")}">${l("保存 MP3","Save MP3")}</a>${shareURL?`<a id="sh-link" href="${esc(shareURL)}">${l("本段链接","Link to this clip")}</a>`:""}</div>
      ${originalLinks?`<div class="sh-buttons">${originalLinks}</div>`:""}
      <p class="fine" id="sh-status" role="status"></p>
      <div id="sh-keyword-work" hidden>
        <label class="sh-transcript">${l("我的整篇点听笔记","My notes for the full recording")}
          <textarea rows="5" id="sh-keyword-notes" lang="en" spellcheck="false" autocapitalize="off" maxlength="9000" aria-describedby="sh-keyword-help">${esc(mergedNotes())}</textarea></label>
        <p class="fine" id="sh-keyword-help">${keywordTotal?l("把整篇的数字、形容词和名词写在一起，顺序不限。不同号码用逗号或换行分隔。","Note numbers, adjectives and nouns from the whole dialogue in any order. Separate different numbers with commas or newlines."):
        l("这份材料暂无整篇答案。可以照常播放、记笔记和导出。","This recording has no full answer key. You can still play it, take notes and export them.")}</p>
        <div class="sh-buttons">${(keywordTotal?button("key-check",l("核对整篇关键词","Check all keywords"),"primary")+button("key-reveal",l("查看整篇目标词","Show all target words")):"")+button("key-log",l("导出点听笔记","Export listening notes"),"link")}</div>
        <p class="fine" id="sh-keyword-status" role="status"></p>
        <div id="sh-keyword-review" class="sh-result" tabindex="-1" hidden></div>
        <div id="sh-keyword-history" class="fine"></div>
      </div>
      <div id="sh-take" hidden><div class="sh-whole"><b>${l("我的跟读","My recording")}</b><audio controls id="sh-mine"></audio><a id="sh-save">${l("保存录音","Save take")}</a></div></div>
      <div id="sh-work">
      <label class="sh-transcript">${l("我的跟读文字稿","My transcript")}<textarea rows="3" id="sh-text" spellcheck="false" ${native?"":'maxlength="1500"'} placeholder="${native&&builtin?l("在此编辑 App 送回的转写，也可直接输入","Edit the transcript from the app, or type here"):self?l("录完后在本机自动转写，可手动修订","Transcribed locally after recording. Edit as needed."):l("在此粘贴或输入你的跟读文字稿","Paste or type what you said")}">${esc(saved.text||"")}</textarea></label>
      ${native?`<div id="sh-replacement" hidden><p>${l("本段已有草稿。要用下面的录音转写替换它吗？","This clip already has a draft. Replace it with the transcript below?")}</p><blockquote id="sh-candidate" lang="en"></blockquote><div class="sh-buttons">${button("keep",l("保留现有草稿","Keep current draft"))+button("replace",l("使用新转写","Use new transcript"))}</div></div>`:""}
      <div class="sh-buttons">${button("check",l("核对跟读","Check shadowing"),"primary") + button("reveal",l("查看整段原文","Reveal full transcript"))+button("log",l("导出复盘","Export review"),"link")}</div>
      <div id="sh-review" class="sh-result" hidden></div>
      <div id="sh-history" class="fine"></div>
      ${note}<p class="fine">${native?l("录音可在 App 的录音记录中回放。专名、字母和数字建议对照原音复核。","Replay saved takes in the app. Check names, letters and numbers against the original audio."):self?l("使用本机 Whisper。时间为近似值，专名、字母、数字请用原音复核。","Local Whisper. Timings are estimates. Verify names, letters and numbers against the source."):l("录音只保留到下一次录制或离开本段，请及时保存。Mac 本机版支持自动转写。","Download your take before recording again or leaving. Automatic transcription is available in the Mac local edition.")}</p>
      </div></section>`;
    loader();
    const player=$("audio"),mine=$("mine");
    const fullAudio=loadAudio(track,builtin);
    $("src").href=fullAudio;
    const clipDirectory=document.documentElement.hasAttribute("data-sites")?"api/shadow-clips/":"audio/shadow-clips/";
    let clipAudio=builtin&&!fullAudio.startsWith("blob:")&&/^[a-f0-9]{20}\.mp3$/.test(c?.clipMp3||"")
      ? clipDirectory+c.clipMp3 : "";
    let clipStart,clipEnd,usingClip=false,loop=false;
    function setAudio(src){
      usingClip=Boolean(clipAudio)&&src===clipAudio;
      clipStart=usingClip?0:c?.s??0;
      clipEnd=usingClip?c.e-c.s:c?.e??track.duration;
      if(player.getAttribute("src")!==src){
        player.preload=usingClip?"auto":"none";
        player.setAttribute("aria-label",usingClip?l("当前片段音频","Current clip audio"):l("整篇原音","Full recording"));
        player.src=src;
      }
      player.loop=usingClip&&loop;
    }
    setAudio(checkMode==="keywords"?fullAudio:clipAudio||fullAudio);
    const status=s=>$("status").textContent=s;
    const keywordStatus=s=>$("keyword-status").textContent=s;
    const showHistory=()=>{$("history").textContent=saved.history?.length?l("最近跟读 · 词序匹配率　","Recent word matches　")+saved.history.slice(-8).map(h=>h.pct+"%").join("  →  "):"";};
    function showKeywordHistory(){
      const result=fullNotes.keywordResult;
      $("keyword-history").textContent=Number.isInteger(result?.hits)&&result.total===keywordTotal&&keywordTotal>0?
        l("上次点听核对","Last listening check")+" · "+result.hits+"/"+result.total:"";
    }
    showHistory();
    showKeywordHistory();
    function persist(forKeywords=false){
      const record=forKeywords?fullNotes:saved;
      if(forKeywords)record.keywordNotes=$("keyword-notes").value;
      else record.text=$("text").value;
      try{localStorage.setItem(key(forKeywords?"full-keywords":index),JSON.stringify(record));}catch{
        const message=l("此浏览器未能保存，请导出本次练习。","Local save unavailable. Export your practice.");
        if(checkMode==="keywords")keywordStatus(message);
        else $("notice").textContent=message;
      }
    }
    $("text").oninput=()=>persist();
    $("keyword-notes").oninput=()=>{
      $("keyword-review").hidden=true;
      keywordStatus("");persist(true);
    };
    function select(i){persist();nav.index=i;remount();}
    if($("title"))$("title").onchange=e=>{persist();nav.trackId=Number(e.target.value);nav.index=builtin?0:-1;nav.filter="all";remount();};
    $("filter").onchange=e=>{nav.filter=e.target.value;select(index);};
    root.querySelectorAll("[data-clip]").forEach(b=>b.onclick=()=>select(Number(b.dataset.clip)));
    $("prev").onclick=()=>select(nums[(nums.indexOf(index)+nums.length-1)%nums.length]);
    $("next").onclick=()=>select(nums[(nums.indexOf(index)+1)%nums.length]);
    $("prev").ariaLabel=l("上一段","Previous clip");$("next").ariaLabel=l("下一段","Next clip");

    let clipped=false,tickId,tail,stream,rec,blobUrl="",active=true,present=true,busy=false,asr=null,serial=0;
    const isHere=()=>active&&present&&root.isConnected;
    const link=$("link");
    if(link&&navigator.clipboard?.writeText){
      link.textContent=l("复制本段链接","Copy clip link");
      link.onclick=async event=>{
        if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
        try{
          await navigator.clipboard.writeText(link.href);
          if(isHere())status(checkMode==="keywords"?l("整篇链接已复制。","Recording link copied."):l("本段链接已复制。","Clip link copied."));
        }catch{
          if(isHere())status(l("可长按或右键此链接复制，也可以直接复制地址栏。","Press and hold or right-click the clip link to copy it, or copy the address bar."));
        }
      };
    }
    function setLoop(on){
      loop=on;player.loop=usingClip&&on;
      $("loop").setAttribute("aria-pressed",String(on));$("loop").textContent=on?l("关闭循环","Stop loop"):l("循环","Loop");
    }
    function stopMic(){stream?.getTracks().forEach(t=>t.stop());stream=null;}
    function endRecording(){
      clearTimeout(tail);
      if(rec?.state==="recording")rec.stop();
      stopMic();
    }
    function halt(){
      clearInterval(tickId);clearTimeout(tail);clipped=false;player.pause();mine.pause();setLoop(false);
      $("play").textContent="▶　"+letgo();
    }
    function finish(){
      if(!clipped)return;
      if(loop){player.currentTime=clipStart;playMedia();return;}
      halt();$("progress").value=1;
      if(rec?.state==="recording")tail=setTimeout(endRecording,1500);
    }
    function fallBackToFull(){
      if(!clipAudio||player.getAttribute("src")!==clipAudio)return false;
      const resumeClip=clipped;
      clipped=false;
      clipAudio="";
      setAudio(fullAudio);
      if(resumeClip)play();
      return true;
    }
    function failed(error){
      if(!isHere()||error?.name==="AbortError")return;
      if(fallBackToFull())return;
      halt();endRecording();
      status(l("暂时无法播放。请重试，或保存 MP3 后离线播放。","Audio is temporarily unavailable. Try again, or save the MP3 for offline playback."));
    }
    function playMedia(){
      const src=player.src;
      player.play().catch(error=>{if(src===player.src)failed(error);});
    }
    function play(){
      mine.pause();clearInterval(tickId);
      setAudio(clipAudio||fullAudio);
      player.playbackRate=1;
      player.currentTime=clipStart;clipped=true;$("play").textContent=l("停止播放","Stop clip");
      playMedia();
      tickId=setInterval(()=>{
        if(player.seeking||!clipped)return;
        $("progress").value=Math.max(0,Math.min(1,(player.currentTime-clipStart)/(clipEnd-clipStart)));
        if(!usingClip&&player.currentTime>=clipEnd)finish();
      },20);
    }
    function playFull(){
      halt();
      setAudio(fullAudio);
      player.currentTime=0;
      player.playbackRate=1;
      playMedia();
    }
    player.onerror=()=>{if(isHere()&&!fallBackToFull()&&(clipped||checkMode==="keywords"))failed(player.error);};
    player.onended=()=>{
      if(checkMode==="keywords"){
        $("progress").value=1;
        $("play").textContent="▶　"+letgo();
      }else finish();
    };
    player.onpause=()=>{
      if(clipped&&player.paused&&!player.ended&&!player.seeking){halt();endRecording();}
      if(checkMode==="keywords"&&player.paused)$("play").textContent="▶　"+letgo();
    };
    player.ontimeupdate=()=>{
      if(checkMode==="keywords"&&Number.isFinite(player.duration)&&player.duration>0)
        $("progress").value=player.currentTime/player.duration;
    };
    $("play").onclick=()=>{
      if(checkMode==="keywords"){
        if(player.paused)playFull();
        else halt();
      }else if(clipped)halt();
      else play();
    };
    $("loop").onclick=()=>{setLoop(!loop);if(loop&&!clipped)play();};
    if($("playall"))$("playall").onclick=playFull;
    mine.onplay=()=>haltOriginal();
    function haltOriginal(){clearInterval(tickId);clipped=false;player.pause();setLoop(false);$("play").textContent="▶　"+letgo();}
    player.onplay=()=>{
      mine.pause();
      if(checkMode==="keywords")$("play").textContent=l("停止播放","Stop playback");
    };
    const clipContext={
      key:(builtin?"listen:":"local-listen:")+track.id+":"+(index+1),
      title:[trackName,l("片段 "+(index+1),"Clip "+(index+1)),clipName].join(" · "),
      hasReference:true,
      play:()=>{if(isHere()){if(checkMode==="keywords")setCheckMode("shadow");setLoop(false);play();}},
      pause:()=>{if(isHere())haltOriginal();}
    };
    current=()=>isHere()&&c?clipContext:null;

    function setCheckMode(next, update=true){
      const switched=checkMode!==next;
      checkMode=nav.checkMode=next;
      const keywords=next==="keywords";
      if(keywords&&builtin&&track.fullTrack&&sourcePack.tracks.some(source=>source.id===track.fullTrack)){
        remount();
        root.querySelector('[data-check-mode="keywords"]')?.focus();
        return;
      }
      if(switched){
        halt();
        setAudio(keywords?fullAudio:clipAudio||fullAudio);
        $("progress").value=0;
      }
      for(const control of root.querySelectorAll("[data-check-mode]")){
        const selected=control.dataset.checkMode===next;
        control.className=selected?"primary":"outline";
        control.setAttribute("aria-pressed",String(selected));
      }
      $("rec").hidden=keywords;
      $("loop").hidden=keywords;
      $("filter").hidden=keywords;
      $("strip").hidden=keywords;
      if($("playall"))$("playall").hidden=keywords;
      if(builtin&&$("title"))sourcePack.tracks.forEach((source,i)=>{$("title").options[i].hidden=keywords&&!!source.fullTrack;});
      $("take").hidden=keywords||!blobUrl;
      $("work").hidden=keywords;
      $("keyword-work").hidden=!keywords;
      $("media-title").textContent=keywords?trackName:
        (c.star&&markStars?"★　":"")+l("片段","CLIP")+" "+seq(index)+" / "+count(clips.length)+"　 "+clipName;
      $("media-time").textContent=keywords?time(track.duration):
        builtin?time(c.source??c.s)+" "+l("原音","in source"):time(c.s)+" – "+time(c.e);
      $("media-detail").textContent="1.0×　·　"+l("原速","Original speed")+"　·　"+(keywords?
        l("整篇原音","Full recording")+(keywordTotal?"　·　"+l(keywordTotal+" 项目标",keywordTotal+" targets"):""):
        (c.e-c.s).toFixed(1)+" s");
      status(keywords?
        l("听完整篇原音，再一次核对下面的笔记。","Listen to the full recording and check your notes together."):
        native?nativeHint:l("戴耳机跟读整段，落后原声半拍。录音会在片段结束约 1.5 秒后停止。","Use headphones and follow the whole clip half a beat behind. Recording stops 1.5 seconds after the clip."));
      if(link){
        link.href=options.clipURL(track,index,checkMode);
        link.textContent=keywords?(navigator.clipboard?.writeText?l("复制整篇链接","Copy recording link"):l("整篇链接","Link to recording")):
          (navigator.clipboard?.writeText?l("复制本段链接","Copy clip link"):l("本段链接","Link to this clip"));
      }
      if(update)options.onSelect?.();
    }
    root.querySelectorAll("[data-check-mode]").forEach(control=>{control.onclick=()=>setCheckMode(control.dataset.checkMode);});
    setCheckMode(checkMode,false);

    function showCandidate(){
      $("candidate").textContent=saved.nativeCandidate||"";
      $("replacement").hidden=!saved.nativeCandidate;
    }
    function applyTranscript(text){
      delete saved.nativeCandidate;
      $("text").value=text;
      saved.take=Date.now();
      asr=null;
      $("review").hidden=true;
      showCandidate();persist();
      if(checkMode!=="shadow")setCheckMode("shadow");
      status(l("转写已存入本段草稿。编辑后点「核对跟读」即可记录覆盖率。","Transcript saved to this clip’s draft. Edit it, then choose Check shadowing to log coverage."));
    }
    function receiveTranscript(event){
      if(!c||!isHere()||event.detail?.key!==clipContext.key||typeof event.detail.text!=="string")return;
      const incoming=event.detail.text.trim(),draft=$("text").value.trim();
      if(!incoming)return;
      if(!draft){applyTranscript(incoming);return;}
      if(checkMode!=="shadow")setCheckMode("shadow");
      if(draft===incoming){
        delete saved.nativeCandidate;
        showCandidate();persist();
        status(l("这份转写已在本段草稿中。","This transcript is already in this clip’s draft."));
        return;
      }
      saved.nativeCandidate=incoming;showCandidate();persist();
      status(l("收到新转写。请选择保留草稿或使用新转写。","New transcript received. Choose whether to keep the draft or use the new transcript."));
    }
    if(native){
      showCandidate();
      $("keep").onclick=()=>{
        delete saved.nativeCandidate;showCandidate();persist();
        status(l("已保留现有草稿。","Current draft kept."));
      };
      $("replace").onclick=()=>{if(saved.nativeCandidate)applyTranscript(saved.nativeCandidate);};
      document.addEventListener("ielts-shadow-transcript",receiveTranscript);
      if(typeof OralContext!=="undefined")queueMicrotask(()=>{if(isHere())OralContext.notify();});
    }
    function lock(on){
      busy=on;
      root.querySelectorAll("select,button,input[type=file]").forEach(el=>{if(el!==$("rec"))el.disabled=on;});
      $("work").hidden=on;$("take").hidden=on||!blobUrl;player.controls=!on;
      $("rec").classList.toggle("sh-recording",on);
      $("rec").textContent=on?l("停止录音","Stop recording"):startRec;
    }
    function keywordReview(score){
      const notes=$("keyword-notes").value.trim();
      const result=$("keyword-review");
      if(score&&!notes){
        keywordStatus(l("先记下听到的内容，再核对。","Enter what you heard, then check."));
        $("keyword-notes").focus();
        return;
      }
      if(!score&&result.dataset.view==="targets"&&!result.hidden){result.hidden=true;return;}
      const checked=ShadowKeywords.check(keywordTargets,notes,keywordWords);
      const hits=checked.flat().filter(item=>item.hit).length;
      if(score&&keywordTotal){
        fullNotes.keywordResult={hits,total:keywordTotal};
        keywordStatus("");persist(true);showKeywordHistory();
      }
      const title=score?`${l("整篇关键词命中","Keywords matched in full recording")}　${hits} / ${keywordTotal}`:l("整篇目标词","Target words in the full recording");
      const groups=checked.map((items,k)=>{
        if(!items.length)return "";
        const list=items.map(({label,hit})=>score?
          `<li class="${hit?"sh-hit":"sh-miss"}"><span aria-hidden="true">${hit?"✓":"−"}</span> <span lang="en">${esc(label)}</span><span class="shr-sr"> ${hit?l("已记","Matched"):l("漏记或拼写不符","Missing or spelled differently")}</span></li>`:
          `<li lang="en">${esc(label)}</li>`).join("");
        return `<div><b>${keywordLabels[k]}${score?" · "+items.filter(item=>item.hit).length+"/"+items.length:""}</b><ul>${list}</ul></div>`;
      }).join("");
      result.innerHTML=`<h3>${title}</h3><div class="sh-keyword-groups">${groups}</div>`;
      result.dataset.view=score?"score":"targets";
      result.hidden=false;
      result.focus();
    }

    function review(score=false){
      const text=$("text").value.trim();
      $("review").hidden=false;
      let html="";
      if(score&&text){
        const r=compare(c.ref,text,/^\d+$/.test(c.code||""));
        if(!r.a.length||!r.b.length){
          $("review").hidden=true;
          status(l("请用英文输入跟读稿，也可以直接输入数字。","Enter an English transcript. Digits are supported."));
          return;
        }
        const pct=Math.round(100*r.hits/Math.max(1,r.a.length));
        const code=c.code?exactCode(c.code,r.b):null;
        const lag=text===asr?.text?.trim()?timings(c.timing,asr.timing):[];
        const missed=r.miss.join(" · ");
        html=`<h3>${l("词序匹配","Words matched in order")}　${r.hits} / ${r.a.length}　·　${pct}%</h3>
          <p>${r.a.map((w,i)=>r.map[i]<0?"<mark>"+esc(w)+"</mark>":esc(w)).join(" ")}</p>
          <p><b>${l("可能漏读或读错","Possible gaps")}</b>　${esc(missed||"—")}</p>
          <p><b>${l("多读或替换","Extra or different words")}</b>　${esc(r.extra.join(" · ")||"—")}</p>`;
        if(code!==null)html+=`<p><b>${l("整串核对","Exact code match")}</b>　${code?l("正确","Correct"):l("有漏、替换或多读","A letter or digit is missing, different or extra")}</p>`;
        if(lag.length)html+=`<p><b>${l("可能开始落后","Possible timing gaps")}</b>　${lag.map(v=>esc(v.w)+" · "+time(c.s+v.s)+" (+"+v.lag.toFixed(1)+" s)").join("　")}</p>`;
        html+=`<p class="fine">${l("黄色标记表示未按顺序匹配。先回听确认，再跟读前后两三个词。匹配率只用于自己的前后对比。","Yellow marks words not matched in sequence. Check the recording, then repeat the surrounding phrase. Use this for personal comparison only.")}</p>`;
        const log={id:saved.take||0,pct,missed,extra:r.extra.join(" · "),text,lag:lag.map(v=>v.w+" "+time(c.s+v.s)),at:new Date().toLocaleString()};
        const h=saved.history??=[];
        if(h.length&&h[h.length-1].id===log.id&&h[h.length-1].text===text)h[h.length-1]=log;
        else h.push(log);
        saved.history=h.slice(-30);persist();showHistory();
        const activeButton=root.querySelector('[data-clip="'+index+'"]');
        if(!activeButton.textContent.endsWith(" ✓"))activeButton.textContent+=" ✓";
        if(options.onAttempt&&options.onAttempt(track,index,c,r,code))
          status(l("本次覆盖率已记录。可在日期复盘中查看。","Coverage saved. Find this attempt in the dated review."));
      }
      html+=`<p class="sh-quote" lang="en">${esc(c.ref)}</p><p>${esc(c.tip[en?1:0])}</p>`;
      $("review").innerHTML=html;
    }
    if($("key-check"))$("key-check").onclick=()=>keywordReview(true);
    if($("key-reveal"))$("key-reveal").onclick=()=>keywordReview(false);
    $("check").onclick=()=>{if(!$("text").value.trim()){status(l("请先录音转写或输入跟读稿。","Record and transcribe, or enter a transcript first."));$("text").focus();return;}review(true);};
    $("reveal").onclick=()=>{if($("review").hidden)review();else $("review").hidden=true;};
    async function process(blob,token){
      if(!active||!blob.size||token!==serial)return;
      if(blobUrl)URL.revokeObjectURL(blobUrl);
      mine.src=blobUrl=URL.createObjectURL(blob);
      $("take").hidden=false;
      $("save").href=blobUrl;$("save").download="shadow-"+track.id+"-"+seq(index)+"-"+Date.now()+(blob.type.includes("mp4")?".m4a":blob.type.includes("ogg")?".ogg":".webm");
      if(!self){status(l("可回放和保存。换段前请下载录音，输入或粘贴跟读稿后可核对。","Listen back and save before moving on. Enter a transcript to compare."));return;}
      status(l("本机正在转写，请稍候…","Transcribing on this Mac…"));
      try{
        const response=await fetch("/transcribe",{method:"POST",headers:{"X-Practice":"shadow-v1"},body:blob,credentials:"omit"});
        if(!response.ok)throw Error("asr");
        const data=await response.json();
        if(!active||token!==serial)return;
        if(!data.text?.trim())throw Error("empty");
        asr=data;
        if(!$("text").value.trim()){
          $("text").value=data.text;persist();
          if(!options.onAttempt)review(true);
          status(l("转写完成。可修订后点「核对跟读」。换段前请保存录音。","Transcribed. Edit misheard words and choose Check shadowing. Save the take before moving on."));
        }else status(l("已保留你输入的文字稿。","Your manually entered transcript has been retained."));
      }catch{if(active&&token===serial)status(l("未获得有效的转写。可保存录音、手动输入或重新录制。","No transcript was available. Save the take, type it in or try again."));}
    }
    $("rec").onclick=async()=>{
      if(!c)return;
      if(native){mine.pause();OralRecorder.open(OralContext.get());return;}
      if(busy){halt();endRecording();return;}
      if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status(l("此环境不支持录音，请使用本机启动器或 HTTPS 浏览器。","Use the local launcher or an HTTPS browser to record."));return;}
      halt();$("rec").disabled=true;status(l("等待麦克风许可…","Waiting for microphone access…"));
      try{
        const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
        if(!active){mic.getTracks().forEach(t=>t.stop());return;}
        stream=mic;
        const chunks=[],token=++serial;
        rec=new MediaRecorder(stream);
        const mime=rec.mimeType;
        rec.ondataavailable=ev=>{if(ev.data.size)chunks.push(ev.data);};
        rec.onstop=()=>{
          if(!active||token!==serial)return;
          stopMic();halt();lock(false);
          if(!chunks.length){status(l("未录到声音，请重试。","No audio captured. Try again."));return;}
          process(new Blob(chunks,{type:mime||chunks[0].type}),token);
        };
        rec.onerror=()=>{halt();endRecording();lock(false);};
        rec.start();asr=null;saved.take=Date.now();$("text").value="";persist();
        $("review").hidden=true;lock(true);status(l("录音中 · 跟着原声说","Recording · Follow the original"));
        play();
        tail=setTimeout(()=>{if(active&&serial===token&&busy){halt();endRecording();}},(c.e-c.s+5)*1000);
      }catch{stopMic();lock(false);status(l("未能使用麦克风。请检查浏览器的录音权限。","Microphone unavailable. Check the browser permission."));}
      finally{if(active)$("rec").disabled=false;}
    };
    function exportReview(forKeywords){
      const lines=[];
      if(forKeywords){
        const notes=$("keyword-notes").value.trim();
        if(!notes){keywordStatus(l("这一篇还没有点听笔记。","There are no listening notes for this recording yet."));return;}
        lines.push(trackName,notes);
        if(fullNotes.keywordResult)lines.push(l("上次核对","Last check")+"    "+fullNotes.keywordResult.hits+"/"+fullNotes.keywordResult.total);
      }else clips.forEach((clip,i)=>{
        lines.push(seq(i)+"   "+time(clip.s)+"   "+clip.q,clip.ref,clip.tip[en?1:0]);
        for(const h of read(i).history||[])lines.push(h.at+"   "+h.pct+"%",h.text,l("可能漏读","Possible omissions")+"    "+h.missed,l("节奏","Timing")+"    "+h.lag.join(" / "));
        lines.push("");
      });
      const a=document.createElement("a");a.download=track.name+(forKeywords?"-listening-notes.txt":"-review.txt");a.href=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    }
    $("key-log").onclick=()=>exportReview(true);
    $("log").onclick=()=>exportReview(false);
    const leave=()=>{
      present=false;
      if(native){document.removeEventListener("ielts-shadow-transcript",receiveTranscript);haltOriginal();}
      if(busy){halt();endRecording();}
    };
    const resume=()=>{
      present=true;
      if(native)document.addEventListener("ielts-shadow-transcript",receiveTranscript);
    };
    window.addEventListener("pagehide",leave);
    window.addEventListener("pageshow",resume);
    cleanup=()=>{
      active=false;
      window.removeEventListener("pagehide",leave);
      window.removeEventListener("pageshow",resume);
      if(native)document.removeEventListener("ielts-shadow-transcript",receiveTranscript);
      halt();endRecording();
      player.removeAttribute("src");player.load();
      if(blobUrl)URL.revokeObjectURL(blobUrl);
    };
    isBusy=()=>busy||$("rec").disabled;
    options.onSelect?.();
  }
  return {mount,dispose,isBusy:()=>isBusy(),current:()=>current(),compare,exactCode,timings,validate};
})();
