import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PurchaseRequestCard } from './PurchaseRequestCard'
import { toPutRight } from '../test/putRight'
import { unmarked } from '../test/required'
import type { Purchase, PurchaseStage, PurchaseViewer } from '../lib/purchases'

/* One purchase request (0417): where it is, and what whoever it waits on does. */

const db = vi.hoisted(() => ({ calls: [] as { fn: string; args?: unknown }[], fail: null as null | { fn: string; error: unknown } }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false }) }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: async (fn: string, args: unknown) => {
      db.calls.push({ fn, args })
      return { data: null, error: db.fail?.fn === fn ? db.fail.error : null }
    },
    from: (table: string) => ({
      select: () => ({ eq: async () => ({ data: [{ path: 'p1/a.pdf' }], error: null }) }),
      delete: () => ({ eq: () => ({ select: () => ({ single: async () => (db.calls.push({ fn: `delete ${table}` }), { data: {}, error: null }) }) }) }),
    }),
    storage: {
      from: () => ({
        upload: async () => (db.calls.push({ fn: 'upload' }), { error: null }),
        remove: async (paths: string[]) => (db.calls.push({ fn: 'remove', args: paths }), { error: null }),
        createSignedUrl: async () => ({ data: { signedUrl: 'blob:x' }, error: null }),
      }),
    },
  },
}))
beforeEach(() => Object.assign(db, { calls: [], fail: null }))
const did = () => db.calls.map((c) => c.fn)

const stage = (mine: boolean): PurchaseStage => ({ request_id: 'p1', head_people: ['Asha Mathew', 'Ben Thomas'], second_people: ['Paul George'], buy_people: ['Mary Jacob'], mine })
const request = (over: Partial<Purchase> = {}): Purchase => ({
  id: 'p1', department_id: 'media', requested_by: 'hana', item_name: 'Radio mic', kind: 'asset', quantity: 2, estimated_cost: 120, product_url: 'https://www.shop.example/mic',
  reason: 'The old one drops out', decision_note: null, decided_at: null, created_at: '2026-12-01T09:00:00Z', inventory_item_id: null, status: 'requested', step: 'head', number: 7,
  specs: 'Handheld', supplier: null, insurance: 'None', responsible_id: 'ben', responsible_name: 'Ben Thomas', location: 'Cupboard', requester: null, decider: null, department: { name: 'Media', color: null },
  submitted_by: 'hana', submitted_at: '2026-12-02T09:00:00Z', updated_at: '2026-12-02T09:00:00.123456+00:00', question_at: null, head_at: null, head_total: null, head_url: null, head_note: null, second_at: null, second_note: null,
  bought_at: null, paid_total: null, bought_note: null, files: [], events: [{ id: 'e1', kind: 'sent', by_name: 'Hana Head', note: null, at: '2026-12-02T09:00:00Z' }], stage: stage(true), ...over,
})
const viewer = (over: Partial<PurchaseViewer> = {}): PurchaseViewer => ({ me: 'me', isOwner: false, can: () => false, leads: [], headOf: [], previewing: false, ...over })

function show(r: Purchase, v = viewer()) {
  const onChanged = vi.fn(async () => {})
  const onEdit = vi.fn()
  render(<PurchaseRequestCard request={r} viewer={v} open onChanged={onChanged} onEdit={onEdit} />)
  return { user: userEvent.setup(), onChanged, onEdit }
}
const pdf = (name: string) => new File(['x'], name, { type: 'application/pdf' })

