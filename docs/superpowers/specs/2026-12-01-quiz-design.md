# Quiz: a 5-minute "where are you?" self-check

## Context

The site has one goal: a LinkedIn note (`#note`). Visitors often can't say where they're stuck, so the `Stuck:` line is weak or empty. A short quiz covering SQL, Python, git and stats tells them their weakest topic, points them to the post that fixes it, and fills the `Stuck:` line for them. That means better notes for Mark and a page people can share.

Decided with Mark (2026-12-01):
- Audience: visitors (strangers), not current mentees. No scores stored anywhere but the visitor's own browser session.
- Build: approach A, its own page `quiz.html`. Rejected: B (a section on the long main page; can't be linked on its own) and C (Tally or Google Forms; off-brand, can't fill the note).
- Content: Claude drafts the questions and the VI copy, and Mark reviews them before shipping.

Goals: 12 questions, about 5 minutes, instant feedback per question, per-topic score, one-click hand-off to the note builder, EN/VI.
Non-goals: running real SQL or Python in the browser, accounts, a leaderboard, saved history, a question bank larger than 12.
Anti-goals: anything that reads as a gate ("pass this to apply"). The quiz is a mirror, not an exam.

## Design (the cheapest path that reuses everything)

Questions are **static HTML in `quiz.html`** with `data-i18n` keys, not rendered from JS. This keeps the existing machinery working with no new code:
- The EN/VI toggle swaps them (`setLang` in `assets/site.js`).
- `check-i18n` covers them once it also scans `quiz.html`.
- Sketch boxes draw on load (`drawSketches`).
- Code inside questions (`<pre>`) carries no key, so it is never translated.

Each question is a `<fieldset class="q" data-topic="sql">`. Choices are `<button>`s, the right one marked with `data-correct`. A hidden `<p class="why" data-i18n>` holds a one-line explanation.

`assets/quiz.js` (new, about 60 lines, loaded only on `quiz.html`):
1. On a choice click: lock the question, mark it right or wrong, reveal `.why`.
2. Once all 12 are answered: show the result block, with a score per topic (x/3), the weakest topic named, and that topic's "read next" link.
3. A "put this in my note" button links to `./?stuck=<topic> (<n>/3 on your quiz)#note`, built from the topic's translated label.
4. Send `gtag`/`clarity` event `quiz_done` with `{weakest}` only (no answers, no PII), with the same guard pattern as `recordCopy` in `assets/site.js:270`.

Main page changes:
- `assets/site.js` `initNoteBuilder` (`:231`): if `?stuck=` is present, put it into `form.elements.stuck` (capped at the input's `maxlength` 80) and call `build()`. About 3 lines.
- `index.html` `#note`: one line above the builder: "not sure where you're stuck? take the 5-minute check →" linking `quiz.html`.

Page shell: `quiz.html` copies `index.html`'s `<head>` (consent script, GTM, Clarity, fonts, `style.css`), the header (brand + lang toggle + "add me" pointing to `./#note`) and the footer. It loads `rough.js`, `vi.js`, `site.js` and `quiz.js`.
- Step 0: check that every `init*` in `site.js` skips cleanly when its element is missing, and guard any that don't.

### Draft question topics (Mark edits wording)

| Topic | Q1 | Q2 | Q3 | Read next |
|---|---|---|---|---|
| SQL | WHERE vs HAVING | LEFT JOIN + WHERE on the right table becomes an INNER JOIN | ROW_NUMBER vs RANK on ties | `sql-101-the-roadmap` |
| Python | mutable default argument | `dict[k]` vs `dict.get(k)` | why a virtual env (venv/uv) | `understanding-pip-poetry-and-uv` |
| git | `pull` = fetch + merge | undo an unpushed commit (`reset --soft`) vs a pushed one (`revert`) | a secret already committed: `.gitignore` alone doesn't remove it | Mentorships playbook `github/` |
| stats | mean vs median on skewed salaries | correlation vs causation | what a p-value is (and isn't) | **no handbook post yet**: the result says "ask me about it in your note" |

## Files

- `quiz.html`: new page, 12 questions plus a hidden result block.
- `assets/quiz.js`: new, the click, score and result logic.
- `assets/vi.js`: about 85 new keys, `quiz.*` (page copy, 12 questions, 48 choices where they aren't code, 12 whys, result copy).
- `assets/site.js`: `?stuck=` prefill in `initNoteBuilder`, plus any missing init guards.
- `index.html`: the one link in `#note`, with its VI key.
- `scripts/check-i18n.mjs`: read keys from `index.html` **and** `quiz.html`.
- `sitemap.xml`: add `https://markmentorship.com/quiz.html`.
- `README.md`: a short "Edit the quiz" section (where questions live, `data-correct`, run check-i18n).
- `docs/superpowers/specs/2026-12-01-quiz-design.md`: this design, committed.

## Verification

1. `node scripts/check-i18n.mjs` passes, and so does `node scripts/check-assets.mjs`.
2. `python3 -m http.server 8137`, then `open http://localhost:8137/quiz.html`:
   - Answer all 12. Each one locks and shows its why. The result shows 4 topic scores and the weakest topic.
   - Toggle VI mid-quiz: the questions, choices and result switch, and answered state stays.
   - Click "put this in my note": the page lands on `/#note` with `Stuck:` filled, and the note preview and counter update.
   - Check phone width (375px): no horizontal scroll, and choices are tappable.
3. Playwright smoke check (`uv run --with playwright`): answer all questions programmatically and assert the result and the prefilled note text.
4. Show Mark on port 8137 before committing, then commit and push to main (repo rule), after `git pull --rebase` because the nightly bot commits.

## Left to the builder

The visual styling of a right or wrong answer (violet = right, a muted strike = wrong, matching the site's palette), and whether the result block re-draws sketches (call the existing resize path).

## Changes after review (2026-12-01)

- Questions made harder (interview level), and the page now says 10 minutes.
- Split by track: the visitor picks data analyst, analytics engineer or data engineer (`quiz.html?track=da|ae|de`). Each track gets 4 topics × 3 questions: DA = sql, stats, metrics & dashboards, python; AE = sql, dbt, data modeling, git; DE = sql, python, pipelines & spark, git. The hand-off fills both `Aiming:` and `Stuck:` (`?aiming=&stuck=`).
- The homepage gets a "not sure where you are?" section right after the hero, with a hand-drawn sketch (`drawing/where.js`, `where-m.js`) and one button per track; the hero has a "take the 10-minute quiz" button that scrolls to it.
