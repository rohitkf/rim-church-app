import { fireEvent, screen } from '@testing-library/react'

/** Opens every shut part of the checklists on screen: they arrive folded (29 December 2026). */
export async function openParts() {
  const name = /^(Before|During|After) the service/
  await screen.findAllByRole('button', { name })
  for (const part of screen.queryAllByRole('button', { name, expanded: false })) fireEvent.click(part)
}
