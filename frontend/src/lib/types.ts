import { z } from 'zod'

/**
 * Runtime schemas for every shape that comes back from Supabase (or the
 * FastAPI assistant service). A TypeScript `interface` only checks types
 * at compile time — it does nothing once data actually arrives over the
 * network, so a schema drift (a renamed column, a join that started
 * returning null, a bad manual `as unknown as X` cast) would silently
 * produce `undefined` fields in the UI instead of a caught error. Each
 * `queryFn` below parses its Supabase response through the matching
 * schema instead of casting.
 */

const personSummarySchema = z.object({
  id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
})

export const departmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  handbook_url: z.string().nullable(),
  color: z.string().nullable(),
  is_service_flow: z.boolean(),
  // Which team keeps the set lists. A fact about the team rather than its
  // name, so renaming it to "Worship & Creative" changes nothing.
  is_worship: z.boolean(),
  // On the rota and asked to serve, or a team of the church's other work (0421). lib/teamKind reads it.
  kind: z.enum(['service', 'church']).optional(),
  // The group it is kept under on the Teams page, if any (0456). lib/teamGroups reads it.
  group_id: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
})
export type Department = z.infer<typeof departmentSchema>

export const memberTypeSchema = z.enum(['core', 'guest'])
export type MemberType = z.infer<typeof memberTypeSchema>

export const departmentMemberRowSchema = z.object({
  id: z.string(),
  department_id: z.string(),
  user_id: z.string(),
  member_type: memberTypeSchema,
  created_at: z.string(),
  profiles: z
    .object({
      id: z.string(),
      first_name: z.string(),
      last_name: z.string(),
      /*
       * Never selected: email and phone are closed on `profiles` (0127).
       * The team page fills the email in for the Owner alone, from
       * people_contacts() (0126).
       */
      email: z.string().optional(),
      phone: z.string().nullable().optional(),
      avatar_url: z.string().nullable(),
      /*
       * The team page shows ages to the Owner and Admins only (November
       * 2026). The date itself is on profiles, which every signed-in
       * person can read (birthdays need it), not in the sensitive row
       * beside visas and DBS.
       *
       * Optional because this row is parsed from several selects and only
       * the team page asks for the column; a page that does not need an
       * age should not have to fetch one to satisfy a schema.
       */
      dob: z.string().nullable().optional(),
    })
    .nullable(),
})
export type DepartmentMemberRow = z.infer<typeof departmentMemberRowSchema>

export const sensitiveByUserSchema = z.object({
  visa_type: z.string().nullable(),
  has_dbs: z.boolean(),
  visa_expiry: z.string().nullable(),
  /** Yes, no, or null for never asked. Optional while the column is new. */
  visa_has_expiry: z.boolean().nullable().optional(),
  /** Their own words about it — "applied, waiting on a decision" (0148). */
  visa_note: z.string().nullable().optional(),
})
export type SensitiveByUser = z.infer<typeof sensitiveByUserSchema>

export const serviceSchema = z.object({
  id: z.string(),
  date: z.string(),
  service_type: z.string(),
  created_at: z.string(),
  // When somebody called the end of it. Optional so the planner still
  // renders against a database that hasn't had the migration applied.
  ended_at: z.string().nullable().optional(),
  /** "Not ended" (0292): somebody has said the last session is still going
   *  past its time. It holds until End service, which clears it. */
  end_held_at: z.string().nullable().optional(),
  /** The repeat it was made by, if any. Where it came from and nothing
   *  more — see 0105. Optional for the same reason as `ended_at`. */
  series_id: z.string().nullable().optional(),
  /** The link that goes with it and what to call it (0289); see lib/serviceLink. */
  link: z.string().nullable().optional(),
  link_label: z.string().nullable().optional(),
  /** When answers close for this service, if not by the church's rule (0310). */
  availability_closes_override: z.string().nullable().optional(),
  /** The template it was made from, when it was not made by a repeat (0341). */
  template_id: z.string().nullable().optional(),
})
export type Service = z.infer<typeof serviceSchema>

