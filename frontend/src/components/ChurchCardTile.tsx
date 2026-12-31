import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ActionButton, ActionLink, Overlay, Tile } from './Surface'
import { CardNameSheet } from './CardNameSheet'
import { CardReasonSheet } from './CardReasonSheet'
import { CardScanSheet } from './CardScanSheet'
import { Named } from './Named'
import { Refused } from './PutRight'
import { useConfirmAction } from './ConfirmAction'
import { CHURCH_CARD_KEY, answerOffer, cancelOffer, cardLost, cardTime, claimCard, inSafeWords, offerCard, putInSafe, scanToGive, takeFromSafe, type CardOffer, type ChurchCard } from '../lib/churchCard'
import { useAppSettings } from '../lib/appSettings'
import { showToast } from '../lib/toast'
import { useSaving } from '../lib/useSaving'
import { DeclineWithReason } from './DeclineWithReason'

/** What is asked of somebody, and the two answers to it. */
function question(offer: CardOffer) {
  return offer.kind === 'claim'
    ? { title: `${offer.to_name} says they have the church card now. Is that right?`, body: 'If you say yes, it is in their name from now on.', yes: 'Yes, they have it', no: 'No, I still have it' }
    : {
        title: `${offer.from_name} is giving you the church card`,
        body: 'Say yes only once it is in your hand. From then on it is in your care: church spending only, and add every receipt.',
        yes: 'Yes, I have it',
        no: 'No, I don’t have it',
      }
}

/**
 * One card (0447): who has it, and what this person may press. Whoever has it gives it, puts it back or says it is
 * lost; anybody else on the list takes it from the safe or says it is with them. `asked` and `mayHold` come from the
 * page, which narrows them in a preview.
 */
