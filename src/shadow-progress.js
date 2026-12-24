"use strict";

const ShadowProgress = (() => {
  const keyPattern = /^h:([a-f0-9]{16}):(0|[1-9]\d{0,2})$/;

  function decode(entry) {
    const match = keyPattern.exec(entry?.key);
    if (!match || +match[2] >= 200 || typeof entry.note !== "string" || entry.note.length > 5500) return null;
    let note;
    try { note = JSON.parse(entry.note); } catch { return null; }
    if (!note || typeof note.title !== "string" || note.title.length > 100 ||
        !Number.isSafeInteger(note.at) || note.at <= 0 || note.at > 8640000000000000 ||
        typeof note.ref !== "string" || !/^[a-z]+(?:'[a-z]+)?(?: [a-z]+(?:'[a-z]+)?)*$/.test(note.ref) ||
        typeof note.marks !== "string" || !/^[02]{1,220}$/.test(note.marks) ||
        (note.code !== null && typeof note.code !== "boolean")) return null;
    const words = note.ref.split(" ");
    const hits = count(note.marks, "2");
    if (words.length !== note.marks.length || entry.value !== `${hits}/${words.length}`) return null;
    return { track: match[1], clip: +match[2], title: note.title, at: note.at,
      words, marks: note.marks, code: note.code, hits, total: words.length };
  }

  function encode(track, clip, title, comparison, code, at) {
    return {
      key: `h:${track}:${clip}`,
      value: `${comparison.hits}/${comparison.a.length}`,
      note: JSON.stringify({ at, title: title.slice(0, 100), ref: comparison.a.join(" "),
        marks: comparison.map.map(index => index < 0 ? "0" : "2").join(""), code })
    };
  }

  function count(marks, match) {
    return Array.from(marks).filter(mark => mark === match).length;
  }

  function spans(words, test) {
    const lines = [];
    let start = -1;
    for (let i = 0; i <= words.length; i++) {
      if (i < words.length && test(i)) {
        if (start < 0) start = i;
      } else if (start >= 0) {
        lines.push({ index: start, end: i, text: words.slice(start, i).join(" ") });
        start = -1;
      }
    }
    return lines;
  }

  // Each occurrence is tied to a position in a particular excerpt.
  function repeated(samples) {
    const scopes = new Map();
    for (const sample of samples) {
      const key = sample.key + "\n" + sample.words.join(" ");
      if (!scopes.has(key)) scopes.set(key, { sample, total: 0, misses: sample.words.map(() => 0) });
      const group = scopes.get(key);
      group.total++;
      for (let i = 0; i < sample.marks.length; i++) {
        if (sample.marks[i] === "0") group.misses[i]++;
      }
    }
    const items = [];
    for (const { sample, total, misses } of scopes.values()) {
      for (const n of new Set(misses.filter(count => count >= 2))) {
        for (const span of spans(sample.words, i => misses[i] === n)) {
          items.push({ ...span, count: n, total, sample });
        }
      }
    }
    return items.sort((a, b) => b.count - a.count || b.count / b.total - a.count / a.total ||
      b.end - b.index - (a.end - a.index));
  }

  const isSession = record => record.entries[0]?.key.startsWith("h:");
  const rate = (hits, total) => (100 * hits / total).toFixed(1) + "%";
  return { decode, encode, count, spans, repeated, isSession, rate };
})();
