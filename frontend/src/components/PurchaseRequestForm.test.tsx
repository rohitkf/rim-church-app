import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PurchaseRequestForm } from './PurchaseRequestForm'
import { toPutRight } from '../test/putRight'
import { unmarked } from '../test/required'
import type { PurchaseRequest } from '../lib/purchaseRequest'

/* Asking for something to be bought (0417): what it insists on, and that trying again never asks twice. */

const db = vi.hoisted(() => ({ log: [] as string[], inserted: [] as Record<string, unknown>[], sent: [] as Record<string, unknown>[], refuse: null as null | { code: string; message: string } }))
const church = vi.hoisted(() => ({ purchase_links_max: 3 }))
vi.mock('../lib/appSettings', () => ({ useAppSettings: () => church }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false }) }))
vi.mock('./PersonPicker', () => ({ PersonPicker: ({ label, onPick }: { label: string; onPick: (p: unknown) => void }) => <button type="button" onClick={() => onPick({ id: 'ben', first_name: 'Ben', last_name: 'Thomas' })}>{`Pick for ${label}`}</button> }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: async (fn: string, args: Record<string, unknown>) => {
      db.log.push(fn)
      if (fn === 'purchase_send') db.sent.push(args)
      return { error: fn === 'purchase_send' ? db.refuse : null }
    },
    from: () => ({
      insert: (row: Record<string, unknown>) => {
        db.log.push('insert')
        db.inserted.push(row)
        return { select: () => ({ single: async () => ({ data: { id: 'new1' }, error: null }) }) }
      },
      update: (row: Record<string, unknown>) => {
        db.log.push(`update ${Object.keys(row).length === 1 ? JSON.stringify(row) : 'details'}`)
        return { eq: () => ({ select: () => ({ single: async () => ({ data: {}, error: null }) }) }) }
      },
    }),
    storage: { from: () => ({ upload: async () => (db.log.push('upload'), { error: null }) }) },
  },
}))

beforeEach(() => Object.assign(db, { log: [], inserted: [], sent: [], refuse: null }))

const wish = (over: Partial<PurchaseRequest> = {}): PurchaseRequest => ({
  id: 'w1', department_id: 'media', requested_by: 'asha', item_name: 'Radio mic', kind: 'asset', quantity: 2, estimated_cost: 120, product_url: 'https://shop.example/mic', reason: 'The old one drops out',
  decision_note: null, decided_at: null, created_at: '2026-12-01T09:00:00Z', inventory_item_id: null, status: 'requested', brand: 'Shure', model: 'SM58', location: 'Cupboard',
  requester: null, decider: null, department: null, ...over,
})

function show(request?: PurchaseRequest) {
  const onDone = vi.fn()
  render(<PurchaseRequestForm myId="asha" teams={[{ id: 'media', name: 'Media' }, { id: 'audio', name: 'Audio' }]} request={request} onDone={onDone} onCancel={() => {}} />)
  return { user: userEvent.setup(), onDone }
}
const pdf = () => new File(['x'], 'quote.pdf', { type: 'application/pdf' })

