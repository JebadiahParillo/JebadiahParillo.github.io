# JebadiahParillo.github.io

Personal site for Jebadiah Parillo, controls automation engineer. Live at **https://JebadiahParillo.github.io**.

Plain HTML, Tailwind (CDN), and vanilla JavaScript. No build step.

## Files

| File | What it is |
|---|---|
| `index.html` | The page layout, colors, and interactions |
| `content.js` | All text: summary, skills, experience, projects, links. Edit this to update the site |
| `games.html`, `games/` | The Games page: one file per game, holding its rules and its drawing |
| `tests/games.test.mjs` | Tests of the game rules. Run `node --test tests/*.test.mjs` (Node 22 or newer) |
| `img/` | Pictures for the featured projects |
| `converters.html`, `converters/` | The converters tab: file and unit conversion |
| `tests/converters/` | Tests of the converters |
| `resume.pdf` | Your résumé (add it yourself; use a copy without street address or phone) |
| `.nojekyll` | Tells GitHub Pages to serve files as-is |

## Update the site

1. Edit `content.js` (or replace `resume.pdf`).
2. Commit and push:
   ```bash
   git add .
   git commit -m "Update content"
   git push
   ```
3. GitHub Pages republishes in about a minute.

## Featured projects

`featured` in `content.js` is a list. Each entry gets a large card at the top of the projects section, in list order, in place of its small tile: a headline, a pitch, four points and pictures from `img/`. Its `project` must match a project's `name`; the repo link, tags, live status and "try it live" button come from that project. Set `sourceLink: false` on an entry to leave out the "source on github" button (closed-source projects). Set `group` on a project to list its tile under that heading, below the others. A tile whose project has a `demo` link shows "try it ↗".

## Project statuses

Each entry in `projects` (in `content.js`) has a `repo` (`owner/name`). The page asks the GitHub API for that repo when it loads and sets the badge:

| Badge | When |
|---|---|
| Released vX | the repo has a GitHub release |
| Active | last push within 30 days |
| In progress | last push 31–90 days ago |
| Paused | no push for over 90 days |
| Archived | the repo is archived |
| *(the project's `status`)* | no public repo with that name |

To bring an idea to life on the site, create a **public** repo with the name in its `repo` field. Private repos read as "no public repo."

## Games

`games.html` has one tab per game, and `games.html#snake` opens one directly. To add a game, copy the shape of `games/snake.js` (rules that never touch the page, plus a `mount` that draws them), load it in `games.html`, add it to `LIST` there, and test its rules in `tests/games.test.mjs`. Best results are kept in the visitor's own browser.

## Converters

Files are converted in the visitor's browser and never uploaded. `converters/formats.js` lists what turns into what, `converters/units.js` holds the units, and `converters/worker.js` runs the converters, which load from CDNs at pinned versions on first use. It needs a web server: opening `converters.html` as a file won't work.

```bash
node --test tests/converters/*.test.mjs                                  # quick
npm install --no-save playwright && node tests/converters/e2e.mjs   # real conversions in a browser
```

## Preview locally

Open `index.html` in a browser, or run:

```bash
python -m http.server 8000
```

then visit http://localhost:8000.
