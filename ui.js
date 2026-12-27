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
  Plus,
  Mic,
  BookOpen,
  Moon,
  Sun,
  Folder,
  FolderPlus,
  FolderInput,
  Ellipsis,
  Menu,
  FileText,
  CircleHelp,
} from "lucide";

export const $ = (selector) => document.querySelector(selector);
export const icon = (name) => `<i data-lucide="${name}"></i>`;
export const safe = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export const icons = () =>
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
      Plus,
      Mic,
      BookOpen,
      Moon,
      Sun,
      Folder,
      FolderPlus,
      FolderInput,
      Ellipsis,
      Menu,
      FileText,
      CircleHelp,
    },
    attrs: { "aria-hidden": "true" },
  });
export const dialog = $("dialog");
export function modal(title, body = "") {
  $("dialog section").innerHTML = `<h2 id="dialog-title">${title}</h2>${body}`;
  icons();
  if (!dialog.open) dialog.showModal();
}
$("#close").onclick = () => dialog.close();

function theme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  const toggle = $("[data-theme-toggle]");
  toggle.setAttribute("aria-label", dark ? "라이트 모드" : "다크 모드");
  toggle.innerHTML = icon(dark ? "sun" : "moon");
  $('meta[name="theme-color"]').content = dark ? "#141416" : "#ffffff";
  icons();
}
theme(localStorage.getItem("moa-theme") === "dark");
$("[data-theme-toggle]").onclick = () => {
  const dark = !document.documentElement.classList.contains("dark");
  theme(dark);
  localStorage.setItem("moa-theme", dark ? "dark" : "light");
};

export function displayName() {
  const name = localStorage.getItem("moa-name") || "";
  $(".username").textContent = name || "내 프로필";
  document.querySelectorAll(".avatar").forEach((el) => {
    el.textContent = name ? Array.from(name)[0].toUpperCase() : "M";
  });
  const greeting = $(".greeting span");
  const library = $("[data-library]");
  if (greeting)
    greeting.textContent = name ? name + "님, 반갑습니다" : "반갑습니다";
  if (library)
    library.textContent = name ? name + "님의 라이브러리" : "내 라이브러리";
}
document.querySelectorAll("[data-profile]").forEach(
  (btn) =>
    (btn.onclick = () => {
      modal(
        "내 프로필",
        `<form>
    <label>표시 이름<input maxlength="24" name="name" placeholder="사용자" autocomplete="off"></label>
    <small>이름과 자료는 이 브라우저에만 저장됩니다.</small>
    <button class="btn primary">저장</button>
  </form>
  <button id="help">${icon("circle-help")}사용 방법</button>`,
      );
      const input = $("dialog input");
      input.value = localStorage.getItem("moa-name") || "";
      input.focus();
      $("dialog form").onsubmit = (e) => {
        e.preventDefault();
        localStorage.setItem("moa-name", input.value.trim());
        displayName();
        dialog.close();
      };
      $("#help").onclick = () =>
        modal(
          "사용 방법",
          `
    <h3>자료 추가</h3>
    <p>PDF, DOCX, TXT, MD, SRT, VTT 파일을 하나씩 올리거나 글을 직접 입력하세요. 파일은 최대 20MB, 본문은 30만 자까지 지원합니다. 스캔 이미지와 암호가 걸린 문서는 읽을 수 없습니다.</p>
    <h3>학습과 복습</h3>
    <p>문서에서 고른 핵심 문장을 읽고 암기 카드와 빈칸 퀴즈로 복습할 수 있습니다. 퀴즈 점수는 학습 기록에 남습니다.</p>
    <h3>보관</h3>
    <p>자료를 열어 폴더로 옮기거나 책갈피를 눌러 북마크에 추가하세요. 브라우저의 사이트 데이터를 지우면 자료도 삭제됩니다.</p>`,
        );
    }),
);

export function menu(open) {
  document.body.classList.toggle("show-menu", open);
  $("#show-menu").setAttribute("aria-expanded", open);
  if (open) $("#hide-menu").focus();
}
$("#show-menu").onclick = () => menu(true);
$("#shade").onclick = $("#hide-menu").onclick = () => menu(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.body.classList.contains("show-menu")) {
    menu(false);
    $("#show-menu").focus();
  }
});
