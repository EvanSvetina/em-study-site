/* AP Physics C: E&M Study - daily problems.
 *
 * Picks three problems (easy, medium, AP level) for each date from the bank in
 * daily/index.html (<template id="daily-bank">). Everyone sees the same set on
 * the same date, because the date is read in Pacific time and the choice is a
 * fixed function of that date. Each level works through a shuffled order of its
 * whole pool before repeating anything.
 *
 * This file must load before site.js: it puts the chosen problems into the page,
 * and site.js then adds hints, answer checking, and the Solved checkboxes.
 *
 * URL options:
 *   ?date=2026-11-02          show a past date's set
 *   ?date=2026-11-20&preview  show any date, including future ones (for teachers)
 *   ?all                      show the whole bank, grouped by unit and level
 */
(function () {
  'use strict';

  var TIME_ZONE = 'America/Los_Angeles';
  var TIERS = [
    { key: 'easy', label: 'Easy', note: 'about 2 minutes' },
    { key: 'medium', label: 'Medium', note: 'about 5 minutes' },
    { key: 'ap', label: 'AP level', note: 'about 10 minutes' }
  ];
  var ARCHIVE_DAYS = 7;
  var SOLVED_PREFIX = 'apcem:solved:';
  var DAY_MS = 86400000;

  var bank = document.getElementById('daily-bank');
  var mount = document.getElementById('daily-set');
  if (!bank || !mount || !bank.content) return;

  var params = new URLSearchParams(window.location.search);
  var activeUnits = (bank.getAttribute('data-active-units') || '').split(/[\s,]+/).filter(Boolean);
  var allProblems = Array.prototype.slice.call(bank.content.querySelectorAll('article.problem'));

  /* ---------- storage (may be blocked; never let it break the page) ---------- */
  function stored(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }

  /* ---------- dates, always in Pacific time ---------- */
  function todayIso() {
    try {
      var parts = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
      var get = function (type) { for (var i = 0; i < parts.length; i++) if (parts[i].type === type) return parts[i].value; return ''; };
      return get('year') + '-' + get('month') + '-' + get('day');
    } catch (e) {
      var d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
  }
  function dayNumber(iso) { var p = iso.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAY_MS); }
  function isoFromDay(n) { return new Date(n * DAY_MS).toISOString().slice(0, 10); }
  function validIso(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || '') && isoFromDay(dayNumber(s)) === s; }
  function longDate(iso) {
    return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));
  }
  function shortDate(iso) {
    return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));
  }

  /* ---------- deterministic shuffling ---------- */
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function random(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffled(list, seedText) {
    var out = list.slice(), next = random(hash(seedText));
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(next() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  /* ---------- choosing problems ---------- */
  var byId = function (a, b) { return a.getAttribute('data-id').localeCompare(b.getAttribute('data-id'), 'en', { numeric: true }); };
  function poolFor(tier) {
    return allProblems.filter(function (a) {
      return a.getAttribute('data-tier') === tier && activeUnits.indexOf(a.getAttribute('data-unit')) !== -1;
    }).sort(byId);
  }
  var pools = {};
  TIERS.forEach(function (t) { pools[t.key] = poolFor(t.key); });

  // Order of the pool during one pass ("cycle") through it.
  function cycleOrder(tier, cycle) {
    var pool = pools[tier], n = pool.length;
    var order = shuffled(pool, tier + ':' + n + ':' + cycle);
    // Where one pass ends and the next begins, keep a problem from coming back within GAP days:
    // anything in the first GAP slots that was also in the previous pass's last GAP slots moves later.
    var gap = Math.min(5, Math.floor(n / 3));
    if (gap > 0) {
      var tail = shuffled(pool, tier + ':' + n + ':' + (cycle - 1)).slice(n - gap);
      for (var i = 0; i < gap; i++) {
        if (tail.indexOf(order[i]) === -1) continue;
        for (var j = gap; j < n; j++) {
          if (tail.indexOf(order[j]) === -1) { var tmp = order[i]; order[i] = order[j]; order[j] = tmp; break; }
        }
      }
    }
    return order;
  }
  function problemFor(tier, iso) {
    var n = pools[tier].length;
    if (!n) return null;
    var day = dayNumber(iso), cycle = Math.floor(day / n);
    return cycleOrder(tier, cycle)[day - cycle * n];
  }

  /* ---------- building the page ---------- */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function placeProblem(src, id, label) {
    var art = document.importNode(src, true);
    art.id = id;
    var head = art.querySelector('.problem-head');
    if (head && label) head.insertBefore(el('span', 'num', label), head.firstChild);
    return art;
  }
  function solved(iso, tier) { return stored(SOLVED_PREFIX + 'daily-' + iso + '-' + tier) === '1'; }
  function complete(iso) {
    var any = false;
    for (var i = 0; i < TIERS.length; i++) {
      if (!pools[TIERS[i].key].length) continue;
      any = true;
      if (!solved(iso, TIERS[i].key)) return false;
    }
    return any;
  }

  var today = todayIso();
  var preview = params.has('preview');
  var date = params.get('date');
  if (!validIso(date) || (date > today && !preview)) date = today;

  function renderDay() {
    document.getElementById('daily-date').textContent = longDate(date) + (date === today ? ' (today)' : '');
    TIERS.forEach(function (t) {
      var section = el('section', 'daily-tier');
      var h2 = el('h2', null, t.label + ' ');
      h2.appendChild(el('span', 'note', t.note));
      section.appendChild(h2);
      var src = problemFor(t.key, date);
      if (src) section.appendChild(placeProblem(src, 'daily-' + date + '-' + t.key, null));
      else section.appendChild(el('p', 'note', 'No problems at this level for the active units yet.'));
      mount.appendChild(section);
    });
    renderArchive();
  }

  function renderArchive() {
    var box = document.getElementById('daily-archive');
    if (!box) return;
    var list = el('ul', 'daily-archive-list');
    if (date !== today) {
      var li0 = el('li'); var a0 = el('a', null, 'Today'); a0.href = './'; li0.appendChild(a0); list.appendChild(li0);
    }
    var todayNum = dayNumber(today);
    for (var k = 1; k <= ARCHIVE_DAYS; k++) {
      var iso = isoFromDay(todayNum - k);
      var li = el('li');
      if (iso === date) li.appendChild(el('strong', null, shortDate(iso)));
      else { var a = el('a', null, shortDate(iso)); a.href = '?date=' + iso; li.appendChild(a); }
      if (complete(iso)) li.appendChild(el('span', 'note', ' (all solved)'));
      list.appendChild(li);
    }
    box.appendChild(list);
  }

  function streak() {
    var n = 0, day = dayNumber(today);
    if (!complete(today)) day -= 1;           // today still open: count the run that ended yesterday
    while (complete(isoFromDay(day))) { n++; day--; }
    return n;
  }
  function updateStreak() {
    var box = document.getElementById('daily-streak');
    if (!box) return;
    var n = streak();
    if (n > 0) box.textContent = 'Streak: ' + n + (n === 1 ? ' day' : ' days') + ' with all three solved';
    else box.textContent = 'Solve all three to start a streak.';
  }

  function renderAll() {
    document.getElementById('daily-date').textContent = 'Whole problem bank';
    var intro = el('p', 'note');
    intro.textContent = 'Active units: ' + (activeUnits.join(', ') || 'none') + '. Problems from inactive units are listed but never chosen.';
    mount.appendChild(intro);
    var units = [];
    allProblems.forEach(function (a) { var u = a.getAttribute('data-unit'); if (units.indexOf(u) === -1) units.push(u); });
    units.sort(function (a, b) { return a - b; });
    units.forEach(function (u) {
      TIERS.forEach(function (t) {
        var items = allProblems.filter(function (a) { return a.getAttribute('data-unit') === u && a.getAttribute('data-tier') === t.key; }).sort(byId);
        if (!items.length) return;
        var section = el('section', 'daily-tier');
        section.appendChild(el('h2', null, 'Unit ' + u + ', ' + t.label + ' (' + items.length + ')'));
        items.forEach(function (a) { section.appendChild(placeProblem(a, 'bank-' + a.getAttribute('data-id'), a.getAttribute('data-id'))); });
        mount.appendChild(section);
      });
    });
    var meta = document.querySelector('.daily-meta');
    if (meta) meta.hidden = true;
  }

  if (params.has('all')) renderAll();
  else {
    renderDay();
    updateStreak();
    // site.js adds the Solved checkboxes after this file runs; listen for their changes.
    mount.addEventListener('change', function () { setTimeout(updateStreak, 0); });
  }
})();
