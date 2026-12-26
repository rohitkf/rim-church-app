import { z } from 'zod'
import { supabase } from './supabaseClient'
import { PERMISSIONS_KEY } from './usePermissions'

/** Under the rights' own key: a list saved anywhere reads these again. */
export const APPROVALS_KEY = [...PERMISSIONS_KEY, 'approvals'] as const

const sourceSchema = z.object({
  kind: z.enum(['team', 'heads', 'person', 'pastors', 'role', 'owner', 'admins']),
  /** The team's name, where a team has it. */
  source: z.string().nullable(),
  people: z.array(z.string()),
})
/** Where some people have a right from. `asked`: the step goes to them and emails them; the rest may do it all the same. */
const rightSchema = z.array(sourceSchema.extend({ asked: z.boolean() }))
const headsSchema = z.array(z.object({ team: z.string(), people: z.array(z.string()) }))

const claimsSchema = z.object({
  heads: headsSchema,
  categories: z.array(sourceSchema.extend({ category: z.string() })),
  approve: rightSchema,
  pay: rightSchema,
  listed: z.array(z.string()),
})
const purchasesSchema = z.object({ heads: headsSchema, approve: rightSchema, buy: rightSchema, office: rightSchema, pastors: z.array(z.string()) })

export type Source = z.infer<typeof sourceSchema>
export type Right = z.infer<typeof rightSchema>
export type TeamHeads = z.infer<typeof headsSchema>
export type ClaimApprovals = z.infer<typeof claimsSchema>
export type PurchaseApprovals = z.infer<typeof purchasesSchema>

async function fetchBreakdown(page: 'claims' | 'purchases'): Promise<unknown> {
  const { data, error } = await supabase.rpc('approval_breakdown', { p_page: page })
  if (error) throw error
  return data
}

/** Who does each step, and where they have it from (0431): worked out from the lists as they are now. The Owner's alone. */
export const fetchClaimApprovals = async (): Promise<ClaimApprovals> => claimsSchema.parse(await fetchBreakdown('claims'))
export const fetchPurchaseApprovals = async (): Promise<PurchaseApprovals> => purchasesSchema.parse(await fetchBreakdown('purchases'))

const KIND_LABEL = { person: 'By name', pastors: 'Pastors', role: 'By their role', owner: 'Owner', admins: 'Admins' }

export function sourceLabel({ kind, source }: Pick<Source, 'kind' | 'source'>): string {
  if (kind === 'team') return source ?? 'A team'
  if (kind === 'heads') return `${source ?? 'A team'}, its Heads`
  return KIND_LABEL[kind]
}

/** Whoever a step goes to, each once, as a list of names. */
export function askedNames(...rights: (Right | string[])[]): string {
  const names = rights.flatMap((right) => right.flatMap((r) => (typeof r === 'string' ? [r] : r.asked ? r.people : [])))
  return [...new Set(names)].sort((a, b) => a.localeCompare(b)).join(', ') || 'Nobody yet'
}
