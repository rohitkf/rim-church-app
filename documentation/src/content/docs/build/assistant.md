---
title: The assistant's server
description: The separate program behind Ask, with every tool it has, its limits, how it signs in and how it is switched on.
sidebar:
  order: 5
---

The assistant is a separate program in the folder `backend/`. It takes what somebody typed or said, asks an AI model what to do about it, looks things up or changes them in the database as that person, and sends back an answer. Nothing else in the app depends on it.

This page is about that program. What a person sees when they press **Ask** is on [The assistant (Ask)](/screens/assistant).

## Is it switched on?

It is off unless whoever puts the app online switches it on. Two settings are read when the app is built. The first switches it on, and the second says where the server is:

| Setting | Must be |
|---|---|
| `VITE_AI_ASSISTANT_ENABLED` | `true`. Anything else, or nothing, is off |
| `VITE_API_BASE_URL` | The address of the running server. Left out, it is `http://localhost:8000`, which works only on a developer's own computer |

In every example file that comes with the code it is off. The program is built and tested with the rest of the app, but the release described in [Deploying](/build/deploying) does not put it online: neither Vercel nor Supabase runs it. It needs a server of its own.

While it is off, **Ask** opens a card that says **Coming soon**, and nothing is sent anywhere.

## What it is made of

| Piece | What it does |
|---|---|
| FastAPI | Receives the requests. It is a library for writing such servers in Python |
| Claude, a model made by Anthropic | Reads the conversation and decides what to say, or which tool to use |
| The Supabase library | Reads and changes the database, as the person asking |
| faster-whisper | Turns speech into words, on this server itself |

```mermaid
sequenceDiagram
  participant P as "The panel"
  participant S as "The assistant's server"
  participant A as "Supabase"
  participant C as "Claude"
  P->>S: "The question, the talk so far, and the person's token"
  S->>A: "Whose token is this?"
  A-->>S: "This person's"
  S->>C: "The talk, and the list of tools"
  C-->>S: "Use this tool"
  S->>A: "Look it up, as this person"
  A-->>S: "What they may see"
  S->>C: "What was found"
  C-->>S: "The answer in words"
  S-->>P: "The answer, and the talk so far"
```

## The addresses it answers

| Address | What it takes | What it gives back |
|---|---|---|
| `GET /health` | Nothing. No sign-in needed | `status: ok` |
| `POST /assistant/chat` | `text`, what was asked, and `history`, the conversation so far | `reply`, `history`, `pending_actions` |
| `POST /assistant/confirm` | `approved`, yes or no, with `pending_actions` and `history` | The same three |
| `POST /assistant/transcribe` | A recording | The words in it |

`pending_actions` is empty unless something is waiting for a yes. An empty recording is refused with "Empty audio upload" (400).

## How it signs in

It has no account and no standing of its own.

1. The panel sends the person's own token with every request. A **token** is the signed pass they got when they signed in to the app.
2. The server asks Supabase whose it is. A bad or old one gives "Invalid or expired token", and something that is not a token gives "Missing bearer token" (both 401). A request with nothing at all in that place is refused as incomplete (422).
3. Every read and every change goes to the database with the public key and that token.

So the database treats it exactly as it treats the person. The same row rules decide, a blocked account is refused in the same way, and the assistant holds no list of rights that could fall out of step. If the database says no, the assistant is told to say plainly that the person does not have permission, and not to try again.

The key that goes past the row rules, `SUPABASE_SERVICE_ROLE_KEY`, is not used by any tool, and the server runs without it.

## Every tool it has

A **tool** is one thing the model may ask the server to do. There are 11. The model can do nothing that is not on this list.

### Looking things up

| Tool | What it needs | What it gives |
|---|---|---|
| `list_departments` | Nothing | Every team the person can see |
| `get_team_for_service` | Team, date, and the kind of service if there are several that day | The people on the team, and who is on which session |
| `get_checklist_status` | The same | Each task on the team's checklist, and how far it has got |
| `get_inventory` | Team | The team's equipment |

### Changing things

| Tool | What it needs | What it does | Who the database lets |
|---|---|---|---|
| `mark_checklist_item_complete` | A task | Marks it done | The person it is given to, or an Admin, while it is still to do |
| `verify_checklist_item_head` | A task | The team's check, once the task is marked done | Whoever may check for that team |
| `verify_checklist_item_coordinator` | A task | The last sign-off, once the team has checked it | Whoever gives the final sign-off |
| `log_attendance` | Team, date, how many were expected and how many came | Writes both numbers down. There is one record for each team and service, so doing it again puts the first one right | Whoever may record attendance |
| `post_message` | The words | Posts them on the message board as the person, for the whole church. 1 to 4,000 letters | Whoever may post there for everybody |

### Deleting, after a yes

| Tool | What it does |
|---|---|
| `delete_checklist_item` | Deletes a task from a checklist |
| `delete_inventory_item` | Deletes a piece of equipment |

