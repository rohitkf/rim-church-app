import { type DragEvent, useCallback, useRef, useState } from 'react'
import { KIND_DRAG_TYPE } from './sessionKinds'

/**
 * A list that takes a session dragged from the tray, at the place it is
 * let go: before the first row whose middle is below the pointer, or at
 * the foot. The rows are the list's children marked `data-drop-row`.
 * `line` is where to draw the marker, from the top of the list.
 */
export function useKindDrop(onDrop: (kindId: string, index: number) => void, enabled = true) {
  const ref = useRef<HTMLElement | null>(null)
  const [line, setLine] = useState<number | null>(null)

  const place = useCallback((clientY: number) => {
    const list = ref.current
    if (!list) return { index: 0, y: 0 }
    const top = list.getBoundingClientRect().top
    const rows = Array.from(list.querySelectorAll<HTMLElement>(':scope > [data-drop-row]'))
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i].getBoundingClientRect()
      if (clientY < r.top + r.height / 2) return { index: i, y: r.top - top }
    }
    const last = rows.at(-1)?.getBoundingClientRect()
    return { index: rows.length, y: last ? last.bottom - top : 0 }
  }, [])

  const carries = (e: DragEvent) => enabled && Array.from(e.dataTransfer.types).includes(KIND_DRAG_TYPE)

  const listProps = {
    ref: (el: HTMLElement | null) => {
      ref.current = el
    },
    onDragOver: (e: DragEvent) => {
      if (!carries(e)) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
      setLine(place(e.clientY).y)
    },
    onDragLeave: (e: DragEvent) => {
      if (!ref.current?.contains(e.relatedTarget as Node | null)) setLine(null)
    },
    onDrop: (e: DragEvent) => {
      if (!carries(e)) return
      e.preventDefault()
      const id = e.dataTransfer.getData(KIND_DRAG_TYPE)
      const { index } = place(e.clientY)
      setLine(null)
      if (id) onDrop(id, index)
    },
  }
  return { listProps, line }
}
