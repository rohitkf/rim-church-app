import { useMemo, useState } from 'react'
import { Lifespan } from '../components/Lifespan'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { fetchDepartments } from '../lib/queries'
import { supabase } from '../lib/supabaseClient'
import { useOwnMemberships } from '../lib/useOwnMemberships'
import { PageHeader } from '../components/Surface'
import { TeamBoard } from '../components/TeamBoard'
import { TeamAlertPanel } from '../components/TeamAlertPanel'
import { QueryState } from '../components/QueryState'

/**
 * Team Chat.
 *
 * The message board speaks to everyone signed in; this speaks to one team.
 * They used to share a page — a public board down the middle with the
 * team's own room in a column beside it — which meant a phone got two
 * conversations behind a pair of tabs and neither had room. They are two
 * different audiences, so they are two different pages.
 *
 * The team is chosen once, here, and the room and the alert composer
 * follow it, rather than each asking which team separately. Polls moved
 * to a page of their own, since a question can now be put to more than
 * one team's room.
 */
export function TeamChatPage() {
  const { isAdmin, isOverwatch, ledDepartmentIds } = useAuth()
  // Which rooms somebody may read and post in is the church's to say
  // (Settings › Access & Privileges, msg.chat).
  const { can } = usePermissions()
  // A notification about a poll names the team it was asked of, so the
  // link can open that room rather than whichever one comes first.
  const [params] = useSearchParams()
  // An alert or a mention names the message, so its room is looked up.
  const messageId = params.get('message')
  const roomOfMessage = useQuery({
    queryKey: ['team-message-room', messageId],
    queryFn: async () => {
      const { data } = await supabase.from('team_messages').select('department_id').eq('id', messageId!).maybeSingle()
      return (data?.department_id as string | undefined) ?? null
    },
    enabled: !!messageId,
  })
  const requestedId = params.get('team') ?? roomOfMessage.data ?? null
  // A room picked here stands until another link is opened.
  const link = params.toString()
  const [selected, setSelected] = useState<{ link: string; id: string } | null>(null)
  const selectedId = selected?.link === link ? selected.id : null

  const departmentsQuery = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  const membershipsQuery = useOwnMemberships()

  // The rooms this person may be in. An Admin, out of the box, is in all
  // of them, because an Admin is answerable for all of them; everybody
  // else in their own teams' — whatever the grid has made of that.
  const myTeams = useMemo(() => {
    const all = departmentsQuery.data ?? []
    // Overwatch reads every room (0187); whether it may post is TeamBoard's.
    if ((isAdmin && can('msg.chat')) || isOverwatch) return all
    const mine = new Set([
      ...membershipsQuery.teamIds,
      ...ledDepartmentIds,
    ])
    return all.filter((d) => (mine.has(d.id) || can('msg.chat')) && can('msg.chat', { departmentId: d.id }))
  }, [departmentsQuery.data, membershipsQuery.teamIds, ledDepartmentIds, isAdmin, isOverwatch, can])

  const departmentId =
    selectedId ??
    // Only a team they are actually in: a link is not a way into a room.
    (requestedId && myTeams.some((d) => d.id === requestedId) ? requestedId : null) ??
    myTeams[0]?.id ??
    null

  return (
    <div className="mx-auto w-full max-w-[1360px]">
      <PageHeader
        title="Team Chat"
        description="The room for your team. The Admins and Overwatch can read it too."
      />
      <Lifespan page="team-chat" className="mb-4" />

      <QueryState
        isLoading={departmentsQuery.isLoading || membershipsQuery.isLoading || roomOfMessage.isLoading}
        error={departmentsQuery.error ?? membershipsQuery.error}
        isEmpty={myTeams.length === 0}
        emptyMessage="You are not on a team yet, so there is no room to show. A team head adds you to their team."
      >
        {/* One picker for the whole page. It wraps rather than scrolls:
            a strip that slides sideways with its scrollbar hidden is how
            the dock used to lose half its destinations, and nothing here
            depends on this row staying one line high. */}
        {myTeams.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {myTeams.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelected({ link, id: d.id })}
                className={`tap max-w-full rounded-full px-4 py-2 text-body-sm font-medium transition-colors duration-200 ${
                  d.id === departmentId
                    ? 'bg-primary text-on-primary'
                    : 'bg-raised text-on-surface-variant hover:bg-raised-strong'
                }`}
              >
                {d.name}
              </button>
            ))}
          </div>
        )}

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          <TeamBoard
            departments={myTeams}
            departmentId={departmentId}
            className="h-[32rem] lg:h-[calc(100svh-14rem)]"
          />

          <div className="flex flex-col gap-5">
            {/* Renders nothing for anyone who cannot send one. */}
            <TeamAlertPanel departmentId={departmentId} />
            <p className="rounded-[var(--radius-tile)] bg-surface-lowest hairline p-5 text-body-sm text-on-surface-variant">
              Team polls have moved to the{' '}
              <Link to="/polls" className="font-medium text-accent-blue-soft hover:underline">
                Polls page
              </Link>
              , where a question can go to one team, a service, or the whole church.
            </p>
          </div>
        </div>

      </QueryState>
    </div>
  )
}
