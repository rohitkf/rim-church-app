---
title: The assistant (Ask)
description: The Ask button on the bar, what it does while the assistant is switched off, and what the assistant can do once it is switched on.
sidebar:
  order: 54
---

**Ask** is a button on the bar at the bottom of every page. It is meant to open an assistant you can type or speak to: "what's left on the media checklist today". The assistant is written, and **it is switched off unless whoever puts the app online switches it on**. While it is off, **Ask** opens a small card that says **Coming soon**, and nothing else happens. It has no address of its own.

:::note[Is it on?]
Press **Ask**. If you see **Coming soon**, it is off. If a panel called **Ops Assistant** opens, it is on. There is no switch for it in Settings, and neither the Owner nor an Admin can turn it on from inside the app. [Switching it on](#switching-it-on) says what it takes.
:::

## Who can open it

Everybody signed in sees the button: the Owner, Admin, Overwatch, Pastor, Team Head, Assisting Head, Team Coordinator, Team Member and Church Member. There is no right for it. Somebody signed out has no bar, and so no button.

On a computer or a tablet it is at the end of the bar. On a phone it is at the foot of the **More** sheet.

## Who can do what

While the assistant is off, nobody can do anything with it but read the card.

When it is on, it acts as the person who is asking and never as itself. Everything it reads or changes goes to the database with that person's own sign-in. So it can do what they could do by hand, and is refused what they would be refused.

This is how that works out before anybody changes a right:

| What | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Open it and ask | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None needed |
| Mark a checklist task done | Yes | Yes | Own only | Own only | Own only | Own only | Own only | Own only | Own only | The task must be given to you |
| Verify a task for a team | Yes | Yes | No | No | Own team | Own team | No | No | No | `day.verify`, and leading the team or being an Admin |
| Record how many came | Yes | Yes | No | No | Own team | Own team | No | No | No | `day.attendance` |
| Delete a piece of equipment | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.items` |
| Delete a task from a checklist | Yes | Yes | No | No | Own team | Own team | No | No | No | None. It goes with the role |
| Post on the message board | Yes | Yes | Yes | No | No | No | No | No | No | `msg.board_post` |

The final sign-off on a task belongs to Admins, the sign-off team, which the app calls Service Flow, and anybody on its rota for that service.

A post made here never names a team. So it needs the right to post for the whole church. Somebody who may post only for their own team, as Team Heads, Assisting Heads and Team Members may out of the box, is refused here and posts on the [Message Board](/screens/messages) itself.

Looking things up follows who may see that team's work. Equipment is shown to whoever may open [Inventory](/screens/inventory).

## What is on it

### While it is off

A shower of paper confetti, and a card:

| What you see | What it does |
|---|---|
| **Coming soon** | The heading |
| "Ask will answer questions about the rota, the checklists and who is on this Sunday. It is built — it just is not switched on here yet." | Says how things stand |
| **Can't wait** | Closes the card. Pressing outside it or Escape does the same |

Nobody is told that you pressed it, and nothing is recorded.

### While it is on

A panel opens at the bottom right, over the page. The page behind can still be used. Pressing **Ask** again closes it.

| What you see | What it does | When it shows |
|---|---|---|
| **Ops Assistant** | The heading | Always |
| The cross (read aloud as **Close assistant**) | Closes the panel. The conversation is still there when you open it again | Always |
| "Ask me things like "what's left on the media checklist today" or "log attendance for worship, 45 expected, 40 actual."" | Examples | Before you have asked anything |
| Your words on the right, its answers on the left | The conversation | Once you have asked |
| **Ask AI to do something…** | The field to type in | Always. Locked while it waits for you to confirm |
| The microphone (**Record voice input**) | Starts recording. It turns red and becomes **Stop recording** | Always. Locked while it waits for you to confirm |
| **Send** | Asks | Works once something is typed |
| **Thinking…** | It is working on the answer | While you wait |
| "This requires confirmation before it runs", what it is about to do, and **Confirm** and **Cancel** | Lets it go ahead, or stops it | Before it deletes anything |

### Speaking to it

Press the microphone, speak, and press it again. The words are put in the field for you to read and correct. They are added after anything already typed, and are not sent until you press **Send**. The phone or browser asks once whether the app may use the microphone.

## What it can do

It has eleven things it can do, and no others. It cannot plan a service, change the rota, see money, or read prayer requests.

| What | What it needs from you | Asks first? |
|---|---|---|
| List the teams | Nothing | No |
| Say who is on a team, and who has which session at a service | The team and the date | No |
| Say what is on a team's checklist for a service, and how far each task has got | The team and the date | No |
| List a team's equipment, with how many and where | The team | No |
| Mark a task on a checklist done | Which task | No |
| Verify a task as Head | Which task | No |
| Give a task its final sign-off | Which task | No |
| Record how many were expected and how many came, for a team at a service | The team, the date and both numbers | No |
| Post on the message board, in your name | The words | No |
| Delete a task from a checklist | Which task | **Yes** |
| Delete a piece of equipment | Which one | **Yes** |

Good to know when asking:

- **Teams.** Part of a team's name is enough. If two teams match, it says which ones and asks for more.
- **Services.** It finds a service by its date. If there are two on one day, it needs to know which.
- **Checklists.** These are the lists in [Team preparation](/screens/team-preparation). The same rules hold as there: a list opens at the team's call time on the day, and is closed once the service has finished. Admins are not held to either.
- **Recording numbers.** One pair of numbers is kept for each team and service. Recording again replaces them. No page of the app shows them. For who came by name, see [Clock In](/screens/clock-in) and [Arrivals](/screens/arrivals).

## How it works

```mermaid
flowchart TD
  A["You type or speak"] --> B["The app sends it with your own sign-in"]
  B --> C["The assistant's server checks who you are"]
  C --> D["Claude, the AI model, reads the conversation"]
  D --> E{"Does it need the database?"}
  E -- "No" --> F["The answer shows in the panel"]
  E -- "To look or change" --> G["The server asks the database as you"]
  G --> D
  E -- "To delete" --> H["It stops and asks you"]
  H -- "Confirm" --> G
  H -- "Cancel" --> D
```

- **It is a separate program.** The rest of the app does not need it. It runs on its own server, and the app only calls it when somebody uses the panel.
- **The answers come from Claude**, a model made by Anthropic. The conversation and whatever was looked up to answer it are sent to Anthropic to be read.
- **It has no memory.** The conversation is held on the open page. The app sends all of it back with each question. The assistant's server keeps none of it.
- **It stops itself.** For one question it goes round at most 8 times. If it has not finished, it says "I wasn't able to finish that in a reasonable number of steps — please try rephrasing."
- **When it wants to delete**, everything it was about to do in that step waits for your answer, not only the deleting. **Cancel** tells it that you said no, and it carries on from there.
- **Speech is turned into words on the assistant's own server**, not by Anthropic. The recording is deleted as soon as the words are out. The first recording after the server is set up is slow, because it fetches what it needs to understand speech.

## Switching it on

This is work for whoever puts the app online. It takes three things:

1. The assistant's server, running somewhere, with its own settings filled in.
2. The app told where that server is, and told that the assistant is on.
3. The app built and put online again. The two settings in the app are read when it is built, so changing them alone does nothing.

| Setting | Where | What it is |
|---|---|---|
| `VITE_AI_ASSISTANT_ENABLED` | The app | `true` switches it on. Anything else, or nothing, is off |
| `VITE_API_BASE_URL` | The app | The address of the assistant's server |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | The server | Which database it talks to |
| `LLM_API_KEY` | The server | The church's key with Anthropic. Anthropic charges for what is used |
| `CORS_ORIGINS_RAW` | The server | The addresses the app is opened from. Any other is refused |
| `ANTHROPIC_MODEL` | The server | Which model answers. It starts as `claude-opus-5` |
| `WHISPER_MODEL_SIZE` | The server | How large a speech model to use. It starts as `base`. A larger one is more exact and slower |

In the example settings that come with the code, it is off. The steps are in [The assistant's server](/build/assistant).

## What it tells people

The assistant sends no notifications and no emails of its own. If it does something that tells people when done by hand, they are told in the same way. A post it makes on the message board is a post by you, and reaches everybody a post by you would reach.

## What is kept, and for how long

| What | How long |
|---|---|
| The conversation | Until the page is reloaded or closed. It is never saved |
| A recording | Until it has been turned into words |
| Something it changed: a task, a number, a post | The same as if you had done it by hand. See [How long things are kept](/data/how-long-things-are-kept) |
| Something it deleted | Gone |

## When something goes wrong

| What you see | Why | What to do |
|---|---|---|
| **Coming soon** | It is switched off | See [Switching it on](#switching-it-on) |
| It says you do not have permission | You could not do that by hand either | Ask whoever looks after your [rights](/access/how-rights-work) |
| **Something went wrong.**, or for an Admin "Assistant request failed" and a number | The server answered with an error | Try again. If it goes on, tell whoever runs the server |
| **Could not reach the server. Check your connection and try again.** | You are offline, or the assistant's server is not running | Try again when you are online. If only **Ask** fails, tell whoever runs the server |
| **Microphone access denied or unavailable.** | The browser may not use the microphone, or there is none | Allow it in the browser's settings, or type |
| **Transcription failed.** | The recording could not be turned into words | Try again, or type |
| "Not signed in.", for an Admin. Others see **Something went wrong.** | Your sign-in has ended | Sign in again |

## Where it lives in the code

- `frontend/src/components/AppShell.tsx`
- `frontend/src/components/ComingSoonDialog.tsx`
- `frontend/src/components/AiAssistantPanel.tsx`
- `frontend/src/lib/assistantApi.ts`
- `backend/app/main.py`
- `backend/app/config.py`
- `backend/app/deps.py`
- `backend/app/agent.py`
- `backend/app/transcribe.py`
- `backend/app/routers/assistant.py`
- `backend/app/tools/schemas.py`
- `backend/app/tools/executors.py`
