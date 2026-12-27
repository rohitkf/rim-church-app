import { useState, type ReactNode } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { QueryState } from '../components/QueryState'
import { PageHeader, Pill, SectionTile, Tile, BackLink } from '../components/Surface'
import { GuestAvatar } from '../components/GuestAvatar'
import { TeamMark } from '../components/TeamMark'
import { Under18Mark } from '../components/Under18Mark'
import { fetchDepartments } from '../lib/queries'
import { useMinors } from '../lib/minors'
import { ageToShow } from '../lib/ownAge'
import { ROLE_NAME } from '../lib/roleNames'
import { formatPhoneInternational } from '../lib/phone'
import { trustedAvatarUrl } from '../lib/trustedImage'
import { emergencyRelationLabel, maritalLabel, MISSING_TEXT, visaLabel, type JoiningAnswers } from '../lib/joining'
import { ACCOUNT_BLOCKS_KEY, fetchAccountBlocks } from '../lib/accountBlocks'
import { SETUP_KEY, fetchPeopleSetup } from '../lib/gettingSetUp'
import { DBS_STANDING_TEXT, dbsAge, dbsChecksText, dbsKey, dbsKindLabel, dbsMoment, dbsStanding, dbsWorkforceLabel, fetchDbs } from '../lib/dbs'
import { FAMILY_RELATIONS, FAMILY_WORDS, LIST_OF, familyOfKey, fetchFamilyOf, fullName, wordLabel, writtenDetails } from '../lib/familyLinks'
import { todayIso } from '../lib/guestPastors'
import { formatDateValue } from '../lib/dateTimeFormat'
import {
  addressLines,
  dayAndMonth,
  fetchPersonContacts,
  fetchPersonCore,
  fetchPersonHome,
  fetchPersonSensitive,
  fetchPersonServing,
  partsNotShown,
  personKey,
  servingSummary,
  standingOn,
  wholeDate,
  yearsSince,
  type PersonCore,
  type PersonServing,
} from '../lib/personProfile'
import { Named, OnlineSign } from '../components/Named'

/**
 * One person, whole (lib/personProfile): everything the church knows about
 * somebody on one page, each part shown to whoever already holds the right
 * it has always been read by. Reached from their card on People.
 *
 * It is a page to READ. What is done to an account (a role given, a team,
 * a block, a family link, a DBS marked verified) is still done where it
 * was, on People, Families and DBS checks, and this page links there.
 */
export function PersonPage() {
  const { id } = useParams<{ id: string }>()
  const { seesAllTeams } = useAuth()
  const { can } = usePermissions()
  const opensPage = seesAllTeams || can('page.volunteers')
  const core = useQuery({ queryKey: personKey(id), queryFn: () => fetchPersonCore(id!), enabled: !!id && opensPage })

  if (!opensPage) return <Navigate to="/" replace />

  return (
    <QueryState
      isLoading={core.isLoading}
      error={core.error}
      isEmpty={core.data === null}
      emptyMessage="Nobody has an account by that address. They may have been removed."
    >
      {core.data && <Whole core={core.data} />}
    </QueryState>
  )
}

/** One fact: what it is, and what is on record, or that nothing is. */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  const blank = children === null || children === undefined || children === '' || children === false
  return (
    <div className="grid gap-x-4 gap-y-0.5 sm:grid-cols-[10.5rem_minmax(0,1fr)]">
      <dt className="text-body-sm text-on-surface-variant">{label}</dt>
      <dd className="m-0 min-w-0 text-body-md text-on-surface [overflow-wrap:anywhere]">
        {blank ? <span className="text-on-surface-faint">Not given</span> : children}
      </dd>
    </div>
  )
}

const Facts = ({ children }: { children: ReactNode }) => <dl className="m-0 flex flex-col gap-3">{children}</dl>

/** A part of the page that is read on its own: it waits, or says it could not be read, on its own. */
function Part<T>({ query, children }: { query: { isLoading: boolean; error: unknown; data: T | undefined }; children: (data: T) => ReactNode }) {
  if (query.isLoading) return <p className="text-body-sm text-on-surface-variant">Reading…</p>
  if (query.error || query.data === undefined) return <p className="text-body-sm text-error">This part could not be read. Try again in a moment.</p>
  return <>{children(query.data)}</>
}

const linkClasses = 'text-accent-blue-soft underline-offset-2 hover:underline'

