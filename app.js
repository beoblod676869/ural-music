const $ = (s) => document.querySelector(s),
  main = $("main"),
  key = "ural-course-v1";
// Keep the v0.3 storage key. Only validated numeric scores are rendered.
const limits = Object.fromEntries(rows.map(([id]) => [id, 3]));
limits.final = limits.music = rows.length;
let storageAvailable = true;
function readScores() {
  const result = {};
  let source;
  try {
    source = localStorage.getItem(key);
  } catch {
    storageAvailable = false;
    return result;
  }
  try {
    const raw = JSON.parse(source);
    for (const [id, max] of Object.entries(limits)) {
      const n = raw?.[id];
      if (Number.isInteger(n) && n >= 0 && n <= max) result[id] = n;
    }
  } catch {}
  return result;
}
let scores = readScores();
function saveScore(id, score) {
  if (storageAvailable) scores = { ...scores, ...readScores() };
  scores[id] = score;
  try {
    localStorage.setItem(key, JSON.stringify(scores));
  } catch {
    storageAvailable = false;
  }
  update();
}
const count = () => rows.filter((r) => r[0] in scores).length;
function update() {
  $(".progress i").style.setProperty(
    "--pct",
    (count() / rows.length) * 100 + "%",
  );
  $(".progress").setAttribute(
    "aria-label",
    "Мой прогресс, пройдено " + count() + " из " + rows.length,
  );
}
window.addEventListener("storage", (e) => {
  if (e.key === key || e.key === null) {
    scores = readScores();
    update();
    if (location.hash === "#progress") render();
  }
});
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
function home() {
  return (
    '<section class="hero"><div class="eyebrow">Мультимедийное пособие по теме</div><h1>Музыка уральских<br>композиторов</h1><p>Как звучит Урал в песне, опере и симфонии?\nПознакомьтесь с композиторами трёх эпох и узнайте, как менялась музыка региона.</p>' +
    link("p0", "Начать изучение") +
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
function people(p) {
  return (
    '<div class="people">' +
    rows
      .map(([id, n, d], i) =>
        p != null && period(i) != p
          ? ""
          : '<a class="person" href="#' +
            id +
            '"><img loading="lazy" decoding="async" alt="" src="' +
            portrait(id) +
            '"><div><strong>' +
            short(i) +
            '</strong><div class="muted">' +
            d +
            (id in scores ? " · ✓ " + scores[id] + "/3" : "") +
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
    "</h1><p>" +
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
    [w, v]
      .map(
        (s) =>
          "<p><small>" +
          s.split("|")[0] +
          "</small><br>" +
          s.split("|")[1] +
          "</p>",
      )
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
function author(i, audio) {
  return {
    i,
    title: audio
      ? "Кто написал этот фрагмент?"
      : "Кто написал «" + work(i) + "»?",
    options: [
      short(i),
      ...mix(rows.map((_, j) => short(j)).filter((n) => n !== short(i))).slice(
        0,
        2,
      ),
    ],
    audio,
    why: rows[i][5],
  };
}
let student = ["", ""];
function quiz(dest, list, id) {
  let k = 0,
    miss = [],
    area = $(dest);
  function start() {
    area.innerHTML =
      '<form class="identity" autocomplete="off"><small>' +
      list.length +
      " " +
      (list.length < 5 ? "вопроса" : "вопросов") +
      '</small><h3>Подпись к результату</h3><div class="names"><label>Имя<input required maxlength="50" placeholder="Например, Анна"></label><label>Фамилия<input required maxlength="60" placeholder="Например, Иванова"></label></div><p class="muted">Имя и фамилия появятся на экране с баллами. Они не отправляются учителю и исчезнут после обновления страницы.</p><button>Начать тест →</button></form>';
    const fields = [...area.querySelectorAll("input")];
    fields.forEach((f, i) => {
      f.value = student[i];
      f.oninput = () => f.setCustomValidity("");
    });
    area.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const names = fields.map((f) => f.value.trim().replace(/\s+/gu, " "));
      for (let j = 0; j < 2; j++) {
        if (
          !/^\p{L}[\p{L}\p{M}]*(?:[ ’'‐‑-]\p{L}[\p{L}\p{M}]*)*$/u.test(names[j])
        ) {
          fields[j].setCustomValidity(
            "Используйте буквы. Между частями имени допустим пробел, апостроф или дефис.",
          );
          fields[j].reportValidity();
          return;
        }
      }
      student = names;
      k = 0;
      miss = [];
      show();
      area.scrollIntoView({ block: "nearest" });
    };
  }
  function signature() {
    const name = document.createElement("div");
    name.className = "signature";
    name.textContent = student.join(" ");
    area.prepend(name);
  }
  const full = list.slice();
  let practice = false;
  function finish() {
    const total = list.length,
      score = total - miss.length,
      percent = Math.round((100 * score) / total);
    if (!practice) {
      saveScore(id, score);
    }
    const kind = practice
      ? "Работа над ошибками"
      : id === "final"
        ? "Итоги викторины"
        : id === "music"
          ? "Угадайте на слух"
          : "Самопроверка";
    area.classList.add("results");
    area.innerHTML = `
 <section class="summary">
  <div class="dial" style="--score:${(100 * score) / total}%"><div><strong>${score}</strong><span>из ${total}</span></div></div>
  <div class="report"><small>${kind}</small><h3 tabindex="-1"></h3>
   <div class="stats"><b>${percent}% верно</b><span>Ошибок: ${miss.length}</span></div>
  </div>
  <svg class="staff" viewBox="0 0 170 100" fill="none" stroke="currentColor" aria-hidden="true">
   ${[0, 8, 16, 24, 32].map((y) => '<path transform="translate(0 ' + y + ')" d="M0 56 Q50 16 104 42 T180 28"/>').join("")}
   <g fill="currentColor" stroke-width="2"><ellipse cx="46" cy="48" rx="6" ry="4" transform="rotate(-24 46 48)"/><ellipse cx="81" cy="53" rx="6" ry="4" transform="rotate(-24 81 53)"/><path d="M51 47V14L86 19V52M51 19L86 24V19L51 14Z" fill="none"/><ellipse cx="125" cy="69" rx="6" ry="4" transform="rotate(-24 125 69)"/><path d="M130 68V32"/></g>
  </svg>
 </section>
 <div class="actions">${miss.length ? '<button class="revise">Повторить ошибки</button>' : ""}<button class="restart">Пройти весь тест заново</button></div>
 ${miss.length ? '<h3 class="reviewTitle">Разбор ошибок</h3>' : '<h3 class="reviewTitle">Все ответы верны!</h3>'}
 ${miss
   .map(
     (x) => `<section class="mistake">
  <div class="qrow"><small>Вопрос ${x.number}</small>${id === rows[x.i][0] ? "" : '<a href="#' + rows[x.i][0] + '">К уроку →</a>'}</div>
  <h4>${x.title}</h4>
  <div class="comparison"><div><span>Ваш ответ</span><strong>${x.chosen}</strong></div><div><span>Верный ответ</span><strong>${x.options[0]}</strong></div></div>
  </section>`,
   )
   .join("")}`;
    const title = area.querySelector("h3");
    title.textContent = student.join(" ");
    title.focus({ preventScroll: true });
    area.scrollIntoView({ block: "start" });
    area.querySelector(".restart").onclick = () => {
      practice = false;
      list = full.slice();
      area.classList.remove("results");
      start();
      area.scrollIntoView({ block: "start" });
    };
    if (miss.length)
      area.querySelector(".revise").onclick = () => {
        practice = true;
        list = miss.map((x) => x.question);
        miss = [];
        k = 0;
        area.classList.remove("results");
        show();
        area.scrollIntoView({ block: "start" });
      };
  }
  function show() {
    let q = list[k];
    if (!q) return finish();
    area.innerHTML =
      "<small>Вопрос " +
      (k + 1) +
      " из " +
      list.length +
      "</small><h3>" +
      q.title +
      "</h3>" +
      (q.audio ? "<audio controls></audio>" : "") +
      '<div class="answers"></div><div class="feedback" aria-live="polite"></div>';
    signature();
    const heading = area.querySelector("h3");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    if (q.audio) player(area.querySelector("audio"), q.audio);
    mix(q.options).forEach((o) => {
      let b = document.createElement("button");
      b.textContent = o;
      b.className = "answer";
      area.querySelector(".answers").append(b);
      b.onclick = () => {
        if (b.disabled) return;
        let ok = o === q.options[0];
        if (!ok) {
          miss.push({ ...q, number: k + 1, chosen: o, question: q });
          b.classList.add("bad");
        }
        area.querySelectorAll(".answer").forEach((t) => {
          t.disabled = true;
          if (t.textContent === q.options[0]) t.classList.add("ok");
        });
        let feed = area.querySelector(".feedback");
        feed.innerHTML =
          "<b>" +
          (ok ? "Верно!" : "Правильный ответ — " + q.options[0]) +
          "</b><p>" +
          q.why +
          "</p><button>" +
          (k + 1 === list.length ? "Посмотреть результат" : "Далее →") +
          "</button>";
        const advance = feed.querySelector("button");
        advance.focus({ preventScroll: true });
        feed.scrollIntoView({ block: "nearest" });
        advance.onclick = () => {
          advance.disabled = true;
          k++;
          show();
          if (k < list.length) area.scrollIntoView({ block: "start" });
        };
      };
    });
  }
  start();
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
    '<h1>Итоговый раздел</h1><p>Проследите две линии преемственности. В классе Фролова учились Гибалин и Хлопков. У Трамбицкого в аспирантуре занимался Пузей, который позднее преподавал Нименскому.</p><p>В 1960–1980-е годы рядом с городским вальсом Родыгина звучали оркестровые сочинения Нименского. В следующих десятилетиях Викторова экспериментировала с составом солистов, а Кобекин перенёс на оперную сцену прозу Толстого.</p><h2>Выберите задание</h2><div class="choices"><a class="card" href="#test"><small>10 вопросов</small><strong>Итоговая викторина →</strong></a><a class="card" href="#match"><small>Тренировка · 4 пары</small><strong>Соедините автора и произведение →</strong></a></div><div id="ear"></div>'
  );
}
function match() {
  let ix = mix(rows.map((_, i) => i)).slice(0, 4),
    titles = mix(ix),
    area = $("#pairs");
  area.innerHTML =
    ix
      .map(
        (i) =>
          "<label>" +
          short(i) +
          '<select><option value="">Выберите произведение</option>' +
          titles
            .map((j) => '<option value="' + j + '">' + work(j) + "</option>")
            .join("") +
          "</select></label>",
      )
      .join("") +
    '<button>Проверить пары</button><div aria-live="polite"></div>';
  let btn = area.querySelector("button");
  btn.onclick = () => {
    let els = [...area.querySelectorAll("select")],
      f = area.querySelector("div");
    if (els.some((s) => !s.value)) {
      f.textContent = "Выберите все четыре произведения.";
      return;
    }
    let total = 0;
    els.forEach((s, j) => {
      s.disabled = true;
      let right = Number(s.value) === ix[j];
      s.className = right ? "ok" : "bad";
      if (right) total++;
      else s.after("Ответ — " + work(ix[j]));
    });
    f.textContent = "Верно " + total + " из 4";
    btn.textContent = "Новые пары";
    btn.onclick = () => {
      match();
      area.querySelector("select").focus();
    };
  };
}
function render() {
  document.querySelectorAll("audio").forEach((a) => a.pause());
  let h = location.hash.slice(1) || "home",
    i = rows.findIndex((r) => r[0] === h),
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
                ? back("home", "На главную") + "<h1>Композиторы</h1>" + people()
                : h === "progress"
                  ? back("home", "На главную") +
                    "<h1>Мой прогресс</h1><p>Пройдено самопроверок — " +
                    count() +
                    " из " +
                    rows.length +
                    ". " +
                    (storageAvailable
                      ? "Указан последний результат в этом браузере."
                      : "Сохранение отключено. Баллы доступны до перезагрузки страницы.") +
                    "</p>" +
                    people() +
                    link(
                      "test",
                      "Итоговая викторина · " + (scores.final ?? "–") + "/10",
                    )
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
    quiz(
      "#quiz",
      [10, 11]
        .map((n, j) => {
          let [title, ...options] = r[n].split("|");
          return {
            i,
            title,
            options,
            why: [
              [
                "Фролов выступал как пианист и преподавал игру на фортепиано.",
                "Гибалин и Хлопков учились в классе Фролова.",
              ],
              [
                "Композитор сам превратил роман Войнич в текст оперы.",
                "Оба произведения написаны для оперной сцены.",
              ],
              [
                "Щёлоков начал играть в военном духовом оркестре.",
                "Первый концерт написан в 1928 году, до окончания консерватории.",
              ],
              [
                "Гибалин работал на радио и создавал оперы для радиопередач.",
                "В консерватории Гибалин занимался в классе Фролова.",
              ],
              [
                "В Томске Хлопков учился игре на скрипке.",
                "Хлопков был дирижёром двух оркестров.",
              ],
              [
                "Пузей вырос в заводском посёлке Верхняя Салда.",
                "Опера опирается на фантастический роман Беляева.",
              ],
              [
                "У песни 1962 года два названия. Одно указывает на город, другое ещё и на танец.",
                "За первой сильной долей вальса следуют две слабые.",
              ],
              [
                "Нименский сначала учился у Пузея, затем у Бибергана.",
                "«Русские фанфары» длятся около четырёх минут, «Драматическая фреска» — около шестнадцати.",
              ],
              [
                "В 2009 году Викторова организовала Ансамбль новой музыки Свердловской филармонии.",
                "В партитуре выделены партии четырёх солистов.",
              ],
              [
                "В основе оперы лежит история коня, написанная Толстым.",
                "Кобекин учился как пианист, затем стал изучать композицию в Ленинграде.",
              ],
            ][i][j],
          };
        })
        .concat([
          {
            i,
            title: "Какое из этих сочинений принадлежит автору урока?",
            options: [
              work(i),
              ...mix(
                rows.map((_, j) => work(j)).filter((x) => x !== work(i)),
              ).slice(0, 2),
            ],
            why: r[5],
          },
        ]),
      h,
    );
  }
  if (h === "test") quiz("#quiz", mix(rows.map((_, j) => author(j))), "final");
  if (h === "match") match();
  if (h === "end") {
    let playable = rows
      .map(([id], j) => [j, mix(tracks[id].filter((t) => t.src))[0]])
      .filter((x) => x[1]);
    if (playable.length >= 2) {
      $("#ear").innerHTML =
        '<h2>Угадайте на слух</h2><div id="music" class="box"></div>';
      quiz(
        "#music",
        mix(playable).map(([j, t]) => author(j, t)),
        "music",
      );
    }
  }
  update();
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.onhashchange = render;
render();
