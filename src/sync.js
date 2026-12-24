"use strict";
// Only new sessions are synced. Reference material, language and drafts stay outside this protocol.
const hosted = document.documentElement.hasAttribute("data-sites");
const collections = ["packs","rounds","study"];
const cloud = {state:"checking",account:null,dirty:new Map(),busy:false,again:false,timer:0,needRender:false};
const progressKey=()=>cloud.account?STORAGE+"-account-"+cloud.account:STORAGE;
const changeKey=c=>c.kind+":"+c.id;
function trackChanges(before,after){
  if(!cloud.account)return;
  for(const kind of collections){
    const old=new Map(before[kind].map(t=>[t.id,t]));
    for(const record of after[kind]){
      if(JSON.stringify(old.get(record.id))!==JSON.stringify(record)){
        const c={kind,id:record.id,record};cloud.dirty.set(changeKey(c),c);
      }
      old.delete(record.id);
    }
    for(const id of old.keys()){
      const c={kind,id,record:null};cloud.dirty.set(changeKey(c),c);
    }
  }
  cloud.state="pending";
  showSync();
  queueSync(450);
}
function saveState(){
  const saved=cloud.account?{...db,pending:[...cloud.dirty.keys()]}:db;
  localStorage.setItem(progressKey(),JSON.stringify(saved));
}
function pendingFrom(cache,records){
  const out=new Map();
  for(const key of cache.pending||[]){
    const [kind,id]=key.split(":");
    if(!collections.includes(kind))continue;
    out.set(key,{kind,id,record:records[kind].find(r=>r.id===id)||null});
  }
  return out;
}
function withPending(remote,changes){
  const result=empty();
  for(const kind of collections){
    const rows=new Map(remote[kind].map(r=>[r.id,r]));
    for(const c of changes.values()){
      if(c.kind!==kind)continue;
      if(c.record===null) rows.delete(c.id);
      else rows.set(c.id,c.record);
    }
    result[kind]=[...rows.values()];
  }
  return validate(result);
}
function guestMerge(records,guest){
  const next=empty();
  for(const kind of collections){
    const known=new Set(records[kind].map(r=>r.id));
    next[kind]=records[kind].concat(guest[kind].filter(r=>!known.has(r.id)));
  }
  return validate(next);
}
function showSync(){
  const area=$("#sync");
  if(!area||!hosted)return;
  area.hidden=false;
  const action=(label)=>'<button type="button" class="link" data-a="syncNow">'+label+'</button>';
  const back=encodeURIComponent(location.pathname+location.search);
  const sign=(out,label)=>'<a target="_top" href="/sign'+(out?'out':'in')+'-with-chatgpt?return_to='+back+'">'+label+'</a>';
  const labels={
    checking:["正在连接","Connecting"],pending:["等待同步","Changes pending"],working:["同步中","Syncing"],
    ok:["已同步","Synced"],offline:["暂时无法同步","Sync unavailable"],guest:["访客 · 进度保存在本机","Guest · Saved locally"],
    changed:["账号已变化，请刷新","Account changed. Reload to continue."]
  };
  const name=localise(...labels[cloud.state]);
  area.dataset.state=cloud.state;
  area.innerHTML='<span>'+name+'</span>'+
    (cloud.state==="guest"?sign(false,localise("登录 ChatGPT 同步进度","Sign in with ChatGPT to sync")):
      cloud.state==="changed"?'<a href="'+safe(location.pathname+location.search)+'">'+localise("刷新","Reload")+'</a>':
      cloud.state==="checking"?"":action(localise("立即同步","Sync now"))+
      (cloud.account?sign(true,localise("退出","Sign out")):""));
}
function queueSync(ms){
  clearTimeout(cloud.timer);
  cloud.timer=setTimeout(()=>syncProgress(),ms);
}
function syncRefresh(){
  if(!cloud.needRender)return;
  if(modal.open||(typeof Shadow!=="undefined"&&Shadow.isBusy())||$("main input:focus, main textarea:focus, main select:focus")||
      $$("main audio").some(a=>!a.paused)||!audio.paused)return;
  cloud.needRender=false;
  render();
}
async function syncRequest(changes){
  const r=await fetch("/api/progress",{
    cache:"no-store",credentials:"same-origin",signal:AbortSignal.timeout(18000),
    ...(changes?{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({account:cloud.account,changes})}:{})
  });
  if(!r.ok)throw Error("sync "+r.status);
  return r.json();
}
function uploadBatch(){
  const rows=[];let bytes=0;
  for(const c of cloud.dirty.values()){
    const n=new TextEncoder().encode(JSON.stringify(c)).length;
    if(rows.length>=40||bytes+n>1750000)break;
    rows.push(c);bytes+=n;
  }
  if(!rows.length)throw Error("A record exceeds the upload limit.");
  return rows;
}
async function syncProgress(manual=false){
  if(!hosted||cloud.state==="changed")return;
  if(cloud.busy){cloud.again=true;return;}
  cloud.busy=true;
  if(cloud.account&&(cloud.dirty.size||manual)){cloud.state="working";showSync();}
  try{
    let remote=await syncRequest();
    if(cloud.account && remote.account!==cloud.account){cloud.state="changed";return;}
    if(!remote.account){cloud.state="guest";try{sessionStorage.removeItem("ielts-merge-guest");}catch{}return;}
    if(!/^[a-f0-9]{64}$/.test(remote.account))throw Error("Unexpected account");
    if(!cloud.account){
      // A deep link can open a question before the identity request completes. Keep its draft in place.
      if(modal.open&&!$("#selfNote")&&!$("#tryAnswer")&&!$("#checkAnswer")){queueSync(1500);return;}
      const guest=db;
      let cached;
      try { cached=JSON.parse(localStorage.getItem(STORAGE+"-account-"+remote.account)||"null"); } catch{}
      const pending=cached?pendingFrom(cached,validate(cached)):new Map();
      const ready=withPending(validate(remote.records),pending);
      cloud.account=remote.account;cloud.dirty=pending;db=ready;cloud.needRender=true;
      last=lastAttempts(withReview(db.study));
      // A sign-in from this device opts into carrying its guest sessions over once.
      let move=false;
      try{move=sessionStorage.getItem("ielts-merge-guest")==="yes";sessionStorage.removeItem("ielts-merge-guest");}catch{}
      if(move&&collections.some(k=>guest[k].length)){
        const merged=guestMerge(ready,guest);
        trackChanges(ready,merged);db=merged;
        saveState();
        localStorage.removeItem(STORAGE);
      }
    }
    let wrote=false;
    while(cloud.dirty.size){
      const batch=uploadBatch();
      const ack=await syncRequest(batch);
      if(ack.account!==cloud.account||ack.accepted!==batch.length)throw Error("Unconfirmed sync");
      for(const c of batch)if(cloud.dirty.get(changeKey(c))===c)cloud.dirty.delete(changeKey(c));
      wrote=true;
    }
    if(wrote)remote=await syncRequest();
    if(remote.account!==cloud.account){cloud.state="changed";return;}
    const fresh=withPending(validate(remote.records),cloud.dirty);
    if(JSON.stringify(fresh)!==JSON.stringify(db)){db=fresh;cloud.needRender=true;}
    if(!storageProblem)saveState();
    cloud.state=cloud.dirty.size?"pending":"ok";
    if(manual)toast(localise("进度已同步","Progress synced"));
  }catch{
    cloud.state="offline";
    if(manual)toast(localise("暂时无法同步，稍后会重试。","Sync unavailable. We’ll retry shortly."));
  }finally{
    cloud.busy=false;showSync();syncRefresh();
    if(cloud.again){cloud.again=false;queueSync(600);}
  }
}
function startSync(){
  if(!hosted)return;
  showSync();syncProgress();
  document.addEventListener("click",e=>{
    if(e.target.closest('[data-a="syncNow"]'))syncProgress(true);
    if(e.target.closest('a[href^="/signin-with-chatgpt"]')){
      try{sessionStorage.setItem("ielts-merge-guest","yes");}catch{}
    }
  });
  modal.addEventListener("close",syncRefresh);
  window.addEventListener("online",()=>syncProgress());
  document.addEventListener("visibilitychange",()=>{if(!document.hidden||cloud.dirty.size)syncProgress();});
  setInterval(()=>{if(!document.hidden&&cloud.state!=="guest")syncProgress();},45000);
}

function syncExplanation(){
  const text=cloud.account?
    localise("当前账号的已保存练习、笔记和口语文字稿会跨设备同步。删除记录也会同步。换设备前请确认顶部显示「已同步」。",
      "Your saved attempts, notes and transcripts sync across devices signed in to the same account. Deletions sync too. Check for Synced before changing devices."):
    localise("访客无需登录即可查看资料和练习。进度只存在当前浏览器。使用本页的登录链接后，访客练习会合并到你的账号。",
      "Browse and practise as a guest without signing in. Progress stays in this browser. Signing in from here merges guest attempts into your account.");
  return "<h3>"+localise("进度同步","Progress sync")+"</h3><p>"+text+"</p><p>"+
    localise("要接续离线版的新增记录，请在原页面导出 JSON，再在此页合并备份。","To carry over additional offline progress, export the JSON backup from the old page and merge it here.")+"</p>";
}
