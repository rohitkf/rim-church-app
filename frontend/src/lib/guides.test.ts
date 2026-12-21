import { describe, expect, it } from 'vitest'
import { CLAIM_GUIDE_FORM, EXPENSE_CLAIM_GUIDE } from './guides'
import { TOUR_CHAPTERS, TOUR_STEP_WORDS } from './tour'
import form from '../components/ExpenseClaimForm.tsx?raw'
import page from '../pages/ExpenseClaimsPage.tsx?raw'

const words = (text: string) => text.trim().split(/\s+/).length

describe('the guide to raising an expense claim', () => {
  it('holds every step to the tour’s own length', () => {
    for (const step of EXPENSE_CLAIM_GUIDE.steps) {
      expect(words(step.body), step.title).toBeLessThanOrEqual(TOUR_STEP_WORDS)
      expect(step.title.trim()).not.toBe('')
    }
  })

  it('points only at marks that are really on the page or its form', () => {
    for (const step of EXPENSE_CLAIM_GUIDE.steps) {
      expect(step.target, step.title).toBeTruthy()
      const marked = `${form}\n${page}`
      // Written as a plain mark, or as the first item's alone.
      expect(marked.includes(`data-tour="${step.target}"`) || marked.includes(`'${step.target}'`), `data-tour="${step.target}"`).toBe(true)
    }
  })

  it('opens the form for the steps inside it, and ends on the page as it is', () => {
    const steps = EXPENSE_CLAIM_GUIDE.steps
    expect(steps.every((s) => s.path === '/expenses')).toBe(true)
    expect(steps.slice(0, -1).every((s) => s.at === CLAIM_GUIDE_FORM)).toBe(true)
    expect(steps.at(-1)?.at).toBeUndefined()
    expect(page).toContain("params.get('guide') === 'raise'")
  })

  it('is not a chapter of the tour: nothing about it is owed or remembered', () => {
    expect(TOUR_CHAPTERS.some((c) => c.key === EXPENSE_CLAIM_GUIDE.key)).toBe(false)
  })
})
