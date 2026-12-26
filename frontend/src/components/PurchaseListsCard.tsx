import { GrantListsCard } from './GrantListsCard'
import { useGrantList } from '../lib/useGrantList'
import { usePermissions } from '../lib/usePermissions'

/**
 * Who a purchase request goes to after the team's Head (0417). With nobody named the database asks everybody who holds
 * the right, which is worth saying where the list is empty.
 */
export function PurchaseListsCard() {
  const { can } = usePermissions()
  const approvers = useGrantList('buy.approve')
  const buyers = useGrantList('buy.purchase')
  const office = useGrantList('buy.office')
  if (!can('app.permissions')) return null
  return (
    <GrantListsCard
      title="Who requests go to"
      hint="Each team’s Head and Assisting Heads check its requests first."
      lists={[
        { list: approvers, label: 'Secondary Approvers', does: 'Once the Team Head has checked the price, one of them approves it.', warn: 'Nobody is named here. The Pastors are asked, or the Owner and the Admins if there are none.' },
        { list: buyers, label: 'Purchasing Team', does: 'They are emailed to buy it once it is approved.', warn: 'Nobody is named here. The Owner and every Admin are asked to buy it.' },
        { list: office, label: 'Church Office', does: 'They are emailed the receipt and the details once it is bought.', warn: null },
      ]}
    />
  )
}
