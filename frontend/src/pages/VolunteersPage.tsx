import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { supabase } from '../lib/supabaseClient'
import { fetchBirthDates, fullDate } from '../lib/birthDates'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { QueryState } from '../components/QueryState'
import { SearchField } from '../components/SearchField'
import { searchList } from '../lib/searchMatch'
import { ActionButton, Overlay, PageHeader } from '../components/Surface'
import { ActionMenu, type MenuAction } from '../components/ActionMenu'
import { GuestRollCard } from '../components/GuestRollCard'
import { guestsMatching, useGuests } from '../lib/guests'
import { ExportVolunteersDialog } from '../components/ExportVolunteersDialog'
import { InvitationHistory } from '../components/InvitationHistory'
import { InviteDialog } from '../components/InviteDialog'
import { OwnershipTransfer } from '../components/OwnershipTransfer'
import { fetchDepartments, fetchMembersForDepartments } from '../lib/queries'
import { TeamMark } from '../components/TeamMark'
import { teamHeadingStyle } from '../lib/teamGradient'
import { useTeamStyle } from '../lib/useTeamStyle'
import { userRoleSchema, type RoleType, type UserRole } from '../auth/types'
import { useErrorText } from '../lib/useErrorText'
import { Chevron, useExpanded } from '../components/Collapsible'
import { useConfirmAction } from '../components/ConfirmAction'
import { Select, selectPillClasses } from '../components/Select'
import { ROLE_NAME } from '../lib/roleNames'
import { formatPhoneInternational } from '../lib/phone'
import { emergencyRelationLabel } from '../lib/joining'
import { ACCOUNT_BLOCKS_KEY, fetchAccountBlocks, mayBlock, unblockAccount } from '../lib/accountBlocks'
import { BlockAccountDialog } from '../components/BlockAccountDialog'
import { FamilyLinksDialog } from '../components/FamilyLinksDialog'
import { DbsCheckDialog } from '../components/DbsCheckDialog'
import { DBS_STANDING_TEXT, DBS_STANDINGS_KEY, fetchDbsStandings } from '../lib/dbs'
import { useAppSettings } from '../lib/appSettings'
import { useMinors } from '../lib/minors'
import { ageToShow } from '../lib/ownAge'
import { Under18Mark } from '../components/Under18Mark'
import { momentWords } from '../lib/appNotices'
import { MailIcon } from '../components/icons'
import { Named } from '../components/Named'

/**
 * The one section that is open when the page loads.
 *
 * Everybody with a team is filed under it, shut, so the page opens as a
 * list of teams a screen long rather than a hundred cards. Whoever is on
 * no team is the exception, because they are the reason somebody comes to
 * this page: they are waiting to be put somewhere.
 */
const UNATTACHED = 'unattached'

const volunteerSchema = z.object({
  id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  /*
   * Email and phone are the Owner's alone (0126/0127): closed on
   * `profiles` for everybody, filled in from people_contacts() only when
   * the Owner is looking. Carried for the export as much as the page.
   */
  email: z.string().optional(),
  phone: z.string().nullable().optional(),
  /** Who to ring about them (0301): the same people's to see, by the same function. */
  emergency_contact_name: z.string().nullable().optional(),
  emergency_contact_phone: z.string().nullable().optional(),
  /** What that person is to them (0302). */
  emergency_contact_relation: z.string().nullable().optional(),
  dob: z.string().nullable(),
  anniversary: z.string().nullable(),
})
type Volunteer = z.infer<typeof volunteerSchema>

const grantSchema = userRoleSchema.extend({ user_id: z.string() })
type Grant = z.infer<typeof grantSchema>

const contactSchema = z.object({
  id: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  // Absent from a database that has not had 0301 yet.
  emergency_contact_name: z.string().nullable().optional(),
  emergency_contact_phone: z.string().nullable().optional(),
  // And from one that has not had 0302.
  emergency_contact_relation: z.string().nullable().optional(),
})

async function fetchVolunteers(withContacts: boolean): Promise<Volunteer[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, first_name, last_name, anniversary')
    .order('first_name')
  if (error) throw error
  // Dates of birth only where they are the reader's to see — the Owner's
  // and Admins', for the export (birth_dates, 0256; profiles.dob is closed).
  const dates = await fetchBirthDates()
  const people = z
    .array(volunteerSchema.omit({ dob: true }))
    .parse(data)
    .map((p) => ({ ...p, dob: fullDate(dates.get(p.id)) }))
  // Never carried for anybody else, even if a row ever arrived with them.
  if (!withContacts) {
    return people.map(
      ({
        email: _email,
        phone: _phone,
        emergency_contact_name: _name,
        emergency_contact_phone: _ring,
        emergency_contact_relation: _who,
        ...rest
      }) => rest,
    )
  }
  const contacts = await supabase.rpc('people_contacts', { p_ids: null })
  if (contacts.error) throw contacts.error
  const byId = new Map(z.array(contactSchema).parse(contacts.data ?? []).map((c) => [c.id, c]))
  return people.map((p) => {
    const c = byId.get(p.id)
    return c
      ? {
          ...p,
          email: c.email ?? undefined,
          phone: c.phone,
          emergency_contact_name: c.emergency_contact_name ?? null,
          emergency_contact_phone: c.emergency_contact_phone ?? null,
          emergency_contact_relation: c.emergency_contact_relation ?? null,
        }
      : p
  })
}

async function fetchAllGrants(): Promise<Grant[]> {
  const { data, error } = await supabase
    .from('user_roles')
    .select('id, user_id, role_type, department_id, service_id')
  if (error) throw error
  return z.array(grantSchema).parse(data)
}

/** Designation shown per team, in descending authority. */
function designationFor(grants: UserRole[], departmentId: string): string {
  if (grants.some((g) => g.role_type === 'department_head' && g.department_id === departmentId)) {
    return ROLE_NAME.head
  }
  if (grants.some((g) => g.role_type === 'assisting_head' && g.department_id === departmentId)) {
    return ROLE_NAME.assistant
  }
  return ROLE_NAME.member
}

/**
 * Every button on a card: one shape, so a row of them reads as a row.
 *
 * The colour is part of the recipe rather than a class bolted on after
 * it — two `text-…` utilities on one element leave the winner to
 * whichever Tailwind happened to emit last, which is not a thing to
 * decide by luck.
 */
const cardActionBase =
  'tap rounded-full px-3 py-1.5 text-label-md font-medium ring-1 ring-black/8 transition-[background-color,color,box-shadow,opacity,transform] duration-200 ease-[var(--ease-glide)] hover:ring-black/25 dark:ring-white/12 dark:hover:ring-white/30'
