import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter } from 'react-router-dom'
import { RequestTile } from '../components/RequestTile'
import { useNamed } from './useNamed'

const read = { isSuccess: true, fetchStatus: 'idle', isFetchedAfterMount: true }
function List({ ids = ['a', 'b', 'c'], reading = read }: { ids?: string[]; reading?: typeof read }) {
  const named = useNamed('claim', (id) => ids.includes(id), (id) => `claim-${id}`, reading)
  return (
    <>
      <Link to="/?claim=b">the link to b</Link>
      <Link to="/">the page</Link>
      {named.missing && <p>not here</p>}
      {ids.map((id) => (
        <div key={id} id={`claim-${id}`}>
          <RequestTile name={`Claim ${id}`} amount="£1" who="Hana" steps={[]} status="Waiting" defaultOpen={id === named.id} visit={named.visit}>
            <input aria-label={`Note on ${id}`} />
          </RequestTile>
        </div>
      ))}
    </>
  )
}
const draw = (at: string, props: Parameters<typeof List>[0] = {}) => {
  render(<MemoryRouter initialEntries={[at]}><List {...props} /></MemoryRouter>)
  return userEvent.setup()
}
const tile = (id: string) => screen.getByRole('button', { name: new RegExp(`^Claim ${id},`) })
const opened = () => ['a', 'b', 'c'].filter((id) => tile(id).getAttribute('aria-expanded') === 'true')

describe('the one a link names', () => {
  it('is opened and gone to, with every other shut', () => {
    const went = vi.fn()
    Element.prototype.scrollIntoView = went
    draw('/?claim=b')
    expect(opened()).toEqual(['b'])
    expect(went.mock.contexts).toEqual([document.getElementById('claim-b')])
  })

  it('shuts what somebody had open already, and loses nothing written in it', async () => {
    const user = draw('/')
    await user.click(tile('a'))
    await user.type(screen.getByLabelText('Note on a'), 'half a note')
    await user.click(tile('c'))
    await user.click(screen.getByText('the link to b'))
    expect(opened()).toEqual(['b'])
    await user.click(tile('a'))
    expect(screen.getByLabelText('Note on a')).toHaveValue('half a note')
  })

  it('opens again when the same link is followed again', async () => {
    const went = vi.fn()
    Element.prototype.scrollIntoView = went
    const user = draw('/?claim=b')
    await user.click(tile('b'))
    await user.click(tile('a'))
    await user.click(screen.getByText('the link to b'))
    expect(opened()).toEqual(['b'])
    expect(went).toHaveBeenCalledTimes(2)
  })

  it('leaves everything as it is when the page is opened without one', async () => {
    const user = draw('/?claim=b')
    await user.click(tile('a'))
    await user.click(screen.getByText('the page'))
    expect(opened()).toEqual(['a', 'b'])
  })

  it('is said to be missing only once the list has been read', () => {
    draw('/?claim=z', { reading: { isSuccess: true, fetchStatus: 'fetching', isFetchedAfterMount: false } })
    expect(screen.queryByText('not here')).toBeNull()
    draw('/?claim=z')
    expect(screen.getByText('not here')).toBeInTheDocument()
  })
})