export const checklistItemStatusSchema = z.enum([
  'pending',
  'member_complete',
  'head_verified',
  'coordinator_verified',
])
export type ChecklistItemStatus = z.infer<typeof checklistItemStatusSchema>

export const checklistSchema = z.object({
  id: z.string(),
  department_id: z.string(),
  service_id: z.string(),
  created_at: z.string(),
})
export type Checklist = z.infer<typeof checklistSchema>

export const checklistItemRowSchema = z.object({
  id: z.string(),
  checklist_id: z.string(),
  role_label: z.string(),
  status: checklistItemStatusSchema,
  assigned_to: z.string().nullable(),
  completed_by: z.string().nullable(),
  completed_at: z.string().nullable(),
  verified_by_head: z.string().nullable(),
  verified_by_head_at: z.string().nullable(),
  verified_by_coordinator: z.string().nullable(),
  verified_by_coordinator_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  assignee: personSummarySchema.nullable(),
})
export type ChecklistItemRow = z.infer<typeof checklistItemRowSchema>

/**
 * One person on one running-order session.
 *
 * Exactly one of `user_id` and `guest_id` is set, and the joined object
 * beside it is that person — a profile for a member, a row off the guest
 * roll for anyone else. The pair is what the database allows; the page
 * reads whichever is there.
 */
