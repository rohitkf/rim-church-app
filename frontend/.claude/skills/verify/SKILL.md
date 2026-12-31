---
name: verify
description: Run the real built frontend in Chromium against a stubbed Supabase, to observe a change at its UI surface when there is no .env and no login.
---

# Verify the frontend at runtime

There is no `.env` and no test login, so the app is built against a fake
Supabase host and every request to it is answered in the browser by
Playwright. Real bundle, real router, real React Query, real CSS; only the
backend is fixtures.

1. Build against the fake host (from `frontend/`):
   `VITE_SUPABASE_URL=http://supabase.test VITE_SUPABASE_ANON_KEY=anon-test npx vite build --outDir <scratch>/verify-dist`
2. Serve it: `npx vite preview --outDir <scratch>/verify-dist --port 4411 --strictPort &`
3. Drive with Playwright — see `drive.example.mjs` next to this file:
   - `addInitScript` seeds `localStorage['sb-supabase-auth-token']` with a
     session whose `expires_at` is in the future (the key comes from the
     host's first label: `supabase`).
   - `context.route('http://supabase.test/**')`: `/auth/v1/*` → the user;
     `/realtime/*` → abort; `/rest/v1/<table>` → fixture rows by table;
     requests with `Accept: …pgrst.object…` get one row, or a 406
     `PGRST116` when there is none.
   - The profile fixture needs `onboarded_at` and `welcomed_at` set, or
     ProtectedRoute shows the joining form instead of the page.
4. Screenshot at 412px and 1100px.
5. Before any push that touches more than one page, run the whole-app
   sweep: `S=<scratch> node .claude/skills/verify/sweep.mjs` (preview on
   :4411). It opens every page and Settings room in `App.tsx` at 360px
   against shared fixtures — two services every Sunday, today's already
   over — and exits 1 if any page crashes, logs an error, scrolls
   sideways, or shows "not in the shape the app expects" (an answer it
   could not parse, which leaves part of the page unseen and is not an
   error in the console). `WIDTH=412` to change size. A page added to the
   app goes into its `ROUTES`; a query whose answer is one object (an
   RPC such as `prayer_board`) gets an answer in its `RPC` fixtures,
   rows in `T`.

   It also **looks** at each page (`defects.mjs`) and fails on what a
   screenshot would show: a switch knob off its track, text cut off, out
   of its pill or card, over other text or squeezed to a few letters, a
   round thing drawn as an oval, anything off the side of the screen, a
   broken image. Every `<details>` is opened first. **Up to 1024px it
   runs as a touch screen**, as a phone or tablet is: the rules that size
   things for a finger (`@media (pointer: coarse)`) never apply with a
   mouse, and a knob 6.5px off its track on the Owner's phone passed a
   mouse sweep. `SCHEME=dark`, `TOUCH=0|1`, `ONLY=/,/rota`, `SHOTS=0`.
   `LOOK=glass|expressive|crisp`, `PALETTE=rose`, `SEASON=winter|off` draw it
   in a look, a colour and a season (`looks.css`): a change to a shared
   primitive is swept in each look.
   `VIEW=head` (or `assistant`, `member`, `coordinator` on Media, `church`,
   `pastor`, `overwatch`, `admin`) draws the app as that View-as preview.
   `GRID="head:page.volunteers:all"` adds cells the church has changed in
   Access & Privileges, so a preview can be shown a page its role does not
   open out of the box (a Head on People, to see what a profile narrows to).
   `CLICK="Raise a claim,Who is owed"` presses those buttons first, in turn.
   `CLICK="Export,@Export"`: a name after `@` is pressed in the sheet that is open.
   On every page the sweep also opens the notifications bell, at the top
   and scrolled down, and fails the page if anything but the panel is on
   top where the panel is: a page's own pinned heading raised as high as
   the top strip is drawn across it. `BELL=0` skips that.
   `DOWNLOAD="JPG"` presses the button of that name after the clicks and
   saves the file it hands over into `$S`, to look at what an export
   draws (`CLICK="Actions for this service,Export" DOWNLOAD="JPG"` on
   `/service-planner/n1` is the running order as an image).
   `DRAG="Reorder Conclusion:-330"` holds the grip of that name and drags
   it that many pixels (negative is up), so a list's reordering is tried
   with a pointer and the shot shows where the row landed.
   `TOUR=1` walks the tour instead of the pages, as somebody who has seen
   none of it, pressing Next as a finger would: every step's card has to be
   whole on the screen with its buttons in reach, and a step with more to
   say than fits has to scroll to its end. Set `HEIGHT` to a phone's
   (`WIDTH=360 HEIGHT=640`, `WIDTH=412 HEIGHT=915`). `TOUR=events,owner`
   walks those parts only. A shot of each step that scrolls or fails
   lands in `$S` as `tour_<step>_<size>.png`.
   `PROBE="<expression>"` evaluates it in the page and prints the answer,
   to measure what a check flagged (where a row's words start, say).
   `TYPE="Find somebody=gideon"` types into the box with that label first,
   so a page is measured as it is while something is being looked for.
   `CLICK="Add,type:Name=Grace,Save"` types part way through the presses,
   so a whole job can be done as a person does it.
   `CLICK="@~don’t have it"` presses the open sheet's button whose name
   has those words: a name with a comma in it cannot be written whole.
   `CLICK="in:May we contact you?=No"` presses the button of that name
   inside the question of that name, where a form has several Yes and No
   rows.
   `EMPTY=1` is a church with nothing in it yet: you, your role and the
   settings, and no other rows, to see what each page says with nothing
   to show. `OFFLINE=1` opens the page and then takes the connection
   away, before `CLICK` and `TYPE`, to see what a button says when
   nothing answers it.
   `FONT=android FONT_DIR=<absolute dir of Roboto and Roboto Mono woff2>`
   draws in an Android phone's fonts, which run wider than this
   machine's: a label that fits here can be cut short there. Give
   `FONT_DIR` its own absolute path, not one built from another variable
   in the same prefix.
   Before a change to how anything is drawn, sweep at 360 and 412 dark
   and light, 768, and 1280; something drawn that way on purpose is
   marked where it is drawn with `data-defects-ok="<why>"`.
6. Stop the preview server by PID when done
   (`pkill -f "vite preview"` also matches, and kills, the calling shell).

Gotchas:
- `NODE_PATH` does not reach ESM imports. Import Playwright by absolute path:
  `/opt/node22/lib/node_modules/playwright/index.mjs`, with
  `executablePath: '/opt/pw-browsers/chromium'`.
- Times render in the container's UTC, so a 23:59 Europe/London deadline
  shows as 10:59pm during BST. That is the environment, not the app.
