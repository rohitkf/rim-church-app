import { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ClaimCategoriesCard } from '../components/ClaimCategoriesCard'
import { ClaimEmailsCard } from '../components/ClaimEmailsCard'
import { ApprovalBreakdownCard } from '../components/ApprovalBreakdownCard'
import { ClaimListsCard } from '../components/ClaimListsCard'
import { ExpenseClaimCard } from '../components/ExpenseClaimCard'
import { ExpenseClaimForm } from '../components/ExpenseClaimForm'
import { ClaimPdfPreview } from '../components/ClaimPdfPreview'
import { ListSearch } from '../components/ListSearch'
import { GroupByControl, RequestGroups } from '../components/RequestGroups'
import { MIXED, groupRequests, readGroupBy, writeGroupBy } from '../lib/requestGroups'
import { RecentlyDeleted } from '../components/RecentlyDeleted'
import { RECYCLE_BIN_KEY, deletedWithUndo } from '../lib/recycleBin'
import { notRead } from '../lib/notRead'
import { QueryState } from '../components/QueryState'
import { LinkMissing } from '../components/ShareLink'
import { ActionButton, PageHeader, SectionTile, SegmentedControl, Tile } from '../components/Surface'
import { Select, selectPillClasses, selectPillOnClasses } from '../components/Select'
import {
  CLAIM_CATEGORIES_KEY,
  CLAIM_EMAILS_KEY,
  EXPENSE_CLAIMS_KEY,
  announceClaim,
  answerQuestion,
  askStandIn,
  attachPaymentProof,
  attachReceipt,
  claimNeedsMe,
  claimItemsSheet,
  claimsByCategorySheet,
  claimsSheet,
  fetchClaimCategories,
  declareTax,
  lastGuestEmails,
  setPayeeEmail,
  setClaimCategory,
  deleteClaim,
  clearOrphanReceipts,
  mayDeleteClaim,
  editClaim,
  editSendsBack,
  emailClaimToMe,
  fetchClaimPdf,
  claimPdfFileName,
  fetchClaimEmails,
  fetchExpenseClaims,
  formatPounds,
  raiseClaim,
  setStandIn,
  waitsForTeam,
  setNoReceiptReason,
  setItemNoReceiptReason,
  setItemCategory,
  claimItems,
  takeStep,
  type ClaimDraft,
  type ClaimViewer,
  type ExpenseClaim,
  categoryNow,
} from '../lib/expenses'
import { PURCHASES_KEY, fetchClaimStart } from '../lib/purchases'
import { showToast } from '../lib/toast'
import { EXPENSE_CLAIM_GUIDE } from '../lib/guides'
import { startTour, subscribeTour } from '../lib/tour'
import { downloadFile } from '../lib/downloadFile'
import { useListSearch } from '../lib/useListSearch'
import { useNamed } from '../lib/useNamed'
import { useMyTeams } from '../lib/useMyTeams'
import { usePermissions } from '../lib/usePermissions'
import { writeWorkbook } from '../lib/writeWorkbook'
import { humanError } from '../lib/humanError'

type Show = 'todo' | 'waiting' | 'all'

/** Proof already on its claim: a retry after half of it failed does not put a file there twice. */
const attached = new WeakSet<File>()
async function attachOnce(claimId: string, file: File) {
  if (attached.has(file)) return
  await attachPaymentProof(claimId, file)
  attached.add(file)
}

/**
 * Expense Claims (0343): money spent for the church, asked back.
 *
 * Three pages in one, by who is looking. Anybody on a team sees the claims
 * they raised and a button to raise another. A Team Head or Assisting Head
 * sees as well what their team waits for them to approve first (0416). The
 * accounts and the final approvers see every claim, the ones waiting on them first, each with
 * its buttons on its face — the Owner asked for it "pretty simple for
 * Pastor to use". Somebody can be both, and sees both.
 *
 * A preview reads the rights as the previewed standing would have them,
 * and narrows what is drawn to match: a Head's preview shows the claims
 * its viewer raised and that team's, whatever the viewer may read.
 */
