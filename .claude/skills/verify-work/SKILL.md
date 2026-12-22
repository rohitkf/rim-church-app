---
name: verify-work
description: Use before saying any piece of work is done, fixed, working or live, and whenever asked to "verify", "prove it", "check it properly" or "all done?". Runs the change the way a customer would, tries to break it, and shows the real output instead of a summary of it.
---

# Verify work

The Owner's words, 22 December 2026. They are the rule; the rest of this file is how to follow it here.

> Done? Prove it.
>
> Run the app. Click every button you touched. Test it like a customer. Not like an AI. Show me the output. Not your summary of it. If a test fails, don't delete it. Fix the code. You don't get to grade your own homework. Don't write "should work." Make it work. Try it offline. Try it empty. Try to break it. If the bug was my idea, call it a feature. If you skipped something, say so. Now you're done.

## 1. List what you touched

From the diff, not from memory: `git diff origin/main --stat`, then every button, field, link, message and job in it. That list is the checklist. Each line ends as **proved**, **fixed** or **skipped, because**.

## 2. Run it and click it

- **A screen:** the `verify` skill in `frontend/.claude/skills/verify` builds the real app and drives it in Chromium. Press each button on the list (`CLICK=`), type in each field (`CLICK="type:Name=Grace"`), and open the screenshot and look at it. At a phone's width first, then a desktop's.
- **The database:** call it as the person who will use it, with row rules applied, on production inside a transaction that is rolled back. Then as somebody who must be refused.
- **A workflow, script or edge function:** run the real thing. If what it guards against is rare, stage it (a pretend server that answers the error) and run it before the change and after.
- **After a release:** look at the live site and find the change in what it serves.

Test it like a customer: start where they start, use the names and data they really have, type the way they type. A person whose first name was saved with a title in front of it could not be found by their name, because the tests only used tidy names.

## 3. Try to break it

Every change gets all three. Say why if one truly does not apply.

- **Offline:** `OFFLINE=1`. Does the button say what happened, and is what they typed still there?
- **Empty:** `EMPTY=1`. No rows, no name, nothing typed. Does the page say what to do next, or show a blank?
- **Hostile:** the longest text, spaces only, pressing twice, the wrong person, the wrong order, a date in the past, two people at once.

## 4. When something fails

- Fix the code. Never delete, skip or loosen a test to get past it. A test changes only when what was asked for changed, and the report says so.
- Then run the whole check again, not only the part that failed.
- Something the Owner asked for on purpose is not a bug: call it a feature and leave it. If it costs them something, say what in one line.

## 5. Do not grade your own homework

The judge is something that could have said no: a test seen failing before the fix, a refusal from the database, a picture of the screen, the live site. "I read the code and it looks right" is not evidence. If the result surprises you, believe the result, not the documentation.

Never write "should work", "should now" or "this will fix". Either it was run and it did, or it is on the skipped list.

## 6. The report

1. **The output itself**, pasted: the lines the command printed, the screenshot, the refusal. Cut to the lines that matter, never reworded. Send screenshots so they can be seen.
2. **What broke** while checking, and what was done about it.
3. **Skipped:** everything not tried, and why. "Nothing skipped" only if it is true.

Keep the words around it short and plain. Never paste a password, a token, or somebody's private details: blank them and say so.

## What this does not change

Checking gives no new permission. Nothing is sent to real people, and nothing real is changed or deleted to test it, without the Owner's yes (CLAUDE.md, 1). The gates before a push (AGENTS.md §2) and the previews (§3) still apply as well.
