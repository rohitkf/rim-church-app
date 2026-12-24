/**
 * The boxes a form insists on whose label carries no * (`.required-mark`).
 *
 * Press the form's button with everything empty first: what it then calls
 * wrong (`aria-invalid`), and what the browser would refuse (`required`),
 * has to have said so beforehand. The rule and the mark are written in two
 * places, so this is what stops them drifting apart.
 */
export function unmarked(root: ParentNode = document): string[] {
  return [...root.querySelectorAll<HTMLElement>('[aria-invalid="true"], [required]')]
    .filter((box) => {
      // A set of choices has no <label>: its name stands above it, in the box round the two.
      const label = box.closest('label') ?? (box.matches('[role="radiogroup"], [role="combobox"]') ? box.parentElement?.parentElement : null) ?? (box.id ? root.querySelector(`label[for="${box.id}"]`) : null)
      return !(label?.matches('.required-mark') || label?.querySelector('.required-mark'))
    })
    .map((box) => box.getAttribute('aria-label') ?? box.closest('label')?.textContent ?? box.outerHTML.slice(0, 120))
}

/** Every label on the screen that carries the *, in order. */
export const markedLabels = (root: ParentNode = document) => [...root.querySelectorAll('.required-mark')].map((el) => el.textContent)
