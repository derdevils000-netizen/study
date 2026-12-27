import "@fontsource-variable/noto-sans-kr";
import "./style.css";
import { $, safe, icons, icon, dialog, modal, displayName, menu } from "./ui";
import { extract, learn } from "./learn";
import { live } from "./live";

const main = $("main");
const file = $("#file");
const search = $(".search input");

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

const folders = JSON.parse(localStorage.getItem("moa-folders") || "[]");
let folder = "";
function sidebar(doc) {
  const recent = docs.filter((d) => d.opened).slice(0, 8);
  $("#folder-count").textContent = folders.length;
  $("#recent-count").textContent = recent.length;
  $("#all").classList.toggle("selected", !folder && !doc);
  $("#place").textContent = doc?.title || folder || "학습 공간";
  $(".search").hidden = !docs.length;
  $(".folders").innerHTML = folders
    .map(
      (name, i) => `
    <div class="folder-row">
      <button class="side-link ${name === folder && !doc ? "selected" : ""}" data-folder="${i}">
        ${icon("folder")}<span>${safe(name)}</span>
      </button>
      <button class="edit-folder" data-edit="${i}" aria-label="폴더 설정">${icon("ellipsis")}</button>
    </div>`,
    )
    .join("");
  $(".recent").innerHTML = recent
    .map(
      (d) => `
    <button class="side-link ${doc === d ? "selected" : ""}" data-open="${docs.indexOf(d)}">
      ${icon("file-text")}<span>${safe(d.title)}</span>
    </button>`,
    )
    .join("");
}
function folderDialog(index) {
  const name = folders[index];
  modal(
    name ? "폴더 설정" : "새 폴더",
    `<form>
    <input maxlength="48" required placeholder="폴더 이름" aria-label="폴더 이름" autocomplete="off">
    <p class="error" role="alert"></p>
    <div class="actions">
      ${name ? '<button type="button" class="btn danger" id="drop-folder">폴더 삭제</button>' : ""}
      <button class="btn primary">${name ? "저장" : "만들기"}</button>
    </div>
  </form>`,
  );
  const input = $("dialog input");
  input.value = name || "";
  input.focus();
  input.select();
  function update(next) {
    if (!name) folders.push(next);
    else {
      if (next) folders[index] = next;
      else folders.splice(index, 1);
      for (const doc of docs) {
        if (doc.folder === name) doc.folder = next;
      }
      save();
    }
    localStorage.setItem("moa-folders", JSON.stringify(folders));
    dialog.close();
    folder = next;
    home("내 노트");
  }
  $("dialog form").onsubmit = (e) => {
    e.preventDefault();
    const value = input.value.trim();
    if (!value || (value !== name && folders.includes(value))) {
      $(".error").textContent = value
        ? "이미 있는 폴더 이름입니다."
        : "폴더 이름을 입력하세요.";
      return;
    }
    update(value);
  };
  if (name)
    $("#drop-folder").onclick = () => {
      modal(
        "폴더를 삭제할까요?",
        `<p>자료는 삭제되지 않고 ‘모든 자료’에 남습니다.</p>
      <div class="actions"><button class="btn" id="cancel">취소</button><button class="btn danger" id="drop-confirm">폴더 삭제</button></div>`,
      );
      $("#cancel").onclick = () => dialog.close();
      $("#drop-confirm").onclick = () => update("");
    };
}

