import { type FormEvent, useRef, useState } from 'react'
import { ActionButton, Field, FieldGroup, RequiredKey, SegmentedControl, inputClasses } from './Surface'
import { NumberDial } from './NumberDial'
import { PersonPicker } from './PersonPicker'
import { PurchaseFilePick } from './PurchaseFiles'
import { PutRight, Reason, Refused } from './PutRight'
import { Select } from './Select'
import { parsePounds } from '../lib/expenses'
import { MOST_POUNDS, addWish, pounds, reopenWish, savePurchase, sendPurchase, type PurchaseDetails } from '../lib/purchases'
import type { PurchaseRequest } from '../lib/purchaseRequest'
import { useAppSettings } from '../lib/appSettings'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'
import { usePurchaseFiles } from '../lib/usePurchaseFiles'
import { usePutRight, type Fault } from '../lib/usePutRight'
import { Named } from './Named'

type Spot = 'team' | 'item' | 'cost' | 'specs' | 'reason' | 'url' | 'links' | 'location' | 'insurance' | 'responsible'

const isLink = (text: string) => /^https?:\/\//i.test(text)

/**
 * Asking for something to be bought (0417). With no `request` it is a new one: written as a wish, then sent. A wish, or
 * one sent back, is sent as it now reads; one still with the Head is only corrected.
 */
