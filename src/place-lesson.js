"use strict";

const PlaceLesson = (() => {
  const lesson = speaking.placeLesson;
  const l = localise;
  const keys = ids => ids.map(id => "f:"+id);
  const ids = lesson.groups.flatMap(group => group.ids);
  const items = ids.map(id=>feedbackById.get(id));
  const all = keys(ids);
  const title = () => l("12 月 21 日 · Place 课堂复盘","21 December · Place class review");
  function source(item){
    return `<p class="fine">${l("老师的课堂批注","Teacher’s note")}</p><blockquote lang="en">${safe(item.raw)}</blockquote>
      <p class="keyLine" lang="en">${safe(item.fix)}</p><p>${safe(l(...item.tip))}</p>
      <p><b>${l("换题例句","Practice example")}</b>　<span lang="en">${safe(item.example)}</span></p>`;
  }
  function practiceCard(item){
    return `<p class="fine"><time datetime="${lesson.date}">${lesson.date}</time> · Place · ${safe(tr(item.group))}</p>
      <h3 class="prompt" lang="en">${safe(item.cue)}</h3><details><summary>${l("看老师的批注与参考说法","Reveal the teacher’s note and example")}</summary>${source(item)}</details>`;
  }
  function row(id){
    const item=feedbackById.get(id), key=fixKey(item);
    const attempt=last.get(key);
    const status=attempt ? " · "+(passed(attempt)?l("已掌握","Mastered"):l("还要练","Practise again")) : "";
    const audio=lesson.audioWords.find(([target])=>target===id);
    const media=audio ? action("place",l("听词库原声","Listen to the phrase"),"z:lex:"+audio[1]) : "";
    const dictionary=id==="S24-P01" ? `<a class="link" href="${lesson.dictionary}" target="_blank" rel="noopener noreferrer">${l("剑桥词典 · 听单数 necessity","Cambridge Dictionary · hear the singular necessity")}</a>` : "";
    return `<details class="usage" data-lesson-item="${id}"><summary><span lang="en">${safe(item.fix)}</span><small>${status}</small></summary>
      ${source(item)}<div class="inline">${action("one",l("开口重说","Say it again"),key,"outline")}${media}${dictionary}</div></details>`;
  }
  function transfer(){
    return lesson.transfer.map(({chapter,key,hint})=>{
      const i=placePack.chapters.findIndex(c=>c.id===chapter),sample=placePack.chapters[i];
      return `<article class="lessonPrompt"><h3 lang="en">Part ${chapter[0]} · ${safe(sample.question)}</h3>
        <p>${safe(l(...hint))}</p><div class="inline">${action("place",l("听原速回答","Hear the sample"),"z:place:"+(i+1),"outline")}
        ${key?action("one",l("到题库重答并存文字稿","Answer a bank question and save a transcript"),key):""}</div></article>`;
    }).join("");
  }
  function page(){
    const completed=all.filter(key=>passed(last.get(key))).length;
    const pending=due(all,last);
    const repeats=lesson.prior.map(([current,old])=>{
      const item=feedbackById.get(current);
      return `<li><b lang="en">${safe(item.fix)}</b>　${action("one",l("看上次的记录","See the earlier note")+" · "+old,"f:"+old,"link")}</li>`;
    }).join("");
    const groups=lesson.groups.map(group=>
      `<section class="lessonGroup"><h3>${safe(l(...group.label))} · ${group.ids.length}</h3>${group.ids.map(row).join("")}</section>`
    ).join("");
    return box(l("这次课练了什么","What came up in class"),
      `<p><time datetime="${lesson.date}">${lesson.date}</time> · ${l("Place 语料与少量口语题","Place expressions and a few speaking questions")}</p>
      <p>${l("老师标出 1 个发音词、18 条语法与表达订正，并复习了 3 个词组。on my own 和 exhausting / exhausted 都在之前的课堂笔记里出现过。","The teacher flagged one pronunciation target, suggested 18 grammar and phrasing changes, and reviewed three expressions. Two targets also appeared in earlier lessons.")}</p>
      <ul>${repeats}</ul><div class="inline">${offer("Place · 反复出现的表达",keys(lesson.prior.map(pair=>pair[0])),l("先练这两处","Practise these two"),"primary",2,true)}</div>`,
      "","wave")+
      box(l("老师的 22 条批注","22 notes from the teacher"),
        `<p class="fine">${l("自己重说并标记掌握","Self-rated as mastered")} <b>${completed}/${all.length}</b></p>${groups}`,
        pending.length?offer("Place · 课堂复盘",pending,l("复练待掌握项","Practise remaining items"),"outline",pending.length,true):"","list")+
      box(l("用同一地点换题说","Use the same place in three answers"),
        `<p>${l("下面三题选自现有题库，供课后练习。先独立说一遍，再听范例，最后只看关键词重答。每次选一两处本课表达。","These prompts come from the existing bank for follow-up practice. Answer once unaided, listen to the sample, then try again from keywords. Choose one or two lesson targets each time.")}</p>${transfer()}`,"","target");
  }
  return {title,page,practiceCard,items};
})();