function moveDialog(doc) {
  modal(
    "폴더 이동",
    `<form>
    <select aria-label="폴더 선택"><option value="">폴더 없음</option>
      ${folders.map((name, i) => `<option value="${i}" ${name === doc.folder ? "selected" : ""}>${safe(name)}</option>`).join("")}
      <option value="new">새 폴더 만들기</option>
    </select>
    <input hidden maxlength="48" placeholder="새 폴더 이름" aria-label="새 폴더 이름">
    <p class="error" role="alert"></p>
    <button class="btn primary">이동</button>
  </form>`,
  );
  const select = $("dialog select"),
    input = $("dialog input");
  select.onchange = () => {
    input.hidden = select.value !== "new";
    if (!input.hidden) input.focus();
  };
  if (!folders.length) {
    select.value = "new";
    select.onchange();
  }
  $("dialog form").onsubmit = (e) => {
    e.preventDefault();
    let target = folders[select.value] || "";
    if (select.value === "new") {
      target = input.value.trim();
      if (!target || folders.includes(target)) {
        $(".error").textContent = target
          ? "이미 있는 폴더 이름입니다."
          : "폴더 이름을 입력하세요.";
        return;
      }
      folders.push(target);
      localStorage.setItem("moa-folders", JSON.stringify(folders));
    }
    doc.folder = folder = target;
    save();
    dialog.close();
    $("#location").textContent = target || "폴더 이동";
    sidebar(doc);
    icons();
  };
}

function sourceDialog() {
  modal(
    "새 학습 자료",
    `
    <div class="sources">
      <button id="upload">${icon("upload")}<span>파일 올리기<small>PDF, DOCX, TXT, MD, SRT, VTT · 최대 20MB</small></span>${icon("chevron-right")}</button>
      <button id="paste">${icon("pen-line")}<span>직접 입력<small>수업 필기, 웹 문서, 강의 자막 붙여넣기</small></span>${icon("chevron-right")}</button>
      <button data-live>${icon("mic")}<span>실시간 수업 자막<small>마이크로 들은 내용을 받아쓰고 수정하기</small></span>${icon("chevron-right")}</button>
    </div>
    <small>${folder ? safe(folder) + " 폴더에 저장됩니다." : "파일을 이 창에 끌어다 놓아도 됩니다."}</small>`,
  );
}

