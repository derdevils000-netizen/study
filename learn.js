import { unzipSync, strFromU8 } from "fflate";
function captions(source) {
  const lines = [];
  for (const block of source.replace(/\r\n?/g, "\n").split(/\n[ \t]*\n/)) {
    const rows = block.trim().split("\n");
    const time = rows.findIndex((row) =>
      /^(?:\d+:)?\d{2}:\d{2}[.,]\d+\s+-->/.test(row),
    );
    if (time < 0) continue;
    for (const row of rows.slice(time + 1)) {
      const text = row.replace(/<[^>]*>/g, "").trim();
      if (text && text !== lines.at(-1)) lines.push(text);
    }
  }
  return lines.join("\n");
}

export async function extract(file) {
  if (file.size > 20 * 1024 * 1024)
    throw Error("20MB 이하의 파일을 선택해 주세요.");
  const ext = file.name.split(".").pop().toLowerCase();
  if (["txt", "md"].includes(ext)) return file.text();
  if (["srt", "vtt"].includes(ext)) return captions(await file.text());
  const data = new Uint8Array(await file.arrayBuffer());
  if (ext === "docx") {
    const chunks = unzipSync(data, {
      filter: (f) =>
        f.name === "word/document.xml" && f.originalSize < 30000000,
    });
    const xml = new DOMParser().parseFromString(
      strFromU8(chunks["word/document.xml"]),
      "application/xml",
    );
    return [...xml.getElementsByTagNameNS("*", "p")]
      .map((p) => p.textContent)
      .join("\n");
  }
  if (ext !== "pdf")
    throw Error("PDF, DOCX, TXT, MD, SRT, VTT 파일을 선택해 주세요.");
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const task = pdf.getDocument({ data });
  const doc = await task.promise;
  try {
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      pages.push(
        (await page.getTextContent()).items.map((t) => t.str).join(" "),
      );
    }
    return pages.join("\n");
  } finally {
    await task.destroy();
  }
}
const ignore = new Set(
  (
    "이 그 것 수 등 때 및 있다 한다 된다 이다 있는 없는 또는 대한 것은 통해 이를 위해 " +
    "그리고 하는 되는 매우 이런 또한 여러 다른 같은 가장 중요한 역할 과정 의미 말한다 " +
    "a an the and or are for to at by in of on be is it that with this from was were"
  ).split(" "),
);
const token = /[\p{L}\p{M}\p{N}]+/gu;
const modifier = /(?:하는|되는|있는|없는)$/;
function stem(word) {
  if (ignore.has(word) || modifier.test(word)) return word;
  return word.replace(
    /^(.+?)(에서는|에서|으로|이다|이란|은|는|을|를|(?<=..)[이가의와과에로])$/u,
    "$1",
  );
}
function questionFor(line, answer) {
  // Match the same token that supplied the answer, leaving its particle in place.
  return line.replace(token, (word) =>
    stem(word) === answer ? "[     ]" + word.slice(answer.length) : word,
  );
}
export function learn(text) {
  const lines = [
    ...new Set(
      text
        .split(/\n+|(?<=[.!?。])\s+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  const freq = new Map();
  const ranked = lines.map((line, i) => {
    const terms = [...new Set((line.match(token) || []).map(stem))].filter(
      (w) =>
        !ignore.has(w.toLowerCase()) &&
        !modifier.test(w) &&
        !/[가-힣]다$/.test(w),
    );
    terms.forEach((w) => freq.set(w, (freq.get(w) || 0) + 1));
    return { line, i, terms };
  });
  for (const item of ranked) {
    const { terms, line } = item;
    terms.sort((a, b) => freq.get(b) - freq.get(a));
    item.score =
      (terms.reduce((n, w) => n + Math.log(1 + freq.get(w)), 0) /
        Math.sqrt(terms.length || 1)) *
      (line.length < 12 ? 0.5 : 1);
  }
  const intro = ranked
    .slice(0, 3)
    .find(
      ({ line, terms }) =>
        terms.length &&
        ((/(?:은|는|란)\s/.test(line) && /다[.!?。]?$/.test(line)) ||
          /\s(?:is|are)\s/i.test(line)),
    );
  if (intro) intro.score = Infinity;
  ranked.sort((a, b) => b.score - a.score);
  const limit = Math.min(6, Math.max(2, Math.ceil(lines.length * 0.35)));
  const summary = ranked
    .slice(0, limit)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.line);
  const cards = [],
    used = new Set();
  for (const { line, terms } of ranked) {
    const answer = terms.find((t) => !used.has(t)) || terms[0];
    if (!answer) continue;
    used.add(answer);
    cards.push({ answer, question: questionFor(line, answer), line });
    if (cards.length === 10) break;
  }
  if (!cards.length) {
    const line = lines.find((s) => /[\p{L}\p{N}]/u.test(s));
    if (line) {
      const answer = stem(line.match(token)[0]);
      cards.push({ answer, question: questionFor(line, answer), line });
    }
  }
  return { summary, cards };
}
