import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { QueryState } from '../components/QueryState'
import { ListSearch } from '../components/ListSearch'
import { useListSearch } from '../lib/useListSearch'
import { ManageTeamsCard } from '../components/ManageTeamsCard'
import { JoinRequestsPanel } from '../components/JoinRequestsPanel'
import { AnsweredJoinRequests } from '../components/AnsweredJoinRequests'
import { JoinTeamPanel } from '../components/JoinTeamPanel'
import { TeamCardActions } from '../components/TeamCardActions'
import { Card, PageHeader, SegmentedControl } from '../components/Surface'
import { TEAM_KINDS, teamKind, type TeamKind } from '../lib/teamKind'
import { fetchDepartments, fetchJoinRequests, fetchTeamRosterKinds } from '../lib/queries'
import { TEAM_GROUPS_KEY, fetchTeamGroups, groupOf, teamsByGroup } from '../lib/teamGroups'
import { NO_ONE, teamHeadcounts, type TeamHeadcount } from '../lib/teamHeadcount'
import { useOwnMemberships } from '../lib/useOwnMemberships'
import { TeamAvatar } from '../components/TeamMark'
import { CountRow } from '../components/CountRow'
import { DotsVerticalIcon } from '../components/icons'
import type { Department } from '../lib/types'
import { teamWash } from '../lib/teamGradient'
import { useTeamStyle } from '../lib/useTeamStyle'

