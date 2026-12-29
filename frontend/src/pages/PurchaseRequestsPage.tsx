import { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ListSearch } from '../components/ListSearch'
import { GroupByControl, RequestGroups } from '../components/RequestGroups'
import { groupRequests, readGroupBy, writeGroupBy } from '../lib/requestGroups'
import { ApprovalBreakdownCard } from '../components/ApprovalBreakdownCard'
import { PurchaseListsCard } from '../components/PurchaseListsCard'
import { PurchaseRequestCard } from '../components/PurchaseRequestCard'
import { PurchaseRequestForm } from '../components/PurchaseRequestForm'
import { QueryState } from '../components/QueryState'
import { ActionButton, PageHeader, SectionTile, Steps } from '../components/Surface'
import { humanError } from '../lib/humanError'
import { PURCHASES_KEY, PURCHASE_STAGES, fetchPurchases, mayReadPurchase, pounds, purchaseNeedsMe, purchaseTotal, purchasesSheet, type Purchase, type PurchaseViewer } from '../lib/purchases'
import { fetchDepartments } from '../lib/queries'
import { showToast } from '../lib/toast'
import { useListSearch } from '../lib/useListSearch'
import { usePermissions } from '../lib/usePermissions'
import { writeWorkbook } from '../lib/writeWorkbook'

/**
 * Purchase Requests (0417): something to be bought for a team, from asking to the receipt.
 *
 * One page for everybody who has a part in it: what waits on whoever is looking comes first, with its buttons. A
 * preview reads whose turn it is, and what may be seen, from the previewed standing (lib/purchases).
 */
