"use strict";

const readingErrorCauses = {
  locate:["定位对象与答案类型","Evidence and answer target"],
  comparison:["比较方向与趋势","Comparison direction and trends"],
  form:["词形与拼写","Word form and spelling"],
  scope:["限定范围","Scope and qualifiers"],
  missing:["信息未给","Information not given"],
  time:["时间归属","Time reference"]
};

const readingReviewData = [{
  day:"2026-12-22",
  papers:{
    R:{title:"Rubber",paperId:"8879a1f0-f26b-4c6f-8499-b1dbb3487a75",correct:9,total:13,seconds:699},
    D:{title:"Desertification",paperId:"086e3ee2-b445-4665-bbdc-f5ae5929e98f",correct:6,total:13,seconds:1235,judgement:"yesNo"}
  },
  types:{
    judge:{label:["判断","Judgement"],correct:6,total:10},
    match:{label:["段落匹配","Matching paragraphs"],correct:3,total:6},
    fill:{label:["填空","Gap fill"],correct:6,total:10}
  },
  // These short practice prompts and evidence summaries are adaptations.
  items:[
    {id:"R5",type:"judge",paragraph:"D",original:"FALSE",answer:"NOT GIVEN",
      cause:"missing",cue:["分开核对「用了什么方法」和「发现是否偶然」。","Check the method and whether the discovery was accidental as separate claims."],
      evidence:"Goodyear used heat and sulphur to make the rubber more stable.",
      prompt:"Goodyear discovered this treatment by accident.",
      pair:["by accident","how the discovery happened"],
      meaning:["固特异使用了热和硫／使橡胶更稳定。","Goodyear used heat and sulphur / to improve the stability of rubber."],
      check:["used 是过去发生的动作。圈出 by accident，再问原文有没有说明他是否有意为之。","The past tense establishes what he did. Look separately for evidence about whether he meant to discover it."],
      why:["原文交代了方法，意外还是有意都说不准。选 FALSE 需要找到与「偶然」相反的证据。","The method is described. How intentional the discovery was remains unknown. FALSE would require evidence that it was deliberate."]},
    {id:"R6",type:"judge",paragraph:"F",original:"NG",answer:"FALSE",
      cause:"comparison",cue:["把同一组进口量按年份排好，再判断是上升还是下降。","Put the import figures in chronological order, then check the direction of change."],
      evidence:"Britain imported 211 kg in 1830 and 10,000 kg in 1857. By 1874 the quantity was nearly six times the 1857 figure.",
      prompt:"British rubber imports fell between 1830 and 1874.",
      pair:["fell","declined"],
      meaning:["英国进口的橡胶／1830 年为 211 千克／1857 年为 10,000 千克／到 1874 年接近 1857 年的六倍。","Rubber imported by Britain / 211 kg in 1830 / 10,000 kg in 1857 / nearly six times that figure by 1874."],
      check:["先圈日期，把量与日期一一对应，再检查 fell 的方向。","Line up each quantity with its year before deciding what direction fell describes."],
      why:["题干说下降，按同一单位排好的数据却明确上升，已经有足够证据作相反判断。","The figures rise over the stated period. That directly contradicts the claim that imports fell."]},
    {id:"R7",type:"fill",paragraph:"C",original:"water proof cloth",answer:"waterproof cloth",spelling:true,
      cause:"form",cue:["按空格数词，核对修饰 cloth 的形容词是否连写。","Count words by spaces and check whether the adjective before cloth is one word."],
      evidence:"The treated fabric could keep rain from soaking through.",
      prompt:"What two-word material could be made this way? ______",
      pair:["fabric that keeps water out","waterproof cloth"],
      meaning:["经处理的布料／可以挡住雨水。","The treated fabric / could keep rain out."],
      check:["cloth 在这里作材料名词。修饰它的形容词 waterproof 写成一个词。","Cloth names a material here. Its adjective, waterproof, is a single word."],
      why:["water proof cloth 把形容词拆开，多写了一个词。书写后按空格数一次，答案正好是两个词。","Splitting waterproof produces three words. Write the adjective as one word and keep cloth as the separate noun."]},
    {id:"R10",type:"fill",paragraph:"D",original:"stablilise",answer:"stabilise",spelling:true,
      cause:"form",cue:["在 to 后找动词原形。抄写后按音节逐段核对字母。","Find the base verb after to and check the copied letters one syllable at a time."],
      evidence:"The treatment helped the material stay stable.",
      prompt:"Complete with one verb. The purpose of the treatment was to ______ the rubber.",
      pair:["make something stable","stabilise it"],
      meaning:["这一处理的目的是／使橡胶稳定。","The treatment was intended / to make the rubber stable."],
      check:["to 后接动词原形。按 sta-bi-lise 分块检查字母，再与原文的英式拼写核对。","Use the base verb after to. Check sta-bi-lise against the British spelling used in the passage."],
      why:["stablilise 多了一个 l。这里需要表示「使稳定」的动词 stabilise。","Stablilise has an extra l. The verb needed here is stabilise, meaning to make something stable."]},
    {id:"D29",type:"match",paragraph:"D",original:"A",answer:"D",
      cause:"locate",cue:["先圈题目问的是哪个过程，再找使它难以描述的原因。","Identify the process in the question, then locate reasons it is difficult to describe."],
      evidence:"A covers the history of naturally occurring deserts. D explains that changes can be erratic and that observations from the early stages are scarce.",
      prompt:"Which paragraph explains why the course of desertification is difficult to describe?",
      pair:["difficult to describe how it develops","an irregular course and gaps in early records"],
      meaning:["变化并非沿一条平稳的路径发生／早期记录又少／所以难以描述这个过程。","The pattern changes unpredictably / and early records are scarce / making the process difficult to describe."],
      check:["先找题目问的对象：一个过程及描述它的困难。A 谈天然沙漠的历史，是另一个对象。","Identify the object of describe. The question asks about a process and the difficulty of describing it. A deals with the history of natural deserts."],
      why:["D 段同时提供了困难及原因。A 段虽然也谈时间，但没有解释为何难以描述荒漠化的发展。","D gives reasons for the difficulty. A also refers to time, but it does not explain the difficulty of describing desertification."]},
    {id:"D32",type:"match",paragraph:"D",original:"B",answer:"D",
      cause:"scope",cue:["标出 only after 对应的时间节点，再判断早期是否容易察觉。","Mark the time boundary after only after, then check what that implies for the early stage."],
      evidence:"D says that visible signs often emerge only once the change is already well advanced. G describes ways of slowing wind at the ground.",
      prompt:"Which paragraph explains why the early stages may pass unnoticed?",
      pair:["hard to notice early","recognised only after substantial change"],
      meaning:["人们才发现变化／在过程已经推进相当一段之后。","People may notice the change / only after it is well underway."],
      check:["only after 给发现的时间设了下限。先发生变化，之后才容易察觉。","Only after sets a time boundary. The process develops first and becomes easy to see later."],
      why:["D 段的关键是发现得晚，和「早期难以察觉」表达同一层时间关系。","D links recognition to a later stage. That timing explains why early changes are easily missed."]},
    {id:"D33",type:"match",paragraph:"G",original:"B",answer:"G",
      cause:"locate",cue:["找具体措施，再核对它减慢的对象是地表风。","Find the specific method and confirm it slows the wind at ground level."],
      evidence:"D discusses how hard the changes are to track. G describes placing straw in grids to slow the air moving just above the soil.",
      prompt:"Which paragraph describes a way to diminish the swiftness of the wind?",
      pair:["diminish the swiftness","decrease the surface wind velocity"],
      meaning:["用稻草铺成方格／从而降低地表风速。","Straw is arranged in grids / to slow the wind at ground level."],
      check:["问的是谁或什么被减速。velocity 与 swiftness 都指风速，稻草方格才是使用的方法。","Check what is being slowed. Velocity and swiftness refer to the wind. The straw grids supply the method."],
      why:["G 段同时满足「方法」和「风速下降」。只找到有关土地退化的段落还不够。","G identifies both the method and its effect on wind speed. A general reference to damaged land does not establish this match."]},
    {id:"D35",type:"judge",paragraph:"D",original:"NO",answer:"NOT GIVEN",
      cause:"missing",cue:["看到 whether 就去核对后文，找作者是否给出了明确立场。","When you see whether, check if the writer subsequently takes a definite position."],
      evidence:"Scientists still question whether the process can be reversed.",
      prompt:"The writer presents desertification as a process that can be reversed.",
      pair:["can be reversed","whether reversal is possible"],
      meaning:["科学家仍在探讨／这个过程能否逆转。","Scientists are still investigating / whether the process can be reversed."],
      check:["whether 引出未决问题；can be reversed 是被动，承受变化的是这个过程。","Whether leaves the outcome open. Can be reversed is passive and refers to the process."],
      why:["这句话既没有肯定可逆，也没有断言不可逆。选 NO 需要作者明确给出相反立场。","An open question gives no settled view either way. NO would require an explicit position that reversal is impossible."]},
    {id:"D36",type:"judge",paragraph:"E",original:"YES",answer:"NO",
      cause:"time",cue:["把两个年代分别标到「事件发生」和「术语开始使用」。","Attach each date to its event: the physical change or the first use of the term."],
      evidence:"Part of the Great Plains was a Dust Bowl in the 1930s. The term for the wider process came into use around 1950.",
      prompt:"It was close to 1950 when part of the Great Plains first became a Dust Bowl.",
      pair:["became a Dust Bowl","the event in the 1930s"],
      meaning:["部分大平原在 20 世纪 30 年代变成了沙尘肆虐的地区／而描述荒漠化的术语／接近 1950 年才开始使用。","Part of the Great Plains became a Dust Bowl in the 1930s / while the term for desertification / came into use around 1950."],
      check:["题干的主语是部分大平原，became 说的是地区发生的变化。回到原文，接近 1950 年限制的是 term 的使用时间。","The subject of became is part of the Great Plains. In the passage, the date around 1950 belongs to the use of the term."],
      why:["大平原上的事件在 30 年代就已发生。题干却把这次变化推迟到接近 1950 年，与原文直接冲突。","The change in the Great Plains had already happened in the 1930s. Dating that event to around 1950 directly contradicts the passage."]},
    {id:"D39",type:"fill",paragraph:"I",original:"snow fences",answer:"salinization",
      cause:"locate",cue:["顺着水资源管理那句找被预防的现象。","Follow the water-management sentence to the process being prevented."],
      evidence:"The water-management passage links efficient water use with controlling the build-up of salt. An earlier comparison mentions snow fences.",
      prompt:"Complete with one noun from the passage. Water management includes making efficient use of water and preventing ______.",
      pair:["prevention of","control of"],
      meaning:["有效地用水／并控制盐分积累。","Use water efficiently / and control the accumulation of salt."],
      check:["of 后面需要被控制的现象。and 连接的这两项都属于水资源管理。","After of, look for the process being controlled. Both elements joined by and belong to water management."],
      why:["salinization 是盐渍化。snow fences 属于前文的比喻，无法完成「水资源管理与预防……」的意思。","Salinization is the build-up of salts. Snow fences occur in an earlier comparison and do not name the process being prevented."]},
    {id:"D40",type:"fill",paragraph:"I",original:"new ways",answer:"proper crop rotation",
      cause:"locate",cue:["先圈 fragile soil，再找同句的措施。核对答案的三个词。","Locate fragile soil and its measure in the same sentence. Check all three words of the answer."],
      evidence:"One sentence discusses new ways to use water. A different sentence links the planned alternation of crops to the care of vulnerable soil.",
      prompt:"Which three-word farming practice is appropriate for fragile soil? ______",
      pair:["soil that is easily damaged","fragile soil"],
      meaning:["对于脆弱的土壤／采用适当的作物轮作。","For vulnerable soil / use a suitable rotation of crops."],
      check:["先锁定 fragile soil，再沿同一句找耕作做法。确认答案包括修饰语与中心词。","Locate fragile soil before looking for a farming practice in that sentence. Keep the modifier and the full noun phrase."],
      why:["new ways 与用水相连。与脆弱土壤相连的具体措施是 proper crop rotation，三个词都要保留。","New ways belongs with water use. The specific soil-management practice is proper crop rotation, including its modifier."]}
  ]
}, {
  day:"2026-12-23",
  note:["2026-12-23 是本站复盘归档日。","23 December 2026 is the date of this review."],
  papers:{
    A:{
      title:"Dolls through the ages",paperId:"17e13d78-3553-4d20-80fc-c89d2e69e661",
      resultUrl:"https://www.yaquan.site/result?shareId=90a80a8a-ffd8-48e9-9c5c-14ade123615b",
      correct:7,total:13,seconds:1237
    }
  },
  types:{
    fill:{label:["填空","Gap fill"],correct:3,total:6},
    judge:{label:["判断","Judgement"],correct:4,total:7}
  },
  priorities:[
    ["先做 Q7、Q12。抄下题干和原文各自的比较双方、比较属性与方向，再判 TRUE / FALSE。","Start with Q7 and Q12. Write down both objects, the quality compared, and the direction in the statement and the passage before judging."],
    ["重做 Q3、Q5、Q6 时，先说出空格要填的是「身体部位」「材料」还是「名称」，然后定位并抄原词。","For Q3, Q5 and Q6, name the role of the missing word first: a body part, a material or a label. Locate and copy the exact word."],
    ["Q10 先圈 only，再用箭头写原文给出的分类条件。","Circle only in Q10 and use an arrow to write the classification condition in the passage."]
  ],
  // The prompts and evidence are short adaptations for redo practice.
  items:[
    {id:"A3",type:"fill",paragraph:"C",original:"climbs",answer:"limbs",
      cause:"form",cue:["根据 movable 预测身体部位，再逐字核对原词及复数词尾。","Use movable to predict a body part. Check the exact letters and plural ending."],
      evidence:"Dolls dating back to 600 BC had removable clothes and body parts that could be moved.",
      prompt:"Around 600 BC, lifelike dolls had removable clothes and ______ that could be repositioned. Write one word.",
      pair:["can be put in different positions","movable"],
      meaning:["公元前 600 年的玩偶／有可以活动的肢体／和可以脱下的衣服。","Dolls from 600 BC / had body parts that could move / and clothes that could be removed."],
      check:["that could be put in different positions 修饰空格中的部件。用原文的复数形式，保留词尾 -s。","That could be put in different positions describes the missing body parts. Copy the plural form, including the final -s."],
      why:["C 段把可活动的部位称为 limbs，指手臂和腿。抄成 climbs 后，空格就失去了「身体部位」的意思。","Paragraph C names the movable parts limbs, meaning arms and legs. Climbs does not name a body part."]},
    {id:"A5",type:"fill",paragraph:"F",original:"mixtures",answer:"plaster",
      cause:"locate",cue:["分别标记头部模型、外层模具和倒进去的材料。","Label the head model, the outer mould and the material poured into it."],
      evidence:"A maker first shaped a head in wax or clay. A different substance was spread over the model to form the mould. Melted wax was then poured into it.",
      prompt:"During this process, the material used to make the mould was ______. Write one word.",
      pair:["the material used to make the mould","cover the model with plaster"],
      meaning:["先用蜡或黏土塑出头部模型／再在外面覆上石膏／做成模具。","The head was modelled in wax or clay / then coated in plaster / to form the mould."],
      check:["made of 修饰 moulds。顺着加工动作找「用什么覆在模型外面」，材料名词 plaster 在这里不加复数。","Made of modifies moulds. Look for what covered the model. Plaster is a material noun here and takes no plural ending."],
      why:["F 段的外层材料才是模具的材料。wax 或 clay 做头部模型，plaster 做模具。mixtures 指 E 段的另一种材料体系。","The outer coating in F forms the mould. Wax or clay shapes the original model, and plaster forms the mould. Mixtures belongs to the material described in E."]},
    {id:"A6",type:"fill",paragraph:"E",original:"clothespin",answer:"composition",
      cause:"locate",cue:["用 known as 定位原文命名结构，空格填材料类别名。","Use known as to locate the naming phrase. The blank asks for the name of a class of material."],
      evidence:"Mixtures of pulped wood or paper used for doll heads and bodies had one collective name. Some manufacturers kept their recipes secret.",
      prompt:"The mixtures used to mould doll heads and bodies were collectively known as ______. Write one word.",
      pair:["known as","a collective term for"],
      meaning:["一种统称／指用木浆或纸浆调成的混合材料／这些材料用来制作玩偶头部和身体。","One collective term / covers mixtures of pulped wood or paper / used for doll heads and bodies."],
      check:["known as 是命名信号，空格填一类材料的名称。沿 E 段第一句找术语并逐字抄录。","Known as signals a name. Locate the term at the start of E and copy its spelling exactly."],
      why:["原文称这一类混合物为 composition。clothespin 的意思是晾衣夹。","The passage calls this class of mixtures composition. A clothespin is a peg for hanging laundry."]},
    {id:"A7",type:"judge",paragraph:"G",original:"TRUE",answer:"FALSE",
      cause:"comparison",cue:["给 bisque 和 china 固定 A、B，分别标出题干和原文的方向。","Assign A and B to bisque and china, then mark the direction in both texts."],
      evidence:"Bisque heads looked more like human skin than heads made of china.",
      prompt:"Bisque dolls looked less lifelike than china dolls.",
      pair:["more lifelike","looked more like skin"],
      meaning:["素瓷玩偶的外观／比上釉瓷玩偶更接近人的皮肤。","Bisque dolls / looked more like human skin / than china dolls did."],
      check:["先给双方排序，A = bisque，B = china。题干是 A < B，原文是 A > B。china 在这段指上釉瓷。","Set A = bisque and B = china. The statement ranks A below B and the passage ranks A above B. China refers to glazed porcelain here."],
      why:["题干说素瓷玩偶较不逼真。G 段以皮肤质感比较外观，明确给出相反方向，所以选 FALSE。","The statement makes bisque less lifelike. G says it looked closer to human skin, reversing the comparison. The answer is FALSE."]},
    {id:"A10",type:"judge",paragraph:"I",original:"FALSE",answer:"TRUE",
      cause:"scope",cue:["先把 only 翻成「只有……才……」，再用原文定义核对类别范围。","Turn only into a condition, then check the boundaries of the category in the passage."],
      evidence:"Rag dolls can be made of any fabric. The label cloth doll applies to the smaller group made of cotton or linen.",
      prompt:"Under the passage’s definition, only dolls made from cotton or linen count as cloth dolls.",
      pair:["only … count as","a subset made of linen or cotton"],
      meaning:["rag dolls 泛指所有布料做的玩偶／其中用棉或亚麻做的这一小类／称为 cloth dolls。","Rag doll covers dolls made of any fabric / and cloth doll names the cotton-or-linen subset."],
      check:["固定翻译 only X count as Y 为「只有 X 才算 Y」。写成 cloth doll → 棉或亚麻，逐项和 I 段分类核对。","Read only X count as Y as a necessary condition. A cloth doll must be made of cotton or linen under the passage’s definition."],
      why:["I 段说明 rag dolls 是大类，cloth dolls 是棉或亚麻制作的子类。正是这个定义支持题干的 only，所以选 TRUE。","I puts cloth dolls in the cotton-or-linen subset of rag dolls. That definition supports the condition stated by only, so the answer is TRUE."]},
    {id:"A12",type:"judge",paragraph:"K",original:"TRUE",answer:"FALSE",
      cause:"comparison",cue:["先找 they 指哪种玩偶，再比较两种材料的耐用程度。","Identify which dolls they refers to, then compare the durability of the two materials."],
      evidence:"Hard plastic dolls produced in the 1940s resembled composition dolls in appearance and held up considerably better over time.",
      prompt:"Composition dolls lasted longer than the hard plastic dolls made in the 1940s.",
      pair:["lasted longer","were more durable"],
      meaning:["20 世纪 40 年代的硬塑料玩偶／外形类似合成材料玩偶／耐用程度更高。","Hard plastic dolls from the 1940s / resembled composition dolls / and were much more durable."],
      check:["回指 they 时先读上一句主语，它指 1940 年代硬塑料玩偶。把外形相似和耐用程度分开检查。","Find the subject in the previous sentence to resolve they. It refers to the 1940s hard plastic dolls. Separate appearance from durability."],
      why:["K 段把硬塑料玩偶列为更耐用的一方。题干把合成材料玩偶放在前面，并说它更耐用，关系相反，所以选 FALSE。","K makes the hard plastic dolls more durable. The statement makes the composition dolls last longer. That reverses the relationship, so the answer is FALSE."]}
  ]
}, {
  day:"2026-12-24",
  note:[
    "两个分享链接的成绩、用时和作答一致，本站计作一次练习。Q21–22 按鸭圈作为一组计分。",
    "Both shares show the same score, time and answers, so they count as one attempt. Yaquan scores Q21–22 as one group."
  ],
  papers:{
    B:{
      title:"Birds migration",correct:8,total:12,seconds:1204,
      resultUrl:"https://www.yaquan.site/result?shareId=aab53c01-82dd-4a89-beb8-7f10337f3248",
      alternateResultUrl:"https://www.yaquan.site/result?shareId=39049567-3398-40d2-bc12-3f291994c2a5"
    }
  },
  types:{
    heading:{label:["段落标题","Matching headings"],correct:5,total:7},
    multi:{label:["双选","Choose two"],correct:0,total:1},
    fill:{label:["填空","Gap fill"],correct:3,total:4}
  },
  priorities:[
    ["先重做 Q16 和 Q19。读主题句后，用自己的话写一句段意，再回看例子能否支持这句概括。","Redo Q16 and Q19 first. Use the topic sentence to summarise each paragraph in your own words, then check whether the examples support your summary."],
    ["双选题给两个候选选项分别找证据。把「整体感知能力」和「视力」分开核对。","Find separate evidence for each choice. Check overall sensory perception and eyesight as distinct claims."],
    ["填空先圈中心词，再判断空格补的是什么。核对原文和题干的单复数，把能直接抄的修饰语抄准。","In a gap fill, underline the head noun and decide what the gap adds. Compare singular and plural in the passage and question, then copy the modifier accurately."]
  ],
  items:[
    {
      id:"B16",type:"heading",paragraph:"C",original:"I",answer:"B",cause:"scope",
      cue:["先圈段首的「疑问」，再看例子是否都在解释为何飞过更近的合适地点。","Start with the puzzle in the opening, then check what the examples say about passing nearer suitable places."],
      evidence:"Some birds travel beyond areas that already seem to offer enough food and good weather. The writer gives examples of birds that continue much farther and leaves the reason open.",
      prompt:"Which heading best captures the main idea of Paragraph C?",
      choices:[["B","The puzzle of passing over nearer feeding grounds"],["D","Physical adaptations for long flights"],["I","A comparison of short and long migrations"]],
      pair:["pass over apparently suitable places","bypass nearer feeding grounds"],
      meaning:["有些鸟会飞过本来已经合适的地点／继续飞向更远的越冬地／原因仍不清楚。","Some birds pass places that would seem suitable / and continue to more distant wintering grounds / for reasons that remain unclear."],
      check:["把 further than 译成「比……更远」。这里比较的是实际飞行距离与满足生存所需的距离。","Read further than as a comparison between the distance travelled and the distance needed to meet the birds’ needs."],
      why:["B 概括了近处适合生存，鸟却继续远飞的疑问。I 需要整段分别讨论短途和长途迁徙。文中的距离比较是在说明鸟飞过了原本可以停下的地方。","B captures the puzzle of passing suitable places. I would require a discussion of both short- and long-distance migrations. The distance comparison here illustrates how far beyond suitable habitat the birds go."]
    },
    {
      id:"B19",type:"heading",paragraph:"F",original:"C",answer:"A",cause:"scope",
      cue:["先用主题句回答「何时出发」，再把天气、风和凤头麦鸡的例子归到这条主线。","Use the topic sentence to identify when to leave, then connect the weather, wind and lapwing example to that idea."],
      evidence:"Arriving safely depends in part on choosing when to leave. Birds can detect atmospheric changes and use favourable winds. Lapwings depart when a cold spell starts and return ahead of a thaw.",
      prompt:"Which heading best captures the main idea of Paragraph F?",
      choices:[["A","Choosing the right time to migrate"],["C","How weather changes the route taken"],["H","Reaching a destination despite difficult winds"]],
      pair:["choose when to set off","time the migration"],
      meaning:["要安全抵达／出发时机很重要／鸟用气压、冷暖变化和风来判断什么时候动身。","To arrive safely / timing the departure matters / and birds use pressure, temperature changes and wind to decide when to leave."],
      check:["when、at the onset of 和 ahead of 都指时间。把离开与返回各自的时间信号标出来。","When, at the onset of and ahead of all refer to time. Mark the separate cues for departure and return."],
      why:["A 能概括段首和后面的例子。C 把天气的作用概括为路线选择。文中凤头麦鸡的出发与返回都用天气事件标记时机。","A covers the opening and the examples. C focuses on route choice. The lapwing example uses weather events to mark the timing of departure and return."]
    },
    {
      id:"B21",number:"21–22",type:"multi",paragraph:"C / E",original:"A, D",answer:"A, C",cause:"missing",
      cue:["给两个选项分别找原文证据。核对 D 的比较属性是不是单独的视力。","Find separate proof for each choice. Check whether the comparison in D specifically concerns eyesight."],
      evidence:"Paragraph C describes birds continuing past suitable habitats. Paragraph E explains that travelling at night reduces the danger of losing water and discusses several kinds of sensory cue.",
      prompt:"Choose TWO statements supported by the passage.",
      choices:[["A","Birds may fly farther than they need to."],["C","Night flight can reduce birds’ need for water."],["D","Birds have sharper eyesight than people."]],
      pair:["a lower risk of dehydration on night flights","less water needed on night flights"],
      meaning:["有些鸟飞过了本可利用的栖息地／夜间飞行能降低脱水风险／原文还提到鸟的整体感知能力较强。","Some birds fly past habitats they could use / night travel reduces the risk of dehydration / and the passage describes birds’ broader sensory powers."],
      check:["把比较的属性拆开。sensory perception 指整体感知，eyesight 专指视力。核对夜间飞行和脱水风险的关系。","Identify the exact quality being compared. Sensory perception covers several senses, and eyesight refers specifically to vision. Verify how night flights affect dehydration."],
      why:["A 已选对，C 段写鸟飞过了更近的合适地点。漏选的 C 对应夜飞降低脱水风险。D 把整体感知缩成了视力比较，原文没有单独给出这项比较。","A was already correct. Paragraph C describes birds passing suitable areas. The missing choice C follows from the lower dehydration risk during night flight. D makes a specific eyesight comparison that the passage does not establish."]
    },
    {
      id:"B26",type:"fill",paragraph:"F",original:"weather",answer:"visible",cause:"locate",
      cue:["先圈 signs，问空格要修饰什么。回原文找表示「肉眼可察觉」的词。","Underline signs and identify what the gap describes. Locate the word for what can be seen."],
      evidence:"Birds can detect small changes in air pressure and may respond to changing weather before any visible indication appears.",
      prompt:"Birds can detect changes in the weather without any ______ signs. Write one word from the evidence.",
      pair:["before an observable sign appears","without visible signs"],
      meaning:["鸟已经感知到天气变化／在出现任何可见迹象之前。","Birds detect the change in weather / before any visible signs appear."],
      check:["signs 是复数中心词。原文用单数 sign，题干用复数 signs，修饰它的 visible 保持原形。","Signs is the plural head noun. The source has singular sign, and the question uses plural signs. The adjective visible stays the same."],
      why:["weather 已经说明鸟感知的是天气。空格要补的是迹象的特点，即能被看见的 visible。","Weather is what the birds detect. The gap describes the signs, so the required word is visible."]
    }
  ]
}];