describe('a purchase request', () => {
  it('says everything it still needs, each marked beforehand, and sends nothing', async () => {
    const { user } = show()
    await user.type(screen.getByRole('textbox', { name: /What is needed/ }), '   ')
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect(toPutRight()).toEqual([
      'Choose the team it is for.',
      'Say what is needed.',
      'Say roughly what one costs, like 149.99.',
      'Describe exactly what is needed.',
      'Say why it is needed.',
      'Give a link to it, or the name of the shop.',
      'Choose who will be responsible for it.',
      'Say where it will be kept.',
      'Say what insurance or protection it needs, or that it needs none.',
    ])
    expect(unmarked()).toEqual([])
    expect(db.log).toEqual([])
  })

  it('says who is paying: the church, unless it is self sponsored (0434)', async () => {
    const all = { insurance: 'None', specs: 'Handheld', responsible_id: 'ben', responsible_name: 'Ben' }
    const { user } = show(wish(all))
    expect(screen.getByRole('button', { name: 'The church' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Self sponsored' }))
    expect(screen.getByText('You pay for it yourself and don’t want the money back.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(db.sent).toHaveLength(1))
    expect(db.sent[0]).toMatchObject({ p_details: { self_sponsored: true } })
  })

  it('keeps the wish it wrote when sending fails, and sends that one the second time, its file once', async () => {
    db.refuse = { code: '22023', message: 'There is nobody to check this request yet. Ask the Owner to add Secondary Approvers.' }
    const { user, onDone } = show()
    await user.click(screen.getByRole('combobox', { name: 'Team' }))
    await user.click(screen.getByRole('option', { name: 'Media' }))
    const fill = (name: RegExp, value: string) => fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })
    fill(/What is needed/, 'Radio mic')
    fill(/Roughly what one costs/, '£1,120.50')
    fill(/Detailed specification/, 'Handheld')
    fill(/Why it is needed/, 'The old one drops out')
    fill(/Shop or supplier/, 'Gear4music')
    fill(/Where it will be kept/, 'Cupboard')
    fill(/Insurance or protection/, 'None')
    await user.click(screen.getByRole('button', { name: /^Pick for/ }))
    await user.upload(screen.getByLabelText('Add a picture or a quote'), pdf())
    // Twice, as fast as it goes.
    const send = screen.getByRole('button', { name: 'Send request' })
    fireEvent.click(send)
    fireEvent.click(send)
    expect(await screen.findByText(/There is nobody to check this request yet/)).toBeInTheDocument()
    expect(onDone).not.toHaveBeenCalled()
    db.refuse = null
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(onDone).toHaveBeenCalledWith('new1', true))
    expect(db.log).toEqual(['insert', 'upload', 'purchase_add_file', 'purchase_send', 'purchase_send'])
    expect(db.inserted[0]).toMatchObject({ department_id: 'media', requested_by: 'asha', item_name: 'Radio mic', estimated_cost: 1120.5 })
    expect(db.sent[1]).toMatchObject({ p_request: 'new1', p_details: { supplier: 'Gear4music', product_url: null, responsible_id: 'ben' } })
  })

  it('starts from the wish, its make and model as the specification, and writes no second one', async () => {
    const { user, onDone } = show(wish())
    expect(screen.queryByRole('combobox', { name: 'Team' })).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /Detailed specification/ })).toHaveValue('Shure SM58')
    await user.type(screen.getByRole('textbox', { name: /Insurance/ }), 'None')
    await user.click(screen.getByRole('button', { name: /^Pick for/ }))
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(onDone).toHaveBeenCalledWith('w1', true))
    expect(db.log).toEqual(['purchase_send'])
  })

  it('makes one agreed the old way a wish again before it is sent', async () => {
    const { user, onDone } = show(wish({ status: 'approved', insurance: 'None', responsible_id: 'ben', responsible_name: 'Ben' }))
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(db.log).toEqual(['update {"status":"requested"}', 'purchase_send'])
  })

  it('only corrects one the Head still has', async () => {
    const { user, onDone } = show(wish({ step: 'head', specs: 'Handheld', insurance: 'None', responsible_id: 'ben', responsible_name: 'Ben' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(onDone).toHaveBeenCalledWith('w1', false))
    expect(db.log).toEqual(['update details'])
  })

  it('takes other links up to the most the church allows, and sends each once (0451)', async () => {
    const { user } = show(wish({ insurance: 'None', specs: 'Handheld', responsible_id: 'ben', responsible_name: 'Ben', other_links: ['https://a.example/1'] }))
    await user.click(screen.getByRole('button', { name: 'Add another link' }))
    expect(screen.getByRole('textbox', { name: 'Other link 2' })).toHaveFocus()
    await user.keyboard('ftp://b.example')
    await user.click(screen.getByRole('button', { name: 'Add another link' }))
    await user.keyboard(' https://a.example/1 ')
    expect(screen.queryByRole('button', { name: 'Add another link' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect(toPutRight()).toEqual(['Other link 2 has to start with https://'])
    expect(screen.getByRole('textbox', { name: 'Other link 2' })).toHaveAttribute('aria-invalid', 'true')
    expect(db.sent).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Remove other link 2' }))
    await user.click(screen.getByRole('button', { name: 'Add another link' }))
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(db.sent[0]).toMatchObject({ p_details: { other_links: ['https://a.example/1'] } }))
  })

  it('refuses a link that is not one', async () => {
    const { user } = show(wish({ product_url: 'javascript:alert(1)' }))
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect(toPutRight()).toContain('A link starts with https://')
  })
})