describe('a purchase request', () => {
  it('is shut to start with: how much, who asked, and what it waits for', async () => {
    render(<PurchaseRequestCard request={request()} viewer={viewer()} onChanged={async () => {}} onEdit={() => {}} />)
    const tile = screen.getByRole('button')
    expect(tile).toHaveTextContent('Hana Head')
    expect(tile).toHaveTextContent('Waiting for the team’s price check')
    expect(screen.queryByText('Handheld')).not.toBeInTheDocument()
    await userEvent.setup().click(tile)
    expect(screen.getByText('Handheld')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Check the price' })).toBeVisible()
  })

  it('says where it is, who it goes to and everything about it', () => {
    show(request({ stage: stage(false) }))
    expect(screen.getByText('This request goes to Asha Mathew or Ben Thomas to check the price.')).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Where purchase request 7 has got to' })).getAllByRole('listitem')).toHaveLength(5)
    expect(screen.getByRole('link', { name: /shop\.example/ })).toHaveAttribute('href', 'https://www.shop.example/mic')
    expect(screen.getByText('Handheld')).toBeInTheDocument()
    // Nothing for them to do: the one button is the tile's own, which shuts it.
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('never makes a link of something that is not a web address', () => {
    show(request({ product_url: 'javascript:alert(1)' }))
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('asks the Head for the price, why there, and proof, then sends the proof first', async () => {
    const { user, onChanged } = show(request())
    await user.click(screen.getByRole('button', { name: 'Check the price' }))
    await user.clear(screen.getByRole('textbox', { name: /Total price/ }))
    await user.click(screen.getByRole('button', { name: 'Approve' }))
    expect(toPutRight()).toHaveLength(3)
    expect(unmarked()).toEqual([])
    await user.type(screen.getByRole('textbox', { name: /Total price/ }), '229.99')
    await user.type(screen.getByRole('textbox', { name: /best and cheapest/ }), 'Compared three shops')
    await user.upload(screen.getByLabelText('Add a screenshot or a quote'), pdf('prices.pdf'))
    db.fail = { fn: 'purchase_head_approve', error: { code: '', message: 'TypeError: Failed to fetch' } }
    await user.click(screen.getByRole('button', { name: 'Approve' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    // What was typed is still there, and the proof that went up is not sent again.
    db.fail = null
    await user.click(screen.getByRole('button', { name: 'Approve' }))
    await waitFor(() => expect(screen.queryByRole('form', { name: 'Check the price' })).not.toBeInTheDocument())
    expect(did()).toEqual(['upload', 'purchase_add_file', 'purchase_head_approve', 'purchase_head_approve'])
    expect(db.calls.at(-1)?.args).toEqual({ p_request: 'p1', p_total: 229.99, p_url: 'https://www.shop.example/mic', p_note: 'Compared three shops', p_seen: '2026-12-02T09:00:00.123456+00:00' })
    expect(onChanged).toHaveBeenCalled()
  })

  it('keeps its buttons, and says why, when somebody else moved it on while a form was open', async () => {
    const user = userEvent.setup()
    const props = { viewer: viewer(), open: true, onEdit: () => {} }
    const { rerender } = render(<PurchaseRequestCard {...props} request={request({ step: 'buying', head_total: 230 })} onChanged={async () => {
      rerender(<PurchaseRequestCard {...props} request={request({ step: 'second' })} onChanged={async () => {}} />)
    }} />)
    await user.click(screen.getByRole('button', { name: 'Mark bought' }))
    await user.upload(screen.getByLabelText('Add the receipt'), pdf('r.pdf'))
    db.fail = { fn: 'purchase_bought', error: { code: '22023', message: 'This is not waiting to be bought.' } }
    await user.click(screen.getByRole('button', { name: 'Mark bought' }))
    expect(await screen.findByText('This is not waiting to be bought.')).toBeInTheDocument()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Approve' })).toBeEnabled()
  })

  it('puts the keyboard in the form it opens, and back on the button when it is cancelled', async () => {
    const { user } = show(request())
    await user.click(screen.getByRole('button', { name: 'Check the price' }))
    expect(screen.getByRole('textbox', { name: /Total price/ })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('button', { name: 'Check the price' })).toHaveFocus()
  })

  it('takes a total as large as a request may be sent for', async () => {
    const { user } = show(request({ quantity: 200, estimated_cost: 600 }))
    await user.click(screen.getByRole('button', { name: 'Check the price' }))
    await user.click(screen.getByRole('button', { name: 'Approve' }))
    expect(screen.queryByText(/Give the total price/)).not.toBeInTheDocument()
  })

  it('takes another receipt from whoever buys, once it is bought', async () => {
    const { user } = show(request({ step: 'bought', paid_total: 230, stage: stage(false) }), viewer({ can: (c) => c === 'buy.purchase' }))
    await user.upload(screen.getByLabelText('Add a receipt'), pdf('better.pdf'))
    await waitFor(() => expect(did()).toEqual(['upload', 'purchase_add_file']))
  })

  it('approves once, however fast it is pressed', async () => {
    show(request({ step: 'second', head_at: '2026-12-03T09:00:00Z', head_total: 230 }))
    const approve = screen.getByRole('button', { name: 'Approve' })
    fireEvent.click(approve)
    fireEvent.click(approve)
    await waitFor(() => expect(approve).toBeEnabled())
    expect(did()).toEqual(['purchase_approve'])
  })

  it('is not sent back without why, and shows what the database said when it refuses', async () => {
    const { user } = show(request({ step: 'second' }))
    await user.click(screen.getByRole('button', { name: 'Send back' }))
    await user.click(screen.getByRole('button', { name: 'Send back' }))
    expect(did()).toEqual([])
    db.fail = { fn: 'purchase_decline', error: { code: '22023', message: 'This is settled already.' } }
    await user.type(screen.getByRole('textbox', { name: /Why it is sent back/ }), 'Too dear')
    await user.click(screen.getByRole('button', { name: 'Send back' }))
    expect(await screen.findByText('This is settled already.')).toBeInTheDocument()
  })

  it('needs the receipt, and why when it cost more than was approved', async () => {
    const { user } = show(request({ step: 'buying', head_at: '2026-12-03T09:00:00Z', head_total: 230, second_at: '2026-12-04T09:00:00Z' }))
    await user.click(screen.getByRole('button', { name: 'Mark bought' }))
    const paid = screen.getByRole('textbox', { name: /What was paid/ })
    expect(paid).toHaveValue('230.00')
    await user.clear(paid)
    await user.type(paid, '240')
    await user.click(screen.getByRole('button', { name: 'Mark bought' }))
    expect(toPutRight()).toEqual(['Add the receipt.', 'That is more than the £230.00 approved. Say why.'])
    await user.upload(screen.getByLabelText('Add the receipt'), pdf('receipt.pdf'))
    await user.type(screen.getByRole('textbox', { name: /Why it cost more/ }), 'Delivery')
    await user.click(screen.getByRole('button', { name: 'Mark bought' }))
    await waitFor(() => expect(did()).toEqual(['upload', 'purchase_add_file', 'purchase_bought']))
    expect(db.calls.at(-1)?.args).toEqual({ p_request: 'p1', p_paid: 240, p_note: 'Delivery' })
  })

  it('says why it came back, and lets whoever asked send it again', async () => {
    const { user, onEdit } = show(request({ step: 'declined', status: 'declined', decision_note: 'Find a cheaper one', stage: stage(false) }), viewer({ me: 'hana', can: (c) => c === 'inv.purchase_ask' }))
    expect(screen.getByText('Find a cheaper one')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Change and send again' }))
    expect(onEdit).toHaveBeenCalled()
  })

  it('shows what was asked on the card, and sends the answer to it', async () => {
    const asked = { id: 'q1', kind: 'asked', by_name: 'Asha Mathew', note: 'Which colour?', at: '2026-12-03T09:00:00Z' }
    const { user } = show(request({ question_at: asked.at, stage: stage(false), events: [asked] }), viewer({ me: 'hana' }))
    expect(within(screen.getByRole('region', { name: 'Messages about purchase request 7' })).getByText('Which colour?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Answer' }))
    await user.click(screen.getByRole('button', { name: 'Send the answer' }))
    expect(screen.getByText('Write your answer.')).toBeInTheDocument()
    expect(did()).toEqual([])
    await user.type(screen.getByRole('textbox', { name: /Your answer/ }), 'Black')
    db.fail = { fn: 'purchase_answer', error: { code: '22023', message: 'This is settled already.' } }
    await user.click(screen.getByRole('button', { name: 'Send the answer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('This is settled already.')
    expect(screen.getByRole('textbox', { name: /Your answer/ })).toHaveValue('Black')
    db.fail = null
    await user.click(screen.getByRole('button', { name: 'Send the answer' }))
    await waitFor(() => expect(screen.queryByRole('form')).not.toBeInTheDocument())
    expect(db.calls.at(-1)).toEqual({ fn: 'purchase_answer', args: { p_request: 'p1', p_note: 'Black' } })
  })

  it('lets whoever has it ask, and whoever asked for it write with no question waiting', async () => {
    const { user } = show(request())
    await user.click(screen.getByRole('button', { name: 'Ask a question' }))
    await user.type(screen.getByRole('textbox', { name: /What would you like to know/ }), 'Why two?')
    await user.click(screen.getByRole('button', { name: 'Send the question' }))
    await waitFor(() => expect(db.calls.at(-1)).toEqual({ fn: 'purchase_ask', args: { p_request: 'p1', p_note: 'Why two?' } }))
    cleanup()
    show(request({ stage: stage(false) }), viewer({ me: 'ben' }))
    expect(screen.getByRole('button', { name: 'Write a message' })).toBeInTheDocument()
  })

  it('takes its files out of the bucket before it is deleted', async () => {
    const { user } = show(request({ stage: stage(false) }), viewer({ me: 'hana' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(did()).toEqual(['remove', 'delete purchase_requests']))
  })
})
