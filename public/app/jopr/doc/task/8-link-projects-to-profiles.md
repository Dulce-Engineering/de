---
id: 8
title: Link project entries to profiles
app: JOPR
app_folder: public\app\jopr
type: feature # [feature, bug]
status: todo # [todo, in-progress, review, done]
priority: medium # [low, medium, high]
created: 2026-12-08
test_command: node --test test/jopr/logic/Project.js test/jopr/logic/Profile.js
---

## Description
Add a `profile_id` foreign key to the `projects` IndexedDB store so project entries are scoped to individual profiles (matching `education` and `career`), including schema migration, profile copy/delete/export lifecycle handling, CV generation filtering, and profile UI filtering.

## UI Acceptance Criteria
- [ ] On the single profile page (`public/app/jopr/page/profile/profile.js`), load and display only projects belonging to the selected `profile_id` (falling back to the active profile when no `profile_id` param is present).
- [ ] Adding or editing a project on the single profile page saves it with the page's `profile_id`, and refreshes projects on JSON import and profile edit via `Render_Projects()` / `Update_Projects()`.
- [ ] On the profiles list page (`public/app/jopr/page/profiles.js`), filter each profile card's read-only `project_list` to show only projects belonging to that `profile_id`.
- [ ] When exporting a single profile as JSON (`On_Click_Download_Profile` in `profile.js` and `profiles.js`), include only the associated `projects`, `career`, and `education` records belonging to that profile.
- [ ] In `gen-cv.js`, only display the "Personal Projects" section when `cv.projects?.length > 0` so profiles without projects do not render an empty heading.
- [ ] In `de-project-list/index.js`, fix the delete confirmation alert text to reference `"Project"` instead of `"Contact"`.

## App Logic Acceptance Criteria
- [ ] Update `Project.Save(ctx, form_data)` in `public/app/jopr/lib/Project.js` to be `async`, persist `profile_id` (falling back to `(await ctx.Profile.Select_Active(ctx))?.id` when omitted), and return the saved ID.
- [ ] Add `Project.Select_Active(ctx)` (and/or `Project.Select_By_Profile_Id(ctx, profile_id)`) to `Project.js` to match `Profile.Edu_Select_Active()` and `Profile.Job_Select_Active()`.
- [ ] Update `Profile.Copy(ctx, profile_id)` in `public/app/jopr/lib/Profile.js` to clone all `projects` belonging to `profile_id` with `profile_id = new_profile_id`.
- [ ] Update `Profile.Delete(ctx, id)` in `public/app/jopr/lib/Profile.js` to cascade-delete all associated `projects`, `career`, and `education` records where `profile_id == id`.
- [ ] Update `AI.Generate_CV()` in `public/app/jopr/lib/AI.js` to query `ctx.Project.Select(ctx, where)` using `where = i => i.profile_id == cv.profile.id` instead of selecting all projects.

## Db Acceptance Criteria
- [ ] Increment `DB_SCHEMA.version` from `10` to `11` in `public/app/jopr/db/schema.js`.
- [ ] Add `profile_id: "int"` to `DB_SCHEMA.stores.projects.fields`.
- [ ] Update `Db.On_Upgrade_Needed()` in `public/app/jopr/lib/Db.js` to fall through from `case 9` to `case 10:` and backfill `profile_id` on existing `projects` records (using the active profile's ID, falling back to the first profile's ID) when `profile_id` is `null` or `undefined`.

## Unit Tests
- `Project.Save()` (persists explicit `profile_id`, falls back to active profile, trims fields)
- `Project.Select_Active()` (returns only projects belonging to the active profile)
- `Profile.Copy()` (duplicates associated `projects` with the new `profile_id`)
- `Profile.Delete()` (deletes the profile along with associated `projects`, `career`, and `education` records without affecting other profiles)

## Scope & Target Files
- `public/app/jopr/db/schema.js`
- `public/app/jopr/lib/Db.js`
- `public/app/jopr/lib/Project.js`
- `public/app/jopr/lib/Profile.js`
- `public/app/jopr/lib/AI.js`
- `public/app/jopr/page/gen-cv.js`
- `public/app/jopr/page/profile/profile.js`
- `public/app/jopr/page/profiles.js`
- `public/app/jopr/component/de-project-list/index.js`
- `test/jopr/logic/Project.js`
- `test/jopr/logic/Profile.js`

## Log
- 2026-12-08: created task document from implementation plan, including cascade deletion of associated projects/career/education on profile delete and profile-scoped projects/career/education on profile JSON export.
