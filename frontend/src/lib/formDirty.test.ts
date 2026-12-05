import { describe, expect, it } from 'vitest'
import { isNewServiceFormDirty, isTemplateFormDirty, type TemplateFormState } from './formDirty'

const blank: TemplateFormState = { name: '', startTime: '10:00', sessions: [] }

describe('isTemplateFormDirty', () => {
  it('is clean for an untouched blank form', () => {
    expect(isTemplateFormDirty({ ...blank, sessions: [{ session_name: '', duration_minutes: 5 }] }, blank)).toBe(false)
  })

  it('notices a name, a time change, or a filled session row', () => {
    expect(isTemplateFormDirty({ ...blank, name: 'English' }, blank)).toBe(true)
    expect(isTemplateFormDirty({ ...blank, startTime: '09:30' }, blank)).toBe(true)
    expect(
      isTemplateFormDirty({ ...blank, sessions: [{ session_name: 'Worship', duration_minutes: 20 }] }, blank),
    ).toBe(true)
  })

  it('ignores whitespace-only differences', () => {
    expect(isTemplateFormDirty({ ...blank, name: '  ' }, blank)).toBe(false)
    const baseline: TemplateFormState = {
      name: 'English',
      startTime: '10:00',
      sessions: [{ session_name: 'Worship', duration_minutes: 20 }],
    }
    const current: TemplateFormState = {
      name: ' English ',
      startTime: '10:00',
      sessions: [{ session_name: ' Worship ', duration_minutes: 20 }],
    }
    expect(isTemplateFormDirty(current, baseline)).toBe(false)
  })

  it('notices an edited duration on an existing template', () => {
    const baseline: TemplateFormState = {
      name: 'English',
      startTime: '10:00',
      sessions: [{ session_name: 'Worship', duration_minutes: 20 }],
    }
    expect(
      isTemplateFormDirty({ ...baseline, sessions: [{ session_name: 'Worship', duration_minutes: 25 }] }, baseline),
    ).toBe(true)
  })

  it('notices what a session says to do being written, changed or taken out (0341)', () => {
    const baseline = { name: 'Sunday', startTime: '10:00', sessions: [{ session_name: 'Worship', duration_minutes: 30, description: 'Three songs.' }] }
    expect(isTemplateFormDirty(baseline, baseline)).toBe(false)
    expect(isTemplateFormDirty({ ...baseline, sessions: [{ ...baseline.sessions[0], description: ' Three songs.  ' }] }, baseline)).toBe(false)
    expect(isTemplateFormDirty({ ...baseline, sessions: [{ ...baseline.sessions[0], description: 'Two songs.' }] }, baseline)).toBe(true)
    expect(isTemplateFormDirty({ ...baseline, sessions: [{ ...baseline.sessions[0], description: '' }] }, baseline)).toBe(true)
    // One that never had any is the same with an empty box as with none.
    const plain = { ...baseline, sessions: [{ session_name: 'Worship', duration_minutes: 30 }] }
    expect(isTemplateFormDirty({ ...plain, sessions: [{ ...plain.sessions[0], description: '' }] }, plain)).toBe(false)
  })

  it('notices a session taking its leaders from a rota, or no longer (0376)', () => {
    const plain: TemplateFormState = { name: 'English', startTime: '10:00', sessions: [{ session_name: 'Worship 1', duration_minutes: 20 }] }
    expect(isTemplateFormDirty({ ...plain, sessions: [{ ...plain.sessions[0], follow: 'role:r1' }] }, plain)).toBe(true)
    // Typed by whoever plans it, said as nothing or as an empty choice: the same.
    expect(isTemplateFormDirty({ ...plain, sessions: [{ ...plain.sessions[0], follow: '' }] }, plain)).toBe(false)
  })

  it('notices a removed session', () => {
    const baseline: TemplateFormState = {
      name: 'English',
      startTime: '10:00',
      sessions: [
        { session_name: 'Worship', duration_minutes: 20 },
        { session_name: 'Sermon', duration_minutes: 40 },
      ],
    }
    expect(
      isTemplateFormDirty({ ...baseline, sessions: [{ session_name: 'Worship', duration_minutes: 20 }] }, baseline),
    ).toBe(true)
  })
})

describe('isNewServiceFormDirty', () => {
  it('is clean when empty and dirty once anything is entered', () => {
    expect(isNewServiceFormDirty('', '')).toBe(false)
    expect(isNewServiceFormDirty('  ', ' ')).toBe(false)
    expect(isNewServiceFormDirty('2026-08-30', '')).toBe(true)
    expect(isNewServiceFormDirty('', 'English Service')).toBe(true)
  })
})