const servedLine = (r: PersonServing, teamName: (id: string) => string) =>
  [r.service_type.trim(), teamName(r.department_id), r.role_label?.trim(), r.is_shadow ? 'shadowing' : ''].filter(Boolean).join(' · ')

function Whole({ core }: { core: PersonCore }) {
  const { person, birth, roles, memberships } = core
  const id = person.id
  const { ownerId, session } = useAuth()
  const { can } = usePermissions()
  const [today] = useState(() => todayIso())
  const minors = useMinors()

  // Each part by the right it has always been read by; a preview narrows them as it narrows the menu.
  const rights = {
    contacts: can('people.contacts'),
    ages: can('people.ages'),
    compliance: can('people.compliance'),
    family: can('people.family'),
    setup: can('people.onboard'),
  }
  const seesBlocks = can('people.block')

  const departments = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  const contacts = useQuery({ queryKey: [...personKey(id), 'contacts'], queryFn: () => fetchPersonContacts(id), enabled: rights.contacts })
  // Under the family's key, so an address changed anywhere reads again (lib/liveTables).
  const home = useQuery({ queryKey: ['family', 'home', id], queryFn: () => fetchPersonHome(id), enabled: rights.contacts })
  const family = useQuery({ queryKey: familyOfKey(id), queryFn: () => fetchFamilyOf(id), enabled: rights.family })
  const sensitive = useQuery({ queryKey: [...dbsKey(id), 'status'], queryFn: () => fetchPersonSensitive(id), enabled: rights.compliance })
  const dbs = useQuery({ queryKey: dbsKey(id), queryFn: () => fetchDbs(id), enabled: rights.compliance })
  const blocks = useQuery({ queryKey: ACCOUNT_BLOCKS_KEY, queryFn: fetchAccountBlocks, enabled: seesBlocks })
  const setups = useQuery({ queryKey: SETUP_KEY, queryFn: fetchPeopleSetup, enabled: rights.setup })
  const serving = useQuery({ queryKey: ['rota', 'person', id], queryFn: () => fetchPersonServing(id) })

  const name = fullName(person) || 'No name'
  const isOwner = id === ownerId
  const isAdmin = isOwner || roles.some((r) => r.role_type === 'admin')
  const teamName = (teamId: string) => departments.data?.find((d) => d.id === teamId)?.name ?? 'A team'
  const teamColor = (teamId: string) => departments.data?.find((d) => d.id === teamId)?.color ?? null
  const led = roles.filter((r) => r.role_type === 'department_head' || r.role_type === 'assisting_head').flatMap((r) => (r.department_id ? [r.department_id] : []))
  const coreTeams = [...new Set([...memberships.filter((m) => m.member_type === 'core').map((m) => m.department_id), ...led])]
  const guestTeams = memberships.filter((m) => m.member_type === 'guest' && !coreTeams.includes(m.department_id)).map((m) => m.department_id)
  const block = seesBlocks ? blocks.data?.find((b) => b.user_id === id) : undefined
  const setup = rights.setup ? setups.data?.find((s) => s.user_id === id) : undefined

  // The whole date only where it was sent AND the reader's rights, as a preview narrows them, say so.
  const dob = rights.ages ? (birth?.dob ?? null) : null
  const age = ageToShow(dob)
  const married = yearsSince(person.anniversary, today)
  const notShown = partsNotShown(rights)

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        back={
          <BackLink to="/volunteers">People</BackLink>
        }
        title={name}
        tabTitle={name}
      />

      <Tile className="flex flex-wrap items-center gap-4">
        <GuestAvatar url={trustedAvatarUrl(person.avatar_url)} name={name} size={72} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {isOwner && <Pill tone="solid">{ROLE_NAME.owner}</Pill>}
            {!isOwner && isAdmin && <Pill tone="blue">{ROLE_NAME.admin}</Pill>}
            {roles.some((r) => r.role_type === 'pastor') && <Pill tone="indigo">{ROLE_NAME.pastor}</Pill>}
            {roles.some((r) => r.role_type === 'overwatch') && <Pill tone="indigo">{ROLE_NAME.overwatch}</Pill>}
            {roles.some((r) => r.role_type === 'service_flow_coordinator') && <Pill>{ROLE_NAME.serviceFlow}</Pill>}
            {/* On no team and holding nothing: what the grid calls them. */}
            {coreTeams.length === 0 && roles.length === 0 && !isOwner && <Pill>{ROLE_NAME.newcomer}</Pill>}
            {minors.has(id) && <Under18Mark />}
            {block && <Pill tone="red">Blocked</Pill>}
            {id === session?.user.id && <Pill tone="green">You</Pill>}
            <OnlineSign id={id} word />
          </div>
          <p className="mt-2 text-body-sm text-on-surface-variant">
            {coreTeams.length === 0 ? 'Not on a team yet.' : coreTeams.map((t) => teamName(t)).join(', ')}
          </p>
          {block && (
            <p className="mt-1 text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">
              Blocked on {dbsMoment(block.blocked_at)}
              {block.reason ? `: ${block.reason}` : ''}
            </p>
          )}
        </div>
        <div className="flex w-full flex-wrap gap-x-5 gap-y-2 border-t border-outline-variant pt-4 text-body-sm">
          {/* Roles, teams, blocking and removing are done on their card, where they always were. */}
          <Link to={`/volunteers?q=${encodeURIComponent(name)}`} className={linkClasses}>
            Their card on People
          </Link>
          {can('app.permissions') && (
            <Link to={`/settings/access?tab=person&person=${id}`} className={linkClasses}>
              What they can do
            </Link>
          )}
          {id === session?.user.id && (
            <Link to="/settings/profile" className={linkClasses}>
              Change your own details
            </Link>
          )}
        </div>
      </Tile>

      {/* Two columns on a desk, each part falling into whichever is shorter: the parts are
          of very different lengths, and a grid left a hole beside every short one. */}
      <div className="flex flex-col gap-4 lg:block lg:columns-2 lg:gap-4 lg:[&>*]:mb-4 lg:[&>*]:break-inside-avoid">
        <SectionTile title="About them">
          <Facts>
            <Fact label="First name">{person.first_name}</Fact>
            <Fact label="Last name">{person.last_name}</Fact>
            {dob ? (
              <Fact label="Date of birth">
                {wholeDate(dob)}
                {age && 'age' in age ? ` (${age.age})` : ''}
                {age && 'wrong' in age ? <span className="text-error"> · to correct</span> : null}
              </Fact>
            ) : (
              <Fact label="Birthday">{dayAndMonth(birth?.birthday)}</Fact>
            )}
            {rights.contacts && <Fact label="Marital status">{contacts.isLoading ? 'Reading…' : maritalLabel(contacts.data?.details?.marital_status)}</Fact>}
            {(person.anniversary || rights.contacts) && (
              <Fact label="Wedding anniversary">
                {person.anniversary ? `${wholeDate(person.anniversary)}${married !== null && married > 0 ? ` (${married} ${married === 1 ? 'year' : 'years'})` : ''}` : null}
              </Fact>
            )}
          </Facts>
        </SectionTile>

        {rights.contacts && (
          <SectionTile title="How to reach them">
            <Part query={contacts}>
              {({ contact }) => (
                <Facts>
                  <Fact label="Email">
                    {contact?.email && (
                      <a href={`mailto:${contact.email}`} className={linkClasses}>
                        {contact.email}
                      </a>
                    )}
                  </Fact>
                  <Fact label="Phone">
                    {contact?.phone && (
                      <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className={linkClasses}>
                        {formatPhoneInternational(contact.phone)}
                      </a>
                    )}
                  </Fact>
                  <Fact label={home.data?.withParents ? 'Address (their parents’)' : 'Address'}>
                    {home.isLoading
                      ? 'Reading…'
                      : addressLines(home.data?.home).length > 0 && (
                          <span className="flex flex-col">
                            {addressLines(home.data?.home).map((line, i) => (
                              <span key={`${i}-${line}`}>{line}</span>
                            ))}
                          </span>
                        )}
                  </Fact>
                  <Fact label="In an emergency">
                    {(contact?.emergency_contact_name || contact?.emergency_contact_phone) && (
                      <span className="flex flex-col">
                        <span>
                          {contact.emergency_contact_name || 'Their contact'}
                          {emergencyRelationLabel(contact.emergency_contact_relation) ? ` (${emergencyRelationLabel(contact.emergency_contact_relation)!.toLowerCase()})` : ''}
                        </span>
                        {contact.emergency_contact_phone && (
                          <a href={`tel:${contact.emergency_contact_phone.replace(/[^\d+]/g, '')}`} className={linkClasses}>
                            {formatPhoneInternational(contact.emergency_contact_phone)}
                          </a>
                        )}
                      </span>
                    )}
                  </Fact>
                </Facts>
              )}
            </Part>
          </SectionTile>
        )}

        <SectionTile title="Teams and roles">
          {coreTeams.length === 0 && guestTeams.length === 0 ? (
            <p className="text-body-sm text-on-surface-variant">Not on a team yet.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {coreTeams.map((t) => (
                <li key={t} className="flex flex-wrap items-center gap-2 rounded-[var(--radius-chip)] bg-raised px-3 py-2">
                  <TeamMark color={teamColor(t)} />
                  <Link to={`/departments/${t}`} className="min-w-0 flex-1 break-words text-body-sm font-medium text-on-surface hover:underline">
                    {teamName(t)}
                  </Link>
                  <Pill tone={standingOn(roles, t) === ROLE_NAME.member ? 'neutral' : 'blue'}>{standingOn(roles, t)}</Pill>
                </li>
              ))}
              {guestTeams.map((t) => (
                <li key={t} className="flex flex-wrap items-center gap-2 rounded-[var(--radius-chip)] bg-raised px-3 py-2">
                  <TeamMark color={teamColor(t)} />
                  <Link to={`/departments/${t}`} className="min-w-0 flex-1 break-words text-body-sm font-medium text-on-surface hover:underline">
                    {teamName(t)}
                  </Link>
                  <Pill>Guest on the team</Pill>
                </li>
              ))}
            </ul>
          )}
        </SectionTile>

        <SectionTile title="On the rota">
          <Part query={serving}>
            {(rows) => {
              const s = servingSummary(rows, today)
              if (rows.length === 0) return <p className="text-body-sm text-on-surface-variant">Never on the rota so far.</p>
              return (
                <div className="flex flex-col gap-4">
                  <Facts>
                    <Fact label="In the last 12 months">{`${s.daysThisYear} ${s.daysThisYear === 1 ? 'day' : 'days'} served`}</Fact>
                    <Fact label="Altogether">{`${s.daysEver} ${s.daysEver === 1 ? 'day' : 'days'} served`}</Fact>
                    <Fact label="First served">{s.first ? formatDateValue(s.first) : null}</Fact>
                  </Facts>
                  {[
                    { heading: 'Coming up', list: s.coming, none: 'Nothing coming up.' },
                    { heading: 'Most recent', list: s.recent, none: 'Nothing before today.' },
                  ].map((block) => (
                    <div key={block.heading}>
                      <h3 className="text-body-sm font-semibold text-on-surface">{block.heading}</h3>
                      {block.list.length === 0 ? (
                        <p className="mt-1 text-body-sm text-on-surface-variant">{block.none}</p>
                      ) : (
                        <ul className="m-0 mt-1 flex list-none flex-col gap-1 p-0">
                          {block.list.map((r, i) => (
                            <li key={`${r.date}-${r.department_id}-${i}`} className="text-body-sm text-on-surface [overflow-wrap:anywhere]">
                              <span className="font-medium">{formatDateValue(r.date)}</span>
                              <span className="text-on-surface-variant"> · {servedLine(r, teamName)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )
            }}
          </Part>
        </SectionTile>

        {rights.family && (
          <SectionTile
            title="Family"
            aside={
              <Link to={`/families?person=${id}`} className={`text-body-sm ${linkClasses}`}>
                Open the family
              </Link>
            }
          >
            <Part query={family}>
              {(f) => {
                const lists = FAMILY_RELATIONS.map((part) => ({ part, linked: f[LIST_OF[part]], written: f.written_people[LIST_OF[part]] })).filter((l) => l.linked.length + l.written.length > 0)
                if (lists.length === 0) return <p className="text-body-sm text-on-surface-variant">Nobody is linked to them as family.</p>
                return (
                  <Facts>
                    {lists.map(({ part, linked, written }) => (
                      <Fact key={part} label={linked.length + written.length === 1 ? wordLabel(part, (linked[0] ?? written[0]).gender) : FAMILY_WORDS[part].heading}>
                        <span className="flex flex-col gap-0.5">
                          {linked.map((p) => (
                            <Link key={p.id} to={`/volunteers/${p.id}`} className={linkClasses}>
                              <Named text={fullName(p)} id={p.id} />
                            </Link>
                          ))}
                          {written.map((p) => (
                            <span key={p.id}>
                              {fullName(p)}
                              <span className="text-on-surface-variant">{writtenDetails(p) ? ` · ${writtenDetails(p)}` : ''} · no account</span>
                            </span>
                          ))}
                        </span>
                      </Fact>
                    ))}
                  </Facts>
                )
              }}
            </Part>
          </SectionTile>
        )}

        {rights.compliance && (
          <SectionTile
            title="Status in the UK and DBS"
            aside={
              <Link to="/dbs" className={`text-body-sm ${linkClasses}`}>
                DBS checks
              </Link>
            }
          >
            <div className="flex flex-col gap-3">
              <Part query={sensitive}>
                {(s) => (
                  <Facts>
                    <Fact label="Status in the UK">{visaLabel(s?.visa_type)}</Fact>
                    {s?.visa_has_expiry !== false && (s?.visa_has_expiry || s?.visa_expiry) && <Fact label="Expires">{wholeDate(s.visa_expiry)}</Fact>}
                    {s?.visa_note && <Fact label="Their comment">{s.visa_note}</Fact>}
                  </Facts>
                )}
              </Part>
              <Part query={dbs}>
                {(record) => {
                  const d = record.details
                  return (
                    <Facts>
                      <Fact label="DBS check">{DBS_STANDING_TEXT[!record.has_dbs && person.onboarded_at === null ? 'unanswered' : dbsStanding(record.has_dbs, d)]}</Fact>
                      {d && (
                        <>
                          <Fact label="Kind">{[dbsKindLabel(d.kind), dbsWorkforceLabel(d.workforce)].filter(Boolean).join(' · ')}</Fact>
                          <Fact label="Certificate number">{d.certificate_number}</Fact>
                          <Fact label="Issued">{[wholeDate(d.issued_on), dbsAge(d.issued_on.slice(0, 10), today)].filter(Boolean).join(' · ')}</Fact>
                          <Fact label="Surname on it">{d.surname}</Fact>
                          {d.update_service !== null && <Fact label="Update Service">{d.update_service ? 'Yes' : 'No'}</Fact>}
                          <Fact label="Verified">
                            <Named text={d.verified_at ? [dbsMoment(d.verified_at), d.verified_by_name ? `by ${d.verified_by_name}` : '', dbsChecksText(d)].filter(Boolean).join(' · ') : 'Not yet'} />
                          </Fact>
                        </>
                      )}
                    </Facts>
                  )
                }}
              </Part>
            </div>
          </SectionTile>
        )}

        {(rights.contacts || rights.setup) && (
          <SectionTile title="Their account">
            <div className="flex flex-col gap-3">
              {rights.contacts && (
                <Part query={contacts}>
                  {({ details }) => (
                    <Facts>
                      <Fact label="Joined">{dbsMoment(details?.joined_at)}</Fact>
                      <Fact label="Email confirmed">{details?.email_confirmed_at ? dbsMoment(details.email_confirmed_at) : 'Not yet'}</Fact>
                      <Fact label="Last signed in">{details?.last_sign_in_at ? dbsMoment(details.last_sign_in_at) : 'Never'}</Fact>
                    </Facts>
                  )}
                </Part>
              )}
              {rights.setup && (
                <Part query={setups}>
                  {() =>
                    // Somebody whose set-up is not this reader's to see has no row, and so no line.
                    setup ? (
                      <Facts>
                        <Fact label="Their details">
                          {!setup.joined
                            ? 'Not been through the joining form'
                            : setup.gaps.length === 0
                              ? `Finished${setup.completed_at ? ` on ${dbsMoment(setup.completed_at)}` : ''}`
                              : `Still to give: ${setup.gaps.map((g) => MISSING_TEXT[g as keyof JoiningAnswers]?.label ?? g).join(', ')}`}
                        </Fact>
                        <Fact label="Notifications">{setup.notifications ? 'On, on at least one device' : 'Not switched on'}</Fact>
                      </Facts>
                    ) : null
                  }
                </Part>
              )}
            </div>
          </SectionTile>
        )}
      </div>

      {notShown.length > 0 && (
        <p className="text-body-sm text-on-surface-variant">
          Not on this page for you: {notShown.join('; ')}. Each is its own right in Access &amp; Privileges, and the Owner decides who holds it.
        </p>
      )}
    </div>
  )
}