export function ChurchCardTile({
  card,
  offer,
  myId,
  mayHold,
  mayManage,
  mayClaim,
  holderOff,
}: {
  card: ChurchCard
  offer: CardOffer | null
  myId: string
  mayHold: boolean
  mayManage: boolean
  /** Whether they may open Expense Claims and raise one. */
  mayClaim: boolean
  /** The holder is no longer on the card list. Known only to whoever keeps the tracker. */
  holderOff: boolean
}) {
  const timeZone = useAppSettings().timezone
  const queryClient = useQueryClient()
  const saving = useSaving('That did not go through. Check the signal and try again.')
  const { ask, dialog } = useConfirmAction()
  const [giving, setGiving] = useState<'scan' | 'name' | null>(null)
  /** What it is for (0448), asked before the camera or the names and kept from one to the other. */
  const [reason, setReason] = useState('')
  const [taking, setTaking] = useState(false)
  /** A question put off with the close button: it stays on the tile, and is not opened over the page again. */
  const [putOff, setPutOff] = useState<string | null>(null)

  const mine = card.holder_id === myId
  const lost = !!card.lost_at
  const asked = offer && (offer.kind === 'claim' ? offer.from_id : offer.to_id) === myId ? offer : null
  const waiting = offer && !asked ? offer : null
  const waitingMine = waiting && (waiting.kind === 'claim' ? waiting.to_id : waiting.from_id) === myId

  // A refusal is often because somebody else was quicker: what is true now is read again either way.
  const refresh = useCallback(() => queryClient.invalidateQueries({ queryKey: CHURCH_CARD_KEY }), [queryClient])
  const { run, setError } = saving
  const press = useCallback(
    (work: () => Promise<unknown>, said: string | ((answer: unknown) => string)) => {
      let answer: unknown
      let done = false
      return run(
        async () => {
          try {
            answer = await work()
          } finally {
            void refresh()
          }
        },
        () => {
          done = true
          showToast(typeof said === 'string' ? said : said(answer))
        },
      ).then(() => done)
    },
    [run, refresh],
  )
  const open = useCallback((how: 'scan' | 'name' | null) => {
    setError(null)
    if (!how) setReason('')
    setGiving(how)
  }, [setError])
  const take = (on: boolean) => {
    setError(null)
    setTaking(on)
  }
  const onCode = useCallback(
    (code: string) =>
      press(() => scanToGive(card.id, code, reason), (who) => `Asked ${String(who)}. The card is theirs once they say yes.`).then((done) => {
        if (done) open(null)
        return done
      }),
    [press, card.id, reason, open],
  )

  const answers = asked && (
    <div className="flex flex-wrap gap-2">
      <ActionButton disabled={saving.busy} onClick={() => void press(() => answerOffer(asked.id, true), asked.kind === 'claim' ? `The card is in ${asked.to_name}’s name` : 'You have the card now')}>
        {question(asked).yes}
      </ActionButton>
      <DeclineWithReason
        label={question(asked).no}
        busy={saving.busy}
        onDecline={(reason) => void press(() => answerOffer(asked.id, false, reason), asked.kind === 'claim' ? 'Still in your name. Whoever keeps the tracker has been told.' : `Still in ${asked.from_name}’s name`)}
      />
    </div>
  )

  return (
    <Tile as="section" aria-label={card.name} tone={lost ? 'danger' : 'plain'}>
      <div>
        <h2 className="break-words text-body-md text-on-surface-variant">
          {card.name}, ending {card.last_four}
        </h2>
        <p className="mt-1 break-words text-headline-md text-on-surface">
          {lost ? 'Reported lost. Do not use it.' : mine ? 'You have the card' : card.in_safe ? inSafeWords(card.holder_name) : <><Named text={card.holder_name} id={card.holder_id} /> has it</>}
        </p>
        <p className="mt-1 text-body-sm text-on-surface-variant">
          {lost ? `Said by ${card.lost_by_name ?? 'somebody'}, ${cardTime(card.lost_at!, timeZone)}. Last with ${mine ? 'you' : card.holder_name}.` : `Since ${cardTime(card.held_since, timeZone)}`}
        </p>
      </div>

      <div className="mt-5 flex flex-col gap-4">
        {lost && (
          <p className="text-body-md text-on-surface">Call the bank now. The app can’t stop the card. Only the bank can.</p>
        )}

        {asked && !lost && (
          <div className="flex flex-col gap-3 rounded-[var(--radius-row)] bg-raised p-4">
            <h3 className="text-body-lg font-semibold text-on-surface">{question(asked).title}</h3>
            {asked.reason && <p className="break-words text-body-md text-on-surface">For: {asked.reason}</p>}
            <p className="text-body-sm text-on-surface-variant">{question(asked).body}</p>
            {answers}
          </div>
        )}

        {waiting && !lost && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-row)] bg-raised p-4">
            <div className="min-w-0">
              <p className="text-body-md font-semibold text-on-surface">Waiting for {waiting.kind === 'claim' ? waiting.from_name : waiting.to_name}</p>
              {waiting.reason && <p className="mt-0.5 break-words text-body-sm text-on-surface">For: {waiting.reason}</p>}
              <p className="mt-0.5 text-body-sm text-on-surface-variant">
                {waiting.kind === 'claim'
                  ? `${waitingMine ? 'You say you have' : `${waiting.to_name} says they have`} the card. It stays in ${waiting.from_name}’s name until they agree.`
                  : waitingMine
                    ? 'You still have the card until they say yes.'
                    : `${waiting.from_name} still has the card until they say yes.`}
              </p>
            </div>
            {(waitingMine || mayManage) && (
              <ActionButton size="sm" tone="quiet" disabled={saving.busy} onClick={() => void press(() => cancelOffer(waiting.id), 'Cancelled')}>
                Cancel
              </ActionButton>
            )}
          </div>
        )}

        {holderOff && !lost && (
          <p className="rounded-[var(--radius-chip)] bg-accent-orange/10 px-3 py-2 text-body-sm text-on-surface">
            {card.holder_name} is no longer on the card list, so they cannot give it to anybody here. Get the card back, then put the tracker right below.
          </p>
        )}

        {mine && mayHold && !lost && !offer && (
          <div className="flex flex-col gap-3">
            <h3 className="text-body-md font-semibold text-on-surface">Give it to somebody</h3>
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => open('scan')}>Scan their code</ActionButton>
              <ActionButton tone="quiet" onClick={() => open('name')}>
                Search by name
              </ActionButton>
            </div>
          </div>
        )}
        {mine && !lost && (
          <div className="flex flex-wrap gap-2">
            {mayHold && !offer && (
              <ActionButton
                size="sm"
                tone="quiet"
                disabled={saving.busy}
                onClick={() => ask({ title: `Is the card back in “${card.safe_name}”?`, body: 'Say so once it is there.', confirmLabel: 'It is back', onConfirm: () => void press(() => putInSafe(card.id), 'Back in the safe') })}
              >
                Put it back in the safe
              </ActionButton>
            )}
            {mayClaim && (
              <ActionLink as={Link} to="/expenses" size="sm">
                Claim for what you bought
              </ActionLink>
            )}
          </div>
        )}

        {!mine && mayHold && !lost && !asked && (card.in_safe || !waiting) && (
          <div className="flex flex-wrap gap-2">
            <ActionButton tone={card.in_safe ? 'primary' : 'quiet'} disabled={saving.busy} onClick={() => take(true)}>
              {card.in_safe ? 'Take it from the safe' : 'I have the card now'}
            </ActionButton>
          </div>
        )}

        {(mine || mayManage || (mayHold && card.in_safe)) && (
          <div>
            <ActionButton
              size="sm"
              tone={lost ? 'quiet' : 'danger-quiet'}
              disabled={saving.busy}
              onClick={() =>
                ask(
                  lost
                    ? { title: 'Has the card been found?', body: 'If the bank has stopped it, it will not work. Put it away here and add the new one.', confirmLabel: 'It has been found', onConfirm: () => void press(() => cardLost(card.id, false), 'Marked as found') }
                    : { title: 'Is the card lost?', body: 'Whoever keeps the tracker is told now. You still have to call the bank: only the bank can stop the card.', confirmLabel: 'It is lost', onConfirm: () => void press(() => cardLost(card.id, true), 'Reported lost. Call the bank now.') },
                )
              }
            >
              {lost ? 'It has been found' : mine ? 'I’ve lost it' : card.in_safe ? 'It isn’t in the safe' : 'It is lost'}
            </ActionButton>
          </div>
        )}
        {!giving && !taking && <Refused text={saving.error} />}
      </div>

      {giving && !reason && (
        <CardReasonSheet
          title="What do they need the card for?"
          body="They read this before they say yes, and it is kept in the record."
          label="What it is for"
          submitLabel="Next"
          busy={false}
          refused={null}
          onSubmit={setReason}
          onClose={() => open(null)}
        />
      )}
      {taking && (
        <CardReasonSheet
          title="Have you got the card in your hand?"
          body={card.in_safe ? 'From then on it is in your care: church spending only, and add every receipt.' : `${card.holder_name} is asked whether that is right.`}
          label="What you need it for"
          submitLabel="I have it"
          busy={saving.busy}
          refused={saving.error}
          onSubmit={(why) =>
            void (card.in_safe
              ? press(() => takeFromSafe(card.id, why), 'You have the card now')
              : press(() => claimCard(card.id, why), (how) => (how === 'moved' ? 'You have the card now' : `Asked ${card.holder_name}. It is in your name once they agree.`))
            ).then((done) => done && setTaking(false))
          }
          onClose={() => take(false)}
        />
      )}
      {giving === 'scan' && reason && <CardScanSheet onCode={onCode} onByName={() => open('name')} onClose={() => open(null)} refused={saving.error} />}
      {giving === 'name' && reason && (
        <CardNameSheet
          myId={myId}
          busy={saving.busy}
          refused={saving.error}
          onClose={() => open(null)}
          onPick={(id) => void press(() => offerCard(card.id, id, reason), 'Asked. The card is theirs once they say yes.').then((done) => done && open(null))}
        />
      )}
      {asked && !lost && putOff !== asked.id && !giving && !taking && (
        <Overlay label={question(asked).title} onDismiss={() => setPutOff(asked.id)}>
          <div className="flex w-full max-w-sm flex-col gap-4 rounded-[var(--radius-shell)] bg-surface-lowest p-6 shadow-[var(--shadow-lifted)] ring-1 ring-black/10 dark:ring-white/12">
            <h2 className="break-words text-headline-sm text-on-surface">{question(asked).title}</h2>
            {asked.reason && <p className="break-words text-body-md text-on-surface">For: {asked.reason}</p>}
            <p className="text-body-sm text-on-surface-variant">{question(asked).body}</p>
            <Refused text={saving.error} />
            {answers}
          </div>
        </Overlay>
      )}
      {dialog}
    </Tile>
  )
}
