import "@fontsource-variable/noto-sans-kr";
import "@fontsource/gowun-batang/korean-700.css";
import "@fontsource/gowun-batang/latin-700.css";
import "./style.css";
import {
  createIcons,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  CircleHelp,
  LayoutGrid,
  List,
  PenLine,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide";
import { extract, learn } from "./learn";
import { samples, sampleGuide } from "./samples";

const $ = (s) => document.querySelector(s);
const main = $("main");
const dialog = $("dialog");
const file = $("#file");
const search = $(".search input");
const icons = () =>
  createIcons({
    icons: {
      ArrowLeft,
      ArrowRight,
      Bookmark,
      Check,
      ChevronDown,
      CircleHelp,
      LayoutGrid,
      List,
      PenLine,
      Search,
      Trash2,
      Upload,
      X,
    },
    attrs: { "aria-hidden": "true" },
  });
const icon = (name) => `<i data-lucide="${name}"></i>`;
const safe = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const docs = JSON.parse(localStorage.getItem("moa") || "null") || [...samples];
const guides = new WeakMap();
function guide(doc) {
  if (!guides.has(doc)) guides.set(doc, sampleGuide(doc) || learn(doc.text));
  return guides.get(doc);
}
let page = "공부방";
let view = "grid";
let sortBy = "recent";
let studying = false;
function save() {
  try {
    localStorage.setItem("moa", JSON.stringify(docs));
  } catch {
    alert("저장 공간이 부족해요. 이번에 바꾼 내용은 탭을 닫으면 사라집니다.");
  }
}

function modal(title, body = "") {
  $("dialog section").innerHTML = `<h2 id="dialog-title">${title}</h2>${body}`;
  if (!dialog.open) dialog.showModal();
}
$("#close").onclick = () => dialog.close();
$("#help").onclick = () =>
  modal(
    "모아노트 사용 안내",
    `
  <h3>노트 만들기</h3>
  <p>공부방에서 파일을 선택하거나 책상 그림 위에 끌어다 놓으세요. 필기한 글을 붙여넣으려면 ‘직접 입력’을 누르세요.</p>
  <p>한 번에 파일 하나, 최대 20MB, 글자 수는 30만 자까지예요. 이미지로 스캔한 PDF나 암호가 걸린 파일은 읽을 수 없어요.</p>
  <h3>복습하기</h3>
  <p>노트를 열면 자주 나오는 단어를 바탕으로 골라낸 핵심 문장이 보여요. 암기 카드로 내용을 익힌 뒤 퀴즈를 풀어 보세요. 예시 노트에는 별도로 작성한 요약과 문제가 들어 있어요.</p>
  <h3>저장 위치</h3>
  <p>노트와 학습 기록은 이 브라우저에만 저장돼요. 사이트 데이터를 지우면 노트도 사라지니 원본은 따로 보관하세요.</p>`,
  );

const hero = `<section class="desk" aria-label="새 노트">
    <h1>새 노트 만들기</h1>
    <p>강의 자료나 필기를 요약하고 퀴즈로 복습하세요.</p>
    <div class="actions">
      <button class="btn primary" id="upload">${icon("upload")}파일 올리기</button>
      <button class="btn" id="paste">${icon("pen-line")}직접 입력</button>
    </div>
    <small>PDF, DOCX, TXT, MD <span>·</span> 최대 20MB</small>
  </section>`;
function bookmark(doc) {
  return `<button class="mark" aria-label="북마크" aria-pressed="${!!doc.star}" data-star="${docs.indexOf(doc)}">${icon("bookmark")}</button>`;
}
const dateLabel = (time) =>
  new Date(time).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
const covers = { PDF: 5, DOCX: 2, TXT: 4, MD: 3, 텍스트: 6 };
function tile(doc) {
  const i = docs.indexOf(doc);
  const uploaded = Boolean(doc.date);
  const color = uploaded ? (covers[doc.tag] ?? 3) : doc.theme;
  const count = guide(doc).cards.length;
  const history = page === "학습 기록";
  const stamp =
    history && doc.opened ? dateLabel(doc.opened) : doc.date || "예시 노트";
  const quiz = doc.result
    ? "퀴즈 " + doc.result
    : history
      ? "퀴즈 미응시"
      : "퀴즈 " + count + "문제";
  return `<article class="tile paper-${color} ${uploaded ? "personal" : "example"}">
    <button class="open" data-open="${i}">
      <span class="subject">${safe(doc.tag)}</span>
      <strong>${safe(doc.title)}</strong>
      ${uploaded && !doc.text.startsWith(doc.title) ? `<span class="excerpt">${safe(doc.text.slice(0, 100))}</span>` : ""}
      <span class="meta">${safe(stamp)} <span>·</span> ${safe(quiz)}</span>
    </button>
    ${bookmark(doc)}
  </article>`;
}
function currentDocs() {
  const q = search.value.trim().toLowerCase();
  const list = docs.filter((doc) => {
    if (page === "북마크" && !doc.star) return false;
    if (page === "학습 기록" && !doc.opened && !doc.result) return false;
    return (
      !q ||
      [doc.title, doc.tag, doc.text].some((s) => s.toLowerCase().includes(q))
    );
  });
  if (sortBy === "title" && page !== "학습 기록")
    list.sort((a, b) => a.title.localeCompare(b.title, "ko"));
  return list;
}
function renderList() {
  const list = currentDocs();
  const history = page === "학습 기록";
  const query = search.value.trim();
  const heading = query ? "검색 결과" : page === "공부방" ? "내 노트" : page;
  $(".library h2").innerHTML = `${heading} <span>${list.length}</span>`;
  $(".shelf").className = "shelf " + (history ? "list" : view);
  const empty = query
    ? "일치하는 노트가 없어요."
    : {
        공부방: "첫 노트를 만들려면 파일을 올리거나 내용을 직접 입력하세요.",
        북마크: "다시 보고 싶은 노트의 책갈피를 눌러 보세요.",
        "학습 기록": "노트를 열면 여기에 읽은 날짜와 퀴즈 점수가 남아요.",
      }[page];
  $(".shelf").innerHTML =
    list.map(tile).join("") || `<p class="empty">${empty}</p>`;
  document
    .querySelectorAll("[data-view]")
    .forEach((btn) =>
      btn.setAttribute("aria-pressed", btn.dataset.view === view),
    );
  icons();
}
function home(next = page, keepSearch = false) {
  page = next;
  studying = false;
  if (!keepSearch) search.value = "";
  document.querySelectorAll("nav button").forEach((b) => {
    if (page === b.dataset.go) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  const history = page === "학습 기록";
  main.innerHTML =
    (page === "공부방" && !search.value.trim() ? hero : "") +
    `<section class="library">
      <div class="bar">
        <h2 aria-live="polite"></h2>
        ${
          history
            ? ""
            : `<div class="tools">
          <label class="sort"><select aria-label="정렬 순서">
            <option value="recent">최근 본 순</option><option value="title">제목순</option>
          </select>${icon("chevron-down")}</label>
          <button data-view="grid" aria-label="표지 보기">${icon("layout-grid")}</button>
          <button data-view="list" aria-label="목록 보기">${icon("list")}</button>
        </div>`
        }
      </div>
      <div class="shelf"></div>
    </section>`;
  if (!history) {
    $(".sort select").value = sortBy;
    $(".sort select").onchange = (e) => {
      sortBy = e.target.value;
      renderList();
    };
  }
  if ($(".desk")) setupDesk();
  renderList();
}
search.oninput = () => home(page, true);
document.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    !dialog.open &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !e.target.matches("input,textarea,select")
  ) {
    e.preventDefault();
    search.focus();
  }
});
document.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const { go, open, star, view: choice } = btn.dataset;
  if (go) home(go);
  if (choice) {
    view = choice;
    renderList();
  }
  if (star != null) {
    const doc = docs[star];
    doc.star = !doc.star;
    save();
    btn.setAttribute("aria-pressed", doc.star);
    if (!studying && page === "북마크") renderList();
  }
  if (open != null) study(docs[open]);
});

