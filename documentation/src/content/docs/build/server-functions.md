---
title: Server functions
description: The six small programs that run beside the database, who calls each one, what it checks, what it does and the secrets it needs.
sidebar:
  order: 3
---

Almost everything the app does goes straight from a phone to the database. A few jobs cannot, because they need a key that must never reach a phone, or because they talk to another company. Those jobs are done by six **server functions**.

A server function is a small program that is kept by Supabase, the company that hosts the database. It runs only when somebody calls it, does one job and stops. Supabase calls them **edge functions**. They are written in TypeScript and run on Deno, a program that runs TypeScript on a server.

| Function | Its job | Who calls it |
|---|---|---|
| [`push-notify`](#push-notify) | Notifications to phones, emails about claims, purchases and guest pastors, and the PDF of a claim | The database. The app, for the PDF only |
| [`registration-email`](#registration-email) | Ticket and registration emails | The app |
| [`registration-email-status`](#registration-email-status) | Hears whether a ticket email arrived | The mail company |
| [`invite`](#invite) | Invites somebody to make an account | The app |
| [`export-email`](#export-email) | Emails an export somebody has just made | The app |
| [`clock-in-address`](#clock-in-address) | Asks the queue of clock-in addresses for work | The app |

These are different from the small functions on the website's own address, which are described in [Web functions](/build/web-functions).

## What is true of all six

### Two kinds of key

| Key | What it is | Where it is |
|---|---|---|
| The public key | Says "I am this app". It opens nothing by itself: the database's row rules still decide everything | In the app on every phone |
| The service key | Goes past the row rules | Only on the server: in these functions, and in the database's own safe store (called **Vault**) |

The service key is the reason these functions exist. Because it goes past the row rules, each function has to check for itself who is asking before it uses it. The sections below say how.

### The first door

Supabase can check a caller's token before the function starts. A **token** is the signed pass a person gets when they sign in. Whether it does so is set for each function in `supabase/config.toml` (`verify_jwt`).

| Function | Supabase checks the token first | Why |
|---|---|---|
| `push-notify` | Yes | |
| `registration-email` | Yes | The public key counts, so a visitor with no account can still ask for their own ticket |
| `registration-email-status` | No | The mail company has no token. The function checks a signature instead |
| `invite` | Yes | |
| `export-email` | Yes | |
| `clock-in-address` | Yes | |

That is only the first door. Each function then makes its own checks.

### Secrets

A **secret** is a value kept on the server and never shown again once saved. The names are all that belongs in the code or in this documentation.

| Secret | What it is | Used by |
|---|---|---|
| `SITE_URL` | The app's web address, used to build links in emails | `push-notify`, `registration-email`, `invite` |
| `RESEND_API_KEY` | The key to the mail company, Resend | `push-notify`, `registration-email`, `export-email` |
| `REGISTRATION_FROM` | The name and address every email comes from | `push-notify`, `registration-email`, `export-email` |
| `RESEND_WEBHOOK_SECRET` | Proves that a delivery report is from the mail company | `registration-email-status` |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | The pair of keys that signs messages to phones | `push-notify` |
| `VAPID_SUBJECT` | A contact address for the phone companies' push services. It has a value to fall back on | `push-notify` |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | The database's address and its two keys | All. Supabase supplies these itself, nobody types them in |

Two more are kept inside the database, in Vault, so that it can call `push-notify`:

| In Vault | What it is |
|---|---|
| `push_notify_url` | The address of `push-notify` |
| `push_notify_key` | The key the database shows when it calls |

If either is missing, nothing is sent to phones and no claim, purchase or guest pastor email goes. [App Health](/settings/app-health) says so.

### How the app calls one

The app calls through one helper, `invokeEdgeFunction`. When a function refuses, the helper reads the reason out of the answer, so the person sees the function's own sentence and not a general failure.

Every function answers in JSON, a plain way of writing data down, except the PDF. A refusal is `{ "error": "…" }`.

### Libraries

Each function names the exact version of every library it uses. A test, `functionImports.test.ts`, fails if two functions name different versions of the same one.

| Library | Used for | In |
|---|---|---|
| `@supabase/supabase-js` | Talking to the database | All that need it |
| `web-push` | Signing and sending messages to phones | `push-notify` |
| `pdf-lib` | Drawing the PDF of a claim | `push-notify` |

## push-notify

The busiest of the six. The name is older than some of its work: it sends notifications to phones, and also three kinds of email, and it draws the PDF of an expense claim.

### Who may call it

| Caller | How it is known | What it may ask |
|---|---|---|
| The database | It shows the service key | Everything |
| Somebody signed in | Their token is checked with the sign-in service | Only the PDF of one claim |
| Anybody else | | Nothing: **Not allowed.** (403) |

### What it can be asked

| The request holds | What it does | At most |
|---|---|---|
| `ids`: a list of notifications | Emails those that should be emailed, then sends them to phones | 500 at once. The database sends 100 in each call |
| `payee`: a list | Emails a guest about where their claim stands | 200 |
| `guest_pastor`: a list | Emails a guest pastor | 200 |
| `mail`: a list | Emails somebody in the app about a claim or a purchase | 200 |
| `pdf`: one claim | Answers with the PDF | 1 |
| Anything else | Nothing. It answers `ignored` | |

### How it is set off

The database calls it by itself when something is written down that people should hear about. Nobody's phone has to stay open.

```mermaid
flowchart TD
  A["Something happens, such as a rota change"] --> B["The database writes the notifications"]
  B --> C["The save finishes"]
  C --> D["The database calls push-notify with the list"]
  D --> E["Emails that belong to them go first"]
  E --> F["The function asks which devices to send to"]
  F --> G["It sends, 16 devices at a time"]
  G --> H{"Did the phone company take it?"}
  H -- "Yes" --> I["Done"]
  H -- "No such device" --> J["The device is forgotten"]
  H -- "Another fault" --> K["One line in App Health"]
```

| What is written | The database function that calls |
|---|---|
| Notifications | `push_send`, once for everything written in one save |
| Emails to a guest about a claim | `expense_claim_payee_news_send` |
| Emails to a guest pastor | `guest_pastor_mail_send` |
| Emails about claims and purchases to people in the app | `staff_mail_send`, and the job `staff-mail-again` every 5 minutes for any that were missed: 20 at a time, from 5 minutes to a day old |

The database waits up to 30 seconds for the answer, in the background. The person who pressed the button never waits for it.

### Sending to phones

1. It asks the database, in one question (`push_batch`), for each notification with the devices it should reach. The database leaves out board posts and team chat for somebody who has switched those off, devices marked as failed, and blocked accounts.
2. For each device it makes a message: the church's name as the title, the notification's own words, and the page to open when it is pressed.
3. Each message carries a tag for its kind, so a newer one of the same kind takes the place of the older on the phone. Team chat has one tag for each team.
4. It sends to 16 devices at the same time, and gives each 10 seconds. Several messages to one device go one after another, in order.
5. A device's address must be a secure web address with a real host name. Any other is not called.
6. If the phone company says the device no longer exists (its answer is 404 or 410), the device is deleted from the database.
7. Any other failures are gathered into one line in App Health, such as **3 of 41 pushes did not reach a phone: 403 ×2, no answer ×1**. At most 20 such lines are kept in an hour.

If the phone keys are not set, the emails still go, and nothing is sent to phones.

[Phone push](/messages/phone-push) describes this from the person's side.

### Sending email

Every email from this function goes through one piece of code:

| Rule | How it is |
|---|---|
| How long it waits for the mail company | 20 seconds |
| How many tries | 3, when the mail company is busy, has a fault or does not answer |
| Between tries | 1 second, then 2. If the mail company says how long to wait, that long, up to 5 seconds |
| Refused for another reason | It stops at once |
| The same email twice | Each carries a mark of its own, so the mail company sends it once even if it is asked twice |
| Afterwards | The row in the database is marked as sent or failed |
| Failures | One line in App Health |

**Notifications that are also emailed.** The database (`expense_claim_emails_for`) decides which claim notifications go by email and to which addresses. The function adds:

- the claim's PDF. Receipts are drawn into it as long as they come to 12 MB or less together. Up to 10 pages of a receipt that is itself a PDF are put in.
- the receipts themselves, up to 10 MB in one email. Each is sent once to each person. When somebody asks for a claim to be emailed to them, that copy carries every one.

What the email says about the bank account follows the church's own setting: nothing, the last four digits, or all of it. Only people who deal with claims get any of it. In the PDF that comes with the email, whoever raised the claim also sees the name on the account and its last four digits. Somebody who gives only the first approval sees none of it. See [Expense claims](/screens/expense-claims).

**A guest's claim.** Sent when their claim is made, approved, paid, not approved or withdrawn. The PDF goes with the first three. The button opens [the claim's own page](/screens/claim-status). The email about a withdrawn claim has no button.

**A guest pastor.** The link to [their form](/screens/guest-form), a reminder, a thank you, and the plan of the visit.

**People in the app.** For these the database writes the subject, the lines, the button and the reason the person is getting it. The function only lays them out. It attaches files only from the two private stores for receipts and purchases.

[Emails](/messages/emails) has the words of every one.

### The PDF of a claim

When somebody presses **Download PDF** on a claim:

1. The app sends the claim's number in the database, with the person's token.
2. The function asks the sign-in service who the token belongs to.
3. It asks the database (`expense_claim_pdf_facts`) for what that person may read. The database answers with nothing if they may not read the claim. A blocked account may not.
4. The function draws the PDF and sends it back. It is told never to be stored on the way.

The file is called "Expense claim" with its number. The one that a guest is emailed once they are paid is called "Payment confirmation - claim" with its number. Somebody who may not have it gets **That claim cannot be downloaded.** The bank account is shown in full only to whoever raised the claim and to people who hold `claims.handle` or `claims.decide`. Somebody who gives only the first approval sees none of it, and a claim paid with the church's card has none.

### What it answers

| Answer | When |
|---|---|
| `sent`, `removed`, `failed`, `emailed`, each a number | After a list of notifications |
| `sent: 0` and `emailed`, with the reason `no VAPID keys configured` | The phone keys are missing |
| `payee`, `guest_pastor` or `mail`, with how many emails went | After one of those lists |
| The word `ignored` | The request held nothing it knows |
| A PDF | A claim was asked for |
| 403, **Not allowed.** | The caller is neither the database nor somebody signed in asking for a PDF |
| 404, **That claim cannot be downloaded.** | No such claim, or not theirs to read |
| 500, with the database's own words | The database could not say which devices to send to |

**Secrets:** `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `RESEND_API_KEY`, `REGISTRATION_FROM`, `SITE_URL`.

## registration-email

Sends the emails about [events and tickets](/screens/registrations). It has two kinds of caller: somebody with a ticket and no account, and somebody from the church who is signed in.

### What it can be asked

| Kind | Who asks | What it sends | Right |
|---|---|---|---|
| `confirm` | Anybody with the ticket's code. The app asks by itself after somebody registers | That ticket, or a note that payment is needed | None. The code is the proof |
| `resend` | Anybody, on the event's page, with an email address | All the live tickets that address has for the event | None |
| `paid` | The church | **Your ticket is confirmed** | `reg.manage`, `reg.approve`, or `reg.door_pay` while Reception is open |
| `unmatched` | The church | **About your payment for** the event | `reg.manage` or `reg.approve` |
| `again` | The church | The ticket once more | `reg.manage`, `reg.email`, or `reg.door_fix` while Reception is open |
| `event_cancelled` | The church | **Cancelled:** and the event's name, to everybody with a live registration or a refund owed who has not been told already | `reg.manage` or `reg.cancel` |
| `sweep` | The database, each night | Nothing. It removes receipts and event pictures that nothing uses any more | Only the database's own key |

For `paid`, `unmatched` and `again` the event must also be one the person works for, where the church has limited somebody's Reception work to some events. [Settings › Reception](/settings/reception) has those rules.

An email only ever goes to the address on the registration itself. The caller cannot name another one. A registration with no address, or whose details have been cleared, gets nothing.

### The steps

```mermaid
flowchart TD
  A["A request arrives"] --> B{"Which kind?"}
  B -- "A visitor's own ticket" --> C{"Sent in the last 10 minutes?"}
  C -- "Yes" --> D["Nothing is sent"]
  C -- "No" --> G["The database notes that it is being sent"]
  B -- "The church" --> E{"Signed in, with the right, for this event?"}
  E -- "No" --> F["Refused"]
  E -- "Yes" --> G
  G --> H["One try through the mail company"]
  H -- "Taken" --> I["Marked as sent"]
  H -- "Refused" --> J["Marked with the reason"]
```

- **The 10 minutes.** A visitor's own requests are held back if every ticket asked for was emailed in the last 10 minutes. The time is noted before the email goes, so two quick presses cannot send two. If the sending fails, the note is taken back.
- **Asking by address never tells.** `resend` gives the same answer whether or not the address has a ticket, so nobody can use it to find out who is coming.
- **Following the email.** Each email carries a reference, which the mail company sends back in its reports. That is how [`registration-email-status`](#registration-email-status) knows which registration a report is about.
- **An online event.** The link to join is in the email only once the ticket is paid for, or is free.
- **Dates** are written in the church's own time zone.
- **A cancelled event** sends one email to each address, however many registrations it has.

### What it answers

| Answer | When |
|---|---|
| `ok: true`, and nothing more | Always, for `resend`, whether or not an email went, unless the address has the wrong shape, the mail secrets are missing or the database did not answer |
| `ok: true`, with `sent` and `count` | It worked, or there was nothing to send. For `event_cancelled` there is also `failed`, how many could not be sent |
| `ok: false`, reason `not configured` | The mail secrets are missing |
| `ok: false`, reason `not sent` | The mail company refused, or could not be reached. Never said for `resend` |
| 400, **That is not a ticket code.** | A code must be 12 capital letters and digits |
| 400, **That doesn't look like an email address.** | |
| 400, **Unknown kind.** or **Expected a JSON body.** | A fault in whatever called it |
| 401, **Sign in first.** | A church kind, with nobody signed in |
| 403, **Sending this is not one of your rights.** | |
| 403, **That event is not one you work Reception for.** | |
| 403, **Cancelling events is not one of your rights.** | |
| 405, **POST only** | It was called in another way than `POST` |
| 500, **Could not check who is asking.**, **Could not read that ticket.**, **Could not read the registrations.** or **Could not look that up.** | The database did not answer |

**Secrets:** `RESEND_API_KEY`, `REGISTRATION_FROM`, `SITE_URL`.

## registration-email-status

The mail company calls this one each time something happens to a ticket email: it was delivered, it bounced, it was marked as spam. This is called a **webhook**: one company's computer telling another's that something has happened.

### How it knows the caller

Nobody signs in. Each report comes with a signature worked out from the report's own words, the time and a secret that only the mail company and this function have. The function works it out again and compares.

- The time in the report must be within 5 minutes of now, so an old report cannot be played again.
- More than one signature may come with a report, so the secret can be changed without losing any.
- A report that does not match is refused before it is read.

### The steps

1. Check the signature.
2. Turn the mail company's word into the app's own.
3. Ask the database (`registration_email_event`) to move that registration's email forward. It only ever moves forward, so a late report never replaces a newer one.

| The mail company says | The app keeps |
|---|---|
| Sent | sent |
| Delivery delayed | delayed |
| Delivered | delivered |
| Complained | complained: they marked it as spam |
| Bounced | bounced |
| Suppressed | suppressed: held back, because the address bounced before |
| Failed | failed |

Reports about other emails, and other kinds of report, are answered politely and dropped.

### What it answers

| Answer | When |
|---|---|
| 200, `ok`, with how many registrations moved | |
| 200, `ok` and `ignored` | Not about a ticket email |
| 400 | The report cannot be read |
| 401, **Bad signature.** | |
| 405 | It was called in another way than `POST` |
| 500, **Could not write that.** | The database did not take it. The mail company then sends the report again later |
| 503, `not configured` | The secret is missing |

What each word means on the screen is in [How the app knows an email arrived](/messages/emails#how-the-app-knows-an-email-arrived).

**Secret:** `RESEND_WEBHOOK_SECRET`.

## invite

Sends somebody an email that lets them make an account. It is called from **Invite** on [Volunteers](/screens/volunteers) and on a [team's page](/screens/team-page), and from the invitation history when an invitation is sent again.

### What it is given

| Field | Needed | Rule |
|---|---|---|
| Email | Yes | Must have an @, and be 320 letters or fewer |
| Team | No | The team they will join |
| First name, last name | No | Cut to 80 letters each |
| Kind of member | No | Core, unless it says guest |

### The steps

1. Find out who is calling, from their token.
2. Ask the database (`may_invite`) whether they hold `people.invite` for that team. With no team named, holding it for any team is enough. Out of the box that is Admins for everybody, and a Team Head or Assisting Head for their own team. A blocked account holds nothing.
3. Look for an account that has the address already. If there is one, stop, unless its invitation is not answered, it has never signed in, and the caller may invite to the team that invitation is for. Then the invitation is sent again.
4. Ask the sign-in service to send the invitation. The link in it leads to the app's own [set a password](/screens/reset-password) page, at the address in `SITE_URL`.
5. Write the invitation down, with the team and the kind of member. One that is sent again keeps its line, with the new team and kind if they were given. If this step fails, the invitation has still gone.

When the person first signs in, the team in the invitation is theirs. See [Sign up](/screens/sign-up).

### What it answers

| Answer | When |
|---|---|
| `ok`, with the email | The invitation has gone |
| 400, **That doesn't look like an email address.** | |
| 400, **Too many invitations have gone out in the last hour — that is a limit on the account, not on this address. Try again shortly.** | The sign-in service's own hourly limit |
| 400, with the sign-in service's own words | It refused for another reason |
| 400, **Expected a JSON body.** | A fault in whatever called it |
| 401, **Not signed in.** | |
| 403, **Inviting people to that team is not open to you.** | |
| 409, **That address already has an account.** | Somebody uses it, or the caller may not invite to the team it was invited to |
| 405, **POST only** | It was called in another way than `POST` |
| 500, **Could not check your permissions.** or **Could not check that address.** | The database did not answer |

**Secret:** `SITE_URL`. Without it, the link leads to the address that the sign-in service has for the app.

## export-email

Emails a file that somebody has just exported to the addresses they typed. What the person sees is in [Emailing a file](/data/exports#emailing-a-file), and the email itself in [Emails](/messages/emails#an-export-you-email).

### What it is given

| Part | What it is |
|---|---|
| `to` | The addresses |
| `name` | The file's name |
| `content` | The file, written as letters (base64) |

The app makes the file on the person's own device and sends it here. The function never reads the church's records to make one.

### The steps

1. It checks that the caller is signed in.
2. It checks that the file is of a kind the app makes: a spreadsheet, a CSV, a PDF or a JPG, by its name and by how the file begins.
3. It asks the database, as the caller, whether this may go (`export_email_begin`). The database checks the right `app.email_exports`, the addresses, the size and how many went today, and writes the record.
4. It sends one email to all the addresses, with the file attached. A reply goes to the person who sent it. It tries once, and waits up to 40 seconds.
5. It writes on the record that the email went, or why it did not (`export_email_end`).

The words of the email are in the function and are not taken from the caller. So it cannot be used to say something else in the church's name.

### What it answers

| Answer | Number | When |
|---|---|---|
| `ok`, and how many addresses | 200 | The mail company took it |
| **POST only** | 405 | It was called another way |
| **Not signed in.** | 401 | No signed-in person |
| **That file is too big to email. Download it instead.** | 413 or 400 | Over 10 MB |
| **Expected a JSON body.** or **Expected the addresses, the file’s name and the file.** | 400 | A part is missing |
| **Only a file the app has made can be emailed.** | 400 | Another kind of file, or a name the app would not give one |
| **The email service is not set up. Download the file instead.** | 503 | `RESEND_API_KEY` or `REGISTRATION_FROM` is missing |
| **Emailing an export is not open to you.** | 403 | They do not hold `app.email_exports`, or are blocked |
| The database's own sentence | 400 | A wrong address, more than 10 of them, or 30 sent in a day |
| **That could not be checked. Try again.** | 500 | The database did not answer as it should |
| **The email service did not take it. Try again, or download the file instead.** | 502 | The mail company refused it or did not answer in time |

The function's log has the number of the record and what kind of failure it was, and never an address.

**Secrets:** `RESEND_API_KEY` and `REGISTRATION_FROM`.

## clock-in-address

A clock-in keeps where the phone was. On the [Clock In](/screens/clock-in) page that is shown as a street address. Looking the address up is the database's own work, and this function has no part in it at present.

The app calls it after somebody clocks in, and does not wait for an answer. It checks that the caller is signed in and asks the database (`next_clock_in_address`) for something to look up. The database always says that there is nothing, so it answers `looked: 0` and stops.

How an address is really found:

```mermaid
flowchart TD
  A["Somebody clocks in"] --> B["The place waits in the database"]
  B --> C["The database takes one that is waiting"]
  C --> D["It asks OpenStreetMap for the address"]
  D -- "An answer" --> E["The address is saved with the clock-in"]
  D -- "No answer" --> F["Tried again, five times at most"]
```

- OpenStreetMap is a free public map. It is asked one question at a time, and is sent the position and the app's own name. No person's name goes with it.
- A question waits up to 15 seconds for its answer. One that failed is asked again after 2 minutes.
- A request to be clocked in gets an address in the same way.
- The timed job `clock-in-addresses` looks every minute for anything waiting. While there is something, a faster one runs every 3 seconds.

**Secrets:** none of its own.

## Putting one online

A server function is not part of the website. Merging a change to the code does not send it out. Each is sent by itself:

```bash
supabase functions deploy push-notify
```

Before that, `deno check` must pass. After it, a short trial shows that the door still holds, without sending anything to anybody:

| Function | The trial | The right answer |
|---|---|---|
| `push-notify` | Call it with only the public key | 403 |
| `registration-email` | Ask for a church kind with only the public key | 401 |
| `registration-email` | Ask for a kind that does not exist | 400 |
| `registration-email-status` | Call it with no signature, or a wrong one | 401 |
| `export-email` | Call it with only the public key | 401 |

[Deploying](/build/deploying) says where this comes in the order of a release.

## When something goes wrong

| What you see | What it usually is |
|---|---|
| Notifications reach the bell and no phone | The phone keys, or the two values in Vault, are missing. App Health says which |
| **the email service is not set up (RESEND_API_KEY, REGISTRATION_FROM)** in App Health | One of those two secrets is missing |
| Tickets stay at **Email sent** and never become **Email delivered** | The mail company's reports are not arriving. Check the webhook at the mail company, and `RESEND_WEBHOOK_SECRET` |
| Every emailed export says **The email service is not set up** | The same two secrets |
| **Background request** in App Health | The database called a function and did not get a good answer |
| An invitation's link leads to the wrong place | `SITE_URL`, or the list of allowed addresses in the sign-in service |

Each function's own log is kept by Supabase. See [Monitoring](/build/monitoring#other-logs).

## Where it lives in the code

- `supabase/config.toml`
- `supabase/functions/push-notify/index.ts`
- `supabase/functions/push-notify/batch.ts`
- `supabase/functions/push-notify/payee.ts`
- `supabase/functions/push-notify/guestPastor.ts`
- `supabase/functions/push-notify/staffMail.ts`
- `supabase/functions/push-notify/claimPdf.ts`
- `supabase/functions/registration-email/index.ts`
- `supabase/functions/registration-email/quiet.ts`
- `supabase/functions/registration-email-status/index.ts`
- `supabase/functions/registration-email-status/news.ts`
- `supabase/functions/export-email/index.ts`
- `supabase/functions/export-email/file.ts`
- `supabase/functions/invite/index.ts`
- `supabase/functions/clock-in-address/index.ts`
- `frontend/src/lib/edgeFunction.ts`
- `frontend/src/lib/giveFile.ts`
- `frontend/src/lib/expenses.ts`
- `frontend/src/lib/registrations.ts`
- `frontend/src/lib/clockIn.ts`
- `frontend/src/components/InviteDialog.tsx`
- `frontend/src/components/InvitationHistory.tsx`
