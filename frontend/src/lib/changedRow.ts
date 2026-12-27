/**
 * A write the row rules turn away comes back with no row and no error, so
 * it would look saved. Ask for the row back (`.select('id')`) and pass it here.
 */
export function changedRow(rows: unknown[] | null, refused: string): void {
  // P0001 is how the database's own sentences arrive (lib/humanError), so everybody reads this one.
  if (!rows?.length) throw Object.assign(new Error(refused), { code: 'P0001' })
}
