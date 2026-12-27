import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CardCorrectForm, CardForm, CardRememberForm } from './CardForms'
import { DateField, TimeField } from './DateTimeFields'
import { Refused } from './PutRight'
import { useConfirmAction } from './ConfirmAction'
import { ActionButton, FieldGroup, Pill, Row, SectionTile } from './Surface'
import { useAppSettings } from '../lib/appSettings'
import { churchToday } from '../lib/callSlots'
import { cardTime, eventWords, inSafeWords, keptWords, noteWords, setCardInUse, whoHadIt, type CardEvent, type CardPurchase, type ChurchCard, type Stay } from '../lib/churchCard'
import { churchInstant } from '../lib/clockIn'
import { formatDateValue } from '../lib/dateTimeFormat'
import { pounds } from '../lib/money'
import { useNow } from '../lib/useNow'
import { useSaving } from '../lib/useSaving'

/** How much of the record is drawn before it is asked for. */
const AT_ONCE = 15

function Bought({ purchases, mayOpen }: { purchases: CardPurchase[]; mayOpen: boolean }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {purchases.map((p) => (
        <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-3 text-body-sm text-on-surface">
          <span className="min-w-0 break-words">
            {mayOpen ? (
              <Link to={`/expenses?claim=${p.claim_id}`} className="underline underline-offset-2">
                {p.what_for}
              </Link>
            ) : (
              p.what_for
            )}
            <span className="text-on-surface-variant">
              , {formatDateValue(p.spent_on)}
              {!p.receipt && ', no receipt'}
            </span>
          </span>
          <span className="tabular-nums">{pounds(p.amount_pence)}</span>
        </li>
      ))}
    </ul>
  )
}

/**
 * A card's whole record (0447), for whoever keeps the tracker: every turn back to the first, what was claimed as bought
 * during it, and who had it at a moment on a bank statement. Lines are only ever added.
 */
