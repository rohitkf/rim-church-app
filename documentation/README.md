# The app's documentation

Every page, right, email, table and rule of the app, in plain words. The Owner opens it from
Settings › Documentation; the server refuses anybody else (`frontend/api/_documentation.js`).

**This repository is public, so anybody can read these files.** Nothing private goes in: no names,
no addresses, no amounts, no list of weak spots. Pictures are of made-up people.

It is an [Astro Starlight](https://starlight.astro.build) site: Markdown in, plain files out.

| | |
| --- | --- |
| `src/content/docs/` | The pages. Links between them are written `/screens/calendar#a-heading` |
| `notes/<area>.json` | What each table, column and function is for. The database pages are made from these |
| `facts/database.json` | The live structure of the database: no rows, no function's code |
| `public/shots/`, `pictures.json` | Pictures (phone and desktop), and which page has which |
| `scripts/` | See below |

## Commands

From this folder, with Node 22.23 or later, after `npm ci`:

```bash
npm run dev      # look at it while writing
npm run check    # what CI holds it to
npm run build    # the whole site, into dist/
```

`npm run check` fails on: a link or heading that is not there; a flowchart that cannot be drawn;
anything shaped like an email address, a phone number or a secret; a table, column or function with
no explanation; and an address, Settings room, right, notification or server function the code has
and no page names.

## Keeping it true

- **A change to what a page does changes its page here, in the same commit.** So does a new right,
  email, notification, timed job or setting, on the pages under `access/`, `messages/`, `database/`
  and `data/` that list them.
- **After a migration is on production**: run `scripts/facts.sql` there (it only reads), save the
  answer outside the repository, explain what is new in `notes/<area>.json`, then
  `node scripts/facts.mjs <the file>`. A release that adds a table fails `npm run check` until it is.
- **Write for the Owner**: short sentences, the app's own words for things, buttons in bold as they
  are written on the screen. Say what is so now, not how it came to be.

## How it is served

Vercel builds it beside the app (`buildCommand` in `frontend/vercel.json`) into
`dist/documentation`. `scripts/finish.mjs` moves the scripts Starlight writes into its pages out to
files, because the policy it is served under allows none of the first kind. The Docker image does
not include it: that server has no lock.
