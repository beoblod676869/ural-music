const $ = (s) => document.querySelector(s),
  main = $("main"),
  key = "ural-course-v1";
// Keep the v0.3 storage key. Only validated numeric scores are rendered.
const count = () => rows.filter((r) => lastScore(r[0])).length;
function update() {
  const pct = (count() / rows.length) * 100;
  $(".progress i").style.setProperty("--pct", pct + "%");
  $(".progress").setAttribute(
    "aria-label",
    "Мой прогресс, пройдено " + count() + " из " + rows.length,
  );
}
function portrait(id) {
  return id + (id === "nimensky" ? ".webp" : ".jpg");
}
const periodForIndex = rows.map((r, i) => (i < 6 ? 0 : i < 8 ? 1 : 2));
const arrow = '<span class="arrow">→</span>',
  back = (h, t) => '<a class="back" href="#' + h + '">← ' + t + "</a>",
  link = (h, t) => '<a class="btn" href="#' + h + '">' + t + arrow + "</a>",
  period = (i) => periodForIndex[i],
  short = (i) =>
    rows[i][1]
      .split(" ")
      .filter((x, j) => j != 1)
      .join(" "),
  work = (i) => rows[i][6].split("|")[1],
  ref = (i) => '<a href="#' + rows[i][0] + '">' + short(i) + "</a>",
  mix = (a) => {
    a = [...a];
    for (let j = a.length - 1; j > 0; j--) {
      let k = Math.floor(Math.random() * (j + 1));
      [a[j], a[k]] = [a[k], a[j]];
    }
    return a;
  };
const icons = [
  "M30 14Q20 5 4 9L4 42Q18 38 30 47Q42 38 56 42V9Q40 5 30 14V47M9 15Q16 13 25 18M9 21Q16 19 25 24M9 27Q16 25 25 30M9 33Q16 31 25 36M35 18Q44 13 51 15M35 24Q44 19 51 21M35 30Q44 25 51 27M35 36Q44 31 51 33",
  "M5 22H37Q49 21 55 10V40Q49 29 37 28H5ZM14 28V36Q14 44 22 44H34Q41 44 41 36V29M20 17V36M27 17V36M34 17V36M17 16H23M24 16H30M31 16H37M2 19V31M50 16V34",
  "M19 39V13L46 6V33M19 20L46 13M19 39C19 46 2 49 4 41C5 35 19 32 19 39M46 33C46 40 29 43 31 35C32 29 46 26 46 33",
];
const shelfKey = "ural-shelf-v06";
const pieces = rows.flatMap(([id, , , , , , first, second], i) =>
  [first, second].flatMap((s, j) => {
    const [genre, titles] = s.split("|");
    return titles
      .split(" · ")
      .map((title, k) => ({
        id,
        i,
        genre: genre === "Радиооперы" ? "Радиоопера" : genre,
        title,
        code: id + "-" + j + "-" + k,
      }));
  }),
);
const shelfIds = new Set([
  ...rows.map((r) => r[0]),
  ...pieces.map((t) => t.code),
]);
function readShelf() {
  try {
    const data = JSON.parse(localStorage.getItem(shelfKey));
    return {
      last: rows.some((r) => r[0] === data?.last) ? data.last : "",
      saved: Array.isArray(data?.saved)
        ? [...new Set(data.saved.filter((id) => shelfIds.has(id)))]
        : [],
    };
  } catch {
    return { last: "", saved: [] };
  }
}
let shelf = readShelf(),
  query = "";
function saveShelf() {
  try {
    localStorage.setItem(shelfKey, JSON.stringify(shelf));
  } catch {
    if (!$("#memoryNote"))
      main.insertAdjacentHTML(
        "afterbegin",
        '<p role="status" id="memoryNote">Закладки и место чтения доступны только в этой вкладке.</p>',
      );
  }
}
function nextLesson() {
  const start = rows.findIndex((r) => r[0] === shelf.last);
  const pending = routes().find((id) => book.drafts[id]);
  if (pending) return pending;
  if (start < 0 && !count()) return "p0";
  return (
    [
      ...rows.slice(Math.max(start, 0)),
      ...rows.slice(0, Math.max(start, 0)),
    ].find((r) => !lastScore(r[0]))?.[0] || "end"
  );
}
function resumeLink() {
  const id = nextLesson();
  return link(
    id,
    id === "p0"
      ? "Начать изучение"
      : book.drafts[id]
        ? "Продолжить тест"
        : id === "end"
          ? "К итоговому разделу"
          : "Продолжить изучение",
  );
}
const savedLink = () =>
  '<a class="shelfLink" href="#saved">Закладки · ' +
  shelf.saved.length +
  " →</a>";
