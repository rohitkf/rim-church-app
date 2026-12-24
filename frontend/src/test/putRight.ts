import { screen, within } from '@testing-library/react'

/** What a form pressed too soon says is missing, line by line. */
export const toPutRight = () =>
  within(screen.getByRole('alert', { name: 'What to put right' }))
    .getAllByRole('listitem')
    .map((li) => li.textContent)