export function ExpenseClaimsPage() {
  const { session, isSuperAdmin, ledDepartmentIds, viewAs, roles } = useAuth()
  const isPastor = roles.some((r) => r.role_type === 'pastor')
  const myId = session?.user.id ?? null
  const { can } = usePermissions()
  const { teamIds } = useMyTeams()
  const queryClient = useQueryClient()
  const raises = can('claims.raise')
  const handles = can('claims.handle')
  const decides = can('claims.decide')
  const sees = handles || decides
  const viewer: ClaimViewer = useMemo(() => ({ me: myId, handles, decides, isOwner: isSuperAdmin }), [myId, handles, decides, isSuperAdmin])

  const [raising, setRaising] = useState(false)
  const [by, setBy] = useState(() => readGroupBy('claims', 'category'))
  const [editing, setEditing] = useState<ExpenseClaim | null>(null)
  // "How it works" (lib/guides): the guide's address asks for the form, empty, for as long as the
  // guide is on. When the guide ends, or the form is closed, the address goes back to the page's own.
  const [params, setParams] = useSearchParams()
  const guided = params.get('guide') === 'raise'
  const endGuide = () => {
    if (!guided) return
    const next = new URLSearchParams(params)
    next.delete('guide')
    setParams(next, { replace: true })
  }
  useEffect(
    () =>
      subscribeTour((run) => {
        // Nothing to put back unless the guide's mark is on the address.
        if (run || !new URLSearchParams(window.location.search).has('guide')) return
        setParams(
          (was) => {
            if (!was.has('guide')) return was
            const next = new URLSearchParams(was)
            next.delete('guide')
            return next
          },
          { replace: true },
        )
      }),
    [setParams],
  )
  // Claiming back what was bought for a purchase request (0427): its address names the request, and the form starts from it.
  const buyingId = raises ? params.get('purchase') : null
  const start = useQuery({
    queryKey: ['claim-start', buyingId],
    queryFn: () => fetchClaimStart(buyingId ?? ''),
    enabled: !!buyingId && !!myId,
    // Read once: read again, it would take away what has been typed since.
    staleTime: Infinity,
    gcTime: 0,
  })
  const closeForm = () => {
    setRaising(false)
    setEditing(null)
    endGuide()
    if (buyingId) setParams({}, { replace: true })
  }
  const formOpen = !!editing || !!buyingId
  // Change is pressed on a claim further down, and a request sends them here: the form is up at the top.
  useEffect(() => {
    if (formOpen) document.getElementById('claim-form')?.scrollIntoView?.({ block: 'start' })
  }, [formOpen, editing])
  // The claim whose PDF is open to look at (0361).
  const [previewing, setPreviewing] = useState<ExpenseClaim | null>(null)
  const [show, setShow] = useState<Show>('todo')
  // '' every category, 'none' the claims with none, else one category's id (0352).
  const [kind, setKind] = useState('')

  const query = useQuery({ queryKey: EXPENSE_CLAIMS_KEY, queryFn: fetchExpenseClaims, enabled: !!myId })
  // Receipts of claims gone for good, out of the bin as well (0359): whoever decides claims clears them, quietly, once a visit.
  useEffect(() => {
    if (decides && !viewAs) void clearOrphanReceipts().catch(() => 0)
  }, [decides, viewAs])
  const categories = useQuery({ queryKey: CLAIM_CATEGORIES_KEY, queryFn: fetchClaimCategories, enabled: !!myId })
  // Your own addresses (0345): a claim can be emailed to them again (0350). Not a preview's to send.
  const myAddresses = useQuery({ queryKey: CLAIM_EMAILS_KEY, queryFn: fetchClaimEmails, enabled: !!myId && !viewAs })
  const canEmailMe = !viewAs && (myAddresses.data?.length ?? 0) > 0
  const readable = useMemo(() => {
    // A preview asks the database as its viewer, so whose turn it is comes from the previewed teams instead.
    const mineFirst = (c: ExpenseClaim) => {
      if (c.raised_by === myId) return false
      const now = categoryNow(c)
      if (!now) return !!c.department_id && ledDepartmentIds.includes(c.department_id)
      const k = categories.data?.find((x) => x.id === now.id)
      return !!k && (k.approver_teams.some((id) => ledDepartmentIds.includes(id) || (!!now.whole_teams?.includes(id) && !!teamIds?.includes(id))) || k.approver_people.includes(myId ?? '') || (k.approver_pastors && isPastor))
    }
    const all = viewAs ? (query.data ?? []).map((c) => (c.stage ? { ...c, stage: { ...c.stage, first_mine: mineFirst(c) } } : c)) : (query.data ?? [])
    return all.filter((c) => sees || c.raised_by === myId || (viewAs ? mineFirst(c) : true))
  }, [query.data, categories.data, sees, myId, viewAs, ledDepartmentIds, teamIds, isPastor])
  const mine = useMemo(() => readable.filter((c) => c.raised_by === myId), [readable, myId])
  // Share, a bell, an email or the Dashboard names one claim: it is gone to and opened, once it is here, and the rest are shut.
  const link = useNamed('claim', (id) => readable.some((c) => c.id === id), (id) => `claim-${id}`, query)
  const openedId = link.id
  // Your own are under Your claims, not twice; the Owner, who may deal with their own, does so there.
  const others = useMemo(() => (sees ? readable.filter((c) => c.raised_by !== myId) : []), [readable, sees, myId])

  // What the team waits for a Head, or a stand-in, to approve first; then what they have done already (0416).
  const team = useMemo(() => (sees ? [] : readable.filter((c) => c.raised_by !== myId)), [readable, sees, myId])
  const teamTodo = team.filter((c) => waitsForTeam(c) && c.stage?.first_mine && c.status !== 'question')
  const teamRest = team.filter((c) => !teamTodo.includes(c))
  const todo = useMemo(() => others.filter((c) => claimNeedsMe(c, viewer)), [others, viewer])
  const waiting = useMemo(() => others.filter((c) => c.status === 'question'), [others])
  // The claim a link names is listed wherever it has got to, so there is something to open.
  const byTab = show === 'todo' ? others.filter((c) => todo.includes(c) || c.id === openedId) : show === 'waiting' ? waiting : others
  // Item by item (0403): a claim of several is under each of its items' categories.
  const listed = kind === '' ? byTab : byTab.filter((c) => claimItems(c).some((i) => (kind === 'none' ? !i.category_id : i.category_id === kind)))
  const kindOptions = [
    { value: '', label: 'Every category' },
    ...(categories.data ?? []).filter((k) => !k.hidden || others.some((c) => claimItems(c).some((i) => i.category_id === k.id))).map((k) => ({ value: k.id, label: k.name })),
    ...(others.some((c) => claimItems(c).some((i) => !i.category_id)) ? [{ value: 'none', label: 'No category' }] : []),
  ]
  const search = useListSearch(listed, (c) => [
    { text: `${c.raised_by_name} ${c.owed_to_name}`, weight: 3 },
    { text: c.what_for, weight: 2 },
    { text: `${c.team_name ?? ''} ${c.category?.name ?? ''} claim ${c.number}`, weight: 1 },
  ])
  const owedToday = todo.filter((c) => c.status === 'approved' && !c.church_card).reduce((sum, c) => sum + c.amount_pence, 0)

  const refresh = () => queryClient.invalidateQueries({ queryKey: EXPENSE_CLAIMS_KEY })
  const myTeams = useMemo(() => [...new Set([...(ledDepartmentIds ?? []), ...(teamIds ?? [])])], [ledDepartmentIds, teamIds])

  const submitNew = async (draft: ClaimDraft, files: File[][]) => {
    // Its items, with their categories and any reasons for no receipt, in one go (0403).
    const { id, itemIds } = await raiseClaim(draft)
    const failed: string[] = []
    for (const [i, list] of files.entries()) {
      for (const file of list) {
        try {
          // Each receipt with the item it is for.
          await attachReceipt(id, file, itemIds[i] ?? null)
        } catch {
          failed.push(file.name)
        }
      }
    }
    // The tax declaration its raiser accepted (0355). If it does not get through, the claim asks for it again.
    let undeclared = false
    if (draft.taxDeclaration) await declareTax(id, draft.taxDeclaration).catch(() => void (undeclared = true))
    // A guest's email (0358), before they are told it was sent: that first email goes when it is announced.
    let unemailed = false
    if (draft.payeeEmail) await setPayeeEmail(id, draft.payeeEmail).catch(() => void (unemailed = true))
    // Its receipts are on it (or could not be): now everybody is told, and the email carries them (0347).
    // If this does not get through, the database announces the claim itself within five minutes.
    await announceClaim(id).catch(() => undefined)
    if (draft.purchaseId) void queryClient.invalidateQueries({ queryKey: PURCHASES_KEY })
    await refresh()
    showToast(
      failed.length
        ? `Claim sent, but ${failed.join(', ')} did not upload — add it from the claim.`
        : undeclared
          ? 'Claim sent, but the tax declaration did not save — accept it again on the claim.'
          : unemailed
            ? 'Claim sent, but their email did not save — add it with Change.'
            : 'Claim sent. It says who it goes to next.',
      failed.length || undeclared || unemailed ? 'error' : 'success',
      failed.length || undeclared || unemailed ? 6000 : 2600,
    )
  }

  const submitEdit = async (draft: ClaimDraft, files: File[][]) => {
    if (!editing) return
    const itemIds = await editClaim(editing.id, draft)
    const failed: string[] = []
    for (const [i, list] of files.entries()) {
      for (const file of list) {
        try {
          await attachReceipt(editing.id, file, itemIds[i] ?? null)
        } catch {
          failed.push(file.name)
        }
      }
    }
    if (draft.taxDeclaration) await declareTax(editing.id, draft.taxDeclaration)
    if (editing.owed_guest && (draft.payeeEmail ?? null) !== (editing.payee_email ?? null)) await setPayeeEmail(editing.id, draft.payeeEmail ?? null)
    await refresh()
    // A change after a check or an approval sent it back (0351): say so, it is not the usual outcome.
    if (failed.length) showToast(`Claim changed, but ${failed.join(', ')} did not upload — add it from the claim.`, 'error', 6000)
    else showToast(editSendsBack(editing) ? 'Claim changed. It waits to be approved again.' : 'Claim changed')
  }

  const card = (c: ExpenseClaim) => (
    <li key={c.id} id={`claim-${c.id}`} className="scroll-mt-24">
      <ExpenseClaimCard
        claim={c}
        named={c.id === openedId}
        visit={link.visit}
        viewer={viewer}
        sees={sees}
        onStep={async (step, note, proof) => {
          // The proof first, so the one email that says it is paid carries it. If one will not go up, nothing is marked paid.
          try {
            for (const file of proof) await attachOnce(c.id, file)
            await takeStep(c.id, step, note)
          } finally {
            await refresh()
          }
          showToast(
            { check: 'Approved', approve: 'Approved', ask: 'Question sent', reject: 'Rejected', pay: 'Marked paid', close: 'Closed' }[step],
          )
        }}
        onProof={async (files) => {
          try {
            for (const file of files) await attachOnce(c.id, file)
          } finally {
            await refresh()
          }
          showToast('Proof of payment added')
        }}
        onStandIn={{
          ask: async (reason, suggested) => {
            await askStandIn(c.id, reason, suggested)
            await refresh()
            showToast('The final approvers have been told')
          },
          set: async (who) => {
            await setStandIn(c.id, who)
            await refresh()
            showToast(who ? 'They have been asked to approve it first' : 'Left with the Head it is with')
          },
        }}
        onAnswer={async (note) => {
          await answerQuestion(c.id, note)
          await refresh()
          showToast('Answer sent')
        }}
        categories={categories.data ?? []}
        onCategory={async (categoryId) => {
          await setClaimCategory(c.id, categoryId)
          await refresh()
          showToast('Category changed')
        }}
        onDeclare={async (words) => {
          await declareTax(c.id, words)
          await refresh()
          showToast('Tax declaration accepted')
        }}
        onReason={async (reason) => {
          await setNoReceiptReason(c.id, reason)
          await refresh()
          showToast('Reason saved')
        }}
        onAddReceipts={async (files, itemId) => {
          for (const file of files) await attachReceipt(c.id, file, itemId ?? null)
          await refresh()
          showToast(files.length === 1 ? 'Receipt added' : `${files.length} receipts added`)
        }}
        onItemReason={async (itemId, reason) => {
          await setItemNoReceiptReason(itemId, reason)
          await refresh()
          showToast('Reason saved')
        }}
        onItemCategory={async (itemId, categoryId) => {
          await setItemCategory(itemId, categoryId)
          await refresh()
          showToast('Category changed')
        }}
        onEdit={c.raised_by === myId && (c.status === 'raised' || c.status === 'question') ? () => setEditing(c) : undefined}
        onEmailMe={
          canEmailMe && (sees || c.raised_by === myId)
            ? async () => {
                const n = await emailClaimToMe(c.id)
                showToast(n === 1 ? 'On its way to your address' : `On its way to your ${n} addresses`)
              }
            : undefined
        }
        onDownloadPdf={
          // As the person signed in sees it: a preview would download the Owner's copy, not the role's.
          viewAs
            ? undefined
            : async () => {
                downloadFile(await fetchClaimPdf(c.id), claimPdfFileName(c.number), 'application/pdf')
              }
        }
        onPreviewPdf={viewAs ? undefined : () => setPreviewing(c)}
        onDelete={
          mayDeleteClaim(c, viewer)
            ? async () => {
                await deleteClaim(c)
                await refresh()
                // Into Recently deleted (0359): Undo puts it straight back.
                deletedWithUndo(c.raised_by === myId && ['raised', 'checked', 'question'].includes(c.status) ? 'Claim withdrawn' : 'Claim deleted', 'expense_claim', c.id, async () => {
                  await Promise.all([refresh(), queryClient.invalidateQueries({ queryKey: RECYCLE_BIN_KEY })])
                })
                void queryClient.invalidateQueries({ queryKey: RECYCLE_BIN_KEY })
              }
            : undefined
        }
      />
    </li>
  )

  // Under headings, by category or by team (the Owner, 29 December 2026). A claim of two sorts of thing is there once.
  const grouped = (claims: ExpenseClaim[]) =>
    groupRequests(
      claims,
      by,
      {
        team: (c) => c.team_name,
        category: (c) => {
          const sorts = [...new Set(claimItems(c).map((i) => i.category?.name ?? ''))]
          return sorts.length > 1 ? MIXED : sorts[0]
        },
      },
      (c) => c.amount_pence,
    )
  const list = (claims: ExpenseClaim[]) => <RequestGroups groups={grouped(claims)} money={formatPounds} card={card} />
  const groupBy = (
    <GroupByControl
      value={by}
      onChange={(next) => {
        setBy(next)
        writeGroupBy('claims', next)
      }}
    />
  )

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Expense Claims"
        description={
          sees
            ? 'Every claim for money spent for the church: check it, ask about it, approve it, pay it, close it.'
            : 'Claim back what you spent for the church. Your team approves it first, then the final approvers, and you are told at each step.'
        }
        action={
          raises && (
            <ActionButton tone="quiet" onClick={() => startTour([EXPENSE_CLAIM_GUIDE], 'guide')}>
              How it works
            </ActionButton>
          )
        }
      />

      <QueryState isLoading={notRead(query)} error={query.error}>
        <div className="flex flex-col gap-8">
          {link.missing && <LinkMissing what="expense claim" />}
          {raises && myId && (
            <section aria-label="Your claims" className="flex flex-col gap-4">
              {buyingId && !editing && (!start.data || start.data.claimed !== null) ? (
                <SectionTile id="claim-form" title="Claim it back">
                  <QueryState isLoading={notRead(start)} error={start.error}>
                    <p className="text-body-md text-on-surface">
                      {start.data ? `Purchase request ${start.data.number} is claimed back already, on expense claim ${start.data.claimed}.` : 'That purchase request is not here, or it has not been bought yet.'}
                    </p>
                  </QueryState>
                  <ActionButton tone="quiet" className="mt-4" onClick={closeForm}>
                    Close
                  </ActionButton>
                </SectionTile>
              ) : raising || editing || guided || buyingId ? (
                <SectionTile id="claim-form" title={editing ? `Change claim ${editing.number}` : start.data ? `Claim back purchase request ${start.data.number}` : 'Raise a claim'}>
                  <ExpenseClaimForm
                    key={editing?.id ?? buyingId ?? 'new'}
                    myId={myId}
                    myTeamIds={myTeams}
                    anyTeam={sees}
                    editing={editing ?? undefined}
                    from={editing ? undefined : (start.data ?? undefined)}
                    submit={editing ? submitEdit : submitNew}
                    guestEmails={lastGuestEmails(query.data ?? [])}
                    onDone={closeForm}
                    onCancel={closeForm}
                  />
                </SectionTile>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-headline-sm text-on-surface">Your claims</h2>
                  <ActionButton onClick={() => setRaising(true)}>Raise a claim</ActionButton>
                </div>
              )}
              {!sees && mine.length > 1 && groupBy}
              <div data-tour="claims-yours">
                {mine.length > 0 ? (
                  list(mine)
                ) : (
                  !raising && !guided && !buyingId && <p className="text-body-md text-on-surface-variant">Nothing claimed yet.</p>
                )}
              </div>
            </section>
          )}

          {!sees && (team.length > 0 || ledDepartmentIds.length > 0) && (
            <section aria-label="Your team’s claims" className="flex flex-col gap-4">
              <h2 className="text-headline-sm text-on-surface">Your team’s claims to approve</h2>
              {mine.length < 2 && team.length > 1 && groupBy}
              {teamTodo.length > 0 ? (
                list(teamTodo)
              ) : (
                <p className="text-body-md text-on-surface-variant">Nothing waiting on you.</p>
              )}
              {teamRest.length > 0 && (
                // Opened when a link names one of them, so there is something to go to.
                <details open={teamRest.some((c) => c.id === openedId)}>
                  <summary className="tap w-fit cursor-pointer text-label-md text-on-surface-variant hover:text-on-surface">Not waiting on you · {teamRest.length}</summary>
                  <div className="mt-3">{list(teamRest)}</div>
                </details>
              )}
            </section>
          )}

          {sees && (
            <section aria-label="Every claim" className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-headline-sm text-on-surface">{raises ? 'Everybody’s claims' : 'Claims'}</h2>
                {readable.length > 0 && (
                  <ActionButton
                    tone="quiet"
                    size="sm"
                    // Every claim this person may read, their own included: the accounts need the whole ledger.
                    onClick={() =>
                      void writeWorkbook(
                        [claimsSheet(readable), claimItemsSheet(readable), claimsByCategorySheet(readable, categories.data ?? [])],
                        `expense-claims-${new Date().toLocaleDateString('en-CA')}.xlsx`,
                      ).catch((err: unknown) => showToast(humanError(err, 'The spreadsheet could not be made.', false), 'error', 6000))
                    }
                  >
                    Export
                  </ActionButton>
                )}
              </div>
              <SegmentedControl
                kind="tab"
                label="Show"
                value={show}
                onChange={setShow}
                options={[
                  { value: 'todo', label: `To do · ${todo.length}` },
                  { value: 'waiting', label: `Asked · ${waiting.length}` },
                  { value: 'all', label: 'All' },
                ]}
              />
              {kindOptions.length > 2 && (
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={kind} onChange={setKind} options={kindOptions} aria-label="Category" className={kind ? selectPillOnClasses : selectPillClasses} />
                </div>
              )}
              {readable.length > 1 && groupBy}
              {show === 'todo' && owedToday > 0 && handles && (
                <p className="text-body-sm text-on-surface-variant">{formatPounds(owedToday)} approved and waiting to be paid.</p>
              )}
              {listed.length > 3 && <ListSearch search={search} label="Find a claim" placeholder="Find a claim: who, what for, team or number" noun={['claim', 'claims']} />}
              {search.shown.length > 0 ? (
                list(search.shown)
              ) : (
                <Tile>
                  <p className="text-body-md text-on-surface-variant">
                    {search.searching
                      ? 'No claim matches that.'
                      : show === 'todo'
                        ? 'Nothing waiting on you.'
                        : show === 'waiting'
                          ? 'No questions waiting on an answer.'
                          : 'No claims yet.'}
                  </p>
                </Tile>
              )}
            </section>
          )}

          {/* Your own addresses (0345): not a preview's to show, since they are yours. */}
          {/* The church's categories (0352): the Pastor's to keep, as whoever decides claims. */}
          <RecentlyDeleted kind="expense_claim" noun="claim" onPutBack={refresh} />
          {previewing && <ClaimPdfPreview claimId={previewing.id} number={previewing.number} onClose={() => setPreviewing(null)} />}
          <ClaimListsCard />
          {decides && <ClaimCategoriesCard />}
          {(raises || sees) && !viewAs && <ClaimEmailsCard />}
          <ApprovalBreakdownCard page="claims" />
        </div>
      </QueryState>
    </div>
  )
}
