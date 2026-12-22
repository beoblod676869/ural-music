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
  return portraits[id];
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
const pieces = rows.flatMap(([id], i) =>
  tracks[id].map((t) => ({ ...t, id, i })),
);
function playTime(total) {
  const s = total % 60,
    m = Math.floor(total / 60) % 60,
    h = Math.floor(total / 3600);
  return (
    (h ? h + ":" + String(m).padStart(2, "0") : m) +
    ":" +
    String(s).padStart(2, "0")
  );
}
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
    ].find((r) => !isDone9(r[0]))?.[0] || "end"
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
  return `<div class="piece" id="piece-${t.code}"><div><small>${lessonView ? t.genre : short(t.i) + " · " + t.genre}</small><br>${lessonView ? name : '<a href="#work-' + t.code + '">' + name + "</a>"}</div>${bookmark(t.code, t.title)}${lessonView && t.src ? `<div class="record"><audio aria-label="${escapeText(t.title)}" preload="none" controls src="${t.src}"></audio><div class="recordInfo"><span>${playTime(t.seconds)}</span><a href="${t.src}" target="_blank" rel="noopener">Открыть MP3 ↗</a></div></div>` : ""}</div>`;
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
    '<h1>Композиторы</h1><div class="quickLinks"><a href="#listen">Фонотека →</a></div><div class="findBar"><input id="find" type="search" maxlength="100" placeholder="Композитор или произведение" aria-label="Поиск по композиторам, произведениям и жанрам" value="' +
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
      return `<a href="#p${p}">${title} <b>${Math.round((100 * n) / group.length)}% · ${n} из ${group.length}</b><progress aria-label="${title}" value="${n}" max="${group.length}"></progress></a>`;
    })
    .join("")}<div class="controls">${resumeLink()}${savedLink()}</div></div>`;
}

const activities = [
  ["timeline", "Хронология", "Кто жил и работал в одно время?"],
  ["dictionary", "Музыкальный словарь", "Термины с примерами из уроков"],
  ["cards", "Карточки", "Вспомните автора по названию"],
  ["random", "Случайные вопросы", "Короткая тренировка без оценки"],
];
function activitiesPanel() {
  return (
    '<div class="line"><h2>Для повторения</h2></div><div class="choices">' +
    activities
      .map(
        ([id, name, sub]) =>
          `<a href="#${id}" class="card"><strong>${name} →</strong><span class="muted">${sub}</span></a>`,
      )
      .join("") +
    "</div>"
  );
}
const glossary = [
  [
    "Ансамбль",
    "Группа музыкантов, которые исполняют произведение вместе.",
    8,
    "ансамбл",
  ],
  [
    "Вальс",
    "Танец с тремя долями в такте и опорой на первую долю.",
    6,
    "вальс",
  ],
  [
    "Вокальный цикл",
    "Несколько вокальных произведений, объединённых общим замыслом.",
    7,
    "вокальн\\p{L}* цикл",
  ],
  [
    "Дирижёр",
    "Музыкант, который руководит исполнением хора или оркестра.",
    4,
    "дириж[её]р",
  ],
  [
    "Композиция",
    "Искусство сочинять музыку. Так называют и само музыкальное произведение.",
    5,
    "композиц",
  ],
  [
    "Концерт",
    "В названии произведения обычно означает сочинение для солиста или нескольких солистов с оркестром.",
    2,
    "концерт",
  ],
  [
    "Либретто",
    "Словесная основа оперы. В ней изложены события и записаны слова действующих лиц.",
    1,
    "либретто",
  ],
  [
    "Мотив",
    "Короткая узнаваемая музыкальная мысль. Она может переходить от одного инструмента к другому.",
    7,
    "мотив",
  ],
  [
    "Обработка",
    "Новая версия уже существующей музыки. Например, к народной мелодии композитор может добавить сопровождение.",
    5,
    "обработк",
  ],
  [
    "Опера",
    "Музыкальный спектакль, в котором герои раскрывают свои чувства и поступки прежде всего через пение.",
    9,
    "опер(?:а|е|у|ы|ой|ах|ам|ами)?",
    true,
  ],
  [
    "Оратория",
    "Крупное произведение для хора, солистов и оркестра. Обычно звучит без декораций и сценического действия.",
    0,
    "оратори",
  ],
  [
    "Оркестр",
    "Коллектив музыкантов, которые играют на инструментах, объединённых в группы.",
    2,
    "оркестр",
  ],
  [
    "Партитура",
    "Запись партий всех исполнителей одна под другой. Звуки, которые должны звучать вместе, расположены по вертикали.",
    3,
    "партитур",
  ],
  [
    "Песня",
    "Произведение для голоса со словами. Часто в нём повторяется мелодия куплета или припева.",
    6,
    "песн",
  ],
  [
    "Радиоопера",
    "Опера, созданная для радио. Слушатель следит за сюжетом по голосам, музыке и звуковым эффектам.",
    3,
    "радиоопер",
  ],
  ["Ритм", "Чередование звуков и пауз разной длительности.", 3, "ритм"],
  [
    "Романс",
    "Камерное вокальное сочинение с инструментальным сопровождением. Романсом также называют певучую инструментальную пьесу.",
    4,
    "романс",
  ],
  [
    "Сильная доля",
    "Главная опора в такте. В вальсе за первой, сильной долей следуют две слабые.",
    6,
    "сильн\\p{L}* дол",
  ],
  [
    "Солист",
    "Исполнитель ведущей партии. В концерте для трубы эту роль играет трубач.",
    2,
    "солист",
  ],
  [
    "Тембр",
    "Окраска звука, по которой можно отличить одну и ту же ноту на скрипке и на трубе.",
    4,
    "тембр",
  ],
  [
    "Фантазия",
    "Инструментальная пьеса свободной формы. Композитор может неожиданно менять темы и характер музыки.",
    4,
    "фантази",
  ],
  [
    "Хор",
    "Коллектив певцов. Каждую партию обычно поют несколько человек.",
    6,
    "хор(?:а|у|е|ом|ы|ов|ах)?",
    true,
  ],
];
const glossaryPatterns = glossary.map(
  ([, , , stem, exact]) =>
    new RegExp("^(?:" + stem + ")" + (exact ? "" : "\\p{L}*") + "$", "iu"),
);
function annotateLesson() {
  const seen = new Set();
  for (const p of document.querySelectorAll(
    "article > p:not(:has(a)),article > details:first-of-type p",
  )) {
    p.innerHTML = p.textContent.replace(
      /\p{L}+(?:\s+(?:дол\p{L}*|цикл\p{L}*))?/giu,
      (word) => {
        const idx = glossaryPatterns.findIndex((re) => re.test(word));
        if (idx < 0 || seen.has(idx)) return word;
        seen.add(idx);
        return `<button class="wordHint" data-word="${idx}" aria-haspopup="dialog">${word}</button>`;
      },
    );
  }
  const dlg = document.createElement("dialog");
  dlg.setAttribute("aria-labelledby", "termName");
  $("article").append(dlg);
  $("article").addEventListener("click", (e) => {
    const b = e.target.closest("[data-word]");
    if (!b) return;
    const [term, meaning] = glossary[b.dataset.word];
    dlg.innerHTML = `<h3 id="termName">${term}</h3><p>${meaning}</p><div class="controls"><button autofocus>Закрыть</button><a href="#dictionary">Весь словарь →</a></div>`;
    dlg.querySelector("button").onclick = () => dlg.close();
    dlg.showModal();
  });
}
function dictionary() {
  $("#activity").innerHTML =
    '<input id="termSearch" class="field7" aria-label="Поиск по словарю" type="search" placeholder="Термин или часть определения"><div id="terms" aria-live="polite"></div>';
  const find = () => {
    const q = normalizeSearch($("#termSearch").value);
    $("#terms").innerHTML =
      glossary
        .filter(([title, text]) =>
          normalizeSearch(title + " " + text).includes(q),
        )
        .map(
          ([title, text, i]) =>
            `<details ${q ? "open" : ""}><summary>${title}</summary><p>${text}</p>К уроку · ${ref(i)}</details>`,
        )
        .join("") || "<p>Совпадений нет. Введите часть слова.</p>";
  };
  $("#termSearch").oninput = find;
  find();
}
const milestones = [
  [
    [1924, "Концерт для фортепиано с оркестром"],
    [1932, "«Поэма об Урале»"],
    [1934, "Первый директор Свердловской консерватории"],
  ],
  [
    [1940, "«Гроза»"],
    [1963, "«Кружевница Настя»"],
  ],
  [
    [1928, "Первый концерт для трубы"],
    [1931, "Начало преподавания в Свердловске"],
    [1954, "«Пионерская сюита»"],
  ],
  [
    [1939, "Первая симфония"],
    [1948, "Начало работы в руководстве Свердловской филармонии"],
  ],
  [[1940, "Фантазия для скрипки с оркестром"]],
  [[1936, "Поступление в Свердловскую консерваторию"]],
  [[1962, "«Свердловский вальс»"]],
  [
    [1973, "«Драматическая фреска»"],
    [1984, "«Русские фанфары»"],
  ],
  [
    [1995, "«Комплимент американской публике»"],
    [2009, "Создание Ансамбля новой музыки"],
  ],
  [
    [1971, "Возвращение на Урал"],
    [2003, "Опера «Холстомер»"],
  ],
];
function timeline() {
  const lives = rows
    .map((r, i) => {
      const [start, end] = r[2].match(/\d{4}/g).map(Number);
      return { start, end, i };
    })
    .sort((a, b) => a.start - b.start);
  const first = lives[0].start,
    last = new Date().getFullYear();
  $("#activity").innerHTML =
    `<p>Выберите год, чтобы узнать, кто из композиторов жил в это время. Нажмите на имя, чтобы открыть подробности.</p><div class="box"><label for="year7">Год · <b id="yearLabel"></b></label><input id="year7" type="range" min="${first}" max="${last}" value="1934"><div class="qrow"><small>${first}</small><small>${last}</small></div><div class="controls">${[1934, 1962, 1984, 2009].map((y) => '<button class="light" data-year="' + y + '">' + y + "</button>").join("")}<button class="flat" id="allYears">Все годы</button></div></div><p role="status" id="yearNote"></p><div id="lifelines"></div>`;
  const slider = $("#year7");
  function paint(all = false) {
    const y = +slider.value;
    $("#yearLabel").textContent = all ? "все годы" : y;
    const visible = lives.filter(
      (l) => all || (l.start <= y && (!l.end || l.end >= y)),
    );
    $("#yearNote").textContent =
      (all ? "Все композиторы" : y + " год · Композиторов") +
      " — " +
      visible.length;
    $("#lifelines").innerHTML = visible
      .map(
        ({ i, start, end }) =>
          `<details><summary>${short(i)} · ${rows[i][2]}<span class="track7" aria-hidden="true"><i style="left:${(100 * (start - first)) / (last - first)}%;width:${(100 * ((end || last) - start)) / (last - first)}%"></i>${all ? "" : '<b style="left:' + (100 * (y - first)) / (last - first) + '%"></b>'}</span></summary><p>${rows[i][4].split("\n")[0]}</p>${milestones[i].map(([year, text]) => "<p><b>" + year + "</b> · " + text + "</p>").join("")}<a href="#${rows[i][0]}">Открыть урок →</a></details>`,
      )
      .join("");
  }
  slider.oninput = () => paint();
  document.querySelectorAll("[data-year]").forEach(
    (b) =>
      (b.onclick = () => {
        slider.value = b.dataset.year;
        paint();
      }),
  );
  $("#allYears").onclick = () => paint(true);
  paint(true);
}
function cards() {
  const area = $("#activity");
  let deck, again, pos;
  area.innerHTML = `<label>Выберите раздел<select id="pack7" class="field7"><option value="">Все произведения</option>${periods.map((p, i) => '<option value="' + i + '">' + p[1] + "</option>").join("")}</select></label><div id="deck7"></div>`;
  const box = $("#deck7");
  function start(list) {
    deck = mix(list);
    again = [];
    pos = 0;
    show();
  }
  function fresh() {
    const p = $("#pack7").value;
    start(p === "" ? pieces : pieces.filter((t) => period(t.i) === +p));
  }
  function show(focus = false) {
    if (pos === deck.length) {
      box.innerHTML = `<div class="box"><h2 tabindex="-1">Узнали автора · ${pos - again.length} из ${pos}</h2><div class="controls">${again.length ? '<button id="review7">Повторить сложные · ' + again.length + "</button>" : ""}<button class="light" id="again7">Начать заново</button></div></div>`;
      if (again.length) $("#review7").onclick = () => start(again);
      $("#again7").onclick = fresh;
      box.querySelector("h2").focus();
      return;
    }
    const t = deck[pos];
    box.innerHTML = `<p class="muted" role="status">Карточка ${pos + 1} из ${deck.length} · На повторение ${again.length}</p><button id="flip7" aria-pressed="false"><span><small>Кто автор?</small><strong>${t.label}</strong>Показать ответ ↻</span><span aria-hidden="true"><img src="${portrait(t.id)}" alt=""><strong>${short(t.i)}</strong>${t.genre} · «${t.title}»</span></button><div class="controls"><button id="hard7" class="light" disabled>Повторить</button><button id="known7" disabled>Знаю →</button></div>`;
    const flip = $("#flip7");
    flip.onclick = () => {
      const on = flip.classList.toggle("turned");
      flip.setAttribute("aria-pressed", on);
      flip.firstElementChild.setAttribute("aria-hidden", on);
      flip.lastElementChild.setAttribute("aria-hidden", !on);
      $("#hard7").disabled = $("#known7").disabled = false;
    };
    $("#hard7").onclick = () => {
      again.push(t);
      pos++;
      show(true);
    };
    $("#known7").onclick = () => {
      pos++;
      show(true);
    };
    if (focus) flip.focus({ preventScroll: true });
  }
  $("#pack7").onchange = fresh;
  fresh();
}
function randomSetup() {
  const box = $("#quiz");
  box.className = "box";
  box.innerHTML =
    '<p>Вопросы из трёх разделов. После каждого ответа появится пояснение. Результат тренировки не сохраняется и не влияет на баллы.</p><div class="controls"><button data-size="5">5 вопросов</button><button data-size="10">10 вопросов</button></div>';
  box.querySelectorAll("[data-size]").forEach(
    (b) =>
      (b.onclick = () => {
        const pool = mix(bank()),
          qs = periods.map((_, i) => pool.find((q) => period(q.i) === i));
        for (const q of pool) {
          if (qs.length >= +b.dataset.size) break;
          if (
            !qs.includes(q) &&
            !qs.some((x) => x.type === "photo" && q.type === "photo")
          )
            qs.push(q);
        }
        begin(
          "random",
          null,
          mix(qs).map((q) => {
            const order = mix(q.opts.map((_, i) => i));
            if (q.type === "order" && order.join() === "0,1,2") order.reverse();
            return { ...q, order };
          }),
        );
      }),
  );
}

const read9 = (k) => {
    try {
      return JSON.parse(localStorage.getItem("ural9-" + k));
    } catch {
      return null;
    }
  },
  studied9 = new Set(Array.isArray(read9("read")) ? read9("read") : []),
  fixed9 = (typeof read9("fixed") === "object" && read9("fixed")) || {};
function persist9() {
  try {
    localStorage.setItem("ural9-read", JSON.stringify([...studied9]));
    localStorage.setItem("ural9-fixed", JSON.stringify(fixed9));
  } catch {}
}
const isDone9 = (id) => studied9.has(id) || !!lastScore(id);
const key9 = (q) =>
  JSON.stringify([
    q.i,
    q.type,
    q.title,
    q.track || "",
    q.right.map((j) => q.opts[j]),
  ]);
function mistakes9() {
  const seen = new Set(),
    out = [];
  for (const a of book.history)
    a.qs.forEach((q, i) => {
      const k = key9(q);
      if (seen.has(k)) return;
      seen.add(k);
      if (
        !correct(a, i) &&
        !(fixed9[k] >= a.time) &&
        (!q.track || pieces.some((t) => t.src === q.track))
      )
        out.push(q);
    });
  return out;
}
function meter9(p) {
  const group = rows.filter((r, i) => period(i) === p),
    done = group.filter((r) => isDone9(r[0])).length;
  return (
    '<div class="meter9"><span>' +
    periods[p][1] +
    "</span><b>" +
    Math.round((done * 100) / group.length) +
    '%</b><progress aria-label="Изучено уроков" value="' +
    done +
    '" max="' +
    group.length +
    '"></progress></div>'
  );
}
function review9() {
  const n = mistakes9().length;
  return (
    "<h2>Изученные уроки</h2><p>Учитываются ваши отметки и завершённые самопроверки.</p>" +
    periods.map((_, i) => meter9(i)).join("") +
    "<h2>Работа над ошибками</h2>" +
    (n
      ? "<p>Осталось вопросов для повторения — " +
        n +
        ". За один подход можно разобрать до десяти. Оценки сохранятся.</p>" +
        link("errors", "Повторить ошибки")
      : "<p>Пока нет вопросов для повторения.</p>")
  );
}
function enhance9(i) {
  const id = rows[i][0],
    row = $("article .next");
  row.insertAdjacentHTML("beforebegin", '<button id="study9"></button>');
  const mark = $("#study9"),
    show = () => {
      mark.textContent = isDone9(id)
        ? "✓ Урок изучен"
        : "Отметить урок изученным";
      mark.disabled = !!lastScore(id);
      mark.setAttribute("aria-pressed", String(isDone9(id)));
    };
  mark.onclick = () => {
    if (studied9.has(id)) studied9.delete(id);
    else studied9.add(id);
    persist9();
    show();
  };
  show();
  if ($("#listen9"))
    $("#listen9").onclick = () => {
      $(".deck button").focus({ preventScroll: true });
      $(".record").closest(".piece").scrollIntoView({ block: "center" });
    };
  document.querySelectorAll(".record").forEach((r, j) => {
    mountPlayer(r, tracks[id].filter(t=>t.src)[j], i);
  });
}
function mountPlayer(r,t,i) {
    const a = r.querySelector("audio");
    a.controls = false;
    a.hidden = true;
    r.insertAdjacentHTML(
      "afterbegin",
      '<div class="deck"><button aria-label="Воспроизвести">▶</button><output>0:00</output><input type="range" min="0" max="' +
        t.seconds +
        '" value="0" step=".1" aria-label="Перемотка"><span>' +
        playTime(t.seconds) +
        '</span><select aria-label="Скорость">' +
        [0.5, 0.75, 1, 1.25, 1.5, 2]
          .map(
            (n) =>
              "<option " +
              (n === 1 ? "selected" : "") +
              ' value="' +
              n +
              '">' +
              String(n).replace(".", ",") +
              "×</option>",
          )
          .join("") +
        '</select><label>Громкость<input aria-label="Громкость" type="range" value="1" min="0" max="1" step=".01"></label></div>',
    );
    const btn = r.querySelector("button"),
      [seek, vol] = r.querySelectorAll("input"),
      time = r.querySelector("output"),
      speed = r.querySelector("select");
    r.querySelector(".recordInfo span").textContent = short(i);
    const issue = document.createElement("div");
    issue.hidden = true;
    issue.className = "audioIssue";
    issue.setAttribute("role", "status");
    issue.innerHTML =
      'Не удалось загрузить запись. <button class="light">Повторить</button>';
    r.querySelector(".deck").after(issue);
    issue.querySelector("button").onclick = () => {
      issue.hidden = true;
      a.load();
      btn.focus();
      btn.click();
    };
    a.onerror = () => {
      issue.hidden = false;
      btn.textContent = "▶";
      btn.setAttribute("aria-label", "Воспроизвести");
    };
    a.oncanplay = () => {
      issue.hidden = true;
    };
    btn.setAttribute("aria-description", t.title);
    btn.onclick = async () => {
      if (a.error) a.load();
      if (!a.paused) {
        a.pause();
        return;
      }
      btn.textContent = "…";
      try {
        await a.play();
      } catch {
        btn.textContent = "▶";
      }
    };
    a.onplaying = () => {
      btn.textContent = "Ⅱ";
      btn.setAttribute("aria-label", "Пауза");
    };
    a.onpause = () => {
      btn.textContent = "▶";
      btn.setAttribute("aria-label", "Воспроизвести");
    };
    a.onloadedmetadata = () => {
      if (Number.isFinite(a.duration)) {
        seek.max = a.duration;
        r.querySelector(".deck span").textContent = playTime(
          Math.floor(a.duration),
        );
      }
    };
    a.ontimeupdate = () => {
      seek.value = a.currentTime;
      time.value = playTime(Math.floor(a.currentTime));
    };
    seek.oninput = () => {
      if (a.networkState === 0) a.load();
      a.currentTime = +seek.value;
      time.value = playTime(Math.floor(+seek.value));
    };
    vol.oninput = () => (a.volume = +vol.value);
    speed.onchange = () =>
      (a.defaultPlaybackRate = a.playbackRate = +speed.value);
    return btn;
}
function home() {
  return (
    '<section class="hero"><div class="eyebrow">Мультимедийное пособие по теме</div><h1>Музыка уральских<br>композиторов</h1><p>Как звучит Урал в песне, опере и симфонии?\nПознакомьтесь с композиторами трёх эпох и узнайте, как менялась музыка региона.</p>' +
    '<div class="heroActions">' +
    resumeLink() +
    '<a class="earLink" href="#music" title="Угадай на слух"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16v-4a9 9 0 0 1 18 0v4M3 13h4v7H5a2 2 0 0 1-2-2zM21 13h-4v7h2a2 2 0 0 0 2-2z"/></svg>Викторина</a></div>' +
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
          (i ? "2 композитора" : "6 композиторов") +
          arrow +
          "</div></a>",
      )
      .join("") +
    '</div><a class="card final" href="#end"><strong>Итоговый раздел</strong><span>Повторение и викторина</span>' +
    arrow +
    "</a>" +
    '<div class="quickLinks homeExtras"><a href="#listen">Фонотека →</a><a href="#about">Как пользоваться пособием →</a></div>' +
    activitiesPanel()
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
            ((isDone9(id) ? " · ✓ Изучено" : "") +
              (lastScore(id) ? " · " + lastScore(id) : "")) +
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
    '"><h1 class="authorName">' +
    n +
    '</h1><div class="years">' +
    d +
    '</div><div class="controls">' +
    bookmark(id, short(i)) +
    savedLink() +
    (tracks[id].some((t) => t.src)
      ? '<button class="light" id="listen9">▷ Слушать</button>'
      : "") +
    "</div><p>" +
    bio.split("\n").join("</p><p>") +
    "</p><h2>" +
    q +
    "</h2><p>" +
    style +
    '</p><h2>Основные направления творчества</h2><ul class="genres">' +
    sources[i].genres.map((g) => "<li>" + g + "</li>").join("") +
    '</ul><a class="source" href="' +
    sources[i].url +
    '" target="_blank" rel="noopener">Союз композиторов Свердловской области ↗</a>' +
    "<details><summary>Интересный факт</summary><p>" +
    f +
    "</p></details><details><summary>Словарь урока</summary><p>" +
    study[i][0].split("|").map(term=>"<b>"+term+"</b> — "+glossary.find(g=>g[0]===term)[1]).join("</p><p>") +
    '</p><a href="#dictionary">Весь словарь →</a></details><details><summary>Вопрос для обсуждения</summary><p>' + study[i][8] + '</p><p class="muted">Назовите произведение, приведите музыкальный пример или факт из урока и объясните, как он подтверждает вашу мысль.</p></details><h2>Избранные сочинения</h2>' +
    pieces
      .filter((t) => t.i === i)
      .map((t) => pieceRow(t, true))
      .join("") +
    '<h2>Самопроверка</h2><div class="box" id="quiz"></div><div class="next">' +
    (i ? back(rows[i - 1][0], short(i - 1)) : back("p0", "К разделу")) +
    (i === rows.length - 1
      ? '<a href="#end">Итоговый раздел →</a>'
      : '<a href="#' + rows[i + 1][0] + '">' + short(i + 1) + " →</a>") +
    "</div></article>"
  );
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
    '<h1>Итоговый раздел</h1><p>Проследите две линии преемственности. В классе Фролова учились Гибалин и Хлопков. У Трамбицкого в аспирантуре занимался Пузей, который позднее преподавал Нименскому.</p><p>В 1960–1980-е годы рядом с городским вальсом Родыгина звучали оркестровые сочинения Нименского. В следующих десятилетиях Викторова экспериментировала с составом солистов, а Кобекин перенёс на оперную сцену прозу Толстого.</p><h2>Выберите задание</h2><div class="choices"><a class="card" href="#test"><small>20 вопросов</small><strong>Итоговая викторина →</strong></a><a class="card" href="#match"><small>Тренировка · 4 пары</small><strong>Соедините автора и произведение →</strong></a></div><a class="topic" href="#random">Случайные вопросы →</a><a class="topic" href="#cards">Карточки произведений →</a><div id="ear"></div>'
  );
}
function aboutPage() {
  return (
    back("home", "На главную") +
    `<h1>О пособии</h1>
