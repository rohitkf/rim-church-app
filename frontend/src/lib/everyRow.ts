const PAGE = 1000

/**
 * Every row of a read, a thousand at a time: the API hands back no more than that in one answer.
 * The read has to end its order on something no two rows share, or a row can fall between two pages.
 */
export async function everyRow(page: (first: number, last: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>): Promise<unknown[]> {
  const rows: unknown[] = []
  for (let at = 0; ; at += PAGE) {
    const { data, error } = await page(at, at + PAGE - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if ((data ?? []).length < PAGE) return rows
  }
}
