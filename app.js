import "@fontsource-variable/noto-sans-kr";
import "./style.css";
import {
  createIcons,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  List,
  PenLine,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide";
import { extract, learn } from "./learn";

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
      ChevronRight,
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
function readNotes() {
  const stored = JSON.parse(localStorage.getItem("moa") || "null") ?? [];
  // Earlier releases reserved themes 0–2 for undated, built-in notes.
  const notes = stored.filter(
    (note) => "date" in note || ![0, 1, 2].includes(note.theme),
  );
  if (notes.length !== stored.length) save(notes);
  return notes;
}
const docs = readNotes();
const guides = new WeakMap();
function guide(doc) {
  if (!guides.has(doc)) guides.set(doc, learn(doc.text));
  return guides.get(doc);
}
let page = "내 노트";
let view = "list";
let sortBy = "recent";
let studying = false;
function save(notes = docs) {
  try {
    localStorage.setItem("moa", JSON.stringify(notes));
  } catch {
    alert("저장 공간이 부족합니다. 변경한 내용은 탭을 닫으면 사라집니다.");
  }
}

function modal(title, body = "") {
  $("dialog section").innerHTML = `<h2 id="dialog-title">${title}</h2>${body}`;
  if (!dialog.open) dialog.showModal();
}
$("#close").onclick = () => dialog.close();
$("#help").onclick = () =>
  modal(
    "도움말",
    `<h3>파일 올리기</h3>
    <p>‘파일 올리기’를 누르거나 화면에 파일을 끌어다 놓으세요. PDF, DOCX, TXT, MD 파일을 한 번에 하나씩 올릴 수 있습니다. 용량은 20MB, 분량은 30만 자까지입니다.</p>
    <p>스캔한 이미지나 암호가 걸린 문서는 읽을 수 없습니다. 글을 복사할 수 있다면 ‘직접 입력’에 붙여 넣으세요.</p>
    <h3>요약과 복습</h3>
    <p>노트를 열면 원문에서 고른 주요 문장이 나옵니다. ‘암기 카드’에서 답을 떠올려 보거나 ‘퀴즈’에서 직접 답을 써 볼 수 있습니다.</p>
    <h3>저장 위치</h3>
    <p>노트와 학습 기록은 지금 쓰는 브라우저에만 저장됩니다. 사이트 데이터를 지우면 노트도 삭제되니 원본은 따로 보관하세요.</p>`,
  );

function bookmark(doc) {
  return `<button class="mark" aria-label="북마크" title="${doc.star ? "북마크 해제" : "북마크 추가"}" aria-pressed="${!!doc.star}" data-star="${docs.indexOf(doc)}">${icon("bookmark")}</button>`;
}

function tile(doc) {
  const i = docs.indexOf(doc);
  const { summary, cards } = guide(doc);
  const stamp =
    page === "학습 기록" && doc.opened
      ? new Date(doc.opened).toLocaleDateString("ko-KR") + " 열람"
      : doc.date;
  const excerpt = summary.find((line) => line !== doc.title) || doc.text;
  const quiz = doc.result
    ? "퀴즈 " + doc.result
    : "퀴즈 " + cards.length + "문제";
  return `<article class="tile">
    <button class="open" data-open="${i}">
      <span class="meta"><span>${safe(doc.tag)}</span>${stamp ? " · " + safe(stamp) : ""}</span>
      <strong>${safe(doc.title)}</strong>
      <span class="excerpt">${safe(excerpt.slice(0, 160))}</span>
    </button>
    <button class="quick" data-quiz="${i}" title="퀴즈 풀기">${safe(quiz)} ${icon("chevron-right")}</button>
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
  const query = search.value.trim();
  $(".bar h1").textContent = query ? "검색 결과" : "내 노트";
  $(".shelf").className = "shelf " + view;
  const empty = query
    ? "검색 결과가 없습니다."
    : {
        "내 노트": "파일을 올리거나 직접 입력하면 여기에 노트가 생깁니다.",
        북마크: "노트 옆의 책갈피를 누르면 이곳에 모아 볼 수 있습니다.",
        "학습 기록": "아직 열어 본 노트가 없습니다.",
      }[page];
  $(".shelf").innerHTML =
    list.map(tile).join("") || `<p class="empty">${empty}</p>`;
  $("nav [aria-current] span").textContent = list.length;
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
  $(".search").hidden = !docs.length;
  if (!docs.length) {
    search.value = "";
    main.innerHTML = `<section class="start">
      <h1>새 노트</h1>
      <button class="drop" id="upload" aria-label="파일 올리기" aria-describedby="file-types">
        <span>파일을 선택하거나 끌어다 놓으세요.</span>
        <small id="file-types">PDF, DOCX, TXT, MD · 최대 20MB</small>
        <span class="btn primary">${icon("upload")}파일 올리기</span>
      </button>
      <button class="write" id="paste">${icon("pen-line")}직접 입력${icon("chevron-right")}</button>
    </section>`;
    icons();
    return;
  }
  main.innerHTML = `<section class="library">
      <div class="bar">
        <h1></h1>
        <div class="actions">
          <button class="btn" id="paste">${icon("pen-line")}직접 입력</button>
          <button class="btn primary" id="upload" title="PDF, DOCX, TXT, MD · 최대 20MB">${icon("upload")}파일 올리기</button>
        </div>
      </div>
      <div class="filters">
        <nav aria-label="노트 분류">
          ${["내 노트", "북마크", "학습 기록"]
            .map(
              (name) =>
                `<button data-go="${name}" ${name === page ? 'aria-current="page"' : ""}>${name === "내 노트" ? "전체" : name}${name === page ? '<span aria-live="polite"></span>' : ""}</button>`,
            )
            .join("")}
        </nav>
        <div class="tools">
          ${
            page === "학습 기록"
              ? ""
              : `<label class="sort"><select aria-label="정렬 순서">
            <option value="recent">최근 본 순</option><option value="title">제목순</option>
          </select>${icon("chevron-down")}</label>`
          }
          <button data-view="list" aria-label="목록 보기" title="목록 보기">${icon("list")}</button>
          <button data-view="grid" aria-label="모아 보기" title="모아 보기">${icon("layout-grid")}</button>
        </div>
      </div>
      <div class="shelf"></div>
    </section>`;
  if ($(".sort select")) {
    $(".sort select").value = sortBy;
    $(".sort select").onchange = (e) => {
      sortBy = e.target.value;
      renderList();
    };
  }
  renderList();
}
search.oninput = () => {
  if (studying) home(page, true);
  else if (docs.length) renderList();
};
document.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    docs.length &&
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
  if (btn.id === "upload") return file.click();
  if (btn.id === "paste") return paste();
  const { go, open, star, quiz, view: choice } = btn.dataset;
  if (go) home(go, !!btn.closest("nav"));
  if (choice) {
    view = choice;
    renderList();
  }
  if (star != null) {
    const doc = docs[star];
    doc.star = !doc.star;
    save();
    btn.setAttribute("aria-pressed", doc.star);
    btn.title = doc.star ? "북마크 해제" : "북마크 추가";
    if (!studying && page === "북마크") renderList();
  }
  if (open != null) study(docs[open]);
  if (quiz != null) study(docs[quiz], 2);
});

document.addEventListener("dragover", (e) => {
  if (!e.dataTransfer.types.includes("Files")) return;
  e.preventDefault();
  if (!studying && !dialog.open) main.classList.add("drag");
});
document.addEventListener("dragleave", (e) => {
  if (!e.relatedTarget) main.classList.remove("drag");
});
document.addEventListener("drop", (e) => {
  if (!e.dataTransfer.types.includes("Files")) return;
  e.preventDefault();
  main.classList.remove("drag");
  if (studying || dialog.open) return;
  if (e.dataTransfer.files.length > 1) {
    modal("파일은 한 번에 하나씩 올려 주세요.");
    return;
  }
  load(e.dataTransfer.files[0]);
});

function paste() {
  modal(
    "직접 입력",
    `<form>
      <input name="title" aria-label="노트 제목" placeholder="제목 (선택)" maxlength="100">
      <textarea name="text" required aria-label="노트 내용" placeholder="내용을 입력하거나 붙여넣으세요." maxlength="300000"></textarea>
      <p class="error" role="alert"></p><button class="btn primary">저장</button>
    </form>`,
  );
  $("dialog textarea").focus();
  $("dialog form").onsubmit = (e) => {
    e.preventDefault();
    const fields = new FormData(e.target);
    const text = fields.get("text").trim();
    if (!/[\p{L}\p{N}]/u.test(text)) {
      $(".error").textContent = "내용을 입력하세요.";
      return;
    }
    add(fields.get("title").trim() || text.slice(0, 25), text, "텍스트");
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
        "문서에서 글자를 찾지 못했습니다. 텍스트를 선택할 수 있는 파일을 올려 주세요.",
      );
    add(
      f.name.replace(/\.[^.]+$/, "") || f.name,
      text,
      f.name.split(".").pop().toUpperCase(),
    );
  } catch (e) {
    if (active())
      modal(
        "파일을 열 수 없습니다",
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
    date: new Date().toLocaleDateString("ko-KR"),
  };
  docs.unshift(doc);
  page = "내 노트";
  search.value = "";
  study(doc);
}
home();

function study(doc, initialTab = 0) {
  studying = true;
  $(".search").hidden = false;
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
    <small>${safe(doc.tag)}${doc.date ? " · " + safe(doc.date) : ""}</small>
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
        <button class="btn primary">암기 카드 보기 ${icon("arrow-right")}</button>`;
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
        <h2>${quiz ? cards.length + "문제 중 " + score + "문제 정답" : "암기 카드 " + cards.length + "장 복습 완료"}</h2>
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
  tab(initialTab);
}
