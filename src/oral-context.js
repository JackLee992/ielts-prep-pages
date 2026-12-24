"use strict";

const OralContext=(()=>{
  let sent="",exampleAudio=null,exampleTrack="",exampleEnd=0;
  function pageURL(params){
    const address=["http:","https:"].includes(location.protocol)
      ?new URL(location.pathname,location.origin):new URL("https://jacklee992.github.io/ielts-prep-pages/");
    address.search=params.toString();return address.href;
  }
  function get(){
    const lang=localise("zh","en"),p=new URLSearchParams({lang,tab});
    if(modes[tab])p.set("view",modes[tab]);
    const k=modal.open&&$("#selfNote")&&drill?.keys[drill.index];
    let key="page:"+tab+(modes[tab]?":"+modes[tab]:""), title=$("#main h1")?.textContent||"IELTS Prep";
    let hasReference=false;
    if(k&&k.startsWith("s:")&&questionByKey.has(k)){
      key=k;title=questionByKey.get(k).q;p.set("tab","oral");p.set("view","questions");p.set("question",k);
    }else if(k&&k.startsWith("f:")&&feedbackById.has(k.slice(2))){
      key=k;const id=k.slice(2);title=ClassShadow.referenceFor(id)?.text||feedbackById.get(id).raw;
      hasReference=!!ClassShadow.referenceFor(id);p.set("tab","oral");p.set("view","fix");p.set("correction",id);
    }else if(tab==="oral"&&modes.oral==="place"){
      Place.link(p);const item=Place.recordingContext();key=item.key;title=item.title;hasReference=true;
    }else if(tab==="oral"&&modes.oral==="classaudio"){
      ClassShadow.share(p);const item=ClassShadow.recordingContext();key=item.key;title=item.title;hasReference=true;
    }else if(tab==="oral"&&modes.oral==="placelesson"){
      p.set("day",PlaceLesson.day);key="class:"+PlaceLesson.day;title=PlaceLesson.title();
    }else if(tab==="shadow"){
      ShadowReview.share(p);
      const clip=Shadow.current();
      if(clip){key=clip.key;title=clip.title;hasReference=clip.hasReference;}
      else key="page:shadow:"+p.get("view")+(p.has("date")?":"+p.get("date"):"");
    }
    return {key,title:title.trim().slice(0,350),url:pageURL(p),lang,hasReference};
  }
  function notify(){
    const bridge=window.webkit?.messageHandlers?.ieltsPractice;
    if(!bridge)return;
    const ctx=get(),encoded=JSON.stringify(ctx);
    if(encoded!==sent){sent=encoded;bridge.postMessage({...ctx,action:"context"});}
  }
  function pause(){
    if(typeof Place!=="undefined")Place.pauseReference();
    if(tab==="shadow")Shadow.current()?.pause();
    if(exampleAudio)exampleAudio.pause();
    document.querySelectorAll("audio,video").forEach(el=>{
      if(!el.paused && !el.closest("#oralRecorder"))el.pause();
    });
    if(playKey)stop();
  }
  function play(e){
    const ctx=e.detail?.key?e.detail:get();
    if(!ctx.hasReference)return;
    if(modal.open&&ctx.key.startsWith("f:")){
      const part=ClassShadow.referenceFor(ctx.key.slice(2));
      if(!part)return;
      if(!exampleAudio){
        exampleAudio=new Audio();
        exampleAudio.ontimeupdate=()=>{if(!exampleAudio.seeking&&exampleAudio.currentTime>=exampleEnd)exampleAudio.pause();};
      }
      if(exampleTrack!==part.track.id){
        exampleAudio.src=getSound(part.track);
        exampleTrack=part.track.id;
      }
      exampleEnd=part.end;exampleAudio.currentTime=part.start;exampleAudio.play().catch(()=>{});return;
    }
    if(tab==="shadow"){
      const clip=Shadow.current();
      if(clip?.key===ctx.key)clip.play();
      return;
    }
    if($("#placeLab")){Place.playReference();return;}
    const el=$("#csTrack")||document.querySelector("main audio");
    if(el){if(el.ended)el.currentTime=0;el.play().catch(()=>{});}
  }
  document.addEventListener("ielts-pause-reference",pause);
  document.addEventListener("ielts-play-reference",play);
  for(const event of ["click","change","close","timeupdate"])document.addEventListener(event,()=>{
    if(window.webkit?.messageHandlers?.ieltsPractice)queueMicrotask(notify);
  },true);
  window.addEventListener("load",notify);
  return {get,notify};
})();
