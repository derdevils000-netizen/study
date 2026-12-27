export function live({ modal, add }) {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  modal(
    "실시간 수업 자막",
    `<p>${
      Speech
        ? "자막을 시작하면 브라우저가 마이크 소리를 외부 음성 인식 서비스로 보낼 수 있습니다. 수업 참여자의 동의를 먼저 받으세요."
        : "이 브라우저에서는 음성 인식을 지원하지 않습니다. 수업 내용을 직접 적어 저장할 수 있습니다."
    }</p>
    <form data-live>
      <input aria-label="노트 제목" placeholder="수업 제목 (선택)" maxlength="100">
      ${Speech ? '<button class="btn" type="button">자막 시작</button>' : ""}
      <span role="status"></span>
      <textarea aria-label="수업 필기" placeholder="자막을 수정하거나 직접 필기하세요." maxlength="300000"></textarea>
      <p class="error" role="alert"></p>
      <button class="btn primary" type="submit">노트 저장</button>
    </form>`,
  );
  const form = document.querySelector("form[data-live]");
  const notes = form.querySelector("textarea");
  const toggle = form.querySelector('[type="button"]');
  const status = form.querySelector('[role="status"]');
  const error = form.querySelector('[role="alert"]');
  let active;
  let interim = "";

  function append(text) {
    if (!text) return;
    const end = notes.value.length;
    const follow = notes.selectionStart === end;
    const addition = (end && !notes.value.endsWith("\n") ? "\n" : "") + text;
    notes.setRangeText(addition, end, end, follow ? "end" : "preserve");
    if (follow) notes.scrollTop = notes.scrollHeight;
  }

  function finish() {
    const session = active;
    if (!session) return;
    active = null;
    session.onresult = session.onstart = session.onend = session.onerror = null;
    append(interim);
    interim = "";
    toggle.disabled = false;
    toggle.textContent = "자막 시작";
    status.textContent = "";
    session.abort();
  }

  form.closest("dialog").addEventListener(
    "close",
    () => {
      window.removeEventListener("pagehide", finish);
      finish();
    },
    { once: true },
  );
  window.addEventListener("pagehide", finish);

  if (toggle)
    toggle.onclick = () => {
      if (active) {
        toggle.disabled = true;
        try {
          active.stop();
        } catch {
          finish();
        }
        return;
      }
      error.textContent = "";
      try {
        const session = new Speech();
        active = session;
        session.lang = "ko-KR";
        session.continuous = true;
        session.interimResults = true;
        toggle.textContent = "자막 중지";
        status.textContent = "마이크 연결 중…";
        session.onstart = () => {
          status.textContent = "듣고 있습니다.";
        };
        // Keep tentative words separate so corrections never overwrite handwritten notes.
        let next = 0;
        session.onresult = ({ results }) => {
          const pending = [];
          for (let i = next; i < results.length; i++) {
            const text = results[i][0].transcript.trim();
            if (results[i].isFinal) {
              append(text);
              next = i + 1;
            } else pending.push(text);
          }
          interim = pending.join(" ");
          status.textContent = interim || "듣고 있습니다.";
        };
        session.onend = () => {
          finish();
          status.textContent = "자막을 멈췄습니다.";
        };
        session.onerror = ({ error: code }) => {
          finish();
          error.textContent =
            {
              "not-allowed": "브라우저 설정에서 마이크 사용을 허용하세요.",
              "audio-capture": "마이크 연결을 확인하세요.",
              "no-speech": "목소리가 들리지 않아 자막을 멈췄습니다.",
              network: "음성 인식 서비스에 연결하지 못했습니다.",
            }[code] || "음성을 인식하지 못했습니다. 직접 필기할 수 있습니다.";
        };
        session.start();
      } catch {
        finish();
        error.textContent =
          "마이크를 시작할 수 없습니다. 직접 필기할 수 있습니다.";
      }
    };

  form.onsubmit = (event) => {
    event.preventDefault();
    finish();
    const text = notes.value.trim();
    if (!/[\p{L}\p{N}]/u.test(text) || text.length > notes.maxLength) {
      error.textContent =
        text.length > notes.maxLength
          ? "30만 자 이내로 줄여 주세요."
          : "자막을 시작하거나 수업 내용을 적어 주세요.";
      return;
    }
    add(
      form.querySelector("input").value.trim() || text.slice(0, 25),
      text,
      "수업 자막",
    );
  };
}