<p>«Музыка уральских композиторов» дополняет курс музыкальной литературы в старших классах музыкальных школ. В десяти уроках можно проследить, как менялась уральская композиторская школа от первых выпускников консерватории до наших дней.</p>
<h2>Как заниматься</h2>
<ol class="guide"><li>Выберите период на <a href="#home">главной странице</a> или найдите фамилию в <a href="#all">каталоге</a>. Нажмите на подчёркнутый термин в биографии, чтобы открыть его определение.</li>
<li>Выберите произведение в <a href="#listen">фонотеке</a>. Прослушайте отрывок, затем вернитесь к началу и попробуйте выделить партию одного инструмента. Плеер позволяет замедлить запись.</li>
<li>Пройдите самопроверку в конце урока. Для повторения воспользуйтесь <a href="#cards">карточками</a> и <a href="#music">викториной на слух</a>. В каждом аудиовопросе можно несколько раз послушать один и тот же фрагмент длиной 35 секунд.</li>
<li>После трёх разделов откройте <a href="#end">итоговые задания</a>. В итоговой викторине 20 вопросов. Пока тест не завершён, можно вернуться к любому вопросу. Увидите ошибки после завершения.</li></ol>
<details><summary>Как оцениваются ответы</summary><p>За полностью верный ответ начисляется один балл. Неполные ответы и пропуски дают ноль. За тесты по разделам и итоговую викторину выставляется оценка.</p><p>«5» — от 90%, «4» — от 75%, «3» — от 50%, «2» — менее 50%. За повторение ошибок оценка не меняется.</p></details>
<details><summary>Где хранятся результаты</summary><p>Баллы, ответы, закладки и место чтения сохраняются в этом браузере, если он разрешает хранить данные. Результаты видны другим пользователям того же профиля. Имя и фамилия остаются в открытой вкладке до перезагрузки. Сайт не отправляет результаты преподавателю.</p><p>Чтобы показать результат, откройте его на экране. Разобрать ошибки и очистить историю можно в разделе <a href="#progress">«Мой прогресс»</a>.</p></details>
<h2>Источники</h2><p>Биографии и перечни сочинений подготовлены по материалам Союза композиторов Свердловской области. Ссылки открывают страницы авторов на сайте союза.</p><div class="sourceList">${rows.map((r, i) => '<a href="' + sources[i].url + '" target="_blank" rel="noopener noreferrer">' + r[1] + " ↗</a>").join("")}</div>
<p class="muted">В словаре приведены краткие учебные объяснения терминов. Для перехода к внешним источникам нужен интернет.</p><h2>Педагогу</h2>
<p>Цель курса — научить старшеклассника узнавать сочинение по совокупности признаков и объяснять, как автор использует голос, инструмент или оркестр. Группировка учебная. Первый раздел объединяет педагогов и первых выпускников, два следующих построены вокруг выбранных сочинений. Кобекин представлен здесь оперой «Холстомер» 2003 года. «Лебединая песня» 1978 года позволяет сравнить два этапа его творчества.</p>
<ol class="guide"><li>Перед уроком предложите различить концерт и сюиту Щёлокова по составу. После чтения попросите назвать, кто сопровождает солиста в каждом случае.</li><li>Включите до двух минут звучания трубы из концерта, затем столько же из «Пионерской сюиты». Повторите фрагменты. Попросите указать момент смены дыхания и описать, чем различается сопровождение. Если записей нет, сравните составы по каталогу и обсудите, какие различия предстоит проверить на слух.</li><li>В конце урока откройте вопрос для обсуждения. Оцените устно точность примера и связь наблюдения с выводом. За этот ответ автоматические баллы не начисляются.</li></ol>
<details><summary>Как проверить результат</summary><p>В итоговом тесте по два задания на каждого композитора. Соотнесение проверяет знание репертуара, сравнение — понимание жанра и состава, хронология — умение связать сочинения с эпохой. Узнавание на слух проверяется отдельно.</p><p>Шкала рекомендательная. 18–20 баллов («5») допускают отдельные неточности, 15–17 («4») соответствуют освоению минимум трёх четвертей материала, 10–14 («3») — половины. При 0–9 («2») вернитесь к урокам по ошибкам. Попросите показать итоговый экран или передать его снимок лично до перезагрузки страницы.</p></details>
<h2>Литература и материалы</h2>
<ul class="guide"><li><a href="https://muzlifemagazine.ru/zabytoy-muzyki-zhivye-golosa/">«Забытой музыки живые голоса». Музыкальная жизнь</a> — возвращение концерта Фролова. См. также <a href="https://www.muzkom.net/sites/default/files/kultural/10-96_web.pdf#page=11">материал об исполнении, с. 11</a>.</li>
<li><a href="https://nvuc.ru/images/2020/nvuk_2020_23.pdf#page=116">М. А. Басок. Н. М. Пузей как представитель старшего поколения уральских композиторов</a> — работа с фольклором.</li>
<li><a href="https://meloman.ru/composer/viktorova-olga-1960/">Московская филармония. Ольга Викторова</a> — биографическая справка.</li>
<li><a href="https://unioncomposers.ru/composer/view/?id=74">Союз композиторов России. Владимир Кобекин</a> — перечень опер. Год создания «Холстомера» (2003) и <a href="https://www.operanews.ru/12100709.html">московская премьера (2012)</a> — разные события.</li></ul>
<details><summary>Сведения о сочинениях по урокам</summary>${study.map((s,i)=>'<p><a class="source" href="'+sources[i].url+'">'+short(i)+' · биография и список сочинений ↗</a><br>'+s[7]+'</p>').join("")}</details>
<details><summary>Портреты и аудиозаписи</summary><p>Портреты взяты из персональных карточек Союза композиторов Свердловской области. Ссылки приведены выше.</p><p>В фонотеке собраны записи из учебной подборки. Арию Бумал-хана исполняет Ким Базарсадаев. Для остальных записей полные сведения об исполнителях и первоисточниках уточняются. Исполнение фортепианного концерта Фролова в подборке не идентифицировано. Запись исключена из аудиовикторины.</p></details>
`
  );
}
function listenPage() {
  return (
    back("home", "На главную") +
    `<h1>Фонотека</h1><p>Нажмите на название, чтобы послушать запись. Поиск не прерывает музыку.</p>
 <div class="findBar"><input id="find" type="search" aria-label="Поиск по фонотеке" placeholder="Композитор или произведение" maxlength="100">${savedLink()}</div>
 <div id="found" class="muted" role="status"></div><div id="recordings"></div><aside id="nowPlaying" aria-label="Плеер фонотеки" hidden></aside><div class="sectionActions">${link("music", "Угадай на слух")}</div>`
  );
}
function syncLibrary(){
  const panel = $("#nowPlaying");
  if (!panel) return;
  const audio = panel.querySelector("audio");
  document.querySelectorAll("[data-track]").forEach(row=>{
    const current = row.dataset.track === panel.dataset.code;
    const playing = current && audio && !audio.paused;
    row.classList.toggle("current",current);
    row.querySelector(".listenIcon").textContent=playing?"Ⅱ":"▶";
    row.setAttribute("aria-label",(playing?"Пауза — ":"Слушать — ")+row.querySelector("span:last-child").innerText.replace(/\n/g," "));
  });
}
function initLibrary(){
  const panel = $("#nowPlaying");
  let toggle;
  function close(){
    panel.querySelector("audio")?.pause();
    panel.replaceChildren();
    panel.hidden=true;
    delete panel.dataset.code;
    syncLibrary();
  }
  $("#recordings").onclick=e=>{
    const row=e.target.closest("[data-track]");
    if(!row)return;
    const code=row.dataset.track;
    if(panel.dataset.code!==code){
      const t=pieces.find(p=>p.code===code && p.src);
      if(!t)return;
      const previous=panel.querySelector("audio");
      const volume=previous?.volume??1, rate=previous?.playbackRate??1;
      close();
      panel.dataset.code=code;
      panel.innerHTML=`<div class="recordInfo"><div aria-live="polite"><span></span> · <a href="#work-${code}" title="Открыть в уроке">«${escapeText(t.title)}» ↗</a></div><button class="flat" aria-label="Закрыть плеер">×</button></div><audio preload="none" src="${t.src}"></audio>`;
      const audio=panel.querySelector("audio");
      panel.querySelector(".flat").onclick=()=>{
        close();
        (document.querySelector('[data-track="'+code+'"]')||$("#find")).focus();
      };
      panel.hidden=false;
      toggle=mountPlayer(panel,t,t.i);
      audio.volume=volume;
      audio.defaultPlaybackRate=audio.playbackRate=rate;
      panel.querySelector("select").value=rate;
      panel.querySelector("label input").value=volume;
      for(const event of ["play","pause","ended","error"])audio.addEventListener(event,syncLibrary);
    }
    toggle.click();
    syncLibrary();
    const overlap=row.getBoundingClientRect().bottom-panel.getBoundingClientRect().top;
    if(overlap>0)window.scrollBy(0,overlap+12);
  };
  $("#find").oninput=()=>{searchMusic();syncLibrary()};
  searchMusic();syncLibrary();
}
function searchMusic() {
  const terms = normalizeSearch($("#find").value).split(" ");
  const list = pieces.filter(
    (t) =>
      t.src &&
      terms.every((w) =>
        normalizeSearch([rows[t.i][1], t.genre, t.title].join(" ")).includes(w),
      ),
  );
  $("#found").textContent = list.length
    ? "Записей — " +
      list.length +
      " · Общее время — " +
      playTime(list.reduce((s, t) => s + t.seconds, 0))
    : "Записей не найдено. Попробуйте часть названия или фамилии.";
  $("#recordings").innerHTML = rows
    .map(([id, n], i) => {
      const group = list.filter((t) => t.i === i);
      if (!group.length) return "";
      return (
        '<section class="collection"><h2><a href="#' +
        id +
        '">' +
        short(i) +
        " →</a></h2>" +
        group
          .map(
            (t) =>
              `<div class="piece"><button type="button" class="listenTrack" data-track="${t.code}"><span class="listenIcon" aria-hidden="true">▷</span><span>«${t.title}»<small>${t.genre} · ${playTime(t.seconds)}</small></span></button>${bookmark(t.code, t.title)}</div>`,
          )
          .join("") +
        "</section>"
      );
    })
    .join("");
}

function render() {
  stopAttempt();
  document.querySelectorAll("audio").forEach((a) => a.pause());
  let h = location.hash.slice(1) || "home",
    targetPiece = pieces.find((t) => h === "work-" + t.code);
  if (targetPiece) h = targetPiece.id;
  let i = rows.findIndex((r) => r[0] === h),
    p = /^p[012]$/.test(h) ? +h[1] : -1;
  const activity = activities.find((a) => a[0] === h);
  let page = activity
    ? back("home", "На главную") +
      "<h1>" +
      activity[1] +
      "</h1>" +
      (h === "random" ? '<div id="quiz"></div>' : '<div id="activity"></div>')
    : i >= 0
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
          '<div class="sectionActions">' +
          link("section" + p, "Тест по разделу") +
          " " +
          link(
            p === 2 ? "end" : "p" + (p + 1),
            p === 2 ? "Итоговый раздел" : "Следующий раздел",
          ) +
          "</div>"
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
                          '<h1>Угадай на слух</h1><div id="quiz" class="box"></div>'
                        : "";
  if (h === "listen") page = listenPage();
  if (h === "about") page = aboutPage();
  if (h === "errors")
    page =
      back("progress", "К прогрессу") +
      '<h1>Работа над ошибками</h1><div id="quiz" class="box"></div>';
  if (h === "music" || h === "tune")
    page =
      back("end", "К выбору задания") +
      '<h1>Угадай на слух</h1><div class="modes">' +
      ["music", "tune"]
        .map(
          (r) =>
            '<a class="' +
            (r === h ? "chosen" : "") +
            '" href="#' +
            r +
            '">' +
            titleFor(r) +
            "</a>",
        )
        .join("") +
      '</div><div id="quiz" class="box"></div>';
  main.innerHTML = page
    ? '<section class="page">' + page + "</section>"
    : home();
  document.title = (h==="home" ? "" : $("h1").innerText.replace(/\n/g, " ")+" · ")+"Музыка уральских композиторов";
  const current = ["test", "match", "music", "tune"].includes(h)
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
  if (i >= 0 && shelf.last !== h) {
    shelf.last = h;
    saveShelf();
  }
  if (i >= 0) {
    annotateLesson();
    enhance9(i);
  }
  if (p >= 0) $(".people").insertAdjacentHTML("beforebegin", meter9(p));
  if (h === "listen") {
    initLibrary();
  }
  if (h === "timeline") timeline();
  if (h === "dictionary") dictionary();
  if (h === "cards") cards();
  if (h === "all") {
    $("#find").oninput = searchCatalog;
    searchCatalog();
  }
  const resume = book.drafts[h] && $("#quiz");
  if ($("#quiz")) mountQuiz(h);
  if (h === "progress") drawJournal();
  if (h === "match") match();
  if (h === "end" && audioPool().length >= 2)
    $("#ear").innerHTML = link("music", "Угадай на слух");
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