export function DepartmentsPage() {
  const { seesAllTeams, ledDepartmentIds, session } = useAuth()
  // Making and removing teams, and clearing answered requests, are the
  // church's to grant (Settings › Access & Privileges). Seeing every team
  // stays an Admin's view.
  const { can } = usePermissions()
  const canCreate = can('team.create')

  const { data: allDepartments, isLoading, error } = useQuery({
    queryKey: ['departments'],
    queryFn: fetchDepartments,
  })
  const ownDeptsQuery = useOwnMemberships()

  // One query serves both halves of the join flow: RLS returns your own
  // asks plus, for a head or an Admin, the ones waiting on them.
  const joinRequestsQuery = useQuery({
    queryKey: ['join-requests'],
    queryFn: () => fetchJoinRequests(),
    enabled: !!session,
  })
  const joinRequests = joinRequestsQuery.data ?? []
  const myId = session?.user.id
  const myRequests = joinRequests.filter((r) => r.user_id === myId)
  // Only the asks this person can answer: whoever the grid gives
  // "Answer requests to join" for that team (team.join) — the same rule
  // respond_team_join asks, so a right given to anybody else puts the
  // request in front of them too. Overwatch reads everybody's (0187) and
  // out of the box answers none.
  const waitingOnMe = joinRequests.filter(
    (r) => r.status === 'pending' && r.user_id !== myId && can('team.join', { departmentId: r.department_id }),
  )
  const memberDeptIds = ownDeptsQuery.teamIds

  // Everyone can read the department list (the rota needs other teams'
  // names), so this page narrows it to the teams you actually belong to
  // or lead. Admins keep the whole list.
  const data = useMemo(() => {
    if (seesAllTeams) return allDepartments
    const mine = new Set([...memberDeptIds, ...ledDepartmentIds])
    return (allDepartments ?? []).filter((d) => mine.has(d.id))
  }, [allDepartments, memberDeptIds, ledDepartmentIds, seesAllTeams])

  // The names some teams are kept under (0456). Not read, the teams are one list as before.
  const groups = useQuery({ queryKey: TEAM_GROUPS_KEY, queryFn: fetchTeamGroups }).data ?? []

  // A group's name finds the teams under it.
  const search = useListSearch(data, (d) => [
    { text: d.name, weight: 3 },
    { text: groupOf(d, groups)?.name ?? '', weight: 1 },
  ])

  // Service teams and church teams apart (0421), in the address so a link opens the right one. No tabs for whoever has
  // only the one kind; and a search looks through both.
  const [params, setParams] = useSearchParams()
  const of = (kind: TeamKind) => (data ?? []).filter((d) => teamKind(d) === kind).length
  const tabbed = !search.searching && of('service') > 0 && of('church') > 0
  const kind: TeamKind = params.get('kind') === 'church' ? 'church' : 'service'
  const showKind = (next: TeamKind) => setParams(next === 'church' ? { kind: next } : {}, { replace: true })
  const shown = tabbed ? search.shown.filter((d) => teamKind(d) === kind) : search.shown

  // How many are on each team shown, core and guests apart.
  const shownIds = useMemo(() => (data ?? []).map((d) => d.id), [data])
  const rosterQuery = useQuery({
    queryKey: ['team-headcounts', shownIds],
    queryFn: () => fetchTeamRosterKinds(shownIds),
    enabled: shownIds.length > 0,
  })
  const headcounts = useMemo(() => teamHeadcounts(rosterQuery.data ?? []), [rosterQuery.data])

  const parts = teamsByGroup(shown, groups)
  const cards = (teams: Department[], grouped: boolean) => (
    <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
      {teams.map((dept) => (
        <TeamCard
          key={dept.id}
          dept={dept}
          // Left out until the count is in, rather than reading 0 for a moment.
          counts={rosterQuery.isSuccess ? (headcounts.get(dept.id) ?? NO_ONE) : null}
          grouped={grouped}
          under={grouped ? undefined : groupOf(dept, groups)?.name}
          canEdit={can('team.edit', { departmentId: dept.id })}
          canDelete={canCreate}
          canRights={can('app.permissions')}
        />
      ))}
    </ul>
  )

  return (
    <div>
      <PageHeader
        title="Teams"
        description="The teams that serve at services, and the teams for the rest of church life. You see the ones you are on or lead; an Admin sees them all."
      />

      {canCreate && <ManageTeamsCard departments={allDepartments ?? []} onMade={showKind} />}

      {waitingOnMe.length > 0 && (
        <div className={canCreate ? 'mt-6' : ''}>
          <JoinRequestsPanel requests={waitingOnMe} />
        </div>
      )}

      {can('people.clear_records') && (
        <div className="mt-4">
          <AnsweredJoinRequests count={joinRequests.filter((r) => r.status !== 'pending').length} />
        </div>
      )}

      <div className="mt-8">
        <QueryState isLoading={isLoading} error={error} isEmpty={data?.length === 0}
          emptyMessage={
            seesAllTeams ? 'No teams yet.' : "You're not on a team yet — ask to join one below."
          }>
          <ListSearch search={search} label="Find a team" placeholder="Find a team" noun={['team', 'teams']} className="mb-5" />
          {tabbed && (
            <div className="mb-5 flex flex-col gap-2">
              <SegmentedControl
                kind="tab"
                label="Which teams"
                value={kind}
                onChange={showKind}
                options={TEAM_KINDS.map((k) => ({ value: k.value, label: `${k.label} · ${of(k.value)}` }))}
              />
              <p className="text-body-sm text-on-surface-variant">{TEAM_KINDS.find((k) => k.value === kind)?.does}</p>
            </div>
          )}
          {/* A search is one list, its best match first: each card says its group instead. */}
          {search.searching || parts.every((p) => !p.group) ? (
            cards(shown, false)
          ) : (
            <div className="flex flex-col gap-8">
              {parts.map(({ group, teams }) => {
                const id = `team-group-${group?.id ?? 'none'}`
                return (
                  <section key={id} aria-labelledby={id}>
                    <div className="mb-3 flex flex-wrap items-baseline gap-x-3">
                      <h2 id={id} className="min-w-0 text-headline-sm text-on-surface [overflow-wrap:anywhere]">
                        {group?.name ?? 'Other teams'}
                      </h2>
                      <span className="font-mono text-label-md tabular text-on-surface-variant">{teams.length === 1 ? '1 team' : `${teams.length} teams`}</span>
                    </div>
                    {cards(teams, true)}
                  </section>
                )
              })}
            </div>
          )}
        </QueryState>
      </div>

      {/* Every team you are not on, and one verb for it. Admins and
          Overwatch already see the whole list above — Overwatch reads every
          team without joining any — so this is for everyone else. */}
      {/* Asking is the church's to allow, role by role (team.request_join,
          0190); the database refuses whoever it says no to. */}
      {!seesAllTeams && can('team.request_join') && (
        <div className="mt-8">
          <JoinTeamPanel
            departments={allDepartments ?? []}
            memberDeptIds={[...memberDeptIds, ...ledDepartmentIds]}
            myRequests={myRequests}
          />
        </div>
      )}
    </div>
  )
}

/**
 * One team.
 *
 * On a phone it is a row: its initial, its name and one line of who is on
 * it, with what may be changed about it behind the dots (the Owner, 29
 * December 2026: "much more minimal ... atleast in mobile view"). From `sm`
 * up it is the card it was, with its counts and its buttons in sight.
 */
