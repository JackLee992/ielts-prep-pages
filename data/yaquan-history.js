"use strict";

function listeningShareURL(shareId){
  return "https://www.yaquan.site/listening-result?shareId="+encodeURIComponent(shareId);
}

function listeningAttemptRows(track,attempt){
  const normal=value=>value.trim().toLowerCase();
  return track.questions.map((item,i)=>{
    const given=attempt.answers[i]??"";
    return {...item, question:i+1, given, correct:normal(item.answer)===normal(given)};
  });
}

const yaquanHistoryData = [
  ...shadowLibrary.additionalTracks.flatMap(track=>(track.attempts??[]).map((attempt,index)=>({
    subject:"listening",date:track.date,paper:attempt.shareId,track:track.id,pass:index+1,
    resultUrl:listeningShareURL(attempt.shareId),score:{correct:attempt.correct,total:track.questions.length},
    errors:listeningAttemptRows(track,attempt).filter(row=>!row.correct)
  }))),
  {subject:"reading", date:"2026-12-24", review:"B", paper:"aab53c01-82dd-4a89-beb8-7f10337f3248"},
  {subject:"reading", date:"2026-12-23", review:"A"},
  {subject:"listening", date:"2026-12-22", paper:"21601a5f-7472-4c73-a18a-aede42b0aaec", track:"a6e65e21c1220001"},
  {subject:"listening", date:"2026-12-22", paper:"0cba89ae-45a2-4b1d-bc72-ee3928dd6408", track:"a6e65e21c1220002"},
  {subject:"reading", date:"2026-12-22", review:"R"},
  {subject:"reading", date:"2026-12-22", review:"D"},
  {
    subject:"listening", date:"2026-12-21", paper:"2ca2c4f2-8ead-425a-ac33-0c890d253c25",
    title:["皮尔森房产中介购房登记","Pearson’s estate agency registration form for house purchase"],
    score:{correct:8,total:10}, duration:392,
    errors:[
      {question:8,given:"120,000",answer:"120000",tag:["数字格式","Number format"],
        tip:["数值听对了。鸭圈按 120000 判分，重做时用连续数字核对。","The amount was right. Yaquan marks this answer as 120000. Use consecutive digits when redoing it here."]},
      {question:9,given:"Park Squire",answer:"Park Square",tag:["地名","Place name"],
        tip:["回听银行网点的位置，着重辨认 square，并默写整个地名 Park Square。","Replay the bank location and listen for square. Then write the whole place name, Park Square."]}
    ]
  },
  {subject:"listening", paper:"06636818-6e24-4027-985d-06756c18b2fa", track:"6b13c6a9a0f5b474", score:{percent:80}},
  {subject:"listening", paper:"977d400f-2722-46c1-8ba8-da96ea12e99f", track:"dfeef32d27584c2d", score:{percent:80}},
  {subject:"listening", paper:"7c11f74f-75ec-4aaf-bbde-652fb42a1d84", track:"6db3a24a7b5435ba"},
  {subject:"listening", paper:"97d0be11-7b10-4645-a33d-f932a9695551", track:"c7026e89f25e0e1d",
    resultUrl:"https://www.yaquan.site/listening-result?paperId=97d0be11-7b10-4645-a33d-f932a9695551"}
];
