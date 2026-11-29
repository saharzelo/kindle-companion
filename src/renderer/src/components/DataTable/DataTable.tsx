import { useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import styles from './DataTable.module.css'

export type SortValue = string | number | null | undefined

export interface Column<T> {
  id: string
  header: string
  cell: (row: T) => ReactNode
  /** Makes the column sortable. */
  sortValue?: (row: T) => SortValue
  /** Sort descending on the first click (dates, counts). */
  descFirst?: boolean
  align?: 'start' | 'end'
  width?: string
}

export interface SortState {
  columnId: string
  direction: 'asc' | 'desc'
}

interface DataTableProps<T> {
  label: string
  rows: readonly T[]
  columns: readonly Column<T>[]
  getRowId: (row: T) => string | number
  onRowActivate?: (row: T) => void
  /** Accessible name of a row, announced when it can be activated. */
  rowLabel?: (row: T) => string
  initialSort?: SortState
  emptyMessage?: ReactNode
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })

function compare(a: SortValue, b: SortValue): number {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b
  }
  return collator.compare(String(a), String(b))
}

export function sortRows<T>(rows: readonly T[], column: Column<T>, direction: 'asc' | 'desc'): T[] {
  const value = column.sortValue!
  const sign = direction === 'asc' ? 1 : -1
  return rows
    .map((row, index) => ({ row, index, key: value(row) }))
    .sort((a, b) => {
      const aMissing = a.key === null || a.key === undefined
      const bMissing = b.key === null || b.key === undefined
      if (aMissing || bMissing) {
        // Missing values always go last; ties keep their original order.
        return aMissing === bMissing ? a.index - b.index : aMissing ? 1 : -1
      }
      return sign * compare(a.key, b.key) || a.index - b.index
    })
    .map((r) => r.row)
}

export function DataTable<T>({
  label,
  rows,
  columns,
  getRowId,
  onRowActivate,
  rowLabel,
  initialSort,
  emptyMessage = 'Nothing to show.',
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState | undefined>(initialSort)

  const sorted = useMemo(() => {
    const column = sort && columns.find((c) => c.id === sort.columnId && c.sortValue)
    return column ? sortRows(rows, column, sort.direction) : rows
  }, [rows, columns, sort])

  function toggleSort(column: Column<T>) {
    setSort((current) =>
      current?.columnId === column.id
        ? { columnId: column.id, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { columnId: column.id, direction: column.descFirst ? 'desc' : 'asc' },
    )
  }

  function onRowKeyDown(event: KeyboardEvent, row: T) {
    if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      onRowActivate?.(row)
    }
  }

  return (
    <div className={styles.wrapper}>
      <table className={styles.table} aria-label={label}>
        <thead>
          <tr>
            {columns.map((column) => {
              const active = sort?.columnId === column.id
              const ariaSort = active
                ? sort.direction === 'asc'
                  ? 'ascending'
                  : 'descending'
                : column.sortValue
                  ? 'none'
                  : undefined
              return (
                <th
                  key={column.id}
                  scope="col"
                  aria-sort={ariaSort}
                  className={column.align === 'end' ? styles.end : undefined}
                  style={column.width ? { width: column.width } : undefined}
                >
                  {column.sortValue ? (
                    <button
                      type="button"
                      className={styles.sortButton}
                      onClick={() => toggleSort(column)}
                    >
                      {column.header}
                      <span className={styles.sortIcon} aria-hidden>
                        {active ? (sort.direction === 'asc' ? '▲' : '▼') : ''}
                      </span>
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className={styles.empty}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            sorted.map((row) => (
              <tr
                key={getRowId(row)}
                className={onRowActivate ? styles.clickable : undefined}
                tabIndex={onRowActivate ? 0 : undefined}
                aria-label={onRowActivate ? rowLabel?.(row) : undefined}
                onClick={onRowActivate ? () => onRowActivate(row) : undefined}
                onKeyDown={onRowActivate ? (e) => onRowKeyDown(e, row) : undefined}
              >
                {columns.map((column) => (
                  <td key={column.id} className={column.align === 'end' ? styles.end : undefined}>
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