export function PurchaseRequestForm({
  myId,
  teams,
  request,
  onDone,
  onCancel,
}: {
  myId: string
  /** The teams they may ask for. */
  teams: { id: string; name: string }[]
  request?: PurchaseRequest
  onDone: (id: string, sent: boolean) => void
  onCancel: () => void
}) {
  const errorText = useErrorText()
  const correcting = request?.step === 'head'
  const [team, setTeam] = useState(request?.department_id ?? (teams.length === 1 ? teams[0].id : ''))
  const [kind, setKind] = useState<'asset' | 'consumable'>('asset')
  const [item, setItem] = useState(request?.item_name ?? '')
  const [quantity, setQuantity] = useState(request?.quantity ?? 1)
  const [cost, setCost] = useState(request?.estimated_cost == null ? '' : Number(request.estimated_cost).toFixed(2))
  // A wish says its make and model in boxes of their own: they start the specification off.
  const [specs, setSpecs] = useState(request?.specs ?? [request?.brand, request?.model].filter(Boolean).join(' '))
  const [reason, setReason] = useState(request?.reason ?? '')
  const [url, setUrl] = useState(request?.product_url ?? '')
  const most = useAppSettings().purchase_links_max ?? 10
  const [links, setLinks] = useState<string[]>(request?.other_links ?? [])
  const [supplier, setSupplier] = useState(request?.supplier ?? '')
  const [location, setLocation] = useState(request?.location ?? '')
  const [insurance, setInsurance] = useState(request?.insurance ?? '')
  const [responsible, setResponsible] = useState(request?.responsible_id ? { id: request.responsible_id, name: request.responsible_name ?? 'Chosen' } : null)
  const [selfSponsored, setSelfSponsored] = useState(request?.self_sponsored ?? false)
  const [added, setAdded] = useState(-1)
  const afterLinks = useRef<HTMLDivElement>(null)
  const paper = usePurchaseFiles()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // The row a new one was written as. Kept when sending it fails, so trying again sends that one.
  const [written, setWritten] = useState<string | null>(null)

  const pence = parsePounds(cost, MOST_POUNDS)
  const all = pence === null ? null : (pence / 100) * quantity
  const faults: Fault<Spot>[] = []
  if (!team) faults.push({ spot: 'team', text: 'Choose the team it is for.' })
  if (!item.trim()) faults.push({ spot: 'item', text: 'Say what is needed.' })
  if (pence === null) faults.push({ spot: 'cost', text: 'Say roughly what one costs, like 149.99.' })
  else if (all !== null && all > MOST_POUNDS) faults.push({ spot: 'cost', text: 'That comes to more than £1,000,000. Check the price and how many.' })
  if (!specs.trim()) faults.push({ spot: 'specs', text: 'Describe exactly what is needed.' })
  if (!reason.trim()) faults.push({ spot: 'reason', text: 'Say why it is needed.' })
  if (url.trim() && !isLink(url.trim())) faults.push({ spot: 'url', text: 'A link starts with https://' })
  else if (!url.trim() && !supplier.trim()) faults.push({ spot: 'url', text: 'Give a link to it, or the name of the shop.' })
  const wrongLink = links.findIndex((l) => l.trim() && !isLink(l.trim()))
  if (wrongLink >= 0) faults.push({ spot: 'links', text: `Other link ${wrongLink + 1} has to start with https://` })
  if (!responsible) faults.push({ spot: 'responsible', text: 'Choose who will be responsible for it.' })
  if (!location.trim()) faults.push({ spot: 'location', text: 'Say where it will be kept.' })
  if (!insurance.trim()) faults.push({ spot: 'insurance', text: 'Say what insurance or protection it needs, or that it needs none.' })
  const form = usePutRight(faults)
  const box = (spot: Spot, more = '') => ({ className: `${inputClasses} ${more} ${form.of(spot) ? 'field-error' : ''}`, ...form.marked(spot) })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.check() || pence === null || !responsible) return
    setBusy(true)
    setError(null)
    const details: PurchaseDetails = {
      item_name: item.trim(),
      quantity,
      estimated_cost: pence / 100,
      product_url: url.trim() || null,
      supplier: supplier.trim() || null,
      specs: specs.trim(),
      reason: reason.trim(),
      location: location.trim(),
      insurance: insurance.trim(),
      responsible_id: responsible.id,
      self_sponsored: selfSponsored,
      other_links: [...new Set(links.map((l) => l.trim()))].filter((l) => l && l !== url.trim()),
    }
    try {
      let id = request?.id ?? written
      if (!id) {
        id = await addWish(team, myId, kind, details)
        setWritten(id)
      }
      if (request?.status === 'approved' && !request.step) await reopenWish(id)
      // Before it is sent, so the email about it carries them. A wish that was declined takes none until it is sent again.
      const after = request?.status === 'declined' && !request.step
      if (!after) await paper.send(id, 'detail')
      if (correcting) await savePurchase(id, details)
      else await sendPurchase(id, details)
      if (after) await paper.send(id, 'detail').catch(() => showToast('It was sent, but a file did not upload. Add it with Change.', 'error', 6000))
      onDone(id, !correcting)
    } catch (err) {
      setError(errorText(err, correcting ? 'Those changes were not saved. Try again.' : 'The request was not sent. Try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-5">
      <RequiredKey />
      {!request && (
        <div className="grid gap-5 sm:grid-cols-2">
          <div ref={form.at('team')} className="flex flex-col gap-2">
            <Field required label="Team">
              <Select value={team} onChange={setTeam} placeholder="Choose the team" options={teams.map((t) => ({ value: t.id, label: t.name }))} aria-label="Team" disabled={!!written} {...form.marked('team')} />
            </Field>
            <Reason id={form.reasonId('team')} text={form.of('team')} />
          </div>
          <FieldGroup label="Kind">
            <SegmentedControl
              label="Kind"
              kind="pressed"
              disabled={!!written}
              value={kind}
              onChange={setKind}
              options={[
                { value: 'asset', label: 'To keep' },
                { value: 'consumable', label: 'Gets used up' },
              ]}
            />
          </FieldGroup>
        </div>
      )}
      <div ref={form.at('item')} className="flex flex-col gap-2">
        <Field required label="What is needed">
          <input value={item} maxLength={160} onChange={(e) => setItem(e.target.value)} placeholder="Radio microphone" {...box('item')} />
        </Field>
        <Reason id={form.reasonId('item')} text={form.of('item')} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="How many">
          <NumberDial value={quantity} onChange={setQuantity} min={1} max={999} label="How many" />
        </Field>
        <div ref={form.at('cost')} className="flex flex-col gap-2">
          <Field required label="Roughly what one costs, in pounds" hint={all !== null && quantity > 1 ? `${pounds(all)} in all` : undefined}>
            <input inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="149.99" {...box('cost')} />
          </Field>
          <Reason id={form.reasonId('cost')} text={form.of('cost')} />
        </div>
      </div>
      <FieldGroup label="Who is paying">
        <SegmentedControl
          label="Who is paying"
          kind="pressed"
          value={selfSponsored ? 'self' : 'church'}
          onChange={(v) => setSelfSponsored(v === 'self')}
          options={[
            { value: 'church', label: 'The church' },
            { value: 'self', label: 'Self sponsored' },
          ]}
        />
        {selfSponsored && <p className="text-body-sm text-on-surface-variant">You pay for it yourself and don’t want the money back.</p>}
      </FieldGroup>
      <div ref={form.at('specs')} className="flex flex-col gap-2">
        <Field required label="Detailed specification" hint="Size, make, model, colour, and what it must do.">
          <textarea value={specs} maxLength={3000} rows={4} onChange={(e) => setSpecs(e.target.value)} {...box('specs', 'resize-y')} />
        </Field>
        <Reason id={form.reasonId('specs')} text={form.of('specs')} />
      </div>
      <div ref={form.at('reason')} className="flex flex-col gap-2">
        <Field required label="Why it is needed">
          <textarea value={reason} maxLength={1000} rows={3} onChange={(e) => setReason(e.target.value)} {...box('reason', 'resize-y')} />
        </Field>
        <Reason id={form.reasonId('reason')} text={form.of('reason')} />
      </div>
      <div ref={form.at('url')} className="flex flex-col gap-2">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field required={!supplier.trim()} label="Link to it" hint="Or the name of the shop.">
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" {...box('url')} />
          </Field>
          <Field label="Shop or supplier">
            <input value={supplier} maxLength={200} onChange={(e) => setSupplier(e.target.value)} className={inputClasses} />
          </Field>
        </div>
        <Reason id={form.reasonId('url')} text={form.of('url')} />
      </div>
      <FieldGroup label="Other links to look at">
        <p className="text-body-sm text-on-surface-variant">Other shops or models worth a look, for whoever checks the price. {most} at most.</p>
        {links.map((link, i) => (
          <div key={i} ref={i === wrongLink ? form.at('links') : undefined} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={link}
                maxLength={2000}
                aria-label={`Other link ${i + 1}`}
                placeholder="https://"
                // One just added is where the typing goes next.
                autoFocus={i === added}
                onChange={(e) => setLinks(links.map((l, at) => (at === i ? e.target.value : l)))}
                {...(i === wrongLink ? box('links', 'min-w-0 flex-1') : { className: `${inputClasses} min-w-0 flex-1` })}
              />
              <ActionButton
                tone="quiet"
                size="sm"
                aria-label={`Remove other link ${i + 1}`}
                onClick={() => {
                  setLinks(links.filter((_, at) => at !== i))
                  setAdded(-1)
                  afterLinks.current?.focus()
                }}
              >
                Remove
              </ActionButton>
            </div>
            {i === wrongLink && <Reason id={form.reasonId('links')} text={form.of('links')} />}
          </div>
        ))}
        {/* Where the keyboard goes when a link is taken out: its button went with it. */}
        <div ref={afterLinks} tabIndex={-1} className="outline-none">
          {links.length < most && (
            <ActionButton
              tone="quiet"
              size="sm"
              onClick={() => {
                setAdded(links.length)
                setLinks([...links, ''])
              }}
            >
              {links.length ? 'Add another link' : 'Add a link'}
            </ActionButton>
          )}
        </div>
      </FieldGroup>
      <div ref={form.at('responsible')} className="flex flex-col gap-2">
        <FieldGroup required label="Who will be responsible for it">
          {responsible ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="min-w-0 break-words text-body-md text-on-surface"><Named text={responsible.name} id={responsible.id} /></span>
              <ActionButton tone="quiet" size="sm" aria-label="Change who is responsible" onClick={() => setResponsible(null)}>
                Change
              </ActionButton>
            </div>
          ) : (
            <div className={form.of('responsible') ? 'field-error rounded-[var(--radius-chip)]' : ''}>
              <PersonPicker label="Who will be responsible for it" onPick={(p) => setResponsible({ id: p.id, name: `${p.first_name} ${p.last_name}`.trim() })} />
            </div>
          )}
        </FieldGroup>
        <Reason id={form.reasonId('responsible')} text={form.of('responsible')} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div ref={form.at('location')} className="flex flex-col gap-2">
          <Field required label="Where it will be kept">
            <input value={location} maxLength={160} onChange={(e) => setLocation(e.target.value)} placeholder="Media cupboard" {...box('location')} />
          </Field>
          <Reason id={form.reasonId('location')} text={form.of('location')} />
        </div>
        <div ref={form.at('insurance')} className="flex flex-col gap-2">
          <Field required label="Insurance or protection" hint="What it needs, or what is offered with it. Say none if it needs none.">
            <input value={insurance} maxLength={1000} onChange={(e) => setInsurance(e.target.value)} placeholder="3-year warranty, £40" {...box('insurance')} />
          </Field>
          <Reason id={form.reasonId('insurance')} text={form.of('insurance')} />
        </div>
      </div>
      <FieldGroup label="Pictures or quotes">
        <PurchaseFilePick files={paper.files} onChange={paper.setFiles} label="Add a picture or a quote" disabled={busy} />
      </FieldGroup>
      <PutRight title={correcting ? 'Not saved yet' : 'Not sent yet'} faults={form.faults} onGo={form.goTo} />
      <Refused text={error} />
      <div className="flex flex-wrap gap-2">
        <ActionButton type="submit" disabled={busy}>
          {correcting ? (busy ? 'Saving…' : 'Save changes') : busy ? 'Sending…' : request?.step === 'declined' ? 'Send it again' : 'Send request'}
        </ActionButton>
        <ActionButton tone="quiet" disabled={busy} onClick={onCancel}>
          Cancel
        </ActionButton>
      </div>
    </form>
  )
}
