/**
 * What a notification says, and where it goes.
 *
 * A notification that cannot be opened is a dead end: it tells you
 * something happened and leaves you to find it yourself. Every type the
 * database can produce is listed here with both its sentence and its
 * destination, so adding a type without answering "where does this take
 * me?" is a compile error rather than a silent dead end.
 */
export const NOTIFICATION_TYPES = [
  'message',
  'team_chat',
  'rota_release_request',
  'rota_release_approved',
  'rota_release_denied',
  'team_join_requested',
  'team_join_approved',
  'team_join_declined',
  'availability_reminder',
  'checklist_reminder',
  'team_alert',
  'announcement',
  'team_poll',
  'church_update',
  'service_issue',
  'mention',
  'team_mention',
  'rota_dropout',
  'availability_change_request',
  'availability_change_decision',
  'availability_closed',
  'feedback_received',
  'feedback_answered',
  'church_feedback_received',
  'church_feedback_answered',
  'family_link_request',
  'family_link_answered',
  'tour_pushed',
  'stage_template_request',
  'stage_template_decided',
  'stage_move_request',
  'stage_move_decided',
  'clock_in_reminder',
  'clock_in_request',
  'clock_in_decided',
  'on_my_way_ask',
  'on_my_way_change',
  'session_assigned',
  'session_description',
  'celebration_wish',
  'expense_claim',
  'purchase_request',
  'church_card',
  'call_request',
  'diary_booking',
  'guest_pastor',
  'prayer_private',
  'prayer_assigned',
  'prayer_listed',
  'prayer_update',
  'prayer_answered',
  'call_time',
  'location_prompt',
  'setup_prompt',
  'registration_sold_out',
  'registration_message',
  'health_note',
  'ownership_offered',
  'ownership_accepted',
  'ownership_declined',
] as const

export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

const NOTIFICATIONS: Record<NotificationType, { label: string; href: string }> = {
  message: { label: 'New message board post', href: '/messages' },
  // Its reference is the team (0185), so a tap opens that team's room.
  team_chat: { label: 'New message in your team chat', href: '/team-chat' },
  rota_release_request: {
    label: 'A team has asked to borrow one of your volunteers',
    href: '/rota',
  },
  rota_release_approved: { label: 'Your rota release request was approved', href: '/rota' },
  rota_release_denied: { label: 'Your rota release request was denied', href: '/rota' },
  team_join_requested: { label: 'Someone has asked to join your team', href: '/departments' },
  team_join_approved: { label: 'You have been added to a team', href: '/departments' },
  team_join_declined: { label: 'Your request to join a team was declined', href: '/departments' },
  // The reminder itself names the service and the teams waiting (0220); this is only the fallback.
  availability_reminder: { label: 'Can you serve? Your team is waiting on you', href: '/availability' },
  checklist_reminder: { label: 'Your service checklist still has something on it', href: '/checklists' },
  // Its reference is the message in the team's chat, so a tap opens that team's room.
  team_alert: { label: 'A message from your team', href: '/team-chat' },
  // An announcement has no page of its own: the words are the whole of
  // it, and they are already in the bell and in the banner. The dashboard
  // is where somebody who taps it should land.
  announcement: { label: 'A message from the church', href: '/' },
  team_poll: { label: 'There is a poll for you', href: '/polls' },
  church_update: { label: 'News from the church', href: '/updates' },
  service_issue: { label: 'An issue has been raised for your team', href: '/issues' },
  // Both carry their own sentence (the kind and first line; where it now
  // stands), so the label is only the fallback.
  feedback_received: { label: 'New feedback about the app', href: '/feedback' },
  feedback_answered: { label: 'Your feedback has an answer', href: '/feedback' },
  // About the church (0459). Never says who sent it.
  church_feedback_received: { label: 'New church feedback', href: '/church-feedback' },
  church_feedback_answered: { label: 'Your church feedback has an answer', href: '/church-feedback' },
  // Both carry their own sentence (who, and as what). A request is answered
  // from the card on the dashboard; an answer is seen on the profile.
  family_link_request: { label: 'Somebody has added you to their family', href: '/' },
  family_link_answered: { label: 'Your family request was answered', href: '/settings/profile' },
  tour_pushed: { label: 'A tour of the app is waiting for you', href: '/' },
  stage_template_request: { label: 'Somebody wants to keep a stage layout as a template', href: '/settings/stage' },
  stage_template_decided: { label: 'Your stage template request was answered', href: '/stage' },
  stage_move_request: { label: 'Somebody wants to move a locked block on a stage layout', href: '/stage' },
  stage_move_decided: { label: 'Your request to move a block was answered', href: '/stage' },
  mention: { label: 'Someone mentioned you', href: '/messages' },
  // Named in a team's chat (0443), where mention is the board's.
  team_mention: { label: 'Someone mentioned you in your team chat', href: '/team-chat' },
  // Carries its own sentence — who dropped out, of what — so the label is
  // only the fallback if the body ever goes missing.
  rota_dropout: { label: 'Somebody has dropped off your rota', href: '/rota' },
  availability_change_request: {
    label: 'Somebody is asking to change their answer',
    href: '/availability',
  },
  availability_change_decision: {
    label: 'Your request to change your answer was answered',
    href: '/availability',
  },
  // To a team's heads, when answers close for a service (0310): its body
  // says how the team answered and who did not. The tracker is where to act on it.
  availability_closed: { label: 'Answers have closed for a service', href: '/availability' },
  // All three carry their own sentence and land on the Dashboard: the
  // button, the requests to answer, and where yours stands, are all there.
  clock_in_reminder: { label: 'Clock in when you arrive', href: '/' },
  clock_in_request: { label: 'Somebody is asking to be clocked in', href: '/' },
  clock_in_decided: { label: 'Your request to be clocked in was answered', href: '/' },
  // On my way (0337). Both carry their own sentence and land on the Dashboard, where the card is.
  on_my_way_ask: { label: 'Tell your team when you will be there', href: '/' },
  on_my_way_change: { label: 'Somebody on your team has said whether they are coming', href: '/' },
  // Put on a session, or given what to do in it (0340). Each carries its own sentence; the card is on the Dashboard.
  session_assigned: { label: 'You are on a session of a service', href: '/' },
  session_description: { label: 'There is a description for you about your session', href: '/' },
  // Somebody wished you a happy birthday or anniversary (0342). The sentence says who; only here, never on the Dashboard.
  celebration_wish: { label: 'Somebody wished you a happy day', href: '/' },
  expense_claim: { label: 'An expense claim', href: '/expenses' },
  // A purchase request at one of its steps (0417). Carries its own sentence.
  purchase_request: { label: 'A purchase request', href: '/purchases' },
  // The church card changing hands, lost or found (0447). Carries its own sentence.
  church_card: { label: 'About the church card', href: '/church-card' },
  call_request: { label: 'Somebody asked the Pastor to call them', href: '/calls' },
  // A meeting asked for in the Pastor's diary, answered, moved or cancelled (0362). Each carries its own sentence.
  diary_booking: { label: 'About a meeting in the Pastor’s diary', href: '/diary' },
  // A guest pastor sent, or changed, their form (0366). Carries its own sentence; opens on that pastor.
  guest_pastor: { label: 'A guest pastor has sent their form', href: '/guest-pastors' },
  // Each carries its own sentence (0198).
  prayer_private: { label: 'A private prayer request has come in', href: '/prayer?tab=inbox' },
  prayer_assigned: { label: 'You have been asked to pray for somebody', href: '/prayer?tab=assigned' },
  prayer_listed: { label: 'A request was added to a prayer list you are on', href: '/prayer?tab=lists' },
  prayer_update: { label: 'An update on a request you are praying for', href: '/prayer' },
  prayer_answered: { label: 'A prayer you were praying for has been answered', href: '/prayer?tab=testimonies' },
  // Each one says the team, the day and the time (0224); this is the fallback.
  call_time: { label: 'When your team is due in', href: '/rota' },
  // Sent from Settings › Onboarding (0228): the steps to allow location.
  location_prompt: { label: 'Please allow location for the app', href: '/location' },
  // The card itself opens over whichever page they land on (components/SetupPrompt).
  setup_prompt: { label: 'A few things are left to set up in the app', href: '/' },
  registration_sold_out: { label: 'A ticket type has sold out', href: '/registrations' },
  // One unread line an event, however many wrote (0287); the event's page lists them.
  registration_message: { label: 'Somebody asked for help with an event', href: '/registrations' },
  // Once a day at most, and only when something new has failed (0284); the line says what.
  health_note: { label: 'Something in the app has failed', href: '/settings/health' },
  // None carries words of its own (0033). The offer is answered on Volunteers.
  ownership_offered: { label: 'You have been offered ownership of the app', href: '/volunteers' },
  ownership_accepted: { label: 'Your offer of ownership was accepted', href: '/volunteers' },
  ownership_declined: { label: 'Your offer of ownership was declined', href: '/volunteers' },
}

