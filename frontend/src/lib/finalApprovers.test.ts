import { beforeEach, describe, expect, it, vi } from 'vitest'

const { rpc, from } = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }))
vi.mock('./supabaseClient', () => ({ supabase: { rpc, from } }))

import {
  approverMaySign,
  fetchFinalApprovers,
  fetchMyFinalApproval,
  removeFinalApprover,
  saveFinalApprover,
  type FinalApprover,
} from './finalApprovers'
import migration from '../../../supabase/migrations/0410_people_named_to_give_the_final_approval.sql?raw'

beforeEach(() => {
  rpc.mockReset()
  from.mockReset()
})

const row = (over: Partial<FinalApprover> = {}): FinalApprover => ({
  user_id: 'u1',
  signs_pre: false,
  signs_during: false,
  signs_post: true,
  may_undo: false,
  profile: { first_name: 'Grace', last_name: 'Mensah' },
  ...over,
})

describe('people named to give the final approval (0410)', () => {
  it('may sign the parts they are named for, and take one back only with that right', () => {
    const after = row()
    expect(approverMaySign(after, 'post', 'head_verified')).toBe(true)
    expect(approverMaySign(after, 'pre', 'head_verified')).toBe(false)
    expect(approverMaySign(after, 'during', 'head_verified')).toBe(false)
    // Taking a final approval back: only with may_undo.
    expect(approverMaySign(after, 'post', 'coordinator_verified')).toBe(false)
    expect(approverMaySign(row({ may_undo: true }), 'post', 'coordinator_verified')).toBe(true)
    // Nobody named signs nothing.
    expect(approverMaySign(null, 'post', 'head_verified')).toBe(false)
    expect(migration).toContain('public.may_undo_sign_off(auth.uid(), svc, part)')
  })

  it('reads your own row, or none', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null })
    const eq = vi.fn(() => ({ maybeSingle }))
    from.mockReturnValue({ select: vi.fn(() => ({ eq })) })
    expect(await fetchMyFinalApproval('me')).toBeNull()
    expect(from).toHaveBeenCalledWith('checklist_final_approvers')
    expect(eq).toHaveBeenCalledWith('user_id', 'me')
  })

  it('lists everybody named, by name', async () => {
    const order = vi.fn().mockResolvedValue({
      data: [row({ user_id: 'b', profile: { first_name: 'Rose', last_name: 'Kurian' } }), row({ user_id: 'a', profile: { first_name: 'Ben', last_name: 'Thomas' } })],
      error: null,
    })
    from.mockReturnValue({ select: vi.fn(() => ({ order })) })
    expect((await fetchFinalApprovers()).map((a) => a.user_id)).toEqual(['a', 'b'])
  })

  it('names, changes and takes off through the database’s own functions', async () => {
    rpc.mockResolvedValue({ data: null, error: null })
    await saveFinalApprover('u1', { signs_pre: true, signs_during: false, signs_post: true, may_undo: false })
    expect(rpc).toHaveBeenLastCalledWith('checklist_final_approver_save', { p_user: 'u1', p_pre: true, p_during: false, p_post: true, p_undo: false })
    await removeFinalApprover('u1')
    expect(rpc).toHaveBeenLastCalledWith('checklist_final_approver_remove', { p_user: 'u1' })
  })
})