export function PurchaseRequestsPage() {
  const { session, isAdmin, isSuperAdmin, isOverwatch, ledDepartmentIds, hasRole, viewAs } = useAuth()
  const { can } = usePermissions()
  const queryClient = useQueryClient()
  const myId = session?.user.id ?? null
  const viewer: PurchaseViewer = useMemo(
    () => ({ me: myId, isOwner: isSuperAdmin, can, leads: ledDepartmentIds, headOf: ledDepartmentIds.filter((id) => hasRole('department_head', { departmentId: id })), previewing: !!viewAs, overwatch: isOverwatch }),
    // `hasRole` is made afresh each time, and changes when these do.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [myId, isSuperAdmin, isOverwatch, can, ledDepartmentIds, viewAs],
  )
  const [params] = useSearchParams()
  const openedId = params.get('request')
  /** The form: closed, a new one, or one being changed. */
  const [form, setForm] = useState<Purchase | 'new' | null>(null)
  const [by, setBy] = useState(() => readGroupBy('purchases', 'team'))

  const query = useQuery({ queryKey: PURCHASES_KEY, queryFn: fetchPurchases, enabled: !!myId })
  const departments = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  const teams = (departments.data ?? []).filter((d) => can('inv.purchase_ask', { departmentId: d.id })).map((d) => ({ id: d.id, name: d.name }))
  const all = useMemo(() => (query.data ?? []).filter((r) => mayReadPurchase(r, viewer)), [query.data, viewer])
  const search = useListSearch(all, (r) => [
    { text: r.item_name, weight: 3 },
    { text: `${r.specs ?? ''} ${r.reason ?? ''}`, weight: 2 },
    { text: `${r.department?.name ?? ''} ${r.requester ? `${r.requester.first_name} ${r.requester.last_name}` : ''} ${r.responsible_name ?? ''} ${r.supplier ?? ''} request ${r.number}`, weight: 1 },
  ])
  const waiting = search.shown.filter((r) => purchaseNeedsMe(r, viewer))
  const rest = search.shown.filter((r) => !waiting.includes(r))
  const finished = rest.filter((r) => r.step === 'bought' || r.step === 'declined')
  const going = rest.filter((r) => !finished.includes(r))

  // A bell or an email names one request: it is gone to and opened, once it is here.
  const found = !!openedId && all.some((r) => r.id === openedId)
  useEffect(() => {
    if (found) document.getElementById(`purchase-${openedId}`)?.scrollIntoView?.({ block: 'start' })
  }, [found, openedId])

  // Change is pressed on a card further down: the form it opens is up here.
  useEffect(() => {
    if (form) document.getElementById('purchase-form')?.scrollIntoView?.({ block: 'start' })
  }, [form])

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['purchase-requests'] }),
      queryClient.invalidateQueries({ queryKey: ['inventory-items'] }),
      queryClient.invalidateQueries({ queryKey: ['inventory-events'] }),
    ])

  // Under headings, by team or by category (the Owner, 29 December 2026).
  const list = (requests: Purchase[]) => (
    <RequestGroups
      groups={groupRequests(requests, by, { team: (r) => r.department?.name, category: (r) => r.category }, (r) => r.paid_total ?? r.head_total ?? purchaseTotal(r))}
      money={pounds}
      card={(r) => (
        <li key={r.id} id={`purchase-${r.id}`} className="scroll-mt-24">
          <PurchaseRequestCard request={r} viewer={viewer} open={r.id === openedId} onChanged={refresh} onEdit={() => setForm(r)} />
        </li>
      )}
    />
  )

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Purchase Requests"
        description="Ask for something to be bought for your team. Your Team Head checks the price, a Secondary Approver approves it, and the Purchasing Team buys it."
        action={
          teams.length > 0 && !form ? (
            <ActionButton onClick={() => setForm('new')}>New purchase request</ActionButton>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-8">
        {/* How a request goes, for whoever is about to ask or has none yet: each request has its own line of these. */}
        {(form === 'new' || (query.isSuccess && all.length === 0)) && (
          <Steps
            steps={PURCHASE_STAGES.map((s) => ({ ...s, state: 'todo' }))}
            label="How a purchase request goes"
            caption="Each request shows this line: where it has got to, and who it goes to next."
          />
        )}

        {form && myId && (
          <SectionTile id="purchase-form" title={form === 'new' ? 'New purchase request' : `Change purchase request ${form.number}`}>
            <PurchaseRequestForm
              key={form === 'new' ? 'new' : form.id}
              myId={myId}
              teams={teams}
              request={form === 'new' ? undefined : form}
              onCancel={() => {
                setForm(null)
                // One written and not sent is on the team's wishlist: whatever shows it is read again.
                void refresh()
              }}
              onDone={(_, sent) => {
                setForm(null)
                void refresh()
                showToast(sent ? 'Request sent. It says who it goes to next.' : 'Changes saved')
              }}
            />
          </SectionTile>
        )}

        <PurchaseListsCard />

        <QueryState isLoading={query.isLoading} error={query.data ? null : query.error} isEmpty={all.length === 0} emptyMessage="Nothing has been asked for yet.">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-3">
              <ListSearch search={search} label="Find a purchase request" placeholder="Find by item, team or person" noun={['request', 'requests']} />
              {all.length > 1 && (
                <GroupByControl
                  value={by}
                  onChange={(next) => {
                    setBy(next)
                    writeGroupBy('purchases', next)
                  }}
                />
              )}
              <ActionButton
                tone="quiet"
                size="sm"
                className="self-start"
                onClick={() =>
                  void writeWorkbook([purchasesSheet(search.shown)], 'purchase-requests.xlsx').catch((err: unknown) =>
                    showToast(humanError(err, 'The spreadsheet could not be made. Try again.', isAdmin), 'error', 6000),
                  )
                }
              >
                Export to Excel
              </ActionButton>
            </div>

            {(waiting.length > 0 || !search.searching) && (
              <section aria-labelledby="purchases-waiting" className="flex flex-col gap-3">
                <h2 id="purchases-waiting" className="text-headline-sm text-on-surface">
                  Waiting on you
                </h2>
                {waiting.length > 0 ? list(waiting) : <p className="text-body-md text-on-surface-variant">Nothing waiting on you.</p>}
              </section>
            )}
            {going.length > 0 && (
              <section aria-labelledby="purchases-going" className="flex flex-col gap-3">
                <h2 id="purchases-going" className="text-headline-sm text-on-surface">
                  In progress
                </h2>
                {list(going)}
              </section>
            )}
            {finished.length > 0 && (
              <section aria-labelledby="purchases-finished" className="flex flex-col gap-3">
                <h2 id="purchases-finished" className="text-headline-sm text-on-surface">
                  Finished
                </h2>
                {list(finished)}
              </section>
            )}
          </div>
        </QueryState>

        <ApprovalBreakdownCard page="purchases" />
      </div>
    </div>
  )
}