const cardActionClasses = `${cardActionBase} text-on-surface`
/** The same button for the thing that takes something away. */
const cardDangerClasses = `${cardActionBase} text-error hover:ring-error/40`

/** Two letters standing in for a face, so each card starts with a mark. */
function initialsOf(v: { first_name: string; last_name: string }): string {
  return `${v.first_name.charAt(0)}${v.last_name.charAt(0)}` || '?'
}

const designationClass: Record<string, string> = {
  [ROLE_NAME.head]: 'bg-status-head/15 text-accent-blue-soft',
  [ROLE_NAME.assistant]: 'bg-status-coordinator/15 text-accent-green-soft',
  [ROLE_NAME.member]: 'bg-surface-container text-on-surface-variant',
}

export function VolunteersPage() {
  const { isAdmin, isSuperAdmin, seesAllTeams, ownerId, session } = useAuth()
  // Everything on this page is the church's to grant (Settings › Access &
  // Privileges): opening it, inviting, removing an account — and, since
  // 0277, giving out roles, making and unmaking Admins, and seeing
  // people's contact details. Each button asks for its own row.
  const { can } = usePermissions()
  const opensPage = seesAllTeams || can('page.volunteers')
  const givesRoles = can('people.roles')
  const makesAdmins = can('people.admins')
  const removesAdmins = can('people.unadmin')
  const seesContacts = can('people.contacts')
  const serviceDays = useAppSettings().service_retention_days
  // Blocking an account without removing it (0279).
  const blocksPeople = can('people.block')
  // Linking two accounts as family for them (0319): Admins and the Owner out of the box.
  const linksFamilies = can('people.family')
  // Everybody's DBS, and marking one verified (0324): whoever holds people.compliance, Admins and Pastors out of the box.
  const checksDbs = can('people.compliance')
  const dbsStandings = useQuery({ queryKey: DBS_STANDINGS_KEY, queryFn: fetchDbsStandings, enabled: checksDbs })
  // Who is under 18, for a reader the database tells (people.minors, 0321): nobody otherwise.
  const minors = useMinors()
  const { teamStyle } = useTeamStyle()
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [confirmingRemoval, setConfirmingRemoval] = useState<Volunteer | null>(null)
  const [transferTo, setTransferTo] = useState<Volunteer | null>(null)
  const [blocking, setBlocking] = useState<Volunteer | null>(null)
  const [familyOf, setFamilyOf] = useState<Volunteer | null>(null)
  const [dbsOf, setDbsOf] = useState<Volunteer | null>(null)
  const [exporting, setExporting] = useState(false)
  const [inviting, setInviting] = useState(false)
  /** The cards opened on a phone, one place on the page each: somebody on two teams has two. */
  const [openCards, setOpenCards] = useState<ReadonlySet<string>>(new Set())
  const toggleCard = (key: string) =>
    setOpenCards((was) => {
      const next = new Set(was)
      if (!next.delete(key)) next.add(key)
      return next
    })

  // The guest list, for the search box: read here, above every early return, and shared with the Guests card.
  const guestRoll = useGuests()
  const volunteersQuery = useQuery({
    queryKey: ['volunteers', seesContacts],
    queryFn: () => fetchVolunteers(seesContacts),
    // Whoever the page opens to reads it — Overwatch too, where its room
    // leaves it open (0187); each action on it is its own row.
    enabled: opensPage,
  })
  const departmentsQuery = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments, enabled: opensPage })
  const grantsQuery = useQuery({ queryKey: ['all-user-roles'], queryFn: fetchAllGrants, enabled: opensPage })

  const allDeptIds = useMemo(() => (departmentsQuery.data ?? []).map((d) => d.id), [departmentsQuery.data])
  const membersQuery = useQuery({
    queryKey: ['volunteer-memberships', allDeptIds],
    queryFn: () => fetchMembersForDepartments(allDeptIds),
    enabled: opensPage && allDeptIds.length > 0,
  })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['all-user-roles'] })
    queryClient.invalidateQueries({ queryKey: ['user-roles'] })
  }

  const grantRole = useMutation({
    mutationFn: async ({
      userId,
      roleType,
      departmentId,
    }: {
      userId: string
      roleType: RoleType
      departmentId: string | null
    }) => {
      const { error } = await supabase
        .from('user_roles')
        .insert({ user_id: userId, role_type: roleType, department_id: departmentId })
      if (error) throw error
    },
    onSuccess: () => {
      setError(null)
      refresh()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not grant that role.')),
  })

  const revokeRole = useMutation({
    mutationFn: async (grantId: string) => {
      const { error } = await supabase.from('user_roles').delete().eq('id', grantId)
      if (error) throw error
    },
    onSuccess: () => {
      setError(null)
      refresh()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not remove that role.')),
  })

  // Putting somebody on a team from here, so a Church Member waiting under
  /*
   * Finding somebody. The page files everybody under their teams, shut, so
   * finding one person meant opening team after team until they turned up.
   * What is typed is kept in the address (`?q=`), so the search over
   * everything can open this page on a person, and a reload keeps it.
   */
  const [params, setParams] = useSearchParams()
  const typed = params.get('q') ?? ''
  const setTyped = (next: string) => {
    const kept = new URLSearchParams(params)
    if (next) kept.set('q', next)
    else kept.delete('q')
    setParams(kept, { replace: true })
  }
  // The guest list is at the foot of a long page: a link that names it goes to it.
  const { hash } = useLocation()
  const rosterKnown = volunteersQuery.isSuccess
  useEffect(() => {
    if (hash === '#guests' && rosterKnown) document.getElementById('guests')?.scrollIntoView?.({ block: 'start' })
  }, [hash, rosterKnown])

  // "Not on a team yet" can be placed without hunting for their email on
  // the team's own page. Once they are on it, Make head appears.
  const [placeIn, setPlaceIn] = useState<Record<string, string>>({})
  const addToTeam = useMutation({
    mutationFn: async ({ userId, departmentId }: { userId: string; departmentId: string }) => {
      const { error } = await supabase
        .from('department_members')
        .insert({ user_id: userId, department_id: departmentId, member_type: 'core' })
      if (error) throw error
    },
    onSuccess: (_d, vars) => {
      setError(null)
      setPlaceIn((s) => ({ ...s, [vars.userId]: '' }))
      queryClient.invalidateQueries({ queryKey: ['volunteer-memberships'] })
      queryClient.invalidateQueries({ queryKey: ['department-members'] })
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not add them to that team.')),
  })

  // Who is blocked. The table answers only for somebody who may block, so
  // nobody else is asked, and for them no card says anything about it.
  const blocksQuery = useQuery({
    queryKey: ACCOUNT_BLOCKS_KEY,
    queryFn: fetchAccountBlocks,
    enabled: opensPage && blocksPeople,
  })

  const unblock = useMutation({
    mutationFn: unblockAccount,
    onSuccess: () => {
      setError(null)
      queryClient.invalidateQueries({ queryKey: ACCOUNT_BLOCKS_KEY })
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not unblock that account.')),
  })

  const removeVolunteer = useMutation({
    mutationFn: async (userId: string) => {
      // Deleting the auth user is what actually removes someone —
      // everything else hangs off it by cascade. The browser has no
      // rights over auth.users, so this goes through a guarded function.
      const { error } = await supabase.rpc('admin_delete_user', { target_user_id: userId })
      if (error) throw error
    },
    onSuccess: () => {
      setConfirmingRemoval(null)
      setError(null)
      queryClient.invalidateQueries({ queryKey: ['volunteers'] })
      queryClient.invalidateQueries({ queryKey: ['all-user-roles'] })
      queryClient.invalidateQueries({ queryKey: ['volunteer-memberships'] })
    },
    onError: (err: unknown) =>
      setError(errorText(err, 'Could not remove that person.')),
  })

  /*
   * Which sections are open. `isToggled` means "somebody has touched
   * this", not "open" — what a section does on its own depends on which
   * one it is, and a single set of ids cannot carry both facts.
   */
  const { isExpanded: isToggled, toggle: toggleSection } = useExpanded()
  const { ask, dialog } = useConfirmAction()
  const sectionOpen = (id: string) => (id === UNATTACHED) !== isToggled(id)

  // The route's own gate (PageGate) has waited for the grid already.
  if (!opensPage) return <Navigate to="/" replace />

  const grants = grantsQuery.data ?? []
  const memberships = membersQuery.data ?? []
  const departments = departmentsQuery.data ?? []
  const deptById = new Map(departments.map((d) => [d.id, d]))
  const blockOf = new Map((blocksQuery.data ?? []).map((b) => [b.user_id, b]))
  const nameOf = new Map((volunteersQuery.data ?? []).map((p) => [p.id, `${p.first_name} ${p.last_name}`.trim()]))

  const isLoading =
    volunteersQuery.isLoading || departmentsQuery.isLoading || grantsQuery.isLoading || membersQuery.isLoading
  const loadError = volunteersQuery.error || departmentsQuery.error || grantsQuery.error || membersQuery.error

  // Who belongs to each team, in the order a rota is read: the head, then
  // an assisting head, then core members, then guests — alphabetically
  // within each tier.
  const tierOf = (personGrants: Grant[], deptId: string, memberType?: string) => {
    if (personGrants.some((g) => g.role_type === 'department_head' && g.department_id === deptId)) return 0
    if (personGrants.some((g) => g.role_type === 'assisting_head' && g.department_id === deptId)) return 1
    return memberType === 'guest' ? 3 : 2
  }

  const volunteers = volunteersQuery.data ?? []
  const me = volunteers.find((v) => v.id === session?.user.id)

  const teamGroups = [...departments]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((dept) => {
      const people = volunteers
        .map((v) => {
          const personGrants = grants.filter((g) => g.user_id === v.id)
          const membership = memberships.find(
            (m) => m.user_id === v.id && m.department_id === dept.id,
          )
          const leads = personGrants.some(
            (g) =>
              g.department_id === dept.id &&
              (g.role_type === 'department_head' || g.role_type === 'assisting_head'),
          )
          if (!membership && !leads) return null
          return { volunteer: v, tier: tierOf(personGrants, dept.id, membership?.member_type) }
        })
        .filter((x): x is { volunteer: Volunteer; tier: number } => x !== null)
        .sort((a, b) => a.tier - b.tier || a.volunteer.first_name.localeCompare(b.volunteer.first_name))
      return { dept, people }
    })
    .filter((g) => g.people.length > 0)

  const unattached = volunteers.filter(
    (v) =>
      !memberships.some((m) => m.user_id === v.id) &&
      !grants.some(
        (g) =>
          g.user_id === v.id &&
          (g.role_type === 'department_head' || g.role_type === 'assisting_head'),
      ),
  )

  // An Admin on no team isn't a volunteer waiting to be placed — they run
  // the church's account. Filing them under "Not on a team yet" read as an
  // oversight to be corrected, so they get their own heading. Ownership
  // carries Admin whether or not a grant row says so.
  const holdsAppWideAdmin = (v: Volunteer) =>
    v.id === ownerId || grants.some((g) => g.user_id === v.id && g.role_type === 'admin')
  const adminsOnNoTeam = unattached.filter(holdsAppWideAdmin)
  // Overwatch on no team watches every team rather than waiting to join
  // one, so it is not filed under "Not on a team yet" either (0187).
  const holdsOverwatch = (v: Volunteer) => grants.some((g) => g.user_id === v.id && g.role_type === 'overwatch')
  const overwatchOnNoTeam = unattached.filter((v) => !holdsAppWideAdmin(v) && holdsOverwatch(v))
  const onNoTeam = unattached.filter((v) => !holdsAppWideAdmin(v) && !holdsOverwatch(v))

  /*
   * What somebody is found by: their name first; then the teams they are
   * on and what they are on each; then their standing; and, for whoever
   * holds contact details (they are only in the data then), an email
   * address, a telephone number, or who to ring about them.
   */
  const searching = typed.trim().length > 0
  // The same box looks through the guest list (the card under the teams), which shares that read.
  const guestsFound = searching ? guestsMatching(guestRoll.data ?? [], typed).length : 0
  const found = searching
    ? searchList(typed, volunteers, (v) => {
        const mine = grants.filter((g) => g.user_id === v.id)
        const teamIds = new Set([
          ...memberships.filter((m) => m.user_id === v.id).map((m) => m.department_id),
          ...mine.map((g) => g.department_id).filter((id): id is string => !!id),
        ])
        const teams = [...teamIds].map((id) => `${deptById.get(id)?.name ?? ''} ${designationFor(mine, id)}`).join(' ')
        const standing = [
          v.id === ownerId ? 'Owner Admin' : '',
          mine.some((g) => g.role_type === 'admin') ? 'Admin' : '',
          mine.some((g) => g.role_type === 'overwatch') ? 'Overwatch' : '',
          mine.some((g) => g.role_type === 'pastor') ? 'Pastor' : '',
          blockOf.has(v.id) ? 'Blocked' : '',
          teamIds.size === 0 ? 'No team' : '',
        ].join(' ')
        return [
          { text: `${v.first_name} ${v.last_name}`, weight: 3 },
          { text: teams, weight: 1.5 },
          { text: standing, weight: 1.5 },
          { text: `${v.email ?? ''} ${v.phone ?? ''}`, weight: 1 },
          { text: `${v.emergency_contact_name ?? ''} ${v.emergency_contact_phone ?? ''}`, weight: 0.5 },
        ]
      })
    : []

  /** One person's card. The signed-in user's own is tinted and pinned at
   *  the top, and appears again under each team they're on. */
  function renderCard(v: Volunteer, where: string) {
    const highlight = v.id === me?.id
    // On a phone a card is a row until it is opened; from `sm` up it is always whole.
    const cardKey = `${where}-${v.id}`
    const open = openCards.has(cardKey)
    const detailsId = `person-${cardKey}`
    const myGrants = grants.filter((g) => g.user_id === v.id)
    const adminGrant = myGrants.find((g) => g.role_type === 'admin')
    const overwatchGrant = myGrants.find((g) => g.role_type === 'overwatch')
    const pastorGrant = myGrants.find((g) => g.role_type === 'pastor')
    const isOwner = v.id === ownerId
    // Ownership carries Admin whether or not a grant row says so, so the
    // owner never shows a "Make admin" button that would do nothing.
    const holdsAdmin = !!adminGrant || isOwner
    const myMemberships = memberships.filter((m) => m.user_id === v.id)
    const core = myMemberships.filter((m) => m.member_type === 'core')
    const guest = myMemberships.filter((m) => m.member_type === 'guest')

    // Teams they lead but may not be a member of still belong here.
    const ledDeptIds = myGrants
      .filter((g) => g.role_type === 'department_head' || g.role_type === 'assisting_head')
      .map((g) => g.department_id)
      .filter((id): id is string => !!id)
    const shownDeptIds = [...new Set([...core.map((m) => m.department_id), ...ledDeptIds])]
    // Whether the foot of the card has anything on it at all. An account
    // nobody present can act on shouldn't grow an empty bar for it.
    const canManageAdmin = (!holdsAdmin && (givesRoles || makesAdmins || isAdmin)) || (holdsAdmin && !isOwner && (removesAdmins || isSuperAdmin))
    const canRemove =
      can('people.remove') && v.id !== session?.user.id && !isOwner && (!holdsAdmin || isSuperAdmin)
    // Blocked, as far as this viewer is told (only whoever may block is).
    const block = blockOf.get(v.id)
    const shownAge = ageToShow(v.dob)
    const canBlock = mayBlock({
      hasRight: blocksPeople,
      viewerId: session?.user.id,
      viewerIsOwner: isSuperAdmin,
      targetId: v.id,
      targetIsOwner: isOwner,
      targetIsAdmin: holdsAdmin,
    })

    return (
      <li
        key={v.id}
        className={`overflow-hidden rounded-[var(--radius-card)] hairline ${
          highlight ? 'bg-secondary/5 shadow-[inset_0_0_0_1px_var(--color-secondary)]' : 'bg-surface-lowest'
        }`}
      >
        {/* Who this is. The name is the loudest thing on the card and the
            only thing at that size, so a page of forty people can be
            scanned down the left edge rather than read. Everything else —
            what they hold, what you may do about it — is quieter and
            lower, in its own band. */}
        {/*
          One column beside the initials, read top to bottom: the name and
          what they are across the whole app, then how to reach them.

          It used to be three things in a row (initials, name, badges) with
          the badges refusing to shrink. On a phone that left the name a
          strip to wrap in and the email a dozen characters before its
          ellipsis, which is the one thing on the card somebody copies. The
          badges now wrap under the name when there is no room beside it,
          and the email breaks rather than hides.
        */}
        <div className={`flex items-start gap-3 sm:p-5 sm:pb-4 ${open ? 'p-4' : 'p-3'}`}>
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised font-mono text-label-md text-on-surface-variant"
          >
            {initialsOf(v)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              {/* The name opens everything on record about them (pages/PersonPage), as far as the reader's rights go. */}
              <Link
                to={`/volunteers/${v.id}`}
                className="min-w-0 break-words text-headline-sm font-medium text-on-surface underline-offset-4 hover:underline"
              >
                <Named text={`${v.first_name} ${v.last_name}`} id={v.id} />
              </Link>
              {minors.has(v.id) && <Under18Mark />}
              {v.id === session?.user.id && (
                <span className="shrink-0 rounded-full bg-secondary/15 px-2 py-0.5 font-mono text-label-sm text-accent-blue-soft">
                  You
                </span>
              )}
              {/* What they are across the whole app, not on any one team. */}
              {(isOwner || holdsAdmin || overwatchGrant || pastorGrant || block) && (
                <span className="flex shrink-0 flex-wrap items-center gap-1.5 sm:ml-auto">
                  {block && (
                    <span className="rounded-full bg-error-container px-3 py-1 font-mono text-label-sm text-on-error-container">
                      Blocked
                    </span>
                  )}
                  {isOwner && (
                    <span className="rounded-full bg-secondary px-3 py-1 font-mono text-label-sm text-on-secondary">
                      Owner
                    </span>
                  )}
                  {holdsAdmin && (
                    <span className="rounded-full bg-primary px-3 py-1 font-mono text-label-sm text-on-primary">
                      Admin
                    </span>
                  )}
                  {overwatchGrant && (
                    <span className="rounded-full bg-[color-mix(in_oklab,var(--color-accent-indigo)_22%,transparent)] px-3 py-1 font-mono text-label-sm text-accent-indigo-soft">
                      Overwatch
                    </span>
                  )}
                  {pastorGrant && (
                    <span className="rounded-full bg-[color-mix(in_oklab,var(--color-accent-indigo)_22%,transparent)] px-3 py-1 font-mono text-label-sm text-accent-indigo-soft">
                      Pastor
                    </span>
                  )}
                </span>
              )}
            </div>
            {!open && (
              <p className="mt-0.5 text-body-sm text-on-surface-variant [overflow-wrap:anywhere] sm:hidden">
                {[
                  ...shownDeptIds.map((id) => {
                    const standing = designationFor(myGrants, id)
                    return `${deptById.get(id)?.name ?? 'Unknown team'}${standing === ROLE_NAME.member ? '' : ` (${standing})`}`
                  }),
                  ...guest.map((m) => `${deptById.get(m.department_id)?.name ?? 'Unknown team'} (Guest)`),
                ].join(', ') || 'Not on a team yet'}
              </p>
            )}
            <div className={`mt-1 flex-wrap items-baseline gap-x-3 gap-y-0.5 sm:flex ${open ? 'flex' : 'hidden'}`}>
              {/* How old they are, for whoever is sent dates of birth (people.ages): the date
                  comes back empty for anybody else, and then nothing is drawn. A date that
                  cannot be theirs (born today) is said to need correcting, not shown as 0. */}
              {shownAge && 'age' in shownAge && (
                <span className="whitespace-nowrap text-body-sm text-on-surface-variant">Age {shownAge.age}</span>
              )}
              {shownAge && 'wrong' in shownAge && (
                <span className="text-body-sm text-error">Date of birth to correct</span>
              )}
              {/* For whoever the grid gives contact details: nobody else is sent it. */}
              {seesContacts && v.email && (
                <span className="min-w-0 text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">{v.email}</span>
              )}
              {/* Who to ring about them (0301): wanted on a phone, in a hurry, so the number is a link that dials. */}
              {seesContacts && v.emergency_contact_phone && (
                <span className="min-w-0 text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">
                  In an emergency: {v.emergency_contact_name || 'their contact'}
                  {/* Who is being rung (0302): said before the number, because it changes what is said. */}
                  {emergencyRelationLabel(v.emergency_contact_relation)
                    ? ` (${emergencyRelationLabel(v.emergency_contact_relation)!.toLowerCase()})`
                    : ''}
                  ,{' '}
                  <a
                    href={`tel:${v.emergency_contact_phone}`}
                    className="whitespace-nowrap text-accent-blue-soft hover:text-on-surface"
                  >
                    {formatPhoneInternational(v.emergency_contact_phone)}
                  </a>
                </span>
              )}
              {/* The same page, said in words: a name does not look like something to press. */}
              <Link
                to={`/volunteers/${v.id}`}
                aria-label={`Full profile of ${v.first_name} ${v.last_name}`}
                className="shrink-0 whitespace-nowrap text-label-md text-accent-blue-soft hover:text-on-surface"
              >
                Full profile
              </Link>
              {/* Everything they can open and do, and why: Access & Privileges › By person. */}
              {can('app.permissions') && (
                <Link
                  to={`/settings/access?tab=person&person=${v.id}`}
                  aria-label={`What ${v.first_name} ${v.last_name} can do`}
                  className="shrink-0 whitespace-nowrap text-label-md text-accent-blue-soft hover:text-on-surface"
                >
                  What they can do
                </Link>
              )}
            </div>
            {/* For whoever may block: when, by whom, and the note they left themselves. */}
            {block && (
              <p className={`mt-1 text-label-md text-on-surface-variant [overflow-wrap:anywhere] sm:block ${open ? '' : 'hidden'}`}>
                Blocked {momentWords(block.blocked_at)}
                {block.blocked_by && nameOf.get(block.blocked_by) ? ` by ${nameOf.get(block.blocked_by)}` : ''}
                {block.reason ? `: ${block.reason}` : ''}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={detailsId}
            aria-label={`Details of ${v.first_name} ${v.last_name}`}
            onClick={() => toggleCard(cardKey)}
            className="tap -my-0.5 -mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-on-surface-variant sm:hidden"
          >
            <Chevron open={open} />
          </button>
        </div>

        <div id={detailsId} className={`sm:block ${open ? '' : 'hidden'}`}>
        <div className="grid grid-cols-1 gap-px bg-border-subtle sm:grid-cols-2">
          <div className="bg-surface-lowest p-5">
            <div className="font-mono text-label-sm text-on-surface-faint">
              Core teams
            </div>
            {shownDeptIds.length === 0 ? (
              <p className="mt-2 text-body-sm text-on-surface-variant">Not on a team yet.</p>
            ) : (
              <ul className="mt-2.5 flex flex-col gap-2">
                {shownDeptIds.map((deptId) => {
                  const dept = deptById.get(deptId)
                  const designation = designationFor(myGrants, deptId)
                  const leadGrant = myGrants.find(
                    (g) =>
                      g.department_id === deptId &&
                      (g.role_type === 'department_head' || g.role_type === 'assisting_head'),
                  )
                  return (
                    /* The team, then what they are on it, then what can be
                       done about that — three things that used to run
                       together as one line of blue words. The standing is
                       a badge, the actions are buttons, and the buttons
                       sit off to the right where the next row's do. */
                    <li
                      key={deptId}
                      className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-[var(--radius-chip)] bg-raised px-3 py-2"
                    >
                      <TeamMark color={dept?.color ?? null} />
                      {/* Room of its own, so the badge and the buttons go to a
                          second line before the name is squeezed, and a long
                          name wraps: "Media & Live…" told nobody which team. */}
                      <span className="min-w-[8.5rem] flex-1 break-words text-body-sm font-medium text-on-surface">
                        {dept?.name ?? 'Unknown team'}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-label-sm ${designationClass[designation]}`}
                      >
                        {designation}
                      </span>
                      {!givesRoles ? null : leadGrant ? (
                        <button
                          onClick={() =>
                            ask({
                              title: `Step ${v.first_name} down from leading ${
                                dept?.name ?? 'this team'
                              }?`,
                              body: 'They stay on the team as a member, but lose everything a head can see and change.',
                              confirmLabel: 'Step down',
                              onConfirm: () => revokeRole.mutate(leadGrant.id),
                            })
                          }
                          className={`${cardDangerClasses} shrink-0`}
                        >
                          Step down
                        </button>
                      ) : (
                        <span className="flex shrink-0 flex-wrap gap-1.5">
                          <button
                            onClick={() =>
                              grantRole.mutate({
                                userId: v.id,
                                roleType: 'department_head',
                                departmentId: deptId,
                              })
                            }
                            className={cardActionClasses}
                          >
                            Make head
                          </button>
                          <button
                            onClick={() =>
                              grantRole.mutate({
                                userId: v.id,
                                roleType: 'assisting_head',
                                departmentId: deptId,
                              })
                            }
                            className={cardActionClasses}
                          >
                            Make assisting
                          </button>
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="bg-surface-lowest p-5">
            <div className="font-mono text-label-sm text-on-surface-faint">
              Guest teams
            </div>
            {guest.length === 0 ? (
              <p className="mt-2 text-body-sm text-on-surface-variant">None.</p>
            ) : (
              <ul className="mt-2.5 flex flex-col gap-2">
                {guest.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center gap-2 rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-body-sm"
                  >
                    <TeamMark color={deptById.get(m.department_id)?.color ?? null} />
                    <span className="min-w-0 break-words font-medium text-on-surface">
                      {deptById.get(m.department_id)?.name ?? 'Unknown team'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* What an Admin can do to this account, all together at the foot
            of the card rather than tucked in beside the name. Nothing here
            is reversible by the person it happens to, so it reads as a row
            of decisions and not as part of the heading. */}
        {(canManageAdmin || canRemove || canBlock || linksFamilies || checksDbs) && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle px-5 py-3">
            {(() => {
              const onTeams = new Set(memberships.filter((m) => m.user_id === v.id).map((m) => m.department_id))
              const open = (departmentsQuery.data ?? []).filter((d) => !onTeams.has(d.id))
              // Putting somebody on any team at all is an Admin's, as it was.
              if (!isAdmin || open.length === 0) return null
              const chosen = placeIn[v.id] ?? ''
              return (
                <span className="mr-auto flex flex-wrap items-center gap-2">
                  <Select
                    value={chosen}
                    onChange={(id) => setPlaceIn((s) => ({ ...s, [v.id]: id }))}
                    aria-label={`Team to add ${v.first_name} to`}
                    placeholder="Add to a team…"
                    className={selectPillClasses}
                    options={open.map((d) => ({ value: d.id, label: d.name }))}
                  />
                  {chosen && (
                    <button
                      onClick={() => addToTeam.mutate({ userId: v.id, departmentId: chosen })}
                      disabled={addToTeam.isPending}
                      className={cardActionClasses}
                    >
                      Add
                    </button>
                  )}
                </span>
              )
            })()}
            {/* Family, DBS and the menu stay together on one line, at the end. */}
            <span className="ml-auto flex items-center gap-2">
            {/* Their husband or wife, children, parents, brothers and sisters
                on the app, linked for them (0319, 0328). On everybody's
                card, your own included. */}
            {linksFamilies && (
              <button
                onClick={() => {
                  setError(null)
                  setFamilyOf(v)
                }}
                aria-label={`Family of ${v.first_name} ${v.last_name}`}
                className={cardActionClasses}
              >
                Family
              </button>
            )}
            {/* Their DBS (0324): what a check needs, and where it is marked
                verified. The button says where they stand, so who is still to
                check can be read down the page without opening each one. */}
            {checksDbs && (
              <button
                onClick={() => {
                  setError(null)
                  setDbsOf(v)
                }}
                aria-label={`DBS of ${v.first_name} ${v.last_name}: ${dbsStandings.data ? DBS_STANDING_TEXT[dbsStandings.data[v.id] ?? 'unanswered'] : 'DBS'}`}
                className={cardActionClasses}
              >
                {dbsStandings.data ? DBS_STANDING_TEXT[dbsStandings.data[v.id] ?? 'unanswered'] : 'DBS'}
              </button>
            )}
            {/* The decisions about the account itself — a standing given or taken away,
                ownership, a block, removal — are rare and weighty, so they wait behind one
                menu per person instead of seven buttons on every card (the design pass,
                12 December 2026). Each still asks before it does anything. */}
            {(() => {
              const name = `${v.first_name} ${v.last_name}`
              const actions: MenuAction[] = [
                ...(!holdsAdmin && makesAdmins
                  ? [{ label: 'Make admin', onSelect: () => grantRole.mutate({ userId: v.id, roleType: 'admin', departmentId: null }) }]
                  : []),
                // Overwatch (0187): sees every team, changes almost nothing. An Admin already sees everything.
                ...(givesRoles && !holdsAdmin && !overwatchGrant
                  ? [
                      {
                        label: 'Make Overwatch',
                        hint: 'Sees every team, changes almost nothing',
                        onSelect: () =>
                          ask({
                            title: `Make ${name} Overwatch?`,
                            body: 'They will see every team — rotas, availability, checklists, chats, debriefs and issues — and change almost nothing. What they may post or raise is in Settings › Overwatch.',
                            confirmLabel: 'Make Overwatch',
                            onConfirm: () => grantRole.mutate({ userId: v.id, roleType: 'overwatch', departmentId: null }),
                          }),
                      },
                    ]
                  : []),
                ...(givesRoles && overwatchGrant
                  ? [
                      {
                        label: 'Remove Overwatch',
                        tone: 'danger' as const,
                        onSelect: () =>
                          ask({
                            title: `Remove Overwatch from ${name}?`,
                            body: 'They keep their account and their own teams, and stop seeing everybody else’s.',
                            confirmLabel: 'Remove Overwatch',
                            onConfirm: () => revokeRole.mutate(overwatchGrant.id),
                          }),
                      },
                    ]
                  : []),
                // Pastor (0197): reads the private prayer requests.
                ...(givesRoles && !pastorGrant
                  ? [
                      {
                        label: 'Make Pastor',
                        hint: 'Reads private prayer requests, giving, claims and more',
                        onSelect: () =>
                          ask({
                            title: `Make ${name} a Pastor?`,
                            body: 'They will read the private prayer requests sent to the pastors, see who wrote anonymous ones, and can take down any request. They can also decide expense claims with their bank details, see and keep giving records, see visa and DBS details, families, guest pastors, everybody’s call requests and the staff rota with its holidays and sick days, and keep a diary. The Owner sets what a Pastor may do in Access & Privileges.',
                            confirmLabel: 'Make Pastor',
                            onConfirm: () => grantRole.mutate({ userId: v.id, roleType: 'pastor', departmentId: null }),
                          }),
                      },
                    ]
                  : []),
                ...(givesRoles && pastorGrant
                  ? [
                      {
                        label: 'Remove Pastor',
                        tone: 'danger' as const,
                        onSelect: () =>
                          ask({
                            title: `Remove Pastor from ${name}?`,
                            body: 'They stop reading private prayer requests, and lose everything else being a Pastor gave them: expense claims, giving, DBS and visa details, families, guest pastors, calls and the staff rota. Their own requests and teams stay as they are.',
                            confirmLabel: 'Remove Pastor',
                            onConfirm: () => revokeRole.mutate(pastorGrant.id),
                          }),
                      },
                    ]
                  : []),
                // Taking Admin away is the Owner's and every Admin's out of the box (0361), unless the grid says No;
                // never your own, and never one Admin over another without that right.
                ...(holdsAdmin && removesAdmins && !isOwner && adminGrant && v.id !== session?.user.id
                  ? [
                      {
                        label: 'Remove admin',
                        tone: 'danger' as const,
                        onSelect: () =>
                          ask({
                            title: `Remove Admin from ${name}?`,
                            body: 'They keep their account and their teams, but lose every app-wide privilege.',
                            confirmLabel: 'Remove admin',
                            onConfirm: () => revokeRole.mutate(adminGrant.id),
                          }),
                      },
                    ]
                  : []),
                ...(holdsAdmin && isSuperAdmin && !isOwner
                  ? [
                      {
                        label: 'Transfer ownership',
                        onSelect: () => {
                          setError(null)
                          setTransferTo(v)
                        },
                      },
                    ]
                  : []),
                ...(canBlock && !block
                  ? [
                      {
                        label: 'Block',
                        tone: 'danger' as const,
                        hint: 'Stops them using the app until unblocked',
                        onSelect: () => {
                          setError(null)
                          setBlocking(v)
                        },
                      },
                    ]
                  : []),
                ...(canBlock && block
                  ? [
                      {
                        label: 'Unblock',
                        disabled: unblock.isPending,
                        onSelect: () =>
                          ask({
                            title: `Unblock ${name}?`,
                            body: 'They can use the app again straight away, exactly as they could before.',
                            confirmLabel: 'Unblock',
                            onConfirm: () => unblock.mutate(v.id),
                          }),
                      },
                    ]
                  : []),
                ...(canRemove
                  ? [
                      {
                        label: 'Remove',
                        tone: 'danger' as const,
                        hint: 'Deletes their account',
                        onSelect: () => {
                          setError(null)
                          setConfirmingRemoval(v)
                        },
                      },
                    ]
                  : []),
              ]
              return actions.length > 0 ? <ActionMenu label={name} actions={actions} /> : null
            })()}
            </span>
          </div>
        )}
        </div>
      </li>
    )
  }

  return (
    <div>
      <PageHeader
        title="Volunteers"
        description="The teams they're on, and what they're allowed to do. Roles granted here control what each person can see and change."
        action={
          <span className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <ActionButton tone="quiet" onClick={() => setExporting(true)} disabled={isLoading} data-tour="people-export">
                Export
              </ActionButton>
            )}
            {/* Somebody has to be told the app exists before they can appear
                on this page at all — which is exactly the page you are on
                when you notice they are missing. */}
            {can('people.invite') && (
              <ActionButton onClick={() => setInviting(true)} glyph={<MailIcon aria-hidden="true" width={16} height={16} />} data-tour="people-invite">
                Invite
              </ActionButton>
            )}
          </span>
        }
      />

      <InviteDialog
        open={inviting}
        onClose={() => setInviting(false)}
        departments={departments}
      />

      {exporting && (
        <ExportVolunteersDialog
          departments={departments}
          people={volunteers}
          memberships={memberships}
          grants={grants}
          adminIds={new Set(grants.filter((g) => g.role_type === 'admin').map((g) => g.user_id))}
          ownerId={ownerId}
          isOwner={isSuperAdmin}
          seesContacts={seesContacts}
          seesCompliance={can('people.compliance')}
          seesSetup={can('people.onboard')}
          seesBlocks={blocksPeople}
          seesMinors={can('people.minors')}
          serviceDays={serviceDays}
          onClose={() => setExporting(false)}
        />
      )}

      {error && (
        <p className="mt-4 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">{error}</p>
      )}

      <div className="mt-6">
        <OwnershipTransfer />
      </div>

      <QueryState
        isLoading={isLoading}
        error={loadError}
        isEmpty={volunteersQuery.data?.length === 0}
        emptyMessage="Nobody has signed up yet."
      >
        <SearchField
          className="mt-6"
          value={typed}
          onChange={setTyped}
          label="Find somebody"
          placeholder={seesContacts ? 'Find somebody: name, email, phone or team' : 'Find somebody: name or team'}
          status={
            searching
              ? found.length === 0 && guestsFound === 0
                ? `Nobody matches “${typed.trim()}”. Try fewer letters.`
                : [
                    found.length > 0 ? `${found.length} ${found.length === 1 ? 'person' : 'people'} found` : null,
                    // The people without an account are in their own list, further down, which opens on them.
                    guestsFound > 0 ? `${guestsFound} on the guest list, below` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')
              : null
          }
        />

        {/* While somebody is being looked for the teams step aside: each
            person once, best match first, with everything on their card. */}
        {searching && found.length > 0 && (
          <ul data-testid="volunteers-found" className="mt-4 flex flex-col gap-2 sm:gap-4">
            {found.map((v) => renderCard(v, 'found'))}
          </ul>
        )}

        {!searching && (
        <div className="mt-6 flex flex-col gap-8">
          {me && <ul className="flex flex-col gap-4">{renderCard(me, 'me')}</ul>}

          {teamGroups.map(({ dept, people }) => (
            <section key={dept.id}>
              {/* The team's colour runs the width of the heading rather
                  than sitting in a mark beside it: with a page this long,
                  what tells you a new team has started is a band, not a
                  6px spine. */}
              <button
                type="button"
                onClick={() => toggleSection(dept.id)}
                aria-expanded={sectionOpen(dept.id)}
                aria-controls={`volunteers-${dept.id}`}
                className="tap flex w-full items-center gap-2 rounded-t-[var(--radius-chip)] border-b px-3 py-2 text-left"
                style={teamHeadingStyle(dept.color, teamStyle)}
              >
                <TeamMark color={dept.color} />
                <h2 className="min-w-0 break-words text-headline-md">{dept.name}</h2>
                <span className="shrink-0 whitespace-nowrap font-mono text-label-sm text-on-surface-variant">
                  {people.length} {people.length === 1 ? 'person' : 'people'}
                </span>
                <span className="ml-auto shrink-0">
                  <Chevron open={sectionOpen(dept.id)} />
                </span>
              </button>
              <ul
                id={`volunteers-${dept.id}`}
                hidden={!sectionOpen(dept.id)}
                className="mt-4 flex flex-col gap-2 sm:gap-4"
              >
                {people.map(({ volunteer }) => renderCard(volunteer, dept.id))}
              </ul>
            </section>
          ))}

          {adminsOnNoTeam.length > 0 && (
            <section>
              <button
                type="button"
                onClick={() => toggleSection('admins')}
                aria-expanded={sectionOpen('admins')}
                aria-controls="volunteers-admins"
                className="tap flex w-full items-center gap-2 border-b border-border-subtle pb-2 text-left"
              >
                <h2 className="text-headline-md">Admins</h2>
                <span className="font-mono text-label-sm text-on-surface-variant">
                  {adminsOnNoTeam.length}
                </span>
                <span className="ml-auto">
                  <Chevron open={sectionOpen('admins')} />
                </span>
              </button>
              <ul
                id="volunteers-admins"
                hidden={!sectionOpen('admins')}
                className="mt-4 flex flex-col gap-2 sm:gap-4"
              >
                {adminsOnNoTeam.map((v) => renderCard(v, 'admins'))}
              </ul>
            </section>
          )}

          {overwatchOnNoTeam.length > 0 && (
            <section>
              <button
                type="button"
                onClick={() => toggleSection('overwatch')}
                aria-expanded={sectionOpen('overwatch')}
                aria-controls="volunteers-overwatch"
                className="tap flex w-full items-center gap-2 border-b border-border-subtle pb-2 text-left"
              >
                <h2 className="text-headline-md">Overwatch</h2>
                <span className="font-mono text-label-sm text-on-surface-variant">
                  {overwatchOnNoTeam.length}
                </span>
                <span className="ml-auto">
                  <Chevron open={sectionOpen('overwatch')} />
                </span>
              </button>
              <ul
                id="volunteers-overwatch"
                hidden={!sectionOpen('overwatch')}
                className="mt-4 flex flex-col gap-2 sm:gap-4"
              >
                {overwatchOnNoTeam.map((v) => renderCard(v, 'overwatch'))}
              </ul>
            </section>
          )}

          {onNoTeam.length > 0 && (
            <section>
              <button
                type="button"
                onClick={() => toggleSection(UNATTACHED)}
                aria-expanded={sectionOpen(UNATTACHED)}
                aria-controls="volunteers-unattached"
                className="tap flex w-full items-center gap-2 border-b border-border-subtle pb-2 text-left"
              >
                {/* Church Members: signed in, on no team. They see the church's
                    shape, not its teams' working — and wait here to be put on
                    a team, or made a Head or an Admin. */}
                <h2 className="text-headline-md">Church Members not on a team yet</h2>
                <span className="font-mono text-label-sm text-on-surface-variant">
                  {onNoTeam.length}
                </span>
                <span className="ml-auto">
                  <Chevron open={sectionOpen(UNATTACHED)} />
                </span>
              </button>
              <ul
                id="volunteers-unattached"
                hidden={!sectionOpen(UNATTACHED)}
                className="mt-4 flex flex-col gap-2 sm:gap-4"
              >
                {onNoTeam.map((v) => renderCard(v, UNATTACHED))}
              </ul>
            </section>
          )}
        </div>
        )}

      </QueryState>

      {/* Below the roster, and shut until asked for. Inviting is the one
          action on this page whose result does not appear on this page —
          the invited person joins the roster only once they sign in — so
          the record has to live somewhere. But the roster is what the page
          is for, and a mostly-settled list of invitations should not stand
          between somebody and it. The counts show while it is closed, so a
          stale invitation still announces itself. */}
      {/* The people who help without an account, kept once rather than
          retyped into every service. Here because this is the page about
          who helps — they are simply the ones who have not signed up. */}
      <div id="guests" className="mt-8 scroll-mt-24">
        <GuestRollCard linksFamilies={linksFamilies} find={typed} />
      </div>

      <div className="mt-8">
        <InvitationHistory />
      </div>

      {transferTo && (
        <TransferOwnershipDialog
          person={transferTo}
          onClose={() => setTransferTo(null)}
          onError={setError}
        />
      )}

      {blocking && <BlockAccountDialog person={blocking} onClose={() => setBlocking(null)} />}
      {familyOf && <FamilyLinksDialog person={familyOf} onClose={() => setFamilyOf(null)} marksGuests={can('svc.guests')} />}
      {dbsOf && (
        <DbsCheckDialog
          person={dbsOf}
          answered={!dbsStandings.data || dbsOf.id in dbsStandings.data}
          onClose={() => {
            setDbsOf(null)
            // What they stand as may have changed while it was open.
            void queryClient.invalidateQueries({ queryKey: DBS_STANDINGS_KEY })
          }}
        />
      )}

      {confirmingRemoval && (
        <Overlay
          label={`Remove ${confirmingRemoval.first_name} ${confirmingRemoval.last_name}?`}
          closable={false}
          onDismiss={() => setConfirmingRemoval(null)}
        >
          <div className="w-full max-w-md rounded-[var(--radius-card)] bg-surface-lowest hairline p-6 shadow-lg">
            <h2 id="remove-volunteer-title" className="text-headline-md">
              Remove {confirmingRemoval.first_name} {confirmingRemoval.last_name}?
            </h2>
            <p className="mt-2 text-body-sm text-on-surface-variant">
              This deletes their account entirely — their sign-in, profile, team memberships, roles,
              availability answers, rota assignments and message board posts all go with it. It
              can't be undone, and they'd have to sign up again from scratch.
            </p>
            {error && (
              <p className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
                {error}
              </p>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmingRemoval(null)}
                className="rounded-full hairline px-4 py-2.5 text-body-sm font-medium text-on-surface hover:border-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => removeVolunteer.mutate(confirmingRemoval.id)}
                disabled={removeVolunteer.isPending}
                className="rounded-full bg-error px-4 py-2.5 text-body-sm font-medium text-on-error hover:opacity-90 disabled:opacity-50"
              >
                {removeVolunteer.isPending ? 'Removing…' : 'Yes, remove permanently'}
              </button>
            </div>
          </div>
        </Overlay>
      )}

      {dialog}
    </div>
  )
}

/** Offering ownership: a decision worth stating plainly before it is made. */
function TransferOwnershipDialog({
  person,
  onClose,
  onError,
}: {
  person: Volunteer
  onClose: () => void
  onError: (message: string) => void
}) {
  const errorText = useErrorText()
  const queryClient = useQueryClient()

  const offer = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('request_ownership_transfer', { target: person.id })
      if (error) throw error
    },
    onSuccess: () => {
      onClose()
      queryClient.invalidateQueries({ queryKey: ['ownership-transfer'] })
    },
    onError: (err: unknown) => onError(errorText(err, 'Could not send that offer.')),
  })

  return (
    <Overlay closable={false} onDismiss={onClose} label={`Offer ownership to ${person.first_name}?`}>
      <div className="w-full max-w-md rounded-[var(--radius-shell)] bg-surface-lowest p-6 shadow-[var(--shadow-lifted)] ring-1 ring-black/10 dark:ring-white/12">
        <h2 id="transfer-title" className="text-headline-md">
          Offer ownership to {person.first_name}?
        </h2>
        <p className="mt-2 text-body-sm text-on-surface-variant">
          They will be asked to accept. If they do, they become the one account that can grant and
          remove Admin, and you stay an Admin — you would need them to offer it back.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-4 py-2.5 text-body-sm font-medium text-on-surface ring-1 ring-black/8 transition-[background-color,color,box-shadow,opacity,transform] duration-200 ease-[var(--ease-glide)] hover:ring-black/20 dark:ring-white/10"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => offer.mutate()}
            disabled={offer.isPending}
            className="rounded-full bg-primary px-5 py-2.5 text-body-sm font-semibold text-on-primary shadow-[var(--shadow-ambient)] transition-transform duration-300 ease-[var(--ease-glide)] active:scale-[0.97] active:duration-[80ms] disabled:opacity-50"
          >
            {offer.isPending ? 'Sending…' : 'Send the offer'}
          </button>
        </div>
      </div>
    </Overlay>
  )
}
