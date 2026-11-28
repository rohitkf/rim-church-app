import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { FloatingCelebration } from './FloatingCelebration'
import { celebrationGlyphs } from '../lib/celebrationGlyphs'

describe('what rises behind the birthdays and anniversaries', () => {
  it('is balloons and cakes for birthdays, hearts for anniversaries, and both in turn', () => {
    expect(new Set(celebrationGlyphs(true, false))).toEqual(new Set(['🎈', '🎂']))
    expect(new Set(celebrationGlyphs(false, true))).toEqual(new Set(['❣️']))
    const both = celebrationGlyphs(true, true)
    expect(both).toContain('🎈')
    expect(both).toContain('🎂')
    expect(both).toContain('❣️')
    expect(celebrationGlyphs(false, false)).toEqual([])
  })

  it('is a layer nobody can press, that a screen reader skips, behind the card', () => {
    const { container } = render(<FloatingCelebration birthdays anniversaries={false} />)
    const sky = container.firstElementChild as HTMLElement
    expect(sky).toHaveAttribute('aria-hidden', 'true')
    expect(sky.className).toContain('pointer-events-none')
    expect(sky.className).toContain('-z-10')
    expect(sky.querySelectorAll('.celebration-rise')).toHaveLength(10)
  })

  it('stops for anybody whose phone asks for less motion', () => {
    const { container } = render(<FloatingCelebration birthdays={false} anniversaries />)
    expect((container.firstElementChild as HTMLElement).className).toContain('motion-reduce:hidden')
  })

  it('rises forever, each at a rate of its own', () => {
    const { container } = render(<FloatingCelebration birthdays anniversaries />)
    const rates = [...container.querySelectorAll<HTMLElement>('.celebration-rise')].map((e) => e.style.animationDuration)
    expect(new Set(rates).size).toBe(rates.length)
  })

  it('draws nothing when there is nothing to celebrate', () => {
    const { container } = render(<FloatingCelebration birthdays={false} anniversaries={false} />)
    expect(container.firstElementChild).toBeNull()
  })
})
