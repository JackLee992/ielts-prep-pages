"use strict";

const ShadowKeywords = (() => {
  const units = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
  const ordinals = "zeroth first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth".split(" ");
  const tens = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  const tensOrd = "twentieth thirtieth fortieth fiftieth sixtieth seventieth eightieth ninetieth".split(" ");
  const values = new Map([
    ...units.flatMap((name, i) => [[name, i], [ordinals[i], i]]),
    ...tens.flatMap((name, i) => [[name, 20 + 10 * i], [tensOrd[i], 20 + 10 * i]]),
    ["oh", 0], ["o", 0], ["a", 1], ["hundred", 100], ["hundredth", 100], ["thousand", 1000], ["thousandth", 1000]
  ]);
  const either = list => "(?:" + list.join("|") + ")";
  const gap = "[ \\t-]+";
  const digit = either(units.slice(0, 10));
  const underHundred = either([
    either(tens) + "(?:" + gap + either([...units.slice(1, 10), ...ordinals.slice(1, 10)]) + ")?",
    ...tensOrd, ...units, ...ordinals
  ]);
  const hundreds = either([
    either(["a", ...units.slice(1, 10)]) + gap + "hundred(?:th)?(?:" + gap + "(?:and" + gap + ")?" + underHundred + ")?",
    underHundred
  ]);
  const thousands = either([hundreds, "a"]) + gap +
    "thousand(?:th)?(?:" + gap + "(?:and" + gap + ")?" + hundreds + ")?";
  const numeric = new RegExp([
    "\\b(?:double|triple)" + gap + "(?:" + digit + "|oh|o|[0-9])\\b",
    "\\d+(?:\\.\\d+)?(?:(?:st|nd|rd|th)(?![a-z]))?",
    "\\b" + either([thousands, hundreds, "oh", "o"]) + "\\b"
  ].join("|"), "g");

  function numberText(phrase) {
    if (/^\d/.test(phrase)) return phrase.replace(/(?:st|nd|rd|th)$/, "");
    const parts = phrase.split(/[ \t-]+/);
    if (parts[0] === "double" || parts[0] === "triple")
      return String(values.get(parts[1]) ?? parts[1]).repeat(parts[0] === "double" ? 2 : 3);
    let total = 0, block = 0;
    for (const part of parts) {
      const value = values.get(part) || 0;
      if (value === 1000) {
        total += block * value;
        block = 0;
      } else block = value === 100 ? block * value : block + value;
    }
    return String(total + block);
  }

  function numbers(input) {
    const text = input.normalize("NFKC").toLowerCase().replace(/[‐‑–—]/g, "-");
    const singles = new Set(), runs = new Set();
    let current = "", end = 0;
    for (const match of text.matchAll(numeric)) {
      if (/[^ \t()-]/.test(text.slice(end, match.index))) {
        if (current) runs.add(current);
        current = "";
      }
      const value = numberText(match[0]);
      singles.add(value);
      current += value;
      end = match.index + match[0].length;
    }
    if (current) runs.add(current);
    return { singles, runs };
  }

  const split = value => value.split(/\s*[|/·;；，\n]\s*/).filter(Boolean);
  const hasPhrase = (haystack, phrase) => !!phrase && haystack.includes(" " + phrase + " ");
  const phrase = (input, words) => words(input.normalize("NFKC").replace(/([a-z])['’]s\b/gi, "$1")).join(" ");

  function targets(track, index, words) {
    const clip = track.clips[index];
    const deck = typeof shadowLibrary === "undefined" ? [] : [shadowLibrary.track, ...(shadowLibrary.additionalTracks || [])];
    const original = deck.find(source => source.id === track.id);
    const curated = typeof shadowKeywords === "undefined" ? null : shadowKeywords[track.id]?.[index];
    if (curated && clip.ref === original?.clips[index]?.ref) return curated.map(split);

    const reference = " " + phrase(clip.ref, words) + " ";
    const lexicals = [clip.focus[0], clip.focus[2]].map(category => split(category)
      .map(target => target.trim())
      .filter(target => hasPhrase(reference, phrase(target, words))));
    const referenceNumbers = numbers(clip.ref);
    const code = typeof clip.code === "string" ? clip.code.replace(/\D/g, "") : "";
    const figures = code && referenceNumbers.runs.has(code) ? ["=" + code] :
      [...numbers(clip.focus[1]).singles].filter(value => referenceNumbers.singles.has(value));
    return [figures, ...lexicals];
  }

  function check(targets, notes, words) {
    const seen = numbers(notes);
    const entered = " " + phrase(notes, words) + " ";
    return targets.map((group, index) => group.map(target => {
      const exact = index === 0 && target.startsWith("=");
      const label = exact ? target.slice(1) : target;
      const hit = index === 0
        ? (exact ? seen.runs : seen.singles).has(label)
        : hasPhrase(entered, phrase(label, words));
      return { label, hit };
    }));
  }

  return { targets, check };
})();
