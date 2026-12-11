import { useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { QueryState } from '../components/QueryState'
import { ActionButton, ActionLink, Eyebrow, PageHeader, Tile } from '../components/Surface'
import { Select } from '../components/Select'
import { useConfirmAction } from '../components/ConfirmAction'
import { GuestAvatar } from '../components/GuestAvatar'
import { GuestVisitCard } from '../components/GuestVisitCard'
import { PastorSheet, VisitSheet } from '../components/GuestPastorSheets'
import { showToast } from '../lib/toast'
import { RecentlyDeleted } from '../components/RecentlyDeleted'
import { RECYCLE_BIN_KEY, daysWords, deletedWithUndo, useBinDays } from '../lib/recycleBin'
import { formatPhoneInternational } from '../lib/phone'
import { PHONE_KIND_LABEL } from '../lib/guestForm'
import { useErrorText } from '../lib/useErrorText'
import {
  FILE_TYPES,
  GUEST_PASTORS_KEY,
  PHOTO_TYPES,
  addGuestFile,
  clearPastorPhoto,
  fetchGuestList,
  fetchGuestRecord,
  fileSize,
  linkGuestList,
  pastorName,
  removeGuestFile,
  removePastor,
  setPastorPhoto,
  signedGuestFile,
  todayIso,
  type GuestRecord,
  approvePastor,
} from '../lib/guestPastors'

/**
 * One guest pastor (0366): who they are, how to reach them, the church's
 * own notes and files, and a card a visit, newest first and closed until
 * opened. A visit named in the address (?visit=) opens with the page.
 */
export function GuestPastorPage() {
  const { id } = useParams<{ id: string }>()
  const [params] = useSearchParams()
  const [today] = useState(() => todayIso())
  const qc = useQueryClient()
  const record = useQuery({ queryKey: [...GUEST_PASTORS_KEY, 'record', id], queryFn: () => fetchGuestRecord(id!), enabled: !!id })
  const refresh = () => void Promise.all([qc.invalidateQueries({ queryKey: GUEST_PASTORS_KEY }), qc.invalidateQueries({ queryKey: RECYCLE_BIN_KEY })])

  return (
    <div>
      <p className="mb-2">
        <Link to="/guest-pastors" className="text-body-sm text-accent-blue-soft">
          ‹ Guest Pastors
        </Link>
      </p>
      <QueryState isLoading={record.isLoading} error={record.error} isEmpty={record.data === null} emptyMessage="That pastor is not in the directory. They may have been removed, or merged into another entry.">
        {record.data && <Record record={record.data} today={today} openVisit={params.get('visit')} onChanged={refresh} />}
      </QueryState>
    </div>
  )
}

function Record({ record, today, openVisit, onChanged }: { record: GuestRecord; today: string; openVisit: string | null; onChanged: () => void }) {
  const { pastor } = record
  const navigate = useNavigate()
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const [planning, setPlanning] = useState(false)
  const [justAdded, setJustAdded] = useState<string | null>(null)
  const photoPicker = useRef<HTMLInputElement>(null)
  const filePicker = useRef<HTMLInputElement>(null)
  const photo = useQuery({ queryKey: [...GUEST_PASTORS_KEY, 'photo', pastor.photo_path], queryFn: () => signedGuestFile(pastor.photo_path!), enabled: !!pastor.photo_path, staleTime: 30 * 60_000 })
  const guestList = useQuery({ queryKey: [...GUEST_PASTORS_KEY, 'guest-list'], queryFn: fetchGuestList })
  const ownFiles = record.files.filter((f) => !f.visit_id)
  const qc = useQueryClient()
  const binDays = useBinDays()
  const name = pastorName(pastor)

  const act = async (work: () => Promise<unknown>, said: string | null, failed = 'That did not go through.') => {
    setBusy(true)
    try {
      await work()
      if (said) showToast(said)
      onChanged()
    } catch (err) {
      showToast(errorText(err, failed), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={name} description={[pastor.home_church, pastor.place].filter(Boolean).join(', ') || undefined} />

      {/* Registered through the open link (0384): looked at here, then kept or removed. */}
      {pastor.pending && (
        <div role="status" className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-accent-orange/10 p-4">
          <p className="text-body-md text-on-surface">
            <span className="font-semibold">{name} registered through the open link</span> and is waiting for you. Look at what they sent on the visit below, then approve them into the directory or
            remove the entry.
          </p>
          <div className="flex flex-wrap gap-2">
            <ActionButton size="sm" disabled={busy} onClick={() => void act(() => approvePastor(pastor.id), `${name} is in the directory.`)}>
              Approve
            </ActionButton>
          </div>
          <p className="text-label-sm text-on-surface-faint">No email has gone to the address they typed. Remove the entry with “Remove from the directory” below.</p>
        </div>
      )}

      <Tile className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start gap-4">
          <GuestAvatar url={photo.data} name={pastor.name} size={96} />
          <dl className="grid min-w-0 flex-1 gap-x-4 gap-y-1 text-body-sm sm:grid-cols-[7rem_minmax(0,1fr)]">
            <dt className="text-on-surface-variant">Email</dt>
            <dd className="m-0 break-all text-on-surface">{pastor.email ? <a href={`mailto:${pastor.email}`} className="text-accent-blue-soft">{pastor.email}</a> : 'Not written down'}</dd>
            <dt className="text-on-surface-variant">Phone</dt>
            <dd className="m-0 break-words text-on-surface">{pastor.phone ? <a href={`tel:${pastor.phone.replace(/[^\d+]/g, '')}`} className="text-accent-blue-soft">{formatPhoneInternational(pastor.phone)}</a> : 'Not written down'}</dd>
            {pastor.more_phones.map((p) => (
              <div key={`${p.label}-${p.number}`} className="contents">
                <dt className="text-on-surface-variant">{PHONE_KIND_LABEL[p.label]}</dt>
                <dd className="m-0 break-words text-on-surface">
                  {/* A WhatsApp number opens WhatsApp; any other is rung. */}
                  <a
                    href={p.label === 'whatsapp' ? `https://wa.me/${p.number.replace(/\D/g, '')}` : `tel:${p.number.replace(/[^\d+]/g, '')}`}
                    {...(p.label === 'whatsapp' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="text-accent-blue-soft"
                  >
                    {formatPhoneInternational(p.number)}
                  </a>
                </dd>
              </div>
            ))}
            <dt className="text-on-surface-variant">Home church</dt>
            <dd className="m-0 break-words text-on-surface">{pastor.home_church ?? 'Not written down'}</dd>
            <dt className="text-on-surface-variant">Place</dt>
            <dd className="m-0 break-words text-on-surface">{pastor.place ?? 'Not written down'}</dd>
          </dl>
        </div>
        <input
          ref={photoPicker}
          type="file"
          accept={PHOTO_TYPES.join(',')}
          className="sr-only"
          aria-label="Choose a photo"
          onChange={(e) => {
            const chosen = e.target.files?.[0]
            e.target.value = ''
            if (chosen) void act(() => setPastorPhoto(pastor.id, chosen), 'The photo is changed.', 'The photo could not be added.')
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton tone="quiet" size="sm" onClick={() => setEditing(true)}>
            Change their details
          </ActionButton>
          <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => photoPicker.current?.click()}>
            {pastor.photo_path ? 'Change the photo' : 'Add a photo'}
          </ActionButton>
          {pastor.photo_path && (
            <ActionButton tone="ghost" size="sm" disabled={busy} onClick={() => void act(() => clearPastorPhoto(pastor.id), 'The photo is taken off.')}>
              Take the photo off
            </ActionButton>
          )}
        </div>
        <div className="flex flex-col gap-2 border-t border-outline-variant pt-4">
          <Eyebrow>Our notes</Eyebrow>
          <p className="whitespace-pre-line break-words text-body-sm text-on-surface">{pastor.notes ?? <span className="text-on-surface-variant">None yet. The pastor never sees these.</span>}</p>
        </div>
        <div className="flex flex-col gap-2 border-t border-outline-variant pt-4">
          <Eyebrow>On the guest list</Eyebrow>
          <p className="text-body-sm text-on-surface-variant">Expense claims are raised for somebody on the guest list. Link the two, and claims for them show on their visits.</p>
          <div className="sm:max-w-sm">
            <Select
              aria-label="Their entry on the guest list"
              value={pastor.guest_id ?? ''}
              disabled={busy}
              search
              onChange={(next) => void act(() => linkGuestList(pastor.id, next || null), next ? 'Linked to the guest list.' : 'No longer linked to the guest list.')}
              options={[{ value: '', label: 'Not linked' }, ...(guestList.data ?? []).map((g) => ({ value: g.id, label: [g.title, g.name].filter(Boolean).join(' ') }))]}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2 border-t border-outline-variant pt-4">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <Eyebrow>Files about them</Eyebrow>
            <ActionButton tone="ghost" size="sm" disabled={busy} onClick={() => filePicker.current?.click()}>
              Add
            </ActionButton>
          </header>
          <input
            ref={filePicker}
            type="file"
            multiple
            accept={FILE_TYPES.join(',')}
            className="sr-only"
            aria-label="Add files about them"
            onChange={(e) => {
              const chosen = [...(e.target.files ?? [])]
              e.target.value = ''
              if (chosen.length) void act(async () => { for (const f of chosen) await addGuestFile(pastor.id, null, f) }, chosen.length === 1 ? 'The file is added.' : `${chosen.length} files are added.`, 'A file could not be added.')
            }}
          />
          {ownFiles.length === 0 ? (
            <p className="text-body-sm text-on-surface-variant">None. A biography, a reference letter: what is about them rather than one visit. A visit’s own files go on its card.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {ownFiles.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    className="min-w-0 flex-1 rounded-[var(--radius-chip)] px-2 py-1.5 text-left text-body-sm hover:bg-raised"
                    onClick={() =>
                      void signedGuestFile(f.path).then((url) => {
                        if (url) window.open(url, '_blank', 'noopener')
                        else showToast('That file could not be opened.', 'error')
                      })
                    }
                  >
                    <span className="block break-all font-medium text-accent-blue-soft">{f.file_name}</span>
                    <span className="text-on-surface-variant">{fileSize(f.bytes)}</span>
                  </button>
                  <ActionButton
                    tone="ghost"
                    size="sm"
                    disabled={busy}
                    aria-label={`Remove ${f.file_name}`}
                    onClick={() => ask({ title: `Remove ${f.file_name}?`, body: 'It is deleted for good.', confirmLabel: 'Remove it', onConfirm: () => void act(() => removeGuestFile(f.id), 'The file is removed.') })}
                  >
                    Remove
                  </ActionButton>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Tile>

      <section aria-label="Visits" className="flex flex-col gap-3">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-headline-sm text-on-surface">Visits</h2>
          <div className="flex flex-wrap items-center gap-2">
            {/* Their visits on the rail, with what they spoke at and were given (the Owner, 10 December 2026). */}
            {record.visits.length > 0 && !pastor.pending && (
              <ActionLink as={Link} to={`/guest-pastors?tab=timeline&who=${pastor.id}`}>
                See as a timeline
              </ActionLink>
            )}
            <ActionButton glyph="+" onClick={() => setPlanning(true)}>
              Add a visit
            </ActionButton>
          </div>
        </header>
        {record.visits.length === 0 ? (
          <Tile>
            <p className="text-body-md text-on-surface">No visits written down yet.</p>
            <p className="mt-1 text-body-sm text-on-surface-variant">Add the one that is coming to get a form link to send them, or one that has been, to keep the record.</p>
          </Tile>
        ) : (
          record.visits.map((v) => <GuestVisitCard key={v.id} record={record} visit={v} today={today} startOpen={v.id === openVisit || v.id === justAdded} onChanged={onChanged} />)
        )}
      </section>

      <div>
        <ActionButton
          tone="ghost"
          size="sm"
          disabled={busy}
          onClick={() =>
            ask({
              title: `Remove ${name} from the directory?`,
              // Into Recently deleted (0373), whole: it used to say "It cannot be undone", and it could not.
              body: `${
                record.visits.length
                  ? `Their ${record.visits.length === 1 ? 'visit goes' : `${record.visits.length} visits go`} with them: the forms, your notes, the money and the files. `
                  : ''
              }They can be put back from Recently removed, under the three dots on Guest Pastors, for ${daysWords(binDays)}. Then they are gone for good.`,
              confirmLabel: 'Remove them',
              onConfirm: () =>
                void act(async () => {
                  await removePastor(pastor.id)
                  navigate('/guest-pastors')
                  deletedWithUndo(`${name} is removed from the directory.`, 'guest_pastor', pastor.id, async () => {
                    await Promise.all([qc.invalidateQueries({ queryKey: GUEST_PASTORS_KEY }), qc.invalidateQueries({ queryKey: RECYCLE_BIN_KEY })])
                    navigate(`/guest-pastors/${pastor.id}`)
                  })
                }, null),
            })
          }
        >
          Remove from the directory
        </ActionButton>
      </div>

      {/* Their own removed visits, to put back (0373). */}
      <RecentlyDeleted kind="guest_visit" noun="visit" title="Recently removed visits" only={(r) => r.parent_id === pastor.id} onPutBack={async () => onChanged()} />

      {editing && (
        <PastorSheet
          pastor={pastor}
          everybody={[]}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            onChanged()
          }}
        />
      )}
      {planning && (
        <VisitSheet
          pastor={pastor}
          visit={null}
          onClose={() => setPlanning(false)}
          onSaved={(visitId) => {
            setPlanning(false)
            setJustAdded(visitId)
            onChanged()
          }}
        />
      )}
      {dialog}
    </div>
  )
}
