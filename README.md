# AP Physics C: E&M Study Site

A lightweight static study site for AP Physics C: Electricity and Magnetism. Each College Board unit has a problem set that climbs through four difficulty levels, every problem has progressive Socratic hints and a worked solution, and a formula sheet can be opened from any page.

Currently covers Units 8 to 10 (the first trimester):

| Page | Contents |
| --- | --- |
| `unit-8.html` | Electric Charges, Fields, and Gauss's Law (18 problems) |
| `unit-9.html` | Electric Potential (12 problems) |
| `unit-10.html` | Conductors and Capacitors (12 problems) |
| `formulas.html` | Formula sheet for Units 8 to 10, plus a calculus toolkit |

## Deploy with GitHub Pages

1. Create a new, empty GitHub repository.
2. Upload everything in this folder to the root of the repository, including the hidden `.nojekyll` file. (On the GitHub website, use **Add file > Upload files** and drag the folder contents in; or push with git.)
3. In the repository, go to **Settings > Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose the `main` branch and the `/ (root)` folder, and save.
5. After a minute or two the site is live at `https://<your-username>.github.io/<repository-name>/`.

There is no build step. The site is plain HTML, CSS, and JavaScript; `.nojekyll` tells GitHub Pages to serve the files as they are. Math is rendered by [KaTeX](https://katex.org) loaded from the jsDelivr CDN, so the site needs an internet connection to display equations.

To preview locally, open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit `http://localhost:8000`.

## Features

- **Difficulty levels.** Level 1 (warm-up), Level 2 (core skills), Level 3 (exam level), Level 4 (calculus-heavy challenge). Students can filter by level.
- **Socratic hints.** Hints are questions, revealed one at a time with the "Show a hint" button.
- **Self-checking multiple choice.** Clicking an option marks it correct or incorrect.
- **Solved tracking.** The "Solved" checkbox is saved in the student's own browser (localStorage). Nothing is sent anywhere.
- **Formula sheet everywhere.** The "Formula sheet" button (or the F key) opens it in a side panel without leaving the problem.
- **Print-friendly.** Printing a unit page prints the problems without the controls.

## Adding or editing problems

Each problem is a self-contained block in a unit page. Copy an existing one and edit it:

```html
<article class="problem" id="u8-19">
  <div class="problem-head">
    <span class="num">Problem 19</span>
    <span class="title">Short title</span>
    <span class="tag">Topic 8.3</span>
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

Notes:

- The `id` must be unique across the site (the pattern is `u<unit>-<number>`); it is how "Solved" progress is saved.
- Write inline math as `\( ... \)` and display math as `\[ ... \]`. Inside math, write `\lt` and `\gt` instead of `<` and `>`.
- For free-response problems, leave out the `<ol class="choices">` block and list the parts in `<ol class="parts">`.
- Put a problem inside the right `<section class="level-section" data-level="N">` so the level filter works.
- If you change the number of problems in a unit, update the `data-total` value for that unit on `index.html`.

## Adding Units 11 to 13

1. Copy `unit-10.html` to `unit-11.html` and replace the title, topic table, and problems (use ids like `u11-01`).
2. Add a link to the new page in the `<nav class="site-nav">` block of every HTML page.
3. On `index.html`, replace the "coming later" line for the unit with a link and a progress line like the others.
4. Add the unit's formulas to `formulas.html`.

## Files

```
index.html          Home page and unit list
unit-8.html         Unit 8 problems
unit-9.html         Unit 9 problems
unit-10.html        Unit 10 problems
formulas.html       Formula sheet (also shown in the side panel)
404.html            Not-found page
assets/style.css    All styles
assets/site.js      Hints, answer checking, progress, level filter, formula panel
.nojekyll           Tells GitHub Pages to skip Jekyll processing
```

Problems are original and written in the style of AP Classroom progress checks. This is an independent study resource and is not affiliated with or endorsed by College Board.
