import { useCallback, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { CardCodeSheet } from '../components/CardCodeSheet'
import { CardForm } from '../components/CardForms'
import { CardKeepCard } from '../components/CardKeepCard'
import { CardPeopleCard } from '../components/CardPeopleCard'
import { CardRecord } from '../components/CardRecord'
import { ChurchCardTile } from '../components/ChurchCardTile'
import { QueryState } from '../components/QueryState'
import { ActionButton, PageHeader } from '../components/Surface'
import { useAppSettings } from '../lib/appSettings'
import { CHURCH_CARD_KEY, fetchCardPeople, fetchCardPurchases, fetchCards, fetchRecord, purchasesByStay, staysOf } from '../lib/churchCard'
import { notRead } from '../lib/notRead'
import { showToast } from '../lib/toast'
import { usePageAccess } from '../lib/usePageAccess'
import { usePermissions } from '../lib/usePermissions'

/**
 * Church Card Tracker (0447): who has the church's bank card, passed on by one person scanning another's code or
 * choosing their name, and theirs once they say yes. `card.hold` is the card list; `card.manage` keeps the record.
 */
export function ChurchCardPage() {
  const { session } = useAuth()
  const myId = session?.user.id ?? ''
  const { can } = usePermissions()
  const { canOpen } = usePageAccess()
  const { timezone: timeZone, church_card_keep_months: keepMonths = null } = useAppSettings()
  const queryClient = useQueryClient()
  const holds = can('card.hold')
  const manages = can('card.manage')
  const [codeOpen, setCodeOpen] = useState(false)
  const [adding, setAdding] = useState(false)

  const query = useQuery({
    queryKey: [...CHURCH_CARD_KEY, 'cards'],
    queryFn: fetchCards,
    enabled: !!myId,
    // Two people stand facing each other while this is asked: a live message that did not arrive must not leave them waiting.
    refetchInterval: (q) => (codeOpen || (q.state.data?.offers.length ?? 0) > 0 ? 4_000 : false),
  })
  const record = useQuery({ queryKey: [...CHURCH_CARD_KEY, 'record'], queryFn: fetchRecord, enabled: manages })
  const purchases = useQuery({ queryKey: [...CHURCH_CARD_KEY, 'purchases'], queryFn: fetchCardPurchases, enabled: manages })
  const people = useQuery({ queryKey: [...CHURCH_CARD_KEY, 'people'], queryFn: fetchCardPeople, enabled: manages })

  const cards = useMemo(() => query.data?.cards ?? [], [query.data])
  const offers = query.data?.offers ?? []
  const active = cards.filter((c) => c.active)
  const shown = manages ? [...active, ...cards.filter((c) => !c.active)] : []
  const events = useMemo(() => record.data ?? [], [record.data])
  const stays = useMemo(() => new Map(cards.map((c) => [c.id, staysOf(events, c.id)])), [cards, events])
  const { of, loose } = useMemo(() => purchasesByStay([...stays.values()].flat(), purchases.data ?? [], timeZone), [stays, purchases.data, timeZone])

  const saved = useCallback(
    (said: string) => {
      setAdding(false)
      void queryClient.invalidateQueries({ queryKey: CHURCH_CARD_KEY })
      showToast(said)
    },
    [queryClient],
  )
  // Somebody handed them the card while their code was up: the question is on the card, and the code is done with.
  if (codeOpen && offers.some((o) => (o.kind === 'claim' ? o.from_id : o.to_id) === myId)) setCodeOpen(false)

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Church Card Tracker"
        description="Who has the church card. Hand it over here each time it changes hands."
        action={
          holds && active.length > 0 ? (
            <ActionButton tone={active.some((c) => c.holder_id === myId) ? 'quiet' : 'primary'} onClick={() => setCodeOpen(true)}>
              Show my code
            </ActionButton>
          ) : undefined
        }
      />
      <div className="flex flex-col gap-8">
        <QueryState
          isLoading={notRead(query)}
          error={query.data ? null : query.error}
          isEmpty={active.length === 0}
          emptyMessage={manages ? 'No card is being tracked yet. Add the church’s card, and say who has it now.' : 'No card is being tracked yet. Whoever keeps the tracker adds it.'}
        >
          <div className="flex flex-col gap-4">
            {active.map((card) => (
              <ChurchCardTile
                key={card.id}
                card={card}
                offer={offers.find((o) => o.card_id === card.id) ?? null}
                myId={myId}
                mayHold={holds}
                mayManage={manages}
                mayClaim={can('claims.raise') && canOpen('/expenses')}
                holderOff={manages && !card.in_safe && !!people.data && !people.data.some((p) => p.id === card.holder_id)}
              />
            ))}
          </div>
        </QueryState>

        {manages && (
          <QueryState isLoading={record.isLoading} error={record.data ? null : record.error} isEmpty={false} emptyMessage="">
            <div className="flex flex-col gap-4">
              {shown.map((card) => (
                <CardRecord key={card.id} card={card} events={events} stays={stays.get(card.id) ?? []} bought={of} mayOpenClaims={canOpen('/expenses')} keepMonths={keepMonths} onSaved={saved} />
              ))}
              {loose.length > 0 && cards.length > 0 && (
                <p className="text-body-sm text-on-surface-variant">
                  {loose.length === 1 ? 'One church card claim is' : `${loose.length} church card claims are`} not shown in the record: the card changed hands that day, was in the safe, or that day is not in the record.
                </p>
              )}
              <ActionButton tone={cards.length === 0 ? 'primary' : 'quiet'} className="self-start" onClick={() => setAdding(true)}>
                Add a card
              </ActionButton>
            </div>
          </QueryState>
        )}

        {/* The two folded cards of whoever keeps the tracker, as close together as the records are. */}
        {manages && (
          <div className="flex flex-col gap-4">
            <CardPeopleCard />
            {record.data && <CardKeepCard months={keepMonths} events={events} timeZone={timeZone} />}
          </div>
        )}
      </div>

      {codeOpen && myId && <CardCodeSheet myId={myId} onClose={() => setCodeOpen(false)} />}
      {adding && <CardForm card={null} onClose={() => setAdding(false)} onSaved={saved} />}
    </div>
  )
}
