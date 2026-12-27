import { GrantListsCard } from './GrantListsCard'
import { useGrantList } from '../lib/useGrantList'
import { usePermissions } from '../lib/usePermissions'

/**
 * Who can use the card (0447), on the page itself. Whoever keeps the tracker adds to the card list, and only the Owner
 * chooses who keeps it: an Admin gives neither (`mayGive`), as the Owner asked.
 */
export function CardPeopleCard() {
  const { can, holder } = usePermissions()
  const holders = useGrantList('card.hold')
  const keepers = useGrantList('card.manage')
  if (!can('card.manage')) return null
  return (
    <GrantListsCard
      title="Who can use the card"
      hint="The Owner, the Pastors and the Admins already can. Nobody else sees this page until they are added."
      lists={[
        { list: holders, label: 'Card list', does: 'They can be given the card, and see who has it now. They do not see the record.', warn: null },
        ...(holder.owner
          ? [{ list: keepers, label: 'Can add people', does: 'They add people to the card list, as the Pastors can. They also see the whole record, add cards, put mistakes right, and are told when the card is lost or goes in or out of the safe. Only you can change who is here.', warn: null }] : []),
      ]}
    />
  )
}