function bookmark(code, name) {
  const on = shelf.saved.includes(code);
  return `<button class="light pin" data-pin="${code}" aria-pressed="${on}" aria-label="Закладка · ${escapeText(name)}"><svg width="15" height="19" viewBox="0 0 16 20" aria-hidden="true"><path d="M2 2H14V18L8 14L2 18Z" stroke="currentColor" stroke-width="1.6" fill="${on ? "currentColor" : "none"}"/></svg>${on ? "В закладках" : "В закладки"}</button>`;
}
function pieceRow(t, lessonView = false) {
  const name = "«" + t.title + "»";
  return `<div class="piece" id="piece-${t.code}"><div><small>${lessonView ? t.genre : short(t.i) + " · " + t.genre}</small><br>${lessonView ? name : '<a href="#work-' + t.code + '">' + name + "</a>"}</div>${bookmark(t.code, t.title)}</div>`;
}
function savedPage() {
  return (
    back("all", "К композиторам") +
    "<h1>Закладки</h1>" +
    (!shelf.saved.length
      ? "<p>Здесь появятся уроки и произведения, которые вы добавите в закладки на этом устройстве.</p>" +
        link("all", "Выбрать урок")
      : shelf.saved
          .map((code) => {
            const t = pieces.find((t) => t.code === code);
            if (t) return pieceRow(t);
            const i = rows.findIndex((r) => r[0] === code);
            return (
              '<div class="piece"><div><small>Урок</small><br>' +
              ref(i) +
              "</div>" +
              bookmark(code, short(i)) +
              "</div>"
            );
          })
          .join(""))
  );
}
main.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pin]");
  if (!b) return;
  const code = b.dataset.pin;
  const index = shelf.saved.indexOf(code);
  if (index < 0) shelf.saved.unshift(code);
  else shelf.saved.splice(index, 1);
  if (location.hash === "#saved") {
    $(".page").innerHTML = savedPage();
    const pins = main.querySelectorAll(".pin");
    (pins[index] || pins[index - 1] || $(".page .btn")).focus({
      preventScroll: true,
    });
  } else {
    const t = pieces.find((t) => t.code === code);
    b.outerHTML = bookmark(code, t?.title || titleFor(code));
    $('[data-pin="' + code + '"]').focus({ preventScroll: true });
    document
      .querySelectorAll(".shelfLink")
      .forEach((a) => (a.outerHTML = savedLink()));
  }
  saveShelf();
});
window.addEventListener("storage", (e) => {
  if (e.key !== shelfKey) return;
  const previous = shelf.saved.join();
  shelf = readShelf();
  if (location.hash === "#saved" && previous !== shelf.saved.join()) render();
  else if (!location.hash || location.hash === "#home") render();
  else {
    document
      .querySelectorAll(".shelfLink")
      .forEach((a) => (a.outerHTML = savedLink()));
    document.querySelectorAll("[data-pin]").forEach((b) => {
      const code = b.dataset.pin;
      b.outerHTML = bookmark(
        code,
        pieces.find((t) => t.code === code)?.title || titleFor(code),
      );
    });
  }
});
const normalizeSearch = (s) =>
  s
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^а-яa-z0-9]+/g, " ")
    .trim();
function catalog() {
  return (
    back("home", "На главную") +
    '<h1>Композиторы</h1><div class="findBar"><input id="find" type="search" maxlength="100" placeholder="Композитор или произведение" aria-label="Поиск по композиторам, произведениям и жанрам" value="' +
    escapeText(query) +
    '">' +
    savedLink() +
    '</div><div id="found" role="status" class="muted"></div><div id="catalog"></div>'
  );
}
function searchCatalog() {
  query = $("#find").value;
  const words = normalizeSearch(query).split(" ");
  const matches = (s) => words.every((w) => normalizeSearch(s).includes(w));
  const authors = rows.filter((r) => matches(r[1]));
  const works = query.trim()
    ? pieces.filter((t) =>
        matches(
          [
            rows[t.i][1],
            t.title,
            t.genre,
            t.title === "Свердловский вальс" ? "Песня о Свердловске" : "",
          ].join(" "),
        ),
      )
    : [];
  $("#found").textContent = !query.trim()
    ? ""
    : authors.length + works.length
      ? "Композиторов — " + authors.length + " · Произведений — " + works.length
      : "Ничего не найдено. Попробуйте часть фамилии или названия.";
  $("#catalog").innerHTML =
    (authors.length ? people(null, authors) : "") +
    (works.length
      ? "<h2>Произведения</h2>" + works.map((t) => pieceRow(t)).join("")
      : "");
}
function overview() {
  return `<div class="overview"><h2>${Math.round((count() * 100) / rows.length)}% · Самопроверки</h2>${periods
    .map(([, title], p) => {
      const group = rows.filter((r, i) => period(i) === p),
        n = group.filter((r) => lastScore(r[0])).length;
      return `<a href="#p${p}">${title} <b>${n} из ${group.length}</b><progress aria-label="${title}" value="${n}" max="${group.length}"></progress></a>`;
    })
    .join("")}<div class="controls">${resumeLink()}${savedLink()}</div></div>`;
}