These two never run by themselves. The server stops, says **This requires confirmation before it runs:** with what it is about to do, and ends with **Confirm or cancel?** Everything else the model asked for in the same step waits as well.

The database also holds a checklist to its times: except for an Admin, tasks can be marked and checked only from the team's call time until the service has finished. A task can be deleted by an Admin or the team's Head, and a piece of equipment by whoever may change that team's inventory.

The rights behind each action, for each kind of person, are in the table on [The assistant (Ask)](/screens/assistant#who-can-do-what).

### How it finds the right thing

- **A team** is found by part of its name. If two match, it asks which one is meant.
- **A service** is found by its date. If there are two that day, it asks for the kind of service. `get_team_for_service` still gives the people on the team, with no sessions.
- **A task or an item** must be looked up first, so that the tool is given that one and no other.
- A refusal or a thing that cannot be found goes back to the model as an answer in words. It does not stop the conversation.

It can reach these tables and no others: `departments`, `department_members`, `profiles`, `services`, `service_sessions`, `service_session_assignees`, `guests`, `checklists`, `checklist_items`, `attendance`, `messages` and `inventory_items`.

## Its limits

| Limit | How much |
|---|---|
| Rounds of asking the model for one question | 8. After that it says "I wasn't able to finish that in a reasonable number of steps — please try rephrasing." |
| Length of one answer from the model | 4,096 tokens. A token is a piece of a word |
| What it remembers | Nothing. The open page holds the conversation and sends it all with each question |
| Where it may be called from | Only the web addresses in `CORS_ORIGINS_RAW` |
| Speech | One recording at a time, turned into words on the server's processor |

## The confirmation, step by step

```mermaid
flowchart TD
  A["The model asks for one or more tools"] --> B{"Is one of them a delete?"}
  B -- "No" --> C["All are run"]
  C --> D["What was found goes back to the model"]
  B -- "Yes" --> E["Nothing is run, and the panel shows the question"]
  E -- "Confirm" --> C
  E -- "Cancel" --> F["The model is told the person said no"]
  F --> D
  D --> G["It answers, or asks for more"]
```

## Speech

The panel records, and sends the recording to `/assistant/transcribe`. The server writes it to a temporary file, turns it into words and deletes the file, also when something goes wrong. The words go into the panel. The recording is not sent to Anthropic.

The part that understands speech is fetched from Hugging Face, a public library of models, the first time it is needed. That first time is slow.

## Settings

| Setting | Needed | What it is | If left out |
|---|---|---|---|
| `SUPABASE_URL` | Yes | The database's address | The server does not start |
| `SUPABASE_ANON_KEY` | Yes | The public key | The server does not start |
| `LLM_API_KEY` | To answer | The key with Anthropic, which charges for use | Questions fail |
| `ANTHROPIC_MODEL` | No | Which model answers | `claude-opus-5` |
| `WHISPER_MODEL_SIZE` | No | How large a speech model to use. A larger one is more exact and slower | `base` |
| `CORS_ORIGINS_RAW` | When online | The app's addresses, with commas between | `http://localhost:5173`, a developer's own computer. In Docker, `http://localhost:8080` |
| `UVICORN_WORKERS` | No | How many copies run side by side in Docker | 2 |
| `SUPABASE_SERVICE_ROLE_KEY` | No | Not used by the tools | Nothing changes |

## Running it

On a developer's computer, from `backend/`, with Python 3.11:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```

In Docker, `docker compose up` from the top folder starts the app on port 8080 and the assistant on port 8000. The container runs as a user without special powers, and asks itself every 30 seconds whether it is well.

To put it online for the church:

1. Run the server somewhere with a secure web address.
2. Give it the settings above, with the app's real address in `CORS_ORIGINS_RAW`.
3. Set `VITE_AI_ASSISTANT_ENABLED` and `VITE_API_BASE_URL` where the app is built.
4. Build and release the app again.

## Tests

`python -m pytest -q` runs them. They use a pretend database and a pretend model, so nothing is sent and nothing is charged. They cover the sign-in, the settings, the health check, the conversation, the confirmation of a delete, the speech, and how a tool answers when it works, finds nothing or is refused by the database.

The checks on GitHub run them when something in `backend/` changes.

## What leaves the church's own systems

When it is on, the conversation and whatever was looked up to answer it go to Anthropic. [Privacy](/data/privacy#the-assistant) says what that means for people's details.

## Where it lives in the code

- `backend/app/main.py`
- `backend/app/config.py`
- `backend/app/deps.py`
- `backend/app/agent.py`
- `backend/app/transcribe.py`
- `backend/app/routers/assistant.py`
- `backend/app/tools/schemas.py`
- `backend/app/tools/executors.py`
- `backend/tests/`
- `backend/requirements.txt`
- `backend/Dockerfile`
- `docker-compose.yml`
- `frontend/src/lib/assistantApi.ts`
- `frontend/src/components/AiAssistantPanel.tsx`