export function CardRecord({ card, events, stays, bought, mayOpenClaims, keepMonths, onSaved }: { card: ChurchCard; events: CardEvent[]; stays: Stay[]; bought: Map<string, CardPurchase[]>; mayOpenClaims: boolean; keepMonths: number | null; onSaved: (said: string) => void }) {
  const timeZone = useAppSettings().timezone
  const today = churchToday(new Date(useNow()), timeZone)
  const [day, setDay] = useState('')
  const [time, setTime] = useState('')
  const [all, setAll] = useState(false)
  const [form, setForm] = useState<'correct' | 'remember' | 'details' | null>(null)
  const { ask, dialog } = useConfirmAction()
  const saving = useSaving('That could not be saved. Try again.')

  const asked = day && time ? churchInstant(day, time, timeZone) : null
  const had = asked && whoHadIt(stays, asked)
  const until = new Map(stays.map((s) => [s.event.id, s.until]))
  const lines = events.filter((e) => e.card_id === card.id).sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || b.seq - a.seq)
  const saved = (said: string) => {
    setForm(null)
    onSaved(said)
  }

  return (
    <SectionTile title={`The record: ${card.name}, ending ${card.last_four}`} hint={`${stays.length} ${stays.length === 1 ? 'turn' : 'turns'} with the card${keepMonths === null ? ', back to the first. Nothing in it can be changed or deleted.' : `. Nothing in it can be changed. Kept for ${keptWords(keepMonths)}.`}`} collapsible defaultOpen={false}>
      <div className="flex flex-col gap-6">
        {stays.length > 0 && (
          <div className="flex flex-col gap-3">
            <div>
              <h3 className="text-body-md font-semibold text-on-surface">Who had it then?</h3>
              <p className="mt-0.5 text-body-sm text-on-surface-variant">Put in the date and time from a line on the bank statement.</p>
            </div>
            <div className="grid max-w-md grid-cols-2 gap-2">
              <FieldGroup label="Date">
                <DateField value={day} onChange={setDay} max={today} clearable placeholder="Date" aria-label="Date on the statement" />
              </FieldGroup>
              <FieldGroup label="Time">
                <TimeField value={time} onChange={setTime} minuteStep={1} clearable placeholder="Time" aria-label="Time on the statement" />
              </FieldGroup>
            </div>
            <div role="status">
              {asked &&
                (had ? (
                  <Row stack>
                    <p className="text-body-lg font-semibold text-on-surface">{had.event.in_safe ? inSafeWords(had.event.person_name ?? '') : `${had.event.person_name} had it`}</p>
                    <p className="text-body-sm text-on-surface-variant">
                      From {cardTime(had.from, timeZone)} {had.until ? `until ${cardTime(had.until, timeZone)}` : 'until now'}
                      {had.event.kind === 'memory' && '. Written in from memory'}
                    </p>
                  </Row>
                ) : (
                  <p className="text-body-sm text-on-surface">That is before the record begins, on {cardTime(stays[0].from, timeZone)}.</p>
                ))}
            </div>
          </div>
        )}

        <ol aria-label={`Every handover of ${card.name}, newest first`} className="flex flex-col gap-2">
          {(all ? lines : lines.slice(0, AT_ONCE)).map((e) => {
            const purchases = bought.get(e.id) ?? []
            if (!e.moves)
              return (
                <Row key={e.id} as="li" variant="inset" stack className="gap-0.5!">
                  <p className="break-words text-body-sm text-on-surface">{eventWords(e)}</p>
                  {e.note && <p className="break-words text-body-sm text-on-surface-variant">{noteWords(e)}</p>}
                  <p className="text-label-md text-on-surface-variant">{cardTime(e.at, timeZone)}</p>
                </Row>
              )
            const left = until.get(e.id)
            return (
              <Row key={e.id} as="li" stack>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="min-w-0 break-words text-body-md font-semibold text-on-surface">{e.in_safe ? inSafeWords(e.person_name ?? '') : e.person_name}</p>
                  {!left && <Pill tone="blue">Now</Pill>}
                </div>
                <p className="text-body-sm text-on-surface-variant">
                  {cardTime(e.at, timeZone)} {left ? `to ${cardTime(left, timeZone)}` : 'to now'}
                </p>
                <p className="break-words text-body-sm text-on-surface-variant">{eventWords(e)}</p>
                {e.note && <p className="break-words text-body-sm text-on-surface">{noteWords(e)}</p>}
                {!e.in_safe && (purchases.length > 0 ? <Bought purchases={purchases} mayOpen={mayOpenClaims} /> : <p className="text-body-sm text-on-surface-variant">No purchase recorded</p>)}
              </Row>
            )
          })}
        </ol>
        {!all && lines.length > AT_ONCE && (
          <ActionButton size="sm" tone="quiet" className="self-start" onClick={() => setAll(true)}>
            Show all {lines.length} lines
          </ActionButton>
        )}

        <div className="flex flex-wrap gap-2">
          {card.active && (
            <ActionButton size="sm" tone="quiet" onClick={() => setForm('correct')}>
              Put it right
            </ActionButton>
          )}
          <ActionButton size="sm" tone="quiet" onClick={() => setForm('remember')}>
            Add an earlier handover
          </ActionButton>
          <ActionButton size="sm" tone="quiet" onClick={() => setForm('details')}>
            Change the card’s details
          </ActionButton>
          <ActionButton
            size="sm"
            tone={card.active ? 'danger-quiet' : 'quiet'}
            disabled={saving.busy}
            onClick={() =>
              ask({
                title: card.active ? `Put ${card.name} away?` : `Use ${card.name} again?`,
                body: card.active ? 'For a card that has been cancelled or has run out. Nobody can pass it on, and its record is kept.' : 'It can be passed on again.',
                confirmLabel: card.active ? 'Put it away' : 'Use it again',
                onConfirm: () => void saving.run(() => setCardInUse(card.id, !card.active), () => onSaved(card.active ? 'Card put away' : 'Card in use again')),
              })
            }
          >
            {card.active ? 'No longer used' : 'Use it again'}
          </ActionButton>
        </div>
        <Refused text={saving.error} />
      </div>
      {form === 'correct' && <CardCorrectForm card={card} onClose={() => setForm(null)} onSaved={saved} />}
      {form === 'remember' && <CardRememberForm card={card} onClose={() => setForm(null)} onSaved={saved} />}
      {form === 'details' && <CardForm card={card} onClose={() => setForm(null)} onSaved={saved} />}
      {dialog}
    </SectionTile>
  )
}
