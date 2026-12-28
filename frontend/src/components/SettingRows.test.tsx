import { expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SaveBar } from './SettingRows'

/** In a long room it stood at the foot of the page, several screens below the bar that was pressed (28 December 2026). */
it('says why it was not saved in the bar that follows you down the page', () => {
  render(<SaveBar changed saving={false} saved={false} error="Could not reach the server." onSave={() => {}} />)
  const bar = screen.getByRole('button', { name: 'Save settings' }).closest('.sticky')
  expect(bar).toContainElement(screen.getByText('Could not reach the server.'))
  expect(screen.getByRole('alert')).toHaveTextContent('Could not reach the server.')
})
