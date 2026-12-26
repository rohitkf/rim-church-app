import { GrantListsCard } from './GrantListsCard'
import { useGrantList } from '../lib/useGrantList'
import { usePermissions } from '../lib/usePermissions'

/** Who an expense claim goes to after the team's Head (0420): the same lists Purchase Requests keeps of its own. */
export function ClaimListsCard() {
  const { can } = usePermissions()
  const approvers = useGrantList('claims.decide')
  const payers = useGrantList('claims.handle')
  if (!can('app.permissions')) return null
  return (
    <GrantListsCard
      title="Who claims go to"
      hint="Each team’s Head and Assisting Heads approve its claims first. A category may have approvers of its own before them: see Categories."
      lists={[
        {
          list: approvers,
          label: 'Final approvers',
          does: 'Once the Team Head has approved a claim, one of them gives the final approval. They see every claim with its bank details, and are emailed when it is paid. Pastors are final approvers already, unless Access & Privileges says otherwise.',
          warn: 'Nobody is named here. The Pastors are asked, or the Owner and the Admins if none of them may.',
        },
        {
          list: payers,
          label: 'Accounts',
          does: 'They pay a claim once it has the final approval, so they see every claim with its bank details. Whoever approved a claim cannot also pay it.',
          warn: 'Nobody is named here. A Pastor who may is asked to pay, or the Owner and the Admins.',
        },
      ]}
    />
  )
}