function TeamCard({
  dept,
  counts,
  grouped,
  under,
  canEdit,
  canDelete,
  canRights,
}: {
  dept: Department
  counts: TeamHeadcount | null
  /** Its group's name is the heading over it, so its own is one below. */
  grouped: boolean
  /** The group it is under, where no heading says so. */
  under?: string
  canEdit: boolean
  canDelete: boolean
  canRights: boolean
}) {
  const { teamStyle } = useTeamStyle()
  const Name = grouped ? 'h3' : 'h2'
  /** On a phone only: from `sm` up its buttons are always there. */
  const [managing, setManaging] = useState(false)
  const manages = canEdit || canDelete || canRights
  const actionsId = `team-actions-${dept.id}`
  return (
    <Card as="li" interactive className="flex flex-col">
      <div className="flex h-full flex-col rounded-[var(--radius-tile)] p-3 sm:p-5" style={teamWash(dept.color, teamStyle)}>
        {/* The team's colour as a wash behind its initial, so the
            card carries its identity before you read the name. */}
        <div className="flex items-center gap-1 sm:block">
          <Link to={`/departments/${dept.id}`} className="group/link flex min-w-0 flex-1 items-center gap-3 sm:block">
            <TeamAvatar
              color={dept.color}
              name={dept.name}
              className="h-11 w-11 rounded-xl text-label-md ring-1 ring-inset ring-black/5 transition-transform duration-300 ease-[var(--ease-glide)] group-hover/card:scale-105 dark:ring-white/10"
            />

            <div className="min-w-0 flex-1">
              <Name className="text-body-lg font-semibold leading-tight transition-colors duration-200 ease-[var(--ease-glide)] [overflow-wrap:anywhere] group-hover/link:text-accent-blue-soft sm:mt-4 sm:text-headline-md">
                {dept.name}
              </Name>
              {under && <p className="mt-0.5 text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">In {under}</p>}

              {/* Said on the card, not in the row: a phone has one line under the name, and it is who is on the team. */}
              <p className="mt-1.5 hidden text-body-sm text-on-surface-variant sm:block">
                {dept.handbook_url ? 'Handbook on file' : 'No handbook yet'}
              </p>

              {/* Who is on it, at a glance: the two kinds of member
                  apart, then the whole roster. */}
              {counts && (
                <>
                  <p className="mt-0.5 text-body-sm text-on-surface-variant sm:hidden">
                    {counts.core} core
                    {counts.guest > 0 && `, ${counts.guest} ${counts.guest === 1 ? 'guest' : 'guests'}`}
                    {dept.is_service_flow && ' · signs checklists off'}
                  </p>
                  <div className="hidden sm:block">
                    <TeamHeadcountRow counts={counts} />
                  </div>
                </>
              )}
            </div>
          </Link>
          {manages && (
            <button
              type="button"
              aria-expanded={managing}
              aria-controls={actionsId}
              aria-label={`Change ${dept.name}`}
              onClick={() => setManaging((v) => !v)}
              className="tap flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-on-surface-variant sm:hidden"
            >
              <DotsVerticalIcon />
            </button>
          )}
        </div>

        {dept.is_service_flow && (
          <span className="mt-3 hidden self-start rounded-full bg-secondary/12 px-2.5 py-1 font-mono text-[0.75rem] font-medium text-accent-blue-soft ring-1 ring-inset ring-secondary/20 sm:block">
            Signs checklists off
          </span>
        )}

        {manages && (
          <div id={actionsId} className={`mt-3 flex-1 flex-col justify-end sm:mt-5 sm:flex ${managing ? 'flex' : 'hidden'}`}>
            <TeamCardActions dept={dept} canEdit={canEdit} canDelete={canDelete} canRights={canRights} />
          </div>
        )}
      </div>
    </Card>
  )
}

function TeamHeadcountRow({ counts }: { counts: TeamHeadcount }) {
  const guests = counts.guest === 1 ? 'guest' : 'guests'
  return (
    <CountRow
      label={`${counts.core} core, ${counts.guest} ${guests}, ${counts.total} in all`}
      counts={[
        { label: 'Core', value: counts.core },
        { label: counts.guest === 1 ? 'Guest' : 'Guests', value: counts.guest },
        { label: 'Total', value: counts.total },
      ]}
    />
  )
}
