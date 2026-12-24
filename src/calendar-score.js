"use strict";
// Shared by the dashboard and the full date/time drills.
const CalendarScore = (() => {
  const monthNames = "January February March April May June July August September October November December".toLowerCase().split(" ");
  const ordinals = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth twenty-first twenty-second twenty-third twenty-fourth twenty-fifth twenty-sixth twenty-seventh twenty-eighth twenty-ninth thirtieth thirty-first".split(" ");
  const suffixFor = day => [11,12,13].includes(day % 100) ? "th" : ({1:"st",2:"nd",3:"rd"}[day % 10] || "th");
  function dateMatches(item, value) {
    const input = value.trim().toLowerCase().replace(/[.,]/g," ").replace(/\s+/g," ").trim();
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
    if (iso) return item.y === +iso[1] && item.m === +iso[2] && item.d === +iso[3];
    const month = monthNames[item.m-1], abbr = month.slice(0,3);
    const suffix = suffixFor(item.d);
    const writtenDay = item.d < 10 ? "0?" + item.d : String(item.d);
    const day = "(?:"+writtenDay+"(?:"+suffix+")?|"+ordinals[item.d-1].replace("-","[- ]")+")";
    const name = "(?:"+[month,abbr,...(item.m===9?["sept"]:[])].join("|")+")";
    const year = item.y ? " "+item.y : "";
    return new RegExp("^(?:(?:the )?"+day+"(?: of)? "+name+"|"+name+" (?:the )?"+day+")"+year+"$").test(input);
  }
  const monthNumbers = new Map();
  monthNames.forEach((name,i) => {
    monthNumbers.set(name,i+1);
    monthNumbers.set(name.slice(0,3),i+1);
  });
  monthNumbers.set("sept",9);
  const observedMisspellings = new Set(["orgust","ogas","spect","januray","feburary"]);
  function dateScore(item,value) {
    const text = value.toLowerCase().replace(/[.,]/g," ").replace(/\s+/g," ").trim();
    const present = Boolean(text && !/^[-—]+$/.test(text));
    const withYear = Boolean(item.y);
    const complete = dateMatches(item,value);
    if (complete) {
      return {present,month:true,day:true,monthDay:true,year:withYear,complete,suffixOnly:false,issues:[]};
    }
    const issues = [];
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    const words = text.split(" ");
    const monthWord = words.find(word => monthNumbers.has(word));
    const dayWord = words.find(word => /^\d{1,2}[a-z]*$/.test(word));
    const dayMatch = /^(\d+)([a-z]*)$/.exec(dayWord || "");
    const yearWord = iso ? iso[1] : words.find(word => /^\d{3,4}$/.test(word));
    const writtenMonth = iso ? Number(iso[2]) : monthNumbers.get(monthWord);
    const ordinal = words.filter(word=>!monthNumbers.has(word) && !observedMisspellings.has(word) &&
      !["the","of"].includes(word) && word!==yearWord).join("-").replace(/-+/g,"-");
    const writtenDay = iso ? Number(iso[3]) : dayMatch ? Number(dayMatch[1]) : ordinals.indexOf(ordinal)+1;
    const month = writtenMonth === item.m;
    const day = writtenDay === item.d;
    const year = withYear && yearWord === String(item.y);
    const invalidSuffix = Boolean(dayMatch?.[2] && dayMatch[2]!==suffixFor(writtenDay));
    const suffixOnly = invalidSuffix && dateMatches(item,text.replace(dayWord,dayMatch[1]));
    if (!present) issues.push("blank");
    else {
      if (!month) issues.push(writtenMonth?"monthWrong":words.some(word=>observedMisspellings.has(word))?"monthSpelling":"monthMissing");
      if (!day) issues.push(writtenDay?"dayWrong":"dayMissing");
      if (invalidSuffix) issues.push("suffix");
      if (withYear && !year) issues.push(yearWord?"yearWrong":"yearMissing");
      if (!withYear && yearWord) issues.push("yearExtra");
      if (!issues.length) issues.push("format");
    }
    return {present,month,day,monthDay:month&&day,year,complete,suffixOnly,issues};
  }
  function extractClock(text) {
    const match = /^(\d{1,2})(?:[:.,](\d{2}))?\s*(.*)$/.exec(text);
    if (!match) return null;
    const suffix = match[3].replace(/\./g,"").trim();
    const period = ({"am":"am","morning":"am","in the morning":"am","pm":"pm","evening":"pm","in the evening":"pm","in the afternoon":"pm"})[suffix] || suffix;
    return {hour:+match[1],minute:+(match[2]||0),period};
  }
  function timeScore(item, value) {
    const text = value.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g," ").replace(/[,;]$/,"").trim();
    const present = Boolean(text && !/^[-—]+$/.test(text));
    let number = false, complete = false;
    if (present && item.n <= 18) {
      const expected = extractClock(item.a), found = extractClock(text);
      if (found) {
        const hour24 = expected.hour % 12 + (["pm","every night"].includes(expected.period) ? 12 : 0);
        const in24h = (["am","pm","every night"].includes(expected.period)) &&
          (found.hour > 12 || found.hour === 0) && found.hour === hour24;
        number = expected.minute === found.minute && (found.hour === expected.hour || in24h);
        complete = number && (found.period === expected.period || (in24h && !found.period && expected.period!=="every night"));
      }
    } else if (present) {
      const expected = /^(\d+|a) (\w+)$/.exec(item.a);
      const small = ["zero","one","two","three","four","five","six","seven","eight","nine","ten"];
      const words = {"a":1,"an":1,"thirteen":13,"fifteen":15,"twenty":20,"thirty":30,"forty":40,"forty-five":45,"fifty-eight":58};
      small.forEach((s,i)=>{words[s]=i;});
      const input = text.replace(/^forty five\b/,"forty-five").replace(/^fifty eight\b/,"fifty-eight");
      const found = /^(\d+|[a-z-]+)\s*([a-z.]*)$/.exec(input);
      if (found) {
        const value = /^[0-9]+$/.test(found[1]) ? +found[1] : words[found[1]];
        number = value === (expected[1] === "a" ? 1 : +expected[1]);
        const unit = found[2].replace(/\.$/,"");
        const aliases = {min:"minute",mins:"minutes",hr:"hour",hrs:"hours",wk:"week",wks:"weeks",yr:"year",yrs:"years",mo:"month",mos:"months"};
        complete = number && (aliases[unit] || unit) === expected[2];
      }
    }
    return {present,number,complete};
  }
  const accepted = (item,value) => item.calendar === "date" ? dateMatches(item,value) : timeScore(item,value).complete;
  const monthNumber = name => monthNumbers.get(name.toLowerCase());
  return {accepted, timeScore, dateScore, monthNumber, dateMatches};
})();