export const sessionAssigneeSchema = z.object({
  id: z.string(),
  user_id: z.string().nullable(),
  guest_id: z.string().nullable(),
  order_index: z.number(),
  /** Named to step in if the person taking it cannot (0182). */
  is_substitute: z.boolean().default(false),
  /**
   * Translating the session as it is taken (0315): neither taking it nor
   * standing by. Left out by a read that does not ask for it, which is
   * the same as false.
   */
  is_translator: z.boolean().optional(),
  /** Put on by the rota the session follows (0376), not by a planner's hand. */
  from_rota: z.boolean().optional(),
  profile: personSummarySchema.nullable().optional(),
  guest: z
    .object({
      id: z.string(),
      name: z.string(),
      title: z.string().nullable().optional(),
      note: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
})
export type SessionAssignee = z.infer<typeof sessionAssigneeSchema>

export const serviceSessionRowSchema = z.object({
  id: z.string(),
  service_id: z.string(),
  order_index: z.number(),
  start_time: z.string(),
  duration_minutes: z.number(),
  session_name: z.string(),
  // The session's old single lead. Kept only so a row selected with `*`
  // still parses while the columns are still there; nothing reads them —
  // who is taking a session is `assignees`, below.
  assigned_user_id: z.string().nullable().optional(),
  guest_id: z.string().nullable().optional(),
  department_id: z.string().nullable(),
  role_label: z.string().nullable(),
  // Set when the session was dropped mid-service. Optional so the planner
  // still renders against a database that hasn't had the migration applied.
  skipped_at: z.string().nullable().optional(),
  skip_reason: z.string().nullable().optional(),
  // Minutes granted on request mid-service, and who asked. Part of
  // duration_minutes; kept apart so the plan's own length stays knowable.
  added_minutes: z.number().nullable().optional(),
  // One entry per grant, so the left of the timeline can show each "+10m
  // asked" rather than only their total.
  added_grants: z
    .array(
      z.object({
        minutes: z.number(),
        note: z.string().nullable().optional(),
        at: z.string().optional(),
      }),
    )
    .nullable()
    .optional(),
  // Set when the clock reached this one and it had not begun.
  held_at: z.string().nullable().optional(),
  // A note about the session for everybody who reads the running order
  // (0316): on the planner, the sheet and the Dashboard's glimpse of what
  // is on. Not on the Countdown, which is the clock and nothing else.
  // Not a comment, which is private (lib/sessionComments).
  note: z.string().nullable().optional(),
  // The rota role, or the group of roles, whose people lead it (0376);
  // neither is "set by hand". See lib/sessionFollow.
  follows_role_id: z.string().nullable().optional(),
  follows_group_id: z.string().nullable().optional(),
  // Somebody set that from the session's menu (0378), so its name and its template leave it alone.
  follow_chosen: z.boolean().optional(),
  updated_at: z.string(),
  /*
   * Everybody taking this session, in the order they were put on.
   *
   * A session used to hold one name and one only, which is true of almost
   * nothing that happens in a service: worship is a team, communion is
   * served by several people, and a guest speaker is introduced by
   * somebody. Each row here is one person — a member or a guest, never
   * both, which is the shape the database enforces.
   *
   * Optional so the planner still renders against a database that has not
   * had the migration applied yet.
   */
  assignees: z.array(sessionAssigneeSchema).optional(),
})
export type ServiceSessionRow = z.infer<typeof serviceSessionRowSchema>

export const profileOptionSchema = personSummarySchema
export type ProfileOption = z.infer<typeof profileOptionSchema>

export const messageRowSchema = z.object({
  id: z.string(),
  author_id: z.string(),
  body: z.string(),
  created_at: z.string(),
  author: personSummarySchema.nullable(),
  department_id: z.string().nullable(),
  department: z.object({ id: z.string(), name: z.string(), color: z.string().nullable() }).nullable(),
  /** What a post with no team was made as (0188); the database writes it. */
  posted_as: z.enum(['admin', 'overwatch']).nullable().optional(),
})
export type MessageRow = z.infer<typeof messageRowSchema>

/** Which end of the service an item belongs to. */
export const checklistPhaseSchema = z.enum(['pre', 'during', 'post'])
export type ChecklistPhase = z.infer<typeof checklistPhaseSchema>

export const roleChecklistItemSchema = z.object({
  id: z.string(),
  role_id: z.string(),
  department_id: z.string(),
  label: z.string(),
  sort_order: z.number(),
  phase: checklistPhaseSchema,
  /** Counts only once the person holding the role ticks it (0259). */
  optional: z.boolean().default(false),
  created_at: z.string().optional(),
})
export type RoleChecklistItem = z.infer<typeof roleChecklistItemSchema>

export const rotaProgressSchema = z.object({
  id: z.string(),
  assignment_id: z.string(),
  item_id: z.string(),
  status: checklistItemStatusSchema,
})
export type RotaProgress = z.infer<typeof rotaProgressSchema>

export const departmentRoleSchema = z.object({
  id: z.string(),
  department_id: z.string(),
  name: z.string(),
  sort_order: z.number(),
  // Which family the role belongs to on the Teams page. Null is a real
  // answer — most teams are small enough to want no groups at all.
  group_id: z.string().nullable(),
})
export type DepartmentRole = z.infer<typeof departmentRoleSchema>

export const setListItemSchema = z.object({
  id: z.string(),
  service_id: z.string(),
  title: z.string(),
  led_by: z.string().nullable(),
  link: z.string().nullable(),
  lyrics: z.string().nullable(),
  /** "G major", "B♭ minor" — which key it is played in (0111). */
  song_key: z.string().nullable().default(null),
  sort_order: z.number(),
  leader: personSummarySchema.nullable(),
})
export type SetListItem = z.infer<typeof setListItemSchema>

export const departmentRoleGroupSchema = z.object({
  id: z.string(),
  department_id: z.string(),
  name: z.string(),
  sort_order: z.number(),
})
export type DepartmentRoleGroup = z.infer<typeof departmentRoleGroupSchema>

const rotaTagRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  sort_order: z.number(),
  shown: z.boolean(),
})

/*
 * Tags arrive through the join table — `rota_assignment_tags(tag:rota_tags(…))`,
 * each hop a plain foreign key — and are flattened here into `tags`, so the
 * rest of the app never sees the join. (A direct many-to-many embed would
 * lean on PostgREST detecting the join table, which nothing here can check
 * before it ships.)
 */
const flattenTags = (row: unknown) => {
  if (!row || typeof row !== 'object' || !('assignment_tags' in row)) return row
  const { assignment_tags, ...rest } = row as { assignment_tags?: { tag: unknown }[] | null }
  return { ...rest, tags: (assignment_tags ?? []).map((t) => t.tag).filter(Boolean) }
}

