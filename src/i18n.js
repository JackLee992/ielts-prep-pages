"use strict";
// Content IDs, answer keys and learner input are independent of the display language.
const languageKey = "ielts-interface-language";
let english = false;
const localise = (zh,en) => english ? en : zh;
const tr = value => english && Object.hasOwn(englishText,value) ? englishText[value] : value;
let reverseLabels;
function canonicalLabel(label){
  const day=/^Speaking plan · Day (\d+)$/.exec(label);
  if(day)return "口语计划 · 第 "+day[1]+" 天";
  if(typeof englishText==="undefined")return label;
  reverseLabels??=new Map(Object.entries(englishText).filter(([k,v])=>k && v).map(([k,v])=>[v,k]));
  return reverseLabels.get(label)??label;
}
function displayLabel(label){
  const day=/^口语计划 · 第 (\d+) 天$/.exec(label);
  if(day)return localise(label,"Speaking plan · Day "+day[1]);
  return tr(label);
}
function packLabel(pack){
  return ["set0","set1","retry","nouns","write","writeall","final","recent","stubborn","towns","townretry","townfocus","townblind","alphabet","contrast","clocktime","calendardates"].includes(pack.id)?tr(pack.name):pack.name;
}
function initLanguage(){
  let saved;
  try { saved=localStorage.getItem(languageKey); } catch {}
  const link=new URLSearchParams(location.search).get("lang");
  english=(["zh","en"].includes(link)?link:saved)==="en";
  updateLanguage();
}
function updateLanguage(){
  document.documentElement.lang=localise("zh-CN","en-GB");
  const notice=$("#sync");
  notice.hidden=false;
  notice.innerHTML="<span>"+localise("访客 · 仅保存在本机","Guest · Saved locally")+"</span>"+
    '<a href="https://ielts-prep-lab-7.s419505080.chatgpt.site/?lang='+localise("zh","en")+'" rel="noopener noreferrer">'+localise("前往同步主站","Go to the main site")+' ↗</a>';
  document.title=localise("雅思备考 · 听说读写","IELTS Prep · Listening, Reading, Speaking and Writing");
  $("footer [data-a=oralRecord]").textContent=localise("录音复盘","Record and review");
  $("footer [data-a=help]").textContent=tr("统计说明");
  $("footer [data-a=manage]").textContent=localise("本机数据与备份","Local data and backups");
}
function languageButton(){
  const label=localise("Switch to English","切换到中文");
  const globe='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>';
  return btn("language",globe+localise("English","中文"),"languageBtn",'lang="'+localise("en","zh-CN")+'" title="'+label+'" aria-label="'+label+'"');
}
function switchLanguage(){
  const inDrill=modal.open&&!!$("#selfNote");
  const draft=inDrill?$("#selfNote").value:null;
  const ticks=inDrill?$$(".checks input").map(x=>x.checked):[];
  const clock=$("#clock")?.textContent;
  const recallShown=inDrill && $("#recallAnswer")?.hidden===false;
  const expanded=root=>Array.from(root.querySelectorAll("details"),x=>x.open);
  const restore=(root,flags)=>root.querySelectorAll("details").forEach((d,i)=>{if(i<flags.length)d.open=flags[i];});
  const mainDetails=expanded($("#main")), drillDetails=expanded(modal);
  const readingY=$("#rdPassage")?.scrollTop;
  const mainY=window.scrollY, bodyY=$(".modalbody")?.scrollTop;
  const segment=$("#segment")?.dataset.n;
  const playing=$$("main audio").map(a=>({time:a.currentTime,active:!a.paused}));
  english=!english;
  const lang=localise("zh","en");
  try { localStorage.setItem(languageKey,lang); } catch {}
  // Explicit lesson links override the saved preference only for this page.
  try {
    const url=new URL(location.href);
    if(url.searchParams.has("lang")){
      url.searchParams.set("lang",lang);
      history.replaceState(null,"",url.href);
    }
  }catch{}
  updateLanguage();
  showSync();
  render();
  restore($("#main"),mainDetails);
  if(readingY)$("#rdPassage").scrollTop=readingY;
  $$("main audio").forEach((a,i)=>{
    if(playing[i]?.time)a.currentTime=playing[i].time;
    if(playing[i]?.active)a.play().catch(()=>{});
  });
  if(inDrill){
    const key=drill.keys[drill.index];
    selfPractice(safe(displayLabel(drill.label))+"　"+(drill.index+1)+" / "+drill.keys.length,key);
    $("#selfNote").value=draft;
    if(recallShown)ReadingRecall.reveal(false);
    if(key.startsWith("q:"))WritingWorkshop.updateCount();
    $$(".checks input").forEach((x,i)=>x.checked=ticks[i]);
    if(clock&&$("#clock"))$("#clock").textContent=clock==="时间到"||clock==="Time’s up"?tr("时间到"):clock;
    if(segment)for(let i=1;i<Number(segment);i++)literacyAction("nextSegment",key.slice(2));
    restore(modal,drillDetails);
    $(".modalbody").scrollTop=bodyY;
  }
  if(!$("#dock").hidden)stop();
  window.scrollTo({top:mainY,behavior:"instant"});
  $(inDrill?"#modal .languageBtn":"#nav .languageBtn").focus({preventScroll:true});
}
const lessonTabs={calendar:["times","dates","datereview"],towns:["contrast","alphabet","townretry","townfocus","townblind","towns"],oral:["fix","placelesson","classaudio","place","questions","bank","plan"],writing:["cards","workshop","letters","audio","quick","teacher","stems","tasks","plan"],reading:["recall","review","g","b","l","j","c","index","history"],words:["latest","stubborn","recent","all","retest","second","final","errors","original"],history:["all","yaquan"]};
function openLesson(){
  const url=new URL(location.href),dest=url.searchParams.get("tab"),view=url.searchParams.get("view");
  if(Object.hasOwn(pages,dest)||dest==="words"||dest==="towns"||dest==="calendar"||dest==="errors"||dest==="shadow"){
    tab=dest;
    if(lessonTabs[dest]?.includes(view))modes[dest]=view;
    if(dest==="oral" && view==="place")Place.open(url.searchParams);
    if(dest==="oral" && view==="placelesson")PlaceLesson.selectDay(url.searchParams.get("day"));
    if(dest==="oral" && view==="classaudio")ClassShadow.open(url.searchParams);
    if(dest==="writing")WritingWorkshop.open(view,url.searchParams);
    if(dest==="reading" && modes.reading==="recall")ReadingRecall.open(url.searchParams);
    if(dest==="reading" && modes.reading==="review")ReadingReview.open(url.searchParams);
    if(dest==="calendar" && modes.calendar==="times")CalendarPractice.selectDay(url.searchParams.get("day"));
    if(dest==="shadow")ShadowReview.open(url.searchParams);
    if(dest==="history"&&modes.history==="yaquan")YaquanHistory.open(url.searchParams);
  }
  render();
  if(tab==="reading"&&modes.reading==="review"&&(url.hash==="#rdCauses"||url.searchParams.has("item"))){
    $(url.hash==="#rdCauses"?"#rdCauses":"#rdCard")?.scrollIntoView({block:"start"});
  }
  const question=url.searchParams.get("question");
  const correction=url.searchParams.get("correction");
  if(tab==="oral" && questionByKey.has(question))startQueue(tr("口语题库"),[question],1,true);
  else if(tab==="oral"&&modes.oral==="fix"&&feedbackById.has(correction))startQueue(tr("课堂纠错"),["f:"+correction],1,true);
}
function lessonButton(key=""){
  if(!["http:","https:"].includes(location.protocol))return "";
  return action("copyLesson",localise("复制英文链接","Copy lesson link"),key,"link lessonLink");
}
async function copyLesson(key){
  const url=new URL(location.pathname,location.origin);
  url.searchParams.set("lang","en");
  url.searchParams.set("tab",tab);
  if(modes[tab])url.searchParams.set("view",modes[tab]);
  if(tab==="oral" && modes.oral==="place" && !key)Place.link(url.searchParams);
  if(tab==="oral" && modes.oral==="placelesson")url.searchParams.set("day",PlaceLesson.day);
  if(tab==="oral" && modes.oral==="classaudio")ClassShadow.share(url.searchParams);
  if(tab==="writing" && ["workshop","letters"].includes(modes.writing))WritingWorkshop.share(url.searchParams,key);
  if(tab==="reading" && modes.reading==="recall")ReadingRecall.share(url.searchParams);
  if(tab==="reading" && modes.reading==="review")ReadingReview.share(url.searchParams);
  if(tab==="calendar" && modes.calendar==="times")url.searchParams.set("day",CalendarPractice.reviewDay);
  if(tab==="shadow")ShadowReview.share(url.searchParams);
  if(tab==="history"&&modes.history==="yaquan")YaquanHistory.share(url.searchParams);
  if(questionByKey.has(key))url.searchParams.set("question",key);
  try {
    await navigator.clipboard.writeText(url.href);
    const b=$(key?"dialog .lessonLink":"main .lessonLink");
    if(b){
      b.textContent=localise("链接已复制","Link copied");
      setTimeout(()=>b.textContent=localise("复制英文链接","Copy lesson link"),2200);
    }
  } catch { window.prompt(localise("复制这个英文练习链接","Copy this English lesson link"),url.href); }
}