function setupDesk() {
  $("#upload").onclick = () => file.click();
  const desk = $(".desk");
  desk.ondragover = (e) => {
    e.preventDefault();
    desk.classList.add("drag");
  };
  desk.ondragleave = () => desk.classList.remove("drag");
  desk.ondrop = (e) => {
    e.preventDefault();
    desk.classList.remove("drag");
    load(e.dataTransfer.files[0]);
  };
  $("#paste").onclick = () => {
    modal(
      "직접 입력",
      `<form>
      <input name="title" aria-label="노트 제목" placeholder="노트 제목 (선택)" maxlength="100">
      <textarea name="text" required aria-label="노트 내용" placeholder="필기한 내용을 쓰거나 붙여넣으세요." maxlength="300000"></textarea>
      <p class="error" role="alert"></p><button class="btn primary">노트 만들기</button>
    </form>`,
    );
    $("dialog textarea").focus();
    $("dialog form").onsubmit = (e) => {
      e.preventDefault();
      const fields = new FormData(e.target);
      const text = fields.get("text").trim();
      if (!/[\p{L}\p{N}]/u.test(text)) {
        $(".error").textContent = "노트에 담을 글을 입력해 주세요.";
        return;
      }
      add(fields.get("title").trim() || text.slice(0, 25), text, "텍스트");
    };
  };
}
async function load(f) {
  if (!f) return;
  modal("파일을 읽는 중…");
  const request = $("#dialog-title");
  const active = () => dialog.open && request.isConnected;
  try {
    const text = (await extract(f)).trim();
    if (!active()) return;
    if (text.length > 300000)
      throw Error("30만 자가 넘는 문서는 나눠서 올려 주세요.");
    if (!/[\p{L}\p{N}]/u.test(text))
      throw Error(
        "글자를 찾지 못했어요. 텍스트를 선택할 수 있는 문서를 올려 주세요.",
      );
    add(
      f.name.replace(/\.[^.]+$/, "") || f.name,
      text,
      f.name.split(".").pop().toUpperCase(),
    );
  } catch (e) {
    if (active())
      modal(
        "파일을 열 수 없어요",
        `<p>${safe(e.message.endsWith("요.") ? e.message : "파일 형식과 암호 설정을 확인해 주세요.")}</p>`,
      );
  }
}
file.onchange = () => {
  load(file.files[0]);
  file.value = "";
};
function add(title, text, tag) {
  dialog.close();
  const doc = {
    title,
    text,
    tag,
    theme: 3,
    date: new Date().toLocaleDateString("ko-KR"),
  };
  docs.unshift(doc);
  study(doc);
}
home();