export const rotaAssignmentSchema = z.preprocess(flattenTags, z.object({
  id: z.string(),
  service_id: z.string(),
  department_id: z.string(),
  user_id: z.string(),
  role_label: z.string(),
  role_id: z.string().nullable(),
  /** Which parts of the role's checklist this assignment carries (0112, 0260). */
  include_pre: z.boolean().default(true),
  include_during: z.boolean().default(true),
  include_post: z.boolean().default(true),
  /**
   * The sessions of the service this person does NOT lead, out of those
   * that take their leaders from this role (0380). Null is none: they lead
   * every one, the usual. Set on Team Rota, and by a planner taking them
   * off a session in the running order.
   */
  not_sessions: z.array(z.string()).nullable().default(null),
  /** The standing arrangement that put them on (0282): a permanent person on this role. Null when made by hand. */
  permanent_id: z.string().nullable().optional(),
  /** "Shadow", "First time"… — the church's own words (0107). */
  tags: z.array(rotaTagRowSchema).default([]),
  profile: personSummarySchema.nullable(),
  department: z.object({ id: z.string(), name: z.string(), color: z.string().nullable() }).nullable(),
}))
export type RotaAssignment = z.infer<typeof rotaAssignmentSchema>

export const rotaRequestStatusSchema = z.enum(['pending', 'approved', 'denied'])
export type RotaRequestStatus = z.infer<typeof rotaRequestStatusSchema>

export const rotaReleaseRequestSchema = z.object({
  id: z.string(),
  assignment_id: z.string(),
  requested_by: z.string(),
  requesting_department_id: z.string(),
  requested_role_label: z.string(),
  status: rotaRequestStatusSchema,
  created_at: z.string(),
  requester: personSummarySchema.nullable(),
  requesting_department: z.object({ id: z.string(), name: z.string() }).nullable(),
  assignment: z
    .object({
      id: z.string(),
      role_label: z.string(),
      department_id: z.string(),
      user_id: z.string(),
      service_id: z.string(),
      profile: personSummarySchema.nullable(),
      department: z.object({ id: z.string(), name: z.string() }).nullable(),
    })
    .nullable(),
})
export type RotaReleaseRequest = z.infer<typeof rotaReleaseRequestSchema>

export const availabilityStatusSchema = z.enum(['available', 'unavailable', 'tentative'])
export type AvailabilityStatus = z.infer<typeof availabilityStatusSchema>

export const availabilityRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  service_id: z.string(),
  department_id: z.string(),
  status: availabilityStatusSchema,
  note: z.string().nullable(),
  // null until the team head confirms whether they actually turned up.
  attended: z.boolean().nullable(),
  updated_at: z.string(),
})
export type AvailabilityRow = z.infer<typeof availabilityRowSchema>

export const serviceTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  start_time: z.string(), // 'HH:MM:SS'
  created_at: z.string(),
})
export type ServiceTemplate = z.infer<typeof serviceTemplateSchema>

export const templateSessionSchema = z.object({
  id: z.string(),
  template_id: z.string(),
  order_index: z.number(),
  session_name: z.string(),
  duration_minutes: z.number(),
})
export type TemplateSession = z.infer<typeof templateSessionSchema>

export const notificationRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  type: z.string(),
  reference_id: z.string().nullable(),
  /** Only set on an alert someone wrote themselves. */
  body: z.string().nullable().optional(),
  read_boolean: z.boolean(),
  created_at: z.string(),
})
export type NotificationRow = z.infer<typeof notificationRowSchema>

export const inventoryStatusSchema = z.enum([
  'in_service',
  'on_loan',
  'in_repair',
  'missing',
  'retired',
])
export type InventoryStatus = z.infer<typeof inventoryStatusSchema>

export const inventoryConditionSchema = z.enum(['good', 'fair', 'poor'])
export type InventoryCondition = z.infer<typeof inventoryConditionSchema>