function currentDocs() {
  const q = search.value.trim().toLowerCase();
  const list = docs.filter((doc) => {
    if (folder && doc.folder !== folder) return false;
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
  $(".shelf").className = "shelf " + view;
  let empty = query
    ? "검색 결과가 없습니다."
    : page === "북마크"
      ? "북마크한 자료가 없습니다."
      : "아직 열어 본 자료가 없습니다.";
  if (!list.length && !query && page === "내 노트") {
    $(".shelf").innerHTML = `<button class="first" data-new>
      <span>${icon("book-open")}</span>
      <strong>${folder ? "이 폴더에 자료가 없습니다" : "아직 학습 자료가 없습니다"}</strong>
      <small>위의 자료 추가 버튼으로 파일을 올리거나 텍스트를 입력해 보세요.</small>
    </button>`;
  } else {
    $(".shelf").innerHTML =
      list.map(tile).join("") || `<p class="empty">${empty}</p>`;
  }
  $("nav [aria-current] span").textContent = list.length;
  document
    .querySelectorAll("[data-view]")
    .forEach((btn) =>
      btn.setAttribute("aria-pressed", btn.dataset.view === view),
    );
  icons();
}

function home(next = page, keepSearch = false) {
  page = docs.length ? next : "내 노트";
  studying = false;
  if (!keepSearch || !docs.length) search.value = "";
  sidebar();
  const count = folder
    ? docs.filter((d) => d.folder === folder).length
    : docs.length;
  const first = !docs.length;
  main.innerHTML = `
    <section class="hero ${first ? "" : "compact"}">
      <div class="greeting"><span></span></div>
      <h1>${first ? "첫 학습 자료를 추가해 보세요" : "학습 공간"}</h1>
      <p>강의 자막, PDF, 필기를 올리면 핵심 요약과 암기 카드, 퀴즈로 정리합니다.</p>
      <div class="actions">
        <button data-new>${icon("plus")}자료 추가</button>
        <button data-live>${icon("mic")}실시간 수업 자막</button>
      </div>
    </section>
    <section class="library">
      <div class="library-head">
        <h2 ${folder ? "" : "data-library"}>${safe(folder)}</h2><small>${count}개 자료</small>
      </div>
      <div class="filters">
        <nav aria-label="자료 분류">
          ${(first ? ["내 노트"] : ["내 노트", "북마크", "학습 기록"])
            .map(
              (name) => `
            <button data-go="${name}" ${name === page ? 'aria-current="page"' : ""}>
              ${name === "내 노트" ? icon("book-open") + "전체" : name}
              ${name === page ? '<span aria-live="polite"></span>' : ""}
            </button>`,
            )
            .join("")}
        </nav>
        ${
          first
            ? ""
            : `<div class="tools">
          ${
            page === "학습 기록"
              ? ""
              : `<label class="sort">
            <select aria-label="정렬 순서"><option value="recent">최근 본 순</option><option value="title">제목순</option></select>
            ${icon("chevron-down")}</label>`
          }
          <button data-view="list" aria-label="목록 보기" title="목록 보기">${icon("list")}</button>
          <button data-view="grid" aria-label="모아 보기" title="모아 보기">${icon("layout-grid")}</button>
        </div>`
        }
        <button id="create-folder" class="btn">${icon("folder-plus")}새 폴더</button>
      </div>
      <div class="shelf"></div>
    </section>`;
  displayName();
  if ($(".sort select")) {
    $(".sort select").value = sortBy;
    $(".sort select").onchange = (e) => {
      sortBy = e.target.value;
      renderList();
    };
  }
  $("#create-folder").onclick = () => folderDialog();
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
  if (btn.closest("aside")) menu(false);
  if (btn.hasAttribute("data-new")) return sourceDialog();
  if (btn.hasAttribute("data-live")) return live({ modal, add });
  if (btn.hasAttribute("data-folder")) {
    folder = folders[btn.dataset.folder];
    home("내 노트");
    window.scrollTo(0, 0);
    return;
  }
  if (btn.hasAttribute("data-edit")) return folderDialog(+btn.dataset.edit);
  if (btn.id === "upload") return file.click();
  if (btn.id === "paste") return paste();
  const { go, open, star, quiz, view: choice } = btn.dataset;
  if (go) {
    const filtering = !!btn.closest("nav");
    if (!filtering) {
      folder = "";
      window.scrollTo(0, 0);
    }
    home(go, filtering);
  }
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
  if ((studying || dialog.open) && !$("dialog[open] .sources")) return;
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
    folder,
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

  docs.splice(docs.indexOf(doc), 1);
  docs.unshift(doc);
  doc.opened = Date.now();
  sidebar(doc);
  save();
  const { summary, cards } = guide(doc);
  window.scrollTo(0, 0);
  main.innerHTML = `<article class="reader">
    <div class="reader-bar">
      <button id="back">${icon("arrow-left")}${search.value.trim() ? "검색 결과" : "내 라이브러리"}</button>
      <button id="move" title="폴더 이동">${icon("folder-input")}<span id="location">${safe(doc.folder || "폴더 이동")}</span></button>
      ${bookmark(doc)}
      <button id="remove" aria-label="노트 삭제" title="노트 삭제">${icon("trash-2")}</button>
    </div>
    <small>${safe(doc.tag)}${doc.date ? " · " + safe(doc.date) : ""}</small>
    <h1>${safe(doc.title)}</h1>
    <div class="tabs">${["핵심 요약", "암기 카드", "퀴즈", "원문"].map((label) => `<button>${label}</button>`).join("")}</div>
    <div class="panel"></div>
  </article>`;
  icons();
  $("#move").onclick = () => moveDialog(doc);
  $("#back").onclick = () => home(page, true);
  $("#remove").onclick = () => {
    modal(
      "이 자료를 삭제할까요?",
      `<p>자료와 퀴즈 기록이 함께 삭제됩니다.</p>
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
