"use strict";

const ClassShadow=(()=>{
  const l=localise, {sessions,questions,track,duration}=classShadowBank;
  const timeline=[],byItem=new Map();
  for(const session of sessions){
    for(const group of session.groups){
      timeline.push({session,group,start:group.start});
      for(const [id,start] of group.lines){
        const entry={session,group,id,start};
        timeline.push(entry);
        byItem.set(id,entry);
      }
    }
  }
  let current=timeline[0],player=null;
  const format=t=>[Math.floor(t/60),Math.floor(t%60)].map(two).join(":");
  const sessionName=s=>s.date?s.id+" · "+s.date:s.id;
  const itemLink=id=>action("classShadow",l("听这条纠错示范","Hear this correction"),id,"link");
  function select(section,item,prompt){
    const session=sessions.find(s=>s.id===section)||sessions[0];
    const group=session.groups.find(g=>g.question===prompt)||session.groups[0];
    current=byItem.get(item)||{session,group,start:group.start};
  }
  function open(params){select(params.get("class"),params.get("item"),params.get("prompt"));}
  function share(params){
    params.set("class",current.session.id);
    if(current.id)params.set("item",current.id);
    else params.set("prompt",current.group.question);
  }
  function visit(id){
    select(id,id);
    if(modal.open)modal.close();
    modes.oral="classaudio";
    if(["http:","https:"].includes(location.protocol)){
      const u=new URL(location.pathname,location.origin);
      u.search=new URLSearchParams({lang:l("zh","en"),tab:"oral",view:"classaudio"});
      share(u.searchParams);history.replaceState(null,"",u);
    }
    navigate("oral");
  }
  function bankUrl(id){
    const p=new URLSearchParams({lang:l("zh","en"),q:id});
    const base=document.getElementById("file-29")?"https://jacklee992.github.io/ielts-prep-pages/resources/":"resources/";
    return base+"speaking-atlas.html?"+p;
  }
  function lines(){
    return current.session.groups.map(g=>{
      const [part,question]=questions[g.question];
      return `<section class="csQuestion"><header><span>Part ${part}</span><a href="${safe(bankUrl(g.question))}" target="_blank" rel="noopener">${l("题库原题","Question bank")} · ${safe(g.question)}</a></header>
        <button class="csPrompt" type="button" data-cs-at="${g.start}"><small>${format(g.start)}</small><b lang="en">${safe(question)}</b></button>
        ${g.lines.map(([id,time,sentence])=>`<button type="button" class="csLine" data-cs-at="${time}"><small>${format(time)}<br>${id}</small><span lang="en">${safe(sentence)}</span></button>`).join("")}</section>`;
    }).join("");
  }
  function page(){
    return box(l("英文题目与纠错示范","English questions and corrected examples"),
      `<div id="classAudioLab"><p>${l("每组先听一道题，再跟读适用于这道题的独立示范句。点时间可重听。课堂原记里的片段已补成可练习的句子。","Each group starts with a question, followed by separate example sentences you can use in an answer. Select a timestamp to replay it. Classroom fragments have been expanded into practice sentences.")}</p>
        <p class="fine">${sessions.length} ${l("份课堂记录","class records")} · ${byItem.size} ${l("条批注","notes")} · ${Object.keys(questions).length} ${l("道不同题目","distinct bank questions")} · ${format(Math.round(duration))}</p>
        <audio controls preload="metadata" aria-label="${l("完整课堂纠错跟读","Complete correction shadowing track")}" id="csTrack"></audio>
        <div class="inline">${choices("csClass",sessions.map(s=>[s.id,sessionName(s)]),current.session.id,l("选择课堂记录","Choose a class record"))}
          <button class="outline" data-cs="start">${l("从本课题目开始","Play from this class")}</button></div>
        <div class="resourceLinks"><button class="link" data-cs="download">${icon("save",16)}${l("下载完整 MP3","Download full MP3")}</button>
        ${OralRecorder.button()}${resource(41,l("时间戳文字稿","Timestamped script"))}${resource(42,l("同步字幕 LRC","LRC captions"))}</div>
        <div id="csLines">${lines()}</div></div>`,"","phones");
  }
  function sync(){
    if(!player)return;
    const t=player.currentTime;
    let lo=0,hi=timeline.length;
    while(lo+1<hi){
      const i=(lo+hi)>>1;
      if(timeline[i].start<=t)lo=i;else hi=i;
    }
    const next=timeline[lo],list=$("#csLines");
    if(current.session!==next.session){
      current=next;$("#csClass").value=next.session.id;list.innerHTML=lines();
    }else current=next;
    const active=list.querySelector('[data-cs-at="'+next.start+'"]');
    if(active&&!active.hasAttribute("aria-current")){
      list.querySelector("[aria-current]")?.removeAttribute("aria-current");
      active.setAttribute("aria-current","true");
    }
  }
  function playAt(t){
    player.currentTime=t;
    player.play().catch(()=>{});
    sync();
  }
  function mount(){
    player=$("#csTrack");
    player.src=getSound(track);player.currentTime=current.start;
    player.ontimeupdate=sync;
    $("#csClass").onchange=e=>{
      select(e.target.value);$("#csLines").innerHTML=lines();
      player.currentTime=current.start;sync();
    };
    $("#classAudioLab").onclick=e=>{
      const b=e.target.closest("button");
      if(!b)return;
      if(b.dataset.csAt!==undefined)playAt(+b.dataset.csAt);
      if(b.dataset.cs==="start")playAt(current.session.start);
      if(b.dataset.cs==="download")openLocal(getSound(track),track.mp3);
    };
    sync();
  }
  function dispose(){
    if(player){player.ontimeupdate=null;player.pause();player=null;}
  }
  function recordingContext(){
    return current.id?{key:"f:"+current.id,title:referenceFor(current.id).text}:
      {key:"atlas:"+current.group.question,title:questions[current.group.question][1]};
  }
  function referenceFor(id){
    const entry=byItem.get(id);
    if(!entry)return null;
    const next=timeline[timeline.indexOf(entry)+1];
    return {start:entry.start,end:next?.start??duration,text:entry.group.lines.find(line=>line[0]===id)[2]};
  }
  return {open,share,visit,itemLink,page,mount,dispose,recordingContext,referenceFor};
})();
