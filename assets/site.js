/* AP Physics C: E&M Study - site behavior (no dependencies besides KaTeX) */
(function () {
  'use strict';

  var STORE_PREFIX = 'apcem:solved:';
  var params = new URLSearchParams(window.location.search);
  var isEmbed = params.has('embed');
  var ROOT = (document.body && document.body.getAttribute('data-root')) || '';

  /* ---------- storage helpers (storage can be blocked; never let it break the page) ---------- */
  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
    remove: function (k) { try { window.localStorage.removeItem(k); } catch (e) { /* ignore */ } },
    keys: function () {
      var out = [];
      try {
        for (var i = 0; i < window.localStorage.length; i++) out.push(window.localStorage.key(i));
      } catch (e) { /* ignore */ }
      return out;
    }
  };

  /* ---------- math rendering ---------- */
  function renderMath(root) {
    if (typeof window.renderMathInElement !== 'function') return;
    window.renderMathInElement(root, {
      delimiters: [
        { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false }
      ],
      throwOnError: false
    });
  }

  /* ---------- formula sheet drawer: reachable from every page ---------- */
  function setupFormulaDrawer() {
    if (isEmbed) return;
    var onFormulaPage = document.body.hasAttribute('data-formula-page');
    var drawer = null;
    var fab = null;

    function build() {
      drawer = document.createElement('aside');
      drawer.className = 'formula-drawer';
      drawer.setAttribute('aria-label', 'Formula sheet');
      drawer.hidden = true;
      drawer.innerHTML =
        '<div class="drawer-bar"><strong>Formula sheet</strong>' +
        '<a href="' + ROOT + 'formulas.html" target="_blank" rel="noopener">Open in new tab</a>' +
        '<button type="button" class="drawer-close">Close</button></div>' +
        '<iframe title="Formula sheet" loading="lazy"></iframe>';
      document.body.appendChild(drawer);
      drawer.querySelector('.drawer-close').addEventListener('click', close);
    }

    function open() {
      if (!drawer) build();
      var frame = drawer.querySelector('iframe');
      if (!frame.getAttribute('src')) frame.setAttribute('src', ROOT + 'formulas.html?embed=1');
      drawer.hidden = false;
      document.body.classList.add('drawer-open');
      if (fab) fab.setAttribute('aria-expanded', 'true');
      drawer.querySelector('.drawer-close').focus();
    }

    function close() {
      if (!drawer) return;
      drawer.hidden = true;
      document.body.classList.remove('drawer-open');
      if (fab) { fab.setAttribute('aria-expanded', 'false'); fab.focus(); }
    }

    function toggle() {
      if (drawer && !drawer.hidden) close(); else open();
    }

    if (!onFormulaPage) {
      fab = document.createElement('button');
      fab.type = 'button';
      fab.className = 'formula-fab';
      fab.textContent = 'Formula sheet';
      fab.setAttribute('aria-expanded', 'false');
      fab.title = 'Open the formula sheet (shortcut: F)';
      fab.addEventListener('click', toggle);
      document.body.appendChild(fab);

      // Header link opens the drawer instead of navigating away (normal link without JS).
      var links = document.querySelectorAll('a[data-formula-link]');
      for (var i = 0; i < links.length; i++) {
        links[i].addEventListener('click', function (e) {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return; // allow open-in-new-tab
          e.preventDefault();
          toggle();
        });
      }
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer && !drawer.hidden) { close(); return; }
      var tag = (e.target && e.target.tagName) || '';
      if (onFormulaPage || e.metaKey || e.ctrlKey || e.altKey) return;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggle(); }
    });
  }

  /* ---------- progressive Socratic hints, answers, solved tracking ---------- */
  function setupProblems() {
    var problems = document.querySelectorAll('.problem');
    for (var i = 0; i < problems.length; i++) setupProblem(problems[i]);
    updateProgress();
  }

  function setupProblem(problem) {
    var hints = problem.querySelectorAll('.hint');
    var answer = problem.querySelector('.answer');
    var shown = 0;

    for (var h = 0; h < hints.length; h++) {
      var label = document.createElement('span');
      label.className = 'hint-label';
      label.textContent = 'Hint ' + (h + 1) + ' of ' + hints.length;
      hints[h].insertBefore(label, hints[h].firstChild);
    }
    if (answer) {
      var aLabel = document.createElement('span');
      aLabel.className = 'answer-label';
      aLabel.textContent = 'Answer and solution';
      answer.insertBefore(aLabel, answer.firstChild);
    }

    var controls = document.createElement('div');
    controls.className = 'hint-controls';

    var hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    function setHintLabel() {
      if (shown >= hints.length) {
        hintBtn.textContent = 'All hints shown';
        hintBtn.disabled = true;
      } else {
        hintBtn.textContent = shown === 0 ? 'Show a hint' : 'Next hint (' + (shown + 1) + ' of ' + hints.length + ')';
        hintBtn.disabled = false;
      }
    }
    hintBtn.addEventListener('click', function () {
      if (shown < hints.length) {
        hints[shown].classList.add('shown');
        shown++;
        resetBtn.hidden = false;
      }
      setHintLabel();
    });
    if (hints.length) controls.appendChild(hintBtn);

    var ansBtn = document.createElement('button');
    ansBtn.type = 'button';
    ansBtn.textContent = 'Show answer';
    ansBtn.addEventListener('click', function () {
      var open = answer.classList.toggle('shown');
      ansBtn.textContent = open ? 'Hide answer' : 'Show answer';
      resetBtn.hidden = !open && shown === 0;
    });
    if (answer) controls.appendChild(ansBtn);

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.textContent = 'Hide all';
    resetBtn.hidden = true;
    resetBtn.addEventListener('click', function () {
      for (var k = 0; k < hints.length; k++) hints[k].classList.remove('shown');
      if (answer) answer.classList.remove('shown');
      shown = 0;
      ansBtn.textContent = 'Show answer';
      resetBtn.hidden = true;
      setHintLabel();
    });
    controls.appendChild(resetBtn);

    if (problem.id) {
      var key = STORE_PREFIX + problem.id;
      var solvedLabel = document.createElement('label');
      solvedLabel.className = 'solved';
      var box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = store.get(key) === '1';
      problem.classList.toggle('is-solved', box.checked);
      box.addEventListener('change', function () {
        if (box.checked) store.set(key, '1'); else store.remove(key);
        problem.classList.toggle('is-solved', box.checked);
        updateProgress();
      });
      solvedLabel.appendChild(box);
      solvedLabel.appendChild(document.createTextNode('Solved'));
      controls.appendChild(solvedLabel);
    }

    setHintLabel();
    // Controls go right after the statement/choices, before the hint and answer blocks.
    var anchor = problem.querySelector('.hints') || answer;
    if (anchor) problem.insertBefore(controls, anchor); else problem.appendChild(controls);

    setupChoices(problem);
  }

  /* Clickable multiple-choice options: <ol class="choices" data-answer="C"> */
  function setupChoices(problem) {
    var list = problem.querySelector('ol.choices[data-answer]');
    if (!list) return;
    var correct = list.getAttribute('data-answer').trim().toUpperCase().charCodeAt(0) - 65;
    var items = list.querySelectorAll(':scope > li');
    var feedback = document.createElement('div');
    feedback.className = 'choice-feedback';
    feedback.setAttribute('aria-live', 'polite');
    list.parentNode.insertBefore(feedback, list.nextSibling);

    function choose(idx) {
      for (var j = 0; j < items.length; j++) items[j].classList.remove('correct', 'incorrect');
      var letter = String.fromCharCode(65 + idx);
      if (idx === correct) {
        items[idx].classList.add('correct');
        feedback.className = 'choice-feedback good';
        feedback.textContent = letter + ' is correct. Compare your reasoning with the solution.';
      } else {
        items[idx].classList.add('incorrect');
        feedback.className = 'choice-feedback bad';
        feedback.textContent = letter + ' is not correct. Try a hint, then choose again.';
      }
    }

    for (var i = 0; i < items.length; i++) {
      (function (idx) {
        var li = items[idx];
        li.setAttribute('tabindex', '0');
        li.setAttribute('role', 'button');
        li.addEventListener('click', function (e) {
          if (e.target.closest && e.target.closest('a')) return;
          choose(idx);
        });
        li.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(idx); }
        });
      })(i);
    }
  }

  /* ---------- progress counters ---------- */
  function countSolved(prefix) {
    var n = 0;
    var keys = store.keys();
    for (var i = 0; i < keys.length; i++) {
      if (keys[i] && keys[i].indexOf(STORE_PREFIX + prefix) === 0 && store.get(keys[i]) === '1') n++;
    }
    return n;
  }

  function updateProgress() {
    // Unit page: "Solved 3 of 14"
    var unitProgress = document.querySelector('[data-unit-progress]');
    if (unitProgress) {
      var all = document.querySelectorAll('.problem');
      var solved = document.querySelectorAll('.problem.is-solved');
      unitProgress.textContent = 'Solved ' + solved.length + ' of ' + all.length;
    }
    // Home page: per-unit counts, e.g. <span data-progress-prefix="u8-" data-total="14">
    var homeCounts = document.querySelectorAll('[data-progress-prefix]');
    for (var i = 0; i < homeCounts.length; i++) {
      var el = homeCounts[i];
      var total = el.getAttribute('data-total');
      var n = countSolved(el.getAttribute('data-progress-prefix'));
      el.textContent = 'Solved ' + n + (total ? ' of ' + total : '');
    }
  }

  /* ---------- level filter on unit pages ---------- */
  function setupLevelFilter() {
    var bar = document.querySelector('[data-level-filter]');
    if (!bar) return;
    var buttons = bar.querySelectorAll('button[data-level]');
    var sections = document.querySelectorAll('.level-section');

    function apply(level) {
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute('data-level') === level));
      }
      for (var s = 0; s < sections.length; s++) {
        var match = level === 'all' || sections[s].getAttribute('data-level') === level;
        sections[s].classList.toggle('filtered-out', !match);
      }
    }
    for (var b = 0; b < buttons.length; b++) {
      buttons[b].addEventListener('click', function () { apply(this.getAttribute('data-level')); });
    }
    apply('all');
  }

  /* ---------- init ---------- */
  function init() {
    if (isEmbed) document.documentElement.classList.add('embed');
    renderMath(document.body);
    setupProblems();
    setupLevelFilter();
    setupFormulaDrawer();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
