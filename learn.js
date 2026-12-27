import { unzipSync, strFromU8 } from "fflate";
export async function extract(file) {
  if (file.size > 20 * 1024 * 1024)
    throw Error("20MB 이하의 파일을 선택해 주세요.");
  const ext = file.name.split(".").pop().toLowerCase();
  if (["txt", "md"].includes(ext)) return file.text();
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
  if (ext !== "pdf") throw Error("PDF, DOCX, TXT, MD 파일을 선택해 주세요.");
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
  "있다 한다 된다 이다 있는 또는 대한 것은 통해 이를 위해 그리고 하는 매우 the and are for is that with this from".split(
    " ",
  ),
);
function words(line) {
  return (line.match(/[가-힣a-zA-Z0-9]+/g) || [])
    .map((w) =>
      w.replace(
        /^([가-힣]{2,}?)(에서는|에서|으로|이다|은|는|을|를|이|가|의|와|과|에|로)$/,
        "$1",
      ),
    )
    .filter((w) => w.length > 1 && !ignore.has(w.toLowerCase()));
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
    const terms = [...new Set(words(line))];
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
  ranked.sort((a, b) => b.score - a.score);
  const summary = ranked
    .slice(0, Math.min(6, Math.max(2, Math.ceil(lines.length * 0.35))))
    .sort((a, b) => a.i - b.i)
    .map((x) => x.line);
  const cards = [],
    used = new Set();
  for (const { line, terms } of ranked) {
    const answer =
      terms.find((t) => !used.has(t)) ||
      terms[0] ||
      line.match(/[\p{L}\p{N}]+/u)?.[0];
    if (!answer) continue;
    used.add(answer);
    cards.push({ answer, question: line.replaceAll(answer, "[     ]"), line });
    if (cards.length === 10) break;
  }
  return { summary, cards };
}