function home() {
  return (
    '<section class="hero"><div class="eyebrow">Мультимедийное пособие по теме</div><h1>Музыка уральских<br>композиторов</h1><p>Как звучит Урал в песне, опере и симфонии?\nПознакомьтесь с композиторами трёх эпох и узнайте, как менялась музыка региона.</p>' +
    resumeLink() +
    '</section><div class="line"><h2>Разделы пособия</h2></div><div class="grid">' +
    periods
      .map(
        ([name, time], i) =>
          '<a class="card" href="#p' +
          i +
          '"><div class="top"><b>0' +
          (i + 1) +
          '</b><svg viewBox="0 0 60 50" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="' +
          icons[i] +
          '"/></svg></div><strong>' +
          name +
          '</strong><div class="cap">' +
          (i === 2 ? time : i ? "2 композитора" : "6 композиторов") +
          arrow +
          "</div></a>",
      )
      .join("") +
    '</div><a class="card final" href="#end"><strong>Итоговый раздел</strong><span>Повторение и викторина</span>' +
    arrow +
    "</a>"
  );
}
function people(p, subset = rows) {
  return (
    '<div class="people">' +
    rows
      .map(([id, n, d], i) =>
        !subset.includes(rows[i]) || (p != null && period(i) != p)
          ? ""
          : '<a class="person" href="#' +
            id +
            '"><img loading="lazy" decoding="async" alt="" src="' +
            portrait(id) +
            '"><div><strong>' +
            short(i) +
            '</strong><div class="muted">' +
            d +
            (lastScore(id) ? " · ✓ " + lastScore(id) : "") +
            "</div></div>" +
            arrow +
            "</a>",
      )
      .join("") +
    "</div>"
  );
}
function lesson(i) {
  let [id, n, d, q, bio, style, w, v, f, listen, , , ties] = rows[i],
    p = period(i);
  return (
    "<article>" +
    back("p" + p, periods[p][1]) +
    '<br><img class="portrait" src="' +
    portrait(id) +
    '" alt="' +
    n +
    '"><small>' +
    d +
    "</small><h1>" +
    n +
    '</h1><div class="controls">' +
    bookmark(id, short(i)) +
    savedLink() +
    "</div><p>" +
    bio +
    "</p><h2>" +
    q +
    "</h2><p>" +
    style +
    "</p><details><summary>Интересный факт</summary><p>" +
    f +
    "</p></details><details><summary>Словарь урока</summary><p>" +
    [
      "Оратория — крупное произведение для хора, солистов и оркестра, обычно исполняемое без декораций и сценического действия.",
      "Либретто — словесная основа оперы.",
      "Солист — исполнитель ведущей партии.",
      "Партитура — запись всех партий произведения одна под другой.",
      "Тембр — окраска звука, по которой можно отличить один инструмент от другого.",
      "Обработка — новая версия уже существующей мелодии, например народной песни.",
      "Сильная доля — опорный момент такта. В вальсе это первая из трёх долей.",
      "Мотив — короткая узнаваемая музыкальная мысль.",
      "Ансамбль — группа музыкантов, которые исполняют произведение вместе.",
      "Либретто — текст оперы, который распределён между действующими лицами.",
    ][i] +
    "</p></details><h2>Избранные сочинения</h2>" +
    pieces
      .filter((t) => t.i === i)
      .map((t) => pieceRow(t, true))
      .join("") +
    "<h2>Задание для слушания</h2><p>" +
    listen +
    '</p><div id="audio"></div>' +
    (ties.length
      ? "<p>Связанные уроки · " + ties.map(ref).join(", ") + "</p>"
      : "") +
    '<h2>Самопроверка</h2><div class="box" id="quiz"></div><div class="next">' +
    back("p" + p, "К разделу") +
    '<a href="#' +
    (i === rows.length - 1
      ? "end"
      : period(i + 1) === p
        ? rows[i + 1][0]
        : "p" + (p + 1)) +
    '">' +
    (i === rows.length - 1
      ? "Итоговый раздел"
      : period(i + 1) === p
        ? short(i + 1)
        : "Следующий раздел") +
    " →</a></div></article>"
  );
}
function player(el, t) {
  el.preload = "none";
  el.onerror = () => el.replaceWith("Запись недоступна. Выберите другую.");
  el.src = t.src;
}
document.addEventListener(
  "play",
  (e) =>
    document.querySelectorAll("audio").forEach((a) => {
      if (a !== e.target) a.pause();
    }),
  true,
);
function finale() {
  return (
    back("home", "На главную") +
    '<h1>Итоговый раздел</h1><p>Проследите две линии преемственности. В классе Фролова учились Гибалин и Хлопков. У Трамбицкого в аспирантуре занимался Пузей, который позднее преподавал Нименскому.</p><p>В 1960–1980-е годы рядом с городским вальсом Родыгина звучали оркестровые сочинения Нименского. В следующих десятилетиях Викторова экспериментировала с составом солистов, а Кобекин перенёс на оперную сцену прозу Толстого.</p><h2>Выберите задание</h2><div class="choices"><a class="card" href="#test"><small>20 вопросов</small><strong>Итоговая викторина →</strong></a><a class="card" href="#match"><small>Тренировка · 4 пары</small><strong>Соедините автора и произведение →</strong></a></div><div id="ear"></div>'
  );
}
function render() {
  stopAttempt();
  document.querySelectorAll("audio").forEach((a) => a.pause());
  let h = location.hash.slice(1) || "home",
    targetPiece = pieces.find((t) => h === "work-" + t.code);
  if (targetPiece) h = targetPiece.id;
  let i = rows.findIndex((r) => r[0] === h),
    p = /^p[012]$/.test(h) ? +h[1] : -1;
  let page =
    i >= 0
      ? lesson(i)
      : p >= 0
        ? back("home", "На главную") +
          '<div class="eyebrow">Раздел 0' +
          (p + 1) +
          " · " +
          periods[p][1] +
          "</div><h1>" +
          periods[p][0] +
          "</h1><p>" +
          periods[p][2] +
          "</p>" +
          people(p) +
          link("section" + p, "Тест по разделу") +
          " " +
          link(
            p === 2 ? "end" : "p" + (p + 1),
            p === 2 ? "Итоговый раздел" : "Следующий раздел",
          )
        : h === "test"
          ? back("end", "К выбору задания") +
            '<h1>Итоговая викторина</h1><div class="box" id="quiz"></div>'
          : h === "match"
            ? back("end", "К выбору задания") +
              '<h1>Соедините автора и произведение</h1><div class="box" id="pairs"></div>'
            : h === "end"
              ? finale()
              : h === "all"
                ? catalog()
                : h === "saved"
                  ? savedPage()
                  : h === "progress"
                    ? journalPage()
                    : /^section[012]$/.test(h)
                      ? back("p" + h.at(-1), "К разделу") +
                        "<h1>Тест по разделу " +
                        (+h.at(-1) + 1) +
                        "</h1><p>" +
                        periods[+h.at(-1)][0] +
                        '</p><div id="quiz" class="box"></div>'
                      : h === "music"
                        ? back("end", "К выбору задания") +
                          '<h1>Угадайте на слух</h1><div id="quiz" class="box"></div>'
                        : "";
  main.innerHTML = page
    ? '<section class="page">' + page + "</section>"
    : home();
  document.title = $("h1").innerText.replace(/\n/g, " ") + " · Музыка Урала";
  const current = ["test", "match"].includes(h)
    ? "end"
    : i >= 0
      ? "all"
      : p >= 0
        ? "home"
        : h;
  document.querySelectorAll("nav a,.progress").forEach((a) => {
    const active = a.hash === "#" + current;
    a.classList.toggle("active", active);
    if (active)
      a.setAttribute("aria-current", h === current ? "page" : "location");
    else a.removeAttribute("aria-current");
  });
  if (i >= 0) {
    let r = rows[i],
      ts = tracks[h].filter((t) => t.src);
    if (!ts.length)
      $("#audio").innerHTML =
        '<p class="muted">Аудиозаписи готовятся к добавлению.</p>';
    ts.forEach((t) => {
      let l = document.createElement("div"),
        a = document.createElement("audio");
      a.controls = true;
      l.textContent = [t.title, t.artist].filter(Boolean).join(" · ");
      $("#audio").append(l, a);
      player(a, t);
    });
  }
  if (i >= 0 && shelf.last !== h) {
    shelf.last = h;
    saveShelf();
  }
  if (h === "all") {
    $("#find").oninput = searchCatalog;
    searchCatalog();
  }
  const resume = book.drafts[h] && $("#quiz");
  if ($("#quiz")) mountQuiz(h);
  if (h === "progress") drawJournal();
  if (h === "match") match();
  if (h === "end" && audioPool().length >= 2)
    $("#ear").innerHTML = link("music", "Угадайте на слух");
  update();
  if (!active) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    if (targetPiece)
      $("#piece-" + targetPiece.code).classList.add("selectedPiece");
    const focusTarget = targetPiece ? $("#piece-" + targetPiece.code) : resume;
    if (focusTarget) {
      focusTarget.tabIndex = -1;
      focusTarget.focus({ preventScroll: true });
      focusTarget.scrollIntoView({ block: "center" });
    }
  }
}
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.onhashchange = render;
render();
