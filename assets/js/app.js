/* ============================================================
   Норманс Холл — интерфейс
   1. шапка и меню
   2. появление блоков
   3. календарь свободных дат
   4. смета и заявка
   ============================================================ */
(function () {
  "use strict";

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var BASE_PRICE = 5500;          // минимальный банкетный стол, ₽ на гостя
  var MONTHS_AHEAD = 4;           // сколько месяцев вперёд открыто бронирование
  var MONTHS = ["январь", "февраль", "март", "апрель", "май", "июнь",
                "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
  var MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня",
                    "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  var WEEKDAYS = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];

  /* ---------- 1. Шапка ---------- */
  var hdr = $("#hdr");
  var burger = $("#burger");
  var nav = $("#nav");
  var hero = $(".hero");

  /* Шапка светлеет только когда тёмный первый экран ушёл вверх,
     иначе на первых пикселях скролла она «прыгает» на светлом фоне поверх тёмного героя */
  function onScroll() {
    var limit = hero ? Math.max(60, hero.offsetHeight - hdr.offsetHeight - 4) : 60;
    hdr.classList.toggle("is-stuck", window.scrollY > limit);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  function closeNav() {
    nav.classList.remove("is-open");
    document.body.classList.remove("nav-open", "is-locked");
    burger.setAttribute("aria-expanded", "false");
  }

  burger.addEventListener("click", function () {
    var open = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
    document.body.classList.toggle("is-locked", open);
    burger.setAttribute("aria-expanded", String(open));
  });

  $$("#nav a").forEach(function (a) { a.addEventListener("click", closeNav); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeNav();
  });

  /* При переходе на десктопную ширину меню-оверлей нужно снять,
     иначе остаётся заблокированный скролл */
  window.addEventListener("resize", function () {
    if (window.innerWidth > 960 && nav.classList.contains("is-open")) closeNav();
  });

  /* ---------- 2. Появление блоков ---------- */
  var targets = [
    [".sec-head", 0],
    [".place__text", 60],
    [".place__aside", 140],
    [".set", 90],
    [".alacarte", 80],
    [".occ__item", 55],
    [".cal", 0],
    [".req", 110],
    [".route__map", 0],
    [".route__side", 120],
    [".delivery__text", 0],
    [".delivery__facts", 100],
    [".foot__inner", 0]
  ];

  var nodes = [];
  targets.forEach(function (pair) {
    $$(pair[0]).forEach(function (el, i) {
      el.classList.add("reveal");
      el.style.setProperty("--d", (pair[1] + i * 55) + "ms");
      nodes.push(el);
    });
  });

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    nodes.forEach(function (n) { io.observe(n); });
  } else {
    nodes.forEach(function (n) { n.classList.add("is-in"); });
  }

  /* ---------- 3. Календарь ---------- */
  var today = new Date();
  today.setHours(0, 0, 0, 0);

  var minMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  var maxMonth = new Date(today.getFullYear(), today.getMonth() + MONTHS_AHEAD - 1, 1);

  var view = new Date(minMonth.getTime());
  var selected = null;
  var eventType = "Свадьба";
  var minGuests = 40;
  var hallType = "Зал 1";
  var hallMax = 40;

  var grid = $("#calGrid");
  var calMonth = $("#calMonth");
  var calPrev = $("#calPrev");
  var calNext = $("#calNext");
  var calHint = $("#calHint");

  function iso(d) {
    return d.getFullYear() + "-" +
      String(d.getMonth() + 1).padStart(2, "0") + "-" +
      String(d.getDate()).padStart(2, "0");
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  /* Занятость: детерминированная, чтобы не «прыгала» при перелистывании.
     В реальном проекте эти данные приходят из календаря заведения. */
  function statusOf(d) {
    var key = iso(d);
    var n = hash(key) % 100;
    var weekend = d.getDay() === 0 || d.getDay() === 6;
    var bookedFrom = weekend ? 52 : 26;
    var fewUntil = bookedFrom + (weekend ? 14 : 16);

    if (key === "2026-12-31" || key === "2026-12-19" || key === "2027-01-09") return "booked";
    if (key === "2026-12-26" || key === "2027-01-03") return "few";

    if (n < bookedFrom) return "booked";
    if (n < fewUntil) return "few";
    return "free";
  }

  function sameMonth(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
  }

  function renderCalendar() {
    grid.innerHTML = "";
    calMonth.textContent = MONTHS[view.getMonth()] + " " + view.getFullYear();

    calPrev.disabled = view <= minMonth;
    calNext.disabled = view >= maxMonth;

    var year = view.getFullYear();
    var month = view.getMonth();
    var first = new Date(year, month, 1);
    var offset = (first.getDay() + 6) % 7;      // неделя с понедельника
    var daysInMonth = new Date(year, month + 1, 0).getDate();

    for (var i = 0; i < offset; i++) {
      var pad = document.createElement("div");
      pad.className = "day is-empty";
      grid.appendChild(pad);
    }

    for (var d = 1; d <= daysInMonth; d++) {
      var date = new Date(year, month, d);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day";
      btn.textContent = String(d);
      btn.dataset.iso = iso(date);
      btn.setAttribute("role", "gridcell");

      var state = statusOf(date);
      btn.dataset.state = state;

      if (date < today) {
        btn.classList.add("is-past");
        btn.disabled = true;
      } else if (state === "booked") {
        btn.classList.add("is-booked");
        btn.disabled = true;
        btn.setAttribute("aria-label", d + " — занято");
        btn.title = "занято";
      } else {
        if (state === "few") {
          btn.classList.add("is-few");
          btn.setAttribute("aria-label", d + " — мало мест, выбрать дату");
          btn.title = "мало мест";
        } else {
          btn.setAttribute("aria-label", d + " — свободно, выбрать дату");
          btn.title = "свободно";
        }
        btn.addEventListener("click", function (ev) {
          selectDate(ev.currentTarget.dataset.iso);
        });
      }

      if (date.getTime() === today.getTime()) btn.classList.add("is-today");
      if (selected && iso(date) === selected.iso) btn.classList.add("is-on");

      grid.appendChild(btn);
    }
  }

  function selectDate(key) {
    var parts = key.split("-");
    var date = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    selected = { iso: key, date: date };

    $$(".day", grid).forEach(function (b) { b.classList.toggle("is-on", b.dataset.iso === key); });

    var label = date.getDate() + " " + MONTHS_GEN[date.getMonth()] + ", " + WEEKDAYS[date.getDay()];
    $("#dateOut").value = label;
    $("#dateOut").classList.remove("has-error");
    $("#dateErr").textContent = "";

    var btn = document.querySelector('.day[data-iso="' + key + '"]');
    var state = btn ? btn.dataset.state : "free";
    calHint.textContent = "Выбрано: " + label + (state === "few" ? " · мало мест" : "");

    updateEstimate();
  }

  calPrev.addEventListener("click", function () {
    view = new Date(view.getFullYear(), view.getMonth() - 1, 1);
    renderCalendar();
  });
  calNext.addEventListener("click", function () {
    view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
    renderCalendar();
  });

  renderCalendar();

  /* ---------- 4. Повод, гости, смета ---------- */
  var chips = $$("#chips .chip");
  var guests = $("#guests");
  var guestHint = $("#guestHint");
  var estimate = $("#estimate");
  var gMinus = $("#gMinus");
  var gPlus = $("#gPlus");

  function money(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽";
  }

  function guestsValue() {
    var v = parseInt(guests.value, 10);
    if (isNaN(v)) v = minGuests;
    var lo = Math.min(minGuests, hallMax);
    return Math.max(lo, Math.min(hallMax, v));
  }

  function updateEstimate() {
    var total = guestsValue() * BASE_PRICE;
    estimate.textContent = "от " + money(total);
  }

  function syncGuestsBounds() {
    var lo = Math.min(minGuests, hallMax);
    guests.min = lo;
    guests.max = hallMax;
    if (parseInt(guests.value, 10) < lo || isNaN(parseInt(guests.value, 10))) guests.value = lo;
    if (parseInt(guests.value, 10) > hallMax) guests.value = hallMax;
    var extra = lo < hallMax ? " · минимум " + lo : "";
    guestHint.textContent = hallType + " — до " + hallMax + " гостей" + extra;
    updateEstimate();
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) {
        c.classList.remove("is-on");
        c.setAttribute("aria-checked", "false");
      });
      chip.classList.add("is-on");
      chip.setAttribute("aria-checked", "true");
      eventType = chip.dataset.event;
      minGuests = parseInt(chip.dataset.min, 10) || 10;
      syncGuestsBounds();
    });
  });

  var hallChips = $$("#halls .chip");
  hallChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      hallChips.forEach(function (c) {
        c.classList.remove("is-on");
        c.setAttribute("aria-checked", "false");
      });
      chip.classList.add("is-on");
      chip.setAttribute("aria-checked", "true");
      hallType = chip.dataset.hall;
      hallMax = parseInt(chip.dataset.max, 10) || 40;
      syncGuestsBounds();
    });
  });

  gMinus.addEventListener("click", function () {
    guests.value = Math.max(Math.min(minGuests, hallMax), guestsValue() - 5);
    updateEstimate();
  });
  gPlus.addEventListener("click", function () {
    guests.value = Math.min(hallMax, guestsValue() + 5);
    updateEstimate();
  });
  guests.addEventListener("input", updateEstimate);
  guests.addEventListener("blur", function () {
    if (guestsValue() < Math.min(minGuests, hallMax)) guests.value = Math.min(minGuests, hallMax);
    if (guestsValue() > hallMax) guests.value = hallMax;
    updateEstimate();
  });

  syncGuestsBounds();

  /* ---------- 5. Телефон ---------- */
  var phone = $("#phone");

  phone.addEventListener("input", function () {
    var digits = phone.value.replace(/\D/g, "").slice(0, 11);
    if (digits && digits[0] === "8") digits = "7" + digits.slice(1);
    if (digits && digits[0] !== "7") digits = "7" + digits.slice(0, 10);

    var out = "";
    if (digits.length) {
      out = "+7";
      if (digits.length > 1) out += " (" + digits.slice(1, 4);
      if (digits.length >= 4) out += ")";
      if (digits.length > 4) out += " " + digits.slice(4, 7);
      if (digits.length > 7) out += "-" + digits.slice(7, 9);
      if (digits.length > 9) out += "-" + digits.slice(9, 11);
    }
    phone.value = out;
  });

  phone.addEventListener("focus", function () {
    if (!phone.value) phone.value = "+7 (";
  });

  phone.addEventListener("blur", function () {
    if (phone.value.replace(/\D/g, "").length <= 1) phone.value = "";
  });

  /* Поле даты только для чтения — по клику ведём к календарю */
  $("#dateOut").addEventListener("click", function () {
    $(".cal").scrollIntoView({ behavior: "smooth", block: "center" });
  });

  /* ---------- 6. Отправка ---------- */
  var form = $("#reqForm");
  var done = $("#done");

  function setError(field, errEl, message) {
    field.closest(".field").classList.add("has-error");
    field.setAttribute("aria-invalid", "true");
    errEl.textContent = message;
  }
  function clearError(field, errEl) {
    field.closest(".field").classList.remove("has-error");
    field.removeAttribute("aria-invalid");
    errEl.textContent = "";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var ok = true;
    var dateOut = $("#dateOut");
    var name = $("#name");
    var agree = $("#agree");

    clearError(dateOut, $("#dateErr"));
    clearError(name, $("#nameErr"));
    clearError(phone, $("#phoneErr"));

    if (!selected) {
      setError(dateOut, $("#dateErr"), "Выберите дату в календаре");
      ok = false;
    }
    if (name.value.trim().length < 2) {
      setError(name, $("#nameErr"), "Как к вам обращаться?");
      ok = false;
    }
    if (phone.value.replace(/\D/g, "").length !== 11) {
      setError(phone, $("#phoneErr"), "Введите номер полностью");
      ok = false;
    }
    if (!agree.checked) {
      ok = false;
      $("#agreeErr").textContent = "Без согласия не сможем принять заявку";
      agree.focus();
    } else {
      $("#agreeErr").textContent = "";
    }

    if (!ok) return;

    var num = "НХ-" + String(Date.now()).slice(-4);
    var label = selected.date.getDate() + " " + MONTHS_GEN[selected.date.getMonth()] + " " + selected.date.getFullYear();

    $("#doneDate").textContent = label;
    $("#doneEvent").textContent = eventType;
    $("#doneHall").textContent = hallType + " · до " + hallMax + " гостей";
    $("#doneGuests").textContent = guestsValue() + " чел.";
    $("#doneNum").textContent = num;
    $("#doneSum").textContent = "от " + money(guestsValue() * BASE_PRICE);

    if (window.NH && typeof NH.addBooking === "function") {
      NH.addBooking({ event: eventType + " · " + hallType, guests: guestsValue(), sum: guestsValue() * BASE_PRICE, date: label });
    }

    /* Заявка уходит в WhatsApp: бэкенд не нужен, сообщение собирается на клиенте */
    var waText =
      "Заявка с сайта «Норманс Холл»\n" +
      "Дата: " + label + "\n" +
      "Повод: " + eventType + "\n" +
      "Зал: " + hallType + " (до " + hallMax + " гостей)\n" +
      "Гостей: " + guestsValue() + "\n" +
      "Ориентир: от " + money(guestsValue() * BASE_PRICE) + "\n" +
      "Имя: " + name.value.trim() + "\n" +
      "Телефон: " + phone.value + "\n" +
      "Заявка № " + num;

    $("#waSend").href = "https://wa.me/79055846910?text=" + encodeURIComponent(waText);

    $(".cal").style.display = "none";
    form.style.display = "none";
    done.classList.add("is-on");
    done.scrollIntoView({ behavior: "smooth", block: "center" });

    try {
      localStorage.setItem("normans_request", JSON.stringify({
        num: num, date: selected.iso, event: eventType,
        guests: guestsValue(), name: name.value.trim(), phone: phone.value
      }));
    } catch (err) { /* приватный режим — просто пропускаем */ }
  });

  /* Вернуться к форме и поправить данные */
  var resetBtn = $("#resetBtn");
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      done.classList.remove("is-on");
      $(".cal").style.display = "";
      form.style.display = "";
      $("#dateErr").textContent = "";
      $("#agreeErr").textContent = "";
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }


  /* ---------- 8. Зона доставки ---------- */
  var VENUE = { lat: 56.078855, lon: 37.592698 };
  var RADIUS = 15;
  var PLACES = [
    { name: "Федоскино", lat: 56.0544, lon: 37.5546 },
    { name: "Марфино", lat: 56.0900, lon: 37.5660 },
    { name: "Катуар", lat: 56.1044, lon: 37.5189 },
    { name: "Некрасовский", lat: 56.0833, lon: 37.5333 },
    { name: "Сухарево", lat: 56.0300, lon: 37.5500 },
    { name: "Луговая", lat: 56.0667, lon: 37.4500 },
    { name: "Лобня", lat: 56.0097, lon: 37.4738 },
    { name: "Икша", lat: 56.1725, lon: 37.4989 },
    { name: "Мытищи", lat: 55.9116, lon: 37.7308 },
    { name: "Долгопрудный", lat: 55.9386, lon: 37.5108 },
    { name: "Пушкино", lat: 56.0106, lon: 37.8473 },
    { name: "Северный", lat: 55.9333, lon: 37.5500 },
    { name: "Яхрома", lat: 56.2833, lon: 37.4833 },
    { name: "Дмитров", lat: 56.3444, lon: 37.5200 },
    { name: "Химки", lat: 55.8970, lon: 37.4290 }
  ];

  function km(a, b) {
    var R = 6371, rad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * rad;
    var dLon = (b.lon - a.lon) * rad;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(a.lat * rad) * Math.cos(b.lat * rad) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(s));
  }

  function fmt(n) {
    return n.toFixed(1).replace(".", ",") + " км";
  }

  var zoneList = $("#zoneList");
  var zoneInput = $("#zoneInput");
  var zoneResult = $("#zoneResult");
  var zoneMap = $("#zoneMap");

  var zoneField = zoneInput ? zoneInput.parentNode : null;
  var activeIdx = -1;

  function closeList() {
    if (!zoneList) return;
    zoneList.hidden = true;
    zoneList.innerHTML = "";
    activeIdx = -1;
    zoneInput.setAttribute("aria-expanded", "false");
  }

  function renderList(query) {
    var q = query.toLowerCase().replace(/ё/g, "е").trim();
    var hits = PLACES.filter(function (p) {
      return !q || p.name.toLowerCase().replace(/ё/g, "е").indexOf(q) > -1;
    }).sort(function (a, b) { return km(VENUE, a) - km(VENUE, b); });

    if (!hits.length) { closeList(); return; }

    zoneList.innerHTML = "";
    hits.slice(0, 6).forEach(function (p) {
      var d = km(VENUE, p);
      var li = document.createElement("li");
      li.setAttribute("role", "option");
      li.dataset.place = p.name;
      if (d > RADIUS) li.className = "is-out";
      li.innerHTML = "<b>" + p.name + "</b><span>" + fmt(d) + "</span>";
      li.addEventListener("mousedown", function (e) {
        e.preventDefault();
        zoneInput.value = p.name;
        closeList();
        checkZone(p.name);
      });
      zoneList.appendChild(li);
    });

    zoneList.hidden = false;
    zoneInput.setAttribute("aria-expanded", "true");
    activeIdx = -1;
  }

  if (zoneInput) {
    zoneInput.addEventListener("input", function () { renderList(zoneInput.value); });
    zoneInput.addEventListener("focus", function () { renderList(zoneInput.value); });

    zoneInput.addEventListener("keydown", function (e) {
      var items = zoneList ? zoneList.querySelectorAll("li") : [];
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (!items.length) { renderList(zoneInput.value); return; }
        e.preventDefault();
        activeIdx += e.key === "ArrowDown" ? 1 : -1;
        if (activeIdx < 0) activeIdx = items.length - 1;
        if (activeIdx >= items.length) activeIdx = 0;
        items.forEach(function (li, i) { li.classList.toggle("is-active", i === activeIdx); });
      } else if (e.key === "Enter" && activeIdx > -1 && items[activeIdx]) {
        e.preventDefault();
        zoneInput.value = items[activeIdx].dataset.place;
        closeList();
        checkZone(zoneInput.value);
      } else if (e.key === "Escape") {
        closeList();
      }
    });

    zoneInput.addEventListener("blur", function () {
      setTimeout(closeList, 120);
    });
  }

  var MAP_S = 1200, MAP_C = 600, MAP_MPP = 42.656;

  function project(lat, lon) {
    var cos = Math.cos(VENUE.lat * Math.PI / 180);
    return [
      MAP_C + (lon - VENUE.lon) * cos * 111320 / MAP_MPP,
      MAP_C - (lat - VENUE.lat) * 110540 / MAP_MPP
    ];
  }

  function buildMap() {
    if (!zoneMap) return;
    var S = MAP_S;
    var out = ['<svg viewBox="0 0 ' + S + " " + S + '" aria-label="Зона доставки 15 километров" role="img">'];

    var r15 = RADIUS * 1000 / MAP_MPP;
    out.push('<circle cx="' + MAP_C + '" cy="' + MAP_C + '" r="' + r15 + '" fill="rgba(162,90,60,.12)" stroke="rgba(162,90,60,.75)" stroke-width="4" stroke-dasharray="10 10"/>');
    [5, 10].forEach(function (r) {
      out.push('<circle cx="' + MAP_C + '" cy="' + MAP_C + '" r="' + (r * 1000 / MAP_MPP) + '" fill="none" stroke="rgba(162,90,60,.22)" stroke-width="2"/>');
    });

    var placed = [[MAP_C + 26, MAP_C - 22, MAP_C + 240, MAP_C + 10]];

    function freeSpot(x, y, w) {
      var low = y > S - 120;
      var cands = low
        ? [[20, -22, "start"], [-20, -22, "end"], [0, -34, "middle"], [20, 8, "start"], [-20, 8, "end"], [0, 44, "middle"]]
        : [[20, 8, "start"], [20, -22, "start"], [-20, 8, "end"], [-20, -22, "end"], [0, -34, "middle"], [0, 44, "middle"]];
      for (var i = 0; i < cands.length; i++) {
        var dx = cands[i][0], dy = cands[i][1], an = cands[i][2];
        var lx = x + dx, ly = y + dy;
        var x0 = an === "start" ? lx : an === "end" ? lx - w : lx - w / 2;
        var r = [x0, ly - 22, x0 + w, ly + 8];
        if (r[0] < 8 || r[2] > S - 8 || r[1] < 10 || r[3] > S - 8) continue;
        var hit = false;
        for (var k = 0; k < placed.length; k++) {
          var q = placed[k];
          if (!(r[2] < q[0] || r[0] > q[2] || r[3] < q[1] || r[1] > q[3])) { hit = true; break; }
        }
        if (!hit) { placed.push(r); return [lx, ly, an]; }
      }
      placed.push([x + 20, y - 22, x + 20 + w, y + 8]);
      return [x + 20, y + 8, "start"];
    }

    PLACES.forEach(function (p) {
      var d = km(VENUE, p);
      if (d > 18.5) return;
      var pt = project(p.lat, p.lon);
      var x = pt[0], y = pt[1];
      var ok = d <= RADIUS;
      out.push('<g class="zone-dot' + (ok ? "" : " is-out") + '" data-place="' + p.name +
        '" tabindex="0" role="button" aria-label="' + p.name + ", " + fmt(d) + '">');
      out.push('<circle class="zone-dot__halo" cx="' + x + '" cy="' + y + '" r="13" fill="#f3ede2" fill-opacity=".85"/>');
      out.push('<circle class="zone-dot__mark" cx="' + x + '" cy="' + y + '" r="' + (ok ? 8 : 7) +
        '" fill="' + (ok ? "#a25a3c" : "none") + '" stroke="#a25a3c" stroke-width="3"/>');
      var spot = freeSpot(x, y, p.name.length * 11);
      out.push('<text x="' + spot[0] + '" y="' + spot[1] + '" text-anchor="' + spot[2] +
        '" font-size="21" fill="#2a241e" stroke="#f3ede2" stroke-width="4.5" paint-order="stroke" stroke-linejoin="round">' + p.name + "</text>");
      out.push("</g>");
    });

    out.push('<circle cx="' + MAP_C + '" cy="' + MAP_C + '" r="22" fill="none" stroke="rgba(20,18,15,.35)" stroke-width="3"/>');
    out.push('<circle cx="' + MAP_C + '" cy="' + MAP_C + '" r="9" fill="#14120f"/>');
    out.push('<text x="' + (MAP_C + 28) + '" y="' + (MAP_C + 8) + '" font-size="24" font-weight="600" fill="#14120f" stroke="#f3ede2" stroke-width="5" paint-order="stroke" stroke-linejoin="round">Норманс Холл</text>');
    out.push("</svg>");
    zoneMap.innerHTML = out.join("");
  }

  buildMap();

  function checkZone(query) {
    var q = (query || "").toLowerCase().replace(/ё/g, "е").trim();
    if (!q) {
      zoneResult.className = "zone__result";
      zoneResult.textContent = "Введите посёлок или улицу.";
      return;
    }

    var found = null;
    for (var i = 0; i < PLACES.length; i++) {
      var n = PLACES[i].name.toLowerCase().replace(/ё/g, "е");
      if (q.indexOf(n) > -1) { found = PLACES[i]; break; }
    }

    if (!found) {
      zoneResult.className = "zone__result is-bad";
      zoneResult.innerHTML = "Такой адрес не нашли. Позвоните: <b>+7 905 584-69-10</b> — уточним по карте.";
      return;
    }

    var marks = zoneMap ? zoneMap.querySelectorAll(".zone-dot") : [];
    Array.prototype.forEach.call(marks, function (g) {
      g.classList.toggle("is-active", g.dataset.place === found.name);
    });

    var d = km(VENUE, found);
    if (d <= RADIUS) {
      zoneResult.className = "zone__result is-ok";
      zoneResult.innerHTML = "Да, везём: <b>" + found.name + "</b> — " + fmt(d) +
        " от ресторана. Доставим за 60–90 минут.";
    } else {
      zoneResult.className = "zone__result is-bad";
      zoneResult.innerHTML = "Адрес не поддерживается: <b>" + found.name + "</b> — " + fmt(d) +
        ", это дальше 15 км. Позвоните, обсудим отдельно.";
    }
  }

  if (zoneMap) {
    zoneMap.addEventListener("click", function (e) {
      var g = e.target.closest ? e.target.closest(".zone-dot") : null;
      if (!g) return;
      zoneInput.value = g.dataset.place;
      checkZone(g.dataset.place);
    });
    zoneMap.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var g = e.target.closest ? e.target.closest(".zone-dot") : null;
      if (!g) return;
      e.preventDefault();
      zoneInput.value = g.dataset.place;
      checkZone(g.dataset.place);
    });
  }

  var zoneForm = $("#zoneForm");
  if (zoneForm) {
    zoneForm.addEventListener("submit", function (e) {
      e.preventDefault();
      checkZone(zoneInput.value);
    });
  }

  /* ---------- 7. Мелочи ---------- */
  var coordsBtn = $("#copyCoords");
  if (coordsBtn) {
    coordsBtn.addEventListener("click", function () {
      var text = "56.078855, 37.592698";
      var restore = coordsBtn.textContent;

      function done(text2) {
        coordsBtn.textContent = text2;
        setTimeout(function () { coordsBtn.textContent = restore; }, 1800);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done("Скопировано"); },
          function () { done("Не удалось"); });
      } else {
        var tmp = document.createElement("textarea");
        tmp.value = text;
        document.body.appendChild(tmp);
        tmp.select();
        try { document.execCommand("copy"); done("Скопировано"); }
        catch (e) { done("Не удалось"); }
        document.body.removeChild(tmp);
      }
    });
  }

  var year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
