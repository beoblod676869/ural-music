// All attempts stay in this browser. Names live only in the current document.
const storageKey = "ural-v05";
let storageAvailable = true,
  student = ["", ""],
  active = null,
  tick = null;
const escapeText = (t) =>
  String(t ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const routes = () => [
  ...rows.map((r) => r[0]),
  "section0",
  "section1",
  "section2",
  "test",
  "music",
  "tune",
];
function loadBook() {
  let book = { history: [], drafts: {}, legacy: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey));
    if (raw && Array.isArray(raw.history) && raw.drafts && raw.legacy) {
      const valid = (a) =>
        a &&
        routes().includes(a.id) &&
        Number.isFinite(a.ms) &&
        a.answers &&
        a.flags &&
        a.checked &&
        Array.isArray(a.qs) &&
        a.qs.length &&
        a.qs.every(
          (q, i) =>
            rows[q.i] &&
            Array.isArray(q.right) &&
            Array.isArray(q.opts) &&
            Array.isArray(q.order) &&
            (!a.answers[i] || Array.isArray(a.answers[i])),
        );
      book.history = raw.history.filter(
        (a) =>
          valid(a) && Number.isInteger(a.number) && Number.isFinite(a.time),
      );
      for (let id of routes()) {
        const a = raw.drafts[id];
        if (valid(a) && a.id === id && a.qs[a.at]) book.drafts[id] = a;
      }
      book.legacy = raw.legacy;
      return book;
    }
    const old = JSON.parse(localStorage.getItem("ural-course-v1"));
    for (const id of routes()) {
      const score = old?.[id === "test" ? "final" : id],
        n = id === "test" ? 10 : 3;
      if (Number.isInteger(score) && score >= 0 && score <= n)
        book.legacy[id] = score + "/" + n;
    }
  } catch {
    storageAvailable = false;
  }
  return book;
}
let book = loadBook();
function storeBook() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(book));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  const note = document.querySelector(".saveState");
  if (note && !storageAvailable)
    note.textContent =
      "Не удалось сохранить на устройстве. Не закрывайте вкладку.";
}
function lastScore(id) {
  let a = book.history.find((x) => x.id === id);
  return a ? points(a) + "/" + a.qs.length : escapeText(book.legacy[id] || "");
}
function titleFor(id) {
  if (id === "test") return "Итоговая викторина";
  if (id === "tune") return "Угадай произведение";
  if (id === "music") return "Угадай композитора";
  if (id === "errors") return "Работа над ошибками";
  if (id.startsWith("section")) return "Раздел " + (+id.at(-1) + 1);
  return short(rows.findIndex((r) => r[0] === id));
}
const grade = (p) => (p >= 90 ? 5 : p >= 75 ? 4 : p >= 50 ? 3 : 2);
const marked = (a) => a.id === "test" || a.id.startsWith("section");
const equal = (x, y) => x?.join(",") === y.join(",");
const correct = (a, i) => equal(a.answers[i], a.qs[i].right);
const points = (a) => a.qs.filter((_, i) => correct(a, i)).length;
const percent = (a) => Math.round((points(a) * 100) / a.qs.length);
const duration = (ms) =>
  [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60]
    .map((n) => ("" + n).padStart(2, "0"))
    .join(":");
const timeStamp = (t) =>
  new Date(t).toLocaleString("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
  });
const answered = (q, ans) =>
  !!ans?.length && (q.type !== "order" || ans.length === q.opts.length);
const doneCount = (a) =>
  a.qs.filter((q, i) => answered(q, a.answers[i])).length;
