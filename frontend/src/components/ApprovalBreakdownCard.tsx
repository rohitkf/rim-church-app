import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { QueryState } from './QueryState'
import { SectionTile } from './Surface'
import { APPROVALS_KEY, askedNames, fetchClaimApprovals, fetchPurchaseApprovals, sourceLabel, type ClaimApprovals, type PurchaseApprovals, type Right, type TeamHeads } from '../lib/approvals'

interface RowProps {
  label: string
  children: ReactNode
}

function Row({ label, children }: RowProps) {
  return (
    <div className="grid gap-x-4 py-2 min-[560px]:grid-cols-[13rem_1fr]">
      <dt className="min-w-0 break-words text-body-sm font-semibold text-on-surface">{label}</dt>
      <dd className="min-w-0 break-words text-body-sm text-on-surface-variant">{children}</dd>
    </div>
  )
}

const Rows = ({ children }: { children: ReactNode }) => <dl className="divide-y divide-outline-variant">{children}</dl>

const names = (people: string[]) => people.join(', ') || 'Nobody yet'

function Stage({ title, does, children }: { title: string; does: string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-1">
      <h3 className="text-body-md font-semibold text-on-surface">{title}</h3>
      <p className="text-body-sm text-on-surface-variant">{does}</p>
      {children}
    </li>
  )
}

/** Who a step goes to, by where they have it from, then whoever may do it without being asked. */
function RightRows({ right }: { right: Right }) {
  const asked = right.filter((r) => r.asked)
  const rest = right.filter((r) => !r.asked)
  return (
    <>
      {!asked.some((r) => r.people.length > 0 && r.kind !== 'owner' && r.kind !== 'admins') && (
        <p className="rounded-[var(--radius-chip)] bg-accent-orange/10 px-3 py-2 text-body-sm text-on-surface">Nobody on a list may do this yet, so it goes to whoever else may.</p>
      )}
      <Rows>
        {asked.map((r) => (
          <Row key={sourceLabel(r)} label={sourceLabel(r)}>
            {names(r.people)}
          </Row>
        ))}
        {rest.length > 0 && (
          <Row label="May too, not emailed">{rest.map((r) => `${sourceLabel(r)}: ${names(r.people)}`).join('. ')}</Row>
        )}
      </Rows>
    </>
  )
}

function HeadRows({ heads, next }: { heads: TeamHeads; next: string }) {
  const without = heads.filter((h) => h.people.length === 0).map((h) => h.team)
  return (
    <Rows>
      {heads.filter((h) => h.people.length > 0).map((h) => (
        <Row key={h.team} label={h.team}>
          {names(h.people)}
        </Row>
      ))}
      {without.length > 0 && (
        <Row label="No Head yet">
          {without.join(', ')}. {next}
        </Row>
      )}
    </Rows>
  )
}

function Breakdown({ stages, emails, rule }: { stages: ReactNode; emails: ReactNode; rule: string }) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-body-sm text-on-surface-variant">You may take every step yourself. {rule}</p>
      <ol className="flex flex-col gap-6">{stages}</ol>
      <div className="flex flex-col gap-1">
        <h3 className="text-body-md font-semibold text-on-surface">Who is emailed, and when</h3>
        <Rows>{emails}</Rows>
      </div>
    </div>
  )
}

