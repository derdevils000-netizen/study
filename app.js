import "@fontsource-variable/noto-sans-kr";
import "./style.css";
import {
  createIcons,
  House,
  Library,
  Bookmark,
  CircleHelp,
  Upload,
  TextCursorInput,
  ChevronRight,
  FileText,
  Sprout,
  Landmark,
  Orbit,
  ArrowLeft,
  Trash2,
  NotebookPen,
  Clock,
} from "lucide";
import { extract, learn } from "./learn";
import book from "./book.svg";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  dialog = $("dialog"),
  file = $("#file");
const icons = () =>
  createIcons({
    icons: {
      House,
      Library,
      Bookmark,
      CircleHelp,
      Upload,
      TextCursorInput,
      ChevronRight,
      FileText,
      Sprout,
      Landmark,
      Orbit,
      ArrowLeft,
      Trash2,
      NotebookPen,
      Clock,
    },
  });
const icon = (n) => '<i data-lucide="' + n + '"></i>';
const safe = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const samples = [
  [
    "광합성의 원리와 과정",
    "생명과학",
    "광합성은 식물이 빛에너지를 화학 에너지로 바꾸는 과정이다. 엽록체 안의 엽록소가 빛을 흡수한다. 명반응은 틸라코이드 막에서 일어난다. 명반응에서 물이 분해되며 산소가 방출된다. 캘빈 회로는 엽록체의 스트로마에서 진행된다. 캘빈 회로에서는 명반응에서 생성된 ATP와 NADPH를 이용해 이산화탄소를 고정하고 당을 합성한다.",
  ],
  [
    "프랑스 혁명과 시민 사회",
    "세계사",
    "프랑스 혁명은 신분제의 불평등과 왕실의 재정 위기를 배경으로 일어났다. 제3신분 대표들은 국민의회를 결성했다. 1789년 7월 14일 파리 시민들이 바스티유 감옥을 습격했다. 국민의회는 봉건적 특권의 폐지를 선언했다. 프랑스 혁명 과정에서 발표된 인권 선언은 자유와 평등을 강조했다. 1792년 프랑스에서는 왕정이 폐지되고 공화정이 수립되었다.",
  ],
  [
    "원자의 구조와 전자 배치",
    "화학",
    "원자는 양전하를 띤 원자핵과 음전하를 띤 전자로 이루어진다. 원자핵은 양성자와 중성자로 구성된다. 원자 번호는 원자핵 속 양성자의 수와 같다. 전기적으로 중성인 원자에서는 양성자의 수와 전자의 수가 같다. 전자는 에너지가 낮은 오비탈부터 채워진다. 가장 바깥 전자 껍질의 전자는 화학적 성질을 결정하는 데 중요한 역할을 한다.",
  ],
].map(([title, tag, text], theme) => ({ title, tag, text, theme }));
let docs = JSON.parse(localStorage.getItem("moa") || "null") || samples,
  page = "홈";
function save() {
  try {
    localStorage.setItem("moa", JSON.stringify(docs));
  } catch {
    alert(
      "브라우저 저장 공간이 부족합니다. 변경 내용은 현재 탭에서만 유지됩니다.",
    );
  }
}
function modal(html) {
  $("section").innerHTML = html;
  dialog.showModal();
}
$("#close").onclick = () => dialog.close();
$("#help").onclick = () =>
  modal(
    "<h2>모아노트 사용법</h2><p>홈에서 파일을 선택하거나 글을 붙여넣으세요. 반복되는 단어를 기준으로 핵심 문장을 골라 요약하고 빈칸 문제를 만듭니다. 스캔 이미지나 암호화된 문서는 지원하지 않습니다.</p><p>자료와 학습 기록은 이 브라우저에만 저장됩니다. 사이트 데이터를 지우면 함께 삭제됩니다.</p>",
  );
$("#profile").onclick = () =>
  modal(
    "<h2>내 학습 기록</h2><p>내가 올린 자료 " +
      docs.filter((d) => d.date).length +
      "개 · 북마크 " +
      docs.filter((d) => d.star).length +
      "개</p>최근 퀴즈 점수" +
      (docs
        .filter((d) => d.result)
        .map((d) => "<p>" + safe(d.title) + " · " + d.result + "</p>")
        .join("") || "<p>아직 완료한 퀴즈가 없어요.</p>"),
  );
