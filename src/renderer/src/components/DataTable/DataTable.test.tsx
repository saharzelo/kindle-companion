// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DataTable, type Column } from './DataTable'

interface Row {
  id: number
  word: string
  count: number
  last: number | null
}

const rows: Row[] = [
  { id: 1, word: 'banana', count: 2, last: 300 },
  { id: 2, word: 'Apple', count: 5, last: null },
  { id: 3, word: 'cherry', count: 1, last: 100 },
]

const columns: Column<Row>[] = [
  { id: 'word', header: 'Word', cell: (r) => r.word, sortValue: (r) => r.word },
  {
    id: 'count',
    header: 'Count',
    cell: (r) => `${r.count}x`,
    sortValue: (r) => r.count,
    descFirst: true,
    align: 'end',
  },
  { id: 'last', header: 'Last', cell: (r) => String(r.last ?? '-'), sortValue: (r) => r.last },
  { id: 'note', header: 'Note', cell: () => 'n/a' },
]

afterEach(cleanup)

function renderTable(props: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) {
  return render(
    <DataTable label="Test" rows={rows} columns={columns} getRowId={(r) => r.id} {...props} />,
  )
}

const bodyRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)
const firstCells = () => bodyRows().map((r) => within(r).getAllByRole('cell')[0]!.textContent)

describe('DataTable', () => {
  it('renders headers and cells in column order, not object key order', () => {
    renderTable()
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Word',
      'Count',
      'Last',
      'Note',
    ])
    const cells = within(bodyRows()[0]!).getAllByRole('cell')
    expect(cells.map((c) => c.textContent)).toEqual(['banana', '2x', '300', 'n/a'])
  })

  it('sorts on header click and toggles the direction', () => {
    renderTable()
    const wordHeader = screen.getByRole('columnheader', { name: /Word/ })
    expect(wordHeader.getAttribute('aria-sort')).toBe('none')
    expect(screen.getByRole('columnheader', { name: 'Note' }).hasAttribute('aria-sort')).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: /Word/ }))
    expect(firstCells()).toEqual(['Apple', 'banana', 'cherry'])
    expect(wordHeader.getAttribute('aria-sort')).toBe('ascending')

    fireEvent.click(screen.getByRole('button', { name: /Word/ }))
    expect(firstCells()).toEqual(['cherry', 'banana', 'Apple'])
    expect(wordHeader.getAttribute('aria-sort')).toBe('descending')
  })

  it('starts descending for descFirst columns and keeps missing values last', () => {
    renderTable()
    fireEvent.click(screen.getByRole('button', { name: /Count/ }))
    expect(firstCells()).toEqual(['Apple', 'banana', 'cherry'])

    fireEvent.click(screen.getByRole('button', { name: /Last/ }))
    expect(firstCells()).toEqual(['cherry', 'banana', 'Apple'])
    fireEvent.click(screen.getByRole('button', { name: /Last/ }))
    expect(firstCells()).toEqual(['banana', 'cherry', 'Apple'])
  })

  it('applies an initial sort', () => {
    renderTable({ initialSort: { columnId: 'count', direction: 'asc' } })
    expect(firstCells()).toEqual(['cherry', 'banana', 'Apple'])
  })

  it('shows the empty message when there are no rows', () => {
    renderTable({ rows: [], emptyMessage: 'Nothing here' })
    expect(bodyRows()).toHaveLength(1)
    expect(screen.getByText('Nothing here')).toBeTruthy()
  })

  it('activates rows by click, Enter and Space', () => {
    const onRowActivate = vi.fn()
    renderTable({ onRowActivate, rowLabel: (r) => `Open ${r.word}` })
    const row = screen.getByRole('row', { name: 'Open cherry' })
    expect(row.tabIndex).toBe(0)

    fireEvent.click(row)
    fireEvent.keyDown(row, { key: 'Enter' })
    fireEvent.keyDown(row, { key: ' ' })
    fireEvent.keyDown(row, { key: 'a' })
    expect(onRowActivate).toHaveBeenCalledTimes(3)
    expect(onRowActivate).toHaveBeenCalledWith(rows[2])
  })

  it('leaves rows inert without a handler', () => {
    renderTable()
    expect(bodyRows()[0]!.hasAttribute('tabindex')).toBe(false)
  })
})