function Claims({ data }: { data: ClaimApprovals }) {
  const finals = askedNames(data.approve)
  return (
    <Breakdown
      rule="Nobody else deals with their own claim, or gives both the first and the final approval. Whoever approves a claim may pay it too."
      stages={
        <>
          <Stage title="1. Category approvers" does="Only for a category with approvers of its own. One of them approves before the Team Head.">
            {data.categories.length === 0 ? (
              <p className="py-2 text-body-sm text-on-surface-variant">No category has its own approvers, so every claim starts with the Team Head.</p>
            ) : (
              <Rows>
                {data.categories.map((c) => (
                  <Row key={`${c.category} ${sourceLabel(c)}`} label={`${c.category}: ${sourceLabel(c)}`}>
                    {c.people.length ? names(c.people) : 'Nobody yet, so this does not hold a claim up.'}
                  </Row>
                ))}
              </Rows>
            )}
          </Stage>
          <Stage title="2. Team Head" does="The Head or an Assisting Head of the team the claim is for. A Head’s own claim skips this.">
            <HeadRows heads={data.heads} next="Their claims go straight to the final approvers." />
          </Stage>
          <Stage title="3. Final approvers" does="One of them gives the final approval, and closes the claim at the end. They may also mark it paid. They see every claim with its bank details.">
            <RightRows right={data.approve} />
          </Stage>
          <Stage title="4. Accounts" does="One of them pays it. They see every claim with its bank details.">
            <RightRows right={data.pay} />
          </Stage>
        </>
      }
      emails={
        <>
          <Row label="A claim is sent">Whoever approves it first: the category’s approvers, or the Team Head, or {finals}.</Row>
          <Row label="A first approval">Whoever is next: the Team Head, then {finals}.</Row>
          <Row label="A Team Head is away">{finals}, to choose who stands in. Then whoever they choose.</Row>
          <Row label="A question">Whoever raised the claim. Then whoever asked, once it is answered.</Row>
          <Row label="Approved">{askedNames(data.pay)}, and whoever raised it.</Row>
          <Row label="Not approved">Whoever raised it.</Row>
          <Row label="Paid, or closed when nothing is owed">
            The whole record, to {finals}, whoever raised it, and everybody it came to for a first approval. Proof of payment added later goes to the final approvers and whoever raised it.
          </Row>
          <Row label="Every notification">{data.listed.length ? `${names(data.listed)}: they listed an address for claims.` : 'Nobody has listed an address for claims.'}</Row>
          <Row label="A guest owed the money">Sent, approved, not approved and paid, if the claim has their email address.</Row>
        </>
      }
    />
  )
}

function Purchases({ data }: { data: PurchaseApprovals }) {
  const seconds = askedNames(data.approve)
  const buyers = askedNames(data.buy)
  return (
    <Breakdown
      rule="Nobody else gives both approvals, or the second one on a request of their own."
      stages={
        <>
          <Stage title="1. Team Head" does="The Head or an Assisting Head of the team it is for checks the price. A Head checks their own.">
            <HeadRows heads={data.heads} next="Their requests go to the Secondary Approvers." />
          </Stage>
          <Stage title="2. Secondary Approvers" does="One of them approves it.">
            <RightRows right={data.approve} />
          </Stage>
          <Stage title="3. Purchasing Team" does="One of them buys it and adds the receipt.">
            <RightRows right={data.buy} />
          </Stage>
          <Stage title="4. Church Office" does="Nothing to approve. They are sent the receipt once it is bought.">
            <RightRows right={data.office} />
          </Stage>
        </>
      }
      emails={
        <>
          <Row label="A request is sent">The Head and Assisting Heads of the team it is for.</Row>
          <Row label="The price is checked">{seconds}.</Row>
          <Row label="Approved">{buyers}.</Row>
          <Row label="A question or message">Whoever it is put to. Then whoever asked, once it is answered.</Row>
          <Row label="Sent back">Whoever it goes back to.</Row>
          <Row label="Bought">
            The receipt and the details, to {askedNames(data.approve, data.buy, data.office, data.pastors)}. Also whoever asked for it, approved it or is responsible for it, and that team’s Heads.
          </Row>
        </>
      }
    />
  )
}

/* Fetched when the card is opened, and not before: most visits never open it. With no signal it waits, and says so. */
const NO_SIGNAL = 'This needs a signal. It loads as soon as there is one.'

function ClaimsBody() {
  const q = useQuery({ queryKey: [...APPROVALS_KEY, 'claims'], queryFn: fetchClaimApprovals })
  return (
    <QueryState isLoading={q.isLoading} error={q.data ? null : q.error} isEmpty={!q.data} emptyMessage={NO_SIGNAL}>
      {q.data && <Claims data={q.data} />}
    </QueryState>
  )
}

function PurchasesBody() {
  const q = useQuery({ queryKey: [...APPROVALS_KEY, 'purchases'], queryFn: fetchPurchaseApprovals })
  return (
    <QueryState isLoading={q.isLoading} error={q.data ? null : q.error} isEmpty={!q.data} emptyMessage={NO_SIGNAL}>
      {q.data && <Purchases data={q.data} />}
    </QueryState>
  )
}

/**
 * Every step, who may take it and where they have it from, and who is emailed when (0431). At the foot of Expense
 * Claims and Purchase Requests, for the Owner: a preview is not the Owner, so it is not in one.
 */
export function ApprovalBreakdownCard({ page }: { page: 'claims' | 'purchases' }) {
  const { isSuperAdmin } = useAuth()
  if (!isSuperAdmin) return null
  return (
    <SectionTile title="Who does what, and who is emailed" hint="Every step, and the people and teams it is open to now. Only you see this." collapsible defaultOpen={false}>
      {page === 'claims' ? <ClaimsBody /> : <PurchasesBody />}
    </SectionTile>
  )
}