function relinquish() {
  document.querySelectorAll("#quiz audio").forEach((a) => a.pause());
  clearInterval(tick);
  clearInterval(clockTimer);
  active = null;
  const box = $("#quiz");
  if (box)
    box.innerHTML =
      '<p>Эта попытка открыта или завершена в другой вкладке. Продолжайте там.</p><a class="textlink" href="#progress">Мой прогресс</a>';
}
function saveDraft(claim = false) {
  if (!active) return;
  const now = Date.now();
  if (active.since) active.ms += Math.max(0, now - active.since);
  active.since = document.hidden ? 0 : now;
  if (!active.practice) {
    if (storageAvailable) {
      const latest = loadBook();
      if (claim !== true && latest.drafts[active.id]?.owner !== active.owner) {
        book = latest;
        relinquish();
        return false;
      }
      book = latest;
    }
    book.drafts[active.id] = { ...active, since: 0 };
    storeBook();
  }
}
function stopAttempt() {
  document.querySelectorAll("#quiz audio").forEach((a) => a.pause());
  clearInterval(tick);
  clearInterval(clockTimer);
  const ok = saveDraft();
  active = null;
  return ok !== false;
}
window.addEventListener("pagehide", saveDraft);
document.addEventListener("visibilitychange", saveDraft);
window.addEventListener("beforeunload", (e) => {
  if (active) {
    saveDraft();
    e.preventDefault();
    e.returnValue = true;
  }
});
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (
    active &&
    a &&
    a.hash !== location.hash &&
    !e.ctrlKey &&
    !e.metaKey &&
    !confirm(
      active.practice
        ? "Прервать тренировку?"
        : "Выйти из теста? " +
            (storageAvailable
              ? "Попытку можно продолжить позже."
              : "Ответы могут потеряться."),
    )
  )
    e.preventDefault();
});
window.addEventListener("storage", (e) => {
  if (e.key === storageKey) {
    book = loadBook();
    if (
      active &&
      !active.practice &&
      book.drafts[active.id]?.owner !== active.owner
    )
      relinquish();
    update();
    if (location.hash === "#progress") render();
  }
});
let pendingPractice = null;
function mountQuiz(id) {
  if (id === "errors") {
    const list = mistakes9();
    if (!list.length) {
      $("#quiz").innerHTML =
        'Нет вопросов для повторения. <a href="#progress">К прогрессу →</a>';
      return;
    }
    begin(id, null, mix(list).slice(0, 10));
    return;
  }
  if (id === "random") return randomSetup();
  if (pendingPractice?.id === id) {
    const qs = pendingPractice.qs;
    pendingPractice = null;
    begin(id, null, qs);
    return;
  }
  const box = $("#quiz"),
    draft = book.drafts[id],
    final = id === "test",
    required = final || id.startsWith("section");
  const total = final
    ? 20
    : required
      ? 10
      : ["music", "tune"].includes(id)
        ? audioPool().length
        : 5;
  if (["music", "tune"].includes(id) && total < 2) {
    box.textContent = "Для игры нужны записи двух разных композиторов.";
    return;
  }
  box.className = "box";
  box.innerHTML = `<form class="identity" autocomplete="off">
 <small>${total} ${total < 5 ? "вопроса" : "вопросов"} · около ${Math.ceil(total * 0.7)} мин · без ограничения времени</small>
 <h3>${draft ? "Продолжить попытку?" : required ? "Перед началом теста" : ["music", "tune"].includes(id) ? "Аудиовикторина" : "Проверьте себя"}</h3>
 ${draft ? '<p class="notice">Сохранено ответов: ' + doneCount(draft) + " из " + draft.qs.length + " · " + duration(draft.ms) + "</p>" : ""}
 <p class="muted">${final ? "Все три периода · композиторы, произведения и музыкальные термины" : ["music", "tune"].includes(id) ? "Пять композиторов · случайные фрагменты по 35 секунд. Каждый можно прослушать повторно." : required ? "Композиторы раздела, их сочинения и хронология" : "Жизнь, творчество и произведения · " + titleFor(id)}</p>
 <p>${final ? "Ответы можно менять. Пропущенные вопросы останутся в навигаторе. Разбор появится в конце." : "После проверки каждого ответа появится пояснение."}</p>
 ${required ? "<details><summary>Как выставляется оценка</summary><p>Один балл за полностью верный ответ. Пропущенный вопрос — 0 баллов.</p><p>5 — от 90% · 4 — от 75% · 3 — от 50% · 2 — ниже 50%.</p></details>" : ""}
 <div class="names">${["Имя", "Фамилия"].map((l, i) => "<label>" + l + '<input autocomplete="off" maxlength="50" ' + (required ? "required" : "") + ' placeholder="' + (required ? ["Анна", "Иванова"][i] : "Необязательно") + '"></label>').join("")}</div>
 <p class="muted saveState">${storageAvailable ? "Ответы сохраняются только в этом браузере. Имя и фамилия видны на экране результата до перезагрузки." : "Сохранение недоступно. Не закрывайте вкладку."}</p>
 <div class="controls"><button type="submit">${draft ? "Продолжить" : "Начать тест →"}</button>${draft ? '<button class="light" value="new">Начать заново</button>' : ""}</div></form>`;
  const fields = [...box.querySelectorAll("input")];
  fields.forEach((f, j) => {
    f.value = student[j];
    f.oninput = () => f.setCustomValidity("");
  });
  box.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const names = fields.map((f) => f.value.trim().replace(/\s+/gu, " "));
    for (let j = 0; j < 2; j++)
      if (
        (names[j] || required) &&
        !/^\p{L}[\p{L}\p{M}]*(?:[ ’'‐‑-]\p{L}[\p{L}\p{M}]*)*$/u.test(names[j])
      ) {
        fields[j].setCustomValidity("Укажите имя или фамилию буквами.");
        fields[j].reportValidity();
        return;
      }
    const fresh = e.submitter?.value === "new";
    if (fresh && !confirm("Заменить незавершённую попытку новой?")) return;
    student = names;
    begin(id, !fresh ? book.drafts[id] : null);
  };
}
function begin(id, draft = null, practice = null) {
  active = draft || {
    id,
    qs: practice || draw(id),
    at: 0,
    answers: {},
    flags: {},
    checked: {},
    ms: 0,
    practice: !!practice,
  };
  active.owner = Date.now().toString(36) + Math.random().toString(36).slice(2);
  active.since = Date.now();
  saveDraft(true);
  clearInterval(tick);
  tick = setInterval(saveDraft, 15000);
  clearInterval(clockTimer);
  clockTimer = setInterval(() => {
    if (!active) {
      clearInterval(clockTimer);
      return;
    }
    let t = $("#elapsed");
    if (t)
      t.textContent = duration(
        active.ms + (active.since ? Date.now() - active.since : 0),
      );
  }, 1000);
  showQuestion();
}
let clockTimer;
function navHTML(a) {
  return a.qs
    .map(
      (q, i) =>
        '<button aria-label="Вопрос ' +
        (i + 1) +
        (a.flags[i] ? ", отмечен" : "") +
        (answered(q, a.answers[i]) ? ", ответ выбран" : "") +
        '" data-jump="' +
        i +
        '" class="' +
        (answered(q, a.answers[i]) ? "filled " : "") +
        (a.flags[i] ? "flagged " : "") +
        (a.at === i ? "current" : "") +
        '">' +
        (i + 1) +
        "</button>",
    )
    .join("");
}
function clipPlayer(box, q) {
  const source = tracks[rows[q.i][0]].find(
    (t) => t.src === q.track && t.seconds,
  );
  if (!source) {
    box.textContent = "Эта запись больше не входит в подборку.";
    return;
  }
  const a = box.querySelector("audio"),
    toggle = box.querySelector("button"),
    bar = box.querySelector("progress"),
    status = box.querySelector("span");
  const length = 35,
    start = Math.max(
      0,
      Math.min(source.seconds - length - 1, Number(q.start) || 0),
    ),
    end = start + length;
  bar.max = length;
  a.preload = "none";
  a.src = source.src + "#t=" + start + "," + end;
  let done = false;
  const elapsed = () => Math.min(length, Math.max(0, a.currentTime - start));
  function finish() {
    done = true;
    a.pause();
    bar.value = length;
    toggle.textContent = "Ещё раз";
    status.textContent = "35 / 35 с";
  }
  a.ontimeupdate = () => {
    if (done) return;
    if (a.currentTime >= end - 0.06) return finish();
    bar.value = elapsed();
    status.textContent = Math.floor(elapsed()) + " / 35 с";
  };
  a.onplaying = () => {
    toggle.textContent = "Пауза";
  };
  a.onpause = () => {
    if (done) return;
    if (elapsed() >= length - 0.3) return finish();
    toggle.textContent = "Продолжить";
  };
  a.onended = finish;
  function fail() {
    status.textContent = "Ошибка загрузки. Проверьте подключение.";
    toggle.textContent = "Повторить";
  }
  a.onerror = fail;
  toggle.onclick = async () => {
    if (!a.paused) {
      a.pause();
      return;
    }
    if (a.error) a.load();
    if (done || a.currentTime < start || a.currentTime >= end - 0.1) {
      a.currentTime = start;
      bar.value = 0;
    }
    done = false;
    status.textContent = "Загрузка…";
    try {
      await a.play();
    } catch (e) {
      if (e.name !== "AbortError") fail();
    }
  };
}

function showQuestion() {
  document.querySelectorAll("audio").forEach((a) => a.pause());
  const a = active,
    i = a.at,
    q = a.qs[i],
    n = a.qs.length,
    box = $("#quiz"),
    final = a.id === "test" && !a.practice;
  box.className = "box taking";
  const tip = {
    multi: "Выберите все подходящие ответы",
    truth: "Верно ли утверждение?",
    order:
      "Нажимайте события по порядку, начиная с самого раннего. Чтобы отменить выбор, нажмите событие снова.",
    single: "Выберите один ответ",
    photo: "Выберите один ответ",
    audio: "Прослушайте фрагмент",
  }[q.type];
  box.innerHTML = `<div class="qrow"><small>Вопрос ${i + 1} из ${n}</small><span id="elapsed">${duration(a.ms)}</span></div>
 <progress max="${n}" value="${doneCount(a)}" aria-label="Отвечено"></progress>
 <div class="qrow muted"><span id="remaining"></span>${final ? '<button class="flat" id="flag"></button>' : ""}</div>
 ${final ? '<div class="navigator"></div>' : ""}
 <h3 tabindex="-1">${escapeText(q.title)}</h3>
 ${q.type === "photo" ? '<img class="guess" alt="Портрет композитора" src="' + portrait(rows[q.i][0]) + '">' : ""}
 ${q.type === "audio" ? '<div class="clip"><audio></audio><button type="button">Слушать</button><span>0 / 35 с</span><progress aria-label="Воспроизведение" value="0" max="35"></progress></div>' : ""}
 <div class="muted">${tip}</div><div class="answers"></div>
 <div class="feedback" aria-live="polite"></div><div class="controls"></div>
 <div class="qrow"><button id="leave" class="flat">${a.practice ? "Выйти" : "Сохранить и выйти"}</button>${final ? '<button class="flat" id="finish">Завершить тест</button>' : ""}</div><div class="saveState muted"></div>`;
  if (q.type === "audio") clipPlayer(box.querySelector(".clip"), q);
  const opts = box.querySelector(".answers"),
    feedback = box.querySelector(".feedback"),
    controls = box.querySelector(".controls");
  function move(j) {
    if (active !== a) return;
    a.at = j;
    saveDraft();
    showQuestion();
  }
  function refresh() {
    const ans = a.answers[i] || [],
      locked = a.checked[i],
      ready = answered(q, ans);
    $("#remaining").textContent = "Без ответа: " + (n - doneCount(a));
    box.querySelector("progress").value = doneCount(a);
    if (final) {
      $(".navigator").innerHTML = navHTML(a);
      $(".navigator")
        .querySelectorAll("button")
        .forEach((b) => (b.onclick = () => move(+b.dataset.jump)));
      $("#flag").textContent = a.flags[i] ? "★ Снять отметку" : "☆ Отметить";
      $("#flag").onclick = () => {
        a.flags[i] = !a.flags[i];
        saveDraft();
        refresh();
      };
      $("#finish").onclick = () => submitFinal();
    }
    [...opts.children].forEach((b, j) => {
      const o = q.order[j],
        chosen = ans.includes(o);
      b.className =
        "answer" +
        (locked
          ? q.right.includes(o) && q.type !== "order"
            ? " ok"
            : chosen
              ? correct(a, i)
                ? " ok"
                : " bad"
              : ""
          : chosen
            ? " selected"
            : "");
      b.disabled = !!locked;
      b.setAttribute("aria-pressed", String(chosen));
      b.textContent =
        (q.type === "order"
          ? chosen
            ? ans.indexOf(o) + 1 + ". "
            : "○ "
          : q.type === "multi"
            ? chosen
              ? "☑ "
              : "☐ "
            : "") + q.opts[o];
    });
    controls.replaceChildren();
    function action(label, fn, secondary = false, disabled = false) {
      let b = document.createElement("button");
      b.textContent = label;
      b.className = secondary ? "light" : "";
      b.disabled = disabled;
      b.onclick = fn;
      controls.append(b);
      return b;
    }
    if (final) {
      if (i) action("← Назад", () => move(i - 1), true);
      if (i < n - 1)
        action(ready ? "Далее →" : "Пропустить →", () => move(i + 1));
      else action("К итогам", submitFinal);
    } else if (locked) {
      feedback.innerHTML =
        "<b>" +
        (correct(a, i)
          ? "Верно!"
          : "Верный ответ — " + answerText(q, q.right)) +
        "</b><p>" +
        escapeText(q.why) +
        "</p>";
      action(i === n - 1 ? "Посмотреть результат" : "Далее →", () =>
        i === n - 1 ? finishAttempt() : move(i + 1),
      );
    } else
      action(
        "Проверить",
        () => {
          box.querySelector("audio")?.pause();
          a.checked[i] = true;
          saveDraft();
          refresh();
          controls.querySelector("button").focus({ preventScroll: true });
          feedback.scrollIntoView({ block: "nearest" });
        },
        false,
        !ready,
      );
  }
  function submitFinal() {
    const skipped = n - doneCount(a),
      flags = Object.values(a.flags).filter(Boolean).length;
    if (
      confirm(
        "Завершить тест? Ответов: " +
          doneCount(a) +
          " из " +
          n +
          "." +
          (skipped ? " Без ответа: " + skipped + "." : "") +
          (flags ? " Отмечено: " + flags + "." : "") +
          " После завершения изменить ответы нельзя.",
      )
    )
      finishAttempt();
  }
  q.order.forEach((o) => {
    const b = document.createElement("button");
    b.onclick = () => {
      let ans = a.answers[i] || [];
      if (["order", "multi"].includes(q.type)) {
        ans = ans.includes(o) ? ans.filter((j) => j !== o) : [...ans, o];
        if (q.type === "multi") ans.sort((x, y) => x - y);
      } else ans = [o];
      a.answers[i] = ans;
      saveDraft();
      refresh();
    };
    opts.append(b);
  });
  $("#leave").onclick = () => {
    if (
      !confirm(
        a.practice
          ? "Прервать тренировку?"
          : "Выйти из теста? " +
              (storageAvailable
                ? "Попытку можно продолжить позже."
                : "Ответы останутся только до обновления страницы."),
      )
    )
      return;
    stopAttempt();
    if (a.id === "errors") {
      location.hash = "progress";
      return;
    }
    mountQuiz(a.id);
    box.scrollIntoView();
  };
  refresh();
  box.querySelector("h3").focus({ preventScroll: true });
  box.scrollIntoView({ block: "start" });
}
function finishAttempt() {
  const a = active;
  if (!a) return;
  if (!stopAttempt()) return;
  a.time = Date.now();
  if (!a.practice) {
    delete book.drafts[a.id];
    a.number = 1 + (book.history.find((h) => h.id === a.id)?.number || 0);
    book.history.unshift(a);
    storeBook();
    update();
    if($("#study9")){const b=$("#study9");b.textContent="✓ Урок изучен";b.disabled=true;b.setAttribute("aria-pressed","true")}
  }
  if (a.id === "errors") {
    a.qs.forEach((q, i) => {
      if (correct(a, i)) fixed9[key9(q)] = a.time;
    });
    persist9();
  }
  showResults(a, $("#quiz"), false);
}
function answerText(q, ans) {
  return ans?.length
    ? ans
        .map((j) => escapeText(q.opts[j]))
        .join(q.type === "order" ? " → " : ", ")
    : "Нет ответа";
}
function showResults(a, box, fromHistory) {
  const score = points(a),
    pct = percent(a),
    total = a.qs.length,
    skip = total - doneCount(a),
    errors = total - score - skip;
  const missed = a.qs
    .map((q, i) => ({ q, i }))
    .filter(({ i }) => !correct(a, i));
  const topics = [...new Set(a.qs.map((q) => q.topic))];
  box.className = "box results";
  box.innerHTML = `
 <section class="summary"><div class="dial" style="--score:${pct}%"><div><strong>${score}</strong><span>из ${total}</span></div></div>
 <div class="report"><small>${a.id === "random" ? "Случайные вопросы" : a.practice ? "Работа над ошибками" : titleFor(a.id)}</small><h3 tabindex="-1">${escapeText((a.id !== "random" && !fromHistory && student.join(" ").trim()) || "Результат")}</h3>
 <div class="stats"><b>${pct}% верно</b>${marked(a) && !a.practice ? "<span>Оценка: " + grade(pct) + "</span>" : ""}<span>Ошибок: ${errors}</span><span>Пропущено: ${skip}</span></div></div>
<svg class="staff" viewBox="0 0 170 100" fill="none" stroke="currentColor" aria-hidden="true">
   ${[0, 8, 16, 24, 32].map((y) => '<path transform="translate(0 ' + y + ')" d="M0 56 Q50 16 104 42 T180 28"/>').join("")}
   <g fill="currentColor" stroke-width="2"><ellipse cx="46" cy="48" rx="6" ry="4" transform="rotate(-24 46 48)"/><ellipse cx="81" cy="53" rx="6" ry="4" transform="rotate(-24 81 53)"/><path d="M51 47V14L86 19V52M51 19L86 24V19L51 14Z" fill="none"/><ellipse cx="125" cy="69" rx="6" ry="4" transform="rotate(-24 125 69)"/><path d="M130 68V32"/></g>
  </svg> </section><p class="muted meta">${timeStamp(a.time)} · Время ${duration(a.ms)}${a.practice ? " · Без изменения основного балла" : " · Попытка №" + a.number}</p>
 <div class="actions">${missed.length ? '<button class="revise">Повторить ошибки</button>' : ""}<button class="restart">${a.id === "errors" ? "К прогрессу" : a.id === "random" ? "Новая тренировка" : "Пройти весь тест заново"}</button>${fromHistory ? '<button class="light" id="returnLog">К истории</button>' : ""}</div>
 <h3>Результаты по темам</h3>${topics
   .map((t) => {
     const qs = a.qs.flatMap((q, i) => (q.topic === t ? [i] : []));
     return (
       '<div class="topic"><span>' +
       escapeText(t) +
       "</span><b>" +
       qs.filter((i) => correct(a, i)).length +
       " из " +
       qs.length +
       "</b></div>"
     );
   })
   .join("")}
 ${missed.length ? '<p class="recommend">Стоит повторить · ' + [...new Set(missed.map((x) => x.q.i))].map(ref).join(", ") + '</p><h3 class="reviewTitle">Разбор ошибок</h3>' : '<h3 class="reviewTitle">Все ответы верны!</h3>'}
 ${missed
   .map(
     ({
       q,
       i,
     }) => `<section class="mistake"><div class="qrow"><small>Вопрос ${i + 1}</small>${a.id === rows[q.i][0] ? "" : '<a href="#' + rows[q.i][0] + '">К уроку →</a>'}</div>
 <h4>${escapeText(q.title)}</h4>${q.type === "photo" ? '<img class="guess" alt="Портрет композитора" src="' + portrait(rows[q.i][0]) + '">' : ""}
 <div class="comparison"><div><span>Ваш ответ</span><strong>${answerText(q, a.answers[i])}</strong></div><div><span>Верный ответ</span><strong>${answerText(q, q.right)}</strong></div></div><p class="muted">${escapeText(q.why)}</p></section>`,
   )
   .join("")}`;
  if (!storageAvailable)
    box
      .querySelector(".meta")
      .append(" · Память браузера недоступна, история может не сохраниться.");
  const title = box.querySelector("h3");
  title.focus({ preventScroll: true });
  box.scrollIntoView({ block: "start" });
  if (fromHistory)
    $("#returnLog").onclick = () => {
      drawJournal();
      box.scrollIntoView({ block: "start" });
    };
  box.querySelector(".restart").onclick = () => {
    if (fromHistory) {
      location.hash = a.id;
      return;
    }
    if (a.id === "errors") {
      location.hash = "progress";
      return;
    }
    mountQuiz(a.id);
    box.scrollIntoView();
  };
  if (missed.length)
    box.querySelector(".revise").onclick = () => {
      if (fromHistory) {
        location.hash = a.id;
        pendingPractice = { id: a.id, qs: missed.map((x) => x.q) };
        return;
      }
      begin(
        a.id,
        null,
        missed.map((x) => x.q),
      );
    };
}
function journalPage() {
  return (
    back("home", "На главную") +
    "<h1>Мой прогресс</h1><p>Пройдено самопроверок — " +
    count() +
    " из " +
    rows.length +
    ". " +
    (storageAvailable
      ? "Результаты доступны всем, кто пользуется этим браузером. Имена не сохраняются."
      : "Память браузера недоступна. После обновления результаты могут исчезнуть.") +
    "</p>" +
    overview() +
    review9() +
    '<div id="draftList"></div>' +
    people() +
    '<div class="controls">' +
    link(
      "test",
      "Итоговая викторина" +
        (lastScore("test") ? " · " + lastScore("test") : ""),
    ) +
    '</div><h2>История попыток</h2><div id="historyBox"></div>'
  );
}
function drawJournal() {
  const box = $("#historyBox");
  const pending = routes().filter((id) => book.drafts[id]);
  $("#draftList").innerHTML = pending.length
    ? "<h3>Продолжить</h3>" +
      pending
        .map(
          (id) =>
            '<a class="topic" href="#' +
            id +
            '">' +
            titleFor(id) +
            " · " +
            doneCount(book.drafts[id]) +
            " из " +
            book.drafts[id].qs.length +
            " →</a>",
        )
        .join("")
    : "";
  const log = book.history;
  box.className = "";
  box.innerHTML =
    (log.length
      ? '<label>Показать<select id="filter"><option value="">Все тесты</option>' +
        routes()
          .filter((id) => log.some((x) => x.id === id))
          .map(
            (id) => '<option value="' + id + '">' + titleFor(id) + "</option>",
          )
          .join("") +
        '</select></label><div id="historyRows"></div>'
      : "<p>Здесь появятся результаты завершённых тестов.</p>") +
    '<div class="sectionActions"><button class="light" id="clearHistory">Очистить историю</button> <button class="light" id="resetProgress">Сбросить прогресс</button></div>';
  $("#resetProgress").onclick = () => {
    if (
      !confirm(
        "Удалить все результаты, незавершённые попытки и место чтения в этом браузере? Закладки останутся.",
      )
    )
      return;
    book = { history: [], drafts: {}, legacy: {} };
    student = ["", ""];
    studied9.clear();
    persist9();
    shelf.last = "";
    try {
      localStorage.removeItem("ural-course-v1");
    } catch {}
    storeBook();
    render();
    saveShelf();
    if (!storageAvailable) alert("Не удалось сохранить сброс в браузере.");
  };
  $("#clearHistory").onclick = () => {
    if (
      !confirm(
        "Стереть историю и завершённые результаты в этом браузере? Незавершённые попытки останутся.",
      )
    )
      return;
    book.history = [];
    book.legacy = {};
    storeBook();
    student = ["", ""];
    render();
  };
  if (!log.length) return;
  function filtered() {
    const items = log.filter(
        (a) => !$("#filter").value || a.id === $("#filter").value,
      ),
      scores = items.map(percent);
    $("#historyRows").innerHTML =
      "<p>Попыток: " +
      items.length +
      " · Лучший результат: " +
      Math.max(...scores) +
      "% · Средний: " +
      Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) +
      "%" +
      ($("#filter").value && items.length > 1
        ? " · Последние попытки от ранней к поздней — " +
          scores
            .slice(0, 5)
            .reverse()
            .map((n) => n + "%")
            .join(" → ")
        : "") +
      "</p>" +
      items
        .map(
          (a) =>
            '<button class="historyLine"><span>' +
            titleFor(a.id) +
            '<br><span class="muted">' +
            timeStamp(a.time) +
            " · №" +
            a.number +
            "</span></span><b>" +
            points(a) +
            "/" +
            a.qs.length +
            " · " +
            percent(a) +
            "%" +
            (marked(a) ? " · Оценка " + grade(percent(a)) : "") +
            " →</b></button>",
        )
        .join("");
    box
      .querySelectorAll(".historyLine")
      .forEach((b, j) => (b.onclick = () => showResults(items[j], box, true)));
  }
  $("#filter").onchange = filtered;
  filtered();
}
function match() {
  const matchWork = rows.map((r) => mix(tracks[r[0]])[0].title);
  const ids = mix(rows.map((_, i) => i)).slice(0, 4),
    area = $("#pairs"),
    right = mix(ids);
  let selected = null,
    answers = {};
  area.innerHTML =
    '<p>Выберите композитора слева, затем его произведение справа. Чтобы изменить пару, выберите автора ещё раз.</p><div class="pairGrid"><div></div><div></div></div><div class="feedback" aria-live="polite"></div><button id="reviewPairs">Проверить пары</button>';
  const grid = area.querySelector(".pairGrid"),
    note = area.querySelector(".feedback"),
    btn = $("#reviewPairs");
  function drawPairs(finish = false) {
    [ids, right].forEach((list, col) => {
      grid.children[col].innerHTML = list
        .map((id, j) => {
          const owner = col ? ids.find((i) => answers[i] === id) : id,
            paired = answers[owner] !== undefined;
          const cls = finish
            ? owner === answers[owner]
              ? "ok"
              : "bad"
            : !col && selected === id
              ? "selected"
              : paired
                ? "paired"
                : "";
          return (
            '<button class="answer ' +
            cls +
            '" ' +
            (finish ? "disabled" : "") +
            ">" +
            (paired || !col ? "<b>" + (ids.indexOf(owner) + 1) + "</b> " : "") +
            (col ? matchWork[id] : short(id)) +
            "</button>"
          );
        })
        .join("");
      [...grid.children[col].children].forEach(
        (b, j) =>
          (b.onclick = () => {
            const id = list[j];
            if (!col) {
              selected = id;
              note.textContent = "Выберите произведение для пары №" + (j + 1);
            } else if (selected !== null) {
              for (let k of ids) if (answers[k] === id) delete answers[k];
              answers[selected] = id;
              selected = null;
              note.textContent =
                "Составлено пар: " + Object.keys(answers).length + " из 4";
            } else {
              note.textContent = "Сначала выберите автора.";
              return;
            }
            drawPairs();
          }),
      );
    });
  }
  drawPairs();
  btn.onclick = () => {
    if (Object.keys(answers).length !== 4) {
      note.textContent = "Составьте все четыре пары.";
      return;
    }
    drawPairs(true);
    const misses = ids.filter((i) => answers[i] !== i);
    note.innerHTML =
      "<b>Верно " +
      (4 - misses.length) +
      " из 4</b>" +
      misses
        .map((i) => "<p>" + ref(i) + " — «" + matchWork[i] + "»</p>")
        .join("");
    btn.textContent = "Новые пары";
    btn.onclick = () => match();
  };
}