function study(doc) {
  studying = true;
  docs.splice(docs.indexOf(doc), 1);
  docs.unshift(doc);
  doc.opened = Date.now();
  save();
  const { summary, cards } = guide(doc);
  window.scrollTo(0, 0);
  main.innerHTML = `<article class="reader">
    <div class="reader-bar">
      <button id="back">${icon("arrow-left")}${search.value.trim() ? "검색 결과" : page}</button>
      ${bookmark(doc)}
      <button id="remove" aria-label="노트 삭제" title="노트 삭제">${icon("trash-2")}</button>
    </div>
    <small>${safe(doc.tag)} · ${safe(doc.date || "예시 노트")}</small>
    <h1>${safe(doc.title)}</h1>
    <div class="tabs">${["핵심 요약", "암기 카드", "퀴즈", "원문"].map((label) => `<button>${label}</button>`).join("")}</div>
    <div class="panel"></div>
  </article>`;
  icons();
  $("#back").onclick = () => home(page, true);
  $("#remove").onclick = () => {
    modal(
      "이 노트를 삭제할까요?",
      `<p>노트와 퀴즈 기록이 함께 삭제됩니다.</p>
      <div class="actions"><button class="btn" id="cancel">취소</button><button class="btn danger" id="delete">삭제</button></div>`,
    );
    $("#cancel").onclick = () => dialog.close();
    $("#delete").onclick = () => {
      docs.splice(docs.indexOf(doc), 1);
      save();
      dialog.close();
      home(page, true);
    };
  };
  const panel = $(".panel");
  const tabs = document.querySelectorAll(".tabs button");
  tabs.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        if (!btn.hasAttribute("aria-current")) tab(i);
      }),
  );
  let index, score;
  function tab(mode) {
    index = score = 0;
    tabs.forEach((btn, i) => {
      if (mode === i) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    if (mode === 0) {
      panel.innerHTML = `<ol>${summary.map((s) => "<li>" + safe(s) + "</li>").join("")}</ol>
        <button class="btn primary">암기 카드로 복습하기 ${icon("arrow-right")}</button>`;
      panel.querySelector("button").onclick = () => tab(1);
      icons();
    } else if (mode === 3) {
      panel.innerHTML = '<div class="source"></div>';
      $(".source").textContent = doc.text;
    } else show(mode === 2);
  }
  function show(quiz) {
    if (index === cards.length) {
      if (quiz) {
        doc.result = score + " / " + cards.length;
        save();
      }
      panel.innerHTML = `<div class="practice">
        <h2>${quiz ? cards.length + "문제 중 " + score + "문제 정답" : "카드 " + cards.length + "장을 모두 봤어요."}</h2>
        <div class="actions"><button class="btn">요약 보기</button>
        <button class="btn primary">${quiz ? "다시 풀기" : "퀴즈 풀기"}</button></div></div>`;
      $(".practice .btn").onclick = () => tab(0);
      $(".practice .primary").onclick = () => tab(2);
      return;
    }
    const { question, answer, line } = cards[index];
    const prompt = safe(question).replaceAll(
      "[     ]",
      '<span class="blank" role="img" aria-label="빈칸"></span>',
    );
    panel.innerHTML = `<div class="practice">
      <small>${quiz ? "퀴즈" : "암기 카드"} &nbsp; ${index + 1} / ${cards.length}</small>
      <p class="prompt">${prompt}</p>
      <form>${quiz ? '<input required autocomplete="off" aria-label="정답" placeholder="빈칸에 들어갈 말">' : ""}
        <button class="btn primary">${quiz ? "답 확인" : "정답 보기"}</button>
      </form>
    </div>`;
    const form = panel.querySelector("form");
    const input = form.querySelector("input");
    input?.focus({ preventScroll: true });
    form.onsubmit = (e) => {
      e.preventDefault();
      const response = input?.value.trim();
      const normalize = (s) => s.normalize().toLowerCase().replace(/\s+/g, "");
      const right = quiz && normalize(response) === normalize(answer);
      if (right) score++;
      const last = index === cards.length - 1;
      const label = !last ? "다음" : quiz ? "결과 보기" : "복습 마치기";
      form.outerHTML = `<div class="feedback" aria-live="polite">
        <div class="actions">
          ${quiz && !right ? `<span class="wrong">내 답 &nbsp;${safe(response || "미입력")}</span>` : ""}
          <strong>${right ? icon("check") : ""} 정답 &nbsp;${safe(answer)}</strong>
        </div><p>${safe(line)}</p>
        <button class="btn primary">${label} ${icon("arrow-right")}</button>
      </div>`;
      icons();
      const next = $(".feedback button");
      next.onclick = () => {
        index++;
        show(quiz);
      };
      next.focus({ preventScroll: true });
    };
  }
  tab(0);
}
