/* ============================================================
   Норманс Холл — магазин: корзина, избранное, кабинет, поиск
   ============================================================ */
(function () {
  "use strict";

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var SHOP_ON = false;   // карта блюд временно скрыта — работает только банкетное меню
  var PHONE = "79055846910";
  var MIN_ORDER = 1500;
  var FREE_FROM = 5000;
  var DELIVERY = 300;
  var PROMO = { "НОВЫЙГОД": 10, "NY2027": 10 };
  var BONUS_RATE = 0.05;

  var LS = {
    user: "nh_user",
    cart: "nh_cart",
    favs: "nh_favs",
    orders: "nh_orders"
  };

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  var state = {
    cart: read(LS.cart, []),
    favs: read(LS.favs, []),
    user: read(LS.user, null),
    orders: read(LS.orders, []),
    promo: ""
  };

  function money(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽";
  }
  function num(text) {
    return parseInt(String(text).replace(/[^\d]/g, ""), 10) || 0;
  }

  /* ── тосты ── */
  var toasts = $("#toasts");
  function toast(text) {
    if (!toasts) return;
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = text;
    toasts.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("is-on"); });
    setTimeout(function () {
      el.classList.remove("is-on");
      setTimeout(function () { el.remove(); }, 400);
    }, 2200);
  }

  /* ── меню: разметка блюд ── */
  var ICON_HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.2-4.7-7.2-9.6A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 7.2 3.2C19.2 15.3 12 20 12 20z"/></svg>';
  var ICON_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

  var dishes = [];

  function buildDishes() {
    $$(".dishes li").forEach(function (li, i) {
      var name = $(".d-name", li);
      var price = $(".d-price", li);
      if (!name || !price) return;

      var id = "d" + i;
      var label = name.textContent.trim();
      var p = num(price.textContent);

      li.classList.add("dish");
      li.dataset.id = id;

      var acts = document.createElement("span");
      acts.className = "dish__acts";
      acts.innerHTML =
        '<button class="dish__btn dish__fav" type="button" aria-label="В избранное" data-id="' + id + '">' + ICON_HEART + "</button>" +
        '<button class="dish__btn dish__add" type="button" aria-label="В корзину" data-id="' + id + '">' + ICON_PLUS + "</button>";
      li.appendChild(acts);

      dishes.push({ id: id, name: label, price: p, el: li });
      if (state.favs.indexOf(id) > -1) acts.querySelector(".dish__fav").classList.add("is-on");
    });
  }

  function dishById(id) {
    for (var i = 0; i < dishes.length; i++) if (dishes[i].id === id) return dishes[i];
    return null;
  }

  /* ── поиск и категории ── */
  function initMenuTools() {
    var input = $("#menuSearch");
    var clear = $("#menuClear");
    var chips = $("#menuChips");
    var empty = $("#menuEmpty");
    if (!input || !chips) return;

    $$(".menu-col").forEach(function (col, i) {
      var h4 = col.querySelector("h4");
      if (!h4) return;
      col.dataset.cat = String(i);
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.textContent = h4.textContent.trim();
      chip.addEventListener("click", function () {
        $$(".chip", chips).forEach(function (c) { c.classList.remove("is-on"); });
        chip.classList.add("is-on");
        col.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      chips.appendChild(chip);
    });

    function filter() {
      var q = input.value.toLowerCase().replace(/ё/g, "е").trim();
      var shown = 0;

      $$(".menu-col").forEach(function (col) {
        var visible = 0;
        $$(".dishes li", col).forEach(function (li) {
          var text = li.textContent.toLowerCase().replace(/ё/g, "е");
          var hit = !q || text.indexOf(q) > -1;
          li.classList.toggle("is-hidden", !hit);
          if (hit) visible++;
        });
        col.classList.toggle("is-hidden", visible === 0);
        shown += visible;
      });

      if (empty) empty.hidden = shown > 0;
      if (clear) clear.hidden = !q;
    }

    input.addEventListener("input", filter);
    if (clear) {
      clear.addEventListener("click", function () {
        input.value = "";
        filter();
        input.focus();
      });
    }
  }

  /* ── корзина ── */
  var drawer = $("#cartDrawer");
  var scrim = $("#scrim");
  var cartBody = $("#cartBody");

  function cartTotal() {
    return state.cart.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
  }
  function cartCount() {
    return state.cart.reduce(function (s, it) { return s + it.qty; }, 0);
  }
  function discountValue() {
    var t = cartTotal();
    var pct = state.promo ? (PROMO[state.promo] || 0) : 0;
    return Math.round(t * pct / 100);
  }
  function deliveryValue() {
    var after = cartTotal() - discountValue();
    if (!state.cart.length) return 0;
    return after >= FREE_FROM ? 0 : DELIVERY;
  }

  function saveCart() {
    write(LS.cart, state.cart);
    renderBadges();
    renderCart();
  }

  function renderBadges() {
    var fc = $("#favCount"), cc = $("#cartCount");
    if (fc) {
      fc.textContent = state.favs.length;
      fc.hidden = state.favs.length === 0;
    }
    if (cc) {
      var n = cartCount();
      cc.textContent = n;
      cc.hidden = n === 0;
    }
  }

  function renderCart() {
    if (!cartBody) return;

    if (!state.cart.length) {
      cartBody.innerHTML = '<p class="drawer__empty">Корзина пуста. Добавьте блюда из меню — привезём за 60–90 минут.</p>';
    } else {
      cartBody.innerHTML = state.cart.map(function (it) {
        return '<div class="cline" data-id="' + it.id + '">' +
          '<div class="cline__main"><b>' + it.name + "</b><span>" + money(it.price) + " за порцию</span></div>" +
          '<div class="cline__qty">' +
            '<button type="button" data-act="minus" aria-label="Меньше">−</button>' +
            "<span>" + it.qty + "</span>" +
            '<button type="button" data-act="plus" aria-label="Больше">+</button>' +
          "</div>" +
          '<div class="cline__sum">' + money(it.price * it.qty) + "</div>" +
          '<button class="cline__del" type="button" data-act="del" aria-label="Удалить">×</button>' +
        "</div>";
      }).join("");
    }

    var total = cartTotal();
    var disc = discountValue();
    var del = deliveryValue();

    if ($("#sumItems")) $("#sumItems").textContent = money(total);
    if ($("#sumDiscount")) $("#sumDiscount").textContent = "−" + money(disc);
    if ($("#discRow")) $("#discRow").hidden = disc === 0;
    if ($("#sumDelivery")) $("#sumDelivery").textContent = del === 0 ? "бесплатно" : money(del);
    if ($("#sumTotal")) $("#sumTotal").textContent = money(Math.max(0, total - disc + del));

    var hint = $("#cartHint");
    if (hint) {
      if (!state.cart.length) hint.textContent = "";
      else if (total < MIN_ORDER) hint.textContent = "Минимальный заказ — " + money(MIN_ORDER) + ". Добавьте ещё " + money(MIN_ORDER - total) + ".";
      else if (del > 0) hint.textContent = "До бесплатной доставки — " + money(FREE_FROM - (total - disc)) + ".";
      else hint.textContent = "Доставка бесплатная. Привезём за 60–90 минут.";
    }
  }

  function addToCart(id) {
    var d = dishById(id);
    if (!d) return;
    var line = null;
    for (var i = 0; i < state.cart.length; i++) if (state.cart[i].id === id) line = state.cart[i];
    if (line) line.qty++;
    else state.cart.push({ id: id, name: d.name, price: d.price, qty: 1 });
    saveCart();
    toast("Добавлено: " + d.name.split(",")[0]);
  }

  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add("is-on");
    drawer.setAttribute("aria-hidden", "false");
    if (scrim) { scrim.hidden = false; requestAnimationFrame(function () { scrim.classList.add("is-on"); }); }
    document.body.classList.add("is-locked");
    if (state.user) {
      if ($("#cName")) $("#cName").value = state.user.name || "";
      if ($("#cPhone")) $("#cPhone").value = state.user.phone || "";
    }
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove("is-on");
    drawer.setAttribute("aria-hidden", "true");
    if (scrim) { scrim.classList.remove("is-on"); setTimeout(function () { scrim.hidden = true; }, 350); }
    document.body.classList.remove("is-locked");
  }

  /* ── оформление заказа ── */
  function checkout() {
    if (!state.cart.length) return;
    var total = cartTotal();
    if (total < MIN_ORDER) {
      toast("Минимальный заказ — " + money(MIN_ORDER));
      return;
    }

    var name = ($("#cName") || {}).value || "";
    var phone = ($("#cPhone") || {}).value || "";
    var addr = ($("#cAddr") || {}).value || "";

    var ok = true;
    if (name.trim().length < 2) { $("#cName").classList.add("is-error"); ok = false; } else $("#cName").classList.remove("is-error");
    if (phone.replace(/\D/g, "").length < 11) { $("#cPhone").classList.add("is-error"); ok = false; } else $("#cPhone").classList.remove("is-error");
    if (addr.trim().length < 5) { $("#cAddr").classList.add("is-error"); ok = false; } else $("#cAddr").classList.remove("is-error");
    if (!ok) { toast("Заполните имя, телефон и адрес"); return; }

    var disc = discountValue();
    var del = deliveryValue();
    var sum = total - disc + del;

    var lines = state.cart.map(function (it) {
      return "• " + it.name + " ×" + it.qty + " — " + money(it.price * it.qty);
    }).join("\n");

    var msg = "Заказ с сайта «Норманс Холл»\n" +
      "Имя: " + name.trim() + "\n" +
      "Телефон: " + phone + "\n" +
      "Адрес: " + addr.trim() + "\n\n" +
      lines + "\n\n" +
      "Блюда: " + money(total) + "\n" +
      (disc ? "Скидка: −" + money(disc) + "\n" : "") +
      "Доставка: " + (del ? money(del) : "бесплатно") + "\n" +
      "Итого: " + money(sum);

    var order = {
      id: "З-" + String(Date.now()).slice(-5),
      type: "Доставка",
      date: new Date().toISOString(),
      sum: sum,
      items: state.cart.length
    };
    state.orders.unshift(order);
    write(LS.orders, state.orders);

    if (state.user) {
      state.user.bonus = (state.user.bonus || 0) + Math.round(sum * BONUS_RATE);
      write(LS.user, state.user);
    }

    window.open("https://wa.me/" + PHONE + "?text=" + encodeURIComponent(msg), "_blank");

    state.cart = [];
    state.promo = "";
    if ($("#promoInput")) $("#promoInput").value = "";
    saveCart();
    closeDrawer();
    toast("Заказ " + order.id + " собран — отправьте его в WhatsApp");
    renderAccount();
  }

  /* ── избранное ── */
  function toggleFav(id) {
    var i = state.favs.indexOf(id);
    if (i > -1) state.favs.splice(i, 1);
    else state.favs.push(id);
    write(LS.favs, state.favs);
    renderBadges();
    $$('.dish__fav[data-id="' + id + '"]').forEach(function (b) {
      b.classList.toggle("is-on", state.favs.indexOf(id) > -1);
    });
    $$('.dish[data-id="' + id + '"]').forEach(function (li) {
      li.classList.toggle("is-fav", state.favs.indexOf(id) > -1);
    });
  }

  /* ── личный кабинет ── */
  var modal = $("#accModal");

  function openAccount() {
    if (!modal) return;
    modal.classList.add("is-on");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    renderAccount();
  }
  function closeAccount() {
    if (!modal) return;
    modal.classList.remove("is-on");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
  }

  function renderAccount() {
    var guest = $("#accGuest"), user = $("#accUser");
    if (!guest || !user) return;

    if (!state.user) {
      guest.hidden = false;
      user.hidden = true;
      return;
    }

    guest.hidden = true;
    user.hidden = false;

    $("#accName").textContent = state.user.name || "Гость";
    $("#accPhone").textContent = state.user.phone || "";
    $("#accBonus").textContent = money(state.user.bonus || 0);
    $("#accOrders").textContent = state.orders.length;
    $("#accFavs").textContent = state.favs.length;

    var list = $("#accHistory");
    if (!state.orders.length) {
      list.innerHTML = '<p class="acc-empty">Пока нет заказов. Соберите доставку или забронируйте банкет.</p>';
    } else {
      list.innerHTML = state.orders.slice(0, 6).map(function (o) {
        var d = new Date(o.date);
        var when = isNaN(d.getTime()) ? "" : d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
        return '<div class="acc-row"><span>' + o.type + " · " + when + "</span><b>" +
          (o.id ? o.id + " · " : "") + money(o.sum) + "</b></div>";
      }).join("");
    }
  }

  function login(name, phone) {
    state.user = {
      name: name.trim(),
      phone: phone,
      bonus: state.user ? state.user.bonus || 0 : 0,
      since: new Date().toISOString()
    };
    write(LS.user, state.user);
    renderAccount();
    toast("Здравствуйте, " + state.user.name.split(" ")[0]);
  }

  /* ── бронирования в историю ── */
  function addBooking(data) {
    var order = {
      id: "Б-" + String(Date.now()).slice(-5),
      type: "Банкет · " + data.event,
      date: new Date().toISOString(),
      sum: data.sum || 0,
      items: data.guests
    };
    state.orders.unshift(order);
    write(LS.orders, state.orders);
    renderAccount();
  }
  window.NH = { addBooking: addBooking, toast: toast };

  /* ── инициализация ── */
  function init() {
    if (!SHOP_ON) document.body.classList.add("shop-off");
    buildDishes();
    initMenuTools();
    renderBadges();
    renderCart();
    renderAccount();

    var favBtn = $("#favBtn");
    if (favBtn) favBtn.addEventListener("click", function () {
      if (!state.favs.length) { toast("В избранном пока пусто"); return; }
      var names = state.favs.map(function (id) { var d = dishById(id); return d ? d.name.split(",")[0] : ""; }).filter(Boolean);
      toast("Избранное: " + names.slice(0, 3).join(", ") + (names.length > 3 ? "…" : ""));
    });

    var cartBtn = $("#cartBtn");
    if (cartBtn) cartBtn.addEventListener("click", openDrawer);
    if ($("#cartClose")) $("#cartClose").addEventListener("click", closeDrawer);
    if (scrim) scrim.addEventListener("click", closeDrawer);

    var accBtn = $("#accBtn");
    if (accBtn) accBtn.addEventListener("click", openAccount);
    if ($("#accClose")) $("#accClose").addEventListener("click", closeAccount);

    document.addEventListener("click", function (e) {
      var add = e.target.closest ? e.target.closest(".dish__add") : null;
      if (add) { addToCart(add.dataset.id); return; }
      var fav = e.target.closest ? e.target.closest(".dish__fav") : null;
      if (fav) { toggleFav(fav.dataset.id); return; }

      var act = e.target.closest ? e.target.closest("[data-act]") : null;
      if (act) {
        var row = act.closest(".cline");
        if (!row) return;
        var id = row.dataset.id;
        var line = null;
        for (var i = 0; i < state.cart.length; i++) if (state.cart[i].id === id) line = state.cart[i];
        if (!line) return;
        if (act.dataset.act === "plus") line.qty++;
        if (act.dataset.act === "minus") { line.qty--; if (line.qty < 1) state.cart = state.cart.filter(function (x) { return x !== line; }); }
        if (act.dataset.act === "del") state.cart = state.cart.filter(function (x) { return x !== line; });
        saveCart();
      }
    });

    var promoBtn = $("#promoBtn");
    if (promoBtn) promoBtn.addEventListener("click", function () {
      var code = ($("#promoInput").value || "").toUpperCase().replace(/\s/g, "");
      if (PROMO[code]) {
        state.promo = code;
        renderCart();
        toast("Промокод применён: −" + PROMO[code] + "%");
      } else {
        state.promo = "";
        renderCart();
        toast("Такого промокода нет");
      }
    });

    var checkoutBtn = $("#checkoutBtn");
    if (checkoutBtn) checkoutBtn.addEventListener("click", checkout);

    var loginForm = $("#loginForm");
    if (loginForm) loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = ($("#loginName").value || "").trim();
      var phone = ($("#loginPhone").value || "").trim();
      if (name.length < 2) { toast("Как вас зовут?"); return; }
      if (phone.replace(/\D/g, "").length < 11) { toast("Проверьте телефон"); return; }
      login(name, phone);
    });

    var logoutBtn = $("#logoutBtn");
    if (logoutBtn) logoutBtn.addEventListener("click", function () {
      state.user = null;
      write(LS.user, null);
      renderAccount();
      toast("Вы вышли из кабинета");
    });

    var favOpenBtn = $("#favOpenBtn");
    if (favOpenBtn) favOpenBtn.addEventListener("click", function () {
      if (!state.favs.length) { toast("В избранном пока пусто"); return; }
      closeAccount();
      var first = dishById(state.favs[0]);
      if (first) {
        first.el.scrollIntoView({ behavior: "smooth", block: "center" });
        first.el.style.transition = "background .4s";
        first.el.style.background = "rgba(162,90,60,.12)";
        setTimeout(function () { first.el.style.background = ""; }, 1600);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeDrawer(); closeAccount(); }
    });

    // прелоадер
    var pre = $("#preloader");
    if (pre) {
      setTimeout(function () { pre.classList.add("is-done"); }, 650);
      setTimeout(function () { if (pre.parentNode) pre.parentNode.removeChild(pre); }, 1500);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
