"use strict";

const PlaceLesson = (() => {
  const l = localise;
  const lessons = [...speaking.lessons].sort((a,b)=>b.date.localeCompare(a.date));
  const latest = lessons[0];
  let selected = latest;
  const idsFor = lesson => lesson.groups.flatMap(group=>group.ids);
  const keys = ids => ids.map(id=>"f:"+id);
  const owner = new Map(lessons.flatMap(lesson=>idsFor(lesson).map(id=>[id,lesson])));
  const items = [...owner.keys()].map(id=>feedbackById.get(id));
  const title = (lesson=selected) => l(...lesson.title);
  const count = lesson => idsFor(lesson).length;
  function selectDay(day){
    selected=lessons.find(lesson=>lesson.date===day)||latest;
  }
  function visit(day){
    selectDay(day);
    if(["http:","https:"].includes(location.protocol)){
      const url=new URL(location.pathname,location.origin);
      url.search=new URLSearchParams({lang:l("zh","en"),tab:"oral",view:"placelesson",day:selected.date});
      history.replaceState(null,"",url);
    }
    if(modal.open)modal.close();
    modes.oral="placelesson";
    navigate("oral");
  }
  function source(item){
    const raw=safe(item.raw).replace(/~~([^~]+)~~/g,"<del>$1</del>");
    return `<p class="fine">${l("老师的课堂批注","Teacher’s note")} · ${safe(item.id)}</p><blockquote lang="en">${raw}</blockquote>
      <p class="fine">${l("复习用法","Practice wording")}</p><p class="keyLine" lang="en">${safe(item.fix)}</p><p>${safe(l(...item.tip))}</p>
      <p><b>${l("换题例句","Practice example")}</b>　<span lang="en">${safe(item.example)}</span></p>`;
  }
  function practiceCard(item){
    const lesson=owner.get(item.id);
    return `<p class="fine"><time datetime="${lesson.date}">${lesson.date}</time> · ${safe(tr(item.group))}</p>
      <h3 class="prompt" lang="en">${safe(item.cue)}</h3><details><summary>${l("看老师的批注与参考说法","Reveal the teacher’s note and example")}</summary>${source(item)}</details>`;
  }
  function row(id){
    const item=feedbackById.get(id), key=fixKey(item), attempt=last.get(key);
    const status=attempt ? " · "+(passed(attempt)?l("已掌握","Mastered"):l("还要练","Practise again")) : "";
    const media=selected.audioWords.filter(([target])=>target===id).map(([,n])=>{
      const word=placePack.words.find(w=>w.n===n);
      return action("place",icon("phones",16)+safe(word.en),"z:lex:"+n);
    }).join("");
    const dictionary=(selected.dictionaryLinks[id]||[]).map(([word,url])=>
      `<a class="link" href="${safe(url)}" target="_blank" rel="noopener noreferrer">${l("词典原声","Dictionary audio")} · ${safe(word)}</a>`).join("");
    return `<details class="usage" data-lesson-item="${id}"><summary><span lang="en">${safe(item.fix)}</span><small>${status}</small></summary>
      ${source(item)}<div class="inline">${action("one",l("开口重说","Say it again"),key,"outline")}${media}${dictionary}${ClassShadow.itemLink(id)}</div></details>`;
  }
  function transfer(){
    return selected.transfer.map(({chapter,question,key,hint})=>{
      const drill=key?action("one",l("到题库重答并存文字稿","Answer a bank question and save a transcript"),key):"";
      if(question){
        const [part,prompt]=classShadowBank.questions[question];
        const session=idsFor(selected)[0].split("-")[0];
        return `<article class="lessonPrompt"><h3 lang="en">Part ${part} · ${safe(prompt)}</h3>
          <p>${safe(l(...hint))}</p><div class="inline">${action("classShadow",l("听题目与本课示范","Hear the question and class examples"),session+"/"+question,"outline")}
          ${drill||`<a href="${safe(ClassShadow.bankUrl(question))}" class="link" target="_blank" rel="noopener">${l("打开题库原题","Open the bank question")}</a>`}</div></article>`;
      }
      const i=placePack.chapters.findIndex(c=>c.id===chapter), sample=placePack.chapters[i];
      return `<article class="lessonPrompt"><h3 lang="en">Part ${chapter[0]} · ${safe(sample.question)}</h3>
        <p>${safe(l(...hint))}</p><div class="inline">${action("place",l("听原速回答","Hear the sample"),"z:place:"+(i+1),"outline")}
        ${drill}</div></article>`;
    }).join("");
  }
  function page(){
    const all=keys(idsFor(selected));
    const completed=all.filter(key=>passed(last.get(key))).length, pending=due(all,last);
    const repeats=selected.prior.map(([current,old,reason])=>{
      const item=feedbackById.get(current);
      return `<li><b lang="en">${safe(item.fix)}</b>　${action("one",l("上次批注","Earlier note")+" · "+old,"f:"+old,"link")}${reason?`<p>${safe(l(...reason))}</p>`:""}</li>`;
    }).join("");
    const groups=selected.groups.map(group=>
      `<section class="lessonGroup"><h3>${safe(l(...group.label))} · ${group.ids.length}</h3>${group.ids.map(row).join("")}</section>`
    ).join("");
    const dates=lessons.map(lesson=>lesson===selected
      ? `<b aria-current="date">${lesson.date}</b>`
      : action("placeLesson",lesson.date,lesson.date,"link")).join("");
    return `<nav class="resourceLinks" aria-label="${l("课堂日期","Lesson dates")}">${dates}</nav>`+
      box(l("这次课练了什么","What came up in class"),
        `<p><time datetime="${selected.date}">${selected.date}</time> · ${safe(l(...selected.scope))}</p>
        <p>${safe(l(...selected.summary))}</p>${action("classShadow",l("听本课题目与纠错示范","Hear this lesson’s questions and corrections"),idsFor(selected)[0].split("-")[0],"outline")}<h3>${l("和之前的课堂对照","Connections with earlier lessons")}</h3>
        <ul>${repeats}</ul><div class="inline">${offer("口语课堂 · 重复表达",keys(selected.drill),l("先练这 "+selected.drill.length+" 项","Practise these "+selected.drill.length+" targets"),"primary",selected.drill.length,true)}</div>`,"","wave")+
      box(l("老师的 "+all.length+" 条批注",all.length+" notes from the teacher"),
        `<p class="fine">${l("自己重说并标记掌握","Self-rated as mastered")} <b>${completed}/${all.length}</b></p>${groups}`,
        pending.length?offer("口语课堂 · 逐条重说",pending,l("复练待掌握项","Practise remaining items"),"outline",pending.length,true):"","list")+
      box(l("用本课表达换题说","Use the expressions in three answers"),
        `<p>${l("每题选一两处本课表达。先独立回答，再听范例，最后只看关键词重答。","Choose one or two lesson targets per question. Answer once unaided, listen to the sample, then try again from keywords.")}</p>${transfer()}`,"","target");
  }
  return {lessons,latest,title,count,visit,selectDay,get day(){return selected.date;},page,practiceCard,items};
})();
