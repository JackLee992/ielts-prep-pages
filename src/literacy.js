"use strict";
// The examples are practice adaptations. Page numbers refer to the learner's course notes.
const translation = [
 ["than · 相比于",49,"More permits were issued / this year / than in 2023.","发放的许可证更多 / 在今年 / 相比于 2023 年。","过去时，许可证是被发放的，permits 是复数。"],
 ["than · 保留否定",58,"The new routes are not necessarily faster / than the old ones.","新线路不一定更快 / 相比于旧线路。","现在时，系表结构，routes 和 ones 都是复数。区分不一定和一定不。"],
 ["句中 after · 在那之前",62,"The team reopened the bridge / after it had passed two inspections.","团队重新开放了桥 / 在那之前，桥已经通过了两次检查。","先检查，后开放。had passed 早于 reopened，two inspections 是两次。"],
 ["句中 before · 然后",62,"Staff checked each form / before they sent the files to the council.","员工检查了每一份表 / 然后才把文件交给市政部门。","两步都是过去时主动。each form 是单数，files 是复数。"],
 ["It is … · 重要的是",71,"It is essential / for applicants to keep / a copy of the receipt.","重要的是 / 申请人要保留 / 一份收据副本。","现在时，keep 是申请人做的动作。申请人可以有多位，每人留一份。"],
 ["形式主语 · 困难的是",81,"It was difficult / for residents to find / a doctor at weekends.","困难的是 / 居民要找到 / 一名周末看诊的医生。","was 指过去，居民主动找医生。residents 是复数，a doctor 是单数。"],
 ["被动 by · 表原因",93,"Two matches were interrupted / by heavy rain / that lasted all morning.","两场比赛被中断了 / 由于大雨 / 雨下了整个上午。","过去时，被动，比赛有两场。by 引出原因。"],
 ["被动 by · 表执行者",93,"The final report was approved / by three independent experts.","最终报告获批了 / 批准它的是三位独立专家。","过去时，被动，一个报告、三位专家。by 引出执行者，这里译成「由」。"],
 ["介词结构 · 补出动作",98,"Students with a permit / can work / during the holidays.","持有许可的学生 / 可以工作 / 在假期里。","can 表许可，主动。students 是复数，with 补成「持有」。"],
 ["名词转动词",31,"The introduction of new buses / has reduced / waiting times.","引进新公交车 / 已经缩短了 / 候车时间。","现在完成时，主动。主语是引进这件事，谓语用 has。"],
 ["从句独立成句",102,"A wetland lies east of the station, / which was rebuilt last year.","有一片湿地位于车站东侧 / 车站去年重建了。","方位现在仍成立。车站是过去被重建的，两个名词均为单数。"],
 ["时态与数量核对",104,"Only one of the three buildings / has been renovated / since 2020.","三座楼中只有一座 / 已经翻修过 / 自 2020 年以来。","现在完成时被动。one 决定 has，不能理解成三座都翻修了。"],
];
const readClues = locationsBank.clues;
const readingKeys=[...readClues.map(x=>"g:"+x.id),...reading.map(x=>"b:"+x.id)];
// Adapted mini passages. The three alternatives are graded against the passage only.
const judgement = [
 ["时态","By the time the gate opened, the last coach had left.","The last coach left before the gate opened.","TRUE","had left 比 opened 更早。先发车，后开门。"],
 ["语态","The final choice was made by residents, not by officials.","Officials made the final choice.","FALSE","made by 后是做决定的人。原文还明确排除了官员。"],
 ["单复数","A single copy of the report was sent to each school.","More than one copy went to each school.","FALSE","a single copy 是每校一份。学校多不表示每校收到多份。"],
 ["时态","In 2019, ferry tickets were sold at the pier.","Ferry tickets are still available at the pier today.","NOT GIVEN","过去在码头售票，原文没有说明今天的情况。"],
 ["语态","The survey was funded by the council.","Council employees interviewed the participants.","NOT GIVEN","由谁资助不等于由谁访问参与者。原文没有交代采访者。"],
 ["单复数","Both entrances were closed for repairs.","The repairs affected two entrances.","TRUE","both 指两个，entrances 为复数。"],
 ["时态","Work on the roof will begin next June. No repairs have started yet.","Repairs to the roof are already under way.","FALSE","will begin 指将来，have started 前的否定说明尚未开工。"],
 ["语态","All applications are checked by the admissions team.","The admissions team checks every application.","TRUE","被动改主动，执行者、频率和对象的范围都保留了。"],
 ["单复数","At least one volunteer from the school attended the meeting.","Exactly three volunteers from the school attended.","NOT GIVEN","at least one 是下限，没有说具体人数。"],
 ["时态","The library has remained open every winter since 2020.","The library has opened in every winter season from 2020 onwards.","TRUE","现在完成时配 since，覆盖从 2020 年开始到现在的每个冬季。"],
 ["语态","The plan was proposed by the nurses and approved only by the director.","The nurses approved the plan.","FALSE","护士提出，只有主管批准。两个被动结构的执行者不同。"],
 ["单复数","Only one of the five cottages has been renovated.","The five cottages have all been renovated.","FALSE","only one 限制数量，has 与 one 一致。"],
 ["时态","The company planned to open a shop in March.","The shop opened on schedule.","NOT GIVEN","宣布计划是已发生的事，是否按期营业还要看后文。"],
 ["语态","A power failure delayed the evening service.","The evening service was delayed by a loss of power.","TRUE","by 在这里说明原因。停电造成晚班延误。"],
 ["单复数","Students who need assistance can contact a tutor.","The college employs just one tutor.","NOT GIVEN","a tutor 是可以联系的某位导师，不能据此推出学院的导师总数。"],
].map(([topic,text,claim,a,tip],i)=>({topic,text,claim,a,tip,key:"j:"+i}));
const readChecks=["时态与先后","主动与被动","单数与复数"];
function readingSummary(entries){
  const rows=entries.filter(e=>/^[bgcl]:/.test(e.key));
  if(!rows.length)return "";
  if(rows.length===entries.length && rows.every(e=>e.key.startsWith("b:")))return `<p>${localise("进度已按这个方向保存。下次背诵会优先安排没记住和到期的表达。","Progress is saved for this direction. Your next set starts with missed pairs and due reviews.")}</p>`;
  return "<p>"+tr("本组自查次数　")+readChecks.map(s=>tr(s)+" "+rows.filter(e=>e.note?.split("已检查 ")[1]?.includes(s)).length+"/"+rows.length).join("　")+"</p>";
}
function readingPractice(){
  const rows=judgement.map(j=>({type:j.topic,key:j.key,status:statusOf(j.key),search:j.text+" "+j.claim+" "+j.topic+" "+tr(j.topic),
    draw:()=>rowItem(j.key,tr("自编判断 · ")+tr(j.topic),safe(j.text),safe(j.claim))}));
  const byGroup=["时态","语态","单复数"].map(x=>{
    const keys=judgement.filter(j=>j.topic===x).map(j=>j.key), done=keys.filter(k=>last.has(k));
    const n=done.filter(k=>passed(last.get(k))).length;
    return `<div><b>${tr(x)} · ${done.length?tr("最近答对 ")+n+" / "+done.length:tr("未练")}</b><p>${({时态:tr("圈出时间词，区分过去事实、现在状态和未来计划。"),语态:tr("把被动改回主动，核对谁做了什么。"),单复数:tr("还原每一个、至少一个、只有一个的范围。")})[x]}</p>${offer(x+"判断",keys,tr("练这 5 题"),"link",5,true)}</div>`;
  }).join("");
  return box(tr("时态、语态和单复数 · 15 题"),`<div class="methodGrid">${byGroup}</div>
    <p class="fine">${tr("只根据原文判断。与原文矛盾才选 FALSE，原文不足以判断时选 NOT GIVEN。分项按每题最近一次作答统计。")}</p>`,
    offer(tr("阅读判断"),judgement.map(x=>x.key),tr("混合判断"),"outline",15))+
    library(rows,{type:[tr("全部考点"),uniqOpts(rows.map(r=>r.type))],status:statusChoices},tr("查考点或英文"));
}