function known(type: string): NotificationType | null {
  return (NOTIFICATION_TYPES as readonly string[]).includes(type) ? (type as NotificationType) : null
}

/**
 * The sentence shown in the bell. An unrecognised type — a newer database
 * than this build — falls back to its own name rather than to nothing.
 */
export function notificationLabel(type: string, body?: string | null): string {
  // An alert someone wrote says what they wrote; everything else has one
  // fixed sentence, because its whole meaning is its type.
  if (body && body.trim()) return body.trim()
  const t = known(type)
  return t ? NOTIFICATIONS[t].label : type
}

/**
 * Where clicking it goes. A `reference_id` deep-links where the route can
 * take one; otherwise the type's own page is the answer. An unknown type
 * goes to the dashboard, which is somewhere rather than nowhere.
 */
export function notificationHref(type: string, referenceId?: string | null): string {
  const t = known(type)
  if (!t) return '/'
  if (t === 'team_join_approved' && referenceId) return `/departments/${referenceId}`
  if (t === 'team_chat' && referenceId) return `/team-chat?team=${referenceId}`
  if ((t === 'team_alert' || t === 'team_mention') && referenceId) return `/team-chat?message=${referenceId}`
  // A poll's and an update's reference is the thing itself, so the link
  // opens the page at it.
  if (t === 'team_poll' && referenceId) return `/polls?poll=${referenceId}`
  if (t === 'church_update' && referenceId) return `/updates?update=${referenceId}`
  // A claim and a purchase request are shut until pressed (0422): the link opens the one it is about.
  if (t === 'expense_claim' && referenceId) return `/expenses?claim=${referenceId}`
  if (t === 'purchase_request' && referenceId) return `/purchases?request=${referenceId}`
  if (t === 'service_issue' && referenceId) return `/issues?issue=${referenceId}`
  if ((t === 'feedback_received' || t === 'feedback_answered') && referenceId)
    return `/feedback?feedback=${referenceId}`
  if ((t === 'church_feedback_received' || t === 'church_feedback_answered') && referenceId)
    return `/church-feedback?feedback=${referenceId}`
  if (t === 'registration_sold_out' && referenceId) return `/registrations/${referenceId}`
  if (t === 'guest_pastor' && referenceId) return `/guest-pastors/${referenceId}`
  if (t === 'registration_message' && referenceId) return `/registrations/${referenceId}#messages`
  return NOTIFICATIONS[t].href
}
