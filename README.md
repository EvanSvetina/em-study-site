# AP Physics C: E&M Study Site

A lightweight static study site for AP Physics C: Electricity and Magnetism, with daily problems and two main sections:

- **Daily problems**: three new problems every day (easy, medium, AP level), drawn from a bank that covers Units 8 to 11.
- **Lessons**: one page per College Board topic (8.1 to 11.8), plus a "Start here" page on integrals. Every lesson begins by deciding whether a problem needs a simple formula, Gauss's law, or an integral, then works examples one numbered step at a time.
- **Practice**: problem sets for Units 8 to 11 in four difficulty levels, with progressive Socratic hints and full solutions.

A formula sheet can be opened from any page.

## Deploy with GitHub Pages

1. Create a new, empty GitHub repository.
2. Upload everything in this folder to the root of the repository, including the hidden `.nojekyll` file and the `lessons/`, `practice/`, and `assets/` folders. (On the GitHub website, use **Add file > Upload files** and drag the folder contents in; or push with git.)
3. In the repository, go to **Settings > Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose the `main` branch and the `/ (root)` folder, and save.
5. After a minute or two the site is live at `https://<your-username>.github.io/<repository-name>/`.

There is no build step. The site is plain HTML, CSS, and JavaScript; `.nojekyll` tells GitHub Pages to serve the files as they are. Math is rendered by [KaTeX](https://katex.org) from the jsDelivr CDN, so the site needs an internet connection to display equations.

To preview locally, run `python3 -m http.server` in this folder and visit `http://localhost:8000`, or open `index.html` directly in a browser.

## Files

```
index.html               Home page
daily/index.html         Daily problems page; also holds the daily problem bank
assets/daily.js          Picks each day's problems from the bank
formulas.html            Formula sheet (also shown in the side panel on every page)
404.html                 Not-found page
lessons/index.html       Lessons hub
lessons/integrals.html   Start here: when and how to use integrals
lessons/topic-8-1.html   One lesson per topic, 8.1 through 11.8
  ...
lessons/topic-11-8.html
practice/index.html      Practice hub with progress
practice/unit-8.html     Unit 8 problems (18)
practice/unit-9.html     Unit 9 problems (12)
practice/unit-10.html    Unit 10 problems (12)
practice/unit-11.html    Unit 11 problems (26)
unit-8.html, unit-9.html, unit-10.html
                         Redirects from the old addresses to practice/. Safe to delete
                         if you never shared links to the old pages.
assets/style.css         All styles
assets/site.js           Hints, answer checking, progress, level filter, formula panel
.nojekyll                Tells GitHub Pages to skip Jekyll processing
```

## Features

- **Lessons**: each has a "Formula or integral? Decide first" table, key equations (results you must be able to derive are marked), worked examples in numbered steps, common mistakes, self-check questions, and links to matching practice problems.
- **Difficulty levels** in practice: Level 1 (warm-up), Level 2 (core skills), Level 3 (exam level), Level 4 (calculus-heavy challenge). Students can filter by level.
- **Socratic hints**, revealed one at a time with the "Show a hint" button.
- **Self-checking multiple choice**: clicking an option marks it correct or incorrect.
- **Solved tracking**, saved in the student's own browser (localStorage). Nothing is sent anywhere.
- **Formula sheet everywhere**: the "Formula sheet" button (or the F key) opens it in a side panel.
- **Cross-links**: each practice problem's topic tag opens the lesson for that topic.
- **Print-friendly**: printing a page leaves out the controls.

## Daily problems

### How the daily set is chosen

- The bank is the `<template id="daily-bank">` block near the bottom of `daily/index.html`. Each `<article>` in it is one problem, tagged with its unit, topic, and level (`easy`, `medium`, or `ap`).
- Each day the page shows one problem from each level. The choice depends only on the date in **Pacific time**, so every student sees the same set, and it changes at midnight Pacific. Nothing needs to be run or deployed each day.
- Each level works through a shuffled order of its whole pool before repeating, and a problem never comes back within 5 days of its last appearance. With 30 problems per level, a set repeats roughly monthly; adding problems makes the cycle longer.
- "Solved" checkmarks on the daily page are saved per date, so a problem that comes around again starts unsolved. A streak counts consecutive days with all three solved. Both are stored only in the student's browser.
- The page also links the previous 7 days' sets.

### Teacher tools

- `daily/?date=2026-11-02` shows a past day's set.
- `daily/?date=2026-12-01&preview` shows any date, including future ones.
- `daily/?all` lists the whole bank, grouped by unit and level, with each problem's id.

### Adding daily problems

Copy any `<article>` in the bank and edit it. The format matches the practice problems, with three differences:

```html
<article class="problem" data-id="d11-e01" data-unit="11" data-topic="11.2" data-tier="easy">
  <div class="problem-head"><span class="title">Short title</span><span class="tag"><a href="../lessons/topic-11-2.html">Topic 11.2</a></span><span class="tag">Multiple choice</span></div>
  ... statement, choices, hints, answer exactly as in practice problems ...
</article>
```

- No `id` attribute and no `<span class="num">`: the page adds those.
- `data-id` must be unique: `d<unit>-<e|m|a><number>`, for example `d11-m04`.
- `data-tier` is `easy`, `medium`, or `ap`. `data-unit` and `data-topic` tag the problem.

### Turning on Units 12 and 13

Problems from a unit are only used when the unit is listed in `data-active-units` on the bank template:

```html
<template id="daily-bank" data-active-units="8 9 10 11 12">
```

Unit 11 is already on. You can write Unit 12 problems ahead of time and switch them on when the class reaches that unit. Older units stay in the rotation as review. Note that adding problems or turning on a unit reshuffles the upcoming order (and can change the current day's set), so it is best to make those changes in the evening or on a weekend.

## Adding or editing practice problems

Each problem is a self-contained block in a `practice/unit-N.html` page. Copy an existing one and edit it:

```html
<article class="problem" id="u8-19">
  <div class="problem-head">
    <span class="num">Problem 19</span>
    <span class="title">Short title</span>
    <span class="tag"><a href="../lessons/topic-8-3.html">Topic 8.3</a></span>
    <span class="tag">Multiple choice</span>
  </div>
  <p>Problem statement with inline math like \(E = kq/r^2\).</p>
  <ol class="choices" data-answer="C">   <!-- letter of the correct option -->
    <li>First option</li>
    <li>Second option</li>
    <li>Third option (correct)</li>
    <li>Fourth option</li>
  </ol>
  <div class="hints">
    <div class="hint"><p>First guiding question.</p></div>
    <div class="hint"><p>Second, more specific question.</p></div>
  </div>
  <div class="answer">
    <p><strong>C.</strong> Worked solution.</p>
  </div>
</article>
```

- The `id` must be unique across the site (pattern `u<unit>-<number>`); it is how "Solved" progress is saved.
- Write inline math as `\( ... \)` and display math as `\[ ... \]`. Inside math, write `\lt` and `\gt` instead of `<` and `>`.
- For free-response problems, leave out `<ol class="choices">` and list the parts in `<ol class="parts">`.
- Put each problem inside the right `<section class="level-section" data-level="N">` so the level filter works.
- If you change the number of problems in a unit, update `data-total` for that unit on `index.html` and `practice/index.html`.

## Adding or editing lessons

Copy an existing lesson (for example `lessons/topic-8-4.html`) and keep its section order: big idea, "Formula or integral? Decide first," key equations, worked examples (`<div class="example">` with an `<ol class="steps">`), common mistakes, check yourself (`<details class="check">`), practice links, and the previous/next links at the bottom. Pages inside `lessons/` and `practice/` must keep `<body data-root="../">` so the formula panel finds `formulas.html`.

## Adding Units 12 and 13

1. Add `practice/unit-12.html` (copy `practice/unit-11.html`, use ids like `u12-01`) and lesson pages `lessons/topic-12-1.html` and so on.
2. Add the unit to `lessons/index.html`, `practice/index.html`, and `index.html` (replace the "coming later" line).
3. Update the last lesson's "Next" link, and add the unit's formulas to `formulas.html`.

Unit 11 pages follow the College Board course and exam description (CED): the eight topic titles match it, and each lesson opens with a "College Board framework" box naming its learning objectives and essential knowledge.

## Circuit diagrams

Diagrams are inline SVG drawn in `currentColor`, so they work in light and dark mode. The Unit 11 circuit diagrams were made with `tools/circuit_svg.py`, which draws the CED's schematic symbols (battery, bulb, switch, capacitor, resistor, ammeter, voltmeter) and simple graphs. To make a new one:

```python
import sys; sys.path.insert(0, 'tools')
from circuit_svg import Fig
f = Fig(300, 180, "Battery and resistor in series.")   # width, height, description for screen readers
f.bat((70, 150), (70, 30), "12 V", side="left")         # + terminal toward the second point
f.R((70, 30), (260, 30), "R = 4.0 Ω", side="up")
f.wire((260, 30), (260, 150), (70, 150))
print(f.figure())                                       # paste the output into the page
```

Leave about 45 px of margin on any side that carries labels, or they get cut off.

The script is not used by the site itself; GitHub Pages ignores it.

Problems and lessons are original and written in the style of AP Classroom progress checks. This is an independent study resource and is not affiliated with or endorsed by College Board.
