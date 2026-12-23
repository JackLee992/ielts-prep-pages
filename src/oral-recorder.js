"use strict";

const OralRecorder = (() => {
  const l = (zh,en) => localise(zh,en);
  const button = () => action("oralRecord",l("录音复盘","Record and review"),"","outline");
  let activeDialog = null;
  let connection = null;

  function database(){
    if(connection)return connection;
    connection = new Promise((resolve,reject)=>{
      const request = indexedDB.open("ielts-oral-recordings",1);
      let blocked=false;
      request.onblocked=()=>{ blocked=true; reject(Error("storage blocked")); };
      request.onupgradeneeded = () => {
        const db = request.result;
        const takes = db.createObjectStore("takes",{keyPath:"id"});
        takes.createIndex("exercise","key");
        db.createObjectStore("audio");
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        if(blocked){ db.close(); return; }
        db.onversionchange = () => { db.close(); connection = null; };
        resolve(db);
      };
    }).catch(error=>{ connection = null; throw error; });
    return connection;
  }
  async function transaction(names,mode,work){
    const db = await database();
    return new Promise((resolve,reject)=>{
      const tx = db.transaction(names,mode);
      let request;
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = tx.onerror = () => reject(tx.error || Error("storage"));
      try { request=work(tx); }
      catch(error){ tx.abort(); reject(error); }
    });
  }
  const listTakes = key => transaction("takes","readonly",tx=>{
    const store = tx.objectStore("takes");
    return key ? store.index("exercise").getAll(key) : store.getAll();
  });
  const readAudio = id => transaction("audio","readonly",tx=>tx.objectStore("audio").get(id));
  const saveTake = (entry,blob) => transaction(["takes","audio"],"readwrite",tx=>{
    tx.objectStore("takes").put(entry);
    tx.objectStore("audio").put(blob,entry.id);
  });
  function saveChanges(id,changes){
    return transaction("takes","readwrite",tx=>{
      const store = tx.objectStore("takes"), request = store.get(id);
      request.onsuccess = () => {
        if(!request.result){ tx.abort(); return; }
        store.put(Object.assign(request.result,changes));
      };
      return request;
    });
  }

  function microphoneError(error){
    if(["NotAllowedError","SecurityError"].includes(error?.name))
      return l("麦克风权限未开启。请在浏览器的网站权限中允许使用麦克风。","Microphone permission was denied. Allow microphone access in the browser’s site settings.");
    if(["NotFoundError","DevicesNotFoundError"].includes(error?.name))
      return l("没有找到麦克风。请连接麦克风后重试。","No microphone was found. Connect a microphone and try again.");
    if(["NotReadableError","AbortError"].includes(error?.name))
      return l("麦克风暂时无法使用。请检查输入设备后重试。","The microphone is unavailable. Check your input device and try again.");
    return l("无法开始录音。请检查麦克风并重试。","Recording could not start. Check the microphone and try again.");
  }
  function makeRecorder(stream){
    const formats = ["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus","audio/webm"];
    for(const mimeType of formats){
      if(!MediaRecorder.isTypeSupported?.(mimeType))continue;
      try { return new MediaRecorder(stream,{mimeType}); } catch {}
    }
    return new MediaRecorder(stream);
  }
  function extension(type){
    const mime = (type||"").toLowerCase().split(";")[0].trim();
    return ({"audio/mp4":"m4a","video/mp4":"mp4","audio/x-m4a":"m4a","audio/mpeg":"mp3",
      "audio/webm":"webm","video/webm":"webm","audio/ogg":"ogg","application/ogg":"ogg",
      "audio/aac":"aac","audio/wav":"wav","audio/wave":"wav","audio/x-wav":"wav","audio/flac":"flac"})[mime]
      || (/^audio\/[a-z0-9]+$/.test(mime)?mime.slice(6):"bin");
  }
  async function takeBlob(chunks,reportedType){
    const blob = new Blob(chunks,{type:chunks.find(chunk=>chunk.type)?.type||reportedType||""});
    if(!blob.size || extension(blob.type)!=="bin")return blob;
    if(!blob.arrayBuffer)return blob;
    const head = new Uint8Array(await blob.slice(0,12).arrayBuffer()), tag=String.fromCharCode(...head);
    let mime="";
    if(tag.slice(4,8)==="ftyp")mime="audio/mp4";
    else if(tag.startsWith("OggS"))mime="audio/ogg";
    else if(tag.startsWith("RIFF") && tag.endsWith("WAVE"))mime="audio/wav";
    else if(head[0]===0x1a && head[1]===0x45 && head[2]===0xdf && head[3]===0xa3)mime="audio/webm";
    return mime ? blob.slice(0,blob.size,mime) : blob;
  }
  function duration(ms){
    const n = Math.max(0,Math.floor(ms/1000));
    return Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
  }
  function contextURL(value){
    try {
      if(!value)return "";
      const url = new URL(value,location.href);
      if(["https:","http:"].includes(url.protocol) || (url.protocol==="file:" && location.protocol==="file:" && url.pathname===location.pathname))return url.href;
    } catch {}
    return "";
  }
  function download(blob,name){
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href=url; a.download=name; document.body.append(a);
    a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  const dateText = value => new Date(value).toLocaleString(l("zh-CN","en-GB"),{dateStyle:"medium",timeStyle:"medium"});
  const rating = value => value==="ok" ? l("已掌握","OK") : value==="again" ? l("还要练","Needs practice") : l("待复盘","Not reviewed");
  const modeName = value => value==="follow" ? l("跟着范音录","Shadow the sample") : l("独立录","Speak independently");
  function audioName(entry){
    const slug = entry.title.replace(/[^\p{L}\p{N} _.-]/gu,"").trim().slice(0,65) || "speaking";
    return slug+"-"+entry.created.replace(/[:.]/g,"-")+"."+extension(entry.type);
  }

  function open(input){
    const ctx = {...input};
    if(window.webkit?.messageHandlers?.ieltsPractice?.postMessage){
      window.webkit.messageHandlers.ieltsPractice.postMessage({...ctx,action:"record"});
      return;
    }
    if(activeDialog?.open){ activeDialog.focus(); return; }
    ctx.key = String(ctx.key||"oral");
    ctx.title = String(ctx.title||l("口语练习","Speaking practice"));
    ctx.url = contextURL(ctx.url);
    const hasReference = ctx.hasReference ?? !!document.querySelector("main audio, dialog[open] audio");
    const canRecord = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
    const dialog = document.createElement("dialog");
    dialog.id="oralRecorder"; dialog.setAttribute("aria-labelledby","orTitle");
    const control = (attr,label,cl="")=>`<button type="button" data-or="${attr}" class="${cl}">${label}</button>`;
    dialog.innerHTML = `<div class="orHead"><div><h2 id="orTitle">${l("录音复盘","Record and review")}</h2><p>${safe(ctx.title)}</p></div>
      ${control("close",l("关闭","Close"))}</div>
      <div class="orBody"><section class="orCapture" aria-label="${l("录制","Record")}">
      <label for="orMode">${l("录音方式","Recording mode")}</label><select id="orMode">
      ${hasReference?`<option value="follow">${modeName("follow")}</option>`:""}<option value="independent">${modeName("independent")}</option></select>
      ${hasReference?`<div class="orControls" id="orReference">${control("reference-play",l("播放范音","Play sample"))}${control("reference-pause",l("暂停范音","Pause sample"))}</div>`:""}
      <div class="orControls orTransport">${control("start",l("开始录音","Record"),"orPrimary")}${control("stop",l("停止并保存","Stop and save"))}<output id="orTimer" aria-live="off" hidden></output></div>
      <p class="orFine">${l("录音和笔记保存在本设备的浏览器中。","Recordings and notes are saved in this browser on this device.")}</p>
      <p id="orNotice" role="status" aria-live="polite"></p></section>
      <section class="orHistory"><h3>${l("我的录音","My recordings")}</h3>
      <div class="orFields"><label>${l("查看范围","Show recordings")}<select id="orScope"><option value="current">${l("本题","This exercise")}</option><option value="all">${l("所有题目","All exercises")}</option></select></label>
      <label>${l("选择录音","Choose a recording")}<select id="orHistory"></select></label></div>
      <div id="orReview" hidden><p id="orTakeTitle"></p><p id="orTakeInfo" class="orFine"></p>
      <audio controls preload="metadata" id="orPlayer" aria-label="${l("回听我的录音","Play my recording")}"></audio>
      <div class="orFields"><label>${l("复盘结果","Review status")}<select id="orRating"><option value="unrated">${rating("unrated")}</option><option value="again">${rating("again")}</option><option value="ok">${rating("ok")}</option></select></label>
      <a id="orLink" target="_blank" rel="noopener" hidden>${l("打开对应练习","Open this exercise")}</a></div>
      <label for="orNote">${l("复盘笔记","Review notes")}</label><textarea id="orNote" rows="3" maxlength="12000"></textarea>
      <div class="orControls">${control("save",l("保存复盘","Save review"))}${control("audio-export",l("下载这段录音","Download this recording"))}${control("discard",l("放弃未保存录音","Discard unsaved recording"))}</div></div>
      <div class="orControls">${control("notes-export",l("导出复盘笔记","Export review notes"))}</div></section></div>`;
    document.body.append(dialog); activeDialog=dialog;
    const $ = selector=>dialog.querySelector(selector);
    const cmd = name=>$('[data-or="'+name+'"]');
    const player=$("#orPlayer"), selector=$("#orHistory"), scope=$("#orScope"), mode=$("#orMode");
    const note=$("#orNote"), result=$("#orRating"), review=$("#orReview");
    let rows=[], selected=null, currentBlob=null, playerURL="", unsaved=null, edits={};
    const hasEdits=()=>Object.keys(edits).length>0;
    let phase="idle", session=null, timer=null, busy=false, closing=false, alive=true;
    const notify = msg=>{ if(alive)$("#orNotice").textContent=msg; };
    function reference(play){
      document.dispatchEvent(new CustomEvent(play?"ielts-play-reference":"ielts-pause-reference",{detail:ctx}));
    }
    function refresh(){
      const idle=phase==="idle", block=busy||!idle, recording=phase==="recording";
      cmd("start").disabled=block||!canRecord||!!unsaved;
      cmd("start").textContent = selected && selected.key===ctx.key ? l("再录一遍","Record another take") : l("开始录音","Record");
      cmd("stop").disabled=!recording;
      cmd("close").disabled=phase==="saving" || (busy && (hasEdits() || !!unsaved));
      mode.disabled=block||!hasReference;
      if(hasReference){
        $("#orReference").hidden=mode.value!=="follow";
        cmd("reference-play").disabled=busy||phase==="saving";
      }
      $("#orTimer").hidden=!recording;
      scope.disabled=block||!!unsaved;
      selector.disabled=block||!rows.length||!!unsaved;
      review.hidden=!selected;
      note.disabled=result.disabled=block;
      cmd("save").disabled=block||!selected||(!hasEdits()&&!unsaved);
      cmd("audio-export").disabled=block||!currentBlob;
      cmd("notes-export").disabled=block||!rows.length||!!unsaved;
      cmd("discard").hidden=!unsaved;
      cmd("discard").disabled=block;
    }
    function stopPlayback(){
      player.pause(); player.removeAttribute("src"); player.load();
      if(playerURL)URL.revokeObjectURL(playerURL);
      playerURL=""; currentBlob=null;
    }
    function display(entry,blob){
      stopPlayback();
      selected=entry||null; edits={};
      if(entry){
        $("#orTakeTitle").textContent=entry.title;
        $("#orTakeInfo").textContent=[dateText(entry.created),duration(entry.duration),modeName(entry.mode)].join(" · ");
        note.value=entry.note; result.value=entry.rating;
        const url=contextURL(entry.url), link=$("#orLink");link.hidden=!url;
        if(url)link.href=url;else link.removeAttribute("href");
        currentBlob=blob||null;
        if(currentBlob){playerURL=URL.createObjectURL(currentBlob);player.src=playerURL;}
      }
      refresh();
    }
    function options(){
      selector.replaceChildren();
      for(const entry of rows){
        const text=dateText(entry.created)+" · "+(scope.value==="all"?entry.title+" · ":"")+rating(entry.rating);
        selector.add(new Option(text,entry.id));
      }
      if(!rows.length)selector.add(new Option(l("暂无录音","No recordings yet"),""));
      if(selected && rows.some(entry=>entry.id===selected.id))selector.value=selected.id;
    }
    async function historyRows(prefer){
      const list=await listTakes(scope.value==="current"?ctx.key:null);
      if(!alive)return;
      rows=list.sort((a,b)=>b.created.localeCompare(a.created)||b.id.localeCompare(a.id));
      options();
      const entry=rows.find(item=>item.id===prefer)||rows[0];
      if(!entry){display(null);return;}
      const blob=await readAudio(entry.id);
      if(!alive)return;
      selector.value=entry.id;
      display(entry,blob);
    }
    async function persistReview(){
      if(!selected||(!hasEdits()&&!unsaved))return;
      const fields={...edits};
      if(unsaved){
        const item={...selected,...fields};
        await saveTake(item,unsaved.blob);
        selected=item; unsaved=null;
        await historyRows(item.id);
      }else{
        const stored=await saveChanges(selected.id,fields);
        Object.assign(selected,stored);edits={};
        note.value=selected.note;result.value=selected.rating;options();
      }
    }
    async function locked(task){
      if(!alive||busy)return;
      busy=true;refresh();
      try { await task(); }
      catch { notify(l("保存或读取失败。请检查本机存储空间后重试。","Could not read or save this item. Check the available storage and try again.")); }
      finally { busy=false; if(alive)refresh(); }
    }
    function freeMic(){
      clearInterval(timer);timer=null;
      if(session?.stream)session.stream.getTracks().forEach(track=>track.stop());
    }
    function cleanup(){
      if(!alive)return;
      alive=false;
      if(session?.recorder?.state==="recording"){try{session.recorder.stop();}catch{}}
      freeMic();stopPlayback();
      window.removeEventListener("pagehide",cleanup);
      dialog.remove(); if(activeDialog===dialog)activeDialog=null;
    }
    function dismiss(){
      if(dialog.open)dialog.close();
      cleanup();
    }
    async function close(){
      if(phase==="saving")return;
      if(busy){ if(!hasEdits()&&!unsaved)dismiss(); return; }
      if(phase==="recording"||phase==="stopping"){
        closing=true;if(phase==="recording")stop();return;
      }
      if(unsaved){
        notify(l("这段录音尚未保存。可重试保存、下载或放弃此段。","This take is unsaved. Retry saving, download it or discard it."));
        return;
      }
      if(phase==="requesting"){dismiss();return;}
      await locked(async()=>{await persistReview();dismiss();});
    }
    async function finish(capture){
      if(capture!==session)return;
      const elapsed=(capture.ended??performance.now())-capture.began;
      phase="saving";freeMic();session=null;
      if(!alive)return;
      refresh();
      const blob=await takeBlob(capture.chunks,capture.recorder.mimeType);
      if(!blob.size){
        phase="idle";closing=false;refresh();
        notify(l("没有收到录音数据，请检查麦克风后再试。","No audio was captured. Check the microphone and try again."));
        return;
      }
      const id=crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,"0")).join("");
      const entry={id,key:ctx.key,title:ctx.title,url:ctx.url,lang:ctx.lang||"",mode:capture.mode,
        created:capture.created,duration:Math.round(elapsed),type:blob.type,rating:"unrated",note:""};
      try {
        await saveTake(entry,blob);
      }catch{
        if(!alive)return;
        unsaved={blob};closing=false;phase="idle";display(entry,blob);
        notify(l("未能保存录音。可以下载此段，也可腾出空间后点“保存复盘”重试。","The take could not be saved. Download it, or free some space and press Save review to retry."));
        return;
      }
      if(!alive)return;
      phase="idle";
      if(closing){dismiss();return;}
      rows=[entry,...rows];options();selector.value=entry.id;display(entry,blob);
      notify(l("录音已保存。","Recording saved."));
    }
    function stop(){
      if(phase!=="recording"||!session)return;
      phase="stopping";session.ended=performance.now();refresh();
      notify(l("正在保存录音…","Saving recording…"));
      if(session.recorder.state!=="inactive")session.recorder.stop();
    }
    async function start(){
      if(busy||phase!=="idle"||!canRecord||unsaved)return;
      phase="requesting";refresh();
      try { await persistReview(); }
      catch { phase="idle";refresh();notify(l("请先保存当前复盘后再录音。","Save the current review before recording another take."));return; }
      let stream;
      try {
        if(!alive)return;
        player.pause();
        if(mode.value==="independent")reference(false);
        notify(l("等待麦克风权限…","Waiting for microphone access…"));
        stream=await navigator.mediaDevices.getUserMedia({audio:true});
        if(!alive){stream.getTracks().forEach(track=>track.stop());return;}
        const recorder=makeRecorder(stream);
        const capture={stream,recorder,mode:mode.value,created:new Date().toISOString(),began:performance.now(),chunks:[]};
        session=capture;
        recorder.ondataavailable=event=>{if(event.data.size)capture.chunks.push(event.data);};
        recorder.onstop=()=>finish(capture);
        recorder.onerror=()=>{if(phase==="recording")stop();};
        recorder.start();
        phase="recording";
        stream.getAudioTracks().forEach(track=>{track.onended=()=>{if(capture===session)stop();};});
        $("#orTimer").textContent="0:00";
        timer=setInterval(()=>{$("#orTimer").textContent=duration(performance.now()-capture.began);},500);
        refresh();notify(l("正在录音","Recording"));
      }catch(error){
        if(stream)stream.getTracks().forEach(track=>track.stop());
        session=null;phase="idle";
        if(alive){refresh();notify(microphoneError(error));}
      }
    }
    function exportNotes(){
      const text=rows.map(entry=>[entry.title,dateText(entry.created)+" · "+modeName(entry.mode)+" · "+duration(entry.duration),
        rating(entry.rating),entry.note,entry.url].filter(Boolean).join("\n")).join("\n\n");
      download(new Blob(["\uFEFF",text,"\n"],{type:"text/plain;charset=utf-8"}),"speaking-review-"+new Date().toISOString().slice(0,10)+".txt");
    }

    cmd("start").onclick=start;cmd("stop").onclick=stop;cmd("close").onclick=close;
    cmd("save").onclick=()=>locked(async()=>{await persistReview();notify(l("复盘已保存。","Review saved."));});
    cmd("audio-export").onclick=()=>{if(selected && currentBlob)download(currentBlob,audioName(selected));};
    cmd("notes-export").onclick=()=>locked(async()=>{await persistReview();await historyRows(selected?.id);exportNotes();});
    cmd("discard").onclick=()=>locked(async()=>{unsaved=null;display(null);await historyRows();notify(l("已放弃未保存录音。","Unsaved recording discarded."));});
    if(hasReference){
      cmd("reference-play").onclick=()=>{player.pause();reference(true);};
      cmd("reference-pause").onclick=()=>reference(false);
    }
    player.onplay=()=>{if(phase!=="idle"){player.pause();return;}reference(false);};
    mode.onchange=refresh;
    note.oninput=()=>{edits.note=note.value.trim();refresh();};
    result.onchange=()=>{edits.rating=result.value;refresh();};
    let currentScope=scope.value;
    scope.onchange=()=>locked(async()=>{
      const requested=scope.value;
      scope.value=currentScope;
      await persistReview();scope.value=requested;await historyRows(selected?.id);currentScope=requested;
    });
    selector.onchange=()=>locked(async()=>{
      const requested=selector.value;if(selected)selector.value=selected.id;
      await persistReview();const entry=rows.find(item=>item.id===requested);
      if(entry){const blob=await readAudio(entry.id);if(alive){selector.value=entry.id;display(entry,blob);}}
    });
    dialog.addEventListener("cancel",event=>{event.preventDefault();close();});
    dialog.addEventListener("close",cleanup,{once:true});
    window.addEventListener("pagehide",cleanup,{once:true});
    dialog.showModal();
    refresh();
    locked(async()=>{await historyRows();if(!canRecord)notify(l("此浏览器无法录音。请在支持麦克风的浏览器中通过 HTTPS 打开站点。","Recording is unavailable. Open the site over HTTPS in a browser with microphone support."));});
  }
  return {button,open};
})();