const themes = [
  ["#e0f2df", "#29563d", "#88ce83", "sprout"],
  ["#e3edff", "#344e82", "#98bafb", "landmark"],
  ["#efe6fc", "#61428c", "#c3a4ef", "orbit"],
  ["#ffebd6", "#90491d", "#ffbd76", "notebook-pen"],
];
function tile(d) {
  const [bg, ink, fill, pic] = themes[d.theme],
    i = docs.indexOf(d);
  return `<article class="tile" style="--bg:${bg};--ink:${ink};--fill:${fill}"><button class="open" data-open="${i}"><div class="cover">${icon(pic)}</div><div class="info"><span class="tag">${d.tag}</span><h3>${safe(d.title)}</h3><footer>${icon("file-text")}${d.date || "예시 자료"}<span>퀴즈 ${learn(d.text).cards.length}문제</span></footer></div></button><button class="mark ${d.star ? "saved" : ""}" data-star="${i}" aria-label="북마크" aria-pressed="${!!d.star}">${icon("bookmark")}</button></article>`;
}
function home(next = page) {
  page = next;
  $("nav").innerHTML = ["홈", "내 자료", "북마크"]
    .map(
      (n, i) =>
        `<button data-go="${n}" class="${page === n ? "active" : ""}">${icon(["house", "library", "bookmark"][i])}${n}</button>`,
    )
    .join("");
  const first = page === "홈";
  main.innerHTML =
    (first
      ? `<div class="hero"><img src="${book}" alt=""><h1>오늘은 <em>무엇을</em> 공부할까요?</h1><p>자료를 올리면 핵심 요약부터 암기 카드, 퀴즈까지 만들어 드려요.</p><div class="actions"><button class="btn primary" id="upload">${icon("upload")}파일 업로드</button><button class="btn" id="paste">${icon("text-cursor-input")}텍스트 입력</button></div><small>PDF, DOCX, TXT, MD · 최대 20MB · 여기에 파일을 놓아도 돼요</small></div>`
      : "") +
    `<div class="row"><h2>${first ? "최근 학습 자료" : page}</h2>${first ? '<button data-go="내 자료">전체 보기 ' + icon("chevron-right") + "</button>" : ""}</div><div class="grid"></div>`;
  const list = docs.filter((d) => page !== "북마크" || d.star);
  $(".grid").innerHTML =
    list
      .slice(0, first ? 3 : list.length)
      .map(tile)
      .join("") || "<p>표시할 자료가 없어요.</p>";
  icons();
  if (!first) return;
  $("#upload").onclick = () => file.click();
  const hero = $(".hero");
  hero.ondragover = (e) => {
    e.preventDefault();
    hero.classList.add("drag");
  };
  hero.ondragleave = () => hero.classList.remove("drag");
  hero.ondrop = (e) => {
    e.preventDefault();
    hero.classList.remove("drag");
    load(e.dataTransfer.files[0]);
  };
  $("#paste").onclick = () => {
    modal(
      '<h2>텍스트 입력</h2><form><input placeholder="자료 제목 (선택)" maxlength="100"><textarea required placeholder="공부할 내용을 붙여넣으세요"></textarea><button class="btn primary">학습 자료 만들기</button></form>',
    );
    $("form").onsubmit = (e) => {
      e.preventDefault();
      add(
        $("form input").value.trim() || $("textarea").value.trim().slice(0, 25),
        $("textarea").value,
        "텍스트",
      );
    };
  };
}
document.onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const { go, open, star } = btn.dataset;
  if (go) home(go);
  if (star != null) {
    docs[star].star = !docs[star].star;
    save();
    home();
  }
  if (open != null) {
    const d = docs.splice(+open, 1)[0];
    docs.unshift(d);
    save();
    study(d);
  }
};
async function load(f) {
  if (!f) return;
  modal("<h2>자료를 읽고 있어요…</h2>");
  try {
    add(
      f.name.replace(/\.[^.]+$/, ""),
      await extract(f),
      f.name.split(".").pop().toUpperCase(),
    );
  } catch (e) {
    console.error(e);
    modal(
      "<p>" +
        safe(
          e.message.endsWith("요.")
            ? e.message
            : "파일을 읽을 수 없어요. 문서 형식과 암호 설정을 확인해 주세요.",
        ) +
        "</p>",
    );
  }
}
file.onchange = () => {
  load(file.files[0]);
  file.value = "";
};
function add(title, text, tag) {
  text = text.trim();
  if (text.length > 300000 || !/[\p{L}\p{N}]/u.test(text)) {
    alert("텍스트가 있는 문서를 사용해 주세요. 최대 30만 자까지 지원합니다.");
    if (tag !== "텍스트") dialog.close();
    return;
  }
  dialog.close();
  const d = {
    title,
    text,
    tag,
    theme: 3,
    date: new Date().toLocaleDateString("ko-KR"),
  };
  docs.unshift(d);
  save();
  page = "홈";
  home();
  study(d);
}
home();
function study(d) {
  const { summary, cards } = learn(d.text);
  let index = 0,
    score = 0;
  window.scrollTo(0, 0);
  main.innerHTML = `<div class="row"><button style="margin:0" data-go="${page}">${icon("arrow-left")}돌아가기</button><button id="remove">${icon("trash-2")}삭제</button></div><h2>${safe(d.title)}</h2><div class="tabs"></div><div class="panel"></div>`;
  icons();
  $("#remove").onclick = () => {
    if (confirm("이 자료를 삭제할까요?")) {
      docs.splice(docs.indexOf(d), 1);
      save();
      home();
    }
  };
  const panel = $(".panel");
  function tab(mode) {
    index = score = 0;
    $(".tabs").innerHTML = ["핵심 요약", "암기 카드", "퀴즈", "원문"]
      .map(
        (name, i) =>
          `<button class="${mode === i ? "active" : ""}">${name}</button>`,
      )
      .join("");
    document
      .querySelectorAll(".tabs button")
      .forEach((b, i) => (b.onclick = () => tab(i)));
    if (mode === 0)
      panel.innerHTML =
        "<ol>" +
        summary.map((s) => "<li>" + safe(s) + "</li>").join("") +
        '</ol><button class="btn primary">암기 카드 시작</button>';
    if (mode === 0) panel.querySelector("button").onclick = () => tab(1);
    if (mode === 3) panel.textContent = d.text;
    if (mode === 1 || mode === 2) show(mode);
  }
  function show(mode) {
    const quiz = mode === 2;
    if (index === cards.length) {
      if (quiz) {
        d.result = score + " / " + cards.length;
        save();
      }
      panel.innerHTML =
        '<div class="center"><h2>' +
        (quiz ? "퀴즈 결과 " + d.result : "암기 카드 복습 완료") +
        '</h2><p><button class="btn primary">' +
        (quiz ? "다시 풀기" : "퀴즈 시작") +
        "</button></p></div>";
      panel.querySelector("button").onclick = () => tab(2);
      return;
    }
    const { question, answer, line } = cards[index];
    panel.innerHTML = `<div class="center"><small>빈칸에 들어갈 단어는? · ${index + 1} / ${cards.length}</small><p>${safe(question)}</p><form>${quiz ? '<input required autocomplete="off" aria-label="정답" placeholder="정답 입력">' : ""}<button class="btn primary">${quiz ? "채점하기" : "정답 보기"}</button></form></div>`;
    const form = panel.querySelector("form");
    form.onsubmit = (e) => {
      e.preventDefault();
      const right =
        quiz &&
        form.querySelector("input").value.trim().toLowerCase() ===
          answer.toLowerCase();
      if (right) score++;
      form.outerHTML =
        "<div><h3>" +
        (quiz ? (right ? "정답이에요! " : "다시 기억해 보세요. ") : "") +
        "<em>" +
        safe(answer) +
        "</em></h3><p>" +
        safe(line) +
        '</p><button class="btn primary">' +
        (index === cards.length - 1 ? "완료" : "다음") +
        "</button></div>";
      panel.querySelector("button").onclick = () => {
        index++;
        show(mode);
      };
    };
  }
  tab(0);
}
