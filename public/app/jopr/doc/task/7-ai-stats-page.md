---
id: 7
title: New AI usage statistics page
app: JOPR
app_folder: public\app\jopr
type: feature # [feature, bug]
status: done # [todo, in-progress, review, done]
priority: low # [low, medium, high]
created: 2026-11-26
test_command: node --test test/jopr/logic/AI.js
---

## Description
We are now collecting AI usage statistics in an attempt to get a handle on typical AI usage requirements for normal operation so that we know how much to charge.

## UI Acceptance Criteria
- [x] created new page based on public\app\jopr\page\template.html called ai-stats.html
- [x] page displays list of filters options for start date, end date, and check boxes to display total tokens, execution time, and response size statistics
- [x] the main statistics section shows a list of unique usage tags
- [x] for each usage tag, in a single left aligned cell, display bar charts for the selected filter options
- [x] charts should immediately adjust if new filter options are selected
- [x] no links from other pages are required as this will be a private page

## App Logic Acceptance Criteria
- [x] AI class (public\app\jopr\lib\AI.js) has additional method (Select_Stat) to get a single cummulative result for the parameters start date, end date, tag, and value type (total tokens, execution time, response size)

## Db Acceptance Criteria
no changes to schema or db classes anticioated.

## Unit Tests
- AI.Select_Stat()

## Scope & Target Files
- `public/app/jopr/lib/AI.js`
- `test/jopr/logic/AI.js`
- `public/app/jopr/page/ai-stats.html`
- `public/app/jopr/page/ai-stats.js`

## Log
2026-11-26: created
2026-11-26: completed AI.Select_Stat, unit tests in test/jopr/logic/AI.js, and ai-stats.html / ai-stats.js page
