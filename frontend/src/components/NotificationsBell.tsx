import { useEffect, useRef, useState } from 'react'
import { useAppSettings } from '../lib/appSettings'
import { lifespanOf } from '../lib/lifespan'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../auth/AuthContext'
import { formatRelativeTime } from '../lib/relativeTime'
import { BellIcon } from './icons'
import { notificationHref, notificationLabel } from '../lib/notificationLink'
import { showLocalNotification } from '../lib/push'
import { resumePushDevice } from '../lib/pushDevice'
import { PUSH_DEFAULTS, fetchPushPreferences, pushPreferencesKey } from '../lib/pushPreferences'
import { notRead } from '../lib/notRead'
import { PushPermissionRow } from './PushPermission'
import { notificationRowSchema, type NotificationRow } from '../lib/types'

async function fetchNotifications(userId: string): Promise<NotificationRow[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20)
  if (error) throw error
  return z.array(notificationRowSchema).parse(data)
}

/** The two kinds somebody may switch off for themselves (0185), and the switch each has. */
const MUTABLE: Record<string, 'board' | 'team_chat'> = { message: 'board', team_chat: 'team_chat' }

export function NotificationsBell() {
  const { session } = useAuth()
  const myId = session?.user.id
  const queryClient = useQueryClient()
  const settings = useAppSettings()
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  const notificationsQuery = useQuery({
    queryKey: ['notifications', myId],
    queryFn: () => fetchNotifications(myId!),
    enabled: !!myId,
  })
  const notifications = notificationsQuery.data ?? []
  const unreadCount = notifications.filter((n) => !n.read_boolean).length

  useEffect(() => {
    if (myId) void resumePushDevice(myId)
  }, [myId])

  // FR15.2: live updates via Supabase Realtime rather than polling.
  useEffect(() => {
    if (!myId) return
    // Each new notification is sent to its owner's private topic as it is
    // inserted (0202), and only that person may listen to it.
    const channel = supabase
      .channel(`notifications:${myId}`, { config: { private: true } })
      .on('broadcast', { event: 'inserted' }, ({ payload }) => {
        queryClient.invalidateQueries({ queryKey: ['notifications', myId] })
        // Announce it to the system only when the app isn't being looked
        // at. Buzzing a phone whose screen already shows the bell going
        // red is how people turn notifications off.
        if (document.visibilityState !== 'visible') {
          const row = payload as {
            type?: string
            reference_id?: string | null
            body?: string | null
          }
          const kind = row?.type
          if (!kind) return
          void (async () => {
            // What they have switched off is left to the bell, as push_batch() leaves it.
            const muted = MUTABLE[kind]
            if (muted) {
              const wants = await queryClient
                .fetchQuery({ queryKey: pushPreferencesKey(myId), queryFn: () => fetchPushPreferences(myId), staleTime: 5 * 60_000 })
                .catch(() => PUSH_DEFAULTS)
              if (!wants[muted]) return
            }
            await showLocalNotification(kind, row.reference_id, row.body)
          })()
        }
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [myId, queryClient])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  /** Opening one is reading it: there is no separate "mark read" to hunt for. */
  const markRead = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('notifications')
        .update({ read_boolean: true })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', myId] }),
  })

  const markAllRead = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('notifications')
        .update({ read_boolean: true })
        .eq('user_id', myId)
        .eq('read_boolean', false)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', myId] }),
  })

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full sm:h-9 sm:w-9 text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
        aria-label="Notifications"
        aria-expanded={open}
        aria-haspopup="true"
        data-tour="bell"
      >
        <BellIcon />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-error ring-2 ring-surface-lowest" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-10 mt-2 w-80 rounded-[var(--radius-card)] bg-surface-lowest hairline shadow-lg">
          <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
            <span className="text-body-sm font-medium text-on-surface">Notifications</span>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
                className="text-body-sm text-accent-blue-soft disabled:opacity-50"
              >
                Mark all as read
              </button>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {notifications.length === 0 && (
              <li className="px-4 py-6 text-center text-body-sm text-on-surface-variant">
                {notificationsQuery.isError
                  ? 'Your notifications could not be loaded. Check your signal and open this again.'
                  : notRead(notificationsQuery)
                    ? 'Loading your notifications…'
                    : 'No notifications yet.'}
              </li>
            )}
            {notifications.map((n) => (
              <li key={n.id} className="border-b border-border-subtle last:border-0">
                <Link
                  to={notificationHref(n.type, n.reference_id)}
                  onClick={() => {
                    setOpen(false)
                    if (!n.read_boolean) markRead.mutate(n.id)
                  }}
                  className={`flex items-start gap-3 px-4 py-3 text-body-sm transition-colors duration-200 ease-[var(--ease-glide)] hover:bg-surface-container ${
                    n.read_boolean ? 'text-on-surface-variant' : 'bg-surface-container text-on-surface'
                  }`}
                >
                  {/* Unread is carried by a dot as well as by the fill, so it
                      survives for anyone who cannot see the tint. */}
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      n.read_boolean ? 'bg-transparent' : 'bg-primary'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block">{notificationLabel(n.type, n.body)}</span>
                    <span className="mt-1 block font-mono text-label-sm text-on-surface-variant">
                      {formatRelativeTime(n.created_at)}
                      {!n.read_boolean && <span className="sr-only"> · unread</span>}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          {/* Each bell keeps a set number (0128), so say so where the
              older ones would otherwise seem to vanish. */}
          <p className="border-t border-border-subtle px-4 py-2.5 text-label-sm text-on-surface-faint">
            {lifespanOf('notifications', settings)}
          </p>

          <PushPermissionRow />
        </div>
      )}
    </div>
  )
}
