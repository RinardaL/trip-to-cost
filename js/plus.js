// ===========================================================
// TripToCost: modern layer
// Trip-card hearts, price badges and compare buttons, the Customize Trip
// panel, personal activities per day, the compare tray and the compare page.
// Needs main.js loaded first (TRIP_CATALOG, DAY_INDEX, CURRENCIES, saved trips).
// ===========================================================
(function () {
  "use strict";
  if (typeof TRIP_CATALOG === "undefined" || typeof CURRENCIES === "undefined") return;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const pageId = () => (typeof currentPageId === "function" ? currentPageId() : "").replace(/\.html$/, "");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const readJSON = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } };
  const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  /* ---------- Money ---------- */
  const code = () => getCurrency();
  function fmt(usd) {
    const { symbol, rate, step } = CURRENCIES[code()];
    const unit = step >= 500 ? 50 : 1;
    return symbol + (Math.round((usd * rate) / unit) * unit).toLocaleString("en-US");
  }
  function parseCost(str) {
    const m = String(str || "").replace(/,/g, "").match(/(\d+)\s*-\s*(\d+)/);
    return m ? [parseInt(m[1], 10), parseInt(m[2], 10)] : null;
  }
  function rangeText(lo, hi) {
    const c = code();
    return CURRENCIES[c].symbol + convertUsd(lo, c).toLocaleString() + "-" + convertUsd(hi, c).toLocaleString();
  }

  /* ---------- Icons (inline, currentColor) ---------- */
  const I = {
    plane: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M21 15.5l-8.5-5V5a1.5 1.5 0 00-3 0v5.5l-8.5 5v1.7l8.5-2.2v3.5l-2 1.4v1.4l3.5-.9 3.5.9v-1.4l-2-1.4V15l8.5 2.2z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" transform="rotate(45 12 12) scale(.82) translate(2.6 2.6)"/></svg>',
    car: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 14l1.6-4.4A2 2 0 017.5 8h9a2 2 0 011.9 1.6L20 14v4h-2.2v-1.5H6.2V18H4v-4zM4 14h16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="7.8" cy="14" r="1" fill="currentColor"/><circle cx="16.2" cy="14" r="1" fill="currentColor"/></svg>',
    heart: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.6 4.8 6.2 4.8c2 0 3.5 1 4.3 2.4.4.7 1.6.7 2 0 .8-1.4 2.3-2.4 4.3-2.4 3.6 0 5.3 3.6 3.8 7-2.1 4.6-9.6 9.2-9.6 9.2z" fill="currentColor"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    sunrise: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 18h18M6.5 18a5.5 5.5 0 0111 0M12 5v3M4.6 9.6l2 2M19.4 9.6l-2 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    sun: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    moon: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="15" cy="7" r="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="17" r="2" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    compare: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M8 4v16M16 4v16M4 8l4-4 4 4M12 16l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  /* ---------- Small toast (not red) ---------- */
  let toastTimer;
  function toast(msg) {
    let t = $(".ttc-toast");
    if (!t) { t = document.createElement("div"); t.className = "ttc-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-on"), 2600);
  }

  /* ===========================================================
     Compare store
     =========================================================== */
  const CMP_KEY = "triptocost_compare";
  const CMP_MAX = 3;
  const getCmp = () => readJSON(CMP_KEY, []).filter((id) => TRIP_CATALOG[id]).slice(0, CMP_MAX);
  function setCmp(list) { writeJSON(CMP_KEY, list.slice(0, CMP_MAX)); syncCompareUI(); }
  function toggleCmp(id) {
    const list = getCmp();
    const i = list.indexOf(id);
    if (i >= 0) { list.splice(i, 1); setCmp(list); return false; }
    if (list.length >= CMP_MAX) { toast("You can compare up to " + CMP_MAX + " trips. Remove one first."); return false; }
    list.push(id); setCmp(list); return true;
  }

  /* ===========================================================
     Navigation: Compare link with a counter
     =========================================================== */
  function enhanceNav() {
    const links = $("#navLinks");
    if (!links || $(".nav-compare-link", links)) return;
    const a = document.createElement("a");
    a.href = "/compare";
    a.className = "nav-compare-link";
    a.innerHTML = 'Compare <span class="nav-compare-count" hidden>0</span>';
    const surprise = $(".mobile-cta", links);
    links.insertBefore(a, surprise || null);
    if (pageId() === "compare") a.classList.add("active");
  }

  /* ===========================================================
     Trip cards: heart, price badge, compare button
     =========================================================== */
  function cardId(card) {
    const href = (card.querySelector(".trip-meta a, a.btn") || {}).getAttribute ? card.querySelector(".trip-meta a, a.btn").getAttribute("href") : "";
    return (href || "").replace(/^\/+/, "").replace(/\.html$/, "").split(/[?#]/)[0];
  }
  function enhanceCard(card) {
    if (card.dataset.plus) return;
    const id = cardId(card);
    const trip = TRIP_CATALOG[id];
    const photo = $(".photo", card);
    if (!id || !trip || !photo) return;
    card.dataset.plus = "1";
    card.dataset.tripId = id;
    const heart = document.createElement("button");
    heart.type = "button";
    heart.className = "card-heart" + (isTripSaved(id) ? " is-saved" : "");
    heart.setAttribute("aria-label", "Save " + trip.place);
    heart.setAttribute("aria-pressed", String(isTripSaved(id)));
    heart.innerHTML = I.heart;
    heart.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      const saved = toggleTripSaved(id);
      heart.classList.toggle("is-saved", saved);
      heart.setAttribute("aria-pressed", String(saved));
      const navHeart = $(".site-header .icon-btn");
      if (navHeart) navHeart.classList.toggle("is-saved", getSavedTrips().length > 0);
      toast(saved ? "Saved to your trips" : "Removed from saved trips");
    });
    const price = document.createElement("span");
    price.className = "card-price";
    price.dataset.cost = trip.cost;
    const range = parseCost(trip.cost);
    price.textContent = range ? rangeText(range[0], range[1]) : trip.cost;
    photo.append(price, heart);
    card.classList.add("has-badge");
    const info = document.createElement("div"); info.className = "card-info";
    const ctitle = document.createElement("div"); ctitle.className = "card-title"; ctitle.textContent = trip.place;
    const sub = document.createElement("p"); sub.className = "card-sub";
        const durTag = Array.from(card.querySelectorAll(".trip-tags .tag")).map((t) => t.textContent.trim()).find((t) => /day|night/i.test(t));
    sub.append(price); if (durTag) sub.append(" / " + durTag.toLowerCase());
    info.append(ctitle, sub); card.append(info);
    const mode = document.createElement("span"); mode.className = "card-mode"; mode.setAttribute("aria-hidden", "true");
    mode.innerHTML = $(".tag-drive", card) ? I.car : I.plane; card.append(mode);
    // compare toggle
    const body = $(".trip-card-body", card);
    if (body) {
      const cmp = document.createElement("button");
      cmp.type = "button";
      cmp.className = "card-compare";
      cmp.setAttribute("aria-label", "Compare " + trip.place); cmp.title = "Compare";
      const on = getCmp().includes(id);
      cmp.classList.toggle("is-on", on);
      cmp.innerHTML = I.compare + "<span>" + (on ? "In comparison" : "Compare") + "</span>";
      cmp.addEventListener("click", (e) => {
        e.preventDefault();
        toggleCmp(id);
      });
      photo.appendChild(cmp);
    }
    // destination label: make sure the place is visible even where the card had none
    if (!$(".photo-label", photo)) {
      const l = document.createElement("span"); l.className = "photo-label"; l.textContent = trip.place; photo.appendChild(l);
    }
  }
  function enhanceAllCards(root) { $$(".trip-card", root).forEach(enhanceCard); }
  function refreshCards() {
    $$(".trip-card[data-plus]").forEach((card) => {
      const id = card.dataset.tripId;
      const price = $(".card-price", card);
      const r = parseCost(TRIP_CATALOG[id].cost);
      if (price && r) price.textContent = rangeText(r[0], r[1]);
      const heart = $(".card-heart", card);
      if (heart) { const s = isTripSaved(id); heart.classList.toggle("is-saved", s); heart.setAttribute("aria-pressed", String(s)); }
      const cmp = $(".card-compare", card);
      if (cmp) { const on = getCmp().includes(id); cmp.classList.toggle("is-on", on); $("span", cmp).textContent = on ? "In comparison" : "Compare"; }
    });
  }

  /* ===========================================================
     Compare tray (bottom bar) and sync
     =========================================================== */
  function ensureTray() {
    let tray = $(".cmp-tray");
    if (tray) return tray;
    tray = document.createElement("div");
    tray.className = "cmp-tray";
    tray.hidden = true;
    tray.innerHTML = '<div class="cmp-tray-inner"><div class="cmp-tray-items" id="cmpItems"></div><div class="cmp-tray-actions"><button type="button" class="cmp-clear" id="cmpClear">Clear</button><a class="cmp-go" id="cmpGo" href="/compare">Compare</a></div></div>';
    document.body.appendChild(tray);
    $("#cmpClear", tray).addEventListener("click", () => setCmp([]));
    return tray;
  }
  function syncCompareUI() {
    const list = getCmp();
    const tray = ensureTray();
    const onComparePage = pageId() === "compare";
    tray.hidden = !list.length || onComparePage;
    $("#cmpItems", tray).innerHTML = list.map((id) => `<span class="cmp-chip"><img src="${esc(TRIP_CATALOG[id].img)}" alt=""><b>${esc((TRIP_CATALOG[id].place || "").split(",")[0])}</b><button type="button" data-rm="${esc(id)}" aria-label="Remove ${esc(TRIP_CATALOG[id].place)}">${I.close}</button></span>`).join("");
    $$("[data-rm]", tray).forEach((b) => b.addEventListener("click", () => setCmp(getCmp().filter((x) => x !== b.dataset.rm))));
    const go = $("#cmpGo", tray);
    go.textContent = list.length > 1 ? "Compare " + list.length + " trips" : "Add one more trip";
    go.classList.toggle("is-disabled", list.length < 2);
    go.href = list.length ? "/compare?ids=" + list.join(",") : "/compare";
    $$(".nav-compare-count").forEach((n) => { n.hidden = !list.length; n.textContent = list.length; });
    refreshCards();
    const pageBtn = $("#cmpBtn");
    if (pageBtn) {
      const on = list.includes(pageId());
      pageBtn.classList.toggle("is-on", on);
      $("span", pageBtn).textContent = on ? "In comparison" : "Compare";
    }
    document.body.classList.toggle("has-cmp-tray", !tray.hidden);
  }

  /* ===========================================================
     Itinerary page: icons, personal activities, Customize Trip
     =========================================================== */
  function initItinerary() {
    const dayList = $("#dayList");
    if (!dayList) return;
    const slug = pageId();
    const trip = TRIP_CATALOG[slug];
    if (!trip) return;
    const days = $$(".day-item", dayList);
    const N = days.length;

    /* time-of-day icons in the timeline */
    $$(".block-time").forEach((bt) => {
      const label = (bt.firstChild && bt.firstChild.nodeType === 3 ? bt.firstChild.textContent : bt.textContent).trim().toLowerCase();
      const key = label.startsWith("morn") ? "sunrise" : label.startsWith("after") ? "sun" : label.startsWith("even") ? "moon" : null;
      if (!key) return;
      bt.classList.add("has-part-icon", "part-" + key);
      const ic = document.createElement("span");
      ic.className = "part-icon"; ic.innerHTML = I[key];
      bt.insertBefore(ic, bt.firstChild);
    });

    /* actions in the meta bar: Customize + Compare */
    const actions = $(".meta-actions");
    let czBtn = null;
    if (actions) {
      czBtn = document.createElement("button");
      czBtn.type = "button"; czBtn.id = "czOpen"; czBtn.className = "pill-btn pill-primary";
      czBtn.innerHTML = I.sliders + "<span>Customize Trip</span>";
      const cmpBtn = document.createElement("button");
      cmpBtn.type = "button"; cmpBtn.id = "cmpBtn"; cmpBtn.className = "pill-btn pill-ghost";
      cmpBtn.innerHTML = I.compare + "<span>Compare</span>";
      cmpBtn.addEventListener("click", () => toggleCmp(slug));
      actions.prepend(cmpBtn);
      actions.prepend(czBtn);
    }

    /* ----- personal activities per day ----- */
    const ACT_KEY = "triptocost_acts_" + slug;
    let acts = readJSON(ACT_KEY, []); // { id, day, part, text, cost }
    const PARTS = [["Morning", "sunrise"], ["Afternoon", "sun"], ["Evening", "moon"]];
    function saveActs() { writeJSON(ACT_KEY, acts); renderActs(); updateCz(); }
    function renderActs() {
      days.forEach((day, di) => {
        const inner = $(".day-body-inner", day);
        if (!inner) return;
        let box = $(".my-acts", inner);
        if (!box) {
          box = document.createElement("div"); box.className = "my-acts";
          inner.appendChild(box);
        }
        const mine = acts.filter((a) => a.day === di + 1);
        box.innerHTML = '<div class="my-acts-head"><h4>My own plans</h4><button type="button" class="my-acts-add">' + I.plus + "<span>Add activity</span></button></div>" +
          (mine.length ? '<ul class="my-acts-list">' + mine.map((a) => `<li data-id="${a.id}"><span class="my-act-part">${I[(PARTS.find((p) => p[0] === a.part) || PARTS[0])[1]]}${esc(a.part)}</span><span class="my-act-text">${esc(a.text)}</span>${a.cost ? `<span class="my-act-cost">${fmt(a.cost)}</span>` : ""}<span class="my-act-btns"><button type="button" data-edit="${a.id}" aria-label="Edit">${I.edit}</button><button type="button" data-del="${a.id}" aria-label="Delete">${I.trash}</button></span></li>`).join("") + "</ul>" : '<p class="my-acts-empty">Add a dinner booking, a museum slot or anything else you plan to do. It stays on this device.</p>');
        $(".my-acts-add", box).addEventListener("click", () => openForm(box, di + 1));
        $$("[data-del]", box).forEach((b) => b.addEventListener("click", () => { acts = acts.filter((a) => String(a.id) !== b.dataset.del); saveActs(); }));
        $$("[data-edit]", box).forEach((b) => b.addEventListener("click", () => { const a = acts.find((x) => String(x.id) === b.dataset.edit); if (a) openForm(box, di + 1, a); }));
      });
    }
    function openForm(box, dayNo, existing) {
      if ($(".my-acts-form", box)) { $(".my-acts-form input[name=text]", box).focus(); return; }
      const f = document.createElement("form");
      f.className = "my-acts-form";
      f.innerHTML = `<select name="part" aria-label="Time of day">${PARTS.map((p) => `<option${existing && existing.part === p[0] ? " selected" : ""}>${p[0]}</option>`).join("")}</select>
        <input name="text" type="text" maxlength="120" placeholder="What are you planning?" aria-label="Activity" required value="${existing ? esc(existing.text) : ""}">
        <input name="cost" type="number" min="0" max="99999" step="1" placeholder="Cost, USD" aria-label="Cost in US dollars" value="${existing && existing.cost ? existing.cost : ""}">
        <button type="submit" class="pill-btn pill-primary">Save</button><button type="button" class="pill-btn pill-ghost" data-cancel>Cancel</button>`;
      box.appendChild(f);
      $("input[name=text]", f).focus();
      $("[data-cancel]", f).addEventListener("click", () => f.remove());
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        const d = new FormData(f);
        const text = String(d.get("text") || "").trim();
        if (!text) return;
        const item = { id: existing ? existing.id : Date.now(), day: dayNo, part: String(d.get("part")), text, cost: Math.max(0, parseFloat(d.get("cost")) || 0) };
        acts = existing ? acts.map((a) => (a.id === existing.id ? item : a)) : acts.concat(item);
        saveActs();
      });
    }

    /* ----- Customize Trip panel ----- */
    const range = parseCost(trip.cost) || [500, 800];
    const mid = (range[0] + range[1]) / 2;
    const isDrive = /road|drive|national park/i.test(trip.tag || "") || document.querySelector(".tag-drive, .route-table, .drive-table") != null;
    const SHARE = isDrive ? { lodging: 0.32, food: 0.2, transport: 0.28, activities: 0.15, other: 0.05 } : { lodging: 0.4, food: 0.26, transport: 0.12, activities: 0.17, other: 0.05 };
    const FIXED = 0.15;
    const baseFor = (n) => mid * (FIXED + (1 - FIXED) * n / N);
    const defaults = { days: N, travellers: 2, style: 1, hotel: null, acts: 1, transport: isDrive ? 2 : 0, };
    const TR = [
      { k: "Public transport", m: 0.8 },
      { k: "Taxi & rideshare", m: 1.6 },
      { k: "Hire car", m: 2.1 },
    ];
    const STY = [["Budget", 0.8], ["Comfort", 1], ["Premium", 1.4]];
    const ACTS = [["Free sights only", 0.35], ["Standard", 1], ["Everything", 1.5]];
    const SKEY = "triptocost_custom_" + slug;
    let saved = readJSON(SKEY, null);
    let state = Object.assign({}, defaults, saved || {});

    function hotelDefault(days) { const nights = Math.max(1, days - 1); return (baseFor(days) * SHARE.lodging * 2) / nights; }
    function model(s) {
      const base = baseFor(s.days);
      const nights = Math.max(1, s.days - 1);
      const rooms = Math.max(1, Math.ceil(s.travellers / 2));
      const hotel = s.hotel == null ? hotelDefault(s.days) : s.hotel;
      const lodging = rooms * hotel * nights;
      const food = s.travellers * base * SHARE.food * STY[s.style][1];
      const transport = s.travellers * base * SHARE.transport * (TR[s.transport].m / (isDrive ? TR[2].m : TR[0].m));
      const activities = s.travellers * base * SHARE.activities * ACTS[s.acts][1];
      const other = s.travellers * base * SHARE.other;
      const own = acts.filter((a) => a.day <= s.days).reduce((t, a) => t + (a.cost || 0), 0);
      const total = lodging + food + transport + activities + other + own;
      return { lodging, food, transport, activities, other, own, total, perPerson: total / s.travellers, perDay: total / s.days / s.travellers, base2: base };
    }

    const overlay = document.createElement("div");
    overlay.className = "cz-overlay"; overlay.hidden = true;
    const panel = document.createElement("aside");
    panel.className = "cz-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true"); panel.setAttribute("aria-label", "Customize trip"); panel.hidden = true;
    panel.innerHTML = `
      <div class="cz-head"><div><p class="cz-eyebrow">Customize trip</p><h2>${esc((trip.place || "").split(",")[0])}</h2></div><button type="button" class="cz-x" aria-label="Close">${I.close}</button></div>
      <div class="cz-body">
        <div class="cz-total"><span class="cz-total-label">Estimated total</span><strong id="czTotal">-</strong><span class="cz-total-sub" id="czSub"></span><span class="cz-delta" id="czDelta"></span></div>
        <div class="cz-field"><label for="czDays">Days <b id="czDaysOut"></b></label><input type="range" id="czDays" min="1" max="${N}" step="1"></div>
        <div class="cz-field"><label for="czTrav">Travellers <b id="czTravOut"></b></label><input type="range" id="czTrav" min="1" max="8" step="1"></div>
        <div class="cz-field"><label>Budget style</label><div class="cz-seg" id="czStyle">${STY.map((s, i) => `<button type="button" data-v="${i}">${s[0]}</button>`).join("")}</div></div>
        <div class="cz-field"><label for="czHotel">Hotel, per room per night <b id="czHotelOut"></b></label><input type="range" id="czHotel" min="1" max="1" step="1"></div>
        <div class="cz-field"><label>Activities</label><div class="cz-seg" id="czActs">${ACTS.map((s, i) => `<button type="button" data-v="${i}">${s[0]}</button>`).join("")}</div></div>
        <div class="cz-field"><label>Transport</label><div class="cz-seg" id="czTr">${TR.map((s, i) => `<button type="button" data-v="${i}">${s.k}</button>`).join("")}</div></div>
        <div class="cz-field"><label for="czCur">Currency</label><select id="czCur">${Object.keys(CURRENCIES).map((c) => `<option value="${c}">${c} ${CURRENCIES[c].symbol}</option>`).join("")}</select></div>
        <div class="cz-break" id="czBreak"></div>
        <p class="cz-note">Estimates are based on the itinerary price for two people sharing a room, flights excluded. Your own activities from the day plans are added on top.</p>
      </div>
      <div class="cz-foot"><button type="button" class="pill-btn pill-ghost" id="czCancel">Cancel</button><button type="button" class="pill-btn pill-ghost" id="czReset">Reset</button><button type="button" class="pill-btn pill-primary" id="czSave">Save changes</button></div>`;
    document.body.append(overlay, panel);

    let working = Object.assign({}, state);
    const hotelRangeFor = (days) => { const d = hotelDefault(days); return [Math.max(20, Math.round(d * 0.4 / 5) * 5), Math.round(d * 2.6 / 5) * 5]; };
    function syncInputs() {
      $("#czDays", panel).value = working.days;
      $("#czTrav", panel).value = working.travellers;
      const [lo, hi] = hotelRangeFor(working.days);
      const h = $("#czHotel", panel);
      h.min = lo; h.max = hi; h.step = 5;
      h.value = Math.min(hi, Math.max(lo, Math.round((working.hotel == null ? hotelDefault(working.days) : working.hotel) / 5) * 5));
      $$("#czStyle button", panel).forEach((b) => b.classList.toggle("is-on", +b.dataset.v === working.style));
      $$("#czActs button", panel).forEach((b) => b.classList.toggle("is-on", +b.dataset.v === working.acts));
      $$("#czTr button", panel).forEach((b) => b.classList.toggle("is-on", +b.dataset.v === working.transport));
      $("#czCur", panel).value = code();
    }
    function updateCz() {
      if (!panel) return;
      const m = model(working);
      const orig = model(Object.assign({}, defaults));
      $("#czTotal", panel).textContent = fmt(m.total);
      $("#czSub", panel).textContent = fmt(m.perPerson) + " per person, " + fmt(m.perDay) + " per person a day";
      const diff = m.total - orig.total;
      const d = $("#czDelta", panel);
      d.textContent = Math.abs(diff) < 1 ? "Matches the standard plan for 2 travellers" : (diff > 0 ? "+" : "-") + fmt(Math.abs(diff)) + " vs the standard plan for 2";
      d.className = "cz-delta" + (Math.abs(diff) < 1 ? "" : diff > 0 ? " up" : " down");
      $("#czDaysOut", panel).textContent = working.days + (working.days === 1 ? " day" : " days");
      $("#czTravOut", panel).textContent = working.travellers + (working.travellers === 1 ? " person" : " people");
      $("#czHotelOut", panel).textContent = fmt(working.hotel == null ? hotelDefault(working.days) : working.hotel);
      const rows = [["Hotels", m.lodging], ["Food & drink", m.food], ["Transport", m.transport], ["Activities", m.activities], ["Other costs", m.other]];
      if (m.own) rows.push(["My own plans", m.own]);
      $("#czBreak", panel).innerHTML = rows.map((r) => `<div class="cz-row"><span>${r[0]}</span><b>${fmt(r[1])}</b><i style="width:${Math.max(3, Math.round((r[1] / m.total) * 100))}%"></i></div>`).join("");
      renderChip();
    }
    function renderChip() {
      const bar = $(".itinerary-meta-bar");
      if (!bar) return;
      let item = $("#czChip", bar);
      if (!saved) { if (item) item.remove(); return; }
      const m = model(saved);
      if (!item) {
        item = document.createElement("div"); item.className = "meta-item"; item.id = "czChip";
        item.innerHTML = '<span class="label">Your estimate</span><span class="value"></span>';
        const actionsEl = $(".meta-actions", bar);
        bar.insertBefore(item, actionsEl);
      }
      $(".value", item).textContent = fmt(m.total) + " · " + saved.travellers + (saved.travellers === 1 ? " traveller" : " travellers");
    }
    function openPanel() {
      working = Object.assign({}, state);
      syncInputs(); updateCz();
      overlay.hidden = false; panel.hidden = false;
      requestAnimationFrame(() => { overlay.classList.add("is-on"); panel.classList.add("is-on"); });
      document.body.classList.add("cz-open");
      $(".cz-x", panel).focus();
    }
    function closePanel() {
      overlay.classList.remove("is-on"); panel.classList.remove("is-on");
      document.body.classList.remove("cz-open");
      setTimeout(() => { overlay.hidden = true; panel.hidden = true; }, 260);
      if (czBtn) czBtn.focus();
    }
    if (czBtn) czBtn.addEventListener("click", openPanel);
    overlay.addEventListener("click", closePanel);
    $(".cz-x", panel).addEventListener("click", closePanel);
    $("#czCancel", panel).addEventListener("click", closePanel);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) closePanel(); });
    $("#czDays", panel).addEventListener("input", (e) => { working.days = +e.target.value; if (working.hotel != null) { const [lo, hi] = hotelRangeFor(working.days); working.hotel = Math.min(hi, Math.max(lo, working.hotel)); } syncInputs(); updateCz(); });
    $("#czTrav", panel).addEventListener("input", (e) => { working.travellers = +e.target.value; updateCz(); });
    $("#czHotel", panel).addEventListener("input", (e) => { working.hotel = +e.target.value; updateCz(); });
    [["#czStyle", "style"], ["#czActs", "acts"], ["#czTr", "transport"]].forEach(([sel, key]) => {
      $(sel, panel).addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; working[key] = +b.dataset.v; syncInputs(); updateCz(); });
    });
    $("#czCur", panel).addEventListener("change", (e) => {
      const v = e.target.value;
      const li = $$("#currencySelect li").find((x) => (x.dataset.value || x.getAttribute("data-value") || x.textContent.trim().split(/\s/)[0]) === v);
      if (li) li.click();
      else { try { localStorage.setItem(CURRENCY_KEY, v); } catch (er) {} window.dispatchEvent(new Event("currencychange")); }
      updateCz();
    });
    $("#czReset", panel).addEventListener("click", () => { working = Object.assign({}, defaults); syncInputs(); updateCz(); });
    $("#czSave", panel).addEventListener("click", () => {
      state = Object.assign({}, working); saved = Object.assign({}, state);
      writeJSON(SKEY, saved);
      /* keep the page's day picker in step with the chosen length */
      const dayBtn = $(`.duration-btn[data-days="${saved.days}"]`);
      if (dayBtn && !dayBtn.classList.contains("active")) dayBtn.click();
      renderChip(); closePanel(); toast("Your changes are saved on this device");
    });
    window.addEventListener("currencychange", () => { updateCz(); renderActs(); });

    renderActs();
    renderChip();
    syncInputs();
  }

  /* ===========================================================
     Compare page
     =========================================================== */
  function initComparePage() {
    const root = $("#compareRoot");
    if (!root) return;
    const urlIds = (new URLSearchParams(location.search).get("ids") || "").split(",").filter((id) => TRIP_CATALOG[id]);
    if (urlIds.length) writeJSON(CMP_KEY, urlIds.slice(0, CMP_MAX));
    const days = {};
    (typeof DAY_INDEX !== "undefined" ? DAY_INDEX : []).forEach((d) => { (days[d.page] = days[d.page] || []).push(d); });
    const shortSeason = (s) => {
      s = String(s || "Year-round");
      if (s.length <= 40) return s;
      const cut = s.split(/\s*[(;]\s*/)[0];
      return cut.length > 60 ? cut.slice(0, 57).replace(/\s+\S*$/, "") + "…" : cut;
    };
    const sel = $("#compareAdd");
    const all = Object.entries(TRIP_CATALOG).sort((a, b) => a[1].place.localeCompare(b[1].place));
    function render() {
      const ids = getCmp();
      sel.innerHTML = '<option value="">Add a trip to compare…</option>' + all.filter(([id]) => !ids.includes(id)).map(([id, t]) => `<option value="${esc(id)}">${esc(t.place)} (${esc(t.duration)})</option>`).join("");
      sel.disabled = ids.length >= CMP_MAX;
      if (!ids.length) { root.innerHTML = '<div class="cmp-empty"><h2>Pick 2 or 3 trips to compare</h2><p>Use the Compare buttons on trip cards, or add a destination above.</p><a class="btn btn-primary" href="/browse">Browse trips</a></div>'; return; }
      const trips = ids.map((id) => Object.assign({ id }, TRIP_CATALOG[id], { range: parseCost(TRIP_CATALOG[id].cost) || [0, 0], n: parseInt(TRIP_CATALOG[id].duration, 10) || 1 }));
      const perDay = trips.map((t) => (t.range[0] + t.range[1]) / 2 / t.n);
      const lowest = Math.min.apply(null, perDay);
      const maxMid = Math.max.apply(null, trips.map((t) => (t.range[0] + t.range[1]) / 2));
      const cols = `grid-template-columns: 150px repeat(${trips.length}, minmax(0, 1fr))`;
      const row = (label, cells, cls) => `<div class="cmp-row ${cls || ""}" style="${cols}"><div class="cmp-label">${label}</div>${cells.map((c) => `<div class="cmp-cell">${c}</div>`).join("")}</div>`;
      root.innerHTML =
        `<div class="cmp-table">` +
        `<div class="cmp-row cmp-head" style="${cols}"><div class="cmp-label"></div>${trips.map((t) => `<div class="cmp-cell"><a class="cmp-photo" href="/${esc(t.id)}"><img src="${esc(t.img)}" alt="${esc(t.alt)}"></a><h3><a href="/${esc(t.id)}">${esc(t.place)}</a></h3><button type="button" class="cmp-remove" data-rm="${esc(t.id)}">Remove</button></div>`).join("")}</div>` +
        row("Total cost", trips.map((t) => `<b class="cmp-big">${rangeText(t.range[0], t.range[1])}</b><span class="cmp-bar"><i style="width:${Math.round(((t.range[0] + t.range[1]) / 2 / maxMid) * 100)}%"></i></span>`)) +
        row("Per day", trips.map((t, i) => `<b>${fmt(perDay[i])}</b>${perDay[i] === lowest && trips.length > 1 ? '<span class="cmp-best">Cheapest per day</span>' : ""}`)) +
        row("Duration", trips.map((t) => esc(t.duration))) +
        row("Country", trips.map((t) => esc(t.country || ""))) +
        row("Type", trips.map((t) => esc(t.tag || ""))) +
        row("Best season", trips.map((t) => esc(shortSeason(t.season)))) +
        row("Activities", trips.map((t) => `<ul class="cmp-list">${(days[t.id] || []).slice(0, 8).map((d) => `<li><b>Day ${d.day}</b> ${esc(d.title)}</li>`).join("")}</ul>`), "cmp-acts") +
        row("", trips.map((t) => `<a class="btn btn-primary btn-sm" href="/${esc(t.id)}">View itinerary</a>`)) +
        `</div>`;
      $$("[data-rm]", root).forEach((b) => b.addEventListener("click", () => { setCmp(getCmp().filter((x) => x !== b.dataset.rm)); history.replaceState(null, "", "/compare" + (getCmp().length ? "?ids=" + getCmp().join(",") : "")); render(); }));
    }
    sel.addEventListener("change", () => { if (!sel.value) return; const l = getCmp(); if (l.length < CMP_MAX) { l.push(sel.value); setCmp(l); history.replaceState(null, "", "/compare?ids=" + l.join(",")); } render(); });
    window.addEventListener("currencychange", render);
    render();
  }

  /* ===========================================================
     Find My Trip button + hero search
     =========================================================== */
  function enhanceHero() {
    const btn = $(".hero .search-bar .btn-primary");
    if (btn && !btn.dataset.plus) {
      btn.dataset.plus = "1";
      btn.innerHTML = I.search + "<span>Find My Trip</span>";
      btn.setAttribute("aria-label", "Find My Trip");
    }
  }

  /* ---------- Itinerary cover: photo continues behind the facts bar ---------- */
  function syncCover() {
    const hero = $(".itinerary-hero"), bar = $(".itinerary-meta-bar");
    if (!hero || !bar) return;
    const set = () => hero.style.setProperty("--bar-h", bar.offsetHeight + "px");
    set();
    if (window.ResizeObserver) new ResizeObserver(set).observe(bar);
    window.addEventListener("resize", set);
  }

  /* ---------- Trip length: short text + info tooltip ---------- */
  function enhanceDuration() {
    const label = $(".duration-picker-label");
    if (!label || label.dataset.plus) return;
    const foot = $(".duration-cost-foot");
    if (!foot && !document.querySelector(".duration-cost")) { return false; }
    label.dataset.plus = "1";
    const long = (foot && foot.dataset.long) || (foot && foot.textContent.trim()) ||
      "Estimates per person, based on this trip's budget range: lodging, meals, local transport and activities, excluding international flights. The lower figure is the cheapest way to do it, the higher one a more comfortable version. Real costs vary with season and spending habits.";
    label.textContent = "Choose your trip length";
    if (foot) { foot.dataset.long = long; foot.textContent = "Per person, flights not included."; }
    const wrap = document.createElement("span");
    wrap.className = "info-tip";
    wrap.innerHTML = '<button type="button" class="info-tip-btn" aria-label="How these prices are estimated" aria-expanded="false" aria-describedby="durTip">i</button><span class="info-tip-pop" role="tooltip" id="durTip"></span>';
    $(".info-tip-pop", wrap).textContent = long;
    label.insertAdjacentElement("afterend", wrap);
    const btn = $(".info-tip-btn", wrap);
    btn.addEventListener("click", (e) => { e.stopPropagation(); const o = wrap.classList.toggle("is-open"); btn.setAttribute("aria-expanded", String(o)); });
    document.addEventListener("click", (e) => { if (!wrap.contains(e.target)) { wrap.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); } });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { wrap.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); btn.blur(); } });
  }

  /* ---------- Boot ---------- */
  function boot() {
    enhanceNav();
    if (enhanceDuration() === false) window.addEventListener("load", enhanceDuration);
    syncCover();
    enhanceHero();
    enhanceAllCards();
    ensureTray();
    syncCompareUI();
    initItinerary();
    initComparePage();
    const mo = new MutationObserver((muts) => {
      let added = false;
      muts.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1 && (n.matches(".trip-card") || n.querySelector(".trip-card"))) added = true; }));
      if (added) enhanceAllCards();
    });
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("currencychange", () => { refreshCards(); });
    window.addEventListener("storage", () => { refreshCards(); syncCompareUI(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