const emphasize=t=>safe(t).replace(/\{([^{}]+)\}/g,"<mark>$1</mark>");
const readModes=[["recall","同义替换背诵"],["b","1,301 组替换"],["g","3,000 条定位"],["l","固定翻法"],["j","三项判断"],["c","出题思路"],["index","题组索引"],["history","历次失分"]];
function readingNavigation(mode){
  const review=["review",localise("错题复盘","Missed questions")];
  return setMode([readModes[0],review,...readModes.slice(1)],mode);
}
const indexFor=ref=>locationsBank.index.find(x=>ref.startsWith(x.ref+" "));
const attemptsOf=kind=>[...last].filter(([k])=>k.startsWith(kind+":"));
function readingPage(){
  const mode=modes.reading;
  if(mode==="review")return intro(localise("阅读错题复盘","Reading error review"),
    ReadingReview.caption(),lessonButton())+'<div class="rrNav">'+readingNavigation(mode)+'</div>'+ReadingReview.page();
  if(mode==="recall"){
    const practised=ReadingRecall.coverage(last);
    return intro(tr("阅读练习"),localise("背过的表达　","Pairs practised　")+practised+" / 1,301 · "+localise("144 个主题","144 topics"),lessonButton())+
      '<div class="rrNav">'+readingNavigation(mode)+'</div>'+ReadingRecall.page();
  }
  const keys=readingKeys;
  const repeat=keys.filter(k=>last.has(k)&&!passed(last.get(k)));
  const n=keys.length-due(keys,last).length;
  let h=intro(tr("阅读练习"),tr("定位与改写 · 已完成 ")+n+" / "+keys.length,archiveLink("read",tr("历史原文与作答")))+
  box(tr("按老师的方法练"),`<div class="methodGrid">
    <div><b>${tr("01　背同义替换")}</b><p>${tr("先看题目词，遮住原文。回忆对应表达，再辨别近义、相反或信息未给。")}</p>${action("view",tr("同义替换背诵"),"recall")}</div>
    <div><b>${tr("02　按意群顺句翻译")}</b><p>${tr("看一段就译一段，按原顺序推进。练习比较、先后、形式主语、被动和介词。")}</p>${action("view",tr("练固定翻法"),"l")}</div>
    <div><b>${tr("03　核对时态、语态和单复数")}</b><p>${tr("圈时间词，确认谁做、谁承受，再核对数量、否定和条件是否改变。")}</p>${action("view",tr("练三项判断"),"j")}</div></div>
    <div class="resourceLinks">${repeat.length?offer(tr("未记住的替换"),repeat,tr("复习未记住的 ")+repeat.length+tr(" 项")):""}${action("view",tr("拆解 18 道例题"),"c")}
    <details><summary>${tr("背诵进度与四种替换方法")}</summary>
    <p>${tr("定位线索和整句改写按两套材料分别计数，部分考点重合。完成代表当次自评记住，选「还要练」会回到复习队列。")}</p>
    ${[["g",tr("定位线索"),3000],["b",tr("整句改写"),1301]].map(([k,label,total])=>{
      const done=attemptsOf(k).filter(([,v])=>passed(v)).length;
      return `<p>${label}　${done} / ${total}</p>${bar(done,total)}`;
    }).join("")}
    <p>${tr("按课件第 14 页，先辨认词性变化、近义或反义、大类与细分、整句解释。做题时先顺译题目，预测答案，再定位原句，找原文证据。看到反义词要连同否定一起判断。")}</p>
    <p>${tr("对比例句中的两个词未必同义。先判断整句是否等义，再记下成立的条件。")}</p></details></div>`,"","target")+readingNavigation(mode);
  if(mode==="j")return h+readingPractice();
  const common={status:statusChoices};
  if(mode==="g"){
    return h+library(readClues.map(t=>{
      const key="g:"+t.id;
      return {key,book:t.ref.split(" ")[0],type:t.relation,status:statusOf(key),search:[t.id,t.cue,t.text,t.hint,t.ref,tr(t.method),tr(t.relation),t.method,t.others,t.keyword].join(" "),
        draw:()=>rowItem(key,"#"+t.id+" · "+t.ref,safe(t.cue),safe(tr(t.method)),action("locate",tr("同题线索"),t.ref))};
    }),{book:[tr("全部册号"),uniqOpts(readClues.map(t=>t.ref.split(" ")[0]).sort())],type:[tr("对应关系"),uniqOpts(readClues.map(t=>t.relation))],...common},tr("查定位词、原文、中文或题号"))+
      box(tr("工作簿使用说明"),`<details><summary>${tr("原表范围与统计口径")}</summary>${english?"<p>Start with the person or thing and the action in the question. Predict a paraphrase before revealing the passage. Use the book, test, passage and question references to check the context. A locator alone cannot prove an answer.</p>":locationsBank.guide.map(x=>`<p><b>${safe(x.topic)}</b>　${safe(x.content)}　${safe(x.note)}</p>`).join("")}</details>`);
  }
  if(mode==="b"){
    return h+library(reading.map(t=>{
      const key="b:"+t.id;
      return {key,topic:t.section,type:t.relation_label,status:statusOf(key),search:[t.id,t.display_expression,t.display_gloss,tr(t.section),t.section,t.a,t.b,t.display_note].join(" "),
        draw:()=>rowItem(key,`${String(t.id).padStart(4,"0")} · ${tr(t.section)} · ${tr(t.relation_label)}`,emphasize(t.a),tr("先按原文语序翻译，再预测题干表述。"))};
    }),{topic:[tr("全部 144 个主题"),uniqOpts(reading.map(t=>t.section))],type:[tr("改写关系"),uniqOpts(reading.map(t=>t.relation_label))],...common},tr("查替换词、主题或例句"));
  }
  if(mode==="l")return h+box(tr("固定翻法 · 12 组仿练"),`<p>${tr("按课件第 26–30、49–105 页整理。每次只看一个意群，默译后接下一段。句中 after 和 before 的提示以先读到的主句为参照。by 要先辨别原因还是执行者。")}</p>`+
    translation.map(([name,p,q],i)=>rowItem("l:"+i,tr("课件第 ")+p+tr(" 页 · ")+tr(name),safe(q),"")).join(""),
    offer("固定翻法",translation.map((_,i)=>"l:"+i),tr("顺序练习"),"outline",12,true));
  if(mode==="c")return h+box(tr("18 个出题拆解"),locationsBank.cases.map(t=>rowItem("c:"+t.id,t.ref+" · "+tr(t.type),safe(t.cue),"",action("locate",tr("同题线索"),t.ref))).join(""));
  if(mode==="index")return h+library(locationsBank.index.map(t=>({
    book:t.book,search:t.ref+" "+t.theme+" "+tr(t.theme),draw:()=>`<div class="libraryRow"><div><small>${safe(t.ref+" · "+t.number)}</small><b>${safe(tr(t.theme))}</b></div>
    <div class="rowTools">${action("locate",tr("按题组练"),t.ref)}${[["original",tr("查原文")],["solutions",tr("查答案")]].map(([k,n])=>/^https:\/\//.test(t[k])?`<a href="${safe(t[k])}" target="_blank" rel="noopener noreferrer">${n} ↗</a>`:"").join("")}</div></div>`
  })),{book:[tr("全部册号"),uniqOpts(locationsBank.index.map(t=>t.book))]},tr("搜索套题或阅读主题"))+`<p class="fine">${tr("原题与参考答案链接来自工作簿，需要联网。")}</p>`;
  return h+box(tr("12 次历史作答 · 149 次失分"),`<p>${tr("剑雅 18–21 中平台成绩不高于 6.5 的 8 套卷，含重复作答。建议从第 20 册 Test 3 第三部分开始，重选后指出原文证据。")}</p>
    <div class="labels">${Object.entries(typeof archive==="undefined"?archiveGroups:archive.read.groups).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<span>${tr(k).replace("。","")}　${n}</span>`).join("")}</div>`+
    sideLinks(archiveLink("read#r2003s3",tr("20 Test 3 原文"))+action("locate",tr("本篇定位词"),"C20 T3 P3")+archiveLink("read",tr("历次原答与解析"))));
}
let practiceTopic=0;
function writingPage(){
  const mode=modes.writing;
  const workshop=mode==="letters"||mode==="workshop";
  let h=intro(tr("写作训练"),workshop?localise("Task 1 书信与 Task 2 课堂练习","Task 1 letters and Task 2 class practice"):tr("44 篇作文 · 342 张订正卡 · 40 道专项练习"),workshop?lessonButton():archiveLink("write",tr("原稿、批注与范文")))+
  setMode([["cards",tr("写作纠错")],["workshop",localise("Task 2 课堂讲义","Task 2 handouts")],["letters",localise("Task 1 书信","Task 1 letters")],["audio",localise("完整听写 · 321","All 321")],["quick",tr("精选 50 项")],["stems",tr("软模板")],["tasks",tr("专项改写")],["plan",tr("20 天计划")]],mode);
  if(workshop)return h+WritingWorkshop.page();
  if(mode==="cards"){
    h+=box(tr("从原句里纠错"),`<p>${tr("243 张拼写、88 张语法与搭配、11 张易混词。先写出改法，再看原句。改写按参考形式对照，其他合理说法可在专项改写中自评。")}</p>`+
      sideLinks(action("fullWriting",localise("去听写全部 321 项","Open all 321 items"))+offer(tr("高频拼写"),writing.cues.slice(0,33).map((_,i)=>"v:"+i),tr("听写高频拼写"))+action("view",tr("练 38 个软模板"),"stems")+action("view",tr("练审题与论证"),"tasks")),"","target");
    h+=library(writing.cards.map((r,i)=>{
      const key="r:"+i;
      return {key,type:r.type,n:r.n,status:statusOf(key),search:[r.n,r.wrong,r.right,r.context,r.tip].join(" "),
        draw:()=>rowItem(key,tr(r.n)+" · "+tr(r.type),safe(tr(r.wrong)),safe(r.context),archiveLink("write#"+r.n,tr("原稿")))};
    }),{type:[tr("全部错因"),uniqOpts(writing.cards.map(r=>r.type))],n:[tr("全部作文"),uniqOpts(writing.cards.map(r=>r.n).sort())],status:statusChoices},tr("搜索错拼、正确表达或上下文"));
  }else if(mode==="audio"){
    h+=writingAudioPage();
  }else if(mode==="quick"){
    h+=box(tr("写作拼写与搭配听写"),playerPanel(writingPack,tr("英音男声 · 英文一遍，随后读中文"))+
      `<p>${tr("33 个拼写目标在原卡库中各出现至少两次，in spite 扩成 in spite of。另选 17 组重点搭配和句型。重复按纠错卡统计，同篇不同错拼可能分别计数。11 月专项包单列，不重复加入频次。")}</p>`+
      sideLinks(resource(9,tr("听写答案"))+offer(tr("写作听写"),writingPack.items.map(t=>"v:"+t.id),tr("按音频顺序听写全部"),"link",50,true)),
      offer(tr("写作听写"),writing.cues.map((_,i)=>"v:"+i),tr("随机听写 10 项"),"outline"),"phones");
    h+=library(writingPack.items.map(({id,start},i)=>{
      const key="v:"+id,t=writing.cues[id];
      return {key,type:t.type,status:statusOf(key),search:[t.a,t.cn].join(" "),draw:()=>rowItem(key,`${two(i+1)} · ${shortTime(start)} · ${tr(t.type)}`,safe(tr(t.cn)),t.ids.length?tr("原卡 ")+t.ids.map(j=>action("one",writing.cards[j].n,"r:"+j)).join(" "):"",action("hear",tr("复听"),"write:"+i))};
    }),{type:[tr("全部项目"),uniqOpts(writing.cues.map(t=>t.type))],status:statusChoices},tr("查词或搭配"));
  }else if(mode==="tasks"){
    h+=box(tr("11 月专项 · 40 题"),`<p>${tr("20 题原句订正、10 题拼写、6 题句式迁移和 4 题审题论证。先写出答案，再展开参考解析。练习包里的 11 篇历史材料有重叠，不与 44 篇相加。")}</p>`)+
    library(writing.tasks.map((r,i)=>{const key="x:"+i;return {key,type:r.type,status:statusOf(key),search:[r.id,r.wrong,tr(r.wrong),tr(r.n),r.right,r.tip,r.n].join(" "),draw:()=>rowItem(key,r.id+" · "+tr(r.n)+" · "+tr(r.type),safe(tr(r.wrong)))};}),
    {type:[localise("全部题型","All tasks"),uniqOpts(writing.tasks.map(t=>t.type))],status:statusChoices},tr("搜索原句或题号"));
  }else if(mode==="teacher"){
    h+=box(tr("老师的「我全都要」写法"),`<div class="methodGrid"><div><b>${tr("开头 · 先回答题目")}</b><p>${tr("改写背景，说明 A、B 的关系。若问同意程度，先明确回答再解释。")}</p></div><div><b>${tr("主体 · 一段一方")}</b><p>${tr("中心句留出空间，两个分论点互补，各用举例、原因或结果展开。")}</p></div><div><b>${tr("结尾 · 回到立场")}</b><p>${tr("重申两者的价值，说明能否共存、为何互补。只在题意和立场适合时使用。")}</p></div></div>`+
      `<details><summary>${tr("老师的作文结构图")}</summary>${english?"<p>Introduction → Position and scope</p><p>Paragraph 2 → A · Reason 1 + example · Reason 2 + consequence</p><p>Paragraph 3 → B · Reason 1 + example · Reason 2 + consequence</p><p>Conclusion → How A and B work together</p>":`<img class="diagram" src="${teacher.diagram}" alt="${tr("开头，两个并列主体段及各自的分论点和拓展，最后结尾")}">`}</details>`+
      teacher.sections.map((t,i)=>`<details><summary>${two(i+1)}　${safe(tr(t.title))}</summary>${(english?[teacherNotes[i],...t.body.flat(3).filter(p=>typeof p==="string"&&!/[\u3400-\u9fff]/.test(p))]:t.body).map(p=>typeof p==="string"?`<p>${safe(p)}</p>`:`<div class="tablewrap"><table>${p.map(row=>`<tr>${row.map(cell=>`<td>${safe(cell)}</td>`).join("")}</tr>`).join("")}</table></div>`).join("")}</details>`).join(""),
      action("view",tr("练软模板"),"stems","outline"));
  }else if(mode==="stems"){
    h+=box(tr("挑一道题，写出自己的分论点"),choices("essayTitle",teacher.tasks.map((v,i)=>[i,tr("课堂题 ")+(i+1)+" · "+v.slice(0,43)+"…"]),practiceTopic,tr("选择作文题"))+
      `<p class="prompt">${safe(teacher.tasks[practiceTopic])}</p><p>${tr("每条练习先填主语与动作，再补一句具体结果。老师的示范与草稿分开保留。")}</p>`);
    h+=library(teacher.stems.map(r=>{
      const key="t:"+r.id+":"+practiceTopic;
      return {key,part:String(r.part),status:statusOf(key),search:r.stem+" "+r.example,draw:()=>rowItem(key,tr("分论点 ")+r.part+" · "+two(r.id+1),safe(r.stem))};
    }),{part:[tr("全部句型"),[["1",tr("分论点一 · 20 条")],["2",tr("分论点二 · 18 条")]]],status:statusChoices},tr("检索模板与例句"));
  }else{
    h+=box(tr("从任意一天开始 · 写作 20 天"),`<p>${tr("沿用原学习包里的任务顺序。日期按练习日显示，原考前安排可下载查看。")}</p>`+
      writing.daily.map((d,i)=>`<div class="dayLine"><b>Day ${two(i+1)}</b><div><b>${safe(tr(d.theme))}</b><p>${safe(tr(d.task))}</p></div>${action("view",tr("专项练习"),"tasks")}</div>`).join(""));
  }
  return h+sideLinks(resource(8,tr("完整写作学习包 · 模拟题、答案与素材"))+resource(mode==="quick"?9:19,tr("听写文本")+(mode==="quick"?" · 50":" · 321"))+archiveLink("write",tr("44 篇作文复盘")));
}
function readingGuidance(relation){
  if(["辨析对照","纠错＋辨析对照","题文相反","反向表达"].includes(relation))return "Find the change in meaning. Check negation, limits and the direction of the comparison.";
  if(["信息未给","仅供定位"].includes(relation))return "Which detail would you still need before you could verify the claim?";
  if(["限定语境对应","语境对应","句意推断"].includes(relation))return "Which words in this sentence make the match possible? Try changing the context.";
  if(relation==="词性转换")return "Identify the two word classes. Reconstruct the subject and verb before comparing them.";
  return "Identify the shared meaning, then compare the time, actor and quantity in both versions.";
}
function literacyCard(key){
  const [kind,id,topic]=key.split(":");
  if(kind==="q")return WritingWorkshop.practiceCard(key);
  const answer=(name,body)=>`<details><summary>${tr(name)}</summary>${body}</details>`;
  if(kind==="x"){
    const x=writing.tasks[id];
    return `<p>${x.id} · ${tr(x.type)} · ${tr(x.n)}</p><div class="prompt">${safe(tr(x.wrong))}</div>`+answer(tr("核对改写与解析"),`<p class="entry">${safe(tr(x.right))}</p><p>${safe(english?taskGuidance[id]:x.tip)}</p>`);
  }
  if(kind==="t"){
    const t=teacher.stems[id];
    return `<p>${safe(teacher.tasks[topic])}</p><div class="prompt">${safe(t.stem)}</div><p>${t.part===1?tr("写一个直接作用，再具体说明谁受益。"):tr("换一个角度，不要重复第一个理由。")}</p>`+
      answer(tr("对照老师的例句"),`<p>${safe(t.example)}</p><p>${tr("检查搭配是否完整、观点是否切题、原因到结果之间有没有跳步。")}</p>`);
  }
  let main="";
  if(kind==="l"){
    const [name,page,q,zh,tip]=translation[id];
    main=`<p>${tr("固定翻法 · ")}${tr(name)}${tr(" · 课件第 ")}${page}${tr(" 页")}</p><div class="prompt" id="segment">${safe(q.split(" / ")[0])}</div>${action("nextSegment",tr("下一个意群"),id)}`+
      answer(tr("核对整句与译文"),`<p>${safe(q)}</p><p>${safe(tr(zh))}</p><p>${safe(tr(tip))}</p>`);
  }else{
    const isCase=kind==="c", t=(isCase?locationsBank.cases:readClues)[id-1], related=readClues.filter(c=>c.ref===t.ref);
    main=`<p>${t.ref} · ${safe(tr(indexFor(t.ref)?.theme||""))}</p><div class="prompt">${safe(t.cue)}</div>
      <p>${tr("看到题目线索，先预测原文怎么写。想好答案再展开。")}</p>`+
      answer(tr("看原文对应与判断依据"),`<p class="keyLine">${safe(t.text)}</p><p>${safe(english&&!isCase?readingGuidance(t.relation):tr(t.hint))}</p><p>${english&&isCase?"":safe(tr(t.method))+" · "}${safe(tr(t.relation||t.type))}</p><p>${tr("整题参考答案　")}<b>${safe(t.answer)}</b></p><small>${tr("答案属于原题，单独一个定位词通常不足以作答。")}</small>`)+
      answer(tr("同题线索 · ")+related.length,related.map(t=>`<p>${safe(t.cue)} → ${safe(t.text)}　${safe(tr(t.relation))}</p>`).join(""));
  }
  return main+`<p class="fine">${tr("顺句翻译后复核三项。片段没有明示的信息留待回原文核对。")}</p><div class="checks">${readChecks.map(x=>`<label><input type="checkbox" value="${x}">${tr(x)}</label>`).join("")}</div>`;
}
function literacyAction(a,v){
  if(["readingReviewQuestion","rdCauseQuestion","rdCauseSlice","rdCauseLegend","rdReveal","rdRetry","rdParagraph","rdExpand","rdHeading"].includes(a))return ReadingReview.handle(a,v);
  if(a==="writingCase")return WritingWorkshop.visit(v);
  if(a==="writingMethod"){modes.writing=v==="letters"?"letters":"workshop";navigate("writing");}
  if(a==="related"){modes.reading="history";navigate("reading");}
  if(a==="locate"){modes.reading="g";listState["reading-g"]={q:v,page:0};navigate("reading");$(".library").scrollIntoView();}
  if(a==="nextSegment"){
    const node=$("#segment"), parts=translation[v][2].split(" / "), i=Number(node.dataset.n||"1");
    node.dataset.n=i+1;
    node.textContent=parts.slice(0,i+1).join(" / ");
    if(i+1>=parts.length)$('[data-a="nextSegment"]').hidden=true;
  }
}
document.addEventListener("change",e=>{
  if(e.target.id==="essayTitle"){practiceTopic=+e.target.value;render();}
  else if(["rdDay","rdType","rdItem","rdAnswer","rdCauseScope","rdCause"].includes(e.target.id))ReadingReview.change(e.target);
  else ReadingRecall.change(e.target);
});