export const inventoryItemSchema = z.object({
  id: z.string(),
  department_id: z.string(),
  name: z.string(),
  quantity: z.number(),
  status: z.string().nullable(),
  location: z.string().nullable(),
  last_checked: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  // Added by the tracking migration; optional so the page still renders
  // against a database that hasn't had it applied.
  asset_tag: z.string().nullable().optional(),
  // The label's own number (0365): what its QR code says. Never changes.
  label_code: z.string().nullable().optional(),
  kind: z.enum(['asset', 'consumable']).optional(),
  category: z.string().nullable().optional(),
  brand: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  serial_number: z.string().nullable().optional(),
  // The shelf it is filed on. Added by the categories migration; optional
  // so the page still renders against a database without it.
  category_id: z.string().nullable().optional(),
  item_status: inventoryStatusSchema.optional(),
  item_condition: inventoryConditionSchema.optional(),
  held_by: z.string().nullable().optional(),
  checked_out_at: z.string().nullable().optional(),
  due_back: z.string().nullable().optional(),
  reorder_level: z.number().nullable().optional(),
  last_audited_at: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  estimated_cost: z.union([z.number(), z.string()]).nullable().optional(),
  /** What one of it is — "screw", "box", "metre". The cost is the cost of one. */
  unit: z.string().nullable().optional(),
  product_url: z.string().nullable().optional(),
  holder: z
    .object({ id: z.string(), first_name: z.string(), last_name: z.string() })
    .nullable()
    .optional(),
})
export type InventoryItem = z.infer<typeof inventoryItemSchema>

/** A shelf a team files its inventory on. */
export const inventoryCategorySchema = z.object({
  id: z.string(),
  department_id: z.string(),
  name: z.string(),
  sort_order: z.number(),
})
export type InventoryCategory = z.infer<typeof inventoryCategorySchema>

export const inventoryEventSchema = z.object({
  id: z.string(),
  item_id: z.string(),
  at: z.string(),
  actor_id: z.string().nullable(),
  event_type: z.enum([
    'created',
    'checked_out',
    'checked_in',
    'quantity_adjusted',
    'status_changed',
    'moved',
    'audited',
    'note',
  ]),
  quantity_delta: z.number().nullable(),
  from_value: z.string().nullable(),
  to_value: z.string().nullable(),
  note: z.string().nullable(),
  actor: z
    .object({ id: z.string(), first_name: z.string(), last_name: z.string() })
    .nullable()
    .optional(),
})
export type InventoryEvent = z.infer<typeof inventoryEventSchema>

export const attendanceRowSchema = z.object({
  id: z.string(),
  department_id: z.string(),
  service_id: z.string(),
  expected_count: z.number(),
  actual_count: z.number().nullable(),
  logged_by: z.string().nullable(),
  logged_at: z.string().nullable(),
})
export type AttendanceRow = z.infer<typeof attendanceRowSchema>

export const joinRequestStatusSchema = z.enum(['pending', 'approved', 'declined', 'withdrawn'])
export type JoinRequestStatus = z.infer<typeof joinRequestStatusSchema>

export const joinRequestSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  department_id: z.string(),
  status: joinRequestStatusSchema,
  note: z.string().nullable(),
  created_at: z.string(),
  responded_at: z.string().nullable(),
  granted_type: memberTypeSchema.nullable(),
  /** Why it was declined, where whoever answered said (0465). */
  decline_reason: z.string().nullable().optional(),
  requester: personSummarySchema.extend({ avatar_url: z.string().nullable() }).nullable(),
  department: z.object({ id: z.string(), name: z.string(), color: z.string().nullable() }).nullable(),
})
export type JoinRequest = z.infer<typeof joinRequestSchema>

/**
 * An invitation that was sent, and whether it was ever answered.
 *
 * `accepted_at` is stamped when the address first signs in — not when the
 * mail goes out and not when the row appears — so an invitation with a
 * null there is genuinely still outstanding.
 */
export const invitationSchema = z.object({
  id: z.string(),
  email: z.string(),
  department_id: z.string().nullable(),
  invited_by: z.string().nullable(),
  created_at: z.string(),
  accepted_at: z.string().nullable(),
  inviter: personSummarySchema.nullable(),
  department: z.object({ id: z.string(), name: z.string(), color: z.string().nullable() }).nullable(),
})
export type Invitation = z.infer<typeof invitationSchema>
